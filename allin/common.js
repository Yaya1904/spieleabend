// Gemeinsame Helfer für TV (host) und Handy (play) – All-in
window.AI = (() => {
  const PREFIX = 'allin-v1-';
  const COLORS = ['#f472b6', '#38bdf8', '#facc15', '#4ade80'];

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
  // Zahl als Antwort: Jahre ohne Tausenderpunkt, sonst deutsch formatiert
  function fmt(n, unit) {
    if (n === null || n === undefined || n === '' || isNaN(n)) return '–';
    if (unit === 'Jahr') return String(Math.round(n));
    return Number(n).toLocaleString('de-DE', { maximumFractionDigits: 3 });
  }
  const withUnit = (n, unit) => (unit && unit !== 'Jahr' ? `${fmt(n, unit)} ${unit}` : fmt(n, unit));
  const money = (n) => `${Math.round(n).toLocaleString('de-DE')} €`;
  const thumb = (id, q = 'hqdefault') => `https://i.ytimg.com/vi/${id}/${q}.jpg`;

  // Bildschirm wach halten
  async function keepAwake() {
    try { if ('wakeLock' in navigator && document.visibilityState === 'visible') await navigator.wakeLock.request('screen'); } catch (e) {}
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') keepAwake(); });

  // ---- Klang (Web Audio, eigener Synth: Chips, Karten, Lounge-Musik) ----
  const Sfx = (() => {
    let ctx = null, master = null, bg = null, verbIn = null, muted = localStorage.getItem('ai_muted') === '1';
    function init() {
      if (ctx) { if (ctx.state !== 'running') ctx.resume(); return; }
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = muted ? 0 : 0.55; master.connect(ctx.destination);
      // kleiner Hall für den Raumklang
      const len = ctx.sampleRate * 1.8, b = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
      const cv = ctx.createConvolver(); cv.buffer = b; const vg = ctx.createGain(); vg.gain.value = 0.25; cv.connect(vg); vg.connect(master); verbIn = cv;
    }
    function tone(freq, dur, { type = 'sine', vol = 0.3, at = 0, slide = 0, attack = 0.005, verb = 0 } = {}) {
      if (!ctx) return;
      const t0 = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t0);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + attack); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(master); if (verb && verbIn) { const s = ctx.createGain(); s.gain.value = verb; g.connect(s); s.connect(verbIn); }
      o.start(t0); o.stop(t0 + dur + 0.05);
    }
    // kurzes Rauschen (Chips, Karten)
    function noise(dur, { at = 0, vol = 0.2, f = 3000, q = 1, type = 'bandpass' } = {}) {
      if (!ctx) return;
      const t0 = ctx.currentTime + at, len = Math.ceil(ctx.sampleRate * dur), b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
      const s = ctx.createBufferSource(); s.buffer = b;
      const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
      const g = ctx.createGain(); g.gain.value = vol;
      s.connect(fl); fl.connect(g); g.connect(master); s.start(t0);
    }
    const n = (m) => 440 * Math.pow(2, (m - 69) / 12);
    function chip(at = 0, k = 1) { noise(0.05, { at, vol: 0.35 * k, f: 4200, q: 3 }); tone(2600 + Math.random() * 600, 0.05, { type: 'triangle', vol: 0.08 * k, at }); tone(5200, 0.03, { vol: 0.03 * k, at: at + 0.005 }); }
    const fx = {
      tick() { tone(1200, 0.04, { type: 'triangle', vol: 0.05 }); },
      join() { [72, 79, 84].forEach((m, i) => tone(n(m), 0.35, { type: 'triangle', vol: 0.16, at: i * 0.08, verb: 0.4 })); },
      lock() { tone(n(79), 0.08, { type: 'triangle', vol: 0.18 }); tone(n(86), 0.14, { type: 'triangle', vol: 0.13, at: 0.06 }); },
      chips() { for (let i = 0; i < 5; i++) chip(i * 0.045 + Math.random() * 0.02, 0.8); },
      chip() { chip(0, 1); },
      check() { tone(140, 0.08, { vol: 0.35 }); noise(0.04, { vol: 0.25, f: 900, q: 0.8 }); tone(140, 0.08, { vol: 0.3, at: 0.16 }); noise(0.04, { vol: 0.2, f: 900, q: 0.8, at: 0.16 }); },
      fold() { noise(0.25, { vol: 0.18, f: 1800, q: 0.6 }); tone(n(57), 0.4, { type: 'triangle', vol: 0.12, at: 0.05, slide: -40 }); },
      card() { noise(0.12, { vol: 0.25, f: 2500, q: 0.7 }); tone(n(76), 0.35, { type: 'sine', vol: 0.12, at: 0.06, verb: 0.5 }); tone(n(83), 0.5, { type: 'sine', vol: 0.1, at: 0.14, verb: 0.5 }); },
      turn() { tone(n(84), 0.18, { vol: 0.14, verb: 0.3 }); tone(n(88), 0.3, { vol: 0.12, at: 0.1, verb: 0.3 }); },
      allin() {
        tone(55, 1.4, { type: 'sawtooth', vol: 0.12, slide: 30 }); tone(41, 1.6, { vol: 0.35 });
        [60, 63, 67, 72].forEach((m, i) => tone(n(m), 0.9, { type: 'triangle', vol: 0.13, at: 0.25 + i * 0.09, verb: 0.6 }));
        for (let i = 0; i < 10; i++) chip(0.4 + i * 0.05, 0.7);
      },
      reveal() { [67, 71, 74].forEach((m, i) => tone(n(m), 0.25, { type: 'triangle', vol: 0.12, at: i * 0.07 })); },
      drum() { for (let i = 0; i < 14; i++) noise(0.06, { at: i * 0.07, vol: 0.12 + i * 0.012, f: 400, q: 0.7 }); tone(65, 0.6, { vol: 0.4, at: 1.0 }); },
      win() {
        [67, 72, 76, 79, 84].forEach((m, i) => { tone(n(m), 0.5, { type: 'triangle', vol: 0.18, at: i * 0.1, verb: 0.5 }); tone(n(m - 12), 0.5, { vol: 0.1, at: i * 0.1 }); });
        for (let i = 0; i < 14; i++) chip(0.5 + i * 0.04, 0.6);
      },
      bull() { [72, 76, 79, 84, 88, 91].forEach((m, i) => tone(n(m), 0.6, { type: 'sine', vol: 0.16, at: i * 0.06, verb: 0.7 })); },
      bad() { tone(n(64), 0.3, { type: 'triangle', vol: 0.18 }); tone(n(59), 0.5, { type: 'triangle', vol: 0.18, at: 0.2, slide: -40 }); },
      end() {
        [60, 64, 67, 72, 67, 72, 76, 79].forEach((m, i) => { tone(n(m), 0.5, { type: 'triangle', vol: 0.18, at: i * 0.14, verb: 0.5 }); tone(n(m - 12), 0.5, { vol: 0.1, at: i * 0.14 }); });
      },
    };
    // Lounge-Musik im Hintergrund: weiche Jazz-Akkorde mit gezupftem Bass
    function startBg() {
      if (!ctx || bg) return;
      const chords = [[50, 57, 60, 64, 65], [55, 59, 62, 65, 69], [48, 55, 59, 62, 64], [45, 52, 55, 60, 64]]; // Dm9 G13 Cmaj9 Am7
      const beat = 60 / 84;
      let step = 0, next = ctx.currentTime + 0.1;
      const g = ctx.createGain(); g.gain.value = 0.0001; g.connect(master);
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1600; lp.connect(g);
      if (verbIn) { const s = ctx.createGain(); s.gain.value = 0.5; lp.connect(s); s.connect(verbIn); }
      g.gain.exponentialRampToValueAtTime(0.32, ctx.currentTime + 2);
      const play = (f, t, d, type, v, att = 0.02) => {
        const o = ctx.createOscillator(), gg = ctx.createGain();
        o.type = type; o.frequency.value = f;
        gg.gain.setValueAtTime(0.0001, t); gg.gain.exponentialRampToValueAtTime(v, t + att); gg.gain.exponentialRampToValueAtTime(0.0001, t + d);
        o.connect(gg); gg.connect(lp); o.start(t); o.stop(t + d + 0.05);
      };
      const timer = setInterval(() => {
        while (next < ctx.currentTime + 0.5) {
          const bar = Math.floor(step / 4), b4 = step % 4, ch = chords[bar % chords.length];
          // Akkord (Rhodes-artig) auf 1 und leicht verschoben auf „und“ von 2
          if (b4 === 0) ch.slice(1).forEach((m, i) => { play(n(m + 12), next + i * 0.012, beat * 2.6, 'sine', 0.035); play(n(m + 24), next + i * 0.012, beat * 0.8, 'triangle', 0.008); });
          if (b4 === 1 && bar % 2) ch.slice(2).forEach((m) => play(n(m + 12), next + beat * 0.5, beat * 1.2, 'sine', 0.022));
          // Walking Bass
          const walk = [ch[0], ch[0] + 7, ch[0] + 12, ch[0] + 10][b4];
          play(n(walk - 12), next, beat * 0.9, 'triangle', 0.1, 0.01);
          // Besen auf der Snare
          noise(beat * 0.5, { at: next - ctx.currentTime, vol: b4 % 2 ? 0.035 : 0.018, f: 6000, q: 0.4, type: 'highpass' });
          next += beat; step++;
        }
      }, 120);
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
    function setMuted(m) { muted = m; localStorage.setItem('ai_muted', m ? '1' : '0'); if (master) master.gain.value = m ? 0 : 0.55; }
    return { init, startBg, stopBg, setMuted, get muted() { return muted; }, get bgOn() { return !!bg; }, play(name) { try { init(); fx[name] && fx[name](); } catch (e) {} } };
  })();

  // Nur für lokale Tests: eigener PeerJS-Server über localStorage (gleich wie Ohrwurm/Klickbait)
  function peerOpts() {
    const h = localStorage.getItem('mq_peer_host');
    return h ? { host: h, port: +(localStorage.getItem('mq_peer_port') || 9000), path: '/', secure: false, debug: 1 } : { debug: 1 };
  }

  return { PREFIX, COLORS, randomCode, uid, shuffle, pick, esc, fmt, withUnit, money, thumb, keepAwake, Sfx, peerOpts };
})();
