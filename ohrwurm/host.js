// TV-/Spielleiter-Ansicht (läuft auf dem iPad, per AirPlay auf den Fernseher gespiegelt)
(() => {
  const { CATS, COLORS, Sfx, esc } = MQ;
  const $ = (id) => document.getElementById(id);
  const SAVE_KEY = 'mq_game';
  const DECADES = [1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020];

  // ---------- Zustand ----------
  const defaultSettings = () => ({ target: 10, start: '0', lang: 'all', decades: DECADES.slice(), demo: false });
  let G = null;
  G = newGame();
  function newGame(keepPlayers) {
    const old = G;
    return {
      v: 1, phase: 'lobby',
      players: keepPlayers && old ? old.players.map((p) => ({ ...p, cards: [] })) : [],
      settings: (old && old.settings) || JSON.parse(localStorage.getItem('mq_settings') || 'null') || defaultSettings(),
      deck: [], cur: null, winner: null, round: 0,
    };
  }
  const online = new Map(); // pid -> {conn, seen}
  function save() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(G)); localStorage.setItem('mq_settings', JSON.stringify(G.settings)); } catch (e) {}
  }
  const song = (id) => MQ.byId.get(id);

  // ---------- Banner ----------
  let bannerT = null;
  function banner(msg, kind = 'err', ms = 6000) {
    const b = $('banner');
    b.textContent = msg; b.className = 'banner' + (kind === 'info' ? ' info' : '');
    clearTimeout(bannerT); bannerT = setTimeout(() => b.classList.add('hidden'), ms);
  }

  // ---------- Verbindung (PeerJS) ----------
  let peer = null, roomCode = localStorage.getItem('mq_room') || MQ.randomCode(), idTries = 0;
  function openRoom() {
    localStorage.setItem('mq_room', roomCode);
    $('roomCode').textContent = roomCode; $('roomCode2').textContent = roomCode;
    const url = new URL('play.html', location.href); url.search = '?r=' + roomCode;
    $('joinUrl').textContent = url.href.replace(/^https?:\/\//, '');
    const qr = qrcode(0, 'M'); qr.addData(url.href); qr.make();
    $('qr').innerHTML = qr.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
    peer = new Peer(MQ.PREFIX + roomCode, MQ.peerOpts());
    peer.on('open', () => { idTries = 0; });
    peer.on('connection', onConn);
    peer.on('disconnected', () => setTimeout(() => { try { peer.reconnect(); } catch (e) {} }, 1500));
    peer.on('error', (e) => {
      if (e.type === 'unavailable-id') {
        // Alte Sitzung blockiert die ID noch kurz -> erneut versuchen, sonst neuer Code
        peer.destroy();
        if (++idTries > 4) { roomCode = MQ.randomCode(); idTries = 0; }
        setTimeout(openRoom, 2500);
      } else if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) {
        banner('Verbindungsproblem – versuche es erneut …', 'info', 3000);
      }
    });
  }
  function onConn(conn) {
    conn.on('data', (m) => { try { handle(conn, m); } catch (e) { console.error(e); } });
    conn.on('close', () => {
      for (const [pid, o] of online) if (o.conn === conn) { online.delete(pid); refresh(false); }
    });
  }
  function send(conn, m) { try { if (conn && conn.open) conn.send(m); } catch (e) {} }
  setInterval(() => { // Offline-Erkennung
    let ch = false;
    for (const [pid, o] of online) if (Date.now() - o.seen > 9000) { online.delete(pid); ch = true; }
    if (ch) refresh(false);
  }, 3000);

  function playerIdx(pid) { return G.players.findIndex((p) => p.pid === pid); }

  function handle(conn, m) {
    if (m.t === 'join') {
      let i = playerIdx(m.pid);
      if (i < 0 && G.phase !== 'lobby') {
        // Neues Handy für einen bestehenden Spieler (gleicher Name)?
        i = G.players.findIndex((p) => p.name.toLowerCase() === String(m.name || '').trim().toLowerCase());
        if (i >= 0) G.players[i].pid = m.pid;
      }
      if (i < 0) {
        if (G.phase !== 'lobby') return send(conn, { t: 'reject', msg: 'Das Spiel läuft schon. Tritt mit demselben Namen bei, um weiterzuspielen.' });
        if (G.players.length >= 4) return send(conn, { t: 'reject', msg: 'Es sind schon 4 Spieler da.' });
        const used = G.players.map((p) => p.color);
        G.players.push({ pid: m.pid, name: String(m.name || 'Spieler').slice(0, 16), color: COLORS.find((c) => !used.includes(c)) || COLORS[0], cards: [] });
        Sfx.play('join');
      } else if (m.name && G.phase === 'lobby') G.players[i].name = String(m.name).slice(0, 16);
      online.set(m.pid, { conn, seen: Date.now() });
      return refresh();
    }
    const pid = [...online].find(([, o]) => o.conn === conn)?.[0];
    if (!pid) return;
    online.get(pid).seen = Date.now();
    const me = playerIdx(pid);
    if (me < 0) return;
    switch (m.t) {
      case 'ping': return;
      case 'start': if (G.phase === 'lobby') startGame(); return;
      case 'buzz': return buzz(me);
      case 'judge': if (G.phase === 'answer' && me !== G.cur.buzzer) judge(!!m.ok); return;
      case 'orig': if (G.phase === 'answer' && me !== G.cur.buzzer) toggleOriginal(); return;
      case 'sel': if (G.phase === 'place' && me === G.cur.buzzer) { G.cur.sel = m.g | 0; refresh(); } return;
      case 'place': if (G.phase === 'place' && me === G.cur.buzzer) place(m.g | 0); return;
      case 'giveup': if (G.phase === 'listen') reveal(null); return;
      case 'next': if (G.phase === 'reveal') nextRound(); return;
      case 'again': if (G.phase === 'won') { G = newGame(true); startGame(); } return;
    }
  }

  // ---------- Status an Handys ----------
  function viewFor(i) {
    const c = G.cur, s = c && song(c.sid);
    const v = {
      t: 'state', me: i, phase: G.phase, target: G.settings.target,
      players: G.players.map((p, k) => ({ name: p.name, color: p.color, count: p.cards.length, online: online.has(p.pid) || k === i })),
      buzzer: c ? c.buzzer : null, cat: c ? c.cat : null, winner: G.winner, demo: isDemo(),
    };
    if (G.phase === 'answer' && i !== c.buzzer) v.judge = { answer: MQ.catAnswer(c.cat, s), orig: !!c.orig };
    if (G.phase === 'place' && i === c.buzzer) { v.timeline = sortedCards(i).map((x) => ({ y: x.y, t: x.t, a: x.a })); v.sel = c.sel; }
    if ((G.phase === 'reveal' || G.phase === 'won') && s) v.reveal = { t: s.t, a: s.a, y: s.y, img: c.img || '', answerOk: c.answerOk, placeOk: c.placeOk };
    return v;
  }
  function broadcast() {
    G.players.forEach((p, i) => { const o = online.get(p.pid); if (o) send(o.conn, viewFor(i)); });
  }
  function refresh(doSave = true) { if (doSave) save(); render(); broadcast(); }

  // ---------- Spielablauf ----------
  function isDemo() { return G.settings.demo || !Spotify.connected(); }
  function pool() {
    const st = G.settings;
    return MQ.songs.filter((s) => st.decades.includes(Math.floor(s.y / 10) * 10) && (st.lang === 'all' || (st.lang === 'de' ? s.de : !s.de)));
  }
  function drawSong() {
    if (!G.deck.length) {
      const inUse = new Set(G.players.flatMap((p) => p.cards));
      G.deck = MQ.shuffle(pool().map((s) => s.id).filter((id) => !inUse.has(id)));
      if (!G.deck.length) return null;
    }
    return G.deck.pop();
  }
  function startGame() {
    if (!G.players.length) return;
    if (pool().length < G.players.length * 2 + 5) return banner('Zu wenige Songs für diese Auswahl – bitte mehr Jahrzehnte wählen.');
    G.deck = MQ.shuffle(pool().map((s) => s.id));
    G.players.forEach((p) => { p.cards = [drawSong()]; }); // Startkarte
    G.winner = null; G.round = 0;
    Sfx.stopBg();
    nextRound();
  }
  let playToken = 0;
  async function nextRound() {
    if (G.winner) return;
    const sid = drawSong();
    if (!sid) { banner('Keine Songs mehr übrig.'); return; }
    G.round++;
    G.cur = { sid, buzzer: null, cat: null, answerOk: null, sel: null, placeOk: null, img: '', orig: false, status: 'loading' };
    G.phase = 'listen';
    Sfx.stopBg();
    refresh();
    await startMusic();
  }
  async function startMusic() {
    const my = ++playToken, c = G.cur, s = song(c.sid);
    if (isDemo()) { c.status = 'demo'; refresh(); return; }
    try {
      c.status = 'loading'; render();
      const hit = await Spotify.findTrack(s);
      if (my !== playToken) return;
      if (!hit) { banner('„' + s.t + '“ nicht bei Spotify gefunden – nächster Song.', 'info', 3000); return nextRound(); }
      c.img = hit.img;
      let pos = 0;
      if (G.settings.start === '30') pos = Math.min(30000, hit.dur * 0.3);
      if (G.settings.start === 'rand') pos = Math.floor(hit.dur * (0.15 + Math.random() * 0.45));
      await Spotify.play(hit.uri, pos);
      if (my !== playToken) return;
      c.status = 'playing'; refresh();
      prefetch();
    } catch (e) {
      if (my !== playToken) return;
      c.status = 'error'; c.err = e.message; render();
    }
  }
  function prefetch() {
    const nx = G.deck[G.deck.length - 1];
    if (nx && !isDemo()) Spotify.findTrack(song(nx)).then((h) => { if (h && h.img) new Image().src = h.img; }).catch(() => {});
  }

  function buzz(i) {
    if (G.phase !== 'listen' || G.cur.buzzer !== null) return;
    G.cur.buzzer = i;
    G.cur.cat = CATS[Math.floor(Math.random() * CATS.length)].id;
    G.phase = 'spin';
    Sfx.play('buzz');
    if (!isDemo()) Spotify.pause();
    refresh();
    runRoulette();
  }
  function toggleOriginal() {
    G.cur.orig = !G.cur.orig;
    if (!isDemo()) G.cur.orig ? Spotify.resume() : Spotify.pause();
    refresh();
  }
  function judge(ok) {
    const c = G.cur;
    if (c.orig && !isDemo()) Spotify.pause();
    c.orig = false; c.answerOk = ok;
    if (ok) { Sfx.play('good'); G.phase = 'place'; c.sel = null; Sfx.startBg(); refresh(); }
    else { Sfx.play('bad'); reveal(false); }
  }
  function sortedCards(i) {
    return G.players[i].cards.map(song).filter(Boolean).sort((a, b) => a.y - b.y);
  }
  function place(g) {
    const c = G.cur, s = song(c.sid), list = sortedCards(c.buzzer);
    g = Math.max(0, Math.min(list.length, g));
    const left = list[g - 1], right = list[g];
    c.sel = g;
    c.placeOk = (!left || left.y <= s.y) && (!right || s.y <= right.y);
    if (c.placeOk) G.players[c.buzzer].cards.push(c.sid);
    reveal(true);
  }
  function reveal(answerOk) {
    const c = G.cur;
    if (answerOk === null) c.answerOk = null;
    Sfx.stopBg();
    G.phase = 'reveal';
    if (c.placeOk) {
      Sfx.play('good');
      const p = G.players[c.buzzer];
      if (p.cards.length >= G.settings.target) { G.winner = c.buzzer; G.phase = 'won'; setTimeout(() => { Sfx.play('win'); Sfx.startBg(); }, 900); }
    } else if (c.placeOk === false) Sfx.play('bad');
    if (!isDemo() && G.phase === 'reveal') setTimeout(() => Spotify.resume(), 600);
    refresh();
  }

  // ---------- Kategorie-Licht ----------
  let spinning = false;
  function runRoulette() {
    if (spinning) return;
    spinning = true;
    const target = CATS.findIndex((x) => x.id === G.cur.cat);
    // Ping-Pong-Folge 0,1,2,3,2,1,0,1,... bis zum Ziel, mindestens ~16 Sprünge
    const seq = []; let pos = 0, dir = 1;
    while (seq.length < 16 || pos !== target) {
      seq.push(pos);
      if (pos + dir < 0 || pos + dir > 3) dir = -dir;
      pos += dir;
      if (seq.length > 40) break;
    }
    seq.push(target);
    let k = 0;
    const step = () => {
      const tiles = document.querySelectorAll('.cat-tile');
      tiles.forEach((t, j) => t.classList.toggle('lit', j === seq[k]));
      Sfx.play('tick');
      k++;
      if (k < seq.length) {
        const p = k / seq.length;
        setTimeout(step, 60 + Math.pow(p, 3) * 520);
      } else {
        setTimeout(() => {
          spinning = false;
          Sfx.play('land');
          if (G.phase === 'spin') { G.phase = 'answer'; refresh(); }
        }, 650);
      }
    };
    setTimeout(step, 250);
  }

  // ---------- Darstellung ----------
  function show(id) { ['splash', 'lobby', 'game'].forEach((s) => $(s).classList.toggle('hidden', s !== id)); }
  let entered = false;
  function render() {
    if (!entered) return;
    if (G.phase === 'lobby') { show('lobby'); renderLobby(); return; }
    show('game');
    renderScores(); renderStage(); renderTimelines();
  }
  function renderLobby() {
    const ps = G.players;
    $('lobbyPlayers').innerHTML = ps.length ? ps.map((p, i) => `
      <div class="lp pop" style="--c:${p.color}">
        <span class="dot ${online.has(p.pid) ? 'on' : 'off'}"></span><b>${esc(p.name)}</b>
        <button class="btn small secondary" data-kick="${i}">✕</button>
      </div>`).join('') : '<p class="muted">Noch niemand da – scannt den Code mit euren Handys.</p>';
    $('lobbyPlayers').querySelectorAll('[data-kick]').forEach((b) => b.onclick = () => { G.players.splice(+b.dataset.kick, 1); refresh(); });
    const st = G.settings;
    seg('segTarget', String(st.target)); seg('segStart', st.start); seg('segLang', st.lang);
    $('chipsDecades').innerHTML = DECADES.map((d) => `<button class="chip ${st.decades.includes(d) ? 'on' : ''}" data-d="${d}">${String(d).slice(2)}er</button>`).join('');
    $('chipsDecades').querySelectorAll('.chip').forEach((b) => b.onclick = () => {
      const d = +b.dataset.d; st.decades = st.decades.includes(d) ? st.decades.filter((x) => x !== d) : [...st.decades, d];
      refresh();
    });
    $('songCount').textContent = pool().length + ' Songs in der Auswahl';
    $('chkDemo').checked = !!st.demo;
    $('btnStart').disabled = ps.length < 1;
    $('btnStart').textContent = ps.length < 2 ? (ps.length ? 'Spiel starten (1 Spieler)' : 'Warte auf Spieler …') : 'Spiel starten';
    renderSpotify();
  }
  function seg(id, val) {
    $(id).querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.v === val));
  }
  async function renderSpotify() {
    const ok = Spotify.connected();
    $('spStatus').innerHTML = `<span class="dot ${ok ? 'on' : ''}"></span>${ok ? 'verbunden' : 'nicht verbunden'}`;
    $('spSetup').classList.toggle('hidden', ok);
    $('spReady').classList.toggle('hidden', !ok);
    $('redirUri').textContent = Spotify.redirectUri();
    if (!$('inpClient').value) $('inpClient').value = Spotify.clientId();
  }
  async function loadDevices() {
    const sel = $('selDevice');
    try {
      const list = await Spotify.devices();
      const want = Spotify.savedDevice();
      sel.innerHTML = list.length ? list.map((d) => `<option ${d.name === want ? 'selected' : ''}>${esc(d.name)}</option>`).join('')
        : '<option value="">Kein Gerät – Spotify-App öffnen und ↻</option>';
      if (list.length && !list.some((d) => d.name === want)) Spotify.setDevice(list[0].name);
    } catch (e) { sel.innerHTML = `<option value="">${esc(e.message)}</option>`; }
  }
  function renderScores() {
    $('scores').innerHTML = G.players.map((p, i) => `
      <div class="score ${G.cur && G.cur.buzzer === i ? 'active' : ''}" style="--c:${p.color}">
        <span class="dot ${online.has(p.pid) ? 'on' : 'off'}"></span>
        <b>${esc(p.name)}</b><span class="cnt">${p.cards.length}<small>/${G.settings.target}</small></span>
        <div class="bar"><i style="width:${Math.min(100, (p.cards.length / G.settings.target) * 100)}%"></i></div>
      </div>`).join('');
  }
  let stageKey = '';
  function renderStage() {
    const c = G.cur, s = c && song(c.sid), st = $('stage');
    const bz = c && c.buzzer !== null ? G.players[c.buzzer] : null;
    const key = [G.phase, c && c.sid, c && c.status, c && c.sel, c && c.orig, c && c.buzzer].join('|');
    if (key === stageKey) return;
    stageKey = key;
    const tiles = (lit) => `<div class="cats">${CATS.map((k) => `<div class="cat-tile ${lit === k.id ? 'lit chosen' : ''}"><div class="ic">${k.icon}</div><div>${k.name}</div></div>`).join('')}</div>`;
    const name = (p) => `<b style="color:${p.color}">${esc(p.name)}</b>`;
    let h = '';
    switch (G.phase) {
      case 'listen': {
        const status = {
          loading: '<p class="muted">Song wird geladen …</p>',
          playing: '',
          demo: `<p class="demo-note">Demo-Modus ohne Musik · Tipp: <b>${esc(s.t)}</b> – ${esc(s.a)}</p>`,
          error: `<p class="err">${esc(c.err || 'Fehler')}</p><button class="btn" id="btnRetry">Nochmal versuchen</button>`,
        }[c.status] || '';
        h = `<div class="center-col">
          <div class="vinyl ${c.status === 'playing' || c.status === 'demo' ? 'spin' : ''}"><div class="label"></div></div>
          <div class="eq ${c.status === 'playing' ? 'on' : ''}">${'<i></i>'.repeat(9)}</div>
          <h1 class="headline">Wer erkennt den Song?</h1>
          <p class="muted">Buzzert auf dem Handy!</p>
          ${status}
          <div class="row center"><button class="btn secondary small" id="btnGiveUp">🤷 Keiner weiß es</button></div>
        </div>`;
        break;
      }
      case 'spin':
        h = `<div class="center-col"><h1 class="headline pop">${name(bz)} hat gebuzzert!</h1>${tiles(null)}<p class="muted">Das Licht entscheidet …</p></div>`;
        break;
      case 'answer': {
        const k = CATS.find((x) => x.id === c.cat);
        const opp = G.players.length > 1 ? 'Die anderen bestätigen auf dem Handy.' : 'Bestätigen unten.';
        h = `<div class="center-col"><h1 class="headline">${name(bz)}: ${k.icon} ${k.name}</h1>${tiles(c.cat)}
          <p class="hint pop">${k.id === 'sing' ? '🎙️ Sing den Song weiter – jetzt!' : esc(k.hint) + ' – laut sagen!'}</p>
          ${c.orig ? '<p class="muted">▶ Original läuft zum Vergleich …</p>' : ''}
          <p class="muted">${opp}</p>
          <div class="row center tv-judge"><button class="btn good small" id="tvOk">✓ richtig</button><button class="btn bad small" id="tvNo">✗ falsch</button></div></div>`;
        break;
      }
      case 'place':
        h = `<div class="center-col"><h1 class="headline">${name(bz)} ordnet den Song ein</h1>
          <p class="muted">Wo gehört der Song auf deinem Zeitstrahl hin? Wähle auf dem Handy.</p>
          <div class="mystery pop">?</div></div>`;
        break;
      case 'reveal':
      case 'won': {
        let res = '';
        if (c.answerOk === null) res = '<span class="muted">Keiner wusste es</span>';
        else if (!c.answerOk) res = '<span class="bad-t">Antwort leider falsch</span>';
        else if (c.placeOk) res = `<span class="good-t">Richtig eingeordnet – ${name(bz)} bekommt die Karte!</span>`;
        else res = '<span class="bad-t">Falsch eingeordnet – Karte weg</span>';
        const won = G.phase === 'won';
        h = `<div class="reveal">
          <div class="big-card pop">${c.img ? `<img class="cv" src="${esc(c.img)}" alt="">` : '<div class="cv ph">♪</div>'}
            <div class="meta"><div class="yr">${s.y}</div><div class="ti">${esc(s.t)}</div><div class="ar">${esc(s.a)}</div>
            <div class="muted small">${MQ.kindText(s.k)}</div></div></div>
          <div class="center-col">
            ${won ? `<div class="trophy pop">🏆</div><h1 class="headline">${name(G.players[G.winner])} gewinnt!</h1>` : ''}
            <p class="result">${res}</p>
            ${won ? '<button class="btn" id="btnAgain">Nochmal spielen</button>' : '<button class="btn" id="btnNext">Nächster Song ▶</button>'}
          </div></div>${won ? confetti() : ''}`;
        break;
      }
    }
    st.innerHTML = h;
    const on = (id, f) => { const b = $(id); if (b) b.onclick = f; };
    on('btnRetry', () => { if (G.phase === 'listen') startMusic(); });
    on('btnGiveUp', () => { if (G.phase === 'listen') reveal(null); });
    on('tvOk', () => judge(true)); on('tvNo', () => judge(false));
    on('btnNext', nextRound);
    on('btnAgain', () => { G = newGame(true); startGame(); });
  }
  function confetti() {
    let h = '<div class="confetti">';
    for (let i = 0; i < 70; i++) h += `<i style="left:${Math.random() * 100}%;background:${COLORS[i % 4]};animation-delay:${Math.random() * 3}s;animation-duration:${3 + Math.random() * 3}s"></i>`;
    return h + '</div>';
  }
  function renderTimelines() {
    const c = G.cur;
    $('timelines').innerHTML = G.players.map((p, i) => {
      const list = sortedCards(i);
      const placing = G.phase === 'place' && c.buzzer === i;
      const isNew = (G.phase === 'reveal' || G.phase === 'won') && c.placeOk && c.buzzer === i;
      let cards = '';
      list.forEach((s, j) => {
        if (placing) cards += gap(j, c.sel);
        cards += `<div class="tcard ${isNew && s.id === c.sid ? 'new pop' : ''}" style="--c:${p.color}"><div class="yr">${s.y}</div><div class="ti">${esc(s.t)}</div><div class="ar">${esc(s.a)}</div></div>`;
      });
      if (placing) cards += gap(list.length, c.sel);
      return `<div class="tl ${placing ? 'placing' : ''}" style="--c:${p.color}"><div class="tl-name"><b>${esc(p.name)}</b></div><div class="tl-cards">${cards}</div></div>`;
    }).join('');
    $('timelines').querySelectorAll('[data-gap]').forEach((b) => b.onclick = () => {
      const g = +b.dataset.gap;
      if (G.cur.sel === g) place(g); else { G.cur.sel = g; refresh(); }
    });
  }
  function gap(g, sel) { return `<button class="gap ${sel === g ? 'sel' : ''}" data-gap="${g}">${sel === g ? '?' : '+'}</button>`; }

  // ---------- Bedienelemente ----------
  function bindSeg(id, key, conv = (x) => x) {
    $(id).querySelectorAll('button').forEach((b) => b.onclick = () => { G.settings[key] = conv(b.dataset.v); refresh(); });
  }
  bindSeg('segTarget', 'target', Number); bindSeg('segStart', 'start'); bindSeg('segLang', 'lang');
  $('chkDemo').onchange = (e) => { G.settings.demo = e.target.checked; refresh(); };
  $('btnStart').onclick = () => { Sfx.init(); startGame(); };
  $('btnSpLogin').onclick = async () => {
    const id = $('inpClient').value.trim();
    if (!/^[0-9a-f]{32}$/i.test(id)) return banner('Die Client-ID ist 32 Zeichen lang (aus dem Spotify-Dashboard).');
    Spotify.setClientId(id);
    try { await Spotify.login(); } catch (e) { banner(e.message); }
  };
  $('btnSpLogout').onclick = () => { Spotify.logout(); renderSpotify(); };
  $('btnDevRefresh').onclick = loadDevices;
  $('selDevice').onchange = (e) => e.target.value && Spotify.setDevice(e.target.value);
  $('btnSpTest').onclick = async () => {
    try {
      const hit = await Spotify.findTrack(MQ.byId.get('dancing queen|abba') || MQ.songs[0]);
      await Spotify.play(hit.uri, 45000);
      banner('Läuft? Dann passt alles. (Stoppt in 8 Sekunden)', 'info', 8000);
      setTimeout(() => Spotify.pause(), 8000);
    } catch (e) { banner(e.message); loadDevices(); }
  };
  const muteBtns = ['btnMute', 'btnMuteL'];
  function syncMute() { muteBtns.forEach((id) => $(id).textContent = Sfx.muted ? '🔇' : '🔊'); }
  muteBtns.forEach((id) => $(id).onclick = () => { Sfx.setMuted(!Sfx.muted); syncMute(); });
  syncMute();
  $('btnMenu').onclick = () => $('menu').classList.remove('hidden');
  $('btnCloseMenu').onclick = () => $('menu').classList.add('hidden');
  $('btnSkipSong').onclick = () => { $('menu').classList.add('hidden'); if (!G.winner) { if (!isDemo()) Spotify.pause(); nextRound(); } };
  $('btnEndGame').onclick = () => {
    $('menu').classList.add('hidden');
    if (!isDemo()) Spotify.pause();
    G = newGame(true); G.players.forEach((p) => p.cards = []); refresh(); Sfx.startBg();
  };

  // ---------- Start ----------
  async function boot() {
    try {
      if (await Spotify.handleRedirect()) banner('Spotify verbunden ✓', 'info', 3000);
    } catch (e) { banner(e.message); }
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (e) {}
    if (saved && saved.v === 1) {
      G = saved;
      G.settings = { ...defaultSettings(), ...G.settings };
      if (G.phase !== 'lobby') {
        $('splashButtons').innerHTML = `<button id="btnResume" class="btn">Spiel fortsetzen</button><button id="btnFresh" class="btn secondary">Neues Spiel</button>`;
        $('btnResume').onclick = () => enter(true);
        $('btnFresh').onclick = () => { G = newGame(true); G.players.forEach((p) => p.cards = []); enter(false); };
      }
    }
    $('btnEnter') && ($('btnEnter').onclick = () => enter(false));
    openRoom();
    show('splash');
  }
  function enter(resume) {
    Sfx.init(); MQ.keepAwake(); entered = true;
    if (resume) {
      if (G.phase === 'listen' || G.phase === 'spin') { G.phase = 'listen'; G.cur.buzzer = null; G.cur.cat = null; refresh(); startMusic(); }
      else refresh();
    } else { G.phase = 'lobby'; refresh(); Sfx.startBg(); }
    if (Spotify.connected()) loadDevices();
  }
  boot();
})();
