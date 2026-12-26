// Gemeinsame Helfer für TV (host) und Handy (play)
window.MQ = (() => {
  const PREFIX = 'musikquiz-v1-';
  const CATS = [
    { id: 'title', name: 'Titel', icon: '🎵', hint: 'Nenne den Songtitel' },
    { id: 'artist', name: 'Interpret', icon: '🎤', hint: 'Nenne den Interpreten' },
    { id: 'both', name: 'Titel + Interpret', icon: '🎯', hint: 'Nenne Titel UND Interpret' },
    { id: 'sing', name: 'Weitersingen', icon: '🎙️', hint: 'Sing den Song weiter!' },
  ];
  // 8 gut unterscheidbare Spieler-/Teamfarben
  const COLORS = ['#ff3d8b', '#22d3ee', '#fbbf24', '#a3e635', '#a78bfa', '#fb923c', '#60a5fa', '#e5e7eb'];
  const MAX_PLAYERS = 8;

  // only: "" = Pärchen + Familie, "p" = nur Pärchen, "s" = nur STEBOPS. Die STEBOPS-Auswahl steht in stebops.js.
  const STEBOPS = new Set(window.MQ_STEBOPS || []);
  const songs = (window.SONGS || []).map(([t, a, y, k, lang, only]) => {
    const id = (t + '|' + a).toLowerCase();
    return { id, t, a, y, k, de: lang === 'de', pl: lang === 'pl', fam: !only, paar: only !== 's', steb: STEBOPS.has(id) };
  });
  const byId = new Map(songs.map((s) => [s.id, s]));

  function randomCode() {
    const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    let c = '';
    for (let i = 0; i < 4; i++) c += abc[Math.floor(Math.random() * abc.length)];
    return c;
  }
  function uid() {
    return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  }
  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function kindText(k) { return k === 'B' ? 'Band / Gruppe / Duo' : 'Solo-Künstler/in'; }
  function catAnswer(cat, s) {
    switch (cat) {
      case 'title': return '„' + s.t + '“';
      case 'artist': return s.a;
      case 'both': return '„' + s.t + '“ von ' + s.a;
      case 'sing': return '„' + s.t + '“ von ' + s.a;
    }
    return '';
  }

  // ---------- Spielmodi und Einstellungen (gemeinsam für TV und Handy) ----------
  const DECADES = [1960, 1970, 1980, 1990, 2000, 2010, 2020]; // 1960 = „50/60er“ (alles vor 1970)
  const decadeOf = (y) => Math.max(1960, Math.floor(y / 10) * 10);
  const MODES = [
    { id: 'classic', icon: '🎯', name: 'Klassisch', desc: 'Buzzern, Kategorie per Licht, Song auf den eigenen Zeitstrahl. Mit Klau- und Mitsing-Joker.' },
    { id: 'party', icon: '🎉', name: 'Party', desc: 'Alle tippen gleichzeitig das Jahr. Wer am nächsten liegt, bekommt die Karte. Ideal für große Runden.' },
    { id: 'duel', icon: '⚔️', name: 'Team-Duell', desc: 'Zwei oder drei Teams, ein Zeitstrahl pro Team. Jedes Handy kann für sein Team buzzern.' },
  ];
  // Songauswahlen: Pärchen = alles (mit Rap/Deutschrap), Familie = Pop, Hits und Klassiker,
  // STEBOPS = sehr bekannte Lieder für eine gemischte Runde (Rock, Punk, US-Rap, Pop, polnische Klassiker)
  const LISTS = [
    { id: 'paar', name: 'Pärchen · mit Rap' },
    { id: 'familie', name: 'Familie · Pop & Klassiker' },
    { id: 'stebops', name: 'STEBOPS' },
  ];
  const inList = (s, list) => (list === 'stebops' ? s.steb : list === 'familie' ? s.fam : s.paar);
  function settingRows(st) {
    const rows = [
      { key: 'target', label: 'Karten zum Sieg', opts: [['5', '5'], ['10', '10'], ['15', '15'], ['20', '20']], on: [String(st.target)] },
      { key: 'start', label: 'Song startet', opts: [['rand', 'Mitte (Refrain)'], ['30', 'ab 0:30'], ['0', 'Anfang']], on: [st.start] },
      { key: 'list', label: 'Songauswahl', opts: LISTS.map((l) => [l.id, l.name]), on: [st.list] },
      { key: 'lang', label: 'Sprache', opts: [['all', 'alle'], ['de', 'deutsch'], ['int', 'international']], on: [st.lang] },
      { key: 'decade', label: 'Jahrzehnte', multi: true, opts: DECADES.map((d) => [String(d), d === 1960 ? '50/60er' : String(d).slice(2) + 'er']), on: (st.decades || []).map(String) },
    ];
    if (st.mode === 'duel') rows.splice(1, 0, { key: 'teams', label: 'Teams', opts: [['2', '2 Teams'], ['3', '3 Teams']], on: [String(st.teams || 2)] });
    if (st.mode === 'party') rows.push({ key: 'partyTime', label: 'Zeit zum Tippen', opts: [['20', '20 s'], ['30', '30 s'], ['45', '45 s']], on: [String(st.partyTime)] });
    else {
      rows.push({ key: 'cat', label: 'Kategorien', multi: true, opts: CATS.map((c) => [c.id, c.icon + ' ' + c.name]), on: st.cats || [] });
      rows.push({ key: 'steal', label: '🃏 Klau-Joker', opts: [['on', 'an'], ['off', 'aus']], on: [st.steal ? 'on' : 'off'] });
      rows.push({ key: 'sing', label: '🎤 Mitsing-Joker', opts: [['on', 'an'], ['off', 'aus']], on: [st.sing ? 'on' : 'off'] });
    }
    return rows;
  }
  function settingsHtml(st) {
    return settingRows(st).map((r) => `<div class="set-row k-${r.key} ${r.multi ? 'col' : ''}"><span>${esc(r.label)}</span>
      <div class="${r.multi ? 'chips' : 'seg'}">${r.opts.map(([v, l]) => `<button class="${r.multi ? 'chip ' : ''}${r.on.includes(v) ? 'on' : ''}" data-set="${r.key}" data-v="${v}">${esc(l)}</button>`).join('')}</div></div>`).join('');
  }
  function modesHtml(cur) {
    return MODES.map((m) => `<button class="mode-card ${cur === m.id ? 'on' : ''}" data-set="mode" data-v="${m.id}"><div class="m-ic">${m.icon}</div><div class="m-name">${m.name}</div><div class="m-desc">${m.desc}</div></button>`).join('');
  }

  // Bildschirm wach halten (iOS 16.4+)
  let wakeLock = null;
  async function keepAwake() {
    try {
      if ('wakeLock' in navigator && document.visibilityState === 'visible') {
        wakeLock = await navigator.wakeLock.request('screen');
      }
    } catch (e) { /* egal */ }
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') keepAwake(); });

  // ---- Sounds (Web Audio, synthetisch, keine Dateien) ----
  const Sfx = (() => {
    let ctx = null, master = null, bg = null, muted = localStorage.getItem('mq_muted') === '1';
    function init() {
      if (ctx) { if (ctx.state !== 'running') ctx.resume(); return; }
      try {
        // iOS: Ton mischen statt Spotify zu unterbrechen
        if (navigator.audioSession) navigator.audioSession.type = 'ambient';
      } catch (e) {}
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.5;
      master.connect(ctx.destination);
    }
    function tone(freq, dur, { type = 'sine', vol = 0.3, at = 0, slide = 0, attack = 0.005 } = {}) {
      if (!ctx) return;
      const t0 = ctx.currentTime + at;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t0);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(master);
      o.start(t0); o.stop(t0 + dur + 0.05);
    }
    const n = (m) => 440 * Math.pow(2, (m - 69) / 12);
    const fx = {
      tick() { tone(1400, 0.05, { type: 'square', vol: 0.08 }); },
      buzz() { tone(180, 0.35, { type: 'sawtooth', vol: 0.25, slide: -60 }); tone(90, 0.35, { type: 'square', vol: 0.12 }); },
      join() { [72, 79].forEach((m, i) => tone(n(m), 0.25, { type: 'triangle', vol: 0.2, at: i * 0.09 })); },
      land() { [60, 64, 67, 72].forEach((m, i) => tone(n(m), 0.5, { type: 'triangle', vol: 0.22, at: i * 0.07 })); },
      good() { [72, 76, 79, 84].forEach((m, i) => tone(n(m), 0.45, { type: 'sine', vol: 0.25, at: i * 0.08 })); tone(n(96), 0.6, { vol: 0.06, at: 0.32 }); },
      bad() { tone(n(64), 0.3, { type: 'triangle', vol: 0.25 }); tone(n(59), 0.55, { type: 'triangle', vol: 0.25, at: 0.22, slide: -40 }); },
      card() { tone(n(84), 0.12, { vol: 0.15 }); tone(n(91), 0.3, { vol: 0.15, at: 0.08 }); },
      win() {
        const seq = [67, 72, 76, 79, 76, 79, 84];
        seq.forEach((m, i) => { tone(n(m), 0.4, { type: 'triangle', vol: 0.22, at: i * 0.13 }); tone(n(m - 12), 0.4, { type: 'sine', vol: 0.12, at: i * 0.13 }); });
      },
    };
    // Sanfte Hintergrundmusik (Akkordpad + Arpeggio), nur wenn Spotify nicht läuft
    function startBg() {
      if (!ctx || bg) return;
      const chords = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]];
      const beat = 60 / 96 / 2;
      let step = 0, next = ctx.currentTime + 0.1;
      const g = ctx.createGain(); g.gain.value = 0.0001; g.connect(master);
      g.gain.exponentialRampToValueAtTime(0.5, ctx.currentTime + 1.5);
      const timer = setInterval(() => {
        while (next < ctx.currentTime + 0.4) {
          const ch = chords[Math.floor(step / 16) % chords.length];
          const s16 = step % 16;
          const play = (f, d, type, v) => {
            const o = ctx.createOscillator(), gg = ctx.createGain();
            o.type = type; o.frequency.value = f;
            gg.gain.setValueAtTime(0.0001, next); gg.gain.exponentialRampToValueAtTime(v, next + 0.02); gg.gain.exponentialRampToValueAtTime(0.0001, next + d);
            o.connect(gg); gg.connect(g); o.start(next); o.stop(next + d + 0.05);
          };
          if (s16 === 0) ch.forEach((m) => play(n(m), beat * 15, 'sine', 0.05));
          if (s16 === 0 || s16 === 8) play(n(ch[0] - 12), beat * 6, 'triangle', 0.09);
          const arp = [0, 1, 2, 1, 2, 0, 1, 2];
          if (s16 % 2 === 0) play(n(ch[arp[(s16 / 2) % 8]] + 12), beat * 1.6, 'triangle', 0.035);
          next += beat; step++;
        }
      }, 100);
      bg = { g, timer };
    }
    function stopBg() {
      if (!bg || !ctx) return;
      const b = bg; bg = null;
      b.g.gain.cancelScheduledValues(ctx.currentTime);
      b.g.gain.setValueAtTime(Math.max(b.g.gain.value, 0.0001), ctx.currentTime);
      b.g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.8);
      setTimeout(() => { clearInterval(b.timer); b.g.disconnect(); }, 1000);
    }
    function setMuted(m) {
      muted = m; localStorage.setItem('mq_muted', m ? '1' : '0');
      if (master) master.gain.value = m ? 0 : 0.5;
    }
    return {
      init, startBg, stopBg, setMuted, get muted() { return muted; },
      play(name) { try { init(); fx[name] && fx[name](); } catch (e) {} },
    };
  })();

  // Nur für lokale Tests: eigener PeerJS-Server über localStorage
  function peerOpts() {
    const h = localStorage.getItem('mq_peer_host');
    return h ? { host: h, port: +(localStorage.getItem('mq_peer_port') || 9000), path: '/', secure: false, debug: 1 } : { debug: 1 };
  }

  return { peerOpts, PREFIX, LISTS, inList, CATS, COLORS, MAX_PLAYERS, DECADES, decadeOf, MODES, settingRows, settingsHtml, modesHtml, songs, byId, randomCode, uid, shuffle, esc, catAnswer, kindText, keepAwake, Sfx };
})();
