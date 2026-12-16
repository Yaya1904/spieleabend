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

  const songs = (window.SONGS || []).map(([t, a, y, k, lang]) => ({
    id: (t + '|' + a).toLowerCase(), t, a, y, k, de: lang === 'de',
  }));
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

  return { peerOpts, PREFIX, CATS, COLORS, MAX_PLAYERS, songs, byId, randomCode, uid, shuffle, esc, catAnswer, kindText, keepAwake, Sfx };
})();
