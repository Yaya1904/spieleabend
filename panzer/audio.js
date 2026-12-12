// Blechpanzer – eigene Sounds und Musik, komplett synthetisch (Web Audio)
window.TankAudio = (() => {
  let ctx = null, master = null, sfxBus = null, musBus = null, noiseBuf = null;
  let muted = localStorage.getItem('bp_muted') === '1';
  let musicOn = localStorage.getItem('bp_music') !== '0';
  const n = (m) => 440 * Math.pow(2, (m - 69) / 12);

  function init() {
    if (ctx) { if (ctx.state !== 'running') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.8; master.connect(ctx.destination);
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(master);
    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.9; sfxBus.connect(comp);
    musBus = ctx.createGain(); musBus.gain.value = musicOn ? 0.32 : 0; musBus.connect(comp);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  function tone(freq, dur, o = {}) {
    if (!ctx) return;
    const t0 = ctx.currentTime + (o.at || 0);
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(o.vol || 0.2, t0 + (o.attack || 0.004));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(o.bus || sfxBus);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }
  function noise(dur, o = {}) {
    if (!ctx) return;
    const t0 = (o.t0 !== undefined ? o.t0 : ctx.currentTime) + (o.at || 0);
    const src = ctx.createBufferSource(); src.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = o.filter || 'lowpass';
    f.frequency.setValueAtTime(o.freq || 1000, t0);
    if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t0 + dur);
    f.Q.value = o.q || 0.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(o.vol || 0.3, t0 + (o.attack || 0.004));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(o.bus || sfxBus);
    src.start(t0, Math.random() * 0.5); src.stop(t0 + dur + 0.05);
  }
  let lastShot = 0;
  const fx = {
    shot() {
      const now = ctx.currentTime; if (now - lastShot < 0.03) return; lastShot = now;
      noise(0.09, { filter: 'bandpass', freq: 1600, to: 600, q: 1.2, vol: 0.35 });
      tone(170, 0.11, { to: 60, vol: 0.35, type: 'sine' });
      tone(900, 0.04, { to: 500, vol: 0.06, type: 'square' });
    },
    rocket() {
      noise(0.32, { filter: 'highpass', freq: 900, to: 3000, vol: 0.22, attack: 0.02 });
      tone(220, 0.14, { to: 80, vol: 0.3 });
    },
    bounce() { tone(1900 + Math.random() * 300, 0.06, { to: 1300, vol: 0.1, type: 'triangle' }); },
    fizzle() { noise(0.12, { filter: 'bandpass', freq: 2500, vol: 0.12 }); },
    clash() { tone(2400, 0.08, { to: 1600, vol: 0.12, type: 'triangle' }); tone(3100, 0.06, { vol: 0.06, type: 'sine', at: 0.02 }); noise(0.1, { filter: 'highpass', freq: 2000, vol: 0.12 }); },
    boom() {
      noise(0.9, { freq: 1400, to: 90, vol: 0.6, q: 0.5 });
      tone(110, 0.6, { to: 30, vol: 0.5 });
      tone(2200, 0.05, { vol: 0.08, type: 'square', to: 800 });
    },
    blast() {
      noise(1.3, { freq: 1800, to: 60, vol: 0.7, q: 0.4 });
      tone(80, 0.9, { to: 25, vol: 0.6 });
      noise(0.3, { filter: 'highpass', freq: 3000, vol: 0.15, at: 0.02 });
    },
    mine() { tone(620, 0.04, { type: 'square', vol: 0.08 }); tone(880, 0.08, { type: 'triangle', vol: 0.12, at: 0.05 }); tone(1320, 0.1, { type: 'triangle', vol: 0.1, at: 0.11 }); },
    armed() { tone(1500, 0.06, { type: 'square', vol: 0.09 }); tone(1500, 0.06, { type: 'square', vol: 0.09, at: 0.09 }); },
    crate() { noise(0.25, { filter: 'bandpass', freq: 500, vol: 0.3 }); },
    empty() { tone(300, 0.05, { type: 'square', vol: 0.05 }); },
    beep() { tone(n(81), 0.12, { type: 'triangle', vol: 0.2 }); },
    go() { tone(n(88), 0.35, { type: 'triangle', vol: 0.22 }); tone(n(76), 0.35, { type: 'sine', vol: 0.15 }); },
    join() { [72, 79].forEach((m, i) => tone(n(m), 0.22, { type: 'triangle', vol: 0.18, at: i * 0.08 })); },
    pdead() { [67, 63, 58].forEach((m, i) => tone(n(m), 0.25, { type: 'square', vol: 0.08, at: i * 0.12 })); },
    respawn() { [67, 71, 74, 79].forEach((m, i) => tone(n(m), 0.15, { type: 'triangle', vol: 0.14, at: i * 0.06 })); },
    start() {
      for (let i = 0; i < 8; i++) noise(0.06, { filter: 'highpass', freq: 1800, vol: 0.12 + i * 0.015, at: i * 0.06 });
      [[67, 0.5], [72, 0.62], [76, 0.74], [79, 0.86]].forEach(([m, at]) => tone(n(m), 0.3, { type: 'square', vol: 0.07, at }));
      tone(n(84), 0.7, { type: 'triangle', vol: 0.18, at: 0.98 });
    },
    won() {
      const seq = [72, 76, 79, 84, 79, 84, 88];
      seq.forEach((m, i) => { tone(n(m), 0.3, { type: 'square', vol: 0.06, at: i * 0.11 }); tone(n(m), 0.35, { type: 'triangle', vol: 0.15, at: i * 0.11 }); });
      tone(n(60), 0.9, { type: 'triangle', vol: 0.15, at: 0.66 }); tone(n(67), 0.9, { type: 'triangle', vol: 0.1, at: 0.66 });
    },
    lost() { [72, 71, 70, 69].forEach((m, i) => tone(n(m), 0.4, { type: 'triangle', vol: 0.16, at: i * 0.28, to: i === 3 ? n(64) : 0 })); },
    gameover() { [67, 66, 65, 64, 60].forEach((m, i) => tone(n(m - 12), 0.5, { type: 'square', vol: 0.08, at: i * 0.32 })); tone(n(48), 1.4, { type: 'triangle', vol: 0.2, at: 1.6 }); },
    victory() {
      const mel = [[72, 0], [72, .15], [72, .3], [76, .45], [79, .75], [76, 1.05], [79, 1.2], [84, 1.5]];
      mel.forEach(([m, at]) => { tone(n(m), 0.32, { type: 'square', vol: 0.07, at }); tone(n(m), 0.4, { type: 'triangle', vol: 0.16, at }); });
      [48, 55, 60].forEach((m) => tone(n(m), 1.6, { type: 'triangle', vol: 0.12, at: 1.5 }));
    },
    extra() { [76, 79, 84, 88, 91].forEach((m, i) => tone(n(m), 0.2, { type: 'triangle', vol: 0.16, at: i * 0.07 })); },
  };

  // ---------- Musik: eigene kleine Marsch-Loops pro Welt ----------
  const R = null;
  const SONGS = {
    // Akkorde (Grundton), Melodie in Achteln (32 Schritte = 4 Takte)
    sand: { bpm: 126, chords: [48, 53, 55, 48], mel: [72, R, 76, 79, 77, 76, 74, R, 72, R, 77, 81, 79, 77, 76, R, 74, R, 76, 77, 79, R, 74, 71, 72, 76, 79, 84, 79, R, 72, R], lead: 'square' },
    rug: { bpm: 118, chords: [45, 41, 48, 43], mel: [69, 72, 76, R, 74, 72, 71, R, 69, 72, 77, R, 76, 74, 72, R, 72, 76, 79, R, 77, 76, 74, 72, 71, 74, 79, 77, 76, R, 74, R], lead: 'triangle' },
    table: { bpm: 132, chords: [53, 50, 46, 48], mel: [77, R, 81, R, 84, 81, 77, R, 74, 77, 81, 77, 74, R, 70, R, 70, 74, 77, 81, 82, 81, 79, 77, 76, 79, 84, 79, 76, 72, 74, 76], lead: 'square' },
    snow: { bpm: 112, chords: [50, 46, 43, 45], mel: [74, R, 77, 81, 79, 77, 76, 74, 70, R, 74, 77, 76, 74, 72, 70, 67, 70, 74, 79, 77, 76, 74, 72, 73, 76, 79, 81, 79, 76, 73, R], lead: 'sine' },
    menu: { bpm: 100, chords: [48, 45, 41, 43], mel: [R, 79, R, 76, R, 72, R, 76, R, 81, R, 77, R, 72, R, 77, R, 77, R, 72, R, 69, R, 72, R, 79, R, 74, R, 71, R, 74], lead: 'triangle', soft: true },
  };
  let mus = null;
  function music(name) {
    if (!ctx) init();
    if (!ctx) return;
    if (mus && mus.name === name) return;
    stopMusic();
    const S = SONGS[name]; if (!S) return;
    const g = ctx.createGain(); g.gain.value = 0.0001; g.connect(musBus);
    g.gain.exponentialRampToValueAtTime(1, ctx.currentTime + 1);
    const step = 60 / S.bpm / 2;
    let i = 0, next = ctx.currentTime + 0.15;
    const timer = setInterval(() => {
      while (next < ctx.currentTime + 0.35) {
        const s = i % 32, bar = Math.floor(s / 8), ch = S.chords[bar];
        const o = { bus: g, at: next - ctx.currentTime };
        // Bass (Grundton / Quinte im Marsch-Rhythmus)
        if (s % 2 === 0) tone(n((s % 4 === 0 ? ch : ch + 7) - 12), step * 1.6, { ...o, type: 'triangle', vol: S.soft ? 0.16 : 0.24 });
        // Trommel
        if (!S.soft) {
          if (s % 4 === 0) tone(120, 0.12, { ...o, to: 45, vol: 0.32 });
          if (s % 4 === 2) noise(0.09, { t0: next, filter: 'highpass', freq: 1500, vol: 0.12, bus: g });
          if (s % 8 === 7 && bar === 3) { noise(0.05, { t0: next, filter: 'highpass', freq: 1800, vol: 0.08, bus: g }); noise(0.05, { t0: next + step / 2, filter: 'highpass', freq: 1800, vol: 0.1, bus: g }); }
          if (s % 2 === 1) noise(0.03, { t0: next, filter: 'highpass', freq: 6000, vol: 0.035, bus: g });
        }
        // Begleitakkord
        if (s % 8 === 0) [0, 4, 7].forEach((iv) => tone(n(ch + 12 + iv), step * 7.5, { ...o, type: 'sine', vol: 0.03, attack: 0.08 }));
        // Melodie (Glockenspiel-artig)
        const m = S.mel[s];
        if (m) {
          tone(n(m), step * 1.4, { ...o, type: S.lead, vol: S.lead === 'square' ? 0.035 : 0.08 });
          tone(n(m + 12), step * 0.8, { ...o, type: 'sine', vol: 0.025 });
        }
        next += step; i++;
      }
    }, 90);
    mus = { name, g, timer };
  }
  function stopMusic() {
    if (!mus || !ctx) return;
    const m = mus; mus = null;
    try {
      m.g.gain.cancelScheduledValues(ctx.currentTime);
      m.g.gain.setValueAtTime(Math.max(0.0001, m.g.gain.value), ctx.currentTime);
      m.g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.5);
    } catch (e) {}
    clearInterval(m.timer);
    setTimeout(() => m.g.disconnect(), 800);
  }
  return {
    init, music, stopMusic,
    play(name) { try { if (!ctx) return; fx[name] && fx[name](); } catch (e) {} },
    get muted() { return muted; },
    get musicOn() { return musicOn; },
    setMuted(m) { muted = m; localStorage.setItem('bp_muted', m ? '1' : '0'); if (master) master.gain.value = m ? 0 : 0.8; },
    setMusic(on) { musicOn = on; localStorage.setItem('bp_music', on ? '1' : '0'); if (musBus) musBus.gain.value = on ? 0.32 : 0; },
  };
})();
