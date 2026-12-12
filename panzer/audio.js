// Blechpanzer – eigene Sounds und Musik, komplett synthetisch (Web Audio)
window.TankAudio = (() => {
  let ctx = null, master = null, sfxBus = null, musBus = null, noiseBuf = null;
  let muted = localStorage.getItem('bp_muted') === '1';
  let musicOn = localStorage.getItem('bp_music') !== '0';
  let sfxOn = localStorage.getItem('bp_sfx') !== '0';
  const n = (m) => 440 * Math.pow(2, (m - 69) / 12);

  function init() {
    if (ctx) { if (ctx.state !== 'running') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch (e) {}
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.8; master.connect(ctx.destination);
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(master);
    sfxBus = ctx.createGain(); sfxBus.gain.value = sfxOn ? 0.9 : 0; sfxBus.connect(comp);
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
  // ---------- Fahrgeräusch (Kettenrasseln + Motor) ----------
  let eng = null;
  function engine(level, pitch) {
    if (!ctx) return;
    if (!eng) {
      const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = 1.4;
      const trem = ctx.createGain(); trem.gain.value = 0.5;
      const lfo = ctx.createOscillator(); lfo.type = 'square'; lfo.frequency.value = 14;
      const lg = ctx.createGain(); lg.gain.value = 0.5; lfo.connect(lg); lg.connect(trem.gain);
      const mot = ctx.createOscillator(); mot.type = 'sawtooth'; mot.frequency.value = 52;
      const mf = ctx.createBiquadFilter(); mf.type = 'lowpass'; mf.frequency.value = 160;
      const mg = ctx.createGain(); mg.gain.value = 0.5;
      const out = ctx.createGain(); out.gain.value = 0;
      src.connect(f); f.connect(trem); trem.connect(out);
      mot.connect(mf); mf.connect(mg); mg.connect(out);
      out.connect(sfxBus);
      src.start(); lfo.start(); mot.start();
      eng = { out, lfo, mot, f };
    }
    const t = ctx.currentTime;
    eng.out.gain.setTargetAtTime(Math.min(0.22, level * 0.14), t, 0.08);
    eng.lfo.frequency.setTargetAtTime(8 + pitch * 14, t, 0.1);
    eng.mot.frequency.setTargetAtTime(44 + pitch * 30, t, 0.1);
    eng.f.frequency.setTargetAtTime(320 + pitch * 260, t, 0.1);
  }
  let lastShot = 0;
  const fx = {
    shot() {
      const now = ctx.currentTime; if (now - lastShot < 0.03) return; lastShot = now;
      noise(0.11, { filter: 'bandpass', freq: 1800, to: 500, q: 1.0, vol: 0.5 });
      tone(420, 0.09, { to: 90, vol: 0.4, type: 'sine' });
      tone(160, 0.14, { to: 55, vol: 0.35, type: 'sine' });
      tone(1500, 0.03, { to: 700, vol: 0.08, type: 'square' });
    },
    rocket() {
      noise(0.32, { filter: 'highpass', freq: 900, to: 3000, vol: 0.22, attack: 0.02 });
      tone(220, 0.14, { to: 80, vol: 0.3 });
    },
    bounce() { const f = 1900 + Math.random() * 300; tone(f, 0.09, { to: f * 0.7, vol: 0.18, type: 'triangle' }); tone(f * 1.5, 0.06, { vol: 0.07, type: 'sine' }); noise(0.03, { filter: 'highpass', freq: 4000, vol: 0.08 }); },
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
    beep() { tone(n(81), 0.12, { type: 'triangle', vol: 0.2 }); snare(ctx.currentTime, 0.12, sfxBus); },
    go() {
      [[72, 0], [76, 0.08], [79, 0.16], [84, 0.24]].forEach(([m, at]) => { tone(n(m), 0.3, { type: 'triangle', vol: 0.17, at }); tone(n(m + 12), 0.2, { type: 'sine', vol: 0.05, at }); });
      kick(ctx.currentTime + 0.24, 0.45, sfxBus); noise(1.0, { filter: 'highpass', freq: 5500, vol: 0.18, at: 0.24 });
    },
    join() { [72, 79].forEach((m, i) => tone(n(m), 0.22, { type: 'triangle', vol: 0.18, at: i * 0.08 })); },
    pdead() { [67, 63, 58].forEach((m, i) => tone(n(m), 0.25, { type: 'square', vol: 0.08, at: i * 0.12 })); },
    respawn() { [67, 71, 74, 79].forEach((m, i) => tone(n(m), 0.15, { type: 'triangle', vol: 0.14, at: i * 0.06 })); },
    start() {
      // Trommelwirbel mit Crescendo, dann Schlag + Becken
      const t0 = ctx.currentTime;
      for (let i = 0; i < 52; i++) snare(t0 + i * 0.045, 0.03 + i * 0.0035, sfxBus);
      kick(t0 + 2.36, 0.5, sfxBus); snare(t0 + 2.36, 0.3, sfxBus);
      noise(1.4, { t0: t0 + 2.36, filter: 'highpass', freq: 5000, vol: 0.22 });
      [[72, 2.36], [76, 2.36], [79, 2.36]].forEach(([m, at]) => tone(n(m), 0.5, { type: 'triangle', vol: 0.1, at }));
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
    pickup() { [79, 84, 88].forEach((m, i) => tone(n(m), 0.14, { type: 'triangle', vol: 0.16, at: i * 0.05 })); tone(n(96), 0.3, { vol: 0.05, at: 0.15 }); },
    drop() { tone(n(84), 0.1, { type: 'sine', vol: 0.12 }); tone(n(91), 0.16, { type: 'sine', vol: 0.1, at: 0.07 }); },
    revive() { [60, 64, 67, 72, 76, 79].forEach((m, i) => tone(n(m + 12), 0.22, { type: 'triangle', vol: 0.15, at: i * 0.06 })); },
    perk() { [72, 76, 79, 84].forEach((m, i) => { tone(n(m), 0.5, { type: 'triangle', vol: 0.16, at: i * 0.09 }); tone(n(m + 12), 0.4, { type: 'sine', vol: 0.06, at: i * 0.09 }); }); },
    shieldbreak() { tone(2600, 0.25, { to: 900, type: 'triangle', vol: 0.14 }); noise(0.2, { filter: 'highpass', freq: 3000, vol: 0.12 }); },
    hurt() { tone(300, 0.1, { to: 180, type: 'square', vol: 0.1 }); noise(0.08, { filter: 'bandpass', freq: 1200, vol: 0.2 }); },
    bosshit() { tone(160, 0.22, { to: 70, type: 'square', vol: 0.16 }); noise(0.15, { filter: 'bandpass', freq: 900, vol: 0.3 }); tone(1200, 0.05, { type: 'triangle', vol: 0.08 }); },
    bossdown() { fx.blast(); setTimeout(() => fx.blast(), 250); setTimeout(() => fx.won(), 700); },
    wallhit() { noise(0.1, { filter: 'bandpass', freq: 700, q: 2, vol: 0.25 }); tone(180, 0.06, { type: 'triangle', vol: 0.12 }); },
    ring() { tone(600, 0.3, { to: 1500, type: 'sawtooth', vol: 0.05 }); },
    extra() { [76, 79, 84, 88, 91].forEach((m, i) => tone(n(m), 0.2, { type: 'triangle', vol: 0.16, at: i * 0.07 })); },
  };

  // ---------- Musik: eigene Marsch-Stücke mit Trommel und Flöte ----------
  // Melodie: [Midi-Note (0 = Pause), Länge in 16teln]; 8 Takte à 16 Schritte. Bass: Grundton pro Takt.
  const SONGS = {
    sand: { bpm: 132, bass: [48, 43, 43, 48, 48, 48, 43, 48], mel: [[72, 2], [76, 2], [79, 2], [76, 2], [84, 4], [79, 4], [81, 2], [79, 2], [77, 2], [76, 2], [74, 4], [67, 4], [74, 2], [77, 2], [81, 2], [77, 2], [83, 4], [81, 2], [79, 2], [76, 2], [74, 2], [72, 2], [74, 2], [76, 8], [72, 2], [76, 2], [79, 2], [76, 2], [84, 4], [81, 4], [83, 2], [81, 2], [79, 2], [77, 2], [76, 4], [72, 4], [74, 2], [76, 2], [77, 2], [81, 2], [79, 2], [77, 2], [74, 2], [71, 2], [72, 4], [67, 2], [72, 2], [72, 4], [0, 4]] },
    rug: { bpm: 126, bass: [43, 48, 48, 43, 43, 48, 50, 43], mel: [[79, 2], [74, 2], [79, 2], [83, 2], [81, 4], [79, 4], [76, 2], [79, 2], [78, 2], [76, 2], [74, 8], [72, 2], [76, 2], [79, 2], [76, 2], [81, 4], [78, 4], [79, 4], [74, 2], [71, 2], [67, 8], [71, 2], [74, 2], [79, 2], [74, 2], [83, 4], [79, 4], [84, 2], [83, 2], [81, 2], [79, 2], [76, 4], [72, 4], [74, 2], [78, 2], [81, 2], [78, 2], [84, 2], [81, 2], [78, 2], [74, 2], [79, 4], [74, 2], [71, 2], [67, 4], [0, 4]] },
    hall: { bpm: 132, bass: [41, 46, 48, 41, 50, 41, 48, 41], mel: [[77, 2], [72, 2], [77, 2], [81, 2], [84, 4], [81, 4], [82, 2], [81, 2], [79, 2], [77, 2], [76, 4], [72, 4], [79, 2], [76, 2], [72, 2], [76, 2], [79, 2], [82, 2], [81, 2], [79, 2], [81, 4], [77, 4], [77, 4], [0, 4], [74, 2], [77, 2], [81, 2], [77, 2], [86, 4], [81, 4], [84, 2], [82, 2], [81, 2], [79, 2], [81, 4], [77, 4], [79, 2], [81, 2], [82, 2], [79, 2], [76, 2], [79, 2], [84, 4], [77, 4], [72, 2], [69, 2], [65, 4], [0, 4]] },
    pitch: { bpm: 138, bass: [50, 43, 45, 50, 50, 43, 45, 50], mel: [[74, 2], [74, 2], [78, 2], [81, 2], [86, 4], [81, 4], [83, 2], [81, 2], [79, 2], [78, 2], [76, 4], [69, 4], [76, 2], [76, 2], [79, 2], [83, 2], [81, 4], [79, 4], [78, 2], [76, 2], [74, 2], [76, 2], [78, 8], [74, 2], [74, 2], [78, 2], [81, 2], [86, 4], [83, 4], [79, 2], [83, 2], [81, 2], [79, 2], [78, 4], [74, 4], [76, 2], [78, 2], [79, 2], [81, 2], [83, 2], [81, 2], [79, 2], [76, 2], [74, 4], [69, 2], [74, 2], [74, 4], [0, 4]] },
    snow: { bpm: 140, bells: true, bass: [43, 50, 48, 50, 43, 48, 50, 43], mel: [[71, 2], [74, 2], [79, 2], [74, 2], [83, 2], [81, 2], [79, 4], [81, 2], [79, 2], [78, 2], [79, 2], [81, 8], [81, 2], [84, 2], [83, 2], [81, 2], [79, 2], [78, 2], [76, 4], [74, 2], [76, 2], [78, 2], [81, 2], [79, 8], [79, 2], [79, 2], [83, 2], [86, 2], [84, 4], [81, 4], [83, 2], [81, 2], [79, 2], [76, 2], [74, 4], [79, 4], [76, 2], [79, 2], [78, 2], [81, 2], [79, 2], [83, 2], [81, 4], [79, 4], [74, 2], [71, 2], [67, 4], [0, 4]] },
    boss: { bpm: 150, bass: [50, 45, 50, 45, 50, 43, 46, 45], mel: [[74, 2], [74, 2], [77, 2], [74, 2], [81, 4], [79, 4], [77, 2], [76, 2], [74, 2], [73, 2], [74, 8], [74, 2], [74, 2], [77, 2], [74, 2], [84, 4], [82, 4], [81, 2], [79, 2], [77, 2], [76, 2], [81, 8], [74, 2], [74, 2], [77, 2], [74, 2], [81, 4], [79, 4], [82, 2], [81, 2], [79, 2], [77, 2], [76, 8], [74, 2], [74, 2], [77, 2], [74, 2], [84, 4], [82, 4], [81, 4], [85, 4], [86, 8]], minor: true },
    menu: { bpm: 112, soft: true, bass: [48, 43, 43, 48, 48, 48, 43, 48], mel: [[72, 2], [76, 2], [79, 2], [76, 2], [84, 4], [79, 4], [81, 2], [79, 2], [77, 2], [76, 2], [74, 4], [67, 4], [74, 2], [77, 2], [81, 2], [77, 2], [83, 4], [81, 2], [79, 2], [76, 2], [74, 2], [72, 2], [74, 2], [76, 8], [72, 2], [76, 2], [79, 2], [76, 2], [84, 4], [81, 4], [83, 2], [81, 2], [79, 2], [77, 2], [76, 4], [72, 4], [74, 2], [76, 2], [77, 2], [81, 2], [79, 2], [77, 2], [74, 2], [71, 2], [72, 4], [67, 2], [72, 2], [72, 4], [0, 4]] },
  };
  // Fröhliche Spielzeug-Piccoloflöte: kurz und spritzig, dazu ein Glockenspiel-Tupfer
  function flute(freq, t0, dur, vol, bus) {
    const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), g2 = ctx.createGain(), f = ctx.createBiquadFilter();
    o.type = 'triangle'; o.frequency.value = freq; o2.type = 'square'; o2.frequency.value = freq;
    f.type = 'lowpass'; f.frequency.value = 4200;
    const len = Math.max(0.07, dur * 0.72), end = t0 + len;
    if (len > 0.3) {
      const lfo = ctx.createOscillator(), lg = ctx.createGain();
      lfo.frequency.value = 6.2; lg.gain.setValueAtTime(0, t0); lg.gain.linearRampToValueAtTime(freq * 0.004, t0 + 0.2);
      lfo.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency); lfo.start(t0); lfo.stop(end + 0.05);
    }
    g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.012); g.gain.exponentialRampToValueAtTime(vol * 0.6, t0 + 0.09);
    g.gain.setValueAtTime(vol * 0.6, Math.max(t0 + 0.1, end - 0.04)); g.gain.linearRampToValueAtTime(0.0001, end);
    g2.gain.value = 0.16;
    o.connect(f); o2.connect(g2); g2.connect(f); f.connect(g); g.connect(bus);
    o.start(t0); o2.start(t0); o.stop(end + 0.05); o2.stop(end + 0.05);
    // Glockenspiel
    const gl = ctx.createOscillator(), gg = ctx.createGain();
    gl.type = 'sine'; gl.frequency.value = freq * 2;
    gg.gain.setValueAtTime(vol * 0.32, t0); gg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.35);
    gl.connect(gg); gg.connect(bus); gl.start(t0); gl.stop(t0 + 0.4);
  }
  function snare(t0, vol, bus) {
    noise(0.13, { t0, filter: 'bandpass', freq: 1900, q: 0.7, vol, bus });
    const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(200, t0); o.frequency.exponentialRampToValueAtTime(120, t0 + 0.06);
    g.gain.setValueAtTime(vol * 0.6, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.07); o.connect(g); g.connect(bus); o.start(t0); o.stop(t0 + 0.1);
  }
  function kick(t0, vol, bus) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(115, t0); o.frequency.exponentialRampToValueAtTime(42, t0 + 0.16);
    g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.2); o.connect(g); g.connect(bus); o.start(t0); o.stop(t0 + 0.25);
  }
  function pluck(freq, t0, dur, vol, bus) {
    const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    o.type = 'triangle'; o.frequency.value = freq; f.type = 'lowpass'; f.frequency.value = 900;
    g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(f); f.connect(g); g.connect(bus); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  let mus = null, intense = false;
  function music(name) {
    if (!ctx) init();
    if (!ctx) return;
    if (mus && mus.name === name) return;
    stopMusic();
    const S = SONGS[name]; if (!S) return;
    const g = ctx.createGain(); g.gain.value = 0.0001; g.connect(musBus);
    g.gain.exponentialRampToValueAtTime(1, ctx.currentTime + 0.8);
    // Melodie in Schritt-Tabelle umrechnen
    const notes = new Map(); let pos = 0;
    for (const [m, len] of S.mel) { if (m) notes.set(pos, [m, len]); pos += len; }
    const total = Math.max(128, pos);
    const step = 60 / S.bpm / 4;
    let i = 0, next = ctx.currentTime + 0.12;
    const timer = setInterval(() => {
      while (next < ctx.currentTime + 0.3) {
        const s = i % total, bar = Math.floor(s / 16) % 8, b16 = s % 16;
        const root = S.bass[bar];
        // Trommeln (fröhlicher Marsch)
        const dv = S.soft ? 0.45 : 1;
        if (b16 === 0 || b16 === 8) kick(next, 0.3 * dv, g);
        if (b16 === 4 || b16 === 12) snare(next, 0.13 * dv, g);
        if (!S.soft && b16 === 14 && bar % 2 === 1) { snare(next, 0.06, g); snare(next + step, 0.08, g); }
        if (!S.soft && bar === 7 && b16 >= 8) { snare(next, 0.04 + (b16 - 8) * 0.012, g); snare(next + step / 2, 0.04 + (b16 - 8) * 0.012, g); }
        if (b16 % 2 === 0) noise(0.025, { t0: next, filter: 'highpass', freq: 7000, vol: S.soft ? 0.018 : 0.03, bus: g });
        if (S.bells && b16 % 2 === 0) { tone(n(100), 0.06, { type: 'sine', vol: 0.02, bus: g, at: next - ctx.currentTime }); noise(0.04, { t0: next, filter: 'bandpass', freq: 9000, q: 3, vol: 0.05, bus: g }); }
        if (intense && b16 % 2 === 1) snare(next, 0.06, g);
        // Humpta: Bass auf 1 und 3, Akkord auf 2 und 4
        if (b16 === 0 || b16 === 8) pluck(n((b16 === 0 ? root : root + 7) - 12), next, step * 3, S.soft ? 0.16 : 0.24, g);
        if (b16 === 4 || b16 === 12) [0, S.minor ? 3 : 4, 7].forEach((iv) => pluck(n(root + 12 + iv), next, step * 1.5, S.soft ? 0.03 : 0.045, g));
        // Melodie
        const nt = notes.get(s);
        if (nt) flute(n(nt[0]), next, nt[1] * step, S.soft ? 0.07 : 0.1, g);
        next += step; i++;
      }
    }, 80);
    mus = { name, g, timer };
  }
  function stopMusic() {
    intense = false;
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
    init, music, stopMusic, setIntense(v) { intense = !!v; }, engine(l, p) { try { engine(l, p); } catch (e) {} },
    play(name) { try { if (!ctx) return; fx[name] && fx[name](); } catch (e) {} },
    get muted() { return muted; },
    get musicOn() { return musicOn; },
    setMuted(m) { muted = m; localStorage.setItem('bp_muted', m ? '1' : '0'); if (master) master.gain.value = m ? 0 : 0.8; },
    get sfxOn() { return sfxOn; },
    setSfx(on) { sfxOn = on; localStorage.setItem('bp_sfx', on ? '1' : '0'); if (sfxBus) sfxBus.gain.value = on ? 0.9 : 0; },
    setMusic(on) { musicOn = on; localStorage.setItem('bp_music', on ? '1' : '0'); if (musBus) musBus.gain.value = on ? 0.32 : 0; },
  };
})();
