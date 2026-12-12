// Spotify-Anbindung: Login per PKCE (ohne geheimen Schlüssel), Tokens nur in localStorage dieses Geräts.
window.Spotify = (() => {
  const SCOPES = 'user-read-playback-state user-modify-playback-state';
  const LS = { cid: 'mq_sp_client', tok: 'mq_sp_token', ver: 'mq_sp_verifier', dev: 'mq_sp_device', devId: 'mq_sp_device_id', cache: 'mq_sp_cache' };
  const redirectUri = () => location.origin + location.pathname;
  let tok = JSON.parse(localStorage.getItem(LS.tok) || 'null');
  const cache = JSON.parse(localStorage.getItem(LS.cache) || '{}');

  // Client-ID der Spotify-App „Spieleabend“ (öffentlich, kein Geheimnis – PKCE braucht kein Secret)
  const DEFAULT_CLIENT_ID = '59a2ddaf7d774cd89542d863b17eecb7';
  const clientId = () => localStorage.getItem(LS.cid) || DEFAULT_CLIENT_ID;
  const setClientId = (id) => localStorage.setItem(LS.cid, id.trim());
  const connected = () => !!(tok && tok.refresh_token);

  function b64url(buf) {
    return btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  async function login() {
    if (!clientId()) throw new Error('Bitte zuerst die Client-ID eintragen.');
    const arr = crypto.getRandomValues(new Uint8Array(48));
    const verifier = b64url(arr);
    const challenge = b64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
    localStorage.setItem(LS.ver, verifier);
    const p = new URLSearchParams({
      client_id: clientId(), response_type: 'code', redirect_uri: redirectUri(),
      code_challenge_method: 'S256', code_challenge: challenge, scope: SCOPES,
    });
    location.href = 'https://accounts.spotify.com/authorize?' + p;
  }
  function saveTok(j) {
    tok = {
      access_token: j.access_token,
      refresh_token: j.refresh_token || (tok && tok.refresh_token),
      expires: Date.now() + (j.expires_in - 60) * 1000,
    };
    localStorage.setItem(LS.tok, JSON.stringify(tok));
  }
  async function tokenRequest(params) {
    const r = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ client_id: clientId(), ...params }),
    });
    const j = await r.json();
    if (!r.ok) throw new Error('Spotify-Login fehlgeschlagen: ' + (j.error_description || j.error || r.status));
    saveTok(j);
  }
  // Nach der Rückleitung von Spotify aufrufen
  async function handleRedirect() {
    const q = new URLSearchParams(location.search);
    if (q.get('error')) { history.replaceState(null, '', redirectUri()); throw new Error('Spotify-Login abgebrochen.'); }
    const code = q.get('code');
    if (!code) return false;
    history.replaceState(null, '', redirectUri());
    await tokenRequest({ grant_type: 'authorization_code', code, redirect_uri: redirectUri(), code_verifier: localStorage.getItem(LS.ver) || '' });
    return true;
  }
  function logout() { tok = null; localStorage.removeItem(LS.tok); }
  async function accessToken() {
    if (!connected()) throw new Error('Nicht mit Spotify verbunden.');
    if (Date.now() > tok.expires) await tokenRequest({ grant_type: 'refresh_token', refresh_token: tok.refresh_token });
    return tok.access_token;
  }
  async function api(method, path, body, tries = 0) {
    const r = await fetch('https://api.spotify.com/v1' + path, {
      method, headers: { Authorization: 'Bearer ' + (await accessToken()), ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (r.status === 204 || r.status === 202) return null;
    // Kurz warten und nochmal: bei „zu viele Anfragen“ (429) und Server-Schluckauf (5xx)
    if ((r.status === 429 || r.status >= 500) && tries < 2) {
      const wait = Math.min(8, +(r.headers.get('Retry-After') || 0) || (tries + 1) * 1.5);
      await new Promise((res) => setTimeout(res, wait * 1000));
      return api(method, path, body, tries + 1);
    }
    const txt = await r.text();
    let j = null; try { j = txt ? JSON.parse(txt) : null; } catch (e) {}
    if (!r.ok) {
      const err = new Error(r.status === 429 ? 'Spotify bremst gerade (zu viele Anfragen) – kurz warten und nochmal versuchen.'
        : (j && j.error && j.error.message) || ('Spotify-Fehler ' + r.status));
      err.status = r.status; err.reason = j && j.error && j.error.reason;
      throw err;
    }
    return j;
  }

  // ---- Geräte ----
  const savedDevice = () => localStorage.getItem(LS.dev) || '';
  const setDevice = (name) => localStorage.setItem(LS.dev, name);
  async function devices() { return ((await api('GET', '/me/player/devices')) || {}).devices || []; }
  async function pickDevice() {
    const list = await devices();
    const want = savedDevice();
    const d = (want && list.find((x) => x.name === want)) || list.find((x) => x.is_active)
      || list.find((x) => /tablet/i.test(x.type)) || list[0];
    if (d) { localStorage.setItem(LS.devId, d.id); return d; }
    // iOS legt die Spotify-App manchmal schlafen und sie fehlt in der Liste -> letzte bekannte ID versuchen
    const last = localStorage.getItem(LS.devId);
    if (last) return { id: last, name: want || 'letztes Gerät', guessed: true };
    const e = new Error('Kein Spotify-Gerät gefunden. Spotify-App auf dem iPad einmal öffnen und kurz einen Song anspielen.');
    e.noDevice = true; throw e;
  }

  // ---- Songsuche ----
  const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  function score(item, song) {
    const tn = norm(item.name), want = norm(song.t.replace(/\(.*?\)/g, ''));
    const artists = item.artists.map((a) => norm(a.name));
    let s = 0;
    if (artists[0] === norm(song.a)) s += 50; else if (artists.some((a) => a.includes(norm(song.a)) || norm(song.a).includes(a))) s += 30;
    if (tn === norm(song.t) || tn === want) s += 40; else if (tn.startsWith(want) || tn.includes(want)) s += 25;
    if (/\b(live|karaoke|instrumental|cover|tribute|re ?recorded|acoustic|sped up|slowed)\b/.test(tn)) s -= 40;
    if (/\b(remix|mix|edit|version)\b/.test(tn) && !/\b(remix|mix|edit|version)\b/.test(norm(song.t))) s -= 15;
    if (/(greatest|best of|hits|collection|essential|gold|anthology|karaoke)/.test(norm(item.album.name))) s -= 5;
    return s;
  }
  async function findTrack(song) {
    // Vorab ermittelte Spotify-Songs (tracks.js): keine Suche nötig, schneller und ohne Suchlimit
    const pre = window.MQ_TRACKS && window.MQ_TRACKS[song.id];
    if (pre) return { uri: 'spotify:track:' + pre[0], img: pre[1] ? 'https://i.scdn.co/image/' + pre[1] : '', dur: pre[2], name: song.t, artist: song.a };
    if (cache[song.id]) return cache[song.id];
    const clean = (x) => x.replace(/["()]/g, ' ').replace(/\s+/g, ' ').trim();
    const queries = [`track:${clean(song.t)} artist:${clean(song.a)}`, `${clean(song.t)} ${clean(song.a)}`];
    let best = null, bestScore = -999;
    for (const q of queries) {
      const res = await api('GET', '/search?' + new URLSearchParams({ q, type: 'track', limit: '10' }));
      for (const it of (res && res.tracks && res.tracks.items) || []) {
        const sc = score(it, song);
        if (sc > bestScore) { best = it; bestScore = sc; }
      }
      if (bestScore >= 70) break;
    }
    if (!best || bestScore < 30) return null;
    const imgs = best.album.images || [];
    const hit = { uri: best.uri, img: (imgs[0] || {}).url || '', dur: best.duration_ms, name: best.name, artist: best.artists.map((a) => a.name).join(', ') };
    cache[song.id] = hit;
    try { localStorage.setItem(LS.cache, JSON.stringify(cache)); } catch (e) {}
    return hit;
  }

  // ---- Wiedergabe ----
  // Die Spotify-App auf iPad/iPhone verschwindet nach kurzer Pause aus der Geräteliste (iOS legt sie schlafen).
  // Deshalb wird nie pausiert, sondern ein stiller Track in Dauerschleife gespielt.
  const SILENT = ['spotify:track:6gWSdJ0JS8hPUrKDUrgEwj', 'spotify:track:3mkOlbSv5RYadx0JsjTrKq'];
  let deviceId = null, repeatSet = false;
  async function playOn(id, uri, positionMs) {
    await api('PUT', '/me/player/play?device_id=' + encodeURIComponent(id), { uris: [uri], position_ms: Math.max(0, Math.floor(positionMs || 0)) });
  }
  async function play(uri, positionMs = 0) {
    let d = deviceId ? { id: deviceId } : await pickDevice();
    try {
      await playOn(d.id, uri, positionMs);
    } catch (e) {
      // Gerät neu bestimmen und ggf. Wiedergabe dorthin übertragen
      d = await pickDevice();
      try { await api('PUT', '/me/player', { device_ids: [d.id], play: false }); } catch (e2) {}
      await new Promise((r) => setTimeout(r, 800));
      try { await playOn(d.id, uri, positionMs); } catch (e3) {
        if (e3.status === 404) { const err = new Error('Die Spotify-App auf dem iPad schläft. Bitte einmal kurz öffnen – danach geht es automatisch weiter.'); err.noDevice = true; throw err; }
        throw e3;
      }
    }
    deviceId = d.id;
    localStorage.setItem(LS.devId, d.id);
    if (!repeatSet) { repeatSet = true; api('PUT', '/me/player/repeat?state=track&device_id=' + encodeURIComponent(d.id)).catch(() => { repeatSet = false; }); }
  }
  // Stille statt Pause: hält die Spotify-App wach
  async function hold() {
    for (const uri of SILENT) {
      try { await play(uri, 0); return; } catch (e) { if (e.noDevice) throw e; }
    }
    try { await api('PUT', '/me/player/pause'); } catch (e) {}
  }
  function forgetDevice() { deviceId = null; }
  async function pause() { try { await api('PUT', '/me/player/pause'); } catch (e) {} }

  return { clientId, setClientId, connected, login, logout, handleRedirect, redirectUri, devices, savedDevice, setDevice: (n) => { setDevice(n); deviceId = null; }, findTrack, play, hold, pause, forgetDevice };
})();
