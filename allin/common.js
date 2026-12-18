// Gemeinsame Helfer für TV (host) und Handy (play) – Pi mal Daumen
window.AI = (() => {
  const PREFIX = 'allin-v1-';
  const NAME = 'Pi mal Daumen';
  const COLORS = ['#f472b6', '#38bdf8', '#facc15', '#4ade80', '#a78bfa', '#fb923c'];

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
    // kurzes Rauschen (Chips, Karten, Hi-Hats) aus einem einmal erzeugten Puffer
    let nbuf = null;
    function noiseAt(t0, dur, vol, f, type = 'bandpass', dest = master, q = 1) {
      if (!ctx) return;
      if (!nbuf) { const len = ctx.sampleRate * 2; nbuf = ctx.createBuffer(1, len, ctx.sampleRate); const d = nbuf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; }
      const s = ctx.createBufferSource(); s.buffer = nbuf;
      const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
      const g = ctx.createGain(); g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      s.connect(fl); fl.connect(g); g.connect(dest); s.start(t0, Math.random() * 1.5, dur + 0.02);
    }
    function noise(dur, { at = 0, vol = 0.2, f = 3000, q = 1, type = 'bandpass' } = {}) { if (ctx) noiseAt(ctx.currentTime + at, dur, vol, f, type, master, q); }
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
      spy() { [79, 83, 86, 91].forEach((m, i) => tone(n(m), 0.3, { type: 'sine', vol: 0.09, at: i * 0.05, verb: 0.6 })); noise(0.3, { vol: 0.08, f: 7000, q: 0.5, type: 'highpass' }); },
      bad() { tone(n(64), 0.3, { type: 'triangle', vol: 0.18 }); tone(n(59), 0.5, { type: 'triangle', vol: 0.18, at: 0.2, slide: -40 }); },
      end() {
        [60, 64, 67, 72, 67, 72, 76, 79].forEach((m, i) => { tone(n(m), 0.5, { type: 'triangle', vol: 0.18, at: i * 0.14, verb: 0.5 }); tone(n(m - 12), 0.5, { vol: 0.1, at: i * 0.14 }); });
      },
    };
    // Techno-Lounge im Hintergrund (118 BPM): Kick, Offbeat-Hats, tiefer Bass, warme Moll-Akkorde mit Echo.
    // Alles wird mit Vorlauf geplant, damit kurze Hänger im Browser den Takt nicht stören.
    function startBg() {
      if (!ctx || bg) return;
      const bpm = 118, s16 = 60 / bpm / 4;
      const out = ctx.createGain(); out.gain.value = 0.0001; out.connect(master);
      out.gain.exponentialRampToValueAtTime(0.75, ctx.currentTime + 3);
      const duck = ctx.createGain(); duck.connect(out); // wird bei jeder Kick kurz leiser (Pumpen)
      const tone2 = ctx.createBiquadFilter(); tone2.type = 'lowpass'; tone2.frequency.value = 1400; tone2.Q.value = 0.7; tone2.connect(duck);
      // Echo für Akkorde und Pluck
      const dl = ctx.createDelay(1.5); dl.delayTime.value = s16 * 3;
      const fb = ctx.createGain(); fb.gain.value = 0.38;
      const dlp = ctx.createBiquadFilter(); dlp.type = 'lowpass'; dlp.frequency.value = 2200;
      dl.connect(dlp); dlp.connect(fb); fb.connect(dl);
      const wet = ctx.createGain(); wet.gain.value = 0.32; dlp.connect(wet); wet.connect(duck);
      const verbSend = ctx.createGain(); verbSend.gain.value = 0.35; if (verbIn) verbSend.connect(verbIn);
      const CH = [[57, 60, 64, 67, 71], [53, 57, 60, 64, 67], [50, 53, 57, 60, 64], [52, 55, 59, 62, 67]]; // Am9 Fmaj9 Dm9 Em7
      const env = (g, t, a, peak, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + d); };
      const osc = (type, f, t, d, dest, peak, a = 0.005, det = 0) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f; o.detune.value = det; env(g, t, a, peak, d); o.connect(g); g.connect(dest); o.start(t); o.stop(t + d + 0.05); return g; };
      const kick = (t) => {
        const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine';
        o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(46, t + 0.11);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.95, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
        o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.45);
        noiseAt(t, 0.012, 0.12, 3000, 'highpass', out);
        duck.gain.cancelScheduledValues(t); duck.gain.setValueAtTime(0.32, t); duck.gain.linearRampToValueAtTime(1, t + s16 * 2.6);
      };
      let step = 0, next = ctx.currentTime + 0.15;
      const timer = setInterval(() => {
        while (next < ctx.currentTime + 0.7) {
          const t = next, bar = Math.floor(step / 16), s = step % 16, ch = CH[Math.floor(bar / 2) % CH.length];
          const sec = bar % 32, intro = bar < 4, brk = sec >= 28; // alle 32 Takte 4 Takte Breakdown ohne Kick
          const full = !intro && !brk;
          // Kick + Clap
          if (full && s % 4 === 0) kick(t);
          if (full && (s === 4 || s === 12)) { noiseAt(t, 0.14, 0.09, 1600, 'bandpass', duck); noiseAt(t + 0.01, 0.1, 0.05, 2400, 'bandpass', verbSend); }
          // Hats: offen auf dem Offbeat, geschlossen leise dazwischen
          if (!intro && s % 4 === 2) noiseAt(t, 0.09, brk ? 0.03 : 0.06, 8000, 'highpass', duck);
          if (full && s % 2 === 1) noiseAt(t, 0.025, 0.022 + (s % 4 === 3 ? 0.008 : 0), 10000, 'highpass', duck);
          // Bass: Sub + gefilterter Saw (hörbar auch auf TV-Lautsprechern), synkopiert
          if (!intro && [0, 3, 6, 10, 11, 14].includes(s)) {
            const root = ch[0] - 24 + (s === 11 ? 12 : 0), f = 440 * Math.pow(2, (root - 69) / 12), d = s16 * (s === 0 || s === 6 ? 1.8 : 1.2);
            osc('sine', f, t, d, duck, brk ? 0.12 : 0.32, 0.01);
            const bf = ctx.createBiquadFilter(); bf.type = 'lowpass'; bf.frequency.setValueAtTime(900, t); bf.frequency.exponentialRampToValueAtTime(220, t + d); bf.connect(duck);
            osc('sawtooth', f * 2, t, d, bf, brk ? 0.03 : 0.07, 0.01);
          }
          // Pad: zwei verstimmte Saws, langsam atmender Filter
          if (s === 0 && bar % 2 === 0) {
            const pf = ctx.createBiquadFilter(); pf.type = 'lowpass'; pf.Q.value = 2;
            const ff = 500 + 900 * (0.5 + 0.5 * Math.sin(bar / 8 * Math.PI));
            pf.frequency.setValueAtTime(ff * 0.6, t); pf.frequency.linearRampToValueAtTime(ff, t + s16 * 16); pf.frequency.linearRampToValueAtTime(ff * 0.7, t + s16 * 32);
            pf.connect(duck); pf.connect(verbSend);
            ch.slice(1).forEach((m) => { const f = 440 * Math.pow(2, (m - 69) / 12); osc('sawtooth', f, t, s16 * 32, pf, 0.018, 0.9, -8); osc('sawtooth', f, t, s16 * 32, pf, 0.018, 0.9, 9); });
          }
          // Akkord-Stabs (Rhodes-artig) mit Echo
          if (!intro && (s === 3 || s === 10) && bar % 4 !== 3) {
            ch.slice(1).forEach((m, k) => { const f = 440 * Math.pow(2, (m + 12 - 69) / 12); const g1 = osc('sine', f, t + k * 0.004, s16 * 2.2, tone2, 0.028, 0.004); g1.connect(dl); osc('triangle', f * 2, t, s16 * 0.6, tone2, 0.006); });
          }
          // Pluck-Melodie in jedem zweiten 8-Takt-Block
          if (Math.floor(bar / 8) % 2 === 1 && !brk && [0, 3, 6, 8, 11, 14].includes(s)) {
            const pat = [4, 3, 2, 3, 1, 2], m = ch[pat[[0, 3, 6, 8, 11, 14].indexOf(s)]] + 12, f = 440 * Math.pow(2, (m - 69) / 12);
            const g2 = osc('triangle', f, t, s16 * 1.4, tone2, 0.04, 0.003); g2.connect(dl);
          }
          next += s16; step++;
        }
      }, 120);
      bg = { g: out, timer };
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

  return { PREFIX, NAME, COLORS, randomCode, uid, shuffle, pick, esc, fmt, withUnit, money, thumb, keepAwake, Sfx, peerOpts };
})();
