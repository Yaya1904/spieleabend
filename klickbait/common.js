// Gemeinsame Helfer für TV (host) und Handy (play) – Klickbait
window.KB = (() => {
  const PREFIX = 'klickbait-v1-';
  const COLORS = ['#ff3d8b', '#22d3ee', '#fbbf24', '#a3e635'];
  const OPT_COLORS = ['#ef4444', '#3b82f6', '#f59e0b', '#22c55e'];
  const OPT_SHAPES = ['▲', '◆', '●', '■'];

  function randomCode() {
    const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    let c = '';
    for (let i = 0; i < 4; i++) c += abc[Math.floor(Math.random() * abc.length)];
    return c;
  }
  function uid() { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); }
  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  // Zahlen schön formatieren: 1,4 Mio. / 860.000 / 2.019
  function fmtNum(n) {
    if (n === null || n === undefined || isNaN(n)) return '–';
    if (n >= 1e9) return (n / 1e9).toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' Mrd.';
    if (n >= 1e6) return (n / 1e6).toLocaleString('de-DE', { maximumFractionDigits: n >= 1e8 ? 0 : 1 }) + ' Mio.';
    return Math.round(n).toLocaleString('de-DE');
  }
  function fmtVal(v, unit) {
    if (unit === 'year') return String(Math.round(v));
    if (unit === 'num') return String(Math.round(v));
    return fmtNum(v);
  }
  // Slider: Position 0..1000 <-> Wert (log oder linear)
  function sliderToVal(p, s) {
    const t = p / 1000;
    let v = s.log ? Math.pow(10, Math.log10(s.min) + t * (Math.log10(s.max) - Math.log10(s.min))) : s.min + t * (s.max - s.min);
    if (s.unit === 'year' || s.unit === 'num') return Math.round(v);
    const mag = Math.pow(10, Math.max(0, Math.floor(Math.log10(Math.max(1, v))) - 1));
    return Math.round(v / mag) * mag; // 2 signifikante Stellen
  }
  function valToSlider(v, s) {
    if (s.log) return Math.round(1000 * (Math.log10(v) - Math.log10(s.min)) / (Math.log10(s.max) - Math.log10(s.min)));
    return Math.round(1000 * (v - s.min) / (s.max - s.min));
  }
  const thumb = (id, q = 'hqdefault') => `https://i.ytimg.com/vi/${id}/${q}.jpg`;

  // Bildschirm wach halten
  async function keepAwake() {
    try { if ('wakeLock' in navigator && document.visibilityState === 'visible') await navigator.wakeLock.request('screen'); } catch (e) {}
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') keepAwake(); });

  // ---- Sounds (Web Audio, synthetisch) ----
  const Sfx = (() => {
    let ctx = null, master = null, bg = null, muted = localStorage.getItem('kb_muted') === '1';
    function init() {
      if (ctx) { if (ctx.state !== 'running') ctx.resume(); return; }
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = muted ? 0 : 0.5; master.connect(ctx.destination);
    }
    function tone(freq, dur, { type = 'sine', vol = 0.3, at = 0, slide = 0, attack = 0.005 } = {}) {
      if (!ctx) return;
      const t0 = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t0);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + attack); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.05);
    }
    const n = (m) => 440 * Math.pow(2, (m - 69) / 12);
    const fx = {
      tick() { tone(1200, 0.04, { type: 'square', vol: 0.05 }); },
      tock() { tone(800, 0.05, { type: 'square', vol: 0.06 }); },
      lock() { tone(n(79), 0.08, { type: 'triangle', vol: 0.2 }); tone(n(86), 0.12, { type: 'triangle', vol: 0.15, at: 0.06 }); },
      join() { [72, 79].forEach((m, i) => tone(n(m), 0.25, { type: 'triangle', vol: 0.2, at: i * 0.09 })); },
      whoosh() { tone(300, 0.35, { type: 'sawtooth', vol: 0.06, slide: 900 }); },
      intro() { [60, 64, 67, 72, 76].forEach((m, i) => tone(n(m), 0.35, { type: 'triangle', vol: 0.18, at: i * 0.07 })); tone(n(48), 0.8, { type: 'sine', vol: 0.2 }); },
      reveal() { tone(n(67), 0.15, { type: 'square', vol: 0.08 }); tone(n(74), 0.3, { type: 'square', vol: 0.08, at: 0.12 }); },
      good() { [72, 76, 79, 84].forEach((m, i) => tone(n(m), 0.4, { vol: 0.22, at: i * 0.07 })); },
      bad() { tone(n(64), 0.3, { type: 'triangle', vol: 0.22 }); tone(n(59), 0.5, { type: 'triangle', vol: 0.22, at: 0.2, slide: -40 }); },
      buzz() { tone(180, 0.35, { type: 'sawtooth', vol: 0.22, slide: -60 }); tone(90, 0.35, { type: 'square', vol: 0.1 }); },
      coin() { tone(n(88), 0.08, { type: 'square', vol: 0.08 }); tone(n(95), 0.25, { type: 'square', vol: 0.08, at: 0.07 }); },
      win() {
        [67, 72, 76, 79, 76, 79, 84].forEach((m, i) => { tone(n(m), 0.4, { type: 'triangle', vol: 0.22, at: i * 0.13 }); tone(n(m - 12), 0.4, { vol: 0.12, at: i * 0.13 }); });
      },
    };
    // Lockere Show-Hintergrundmusik
    function startBg() {
      if (!ctx || bg) return;
      const chords = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]];
      const beat = 60 / 112 / 2;
      let step = 0, next = ctx.currentTime + 0.1;
      const g = ctx.createGain(); g.gain.value = 0.0001; g.connect(master);
      g.gain.exponentialRampToValueAtTime(0.4, ctx.currentTime + 1.5);
      const timer = setInterval(() => {
        while (next < ctx.currentTime + 0.4) {
          const ch = chords[Math.floor(step / 16) % chords.length], s16 = step % 16;
          const play = (f, d, type, v) => {
            const o = ctx.createOscillator(), gg = ctx.createGain();
            o.type = type; o.frequency.value = f;
            gg.gain.setValueAtTime(0.0001, next); gg.gain.exponentialRampToValueAtTime(v, next + 0.015); gg.gain.exponentialRampToValueAtTime(0.0001, next + d);
            o.connect(gg); gg.connect(g); o.start(next); o.stop(next + d + 0.05);
          };
          if (s16 === 0) ch.forEach((m) => play(n(m), beat * 14, 'sine', 0.04));
          if (s16 % 4 === 0) play(n(ch[0] - 24), beat * 1.5, 'triangle', 0.12);
          if (s16 % 4 === 2) play(n(ch[0] - 12), beat * 0.8, 'triangle', 0.06);
          const arp = [0, 2, 1, 2, 0, 2, 1, 2];
          if (s16 % 2 === 1) play(n(ch[arp[(s16 >> 1) % 8]] + 12), beat * 0.9, 'square', 0.012);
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
    function setMuted(m) { muted = m; localStorage.setItem('kb_muted', m ? '1' : '0'); if (master) master.gain.value = m ? 0 : 0.5; }
    return { init, startBg, stopBg, setMuted, get muted() { return muted; }, get bgOn() { return !!bg; }, play(name) { try { init(); fx[name] && fx[name](); } catch (e) {} } };
  })();

  // Nur für lokale Tests: eigener PeerJS-Server über localStorage (gleich wie Ohrwurm)
  function peerOpts() {
    const h = localStorage.getItem('mq_peer_host');
    return h ? { host: h, port: +(localStorage.getItem('mq_peer_port') || 9000), path: '/', secure: false, debug: 1 } : { debug: 1 };
  }

  return { PREFIX, COLORS, OPT_COLORS, OPT_SHAPES, randomCode, uid, shuffle, pick, esc, fmtNum, fmtVal, sliderToVal, valToSlider, thumb, keepAwake, Sfx, peerOpts };
})();
