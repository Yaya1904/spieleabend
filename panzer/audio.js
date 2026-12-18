// Blechpanzer – eigene Sounds (Web Audio) und Marschmusik mit echten Instrumenten-Samples (CC0, siehe samples.js)
window.TankAudio = (() => {
  let ctx = null, master = null, sfxBus = null, musBus = null, noiseBuf = null;
  let outBus = null, revOut = null, songBus = null, hvBus = null, hv = null; const tailBuses = {}; // Nachhall im Freien, Lied-Bus (wird für die Mausfreunde leiser), Mausfreunde-Musik
  let muted = localStorage.getItem('bp_muted') === '1';
  let musicOn = localStorage.getItem('bp_music') !== '0';
  let sfxOn = localStorage.getItem('bp_sfx') !== '0';
  const n = (m) => 440 * Math.pow(2, (m - 69) / 12);

  function init() {
    if (ctx) { if (ctx.state !== 'running') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    // 'playback': Ton läuft auch per AirPlay stabil weiter und wird nicht vom Stumm-Schalter/anderen Apps abgewürgt
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    ctx = new AC();
    try { ctx.onstatechange = () => { if (ctx.state !== 'running' && ctx.state !== 'closed') ctx.resume().catch(() => {}); }; } catch (e) {}
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    buildGraph();
    loadSamples(); loadSfx();
  }
  // Signalweg (Busse, Kompressor, Hall). Kann neu gebaut werden, falls er hängen bleibt.
  let probe = null, probeBuf = null;
  function buildGraph() {
    if (master) { try { master.disconnect(); } catch (e) {} }
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.8; master.connect(ctx.destination);
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(master);
    probe = ctx.createAnalyser(); probe.fftSize = 256; probeBuf = new Float32Array(probe.fftSize); comp.connect(probe);
    sfxBus = ctx.createGain(); sfxBus.gain.value = sfxOn ? 0.9 : 0; sfxBus.connect(comp);
    scoreBus = null; scBus = null; for (const n in LOOPS) delete LOOPS[n]; for (const n in MV) delete MV[n]; if (sc) { clearInterval(sc.timer); sc = null; }
    musBus = ctx.createGain(); musBus.gain.value = musicOn ? 0.32 : 0; musBus.connect(comp);
    songBus = ctx.createGain(); songBus.connect(musBus); revOut = null; for (const k in tailBuses) delete tailBuses[k];
    if (hv) { clearInterval(hv.timer); hv = null; } hvBus = ctx.createGain(); hvBus.gain.value = sfxOn || musicOn ? HV_GAIN : 0; hvBus.connect(comp);
    // Hall für Musik und Jingles
    try {
      rev = makeReverb(); const rg = ctx.createGain(); rg.gain.value = 0.9; rev.connect(rg); rg.connect(comp);
      const ms = ctx.createGain(); ms.gain.value = 0.28; musBus.connect(ms); ms.connect(rev);
      jBus = ctx.createGain(); jBus.gain.value = 0.55; jBus.connect(sfxBus);
      jSend = ctx.createGain(); jSend.gain.value = sfxOn ? 0.25 : 0; jBus.connect(jSend); jSend.connect(rev);
      const hs = ctx.createGain(); hs.gain.value = 0.5; hvBus.connect(hs); hs.connect(rev);
    } catch (e) { jBus = sfxBus; }
  }
  // Wächter: hängt der Kontext (iPad unterbricht Ton z. B. bei AirPlay-Aussetzern) oder steckt ein ungültiger Wert im Signalweg,
  // wird fortgesetzt bzw. der Signalweg neu aufgebaut – ohne dass jemand das iPad antippen muss.
  let lastCheck = 0, badSince = 0, rebuilds = 0;
  function tick() {
    if (!ctx) return;
    const now = performance.now(); if (now - lastCheck < 1000) return; lastCheck = now;
    if (ctx.state !== 'running') {
      if (!badSince) badSince = now;
      ctx.resume().catch(() => {});
    } else badSince = 0;
    try {
      probe.getFloatTimeDomainData(probeBuf);
      let bad = false; for (let i = 0; i < probeBuf.length; i++) if (!isFinite(probeBuf[i])) { bad = true; break; }
      if (bad) rebuild();
    } catch (e) {}
  }
  function rebuild() {
    rebuilds++;
    const song = mus && mus.name;
    try { stopMusic(); } catch (e) {}
    try { if (eng) { eng.out.disconnect(); eng = null; } } catch (e) { eng = null; }
    try { if (mis) { mis.out.disconnect(); mis = null; } } catch (e) { mis = null; }
    buildGraph();
    if (song) setTimeout(() => music(song), 300);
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
    osc.connect(g); g.connect(o.bus || outBus || sfxBus);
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
    src.connect(f); f.connect(g); g.connect(o.bus || outBus || sfxBus);
    src.loop = true; src.start(t0, Math.random() * 0.5); src.stop(t0 + dur + 0.05);
  }
  // ---------- Fahrgeräusch (Kettenrasseln + Motor) ----------
  let eng = null;
  function engine(level, pitch) { if (ctx) motor('maus', level, pitch); }
  function engineOld(level, pitch) {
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
    if (!isFinite(level)) level = 0; if (!isFinite(pitch)) pitch = 0;
    const t = ctx.currentTime;
    eng.out.gain.setTargetAtTime(Math.min(0.22, level * 0.14), t, 0.08);
    eng.lfo.frequency.setTargetAtTime(8 + pitch * 14, t, 0.1);
    eng.mot.frequency.setTargetAtTime(44 + pitch * 30, t, 0.1);
    eng.f.frequency.setTargetAtTime(320 + pitch * 260, t, 0.1);
  }
  // ---------- Helikopter: Rotor-Wummern (eigener Klang) ----------
  let rot = null;
  function rotor(n, move) {
    if (!ctx) return;
    if (!rot) {
      const out = ctx.createGain(); out.gain.value = 0; out.connect(sfxBus);
      // Blattschlag: tiefes Rauschen, rhythmisch zerhackt (Rechteck-LFO), dazu ein Bass-Puls im gleichen Takt
      const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520; lp.Q.value = 1.2;
      const chop = ctx.createGain(); chop.gain.value = 0;
      const lfo = ctx.createOscillator(); lfo.type = 'square'; lfo.frequency.value = 12.5;
      const lg = ctx.createGain(); lg.gain.value = 0.5; lfo.connect(lg); lg.connect(chop.gain);
      const off = ctx.createConstantSource ? ctx.createConstantSource() : null; if (off) { off.offset.value = 0.5; off.connect(chop.gain); off.start(); }
      src.connect(lp); lp.connect(chop); chop.connect(out);
      const thump = ctx.createOscillator(); thump.type = 'sine'; thump.frequency.value = 50;
      const tg = ctx.createGain(); tg.gain.value = 0; const tl = ctx.createGain(); tl.gain.value = 0.35; lfo.connect(tl); tl.connect(tg.gain);
      thump.connect(tg); tg.connect(out);
      // Turbine: leises, hohes Pfeifen
      const tur = ctx.createOscillator(); tur.type = 'triangle'; tur.frequency.value = 1180; const tug = ctx.createGain(); tug.gain.value = 0.025; tur.connect(tug); tug.connect(out);
      src.start(); lfo.start(); thump.start(); tur.start();
      rot = { out, lfo, lp, tur };
    }
    const t = ctx.currentTime;
    rot.out.gain.setTargetAtTime(n > 0 ? Math.min(0.5, 0.3 + 0.1 * n) : 0, t, n > 0 ? 0.25 : 0.4);
    rot.lfo.frequency.setTargetAtTime(12 + (move || 0) * 3, t, 0.3);
    rot.lp.frequency.setTargetAtTime(480 + (move || 0) * 260, t, 0.3);
    rot.tur.frequency.setTargetAtTime(1150 + (move || 0) * 120, t, 0.3);
  }
  // ---------- Rakete: Ladeton und Fluggeräusch (Dauertöne) ----------
  let mis = null;
  function missile(n, charge) {
    if (!ctx) return;
    if (!isFinite(charge)) charge = 0; if (!isFinite(n)) n = 0;
    if (!mis) {
      const out = ctx.createGain(); out.gain.value = 0; out.connect(sfxBus);
      // Fluggeräusch: Rauschen durch wanderndes Bandpass + tiefes Brummen
      const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.9;
      const fg = ctx.createGain(); fg.gain.value = 0; src.connect(f); f.connect(fg); fg.connect(out);
      const rum = ctx.createOscillator(); rum.type = 'sawtooth'; rum.frequency.value = 46;
      const rl = ctx.createBiquadFilter(); rl.type = 'lowpass'; rl.frequency.value = 170;
      const rg = ctx.createGain(); rg.gain.value = 0; rum.connect(rl); rl.connect(rg); rg.connect(out);
      // Ladeton: zwei leicht verstimmte Töne, die steigen
      const c1 = ctx.createOscillator(), c2 = ctx.createOscillator(); c1.type = 'triangle'; c2.type = 'sawtooth';
      const cl = ctx.createBiquadFilter(); cl.type = 'lowpass'; cl.frequency.value = 1800;
      const cg = ctx.createGain(); cg.gain.value = 0; c1.connect(cl); c2.connect(cl); cl.connect(cg); cg.connect(out);
      const trem = ctx.createOscillator(), tg = ctx.createGain(); trem.frequency.value = 9; tg.gain.value = 0; trem.connect(tg); tg.connect(cg.gain);
      src.start(); rum.start(); c1.start(); c2.start(); trem.start();
      out.gain.value = 1;
      mis = { fg, rg, f, rum, cg, c1, c2, tg, trem };
    }
    const t = ctx.currentTime, fly = n > 0;
    mis.fg.gain.setTargetAtTime(fly ? 0.32 : 0, t, 0.08);
    mis.rg.gain.setTargetAtTime(fly ? 0.18 : 0, t, 0.08);
    mis.f.frequency.setTargetAtTime(fly ? 700 + 500 * Math.sin(t * 7) : 900, t, 0.05);
    mis.rum.frequency.setTargetAtTime(fly ? 44 + 7 * Math.sin(t * 5) : 42, t, 0.05);
    const ch = charge > 0;
    mis.cg.gain.setTargetAtTime(ch ? 0.05 + charge * 0.08 : 0, t, 0.03);
    mis.tg.gain.setTargetAtTime(ch ? 0.02 + charge * 0.04 : 0, t, 0.03);
    mis.c1.frequency.setTargetAtTime(220 + charge * 660, t, 0.03);
    mis.c2.frequency.setTargetAtTime(223 + charge * 662, t, 0.03);
    mis.trem.frequency.setTargetAtTime(7 + charge * 16, t, 0.05);
  }
  let lastShot = 0;
  const fx = {
    // ---- neue Geräusche (Story, Rätsel, Menü)
    lob() { tone(150, 0.18, { to: 60, vol: 0.4 }); noise(0.15, { filter: 'lowpass', freq: 700, vol: 0.3 }); tone(1400, 0.9, { to: 500, vol: 0.05, type: 'sine', at: 0.15 }); },
    shellboom() { fx.blast(); },
    empthrow() { tone(600, 0.25, { to: 1400, vol: 0.12, type: 'triangle' }); },
    emp() { tone(1800, 0.5, { to: 120, vol: 0.18, type: 'sawtooth' }); tone(90, 0.5, { to: 40, vol: 0.4 }); noise(0.45, { filter: 'bandpass', freq: 3000, to: 400, q: 3, vol: 0.3 }); },
    stun() { [0, 0.07, 0.14].forEach((at) => tone(2600, 0.05, { to: 1800, vol: 0.06, type: 'square', at })); },
    clang() { tone(1250, 0.35, { to: 1200, vol: 0.16, type: 'triangle' }); tone(2480, 0.25, { vol: 0.06, type: 'sine' }); noise(0.05, { filter: 'highpass', freq: 3000, vol: 0.12 }); },
    drillhit() { noise(0.12, { filter: 'bandpass', freq: 2200, q: 2, vol: 0.25 }); tone(140, 0.1, { to: 90, vol: 0.2, type: 'sawtooth' }); },
    drillon() { tone(80, 0.25, { to: 220, vol: 0.2, type: 'sawtooth' }); },
    drilloff() { tone(220, 0.2, { to: 70, vol: 0.12, type: 'sawtooth' }); },
    split() { tone(500, 0.08, { to: 900, vol: 0.2, type: 'triangle' }); tone(700, 0.1, { to: 1200, vol: 0.15, type: 'triangle', at: 0.08 }); },
    summon() { noise(0.8, { filter: 'bandpass', freq: 300, to: 2000, vol: 0.25, attack: 0.3 }); },
    repair() { [0, 0.06, 0.12, 0.18].forEach((at, i) => tone(900 + i * 150, 0.04, { vol: 0.08, type: 'square', at })); },
    door() { tone(70, 0.5, { to: 45, vol: 0.4 }); noise(0.6, { filter: 'lowpass', freq: 500, vol: 0.25 }); tone(330, 0.6, { to: 260, vol: 0.06, type: 'sawtooth', at: 0.1 }); },
    gate() { noise(0.7, { filter: 'bandpass', freq: 1500, to: 800, q: 4, vol: 0.2 }); tone(110, 0.4, { vol: 0.25, at: 0.5 }); },
    rockbreak() { noise(0.4, { filter: 'lowpass', freq: 1200, to: 200, vol: 0.5 }); tone(90, 0.3, { to: 40, vol: 0.4 }); },
    wrong() { tone(140, 0.35, { vol: 0.25, type: 'sawtooth' }); tone(147, 0.35, { vol: 0.2, type: 'sawtooth' }); },
    zap() { tone(3000, 0.06, { to: 1500, vol: 0.06, type: 'square' }); },
    switchon() { tone(400, 0.3, { to: 1600, vol: 0.12, type: 'triangle' }); },
    fire() { noise(1.5, { filter: 'lowpass', freq: 600, to: 2500, vol: 0.35, attack: 0.6 }); },
    nav() { tone(1320, 0.05, { vol: 0.05, type: 'sine' }); tone(2640, 0.03, { vol: 0.02, type: 'sine' }); },
    select() { tone(880, 0.12, { vol: 0.08, type: 'sine' }); tone(1320, 0.18, { vol: 0.06, type: 'sine', at: 0.05 }); },
    back() { tone(660, 0.1, { to: 440, vol: 0.06, type: 'sine' }); },
    enter() {
      // tiefes, basslastiges „Eintauchen“ beim Spielstart (eigener Klang)
      tone(72, 2.8, { to: 27, vol: 0.55, attack: 0.015 }); tone(48, 3.4, { to: 24, vol: 0.45, attack: 0.03 });
      tone(36.7, 3.8, { vol: 0.3, attack: 0.4, at: 0.1 });
      noise(2.6, { filter: 'lowpass', freq: 320, to: 45, q: 2.5, vol: 0.22, attack: 0.02 });
      noise(1.6, { filter: 'bandpass', freq: 2400, to: 300, q: 0.9, vol: 0.05, attack: 0.25 });
    },
    boot() {
      // eigenes Start-Klangbild: tiefer Puls, aufsteigender Flächenklang, glitzernder Akkord
      noise(3.2, { filter: 'bandpass', freq: 120, to: 2400, q: 1.2, vol: 0.12, attack: 2.4 });
      tone(41.2, 3.4, { vol: 0.35, attack: 1.2 }); tone(55, 3.6, { vol: 0.22, at: 0.8, attack: 1.4 });
      [65.4, 98, 130.8, 196, 246.9, 329.6].forEach((f, i) => { tone(f, 4.2 - i * 0.2, { vol: 0.06, type: 'triangle', at: 0.6 + i * 0.25, attack: 1.2 }); tone(f * 1.006, 4 - i * 0.2, { vol: 0.04, type: 'sawtooth', at: 0.6 + i * 0.25, attack: 1.5 }); });
    },
    shot() {
      // Blaster-Schuss (eigener Klang): schneller Abwärts-Sweep zweier verstimmter Sägezähne durch ein Resonanzfilter, dazu ein tiefer Stoß
      const now = ctx.currentTime; if (now - lastShot < 0.03) return; lastShot = now;
      const v = 0.92 + Math.random() * 0.16, t0 = now, out = jBus || sfxBus;
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 7; f.frequency.setValueAtTime(3200 * v, t0); f.frequency.exponentialRampToValueAtTime(420, t0 + 0.17);
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.42, t0 + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.2);
      [0, 11].forEach((det) => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.detune.value = det * 10; o.frequency.setValueAtTime(1500 * v, t0); o.frequency.exponentialRampToValueAtTime(140, t0 + 0.18); o.connect(f); o.start(t0); o.stop(t0 + 0.22); });
      f.connect(g); g.connect(out);
      tone(120 * v, 0.16, { to: 38, vol: 0.5, type: 'sine' });
      noise(0.035, { filter: 'highpass', freq: 2500, vol: 0.14 });
    },
    mg() {
      // MG-Feuerstoß: harter, trockener Knall mit metallischem Klick (je Kugel)
      tone(170 + Math.random() * 30, 0.07, { to: 60, vol: 0.4, type: 'sine' });
      noise(0.06, { filter: 'bandpass', freq: 2600 + Math.random() * 600, q: 1.4, vol: 0.32 });
      tone(3200, 0.015, { vol: 0.05, type: 'square' });
    },
    mghit() { noise(0.04, { filter: 'highpass', freq: 3500, vol: 0.12 }); tone(1800 + Math.random() * 400, 0.03, { vol: 0.05, type: 'triangle' }); },
    casing() { const f = 4200 + Math.random() * 1500; tone(f, 0.05, { vol: 0.025, type: 'sine' }); tone(f * 1.33, 0.04, { vol: 0.015, type: 'sine', at: 0.05 }); },
    treefall() { noise(0.05, { filter: 'highpass', freq: 2500, vol: 0.24 }); noise(0.1, { filter: 'bandpass', freq: 900, vol: 0.2, at: 0.04 }); tone(190, 0.28, { to: 85, type: 'sawtooth', vol: 0.045, at: 0.05 }); noise(0.5, { filter: 'highpass', freq: 3200, vol: 0.07, at: 0.15, attack: 0.12 }); tone(72, 0.22, { to: 40, vol: 0.2, type: 'sine', at: 0.46 }); noise(0.14, { filter: 'lowpass', freq: 320, vol: 0.2, at: 0.46 }); },
    bombdrop() { tone(1900, 0.7, { to: 500, vol: 0.06, type: 'sine' }); noise(0.15, { filter: 'lowpass', freq: 600, vol: 0.15 }); },
    rocket() {
      // Raketenstart: tiefer Druckstoß und aufsteigendes Fauchen
      tone(95, 0.55, { to: 34, vol: 0.6, attack: 0.01 }); tone(48, 0.8, { to: 26, vol: 0.45, attack: 0.02 });
      noise(0.6, { filter: 'lowpass', freq: 260, to: 2600, q: 1.5, vol: 0.35, attack: 0.03 });
      noise(0.25, { filter: 'highpass', freq: 3500, vol: 0.1, at: 0.02 });
    },
    bounce() { const f = 1900 + Math.random() * 300; tone(f, 0.09, { to: f * 0.7, vol: 0.18, type: 'triangle' }); tone(f * 1.5, 0.06, { vol: 0.07, type: 'sine' }); noise(0.03, { filter: 'highpass', freq: 4000, vol: 0.08 }); },
    fizzle() { noise(0.12, { filter: 'bandpass', freq: 2500, vol: 0.12 }); },
    clash() { tone(2400, 0.08, { to: 1600, vol: 0.12, type: 'triangle' }); tone(3100, 0.06, { vol: 0.06, type: 'sine', at: 0.02 }); noise(0.1, { filter: 'highpass', freq: 2000, vol: 0.12 }); },
    boom() {
      // Panzer verpufft: satter, tiefer Knall mit Nachgrollen
      noise(1.1, { freq: 2200, to: 70, vol: 0.65, q: 0.6 });
      tone(95, 0.9, { to: 24, vol: 0.65, attack: 0.005 }); tone(52, 1.3, { to: 22, vol: 0.4, attack: 0.02 });
      noise(0.9, { filter: 'bandpass', freq: 380, to: 120, q: 1.2, vol: 0.25, at: 0.12, attack: 0.08, bus: jBus || sfxBus });
      tone(1900, 0.06, { vol: 0.06, type: 'square', to: 700 });
    },
    blast() {
      // große Detonation (Mine, Rakete, Fass): kurzes Ansaugen, dann ein metallisch singender Tiefton-Schlag mit langem Nachhall
      const t0 = ctx.currentTime, out = jBus || sfxBus;
      noise(0.12, { filter: 'bandpass', freq: 600, to: 3000, q: 2, vol: 0.12, attack: 0.1 });
      noise(1.6, { freq: 2600, to: 50, vol: 0.75, q: 0.5, at: 0.11 });
      tone(78, 1.4, { to: 21, vol: 0.75, at: 0.11, attack: 0.004 });
      [55, 87.3, 138.6, 220.4, 349].forEach((fq, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(fq, t0 + 0.11); o.frequency.exponentialRampToValueAtTime(fq * 0.82, t0 + 2.2);
        g.gain.setValueAtTime(0.0001, t0 + 0.11); g.gain.exponentialRampToValueAtTime(0.16 / (1 + i * 0.5), t0 + 0.13); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.3 - i * 0.2);
        o.connect(g); g.connect(out); o.start(t0 + 0.11); o.stop(t0 + 2.4);
      });
      noise(0.35, { filter: 'highpass', freq: 3200, vol: 0.14, at: 0.12 });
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
    // Ersatz, solange die Instrumente noch laden (sonst wären Rätsel-Lösung und Ausbau kurz stumm)
    solved() { [72, 76, 79, 84, 88].forEach((m, i) => { tone(n(m), 0.6, { type: 'triangle', vol: 0.15, at: i * 0.08 }); tone(n(m + 12), 0.5, { type: 'sine', vol: 0.06, at: i * 0.08 }); }); },
    upgrade() { [60, 64, 67, 72, 76, 79, 84].forEach((m, i) => { tone(n(m), 0.7, { type: 'triangle', vol: 0.14, at: i * 0.06 }); tone(n(m + 24), 0.5, { type: 'sine', vol: 0.04, at: i * 0.06 }); }); [60, 64, 67].forEach((m) => tone(n(m), 1.1, { type: 'triangle', vol: 0.08, at: 0.45 })); },
    shieldbreak() { tone(2600, 0.25, { to: 900, type: 'triangle', vol: 0.14 }); noise(0.2, { filter: 'highpass', freq: 3000, vol: 0.12 }); },
    // Mäuse und Käse
    squeak() { const f = 2300 + Math.random() * 700; tone(f, 0.09, { to: f * 1.35, type: 'sine', vol: 0.09 }); tone(f * 1.3, 0.07, { to: f * 1.05, type: 'sine', vol: 0.07, at: 0.08 }); },
    cheese() { const f = 1500 + Math.random() * 300; tone(f, 0.06, { to: f * 1.6, type: 'sine', vol: 0.1 }); tone(f * 2, 0.08, { type: 'triangle', vol: 0.04, at: 0.04 }); },
    cheesebig() { [79, 84, 88, 91].forEach((m, i) => tone(n(m + 12), 0.18, { type: 'sine', vol: 0.11, at: i * 0.06 })); fx.squeak(); },
    // Werkstatt: jede Ausbaurichtung klingt anders (eigene Klänge, morgen ggf. durch Aufnahmen ersetzt)
    reload() { // Munition: Magazin rastet ein, Verschluss wird durchgeladen
      noise(0.05, { filter: 'bandpass', freq: 2400, q: 3, vol: 0.35 }); tone(180, 0.06, { to: 90, vol: 0.3 });
      noise(0.05, { filter: 'bandpass', freq: 3200, q: 4, vol: 0.3, at: 0.16 }); noise(0.07, { filter: 'bandpass', freq: 1700, q: 3, vol: 0.35, at: 0.24 }); tone(140, 0.08, { to: 70, vol: 0.3, at: 0.24 });
    },
    armor() { // Panzerung: Schuss prallt singend von der Platte ab
      noise(0.03, { filter: 'highpass', freq: 3000, vol: 0.3 }); tone(160, 0.12, { to: 70, vol: 0.35 });
      tone(3400, 0.55, { to: 2300, vol: 0.12, type: 'sine', at: 0.01 }); tone(5100, 0.35, { to: 4200, vol: 0.05, type: 'sine', at: 0.01 });
    },
    rev() { tone(70, 0.6, { to: 190, vol: 0.25, type: 'sawtooth', attack: 0.05 }); noise(0.6, { filter: 'bandpass', freq: 300, to: 900, q: 2, vol: 0.18, attack: 0.05 }); },
    lockon() { [0, 0.09, 0.18].forEach((at, k) => tone(1400 + k * 300, 0.06, { vol: 0.08, type: 'square', at })); tone(2600, 0.25, { vol: 0.07, type: 'sine', at: 0.3 }); noise(0.4, { filter: 'highpass', freq: 1500, to: 5000, vol: 0.12, at: 0.3, attack: 0.1 }); },
    clunk() { tone(110, 0.15, { to: 60, vol: 0.4 }); noise(0.08, { filter: 'lowpass', freq: 900, vol: 0.3 }); tone(1300, 0.06, { vol: 0.06, type: 'square', at: 0.18 }); tone(1300, 0.06, { vol: 0.06, type: 'square', at: 0.3 }); },
    charge() { tone(300, 0.5, { to: 2400, vol: 0.08, type: 'sawtooth', attack: 0.05 }); tone(2400, 0.2, { vol: 0.07, type: 'sine', at: 0.5 }); },
    spinup() { tone(30, 1.2, { to: 90, vol: 0.3, type: 'sawtooth', attack: 0.2 }); [0, 0.25, 0.45, 0.6, 0.72, 0.82, 0.9, 0.97].forEach((at) => noise(0.05, { filter: 'lowpass', freq: 500, vol: 0.25, at })); },
    rankup() { // Stufe voll: kurzer militärischer Wirbel + Akkord
      [0, 0.05, 0.1, 0.15, 0.2].forEach((at) => noise(0.04, { filter: 'bandpass', freq: 1800, q: 1, vol: 0.18, at }));
      [60, 64, 67, 72].forEach((m) => tone(n(m), 0.9, { type: 'sawtooth', vol: 0.05, at: 0.26, attack: 0.02 })); tone(n(36), 0.9, { vol: 0.3, at: 0.26 });
    },
    pauseon() { tone(520, 0.12, { to: 260, vol: 0.12, type: 'triangle' }); tone(130, 0.25, { vol: 0.2, at: 0.02 }); },
    buy() { [84, 91].forEach((m, i) => tone(n(m + 12), 0.2, { type: 'triangle', vol: 0.12, at: i * 0.07 })); noise(0.12, { filter: 'highpass', freq: 6000, vol: 0.08, at: 0.12 }); setTimeout(() => fx.squeak(), 180); },
    patter() { noise(0.025, { filter: 'bandpass', freq: 3200 + Math.random() * 900, q: 2, vol: 0.07 }); },
    alarm() { [0, 0.16, 0.32].forEach((at) => tone(880, 0.12, { to: 1320, type: 'square', vol: 0.06, at })); tone(220, 0.5, { to: 110, type: 'sawtooth', vol: 0.08 }); },
    boost() { noise(0.5, { filter: 'bandpass', freq: 380, to: 2800, q: 1.4, vol: 0.3, attack: 0.05 }); tone(85, 0.55, { to: 250, type: 'sawtooth', vol: 0.16, attack: 0.03 }); tone(60, 0.3, { to: 40, vol: 0.35 }); noise(0.9, { filter: 'highpass', freq: 5200, vol: 0.05, attack: 0.25, at: 0.3 }); },
    avwarn() { noise(1.1, { filter: 'lowpass', freq: 220, to: 600, vol: 0.35, attack: 0.3 }); tone(60, 1, { to: 45, vol: 0.2 }); },
    snowpuff() { noise(0.35, { filter: 'highpass', freq: 1800, vol: 0.18 }); noise(0.25, { filter: 'lowpass', freq: 500, vol: 0.2 }); },
    ultimate() { // Mausfreunde gerufen: Pfiff auf zwei Fingern, tiefer Schub (das Spiel hält an); die Musik dazu spielt heaven()
      tone(1900, 0.16, { to: 2900, type: 'sine', vol: 0.11 }); tone(2900, 0.24, { to: 3500, type: 'sine', vol: 0.1, at: 0.2 });
      tone(92, 0.55, { to: 52, vol: 0.2 }); },
    ultgo() { // der Zug läuft los: Getrappel vieler kleiner Pfoten, dazwischen Quieker
      for (let i = 0; i < 92; i++) { const at = i * 0.036 + Math.random() * 0.02, k = Math.sin(Math.min(1, at / 3.4) * Math.PI); noise(0.022, { filter: 'bandpass', freq: 2400 + Math.random() * 1600, q: 2, vol: 0.025 + 0.05 * k, at }); }
      noise(3.2, { filter: 'lowpass', freq: 240, vol: 0.1, attack: 0.6 });
      for (let i = 0; i < 9; i++) setTimeout(() => fx.squeak(), 150 + i * 330 + Math.random() * 150); },
    // Bienennest platzt: dumpfes Knacken und Schmatzen; danach summt der Schwarm fünf Sekunden lang wütend
    hive() { noise(0.12, { filter: 'bandpass', freq: 900, q: 1.2, vol: 0.3 }); tone(210, 0.18, { to: 70, vol: 0.3 }); noise(0.3, { filter: 'lowpass', freq: 500, to: 160, vol: 0.2, at: 0.05 }); },
    bees() {
      const t0 = ctx.currentTime, dur = 5, out = ctx.createGain(); out.gain.setValueAtTime(0.0001, t0); out.gain.linearRampToValueAtTime(0.2, t0 + 0.25); out.gain.setValueAtTime(0.2, t0 + dur - 1.2); out.gain.linearRampToValueAtTime(0.0001, t0 + dur);
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 0.7; bp.connect(out); out.connect(sfxBus);
      [0, 1, 2, 3, 4].forEach((i) => { // fünf Bienen, jede mit eigenem Flügelschlag (um 200–260 Hz), der ständig schwankt
        const o = ctx.createOscillator(), g = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain(), l2 = ctx.createOscillator(), l2g = ctx.createGain(), am = ctx.createOscillator(), ag = ctx.createGain();
        o.type = 'sawtooth'; o.frequency.value = 205 + i * 13; l.frequency.value = 5.3 + i * 1.9; lg.gain.value = 16 + i * 3; l.connect(lg); lg.connect(o.frequency); l2.frequency.value = 0.6 + i * 0.23; l2g.gain.value = 22; l2.connect(l2g); l2g.connect(o.frequency);
        g.gain.value = 0.5; am.frequency.value = 0.9 + i * 0.37; ag.gain.value = 0.4; am.connect(ag); ag.connect(g.gain); o.connect(g); g.connect(bp);
        [o, l, l2, am].forEach((n) => { n.start(t0); n.stop(t0 + dur + 0.05); });
      });
    },
    // Gewehrschuss im Intro (Ersatz, falls die Aufnahme fehlt): harter Knall, tiefer Stoß, zwei Echos vom Waldrand
    schuss() { noise(0.09, { filter: 'highpass', freq: 1800, vol: 0.55 }); noise(0.5, { filter: 'lowpass', freq: 900, to: 180, vol: 0.5 }); tone(140, 0.3, { to: 38, vol: 0.7 }); [0.24, 0.52].forEach((d, k) => setTimeout(() => { try { noise(0.4, { filter: 'bandpass', freq: 700 - k * 250, q: 0.8, vol: 0.16 - k * 0.07 }); } catch (e) {} }, d * 1000)); },
    poof() { noise(0.25, { filter: 'bandpass', freq: 1200, to: 2600, vol: 0.12 }); tone(900, 0.12, { to: 1500, type: 'sine', vol: 0.06 }); },
    splash() { noise(0.4, { filter: 'bandpass', freq: 900, to: 300, vol: 0.22 }); tone(240, 0.12, { to: 520, type: 'sine', vol: 0.1 }); tone(300, 0.1, { to: 700, type: 'sine', vol: 0.08, at: 0.08 }); },
    lantern() { noise(0.5, { filter: 'bandpass', freq: 1400, to: 500, vol: 0.18 }); tone(523, 0.5, { type: 'sine', vol: 0.1 }); tone(784, 0.6, { type: 'sine', vol: 0.08, at: 0.12 }); },
    hoot() { tone(392, 0.35, { to: 330, type: 'sine', vol: 0.18 }); tone(370, 0.55, { to: 300, type: 'sine', vol: 0.18, at: 0.45 }); },
    net() { noise(0.35, { filter: 'bandpass', freq: 900, vol: 0.16 }); tone(240, 0.2, { to: 140, type: 'triangle', vol: 0.08 }); },
    netfree() { tone(520, 0.12, { to: 700, type: 'triangle', vol: 0.12 }); tone(780, 0.18, { to: 1040, type: 'triangle', vol: 0.12, at: 0.1 }); },
    deer() { for (let k = 0; k < 4; k++) tone(90, 0.08, { to: 70, type: 'triangle', vol: 0.14, at: k * 0.1 }); },
    hiss() { noise(0.45, { filter: 'highpass', freq: 2500, vol: 0.2 }); tone(160, 0.3, { to: 90, type: 'triangle', vol: 0.1 }); },
    croak() { tone(110, 0.16, { to: 85, type: 'sawtooth', vol: 0.09 }); tone(105, 0.14, { to: 80, type: 'sawtooth', vol: 0.08, at: 0.2 }); },
    pumpdown() { tone(180, 0.9, { to: 40, type: 'sawtooth', vol: 0.16 }); noise(0.6, { filter: 'lowpass', freq: 900, to: 150, vol: 0.25 }); },
    pumpup() { tone(60, 0.8, { to: 240, type: 'sawtooth', vol: 0.12 }); tone(120, 0.8, { to: 480, type: 'triangle', vol: 0.08 }); },
    spotted() { tone(520, 0.07, { to: 780, type: 'triangle', vol: 0.11 }); tone(780, 0.1, { to: 1180, type: 'triangle', vol: 0.1, at: 0.08 }); noise(0.18, { filter: 'bandpass', freq: 900, q: 1.2, vol: 0.12, at: 0.05 }); },
    nope() { tone(420, 0.09, { to: 300, type: 'triangle', vol: 0.12 }); tone(330, 0.12, { to: 240, type: 'triangle', vol: 0.12, at: 0.1 }); },
    charge() { tone(330, 0.12, { to: 520, type: 'triangle', vol: 0.12 }); },
    chargeoff() { tone(520, 0.15, { to: 200, type: 'triangle', vol: 0.1 }); },
    mlaunch() {
      // Zischen + dumpfer Abschuss
      noise(0.9, { filter: 'bandpass', freq: 600, to: 3200, q: 0.7, vol: 0.55, attack: 0.02 });
      noise(0.25, { filter: 'lowpass', freq: 400, vol: 0.6 });
      tone(140, 0.4, { to: 45, vol: 0.55 });
      tone(900, 0.5, { to: 300, type: 'sawtooth', vol: 0.05, at: 0.05 });
    },
    mboom() {
      // großer Einschlag: tiefer Knall, Nachgrollen, Splitter
      noise(2.2, { freq: 2200, to: 50, vol: 0.6, q: 0.4 });
      noise(0.5, { filter: 'highpass', freq: 2500, vol: 0.3 });
      tone(70, 1.6, { to: 22, vol: 0.55 });
      tone(120, 0.5, { to: 40, vol: 0.4, type: 'triangle' });
      noise(1.6, { filter: 'lowpass', freq: 300, vol: 0.5, at: 0.15, attack: 0.1 });
      if (loaded) { hit('timp_2', ctx.currentTime, 0.5, jBus); hit('crash_2', ctx.currentTime + 0.02, 0.45, jBus); hit('bd_3', ctx.currentTime, 0.7, jBus); }
    },
    mega() {
      // Team-Combo: doppelter Einschlag, langes Grollen, danach Blechbläser-Fanfare
      fx.mboom();
      setTimeout(() => { try {
        noise(3.2, { freq: 1600, to: 35, vol: 0.38, q: 0.3 });
        tone(48, 2.8, { to: 18, vol: 0.42 });
        tone(95, 1.2, { to: 30, vol: 0.28, type: 'triangle' });
        noise(2.6, { filter: 'lowpass', freq: 220, vol: 0.35, at: 0.3, attack: 0.2 });
        if (loaded) {
          const t = ctx.currentTime;
          hit('crash_1', t, 0.4, jBus); hit('timp_2', t, 0.45, jBus); hit('bd_3', t, 0.5, jBus);
          [0.55, 0.67, 0.79].forEach((d, i) => hit('timp_1', t + d, 0.3 + i * 0.08, jBus));
          [[67, 0.95], [72, 1.12]].forEach(([m, d], i) => { note('tpt', m, t + d, i ? 0.9 : 0.15, 0.42, jBus); note('tpt', m - 5, t + d, i ? 0.9 : 0.15, 0.32, jBus); note('horn', m - 12, t + d, i ? 0.9 : 0.15, 0.36, jBus); });
          note('tuba', 48, t + 1.12, 0.9, 0.45, jBus); hit('crash_2', t + 1.12, 0.32, jBus);
        }
      } catch (e) {} }, 160);
    },
    guard() {
      // Schild baut sich auf: glitzernder Aufwärtsbogen
      tone(380, 0.45, { to: 1250, type: 'triangle', vol: 0.12 });
      tone(760, 0.5, { to: 2500, type: 'sine', vol: 0.05, at: 0.03 });
      noise(0.5, { filter: 'highpass', freq: 5000, vol: 0.08, attack: 0.15 });
      if (loaded) [84, 88, 91, 96].forEach((m, i) => note('glock', m, ctx.currentTime + 0.05 + i * 0.05, 0.5, 0.32, jBus));
    },
    thunder() {
      // fernes Donnergrollen
      noise(3.5, { freq: 260, to: 60, vol: 0.45, q: 0.4, attack: 0.05 });
      noise(0.4, { filter: 'bandpass', freq: 900, vol: 0.2, at: 0.02 });
      noise(2.5, { freq: 140, vol: 0.35, at: 0.5, attack: 0.3 });
      tone(55, 2.2, { to: 30, vol: 0.25, at: 0.1 });
    },
    firework() {
      // Pfeifen und Knall in der Ferne
      tone(1800, 0.5, { to: 3200, type: 'sine', vol: 0.03 });
      noise(0.35, { filter: 'bandpass', freq: 1400, vol: 0.18, at: 0.5 });
      noise(1.2, { filter: 'highpass', freq: 3500, vol: 0.06, at: 0.55, attack: 0.05 });
      tone(90, 0.4, { to: 40, vol: 0.18, at: 0.5 });
    },
    barrel() {
      fx.blast(); noise(1.4, { freq: 900, to: 60, vol: 0.4, q: 0.5 });
      if (loaded) { hit('crash_2', ctx.currentTime, 0.28, jBus); hit('bd_3', ctx.currentTime, 0.45, jBus); }
    },
    guardend() { tone(1100, 0.35, { to: 420, type: 'triangle', vol: 0.08 }); },
    deflect() {
      // heller Metall-„Ping“ beim Zurückprallen
      const f = 2700 + Math.random() * 400;
      tone(f, 0.22, { type: 'sine', vol: 0.14 }); tone(f * 1.51, 0.15, { type: 'sine', vol: 0.06 });
      noise(0.05, { filter: 'highpass', freq: 5000, vol: 0.12 });
      tone(500, 0.08, { to: 260, type: 'triangle', vol: 0.1 });
    },
    hurt() { tone(300, 0.1, { to: 180, type: 'square', vol: 0.1 }); noise(0.08, { filter: 'bandpass', freq: 1200, vol: 0.2 }); },
    bosshit() { tone(160, 0.22, { to: 70, type: 'square', vol: 0.16 }); noise(0.15, { filter: 'bandpass', freq: 900, vol: 0.3 }); tone(1200, 0.05, { type: 'triangle', vol: 0.08 }); },
    bossdown() { fx.blast(); setTimeout(() => fx.blast(), 250); setTimeout(() => fx.won(), 700); },
    wallhit() { noise(0.1, { filter: 'bandpass', freq: 700, q: 2, vol: 0.25 }); tone(180, 0.06, { type: 'triangle', vol: 0.12 }); },
    ring() { tone(600, 0.3, { to: 1500, type: 'sawtooth', vol: 0.05 }); },
    extra() { [76, 79, 84, 88, 91].forEach((m, i) => tone(n(m), 0.2, { type: 'triangle', vol: 0.16, at: i * 0.07 })); },
  };

  // ---------- Szenentöne: eigene Klänge aus mehreren Schichten, weich einsetzend, mit etwas Raum ----------
  // (statt der kurzen Spiel-Piepser: Eine Lawine soll rollen und nicht knallen.)
  let scBus = null;
  function sceneBus() {
    if (scBus) return scBus;
    scBus = ctx.createGain(); scBus.gain.value = 1; scBus.connect(sfxBus);
    try { if (rev) { const send = ctx.createGain(); send.gain.value = 0.3; scBus.connect(send); send.connect(rev); } } catch (e) {}
    return scBus;
  }
  function bedBuf() { if (!bedNoise) { bedNoise = ctx.createBuffer(2, Math.floor(ctx.sampleRate * 7), ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = bedNoise.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } } return bedNoise; }
  function toBus(node, pan) { const b = sceneBus(); if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; node.connect(p); p.connect(b); } else node.connect(b); }
  // Hüllkurve: weich an (a), halten (hold), ausklingen (rel)
  let sg = 1; // Abgleich je Klang (gemessen, siehe SG unten)
  function shape(g, t0, a, hold, rel, vol) { vol *= sg; g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(vol, t0 + a); g.gain.setValueAtTime(vol, t0 + a + hold); g.gain.setTargetAtTime(0.0001, t0 + a + hold, Math.max(0.01, rel / 4)); }
  function wobble(node, t0, dur, tr) { // tr: [Hz, Tiefe 0..1, Form]
    const tg = ctx.createGain(); tg.gain.value = 1 - tr[1] / 2; const l = ctx.createOscillator(), lg = ctx.createGain(); l.type = tr[2] || 'sine'; l.frequency.value = tr[0]; lg.gain.value = tr[1] / 2; l.connect(lg); lg.connect(tg.gain); l.start(t0); l.stop(t0 + dur + 0.4); node.connect(tg); return tg;
  }
  // Rauschen: at = Beginn in s; o: type, f, to, q, a, hold, rel, vol, trem, pan
  function nz(at, o) {
    const t0 = ctx.currentTime + at, hold = o.hold || 0, dur = o.a + hold + o.rel;
    const src = ctx.createBufferSource(); src.buffer = bedBuf(); src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = o.type || 'lowpass'; f.frequency.setValueAtTime(o.f, t0); if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t0 + dur); f.Q.value = o.q || 0.7;
    const g = ctx.createGain(); shape(g, t0, o.a, hold, o.rel, o.vol);
    src.connect(f); (o.trem ? wobble(f, t0, dur, o.trem) : f).connect(g); toBus(g, o.pan); src.start(t0, Math.random() * 6); src.stop(t0 + dur + 0.4);
  }
  // Ton: o: type, f, to, a, hold, rel, vol, lp (Tiefpass), trem, vib [Hz, Hub in Hz], pan
  function os(at, o) {
    const t0 = ctx.currentTime + at, hold = o.hold || 0, dur = o.a + hold + o.rel;
    const osc = ctx.createOscillator(); osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(o.f, t0); if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t0 + dur);
    if (o.vib) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = o.vib[0]; lg.gain.value = o.vib[1]; l.connect(lg); lg.connect(osc.frequency); l.start(t0); l.stop(t0 + dur + 0.4); }
    let last = osc; if (o.lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; f.Q.value = 0.5; osc.connect(f); last = f; }
    if (o.trem) last = wobble(last, t0, dur, o.trem);
    const g = ctx.createGain(); shape(g, t0, o.a, hold, o.rel, o.vol); last.connect(g); toBus(g, o.pan); osc.start(t0); osc.stop(t0 + dur + 0.4);
  }
  // Stimme eines Tiers: Sägezahn durch zwei Mundräume (Formanten), dazu Flattern
  function animal(at, o) {
    const t0 = ctx.currentTime + at, hold = o.hold || 0, dur = o.a + hold + o.rel;
    const osc = ctx.createOscillator(); osc.type = 'sawtooth'; osc.frequency.setValueAtTime(o.f, t0); osc.frequency.exponentialRampToValueAtTime(o.to || o.f, t0 + dur);
    if (o.vib) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = o.vib[0]; lg.gain.value = o.vib[1]; l.connect(lg); lg.connect(osc.frequency); l.start(t0); l.stop(t0 + dur + 0.4); }
    const src = o.trem ? wobble(osc, t0, dur, o.trem) : osc, mix = ctx.createGain(); mix.gain.value = 1;
    (o.form || [[500, 5, 1], [1200, 6, 0.6]]).forEach(([fq, q, v]) => { const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = fq; b.Q.value = q; const bg = ctx.createGain(); bg.gain.value = v; src.connect(b); b.connect(bg); bg.connect(mix); });
    const g = ctx.createGain(); shape(g, t0, o.a, hold, o.rel, o.vol); mix.connect(g); toBus(g, o.pan); osc.start(t0); osc.stop(t0 + dur + 0.4);
  }
  const blubb = (at, f, vol, pan) => os(at, { f, to: f * 2.1, a: 0.008, rel: 0.09, vol, pan });
  const R = (a, b) => a + Math.random() * (b - a);
  Object.assign(fx, {
    // Wechte knirscht: gepresster Schnee, der nachgibt
    knirsch() { nz(0, { type: 'bandpass', f: 430, to: 330, q: 5, a: 0.05, hold: 0.22, rel: 0.3, vol: 0.5, trem: [R(26, 34), 0.9, 'sawtooth'] }); nz(0.04, { type: 'bandpass', f: 1500, q: 3, a: 0.04, hold: 0.1, rel: 0.2, vol: 0.06, trem: [47, 0.9, 'square'] }); os(0, { type: 'triangle', f: 92, to: 76, a: 0.04, hold: 0.2, rel: 0.25, vol: 0.14 }); },
    // Schnee rieselt und rutscht
    rutsch() { nz(0, { type: 'highpass', f: 1700, a: 0.14, hold: 0.1, rel: 0.45, vol: 0.05, pan: R(-0.4, 0.4) }); nz(0.02, { type: 'lowpass', f: 420, a: 0.12, hold: 0.05, rel: 0.4, vol: 0.2 }); },
    // Lawine: tiefes, anschwellendes Rollen mit polternden Brocken – kein Knall
    lawine() {
      nz(0, { type: 'lowpass', f: 260, to: 105, q: 0.6, a: 0.7, hold: 1.3, rel: 1.9, vol: 0.95, trem: [6.5, 0.35] });
      nz(0.1, { type: 'bandpass', f: 540, to: 300, q: 0.8, a: 0.9, hold: 0.9, rel: 1.6, vol: 0.3, trem: [11, 0.5] });
      nz(0.2, { type: 'highpass', f: 2600, a: 0.9, hold: 0.9, rel: 1.7, vol: 0.04 });
      os(0, { f: 47, to: 33, a: 0.5, hold: 1.4, rel: 1.7, vol: 0.5 });
      for (let i = 0; i < 16; i++) { const at = 0.25 + Math.pow(Math.random(), 0.8) * 2.6, p = R(-0.6, 0.6); os(at, { f: R(70, 125), to: 44, a: 0.014, rel: 0.2, vol: R(0.12, 0.26), pan: p }); nz(at, { type: 'lowpass', f: R(380, 620), a: 0.012, rel: 0.14, vol: 0.14, pan: p }); }
    },
    // ein Schneeklumpen landet weich
    plumps() { os(0, { f: 112, to: 54, a: 0.014, rel: 0.17, vol: 0.34 }); nz(0, { type: 'lowpass', f: 720, to: 240, a: 0.014, rel: 0.2, vol: 0.3 }); nz(0.02, { type: 'highpass', f: 3000, a: 0.03, rel: 0.28, vol: 0.035 }); },
    // Blasen steigen auf
    blasen() { for (let i = 0; i < 8; i++) blubb(R(0, 0.9), R(170, 430), R(0.06, 0.13), R(-0.5, 0.5)); },
    // etwas Großes taucht auf oder ab
    platsch() {
      nz(0, { type: 'bandpass', f: 1900, to: 520, q: 0.7, a: 0.016, hold: 0.05, rel: 0.5, vol: 0.36 }); nz(0, { type: 'lowpass', f: 300, a: 0.02, rel: 0.32, vol: 0.4 });
      nz(0.08, { type: 'highpass', f: 4000, a: 0.06, hold: 0.1, rel: 0.7, vol: 0.05 }); os(0, { f: 95, to: 50, a: 0.012, rel: 0.2, vol: 0.25 });
      for (let i = 0; i < 7; i++) blubb(R(0.25, 1.0), R(600, 1500), R(0.02, 0.045), R(-0.7, 0.7));
    },
    // die Riesenkröte: zwei tiefe, schnarrende Silben
    quak() {
      const fm = [[360, 5, 1], [920, 6, 0.7], [1900, 5, 0.18]];
      animal(0, { f: 82, to: 70, a: 0.03, hold: 0.16, rel: 0.12, vol: 0.55, trem: [23, 0.95, 'sawtooth'], form: fm });
      animal(0.34, { f: 78, to: 58, a: 0.04, hold: 0.36, rel: 0.25, vol: 0.62, trem: [21, 0.95, 'sawtooth'], form: fm });
      nz(0.34, { type: 'lowpass', f: 320, a: 0.05, hold: 0.3, rel: 0.25, vol: 0.12 });
    },
    // die Eule: hu – huuu, hauchig
    uhu() {
      [[0, 372, 352, 0.06, 0.13, 0.16], [0.44, 352, 304, 0.08, 0.36, 0.4]].forEach(([at, f, to, a, hold, rel]) => {
        os(at, { f, to, a, hold, rel, vol: 0.3, vib: [5.5, 3] }); os(at, { type: 'triangle', f: f * 2, to: to * 2, a, hold, rel, vol: 0.035 });
        nz(at, { type: 'bandpass', f, to, q: 9, a, hold, rel, vol: 0.2 });
      });
    },
    // die Eule stößt herab: Rauschen der Schwingen
    schwinge() { nz(0, { type: 'bandpass', f: 260, to: 1100, q: 1.1, a: 0.4, hold: 0.05, rel: 0.5, vol: 0.3 }); [0.1, 0.42, 0.74].forEach((at) => nz(at, { type: 'lowpass', f: 520, a: 0.05, rel: 0.13, vol: 0.26 })); },
    // eine Laterne verlischt
    lichtaus() { nz(0, { type: 'highpass', f: 2200, a: 0.012, rel: 0.15, vol: 0.1 }); os(0, { f: 880, to: 300, a: 0.006, rel: 0.11, vol: 0.045 }); },
    // Schiffsglocke, zwei Schläge
    glocke() { [0, 0.42].forEach((at) => [[1, 0.2, 1.3], [2.76, 0.1, 0.8], [5.4, 0.05, 0.45], [8.93, 0.025, 0.25]].forEach(([k, v, r]) => os(at, { f: 560 * k, a: 0.004, rel: r, vol: v }))); },
    // Schiffshorn: tief und breit
    horn() { [[146.8, 0.17], [148.1, 0.15], [220.3, 0.09], [293.7, 0.04]].forEach(([f, v]) => os(0, { type: 'sawtooth', f, a: 0.14, hold: 0.9, rel: 0.5, vol: v, lp: 900 })); nz(0, { type: 'bandpass', f: 600, q: 1, a: 0.1, hold: 0.9, rel: 0.5, vol: 0.03 }); },
    // Dampf zischt ab
    dampf() { nz(0, { type: 'highpass', f: 2800, a: 0.05, hold: 0.5, rel: 1.0, vol: 0.1 }); nz(0, { type: 'bandpass', f: 1300, to: 900, q: 0.6, a: 0.05, hold: 0.4, rel: 0.8, vol: 0.09 }); },
    // Schaufelrad schlägt ins Wasser
    schaufel() { nz(0, { type: 'bandpass', f: 820, to: 420, q: 0.8, a: 0.02, rel: 0.17, vol: 0.15, pan: R(-0.2, 0.2) }); nz(0, { type: 'lowpass', f: 250, a: 0.02, rel: 0.15, vol: 0.15 }); blubb(R(0.05, 0.14), R(500, 900), 0.03, R(-0.3, 0.3)); },
    // etwas Schweres setzt auf Holz auf
    rumms() { os(0, { f: 72, to: 42, a: 0.012, rel: 0.36, vol: 0.5 }); nz(0, { type: 'lowpass', f: 520, to: 200, a: 0.012, rel: 0.26, vol: 0.3 }); os(0.01, { type: 'triangle', f: 180, to: 120, a: 0.008, rel: 0.12, vol: 0.08 }); },
    // Donner: kurzes Reißen, dann langes Grollen, das wegrollt
    donner() {
      nz(0, { type: 'lowpass', f: 2600, to: 320, a: 0.02, hold: 0.05, rel: 0.5, vol: 0.3 });
      nz(0.05, { type: 'lowpass', f: 150, q: 0.5, a: 0.15, hold: 0.8, rel: 2.4, vol: 0.9, trem: [5.2, 0.6] });
      nz(0.2, { type: 'bandpass', f: 330, to: 200, q: 0.8, a: 0.3, hold: 0.5, rel: 1.7, vol: 0.24, trem: [8.7, 0.7] });
      os(0.05, { f: 43, to: 30, a: 0.2, hold: 0.6, rel: 1.9, vol: 0.4 });
    },
    // Fallgitter: Kette rasselt, dann schlägt das Eisen auf
    fallgitter() {
      for (let i = 0; i < 11; i++) { const at = 0.34 * (1 - Math.pow(1 - i / 11, 1.7)); os(at, { f: R(1900, 3300), a: 0.002, rel: 0.05, vol: 0.05 }); nz(at, { type: 'bandpass', f: R(3200, 4600), q: 3, a: 0.002, rel: 0.04, vol: 0.07 }); }
      os(0.36, { f: 64, to: 40, a: 0.008, rel: 0.5, vol: 0.6 }); nz(0.36, { type: 'lowpass', f: 950, to: 200, a: 0.008, rel: 0.36, vol: 0.42 });
      [233, 377, 610, 987].forEach((f, i) => os(0.36, { f, a: 0.004, rel: 1.2 - i * 0.2, vol: 0.06 }));
    },
    // ein Kettenglied der Zugbrücke
    kette() { os(0, { f: R(2000, 2300), a: 0.002, rel: 0.07, vol: 0.035 }); os(0, { f: R(2700, 3000), a: 0.002, rel: 0.05, vol: 0.025 }); nz(0, { type: 'bandpass', f: 2600, q: 4, a: 0.002, rel: 0.05, vol: 0.05 }); },
    // Holz ächzt
    knarz() { os(0, { type: 'sawtooth', f: R(80, 92), to: R(104, 118), a: 0.08, hold: 0.25, rel: 0.2, vol: 0.12, lp: 700, trem: [R(20, 26), 0.85, 'sawtooth'] }); nz(0, { type: 'bandpass', f: 640, q: 4, a: 0.08, hold: 0.2, rel: 0.2, vol: 0.05, trem: [24, 0.9, 'sawtooth'] }); },
    // eine Pumpe stampft im Nebel
    stampf() { os(0, { f: 62, to: 44, a: 0.02, rel: 0.32, vol: 0.2, pan: R(-0.5, 0.5) }); nz(0.05, { type: 'bandpass', f: 900, q: 1, a: 0.06, rel: 0.3, vol: 0.035 }); },
    // Huf auf Waldboden
    huf() { os(0, { f: R(150, 175), to: 88, a: 0.004, rel: 0.055, vol: 0.09 }); nz(0, { type: 'lowpass', f: 900, a: 0.004, rel: 0.045, vol: 0.06 }); nz(0.01, { type: 'highpass', f: 3500, a: 0.01, rel: 0.06, vol: 0.012 }); },
    // Flügelschlag eines Schmetterlings oder Vogels, ganz leise
    flatter() { [0, 0.09, 0.18].forEach((at) => nz(at, { type: 'bandpass', f: 1400, q: 1.2, a: 0.02, rel: 0.05, vol: 0.03 })); },
    // Mama Reh klagt leise: zwei weiche, fallende Rufe
    klage() { const fm = [[760, 4, 1], [1500, 5, 0.5], [2600, 6, 0.18]]; animal(0, { f: 520, to: 430, a: 0.06, hold: 0.22, rel: 0.22, vol: 0.32, vib: [7, 14], form: fm }); animal(0.62, { f: 470, to: 330, a: 0.07, hold: 0.34, rel: 0.4, vol: 0.27, vib: [6, 12], form: fm }); },
    // ein großes Tier legt sich ins Gras: Halme rascheln, der Körper sinkt weich auf
    ablegen() { nz(0, { type: 'bandpass', f: 2300, q: 0.8, a: 0.12, hold: 0.25, rel: 0.5, vol: 0.05, trem: [13, 0.6, 'triangle'] }); nz(0.5, { type: 'lowpass', f: 380, to: 160, a: 0.05, rel: 0.3, vol: 0.2 }); os(0.5, { f: 84, to: 52, a: 0.03, rel: 0.22, vol: 0.16 }); nz(0.75, { type: 'bandpass', f: 1900, q: 0.8, a: 0.1, rel: 0.5, vol: 0.035 }); },
    // langes, trauriges Ausatmen durch die Nase
    seufz() { nz(0, { type: 'bandpass', f: 900, to: 520, q: 1.4, a: 0.25, hold: 0.25, rel: 0.7, vol: 0.07 }); nz(0.05, { type: 'highpass', f: 2600, a: 0.3, hold: 0.1, rel: 0.6, vol: 0.012 }); },
  });
  // Lautstärke-Abgleich der Szenentöne nach Messung: Ereignisse deutlich, aber nie lauter als ein Schuss
  const SG = { lawine: 0.5, donner: 0.75, uhu: 0.55, fallgitter: 0.75, horn: 0.85, rutsch: 1.6, quak: 1.6, blasen: 1.5, schwinge: 2, schaufel: 1.8, kette: 1.8, knarz: 1.3, flatter: 4 };
  Object.keys(SG).forEach((n) => { const f = fx[n]; fx[n] = () => { sg = SG[n]; try { f(); } finally { sg = 1; } }; });
  // Dauergeräusche mit Regler: schwerer Diesel des Barons, kleine Motoren der Mäuse, Bohrer.
  // level 0..1 = wie stark (Gas); wird jedes Bild neu gesetzt und gleitet weich.
  const LOOPS = {};
  function loop(name, level) { if (!ctx) return; if (MOTOR_OF[name]) motor(name, level, isFinite(level) ? Math.min(1, level) : 0); else loopOld(name, level); }
  function loopOld(name, level) {
    if (!ctx) return; level = isFinite(level) ? Math.max(0, Math.min(1.2, level)) : 0;
    let L = LOOPS[name];
    if (!L) {
      if (level <= 0) return;
      const t0 = ctx.currentTime, out = ctx.createGain(); out.gain.value = 0; out.connect(sceneBus());
      const nsrc = (type, f, q, vol, am, amForm) => { const s = ctx.createBufferSource(); s.buffer = bedBuf(); s.loop = true; const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const g = ctx.createGain(); g.gain.value = vol; s.connect(b); let last = b, l = null; if (am) { const tg = ctx.createGain(); tg.gain.value = 0.5; l = ctx.createOscillator(); l.type = amForm || 'square'; l.frequency.value = am; const lg = ctx.createGain(); lg.gain.value = 0.5; l.connect(lg); lg.connect(tg.gain); l.start(t0); b.connect(tg); last = tg; } last.connect(g); g.connect(out); s.start(t0, Math.random() * 5); return { l, am0: am }; };
      const osrc = (type, f, lp, vol, am) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; const b = ctx.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = lp; const g = ctx.createGain(); g.gain.value = vol; o.connect(b); let last = b, l = null; if (am) { const tg = ctx.createGain(); tg.gain.value = 0.6; l = ctx.createOscillator(); l.type = 'sawtooth'; l.frequency.value = am; const lg = ctx.createGain(); lg.gain.value = 0.4; l.connect(lg); lg.connect(tg.gain); l.start(t0); b.connect(tg); last = tg; } last.connect(g); g.connect(out); o.start(t0); return { o, f0: f, l, am0: am }; };
      if (name === 'baron' || name === 'boss') L = { out, vol: 0.19, parts: [osrc('sawtooth', 41, 230, 0.55, 9), osrc('square', 20.5, 120, 0.4, 0), nsrc('lowpass', 95, 0.5, 0.9, 0), nsrc('bandpass', 1500, 1.2, 0.16, 12.5), nsrc('bandpass', 420, 1.4, 0.2, 9)] };
      else if (name === 'foes') L = { out, vol: 0.15, parts: [osrc('sawtooth', 47, 250, 0.55, 10.5), osrc('square', 23.5, 130, 0.35, 0), nsrc('lowpass', 100, 0.5, 0.8, 0), nsrc('bandpass', 1650, 1.2, 0.18, 14), nsrc('bandpass', 460, 1.4, 0.2, 10.5)] };
      else if (name === 'mice') L = { out, vol: 0.16, parts: [osrc('sawtooth', 96, 520, 0.5, 17), nsrc('bandpass', 2300, 1.4, 0.12, 21), nsrc('bandpass', 520, 1.4, 0.3, 15)] };
      else if (name === 'bohrer') L = { out, vol: 0.26, parts: [osrc('sawtooth', 236, 1500, 0.4, 58), osrc('sawtooth', 241, 1500, 0.3, 0), osrc('sine', 1850, 4000, 0.035, 0), nsrc('bandpass', 2900, 2, 0.16, 58, 'sawtooth'), nsrc('highpass', 5000, 0.5, 0.03, 0)] };
      else return;
      LOOPS[name] = L;
    }
    const t = ctx.currentTime, k = 0.8 + 0.35 * Math.min(1, level);
    L.out.gain.setTargetAtTime(L.vol * Math.min(1.2, level), t, 0.12);
    L.parts.forEach((p) => { if (p.o) p.o.frequency.setTargetAtTime(p.f0 * k, t, 0.15); if (p.l) p.l.frequency.setTargetAtTime(p.am0 * k, t, 0.15); }); // mehr Gas = höhere Drehzahl
  }
  function loopsOff() { for (const n in LOOPS) { try { LOOPS[n].out.gain.setTargetAtTime(0, ctx.currentTime, 0.1); } catch (e) {} } for (const k in MV) { try { MV[k].out.gain.setTargetAtTime(0, ctx.currentTime, 0.1); } catch (e) {} } }

  // ---------- Motoren je Panzertyp ----------
  // Jeder Panzertyp hat einen eigenen Motor-Platz mit mehreren Varianten: der bisherige Klang ({ old }), neue eigene Motoren aus
  // einzelnen Zündungen ({ p }: Zündfolge, Rohrton, Abklingen – so blubbert ein V8 anders als ein Zweitakter) und Aufnahmen ({ f }, Schleife aus sounds/neu/).
  // Welche Variante läuft: def (fest) oder die Auswahl aus dem Klang-Studio (bp_motorpick).
  // Yanniks Wahl vom 17.12., 22:50: Mäusepanzer = Kleiner Viertakter, Gegner = Diesel nagelnd, Bosse = V8 blubbernd.
  const MOTORS = {
    maus: { de: 'Motor: eure Mäusepanzer', who: 'beim Fahren', def: 2, v: [
      ['Surren (bisher)', { old: 1 }],
      ['Zweitakt-Knattern', { p: { fire: 34, pattern: [1, 0.7, 0.95, 0.6, 0.9, 0.75], f0: 240, dec: 0.007, noise: 0.6 }, lp: 3200, vol: 1.8, r0: 0.8, r1: 0.9 }],
      ['Kleiner Viertakter', { p: { fire: 22, pattern: [1, 0.85, 0.95, 0.8], f0: 150, dec: 0.012, noise: 0.35 }, lp: 1800, vol: 1.8, r0: 0.85, r1: 0.8 }],
    ] },
    gegner: { de: 'Motor: Gegner-Panzer', who: 'alle normalen Gegner, wenn sie fahren', def: 1, v: [
      ['Diesel (bisher)', { old: 1 }],
      ['Diesel nagelnd', { p: { fire: 30, pattern: [1, 0.9, 0.95, 0.85], f0: 110, dec: 0.012, noise: 0.7 }, lp: 2200, vol: 1.9, r0: 0.85, r1: 0.5 }],
      ['Schwerer Zwölfzylinder', { p: { fire: 60, pattern: [1, 0.85, 0.95, 0.8, 1, 0.9, 0.8, 0.95, 0.85, 1, 0.8, 0.9], f0: 85, dec: 0.02, noise: 0.35 }, lp: 1000, vol: 1.35, r0: 0.8, r1: 0.5 }],
    ] },
    boss: { de: 'Motor: Bosse und Baron Krawall', who: 'jeder Boss im Raum, der Baron in den Szenen', def: 1, v: [
      ['Schwerer Diesel (bisher)', { old: 1 }],
      ['V8 blubbernd', { p: { fire: 43, pattern: [1, 0.35, 0.8, 0.9, 0.3, 1, 0.45, 0.75], f0: 75, dec: 0.022, noise: 0.25, jit: 0.07 }, lp: 900, vol: 1.9, r0: 0.82, r1: 0.55 }],
      ['V8 grollend', { p: { fire: 56, pattern: [1, 0.5, 0.85, 0.6, 1, 0.7, 0.45, 0.9], f0: 95, dec: 0.016, noise: 0.4, jit: 0.05 }, lp: 1400, vol: 1.7, r0: 0.82, r1: 0.6 }],
      ['Schiffsdiesel', { p: { fire: 11, pattern: [1, 0.8, 0.9, 0.75], f0: 55, dec: 0.05, noise: 0.3 }, lp: 500, vol: 1.7, r0: 0.85, r1: 0.5 }],
    ] },
  };
  for (const k in MOTORS) ((window.TANK_SFX_NEU || {})['motor_' + k] || []).forEach(([f, title, len], n) => MOTORS[k].v.push(['Aufnahme ' + (n + 1) + ' · ' + title, { f, len, vol: k === 'boss' ? 8 : 3.3, r0: 0.9, r1: 0.4 }]));
  const MOTOR_OF = { maus: 'maus', foes: 'gegner', baron: 'boss', boss: 'boss' }, MOTOR_VOL = { maus: 0.15, foes: 0.15, baron: 0.19, boss: 0.19 }, MOTOR_ROLL = 0.15;
  const MV = {}, pbufs = {}; let motorPick = {};
  try { motorPick = JSON.parse(localStorage.getItem('bp_motorpick') || '{}') || {}; } catch (e) { motorPick = {}; }
  // Schleife aus einzelnen Zündungen: jede ein kurzer, abklingender Stoß im Rohrton plus etwas Rauschen; die Zündfolge gibt den Rhythmus
  function pulseBuf(o) {
    const sr = ctx.sampleRate, n = o.pattern.length, per = 1 / o.fire, reps = Math.max(2, Math.round(1.2 / (per * n))), len = Math.floor(sr * per * n * reps), b = ctx.createBuffer(1, len, sr), d = b.getChannelData(0);
    let seed = 7 + n * 31 + Math.round(o.fire); const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const dur = Math.min(0.16, o.dec * 7), N = Math.floor(dur * sr);
    for (let r = 0; r < reps; r++) for (let i = 0; i < n; i++) {
      const s0 = Math.floor(((r * n + i) * per + (rnd() - 0.5) * per * (o.jit || 0.04)) * sr), a = o.pattern[i] * (0.88 + rnd() * 0.24), ph = rnd() * 0.5;
      for (let k = 0; k < N; k++) { const t = k / sr, env = Math.exp(-t / o.dec) * Math.min(1, t / 0.0015); d[(s0 + k + len) % len] += a * env * (Math.sin(2 * Math.PI * o.f0 * t * (1 - t * 2) + ph) + o.noise * (rnd() * 2 - 1) * Math.exp(-t / (o.dec * 0.45))); }
    }
    let pk = 0; for (let i = 0; i < len; i++) pk = Math.max(pk, Math.abs(d[i])); for (let i = 0; i < len; i++) d[i] *= 0.9 / (pk || 1);
    return b;
  }
  function motorOld(key, level, pitch) {
    if (key === 'maus') { if (level > 0 || eng) engineOld(level, pitch); }
    else if (key === 'demo') { /* Vorschau des bisherigen Klangs läuft über den Platz selbst */ }
    else if (level > 0 || LOOPS[key]) loopOld(key, level);
  }
  function motorKill(key) { const m = MV[key]; if (!m) return; delete MV[key]; try { m.out.gain.setTargetAtTime(0, ctx.currentTime, 0.06); m.src.stop(ctx.currentTime + 0.4); } catch (e) {} }
  // key: 'maus' (eure Panzer), 'foes' (Gegner), 'boss' (Bosse im Raum), 'baron' (Baron in Szenen und als Zuschauer), 'demo' (Klang-Studio)
  function motorRun(key, slot, i, level, pitch) {
    const M = MOTORS[slot], V = (M.v[i] || M.v[M.def])[1];
    level = isFinite(level) ? Math.max(0, Math.min(1.6, level)) : 0; pitch = isFinite(pitch) ? Math.max(0, Math.min(1, pitch)) : 0;
    let m = MV[key]; if (m && m.V !== V) { motorKill(key); m = null; }
    if (V.old || (V.f && !sbuf[V.f])) { if (V.f) loadNeu(V.f); if (m) motorKill(key); return motorOld(key, level, pitch); }
    motorOld(key, 0, 0);
    if (!m) {
      if (level <= 0) return;
      const out = ctx.createGain(); out.gain.value = 0; out.connect(key === 'maus' || key === 'demo' ? sfxBus : sceneBus());
      const src = ctx.createBufferSource(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.6; lp.frequency.value = V.lp || 6000;
      if (V.f) { src.buffer = sbuf[V.f].b; src.loop = true; src.loopStart = MOTOR_ROLL / 2; src.loopEnd = MOTOR_ROLL / 2 + (V.len || src.buffer.duration - MOTOR_ROLL); }
      else { const id = slot + i; src.buffer = pbufs[id] || (pbufs[id] = pulseBuf(V.p)); src.loop = true; }
      src.connect(lp); lp.connect(out); src.start(ctx.currentTime, V.f ? MOTOR_ROLL / 2 : 0);
      m = MV[key] = { out, src, lp, V };
    }
    const t = ctx.currentTime, base = MOTOR_VOL[key] || MOTOR_VOL[slot === 'maus' ? 'maus' : slot === 'boss' ? 'boss' : 'foes'];
    m.out.gain.setTargetAtTime(Math.min(base * 2.6, base * (V.vol || 1) * (V.gain || 1) * level), t, 0.1);
    m.src.playbackRate.setTargetAtTime((V.r0 || 0.9) + pitch * (V.r1 || 0.45), t, 0.12);
    if (!V.f) m.lp.frequency.setTargetAtTime((V.lp || 6000) * (0.8 + pitch * 0.9), t, 0.12);
  }
  function motor(key, level, pitch) { const slot = MOTOR_OF[key], M = MOTORS[slot]; let i = motorPick[slot]; if (i === undefined || !M.v[i]) i = M.def; motorRun(key, slot, i, level, pitch); }
  // Klang-Studio: eine Variante 4 Sekunden lang vorführen (Standgas, Gas geben, ausrollen)
  let demoT = 0;
  function motorDemo(slot, i) {
    clearInterval(demoT); motorKill('demo'); motorOld('maus', 0, 0); ['foes', 'boss'].forEach((k) => { if (LOOPS[k]) loopOld(k, 0); });
    const M = MOTORS[slot], V = (M.v[i] || M.v[M.def])[1], t0 = performance.now(), okey = slot === 'maus' ? 'maus' : slot === 'boss' ? 'boss' : 'foes';
    const run = (lv, pt) => { if (V.old) motorOld(okey, slot === 'maus' ? lv * 1.3 : lv, pt); else { if (V.f && !sbuf[V.f]) { loadNeu(V.f); return; } motorRun('demo', slot, i, lv, pt); } };
    demoT = setInterval(() => { const t = (performance.now() - t0) / 1000;
      if (t > 4.4) { clearInterval(demoT); if (V.old) motorOld(okey, 0, 0); else motorKill('demo'); return; }
      const gas = t < 1.2 ? 0 : t < 2.6 ? (t - 1.2) / 1.4 : Math.max(0, 1 - (t - 2.6) / 1.2); run(0.55 + 0.45 * gas, gas); }, 40);
  }


  // ---------- Musik: eigene Marsch-Stücke mit Trommel und Flöte ----------
  // Melodie: [Midi-Note (0 = Pause), Länge in 16teln]; 8 Takte à 16 Schritte. Bass: Grundton pro Takt.
  const SONGS = {
    sand: { bpm: 132, bass: [48, 43, 43, 48, 48, 48, 43, 48], mel: [[72, 2], [76, 2], [79, 2], [76, 2], [84, 4], [79, 4], [81, 2], [79, 2], [77, 2], [76, 2], [74, 4], [67, 4], [74, 2], [77, 2], [81, 2], [77, 2], [83, 4], [81, 2], [79, 2], [76, 2], [74, 2], [72, 2], [74, 2], [76, 8], [72, 2], [76, 2], [79, 2], [76, 2], [84, 4], [81, 4], [83, 2], [81, 2], [79, 2], [77, 2], [76, 4], [72, 4], [74, 2], [76, 2], [77, 2], [81, 2], [79, 2], [77, 2], [74, 2], [71, 2], [72, 4], [67, 2], [72, 2], [72, 4], [0, 4]] },
    rug: { bpm: 126, bass: [43, 48, 48, 43, 43, 48, 50, 43], mel: [[79, 2], [74, 2], [79, 2], [83, 2], [81, 4], [79, 4], [76, 2], [79, 2], [78, 2], [76, 2], [74, 8], [72, 2], [76, 2], [79, 2], [76, 2], [81, 4], [78, 4], [79, 4], [74, 2], [71, 2], [67, 8], [71, 2], [74, 2], [79, 2], [74, 2], [83, 4], [79, 4], [84, 2], [83, 2], [81, 2], [79, 2], [76, 4], [72, 4], [74, 2], [78, 2], [81, 2], [78, 2], [84, 2], [81, 2], [78, 2], [74, 2], [79, 4], [74, 2], [71, 2], [67, 4], [0, 4]] },
    hall: { bpm: 132, bass: [41, 46, 48, 41, 50, 41, 48, 41], mel: [[77, 2], [72, 2], [77, 2], [81, 2], [84, 4], [81, 4], [82, 2], [81, 2], [79, 2], [77, 2], [76, 4], [72, 4], [79, 2], [76, 2], [72, 2], [76, 2], [79, 2], [82, 2], [81, 2], [79, 2], [81, 4], [77, 4], [77, 4], [0, 4], [74, 2], [77, 2], [81, 2], [77, 2], [86, 4], [81, 4], [84, 2], [82, 2], [81, 2], [79, 2], [81, 4], [77, 4], [79, 2], [81, 2], [82, 2], [79, 2], [76, 2], [79, 2], [84, 4], [77, 4], [72, 2], [69, 2], [65, 4], [0, 4]] },
    pitch: { bpm: 138, bass: [50, 43, 45, 50, 50, 43, 45, 50], mel: [[74, 2], [74, 2], [78, 2], [81, 2], [86, 4], [81, 4], [83, 2], [81, 2], [79, 2], [78, 2], [76, 4], [69, 4], [76, 2], [76, 2], [79, 2], [83, 2], [81, 4], [79, 4], [78, 2], [76, 2], [74, 2], [76, 2], [78, 8], [74, 2], [74, 2], [78, 2], [81, 2], [86, 4], [83, 4], [79, 2], [83, 2], [81, 2], [79, 2], [78, 4], [74, 4], [76, 2], [78, 2], [79, 2], [81, 2], [83, 2], [81, 2], [79, 2], [76, 2], [74, 4], [69, 2], [74, 2], [74, 4], [0, 4]] },
    snow: { bpm: 140, bells: true, bass: [43, 50, 48, 50, 43, 48, 50, 43], mel: [[71, 2], [74, 2], [79, 2], [74, 2], [83, 2], [81, 2], [79, 4], [81, 2], [79, 2], [78, 2], [79, 2], [81, 8], [81, 2], [84, 2], [83, 2], [81, 2], [79, 2], [78, 2], [76, 4], [74, 2], [76, 2], [78, 2], [81, 2], [79, 8], [79, 2], [79, 2], [83, 2], [86, 2], [84, 4], [81, 4], [83, 2], [81, 2], [79, 2], [76, 2], [74, 4], [79, 4], [76, 2], [79, 2], [78, 2], [81, 2], [79, 2], [83, 2], [81, 4], [79, 4], [74, 2], [71, 2], [67, 4], [0, 4]] },
    mine: { bpm: 120, minor: true, bass: [50, 50, 43, 45, 50, 46, 45, 50], mel: [[74, 4], [77, 2], [74, 2], [81, 4], [77, 4], [77, 2], [76, 2], [74, 2], [76, 2], [77, 4], [74, 4], [79, 4], [82, 2], [81, 2], [79, 4], [74, 4], [76, 4], [73, 2], [76, 2], [81, 8], [74, 2], [74, 2], [77, 2], [81, 2], [86, 4], [81, 4], [82, 4], [77, 4], [74, 2], [77, 2], [74, 4], [76, 2], [77, 2], [76, 2], [73, 2], [69, 4], [76, 4], [74, 8], [0, 8]] },
    beach: { bpm: 136, minor: true, bass: [40, 40, 45, 47, 40, 48, 47, 40], mel: [[76, 2], [79, 2], [83, 4], [79, 2], [76, 2], [71, 4], [76, 2], [78, 2], [79, 2], [81, 2], [83, 8], [84, 4], [81, 2], [83, 2], [76, 4], [81, 4], [78, 4], [75, 2], [78, 2], [83, 8], [83, 2], [83, 2], [79, 2], [83, 2], [88, 4], [83, 4], [84, 4], [79, 4], [76, 2], [79, 2], [84, 4], [83, 2], [81, 2], [78, 2], [75, 2], [71, 4], [78, 4], [76, 8], [0, 8]] },
    fair: { bpm: 148, bass: [41, 41, 48, 48, 41, 46, 48, 41], mel: [[72, 2], [71, 2], [72, 2], [77, 2], [81, 4], [77, 4], [77, 2], [76, 2], [77, 2], [81, 2], [84, 4], [81, 4], [79, 2], [78, 2], [79, 2], [84, 2], [88, 4], [84, 4], [84, 2], [83, 2], [84, 2], [79, 2], [76, 4], [72, 4], [77, 2], [76, 2], [77, 2], [81, 2], [84, 2], [83, 2], [84, 2], [89, 2], [86, 4], [82, 4], [77, 2], [79, 2], [82, 4], [84, 2], [81, 2], [79, 2], [76, 2], [79, 4], [76, 4], [77, 8], [0, 8]] },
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
  // Kurzer, harter Strich der tiefen Streicher (Spiccato): zwei verstimmte Sägezähne, das Filter schnappt zu
  function spic(freq, t0, vol, bus) {
    const f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'lowpass'; f.Q.value = 2; f.frequency.setValueAtTime(1500, t0); f.frequency.exponentialRampToValueAtTime(380, t0 + 0.09);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.12);
    for (const det of [-9, 8]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = freq; o.detune.value = det; o.connect(f); o.start(t0); o.stop(t0 + 0.14); }
    f.connect(g); g.connect(bus);
  }
  function pluck(freq, t0, dur, vol, bus) {
    const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    o.type = 'triangle'; o.frequency.value = freq; f.type = 'lowpass'; f.frequency.value = 900;
    g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(f); f.connect(g); g.connect(bus); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  // ---------- Echte Instrumente: CC0-Samples (VS Chamber Orchestra CE), siehe samples.js ----------
  const SM = window.TANK_SAMPLES || null;
  const BASE = ((document.currentScript && document.currentScript.src) || location.href).replace(/[^/]*$/, '') + 'sounds/';
  const buf = {}; let loadP = null, loaded = false, rev = null, jBus = null, jSend = null;
  function decode(ab) { return new Promise((res, rej) => { const p = ctx.decodeAudioData(ab, res, rej); if (p && p.then) p.then(res, rej); }); }
  function leadIn(b) { // Encoder-Stille am Anfang überspringen
    const d = b.getChannelData(0); let pk = 0;
    for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); if (v > pk) pk = v; }
    const th = pk * 0.01;
    for (let i = 0; i < d.length; i++) if (Math.abs(d[i]) > th) return Math.max(0, i - 48) / b.sampleRate;
    return 0;
  }
  function loadSamples() {
    if (loadP) return loadP;
    if (!SM || !window.fetch) { loadP = Promise.resolve(); return loadP; }
    const names = [];
    for (const k in SM) if (Array.isArray(SM[k])) SM[k].forEach((e) => names.push(Array.isArray(e) ? e[1] : e));
    loadP = Promise.all(names.map((nm) => fetch(BASE + nm + '.mp3')
      .then((r) => { if (!r.ok) throw new Error(nm); return r.arrayBuffer(); })
      .then(decode).then((b) => { buf[nm] = { b, off: leadIn(b) }; }).catch(() => {})))
      .then(() => { loaded = Object.keys(buf).length >= names.length * 0.9; });
    return loadP;
  }
  // ---------- Aufgenommene Geräusche (CC0-Pakete), siehe sfx.js ----------
  // Platz -> { f: [Dateien in sounds/sfx/], vol, rate: [min, max], also: true (Synth-Klang zusätzlich), wet: Hall-Anteil }
  const SFX = window.TANK_SFX || {}, NEU = window.TANK_SFX_NEU || {}, sbuf = {}; let sfxP = null;
  const neuP = {};
  // Neue Aufnahmen (sounds/neu/) werden nur geladen, wenn sie gebraucht werden: fest gewählt (use: 'n:…', def), im Klang-Studio gewählt oder dort angehört.
  function loadNeu(nm) {
    if (neuP[nm]) return neuP[nm];
    if (!window.fetch) return Promise.resolve(false);
    return (neuP[nm] = fetch(BASE + 'neu/' + nm + '.mp3').then((r) => { if (!r.ok) throw new Error(nm); return r.arrayBuffer(); }).then(decode).then((b) => { sbuf[nm] = { b, off: 0 }; return true; }).catch(() => false));
  }
  function loadSfx() {
    if (sfxP) return sfxP;
    const names = []; for (const k in SFX) (SFX[k].f || []).forEach((n) => { if (!names.includes(n)) names.push(n); });
    const neu = []; for (const k in SFX) { for (const m of [SFX[k].use, sfxPick[k]]) if (m && m.slice(0, 2) === 'n:' && !neu.includes(m.slice(2))) neu.push(m.slice(2)); }
    for (const k in GUNS) { const e = GUNS[k].v[gunPick[k] === undefined ? GUNS[k].def : gunPick[k]]; if (e && e[2] && !neu.includes(e[2])) neu.push(e[2]); }
    if (!window.fetch) { sfxP = Promise.resolve(); return sfxP; }
    sfxP = Promise.all(names.map((nm) => fetch(BASE + 'sfx/' + nm + '.mp3')
      .then((r) => { if (!r.ok) throw new Error(nm); return r.arrayBuffer(); })
      .then(decode).then((b) => { sbuf[nm] = { b, off: leadIn(b) }; }).catch(() => {})).concat(neu.map(loadNeu)));
    return sfxP;
  }
  function playSfx(name, variant) { // true = Aufnahme gespielt
    const d = SFX[name]; if (!d || !d.f) return false;
    const ok = variant && sbuf[variant] ? [variant] : ((!variant && d.pick) || d.f).filter((n) => sbuf[n]); if (!ok.length) return false;
    if (!variant && d.at && ctx.currentTime - d.at < 0.05) return true; // derselbe Klang nicht mehrfach im selben Augenblick: sonst wird es laut und matschig
    d.at = ctx.currentTime;
    let nm = ok[Math.floor(Math.random() * ok.length)];
    if (ok.length > 1 && nm === d.last) nm = ok[(ok.indexOf(nm) + 1) % ok.length]; // nie zweimal dieselbe Variante
    if (variant && sbuf[variant]) nm = variant;
    d.last = nm;
    const e = sbuf[nm], src = ctx.createBufferSource(), g = ctx.createGain(), r = d.rate || [0.96, 1.04];
    src.buffer = e.b; src.playbackRate.value = r[0] + Math.random() * (r[1] - r[0]);
    g.gain.value = (d.vol == null ? 0.8 : d.vol) * (0.94 + Math.random() * 0.12);
    src.connect(g); g.connect(outBus || sfxBus);
    if (d.wet && rev) { const w = ctx.createGain(); w.gain.value = d.wet; g.connect(w); w.connect(rev); }
    src.start(ctx.currentTime, e.off);
    return true;
  }
  // Aufnahmen an/aus (Optionen) und Auswahl je Platz aus dem Klang-Studio: 'syn' = bisheriger Klang, 'rec' = nur Aufnahme, 'both' = beides
  let recOn = localStorage.getItem('bp_rec') !== '0', sfxPick = {};
  try { sfxPick = JSON.parse(localStorage.getItem('bp_sfxpick') || '{}') || {}; } catch (e) { sfxPick = {}; }
  function playSyn(name) { if (loaded && fxBand[name]) fxBand[name](); else if (fx[name]) fx[name](); }
  // Nachhall im Freien für alles, was knallt: Der Klang geht zusätzlich in ein Echo (Rückwürfe vom Waldrand, dann dunkles Ausrollen).
  // Anteil je Klang; die Rückkehr läuft über den Geräusch-Bus, „Geräusche aus“ schaltet also auch das Echo stumm.
  const TAIL = { boom: 0.25, blast: 0.55, mboom: 0.55, shellboom: 0.34, barrel: 0.5, mlaunch: 0.3, rocket: 0.3, bombdrop: 0.3, rockbreak: 0.25, bossdown: 0.5, mega: 0.5, thunder: 0.4, firework: 0.35, rumms: 0.4, donner: 0.4, lawine: 0.3 };
  const GUN_TAIL = { rakete: 0.34, moerser: 0.4, boss: 0.36, gross: 0.26, schwer: 0.26 };
  function makeEcho() {
    const sr = ctx.sampleRate, len = Math.floor(sr * 2.6), ir = ctx.createBuffer(2, len, sr);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c), taps = [[0.13 + c * 0.017, 0.5], [0.27 - c * 0.02, 0.36], [0.46 + c * 0.03, 0.26], [0.71 - c * 0.025, 0.16]]; let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / sr; let a = 0.2 * Math.exp(-t / 0.7) * Math.min(1, t / 0.06) * Math.pow(1 - i / len, 0.5);
        for (const [tt, g] of taps) { const x = (t - tt) / 0.022; if (x > 0 && x < 5) a += g * x * Math.exp(1 - x); }
        lp += (Math.random() * 2 - 1 - lp) * (0.4 - 0.28 * Math.min(1, t / 2));
        d[i] = lp * a;
      }
    }
    const cv = ctx.createConvolver(); cv.buffer = ir; return cv;
  }
  function tailBus(a) {
    if (!a || !ctx.createConvolver) return null;
    if (!revOut) { revOut = makeEcho(); const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 130; hp.Q.value = 0.5; const rg = ctx.createGain(); rg.gain.value = 2.5; revOut.connect(hp); hp.connect(rg); rg.connect(sfxBus); } // Rückkehr nach Messung: Echo rund 20 dB unter dem Knall, nach 2 s verklungen
    if (!tailBuses[a]) { const b = ctx.createGain(); b.connect(sfxBus); const sd = ctx.createGain(); sd.gain.value = a; b.connect(sd); sd.connect(revOut); tailBuses[a] = b; }
    return tailBuses[a];
  }
  let tailOn = localStorage.getItem('bp_tail') !== '0';
  function withTail(a, fn) { try { outBus = tailOn ? tailBus(a) : null; } catch (e) { outBus = null; } try { fn(); } finally { outBus = null; } }
  function playOut(name, mode, variant) { if (TAIL[name]) withTail(TAIL[name], () => playMode(name, mode, variant)); else playMode(name, mode, variant); }
  function playMode(name, mode, variant) {
    if (mode === 'auto') mode = (SFX[name] && SFX[name].use) || 'syn'; // im Spiel gilt die feste Auswahl aus sfx.js
    if (mode === 'syn' || !SFX[name]) { playSyn(name); return; }
    if (mode.slice(0, 2) === 'n:') { // neue Aufnahme allein; ist sie noch nicht geladen, spielt dieses eine Mal der bisherige Klang
      const f = mode.slice(2); if (sbuf[f]) { if (!playSfx(name, f)) playSyn(name); } else { loadNeu(f); if (variant === 'wait') neuP[f].then((ok) => { if (ok) playSfx(name, f); }); else playSyn(name); }
      return;
    }
    const got = playSfx(name, variant);
    if (!got || mode === 'both') playSyn(name);
  }
  // ---------- Schussklänge je Waffe und Panzertyp ----------
  // Jeder Platz hat mehrere eigene, kurze Varianten. Welche im Spiel läuft, steht in def (fest) oder kommt aus dem Klang-Studio (bp_gunpick).
  // Bausteine: zap = zwei verstimmte Sägezähne durch ein mitlaufendes Filter (Blaster), dazu tone() als Stoß und noise() als Knall.
  function zap(f0, f1, dur, vol, o = {}) {
    const t0 = ctx.currentTime + (o.at || 0), out = jBus || sfxBus;
    const f = ctx.createBiquadFilter(); f.type = o.filter || 'bandpass'; f.Q.value = o.q || 7; f.frequency.setValueAtTime(o.ff0 || f0 * 2.1, t0); f.frequency.exponentialRampToValueAtTime(o.ff1 || f1 * 3, t0 + dur * 0.9);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + (o.attack || 0.004)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    (o.det || [0, 11]).forEach((det) => { const os = ctx.createOscillator(); os.type = o.type || 'sawtooth'; os.detune.value = det * 10; os.frequency.setValueAtTime(f0, t0); if (o.up) { os.frequency.exponentialRampToValueAtTime(o.up, t0 + dur * 0.2); os.frequency.exponentialRampToValueAtTime(f1, t0 + dur * 0.95); } else os.frequency.exponentialRampToValueAtTime(f1, t0 + dur * 0.92); os.connect(f); os.start(t0); os.stop(t0 + dur + 0.04); });
    f.connect(g); g.connect(out);
  }
  function playBuf(nm, vol, rate) { const e = sbuf[nm]; if (!e) return false; const src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = e.b; src.playbackRate.value = rate; g.gain.value = vol; src.connect(g); g.connect(outBus || sfxBus); src.start(ctx.currentTime, e.off); return true; }
  const rec = (nm, vol, rate, fb) => (v) => { if (!playBuf(nm, vol, (rate || 1) * v)) fb(v); };
  const blaster = (v) => { zap(1500 * v, 140, 0.2, 0.42, { ff0: 3200 * v, ff1: 420 }); tone(120 * v, 0.16, { to: 38, vol: 0.5 }); noise(0.035, { filter: 'highpass', freq: 2500, vol: 0.14 }); };
  const blasterTief = (v) => { zap(1050 * v, 100, 0.22, 0.46, { ff0: 2300 * v, ff1: 300, q: 5 }); tone(98 * v, 0.2, { to: 32, vol: 0.58 }); noise(0.04, { filter: 'bandpass', freq: 1500, q: 1.2, vol: 0.16 }); };
  const GUNS = {
    maus: { de: 'Mäusepanzer', who: 'eure Panzer', def: 0, v: [
      ['Blaster (bisher)', blaster],
      ['Blaster, tiefer und satter', blasterTief],
      ['Rohr-Plopp', (v) => { tone(430 * v, 0.07, { to: 150, vol: 0.34, type: 'triangle' }); noise(0.05, { filter: 'bandpass', freq: 900 * v, q: 3, vol: 0.3 }); tone(92 * v, 0.14, { to: 40, vol: 0.5 }); }],
      ['Zisch-Blaster', (v) => { zap(900 * v, 190, 0.17, 0.36, { up: 2300 * v, type: 'square', q: 4, ff0: 3600, ff1: 600 }); noise(0.07, { filter: 'highpass', freq: 4200, vol: 0.1 }); tone(130 * v, 0.12, { to: 46, vol: 0.4 }); }],
      ['Aufnahme 1', rec('shot_1', 0.75, 1, blaster)], ['Aufnahme 3', rec('shot_3', 0.75, 1, blaster)],
    ] },
    doppel: { de: 'Doppelrohr', who: 'eure Panzer mit Doppelrohr', def: 1, v: [
      ['Doppel-Blaster', (v) => { blaster(v); zap(1750 * v, 170, 0.17, 0.3, { ff0: 3600 * v, ff1: 480, at: 0.05 }); }],
      ['Doppelt, tief', (v) => { blasterTief(v); zap(1200 * v, 120, 0.18, 0.32, { ff0: 2500 * v, ff1: 340, q: 5, at: 0.055 }); tone(110 * v, 0.14, { to: 40, vol: 0.34, at: 0.055 }); }],
      ['Zwilling, hell', (v) => { zap(1900 * v, 260, 0.13, 0.34, { ff0: 4000, ff1: 700 }); zap(2400 * v, 320, 0.13, 0.3, { ff0: 4600, ff1: 800, at: 0.045 }); tone(140 * v, 0.14, { to: 50, vol: 0.42 }); }],
    ] },
    gross: { de: 'Großer Panzer und Kampfroboter', who: 'eure Panzer ab Ausbau 2', def: 1, v: [
      ['Kanone', (v) => { tone(84 * v, 0.3, { to: 27, vol: 0.7 }); noise(0.2, { filter: 'lowpass', freq: 1400, to: 160, vol: 0.4 }); tone(520 * v, 0.12, { to: 380, vol: 0.09, type: 'triangle' }); noise(0.03, { filter: 'highpass', freq: 3000, vol: 0.14 }); }],
      ['Donnerrohr', (v) => { zap(300 * v, 48, 0.28, 0.46, { filter: 'lowpass', q: 2, ff0: 900, ff1: 120 }); tone(70 * v, 0.32, { to: 24, vol: 0.54 }); noise(0.09, { filter: 'bandpass', freq: 700, q: 1, vol: 0.3 }); }],
      ['Schwerer Blaster', (v) => { zap(900 * v, 80, 0.28, 0.48, { ff0: 2000 * v, ff1: 240, q: 6 }); tone(88 * v, 0.26, { to: 28, vol: 0.62 }); noise(0.05, { filter: 'bandpass', freq: 1200, q: 1, vol: 0.2 }); }],
    ] },
    leicht: { de: 'Leichte Gegner', who: 'Rosti, Kiesel, Maulwurf, Mini, Matrjoschka, Schrauber, Lauerer, Wiesel', def: 0, v: [
      ['Pak', (v) => { noise(0.04, { filter: 'bandpass', freq: 1600 * v, q: 1.5, vol: 0.34 }); tone(260 * v, 0.08, { to: 88, vol: 0.4 }); }],
      ['Blech-Pak', (v) => { noise(0.035, { filter: 'bandpass', freq: 2100 * v, q: 2, vol: 0.3 }); tone(230 * v, 0.09, { to: 80, vol: 0.4 }); tone(940 * v, 0.07, { to: 620, vol: 0.09, type: 'triangle' }); }],
      ['Erbsenkanone', (v) => { zap(1800 * v, 480, 0.09, 0.36, { ff0: 3400, ff1: 1000, q: 5 }); tone(190 * v, 0.07, { to: 90, vol: 0.3 }); }],
      ['Blaster wie die Mäuse', blaster],
    ] },
    salve: { de: 'Salven', who: 'Hornisse, Funke', def: 0, v: [
      ['Schnattern', (v) => { tone(700 * v, 0.05, { to: 300, vol: 0.2, type: 'square' }); noise(0.035, { filter: 'highpass', freq: 3200, vol: 0.2 }); tone(170 * v, 0.06, { to: 80, vol: 0.3 }); }],
      ['Zwitschern', (v) => { tone(2400 * v, 0.055, { to: 1150, vol: 0.2 }); tone(3200, 0.012, { vol: 0.06, type: 'square' }); tone(180 * v, 0.06, { to: 90, vol: 0.26 }); }],
      ['Trocken', (v) => { noise(0.035, { filter: 'bandpass', freq: 2200 * v, q: 2, vol: 0.34 }); tone(150 * v, 0.07, { to: 66, vol: 0.4 }); }],
    ] },
    schwer: { de: 'Schwere Gegner', who: 'Brummer, Ritter', def: 0, v: [
      ['Wumms', (v) => { tone(112 * v, 0.25, { to: 30, vol: 0.66 }); noise(0.18, { filter: 'lowpass', freq: 520, vol: 0.4 }); noise(0.03, { filter: 'highpass', freq: 2600, vol: 0.1 }); }],
      ['Stahlhammer', (v) => { tone(104 * v, 0.22, { to: 32, vol: 0.6 }); tone(310 * v, 0.2, { to: 290, vol: 0.12, type: 'triangle' }); tone(467 * v, 0.14, { vol: 0.06, type: 'triangle' }); noise(0.05, { filter: 'bandpass', freq: 1100, q: 1.5, vol: 0.28 }); }],
      ['Dampfstoß', (v) => { noise(0.14, { filter: 'lowpass', freq: 300, to: 1700, q: 1.4, vol: 0.36, attack: 0.02 }); tone(96 * v, 0.24, { to: 30, vol: 0.6 }); }],
    ] },
    quer: { de: 'Bandenschützen', who: 'Querschläger, Phantom', def: 2, v: [
      ['Zing', (v) => { tone(2600 * v, 0.12, { to: 900, vol: 0.2, type: 'triangle' }); tone(3900 * v, 0.05, { vol: 0.06 }); tone(150 * v, 0.08, { to: 70, vol: 0.28 }); }],
      ['Laser', (v) => { zap(2200 * v, 300, 0.14, 0.52, { q: 10, ff0: 4200, ff1: 700 }); tone(140 * v, 0.08, { to: 60, vol: 0.26 }); }],
      ['Saite', (v) => { tone(1400 * v, 0.16, { vol: 0.2, type: 'triangle' }); tone(2800 * v, 0.07, { vol: 0.07 }); noise(0.015, { filter: 'highpass', freq: 5000, vol: 0.12 }); tone(160 * v, 0.07, { to: 80, vol: 0.24 }); }],
    ] },
    kroete: { de: 'Schnappkröte', who: 'spuckt aus dem Wasser', def: 2, v: [
      ['Blubb-Spuck', (v) => { tone(300 * v, 0.06, { to: 720, vol: 0.44 }); noise(0.09, { filter: 'bandpass', freq: 1200, to: 400, q: 2, vol: 0.38, at: 0.03 }); }],
      ['Platsch', (v) => { noise(0.11, { filter: 'bandpass', freq: 950 * v, to: 300, q: 1.6, vol: 0.58 }); tone(240 * v, 0.08, { to: 520, vol: 0.32 }); }],
      ['Quak-Schuss', (v) => { zap(180 * v, 120, 0.1, 0.62, { filter: 'lowpass', q: 4, ff0: 1300, ff1: 500 }); tone(420 * v, 0.05, { to: 820, vol: 0.26, at: 0.05 }); }],
    ] },
    boss: { de: 'Bosse', who: 'alle Zwischen- und Endgegner', def: 1, v: [
      ['Großkaliber', (v) => { tone(72 * v, 0.4, { to: 24, vol: 0.72 }); zap(220 * v, 50, 0.3, 0.4, { filter: 'lowpass', q: 2, ff0: 800, ff1: 140 }); noise(0.16, { filter: 'lowpass', freq: 900, to: 140, vol: 0.34 }); }],
      ['Orgelrohr', (v) => { zap(110 * v, 62, 0.32, 0.4, { filter: 'lowpass', q: 3, ff0: 1100, ff1: 220, det: [0, 6] }); zap(165 * v, 92, 0.3, 0.3, { filter: 'lowpass', q: 3, ff0: 1300, ff1: 260, det: [0, -7] }); tone(60 * v, 0.34, { to: 26, vol: 0.55 }); }],
      ['Blech-Donner', (v) => { noise(0.34, { filter: 'lowpass', freq: 1800, to: 80, vol: 0.5 }); tone(66 * v, 0.38, { to: 24, vol: 0.66 }); tone(182 * v, 0.24, { vol: 0.08, type: 'triangle' }); }],
    ] },
    rakete: { de: 'Raketenpanzer', who: 'Blitz, Kommandant', def: 3, v: [
      ['Raketenstart (bisher)', () => fx.rocket()],
      ['Kurzes Fauchen', (v) => { noise(0.28, { filter: 'bandpass', freq: 420, to: 3000, q: 1.4, vol: 0.34, attack: 0.02 }); tone(120 * v, 0.3, { to: 44, vol: 0.55 }); }],
      ['Pfeifer', (v) => { tone(700 * v, 0.22, { to: 2600, vol: 0.09, attack: 0.03 }); noise(0.2, { filter: 'highpass', freq: 2600, vol: 0.12, attack: 0.03 }); tone(105 * v, 0.24, { to: 40, vol: 0.5 }); }],
      ['Aufnahme', rec('rocket_1', 0.5, 1, () => fx.rocket())],
    ] },
    moerser: { de: 'Mörser', who: 'Plumpser und die Bomben der Bosse', def: 1, v: [
      ['Wurf mit fallendem Pfiff (bisher)', () => fx.lob()],
      ['Rohr-Plopp', (v) => { tone(190 * v, 0.14, { to: 68, vol: 0.55 }); noise(0.1, { filter: 'bandpass', freq: 420 * v, q: 4, vol: 0.4 }); noise(0.05, { filter: 'lowpass', freq: 900, vol: 0.22, at: 0.02 }); tone(840 * v, 0.05, { to: 600, vol: 0.05, type: 'triangle', at: 0.01 }); }],
      ['Plopp mit steigendem Pfiff', (v) => { tone(180 * v, 0.14, { to: 64, vol: 0.52 }); noise(0.1, { filter: 'bandpass', freq: 400 * v, q: 4, vol: 0.38 }); tone(620 * v, 0.5, { to: 1750, vol: 0.045, attack: 0.08, at: 0.1 }); }],
      ['Dumpfer Mörser', (v) => { tone(104 * v, 0.3, { to: 34, vol: 0.66 }); noise(0.24, { filter: 'lowpass', freq: 320, vol: 0.4 }); tone(240 * v, 0.2, { vol: 0.05, type: 'square' }); }],
    ] },
    mg: { de: 'Helikopter-MG', who: 'euer Helikopter', def: 0, v: [
      ['MG (bisher)', () => fx.mg()],
      ['Trocken und tief', (v) => { tone(125 * v, 0.07, { to: 50, vol: 0.44 }); noise(0.05, { filter: 'bandpass', freq: 1800 * v, q: 1.4, vol: 0.3 }); }],
      ['Hell und schnell', (v) => { tone(240 * v, 0.05, { to: 90, vol: 0.34 }); noise(0.04, { filter: 'bandpass', freq: 3400 * v, q: 1.6, vol: 0.28 }); tone(3600, 0.012, { vol: 0.05, type: 'square' }); }],
    ] },
  };
  let gunPick = {}; const gunAt = {};
  try { gunPick = JSON.parse(localStorage.getItem('bp_gunpick') || '{}') || {}; } catch (e) { gunPick = {}; }
  // Neue Aufnahmen als weitere Schuss-Varianten: [Name, Funktion, Datei]. Mit Hall, damit der Schuss „schallt“.
  const GUN_VOL = { maus: 0.6, doppel: 0.6, gross: 0.8, leicht: 0.5, salve: 0.45, schwer: 0.7, quer: 0.55, kroete: 0.55, boss: 0.9, rakete: 0.6, moerser: 0.65, mg: 0.5 };
  function playNeu(nm, vol, rate, wet) {
    const e = sbuf[nm]; if (!e) return false;
    const src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = e.b; src.playbackRate.value = rate; g.gain.value = vol; src.connect(g); g.connect(outBus || sfxBus);
    if (wet && rev) { const w = ctx.createGain(); w.gain.value = wet; g.connect(w); w.connect(rev); }
    src.start(ctx.currentTime); return true;
  }
  // Yanniks Auswahl vom 17.12., 22:09: welche neue Aufnahme je Waffe fest im Spiel läuft (Nummer wie im Klang-Studio); ohne Eintrag bleibt der bisherige Klang
  const GUN_NEU_DEF = { doppel: 1, gross: 3, salve: 2, schwer: 1, kroete: 2, rakete: 5, moerser: 5, mg: 1 };
  for (const k in GUNS) { const G = GUNS[k], base = G.v.length, fb = G.v[G.def][1];
    (NEU[k] || []).forEach(([f, title], n) => { G.v.push(['Neu ' + (n + 1) + ' · ' + title, (v) => { if (!playNeu(f, GUN_VOL[k] || 0.6, 0.97 + (v - 0.94) * 0.5, 0.22)) { loadNeu(f); fb(v); } }, f]); });
    if (GUN_NEU_DEF[k] && G.v[base + GUN_NEU_DEF[k] - 1]) G.def = base + GUN_NEU_DEF[k] - 1; }
  function gun(slot, i) {
    const G = GUNS[slot] || GUNS.maus, now = ctx.currentTime;
    if (i === undefined) { if (now - (gunAt[slot] || 0) < 0.03) return; gunAt[slot] = now; i = gunPick[slot] === undefined ? G.def : gunPick[slot]; }
    const sh = () => (G.v[i] || G.v[G.def])[1](0.94 + Math.random() * 0.12);
    if (GUN_TAIL[slot]) withTail(GUN_TAIL[slot], sh); else sh();
  }
  function makeReverb() { // kleiner Saal: generierte Impulsantwort
    const len = Math.floor(ctx.sampleRate * 1.8), ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c); let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / ctx.sampleRate;
        lp += (Math.random() * 2 - 1 - lp) * (0.55 - 0.35 * Math.min(1, t / 1.8));
        d[i] = lp * Math.pow(1 - i / len, 2.2) * (t < 0.012 ? t / 0.012 : 1);
      }
    }
    const cv = ctx.createConvolver(); cv.buffer = ir; return cv;
  }
  function pick(list, m) { let b = list[0]; for (const e of list) if (Math.abs(e[0] - m) < Math.abs(b[0] - m)) b = e; return b; }
  const PAN = { picc: 0.25, piccs: 0.25, flute: -0.2, flutes: -0.2, clar: 0.3, clars: 0.3, tpt: -0.1, horn: 0.15, tuba: 0, glock: 0.35, xylo: -0.35, harp: -0.3 };
  // Ein Ton: Sample mit passender Tonhöhe, abgeschnitten nach dur (außer klingende Instrumente)
  function note(inst, m, t0, dur, vol, bus, o = {}) {
    if (SM[inst + 's'] && dur >= 0.3) inst += 's';
    const list = SM[inst]; if (!list) return;
    const [sm, nm] = pick(list, m), s = buf[nm]; if (!s) return;
    const src = ctx.createBufferSource(); src.buffer = s.b;
    const rate = Math.pow(2, (m - sm) / 12); src.playbackRate.value = rate;
    const g = ctx.createGain(), ring = o.ring || inst === 'glock' || inst === 'xylo' || inst === 'harp';
    const rel = o.rel || 0.07, end = t0 + dur;
    g.gain.setValueAtTime(vol, t0);
    if (!ring) { g.gain.setValueAtTime(vol, end); g.gain.exponentialRampToValueAtTime(0.0001, end + rel); }
    src.connect(g);
    let out = g;
    if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = o.pan !== undefined ? o.pan : (PAN[inst] || 0); g.connect(p); out = p; }
    out.connect(bus);
    const stop = ring ? t0 + (s.b.duration - s.off) / rate : end + rel + 0.02;
    src.start(t0, s.off); src.stop(stop);
  }
  function hit(name, t0, vol, bus, o = {}) {
    const s = buf[name]; if (!s) return null;
    const src = ctx.createBufferSource(); src.buffer = s.b; if (o.rate) src.playbackRate.value = o.rate;
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t0);
    if (o.to) g.gain.exponentialRampToValueAtTime(o.to, t0 + o.len);
    if (o.len) { g.gain.setValueAtTime(o.to || vol, t0 + o.len); g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.len + 0.06); }
    src.connect(g);
    let out = g;
    if (o.pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = o.pan; g.connect(p); out = p; }
    out.connect(bus);
    src.start(t0, s.off); src.stop(o.len ? t0 + o.len + 0.1 : t0 + s.b.duration);
    return src;
  }
  const rnd = (a) => (Math.random() * 2 - 1) * a;

  // ---------- Harmonielehre: Tonart, Dreiklang je Takt, Terz darunter ----------
  const MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10];
  const KEYS = { sand: [0, 0], rug: [7, 0], hall: [5, 0], pitch: [2, 0], snow: [7, 0], mine: [2, 1], beach: [4, 1], fair: [5, 0], boss: [2, 1], menu: [0, 0] };
  function triad(key, minor, rootMidi) {
    const sc = minor ? MIN : MAJ, r = ((rootMidi - key) % 12 + 12) % 12, d = sc.indexOf(r);
    if (d < 0) return [r, r + 4, r + 7].map((x) => (x + key) % 12);
    let th = sc[(d + 2) % 7]; const fi = sc[(d + 4) % 7];
    if (minor && d === 4) th = (r + 4) % 12; // Dur-Dominante in Moll
    return [r, th, fi].map((x) => (x + key) % 12);
  }
  function harmonize(m, key, minor, chord) {
    const pc = (x) => ((x % 12) + 12) % 12;
    if (chord.includes(pc(m))) { for (let h = m - 3; h >= m - 9; h--) if (chord.includes(pc(h))) return h; }
    const sc = minor ? MIN : MAJ, idx = sc.indexOf(pc(m - key));
    if (idx < 0) return m - 4;
    const tpc = (sc[(idx + 5) % 7] + key) % 12;
    for (let h = m - 1; h > m - 6; h--) if (pc(h) === tpc) return h;
    return m - 4;
  }
  function voiced(chord, lo) { return chord.map((p) => { let x = lo + ((p - lo) % 12 + 12) % 12; return x; }).sort((a, b) => a - b); }

  // Besetzung je Stück: Melodie, Oberstimme (2. Durchgang), Terzstimme, Glocken, Nachschlag
  const ARR = {
    sand: { lead: 'flute', hi: 'picc', hiUp: 12, harm: 'clar', bell: 'glock', after: 'clar', afLo: 57 },
    rug: { lead: 'clar', hi: 'xylo', hiUp: 12, harm: 'flute', harmUp: 12, bell: 'xylo', after: 'clar', afLo: 57, dbl: 'xylo' },
    hall: { lead: 'flute', hi: 'clar', hiUp: 0, harm: 'clar', bell: 'harp', after: 'horn', afLo: 50 },
    pitch: { lead: 'tpt', hi: 'picc', hiUp: 12, harm: 'clar', bell: 'glock', after: 'tpt', afLo: 57, stadium: true },
    snow: { lead: 'flute', hi: 'glock', hiUp: 12, harm: 'clar', bell: 'glock', after: 'clar', afLo: 57, sleigh: true },
    mine: { lead: 'clar', hi: 'xylo', hiUp: 0, harm: 'clar', bell: 'harp', after: 'horn', afLo: 50, timp: true },
    beach: { lead: 'tpt', hi: 'picc', hiUp: 12, harm: 'clar', bell: 'glock', after: 'horn', afLo: 50, timp: true },
    fair: { lead: 'clar', hi: 'xylo', hiUp: 12, harm: 'flute', harmUp: 12, bell: 'glock', after: 'tpt', afLo: 57, dbl: 'xylo' },
    boss: { lead: 'tpt', hi: 'picc', hiUp: 12, harm: 'clar', bell: 'xylo', after: 'horn', afLo: 50, timp: true, stress: true, loud: 1 },
    menu: { lead: 'clar', hi: 'flute', hiUp: 0, harm: 'flute', harmUp: 0, bell: 'harp', after: null, afLo: 57, soft: true },
  };
  // Ein Sechzehntel der Kapelle. pass 0 = Thema, 1 = Tutti mit Oberstimme, 2 = Trio (leiser)
  function bandStep(S, A, k, notes, s, pass, t, step, g) {
    const bar = Math.floor(s / 16) % 8, b16 = s % 16, root = S.bass[bar];
    const chord = triad(k[0], k[1], root), soft = A.soft, last = bar === 7;
    const T = t + rnd(0.004);
    // --- Schlagwerk ---
    if (!soft) {
      const trio = pass === 2;
      if (b16 === 0 && bar === 0 && pass < 2) hit(pass === 1 ? 'crash_2' : 'crash_1', T, 0.32, g, { pan: 0.4 });
      if (b16 === 0 || b16 === 8 || (A.stadium && pass === 1 && b16 % 4 === 0) || (intense && b16 % 4 === 0)) hit(b16 === 0 ? 'bd_3' : 'bd_2', T, (trio ? 0.22 : 0.34) * (b16 === 0 ? 1 : 0.85), g);
      if (last && b16 >= 8 && pass < 2) hit('sn_' + (1 + Math.min(3, (b16 - 8) >> 1)), T, 0.16 + (b16 - 8) * 0.035, g);
      else if (last && trio && b16 === 0) hit('roll_1', T, 0.04, g, { to: 0.42, len: step * 16 - 0.02 });
      else if (trio && !last) { if (b16 === 4 || b16 === 12) hit('sn_1', T, 0.22, g); }
      else if (!last) {
        const pat = pass === 1 ? { 4: 3, 6: 1, 7: 1, 12: 3, 14: 2, 15: 1 } : { 4: 3, 12: 3, 14: bar % 2 ? 1 : 0, 15: bar % 2 ? 1 : 0 };
        const v = pat[b16]; if (v) hit('sn_' + v, T, v === 3 ? 0.42 : 0.2 + rnd(0.04), g);
      }
      if (intense && b16 % 2 === 1) hit('sn_1', T, 0.16 + rnd(0.03), g);
      if (trio && b16 === 0) hit('tri_1', T, 0.18, g, { pan: 0.5 });
      if (A.sleigh && b16 % 2 === 0) hit('sleigh_1', T, b16 % 4 === 0 ? 0.2 : 0.11, g, { pan: -0.4 });
      if (A.timp && (b16 === 0 || b16 === 8 || (intense && b16 === 12))) {
        let r = root - 12; while (r > 45) r -= 12; while (r < 36) r += 12;
        hit('timp_' + (b16 === 0 ? 2 : 1), T, 0.2, g, { rate: Math.pow(2, (r - SM.timpNote) / 12) });
      }
    } else if (b16 === 0 && bar % 2 === 0) hit('tri_1', T, 0.1, g, { pan: 0.5 });
    // --- Stress (Bossmusik): gehetztes Sechzehntel-Ostinato der tiefen Streicher mit Reibeton, darüber zitternde hohe Streicher ---
    if (A.stress) {
      const patt = [0, 0, 12, 0, 0, 7, 0, 12, 0, 0, 12, 0, 1, 0, 13, 12];
      spic(n(root - 12 + patt[b16]), T, b16 % 4 === 0 ? 0.2 : 0.12, g);
      if (b16 === 0 && (bar % 4 === 2 || rage)) pad([root + 24, root + 25 + (rage ? bar % 2 : 0)], T, step * 13, rage ? 0.05 : 0.035, { trem: rage ? 14 : 10, a: 0.25, rel: 0.25, lp0: 900, lp: 2600, bus: g });
      if (rage) { if (b16 % 4 === 2) hit('sn_2', T, 0.14, g); if (b16 === 0 && bar % 2 === 0) note('horn', root - 12, T, step * 6, 0.3, g, { rel: 0.1 }); if (b16 === 6 && bar % 2 === 1) [root, root + 3, root + 6].forEach((m) => note('tpt', m + 12, T, step * 1.6, 0.2, g)); }
    }
    // --- Tuba (Humpta) und Nachschlag ---
    let tr = root; while (tr > 47) tr -= 12; while (tr < 36) tr += 12;
    if (b16 === 0) note('tuba', tr, T, step * 3.2, soft ? 0.32 : 0.62, g);
    if (b16 === 8) note('tuba', tr + 7 <= 50 ? tr + 7 : tr - 5, T, step * 3.2, soft ? 0.28 : 0.55, g);
    if (A.after && (b16 === 4 || b16 === 12)) voiced(chord, A.afLo).forEach((m, i) => note(A.after, m, T + i * 0.004, step * 1.4, (pass === 2 ? 0.16 : 0.22) + rnd(0.02), g));
    // --- Melodie und Begleitstimmen ---
    const nt = notes.get(s);
    if (nt) {
      const [m, len] = nt, dur = len * step * (len <= 2 ? 0.85 : 0.94), v = soft ? 0.4 : 0.55;
      if (pass === 0) {
        note(A.lead, m, T, dur, v, g);
        if (A.dbl) note(A.dbl, m + 12, T, dur, 0.3, g);
        else if (len >= 4) note(A.bell, m + (A.bell === 'harp' ? 0 : 12), T, dur, 0.34, g);
      } else if (pass === 1) {
        note(A.hi, m + A.hiUp, T, dur, v * 0.8, g);
        note(A.lead, m, T, dur, v * 0.75, g);
        note(A.harm, harmonize(m, k[0], k[1], chord) + (A.harmUp || 0), T, dur, 0.36, g);
      } else {
        note(A.harm, m, T, dur, v * 0.85, g);
        if (len >= 4) note(A.lead, harmonize(m, k[0], k[1], chord) + 12, T, dur, 0.22, g);
      }
    }
    // Glocken-/Harfen-Gegenstimme in Achteln (Tutti und Trio)
    if ((pass >= 1 || soft) && b16 % 2 === 0 && !(last && b16 >= 8)) {
      const bi = A.bell === 'harp' || pass === 2 ? 'harp' : A.bell;
      const lo = bi === 'harp' ? 60 : 79, tones = voiced(chord, lo);
      const seq = [0, 1, 2, 1, 0, 1, 2, 3][(b16 >> 1) % 8];
      const m = seq === 3 ? tones[0] + 12 : tones[seq];
      note(bi, m, T, step * 2, bi === 'harp' ? 0.42 : 0.26, g);
    }
  }

  let mus = null, intense = false, rage = false; // rage: Der Boss ist fast besiegt – die Bossmusik zieht an
  function music(name) {
    if (!ctx) init();
    if (!ctx) return;
    if (mus && mus.name === name) return;
    stopMusic(); ambient(false);
    const S = SONGS[name]; if (!S) return;
    const g = ctx.createGain(); g.gain.value = 0.0001; g.connect(songBus || musBus);
    const m = { name, g, timer: null };
    mus = m;
    const go = () => {
      if (mus !== m) return;
      const band = loaded;
      g.gain.setValueAtTime(0.0001, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(band ? (ARR[name] && ARR[name].loud) || 0.7 : 1, ctx.currentTime + 0.6);
      if (ARR[name] && ARR[name].stress) intense = true; // Bossmusik: treibendes Schlagwerk von Anfang an
      const notes = new Map(); let pos = 0;
      for (const [mm, len] of S.mel) { if (mm) notes.set(pos, [mm, len]); pos += len; }
      const total = Math.max(128, pos);
      const A = ARR[name] || ARR.sand, k = KEYS[name] || [0, 0];
      let i = 0, next = ctx.currentTime + 0.12;
      const stepLen = () => 60 / (S.bpm * (rage && ARR[name] && ARR[name].stress ? 1.07 : 1)) / 4; // in der Wut-Phase eine Spur schneller
      m.timer = setInterval(() => {
        // Die Noten werden knapp eine halbe Sekunde im Voraus gesetzt: Ein kurzer Hänger der Seite ist dann nicht zu hören.
        // Hing sie länger, werden die verpassten Schritte übersprungen (die Musik bleibt im Takt), statt sie als Salve nachzuholen.
        const now = ctx.currentTime;
        if (next < now + 0.02) { const st = stepLen(), k = Math.ceil((now + 0.06 - next) / st); i += k; next += k * st; }
        while (next < now + 0.45) {
          const s = i % total, step = stepLen();
          if (band) bandStep(S, A, k, notes, s, Math.floor(i / total) % 3, next, step, g);
          else synthStep(S, notes, s, next, step, g);
          next += step; i++;
        }
      }, 60);
    };
    (loadSamples() || Promise.resolve()).then(go, go);
  }
  // Ersatz, falls die Samples nicht laden (z. B. offline): einfache Synth-Kapelle
  function synthStep(S, notes, s, next, step, g) {
    const bar = Math.floor(s / 16) % 8, b16 = s % 16, root = S.bass[bar];
    const dv = S.soft ? 0.45 : 1;
    if (b16 === 0 || b16 === 8) kick(next, 0.3 * dv, g);
    if (b16 === 4 || b16 === 12) snare(next, 0.13 * dv, g);
    if (b16 % 2 === 0) noise(0.025, { t0: next, filter: 'highpass', freq: 7000, vol: S.soft ? 0.018 : 0.03, bus: g });
    if (intense && b16 % 2 === 1) snare(next, 0.06, g);
    if (b16 === 0 || b16 === 8) pluck(n((b16 === 0 ? root : root + 7) - 12), next, step * 3, S.soft ? 0.16 : 0.24, g);
    if (b16 === 4 || b16 === 12) [0, S.minor ? 3 : 4, 7].forEach((iv) => pluck(n(root + 12 + iv), next, step * 1.5, S.soft ? 0.03 : 0.045, g));
    const nt = notes.get(s);
    if (nt) flute(n(nt[0]), next, nt[1] * step, S.soft ? 0.07 : 0.1, g);
  }
  function stopMusic() {
    intense = false; rage = false;
    if (!mus || !ctx) return;
    const m = mus; mus = null;
    try {
      m.g.gain.cancelScheduledValues(ctx.currentTime);
      m.g.gain.setValueAtTime(Math.max(0.0001, m.g.gain.value), ctx.currentTime);
      m.g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.5);
    } catch (e) {}
    clearInterval(m.timer);
    setTimeout(() => m.g.disconnect(), 1400);
  }

  // ---------- Jingles mit echten Instrumenten ----------
  const J = (inst, m, at, dur, vol, o) => note(inst, m, ctx.currentTime + at, dur, vol, jBus, o);
  const H = (name, at, vol, o) => hit(name, ctx.currentTime + at, vol, jBus, o);
  const fxBand = {
    beep() { J('xylo', 84, 0, 0.3, 0.5); H('sn_2', 0, 0.45); },
    go() {
      [[72, 0], [76, 0.08], [79, 0.16]].forEach(([m, at]) => J('tpt', m, at, 0.09, 0.6));
      [72, 76, 79, 84].forEach((m) => J('tpt', m, 0.24, 0.5, 0.42));
      J('tuba', 48, 0.24, 0.5, 0.7); J('picc', 96, 0.24, 0.4, 0.4);
      H('bd_3', 0.24, 0.55); H('crash_2', 0.24, 0.5); H('sn_4', 0.24, 0.5);
    },
    start() {
      // eigener Trommel-Auftakt: dreimal „Dra-ta-tat“ mit Pause, dann Tusch
      [0, 0.78, 1.56].forEach((b, k) => {
        H('sn_1', b, 0.22, { pan: -0.15 }); H('sn_2', b + 0.05, 0.28, { pan: 0.15 }); H('sn_3', b + 0.12, 0.42); H('sn_4', b + 0.24, 0.62 + k * 0.06);
        H('bd_1', b + 0.24, 0.32 + k * 0.08);
      });
      H('roll_1', 1.86, 0.05, { to: 0.5, len: 0.48 });
      H('bd_3', 2.36, 0.6); H('sn_4', 2.36, 0.6); H('crash_2', 2.36, 0.55); H('timp_2', 2.36, 0.45);
      [60, 64, 67, 72].forEach((m) => J('tpt', m, 2.36, 0.55, 0.38)); J('tuba', 36, 2.36, 0.6, 0.7);
    },
    won() {
      [72, 76, 79, 84, 79, 84, 88].forEach((m, i) => { J('flute', m, i * 0.11, 0.1, 0.55); J('glock', m + 12, i * 0.11, 0.2, 0.25); });
      [72, 76, 79].forEach((m) => J('tpt', m, 0.77, 0.7, 0.4)); J('tuba', 48, 0.77, 0.7, 0.7);
      H('crash_1', 0.77, 0.4); H('bd_2', 0.77, 0.6);
    },
    lost() { [67, 66, 65, 64].forEach((m, i) => { J('clar', m, i * 0.3, i === 3 ? 0.8 : 0.26, 0.3); J('tuba', m - 24, i * 0.3, i === 3 ? 0.7 : 0.26, 0.3); }); H('timp_1', 0.9, 0.25); },
    gameover() {
      [67, 66, 65, 64].forEach((m, i) => { J('clar', m - 12, i * 0.34, 0.3, 0.3); J('tuba', m - 24, i * 0.34, 0.3, 0.32); });
      J('tuba', 36, 1.4, 1.2, 0.45); J('clar', 48, 1.4, 1.4, 0.25); H('timp_2', 1.4, 0.3); H('crash_1', 1.4, 0.25);
    },
    victory() {
      const mel = [[72, 0], [72, .15], [72, .3], [76, .45], [79, .75], [76, 1.05], [79, 1.2], [84, 1.5]];
      mel.forEach(([m, at]) => { J('tpt', m, at, 0.14, 0.6); J('picc', m + 12, at, 0.14, 0.35); H(at < 1.5 ? 'sn_2' : 'sn_4', at, 0.35); });
      [60, 64, 67, 72].forEach((m) => J('tpt', m, 1.5, 1.4, 0.35)); J('tuba', 36, 1.5, 1.2, 0.8);
      H('bd_3', 1.5, 0.6); H('crash_2', 1.5, 0.6); J('glock', 96, 1.5, 1, 0.3);
    },
    join() { [72, 79].forEach((m, i) => J('xylo', m + 12, i * 0.08, 0.3, 0.5)); },
    respawn() { [67, 71, 74, 79].forEach((m, i) => J('harp', m, i * 0.06, 0.5, 0.55)); },
    pickup() { [79, 84, 88].forEach((m, i) => J('glock', m + 12, i * 0.05, 0.4, 0.45)); },
    revive() { [60, 64, 67, 72, 76, 79].forEach((m, i) => J('harp', m + 12, i * 0.06, 0.5, 0.6)); },
    perk() { [72, 76, 79, 84].forEach((m, i) => { J('glock', m + 12, i * 0.09, 0.6, 0.4); J('harp', m, i * 0.09, 0.6, 0.45); }); },
    extra() { [76, 79, 84, 88, 91].forEach((m, i) => J('xylo', m + 12, i * 0.07, 0.3, 0.5)); },
    solved() { [72, 76, 79, 84, 88].forEach((m, i) => { J('glock', m + 12, i * 0.08, 0.8, 0.45); J('harp', m, i * 0.08, 0.8, 0.5); }); H('crash_1', 0.4, 0.2); },
    door() { fx.door(); [60, 67, 72].forEach((m, i) => J('horn', m, 0.2 + i * 0.12, 0.6, 0.35)); },
    enter() { fx.enter(); H('timp_2', 0, 0.7); H('bd_1', 0, 0.75); J('tuba', 31, 0.02, 2.6, 0.55); J('tuba', 24, 0.02, 3.2, 0.5); J('horn', 43, 0.12, 2.4, 0.22); J('horn', 50, 0.2, 2.2, 0.14); },
    boot() { fx.boot(); [76, 79, 83, 86, 88, 91].forEach((m, i) => { J('glock', m + 12, 2.6 + i * 0.09, 2.2, 0.32); J('harp', m - 12, 2.6 + i * 0.09, 2.2, 0.4); }); },
    select() { fx.select(); J('glock', 96, 0, 0.4, 0.15); },
    reload() { fx.reload(); H('sn_1', 0, 0.12); },
    armor() { fx.armor(); },
    rankup() { H('roll_1', 0, 0.05, { to: 0.5, len: 0.3 }); [60, 64, 67, 72].forEach((m) => J('tpt', m, 0.3, 0.7, 0.35)); J('tuba', 36, 0.3, 0.7, 0.6); H('crash_2', 0.3, 0.35); H('bd_3', 0.3, 0.5); },
    pauseon() { fx.pauseon(); J('horn', 55, 0, 0.5, 0.25); },
    upgrade() { [60, 64, 67, 72, 76, 79, 84].forEach((m, i) => { J('harp', m, i * 0.06, 0.9, 0.5); J('glock', m + 24, i * 0.06, 0.9, 0.2); }); [60, 64, 67].forEach((m) => J('horn', m, 0.45, 1.2, 0.35)); H('crash_2', 0.45, 0.35); },
  };
  // Brabbel-Stimmen (eigene Umsetzung): pro Silbe ein kurzer Ton mit Vokal-Formant
  const VOICES = {
    kruemel: { f: 640, sp: 0.35, type: 'triangle', vol: 0.16, glide: 1.12, len: 0.075 },
    flocke: { f: 500, sp: 0.3, type: 'square', vol: 0.07, glide: 0.92, len: 0.07 },
    kitz: { f: 640, sp: 0.4, type: 'sine', vol: 0.5, glide: 1.2, len: 0.07, deer: true },
    mama: { f: 410, sp: 0.25, type: 'triangle', vol: 0.55, glide: 1.03, len: 0.13, deer: true },
    baron: { f: 135, sp: 0.3, type: 'sawtooth', vol: 0.09, glide: 0.85, len: 0.095 },
    fuchs: { f: 210, sp: 0.4, type: 'sawtooth', vol: 0.07, glide: 1.15, len: 0.08 },
    robo: { f: 180, sp: 0.1, type: 'square', vol: 0.05, glide: 1, len: 0.06 },
    frostig: { f: 280, sp: 0.18, type: 'triangle', vol: 0.13, glide: 0.86, len: 0.09 },
    eule: { f: 330, sp: 0.12, type: 'sine', vol: 0.2, glide: 0.78, len: 0.13 },
    jaeger: { f: 150, sp: 0.35, type: 'sawtooth', vol: 0.075, glide: 0.95, len: 0.1 },
    erzaehler: { f: 300, sp: 0.16, type: 'triangle', vol: 0.12, glide: 0.97, len: 0.085 },
    minister: { f: 160, sp: 0.18, type: 'square', vol: 0.055, glide: 0.9, len: 0.1 },
  };
  const FORMANT = { a: [800, 1200], e: [500, 1900], i: [320, 2400], o: [500, 900], u: [350, 800], 'ä': [650, 1700], 'ö': [450, 1500], 'ü': [320, 1800], y: [320, 2000] };
  function blip(voice, ch, k) {
    if (!ctx) return; const V = VOICES[voice]; if (!V) return;
    // Rehe brabbeln nicht: ein weiches, kurzes Blöken alle paar Buchstaben (nasaler Mundraum, leichtes Zittern)
    if (V.deer) { if ((k || 0) % 10) return; const f = V.f * (0.94 + Math.random() * 0.12); animal(0, { f, to: f * 0.84, a: 0.035, hold: V.len, rel: 0.12, vol: V.vol, vib: [9, f * 0.035], form: [[760, 4, 1], [1500, 5, 0.55], [2700, 4, 0.12]] }); return; }
    ch = (ch || 'a').toLowerCase();
    const code = ch.charCodeAt(0) || 97, vow = FORMANT[ch] || FORMANT['aeiou'[code % 5]];
    const t0 = ctx.currentTime, f = V.f * (1 + ((code * 37 + (k || 0) * 13) % 100) / 100 * V.sp - V.sp / 2);
    const o = ctx.createOscillator(), g = ctx.createGain(), b1 = ctx.createBiquadFilter(), b2 = ctx.createBiquadFilter(), mix = ctx.createGain();
    o.type = V.type; o.frequency.setValueAtTime(f, t0); o.frequency.exponentialRampToValueAtTime(f * V.glide, t0 + V.len);
    b1.type = 'bandpass'; b1.frequency.value = vow[0]; b1.Q.value = 5; b2.type = 'bandpass'; b2.frequency.value = vow[1]; b2.Q.value = 6;
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(V.vol, t0 + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t0 + V.len);
    mix.gain.value = 3.2; o.connect(b1); o.connect(b2); b1.connect(mix); b2.connect(mix);
    const dry = ctx.createGain(); dry.gain.value = 0.35; o.connect(dry); dry.connect(g); mix.connect(g); g.connect(sfxBus);
    o.start(t0); o.stop(t0 + V.len + 0.03);
  }
  // Klangsteine: fünf Töne einer Pentatonik
  const TONE_MIDI = { 3: 72, 4: 74, 5: 76, 6: 79, 7: 81 };
  function toneNote(nn, wrong) {
    if (!ctx) return; const m = TONE_MIDI[nn] || 76;
    if (loaded) { J('glock', m + 12, 0, 1.2, 0.55); J('harp', m, 0, 1.2, 0.45); }
    else tone(n(m + 12), 0.8, { vol: 0.2, type: 'sine' });
    if (wrong) fx.wrong();
  }
  // Ruhige Flächenmusik fürs Hauptmenü (eigener Klang): weiche Akkordflächen + Glitzertöne
  let amb = null;
  // ---------- Umgebung der Szenen: Wind, Blätter, Wasser, Regen, Grillen, Vögel – statt Musik ----------
  // Alles entsteht aus gefiltertem Rauschen und kurzen Tönen; jede Umgebung mischt ein paar Schichten.
  let sc = null, bedNoise = null;
  // ---------- Wetter im Spiel: leiser Regen, Sturm oder Wind unter dem Kampf (gleiche Bauart wie die Szenen-Umgebung) ----------
  let wxb = null;
  function wxBed(kind) {
    if (!ctx) return;
    if ((wxb && wxb.kind === kind) || (!wxb && !kind)) return;
    if (wxb) { const o = wxb; o.g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.35); setTimeout(() => { o.stop.forEach((x) => { try { x.stop(); } catch (e) {} }); try { o.g.disconnect(); } catch (e) {} }, 2200); wxb = null; }
    if (!kind) return;
    if (!bedNoise) { bedNoise = ctx.createBuffer(2, Math.floor(ctx.sampleRate * 7), ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = bedNoise.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } }
    const g = ctx.createGain(); g.gain.value = 0.0001; g.connect(sfxBus); g.gain.setTargetAtTime(1, ctx.currentTime, 0.9);
    const stop = [], t0 = ctx.currentTime;
    const lfo = (hz, amt, param) => { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = hz; lg.gain.value = amt; l.connect(lg); lg.connect(param); l.start(t0); stop.push(l); };
    const layer = (type, freq, q, vol, sw, fw) => {
      const src = ctx.createBufferSource(); src.buffer = bedNoise; src.loop = true;
      const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
      const v = ctx.createGain(); v.gain.value = vol; src.connect(f); f.connect(v); v.connect(g); src.start(t0, Math.random() * 6); stop.push(src);
      if (sw) lfo(sw[0], vol * sw[1], v.gain);
      if (fw) lfo(fw[0], fw[1], f.frequency);
    };
    if (kind === 'drizzle') { layer('highpass', 4200, 0.3, 0.016, [0.21, 0.2]); layer('bandpass', 1700, 0.5, 0.014, [0.13, 0.3]); }
    else if (kind === 'rain') { layer('highpass', 3800, 0.3, 0.028, [0.21, 0.2]); layer('bandpass', 1500, 0.5, 0.026, [0.13, 0.3]); layer('lowpass', 300, 0.4, 0.03, [0.07, 0.3]); }
    else if (kind === 'storm') { layer('highpass', 3200, 0.3, 0.042, [0.19, 0.25]); layer('bandpass', 1100, 0.5, 0.045, [0.13, 0.3]); layer('bandpass', 420, 2.5, 0.09, [0.08, 0.6], [0.05, 160]); layer('lowpass', 160, 0.4, 0.08, [0.06, 0.4]); }
    else if (kind === 'blizzard') { layer('bandpass', 520, 3.2, 0.17, [0.09, 0.55], [0.06, 230]); layer('bandpass', 1100, 5, 0.05, [0.13, 0.8], [0.045, 420]); layer('lowpass', 180, 0.4, 0.09, [0.07, 0.4]); }
    else if (kind === 'wind') { layer('bandpass', 480, 2.4, 0.06, [0.07, 0.6], [0.05, 180]); }
    wxb = { kind, g, stop };
  }
  function scene(kind) {
    if (!ctx) return;
    if (sc && sc.kind === kind) return;
    if (sc) { const o = sc; clearInterval(o.timer); o.g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.45); setTimeout(() => { o.stop.forEach((x) => { try { x.stop(); } catch (e) {} }); try { o.g.disconnect(); } catch (e) {} }, 2600); sc = null; }
    if (!kind) return;
    if (!bedNoise) { bedNoise = ctx.createBuffer(2, Math.floor(ctx.sampleRate * 7), ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = bedNoise.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } }
    const g = ctx.createGain(); g.gain.value = 0.0001; g.connect(sfxBus); g.gain.setTargetAtTime(1, ctx.currentTime, 0.7);
    const stop = [], t0 = ctx.currentTime, rnd = (a, b) => a + Math.random() * (b - a);
    const lfo = (hz, amt, param) => { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = hz; lg.gain.value = amt; l.connect(lg); lg.connect(param); l.start(t0); stop.push(l); };
    // eine Rauschschicht: Filter, Lautstärke, dazu langsames Auf und Ab von Lautstärke (sw) und Filter (fw)
    const layer = (type, freq, q, vol, sw, fw) => {
      const src = ctx.createBufferSource(); src.buffer = bedNoise; src.loop = true;
      const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
      const v = ctx.createGain(); v.gain.value = vol; src.connect(f); f.connect(v); v.connect(g); src.start(t0, Math.random() * 6); stop.push(src);
      if (sw) lfo(sw[0], vol * sw[1], v.gain);
      if (fw) lfo(fw[0], fw[1], f.frequency);
    };
    const pan = (node, x) => { if (!ctx.createStereoPanner) { node.connect(g); return; } const p = ctx.createStereoPanner(); p.pan.value = x; node.connect(p); p.connect(g); };
    // Grillen: hoher Ton, schnell an und aus, in Schüben
    const crickets = (f, vol, rate, x) => {
      const o = ctx.createOscillator(), a = ctx.createGain(), b = ctx.createGain(), v = ctx.createGain(); o.frequency.value = f; a.gain.value = 0.5; b.gain.value = 0.5; v.gain.value = vol;
      const sq = ctx.createOscillator(), sg = ctx.createGain(); sq.type = 'square'; sq.frequency.value = rnd(26, 34); sg.gain.value = 0.5; sq.connect(sg); sg.connect(a.gain); sq.start(t0); stop.push(sq);
      lfo(rate, 0.5, b.gain); o.connect(a); a.connect(b); b.connect(v); pan(v, x); o.start(t0); stop.push(o);
    };
    // Vogelruf: ein paar kurze, gleitende Pfeiftöne
    const bird = (t, f, n, x, vol) => {
      const v = ctx.createGain(); v.gain.value = vol; pan(v, x);
      for (let i = 0; i < n; i++) { const o = ctx.createOscillator(), e = ctx.createGain(), s = t + i * rnd(0.11, 0.16), up = Math.random() < 0.5, d = rnd(0.05, 0.09); o.frequency.setValueAtTime(f * (up ? 0.82 : 1.2), s); o.frequency.exponentialRampToValueAtTime(f * (up ? 1.15 : 0.9), s + d); e.gain.setValueAtTime(0.0001, s); e.gain.linearRampToValueAtTime(1, s + 0.012); e.gain.exponentialRampToValueAtTime(0.001, s + d + 0.03); o.connect(e); e.connect(v); o.start(s); o.stop(s + d + 0.06); }
    };
    // Blubbern im Wasser und Tropfen
    const blub = (t, f, x, vol) => { const o = ctx.createOscillator(), e = ctx.createGain(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 2.2, t + 0.07); e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(vol, t + 0.008); e.gain.exponentialRampToValueAtTime(0.0005, t + 0.09); o.connect(e); pan(e, x); o.start(t); o.stop(t + 0.11); };
    let next = t0 + 0.8, ev = null;
    if (kind === 'wald') {
      layer('bandpass', 1900, 0.7, 0.032, [0.11, 0.75], [0.07, 600]); layer('lowpass', 380, 0.3, 0.06, [0.05, 0.4]); // leises Blätterrauschen in Böen, kein Dauerzischen
      ev = (t) => { bird(t, rnd(2600, 4600), 2 + Math.floor(Math.random() * 4), rnd(-0.8, 0.8), rnd(0.018, 0.04)); return rnd(0.9, 3.6); };
    } else if (kind === 'berg') {
      layer('bandpass', 520, 3.2, 0.30, [0.09, 0.55], [0.06, 230]); layer('bandpass', 1100, 5, 0.09, [0.13, 0.8], [0.045, 420]); layer('lowpass', 180, 0.4, 0.16, [0.07, 0.4]);
    } else if (kind === 'sumpf') {
      layer('lowpass', 300, 0.4, 0.10, [0.05, 0.4]); layer('bandpass', 2400, 0.6, 0.012, [0.1, 0.6]);
      crickets(4300, 0.010, 1.7, -0.6); crickets(4750, 0.007, 2.3, 0.7);
      ev = (t) => { blub(t, rnd(260, 520), rnd(-0.7, 0.7), rnd(0.03, 0.07)); if (Math.random() < 0.5) blub(t + rnd(0.08, 0.2), rnd(300, 620), rnd(-0.7, 0.7), 0.04); return rnd(0.5, 2.4); };
    } else if (kind === 'nacht') {
      layer('lowpass', 380, 0.4, 0.07, [0.06, 0.5]); layer('bandpass', 2800, 0.6, 0.014, [0.09, 0.7], [0.05, 700]);
      crickets(4100, 0.012, 1.9, -0.7); crickets(4600, 0.009, 2.6, 0.6); crickets(5200, 0.005, 1.3, 0.1);
    } else if (kind === 'fluss') {
      layer('bandpass', 1300, 0.45, 0.10, [0.23, 0.25], [0.31, 260]); layer('highpass', 4200, 0.3, 0.022, [0.37, 0.4]); layer('lowpass', 260, 0.4, 0.10, [0.08, 0.3]);
      ev = (t) => { blub(t, rnd(500, 1100), rnd(-0.8, 0.8), rnd(0.012, 0.03)); if (Math.random() < 0.25) bird(t + 0.3, rnd(2400, 3600), 2, rnd(-0.8, 0.8), 0.016); return rnd(0.25, 1.1); };
    } else if (kind === 'burg') {
      layer('highpass', 2600, 0.3, 0.05, [0.19, 0.2]); layer('bandpass', 900, 0.5, 0.04, [0.13, 0.3]); layer('bandpass', 420, 2.5, 0.16, [0.08, 0.6], [0.05, 160]); layer('lowpass', 150, 0.4, 0.16, [0.06, 0.4]);
      ev = (t) => { blub(t, rnd(900, 1800), rnd(-0.8, 0.8), rnd(0.008, 0.02)); return rnd(0.08, 0.4); };
    }
    sc = { kind, g, stop, timer: ev ? setInterval(() => { while (next < ctx.currentTime + 0.6) next += ev(next); }, 200) : 0 };
  }
  function ambient(on, quick) {
    if (!ctx) return;
    if (!on) { if (amb) { clearInterval(amb.timer); const g = amb.g; g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.6); setTimeout(() => g.disconnect(), 3000); amb = null; } return; }
    if (amb) return;
    stopMusic();
    const g = ctx.createGain(); g.gain.value = 0.0001; g.connect(musBus); g.gain.setTargetAtTime(0.9, ctx.currentTime, quick ? 0.3 : 1.2);
    const CH = [[48, 55, 64, 67, 71, 74], [45, 52, 60, 64, 67, 71], [41, 48, 57, 64, 67, 69], [43, 50, 59, 62, 69, 74]];
    let k = 0, next = ctx.currentTime + 0.2, tw = ctx.currentTime + 1;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1100; lp.Q.value = 0.5; lp.connect(g);
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 450; lfo.connect(lg); lg.connect(lp.frequency); lfo.start();
    const pad = (m, t0, dur) => {
      for (const [type, det, vol] of [['sawtooth', -6, 0.018], ['sawtooth', 7, 0.018], ['triangle', 0, 0.03]]) {
        const o = ctx.createOscillator(), e = ctx.createGain(); o.type = type; o.frequency.value = n(m); o.detune.value = det;
        e.gain.setValueAtTime(0.0001, t0); e.gain.linearRampToValueAtTime(vol, t0 + 2.2); e.gain.setValueAtTime(vol, t0 + dur - 1); e.gain.linearRampToValueAtTime(0.0001, t0 + dur + 2.5);
        o.connect(e); e.connect(lp); o.start(t0); o.stop(t0 + dur + 2.6);
      }
    };
    amb = { g, timer: setInterval(() => {
      while (next < ctx.currentTime + 1) { const ch = CH[k++ % CH.length]; ch.forEach((m) => pad(m, next, 7)); next += 7; }
      while (tw < ctx.currentTime + 0.5) {
        const ch = CH[(k + CH.length - 1) % CH.length], m = ch[2 + Math.floor(Math.random() * 4)] + 24;
        if (loaded) note(Math.random() < 0.6 ? 'glock' : 'harp', Math.random() < 0.6 ? m : m - 12, tw, 2, 0.12 + Math.random() * 0.1, g);
        tw += 0.9 + Math.random() * 1.8;
      }
    }, 200) };
    amb.lfo = lfo;
  }
  // ---------- Filmmusik der Szenen (eigene Stücke) ----------
  // Jede Szene hat eine Partitur: Liste von Einsätzen [Zeit in s, Funktion]. score(name, t) wird jedes Bild mit der Szenenzeit
  // aufgerufen und setzt alles ein, was gerade fällig ist. Pausiert die Szene, kommt nichts nach; springt sie, setzt die Musik dort neu ein.
  // Besetzung: Streicherfläche (Synthese), dazu die echten Instrumente der Kapelle (Harfe, Flöte, Klarinette, Horn, Tuba, Pauke …).
  let scoreBus = null, scoreSt = null;
  const HV_GAIN = 1.3; // Mausfreunde-Musik: eigener Bus am Kompressor (läuft, wenn Musik ODER Geräusche an sind)
  const SCORE_GAIN = 2; // nach Messung: deutlich hörbar, aber unter Stimmen und Geräuschen
  const SCORES = {};
  function scoreOut() { if (!scoreBus) { scoreBus = ctx.createGain(); scoreBus.gain.value = 0; scoreBus.connect(musBus); } return scoreBus; }
  // weiche Streicherfläche: je Ton zwei leicht verstimmte Sägezähne, dunkel gefiltert, langsam ein- und ausschwingend
  function pad(ms, T, dur, vol, o = {}) {
    const a = o.a == null ? 0.7 : o.a, rel = o.rel == null ? 1.2 : o.rel, hold = Math.max(a, dur), end = T + hold + rel + 0.1;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.5; lp.frequency.setValueAtTime(o.lp0 || 420, T); lp.frequency.linearRampToValueAtTime(o.lp || 1300, T + a + hold * 0.4);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, T); g.gain.linearRampToValueAtTime(vol, T + a); if (o.swell) g.gain.linearRampToValueAtTime(vol * o.swell, T + hold); else g.gain.setValueAtTime(vol, T + hold); g.gain.linearRampToValueAtTime(0.0001, T + hold + rel);
    let out = lp;
    if (o.trem) { const tg = ctx.createGain(); tg.gain.value = 0.62; const l = ctx.createOscillator(), lg = ctx.createGain(); l.type = 'triangle'; l.frequency.value = o.trem; lg.gain.value = 0.38; l.connect(lg); lg.connect(tg.gain); l.start(T); l.stop(end); lp.connect(tg); out = tg; }
    out.connect(g); g.connect(o.bus || scoreOut());
    const vib = ctx.createOscillator(), vg = ctx.createGain(); vib.frequency.value = 4.9; vg.gain.value = o.vib == null ? 6 : o.vib; vib.connect(vg); vib.start(T); vib.stop(end);
    ms.forEach((m, i) => { for (const det of [-7, 6]) {
      const osc = ctx.createOscillator(), og = ctx.createGain(); osc.type = 'sawtooth'; osc.frequency.value = n(m); osc.detune.value = det + (i % 2 ? 3 : -2); vg.connect(osc.detune); og.gain.value = 0.5 / Math.sqrt(ms.length); osc.connect(og);
      if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = (det < 0 ? -0.4 : 0.4) * (i % 2 ? 1 : 0.6); og.connect(p); p.connect(lp); } else og.connect(lp);
      osc.start(T); osc.stop(end); } });
  }
  // ein Ton eines echten Instruments; ohne geladene Samples ersatzweise ein weicher Dreieckston
  function sNote(inst, m, T, dur, vol, o) {
    if (loaded) return note(inst, m, T, dur, vol, scoreOut(), o);
    const osc = ctx.createOscillator(), g = ctx.createGain(); osc.type = 'triangle'; osc.frequency.value = n(m); g.gain.setValueAtTime(0.0001, T); g.gain.linearRampToValueAtTime(vol * 0.35, T + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, T + dur + 0.25); osc.connect(g); g.connect(scoreOut()); osc.start(T); osc.stop(T + dur + 0.3);
  }
  function buildScore(name) {
    const ev = [], add = (t, f) => ev.push([t, f]);
    const N = (inst, t, m, dur, vol, o) => add(t, (T) => sNote(inst, m, T, dur, vol, o));
    const PAD = (t, ms, dur, vol, o) => add(t, (T) => pad(ms, T, dur, vol, o));
    const HIT = (t, nm, vol, o) => add(t, (T) => { if (loaded) hit(nm, T, vol, scoreOut(), o); });
    // Folge: [Schlag, Note, Länge in Schlägen, Lautstärke-Faktor]
    const SEQ = (inst, t0, b, list, vol, o) => list.forEach(([at, m, len, k]) => { if (m) N(inst, t0 + at * b, m, (len || 1) * b * 0.96, vol * (k || 1), o); });
    const ARP = (t0, b, tones, count, vol) => { for (let i = 0; i < count; i++) N('harp', t0 + i * b, tones[i % tones.length], b * 3, vol * (i % tones.length === 0 ? 1.15 : 0.85)); };
    const MARSCH = (t0, b, bars, vol) => { for (let k = 0; k < bars * 4; k++) { const t = t0 + k * b; HIT(t, 'sn_' + (k % 2 ? 2 : 3), vol * (k % 4 === 0 ? 0.5 : 0.3)); HIT(t + b / 2, 'sn_1', vol * 0.22); if (k % 2 === 1) HIT(t + b * 0.75, 'sn_1', vol * 0.18); if (k % 4 === 0) HIT(t, 'bd_2', vol * 0.5); } };
    // Motiv des Barons: schwerer, hinkender Marsch in d-Moll (Tuba, tiefe Klarinette, Hornstoß)
    const BARON = (t0, t1, vol, fade) => { const b = 0.6; for (let k = 0, t = t0; t < t1 - 0.2; k++, t += b) { const v = 0.6 * vol * (fade ? 1 - (t - t0) / (t1 - t0) * fade : 1), m = [38, 38, 41, 40, 38, 38, 44, 45][k % 8];
      N('tuba', t, m, b * 0.55, 0.7 * v); if (k % 2) N('horn', t, [50, 53, 57][k % 3], b * 0.3, 0.3 * v); if (k % 4 === 0) HIT(t, 'timp_1', 0.4 * v, { rate: 0.84 }); if (k % 8 === 4) N('clar', t, 62, b * 1.6, 0.34 * v); if (k % 8 === 6) N('clar', t, 61, b * 1.6, 0.34 * v); } };
    // Mäuse geben nicht auf: steigender Hornruf, leise Trommel, offener Schlussklang (es geht weiter …)
    const MUT = (t0, key, vol) => { const k = key || 0; [[0, 57], [0.42, 60], [0.84, 64], [1.26, 69]].forEach(([at, m], i) => N(i < 3 ? 'horn' : 'tpt', t0 + at, m + k, i < 3 ? 0.36 : 1.1, (i < 3 ? 0.5 : 0.36) * vol));
      MARSCH(t0, 0.42, 1.5, vol * 0.8); PAD(t0 + 1.26, [45 + k, 52 + k, 57 + k, 62 + k], 1.5, 0.075 * vol, { a: 0.3, rel: 0.9, lp: 1700 }); N('glock', t0 + 2.5, 88 + k, 1.2, 0.22 * vol); HIT(t0 + 1.26, 'timp_2', 0.4 * vol); };

    if (name === 'intro') {
      // 1) Morgen auf der Lichtung (0–12,5): C-Dur, Harfe, Flöte
      const b = 0.9; [[48, 55, 60, 64], [45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 59]].forEach((c, i) => { const t = 0.3 + i * b * 3.2; PAD(t, c.slice(0, 3).concat(c[3] + 12), b * 3.2, 0.06, { lp: 1500 }); ARP(t, b * 0.4, [c[0], c[1], c[2], c[3], c[2] + 12, c[3], c[2], c[1]], 8, 0.36); });
      SEQ('flute', 0.3, b, [[0.4, 76, 1.4], [1.8, 79, 0.5], [2.3, 84, 1.8], [4.4, 81, 1.2], [5.6, 79, 0.5], [6.1, 76, 1.8], [8.2, 77, 0.9], [9.1, 76, 0.9], [10.0, 74, 1.4], [11.4, 72, 0.5], [11.9, 74, 1.4]], 0.34);
      // 2) Pünktchen und der Schmetterling (12,5–20): hüpfend, dann ganz still und funkelnd
      const b2 = 0.3; for (let k = 0; k < 14; k++) { const t = 12.6 + k * b2; N('harp', t, k % 2 ? [55, 57, 53, 55][Math.floor(k / 2) % 4] : [48, 45, 41, 43][Math.floor(k / 4) % 4], b2 * 1.5, 0.4); N('xylo', t, [72, 76, 79, 76, 81, 79, 76, 79, 77, 81, 84, 81, 83, 86][k], b2 * 0.8, 0.3); }
      SEQ('flute', 12.6, b2, [[1, 88, 0.5], [1.5, 86, 0.5], [2, 88, 1], [7, 91, 0.5], [7.5, 88, 0.5], [8, 91, 1], [12, 93, 0.5], [12.5, 91, 0.5], [13, 96, 2]], 0.24);
      PAD(16.9, [60, 67, 74, 76], 2.6, 0.045, { lp: 1800 }); [[17.05, 91], [17.5, 96], [17.95, 98], [18.5, 103], [19.2, 96]].forEach(([t, m]) => N('glock', t, m, 1.2, 0.2));
      // 3) Der Boden bebt (20–30,9): Baron-Motiv schwillt an; vor dem Schuss hält alles den Atem an
      PAD(20.0, [26, 33], 4.4, 0.085, { a: 2.6, lp0: 180, lp: 520, trem: 7, rel: 0.5 }); for (let k = 0; k < 7; k++) HIT(20.2 + k * 0.6, 'timp_1', 0.16 + k * 0.05, { rate: 0.8 });
      BARON(24.6, 27.7, 1); HIT(24.6, 'timp_2', 0.6, { rate: 0.8 }); [50, 53, 57, 62].forEach((m) => N('horn', 24.6, m, 0.7, 0.34));
      PAD(27.8, [38, 44, 45, 51], 2.95, 0.07, { a: 2.4, lp0: 300, lp: 2200, trem: 11, rel: 0.06, swell: 1.9 }); HIT(28.9, 'roll_1', 0.2, { len: 1.9, to: 0.55 }); N('clar', 29.4, 63, 1.4, 0.3);
      // 4) Stille nach dem Schuss, dann ein einzelner fallender Ruf
      PAD(32.0, [38, 50], 1.6, 0.05, { a: 0.9, lp: 700 }); SEQ('clar', 31.9, 0.55, [[0, 69, 1], [1, 65, 1], [2, 62, 1.6]], 0.3);
      // 5) Der Baron fährt lachend davon, die Mäuse haben alles gesehen
      BARON(33.2, 36.6, 0.8, 0.8); PAD(36.6, [57, 64, 69, 72], 4.6, 0.07, { lp: 1500, trem: 6 }); [[36.9, 57], [38.0, 64], [39.1, 69], [40.2, 64]].forEach(([t, m]) => N('harp', t, m, 2, 0.55));
      // 6) Mama kommt zurück (41,5–47,5): drängende Harfe, dann das Klagelied
      ARP(41.5, 0.156, [45, 52, 57, 60, 64, 60, 57, 52], 16, 0.34); PAD(41.5, [45, 57, 60, 64], 2.6, 0.06, { a: 1.6, lp: 1700, swell: 1.5, rel: 0.5 }); PAD(44.3, [41, 53, 57, 64], 1.2, 0.07, { a: 0.15, lp: 1200, rel: 1.4 });
      const L = 1.08, T0 = 45.0; // Klagelied in a-Moll
      [[0, [45, 52, 60, 64]], [2.4, [41, 53, 57, 60]], [4.7, [38, 50, 53, 57]], [6.4, [40, 52, 56, 59]], [7.9, [45, 52, 57, 60, 64]]].forEach(([at, c], i, all) => PAD(T0 + at, c, (i < all.length - 1 ? all[i + 1][0] - at : 2.6), i === 4 ? 0.085 : 0.075, { lp: 1500, a: 0.6 }));
      SEQ('clar', T0, L, [[0, 76, 1.5], [1.5, 74, 0.5], [2.2, 72, 1.6], [4.35, 74, 1.1], [5.5, 77, 0.45], [5.95, 76, 1.4], [7.4, 72, 0.9]], 0.42);
      SEQ('flute', T0, L, [[4.35, 77, 1.1], [5.95, 80, 1.4], [7.4, 76, 0.9]], 0.2);
      [[45.0, 45], [46.3, 52], [47.6, 41], [48.9, 53], [50.1, 38], [51.2, 50], [51.9, 40], [52.6, 52]].forEach(([t, m]) => { N('harp', t, m, 2, 0.4); N('harp', t + 0.45, m + 12, 2, 0.3); N('harp', t + 0.9, m + 19, 2, 0.28); });
      N('clar', 53.96, 69, 1.5, 0.4); N('glock', 52.95, 100, 1.4, 0.16); // Pünktchens Ohr zuckt: ein heller Ton Hoffnung
      // 7) „Das lassen wir nicht zu!“ (54–58,5)
      MUT(54.3, 0, 1); MARSCH(56.6, 0.42, 1, 0.9); HIT(57.6, 'roll_1', 0.25, { len: 0.85, to: 0.6 }); PAD(56.4, [43, 50, 55, 59], 2.0, 0.07, { a: 0.8, lp: 1900, swell: 1.5, rel: 0.3 });
      // 8) Aufbruch (58,5–70,5): der Marsch der Mäuse, hier noch ohne Eile – erst zur Verfolgung zieht er an
      const st = 60 / 132 / 4, M0 = 58.55, mel = SONGS.sand.mel, bass = SONGS.sand.bass; let pos = 0;
      for (const [m, len] of mel) { const t = M0 + pos * st; if (t > 69.4) break; if (m) { N('tpt', t, m, len * st * 0.9, 0.34); if (pos >= 48) N('picc', t, m + 12, len * st * 0.8, 0.2); } pos += len; }
      for (let k = 0; k < 24; k++) { const t = M0 + k * st * 4, r = bass[Math.floor(k / 4) % 8]; if (t > 69.4) break; N('tuba', t, k % 2 ? r + 7 : r, st * 2.6, 0.6); N('horn', t + st * 2, r + 12, st * 1.2, 0.26); N('horn', t + st * 2, r + 16, st * 1.2, 0.22); }
      MARSCH(M0, st * 4, 6, 1); HIT(M0, 'crash_2', 0.42); HIT(64.0, 'crash_1', 0.36);
      [48, 55, 64, 72].forEach((m) => N('tpt', 69.45, m, 0.9, 0.3)); N('tuba', 69.45, 36, 0.9, 0.7); HIT(69.45, 'crash_2', 0.5); HIT(69.45, 'bd_3', 0.6);
    } else if (name.startsWith('cliff')) {
      const v = name.slice(6);
      BARON(0.2, 3.5, 0.95); HIT(0.2, 'timp_2', 0.5, { rate: 0.8 }); PAD(3.5, [38, 45, 50], 2.9, 0.05, { lp: 800, trem: 5 }); SEQ('clar', 3.7, 0.3, [[0, 62, 1], [1, 65, 1], [2, 64, 1], [3, 61, 2], [6, 62, 1], [7, 57, 2.4]], 0.3);
      if (v === 'berg') { // kalt und hoch: Glockenspiel, Flöten; die Wechte knirscht, dann rollt es
        PAD(6.3, [62, 65, 68, 71], 2.6, 0.05, { a: 2.2, lp0: 600, lp: 2600, trem: 10, rel: 0.1, swell: 2 }); [[6.3, 98], [7.3, 97], [8.2, 95], [8.75, 94]].forEach(([t, m]) => N('glock', t, m, 0.8, 0.2));
        HIT(8.95, 'timp_1', 0.7, { rate: 0.7 }); PAD(9.0, [26, 33, 38], 2.4, 0.095, { a: 0.1, lp0: 500, lp: 260, rel: 1.4 }); for (let k = 0; k < 12; k++) N('harp', 9.1 + k * 0.13, 86 - k * 4 + (k % 2), 1.5, 0.3 - k * 0.012);
        MUT(11.9, 2, 0.9);
      } else if (v === 'sumpf') { // schwül und schief: Ganztonleiter auf der Harfe, tiefe Klarinette
        ARP(6.3, 0.3, [50, 54, 56, 60, 62, 66, 62, 60, 56, 54], 9, 0.32); PAD(6.3, [38, 44, 48, 54], 2.8, 0.06, { lp: 900, trem: 4 }); N('clar', 7.4, 54, 1.6, 0.36);
        N('tuba', 9.25, 34, 0.7, 0.9); N('tuba', 9.6, 39, 0.5, 0.7); N('glock', 9.3, 91, 0.8, 0.22); N('glock', 9.45, 92, 0.8, 0.2); PAD(9.6, [39, 46, 51], 1.6, 0.06, { a: 0.2, lp: 700 });
        MUT(11.8, -2, 0.9);
      } else if (v === 'nacht') { // geheimnisvoll: schwebende Fläche, Glockenspiel wie Sterne
        PAD(6.2, [50, 57, 64, 68], 5.0, 0.055, { a: 1.6, lp: 1600 }); [[6.4, 88], [7.0, 93], [7.6, 90], [8.2, 95], [8.9, 88], [9.3, 100]].forEach(([t, m]) => N('glock', t, m, 1.4, 0.18));
        for (let k = 0; k < 10; k++) N('harp', 9.3 + k * 0.07, 62 + [0, 2, 4, 6, 7, 9, 11, 12, 14, 16][k], 1.6, 0.26); N('clar', 10.2, 56, 1.6, 0.34); HIT(11.2, 'timp_1', 0.5, { rate: 0.75 });
        MUT(12.0, 4, 0.85);
      } else if (v === 'fluss') { // wiegend im 6/8-Takt: Harfe und Klarinette, dann zieht der Dampfer davon
        for (let k = 0; k < 12; k++) N('harp', 5.6 + k * 0.27, [43, 55, 59, 62, 59, 55][k % 6], 1.2, 0.36); PAD(5.6, [43, 55, 59, 62], 3.0, 0.05, { lp: 1400 }); SEQ('clar', 5.6, 0.27, [[0, 74, 3], [3, 71, 2], [5, 72, 1], [6, 74, 3], [9, 79, 3]], 0.32);
        PAD(9.3, [41, 53, 57, 60], 2.4, 0.06, { lp: 1200 }); SEQ('clar', 9.5, 0.4, [[0, 77, 1.5], [1.5, 76, 0.5], [2, 72, 1.5], [3.5, 69, 2.2]], 0.34);
        MUT(11.9, -5, 0.9);
      } else { // Burg: dunkle, orgelhafte Akkorde, Pauke zum Donner; das Gitter fällt in die Stille
        PAD(6.4, [38, 45, 50, 53, 57], 1.5, 0.085, { a: 0.3, lp: 1000, rel: 0.2 }); HIT(6.4, 'timp_2', 0.5, { rate: 0.8 });
        HIT(8.38, 'timp_1', 0.7, { rate: 0.66 }); PAD(8.45, [34, 41, 46, 50], 1.0, 0.09, { a: 0.1, lp: 800, rel: 0.6 });
        [[9.2, [33, 45, 52, 57]], [9.9, [34, 46, 53, 58]], [10.6, [35, 47, 54, 59]]].forEach(([t, c], i) => PAD(t, c, 0.7, 0.06 + i * 0.012, { a: 0.25, lp: 1100 + i * 300, rel: 0.3 })); PAD(11.3, [36, 48, 55, 60, 63], 0.9, 0.09, { a: 0.1, lp: 1500, rel: 0.5 });
        MUT(12.2, 3, 0.95);
      }
    } else if (name === 'outro') {
      // 1) Der Baron heult im Matsch (0–9,5): jammernder Walzer, Tuba und näselnde Klarinette
      const w = 0.5; for (let k = 0; k < 6; k++) { const t = 0.3 + k * w * 3, r = [38, 43, 45, 38, 43, 45][k], c = [[57, 62, 65], [58, 62, 67], [57, 61, 64], [57, 62, 65], [58, 62, 67], [57, 61, 64]][k]; N('tuba', t, r, w * 0.8, 0.7); c.forEach((m) => { N('clar', t + w, m, w * 0.5, 0.2); N('clar', t + w * 2, m, w * 0.5, 0.2); }); }
      SEQ('clar', 0.3, w, [[0, 81, 1.6], [2, 82, 0.5], [2.5, 81, 0.5], [3, 77, 2.2], [6, 76, 1.6], [8, 77, 0.5], [8.5, 76, 0.5], [9, 74, 2.2], [12, 74, 1], [13, 79, 1], [14, 82, 1], [15, 79, 1.4], [17, 76, 0.9], [18, 74, 2.5]], 0.36);
      // 2) Waldkrankenhaus (9,5–16): Wiegenlied, Glockenspiel und Harfe
      const q = 0.8; [[41, 53, 57, 60], [46, 53, 58, 62], [48, 52, 55, 60], [41, 53, 57, 60]].forEach((c, i) => { const t = 9.6 + i * q * 2; PAD(t, c, q * 2, 0.05, { lp: 1500 }); ARP(t, q / 2, [c[0], c[1], c[2], c[3]], 4, 0.34); });
      SEQ('glock', 9.6, q, [[0, 84, 1], [1, 81, 1], [2, 82, 1], [3, 86, 1], [4, 84, 1], [5, 79, 1], [6, 81, 2]], 0.2); SEQ('flute', 9.6, q, [[0, 72, 2], [2, 74, 2], [4, 72, 2], [6, 69, 2]], 0.24);
      // 3) Wieder gesund (16–22): es wird hell
      [[16.3, [41, 53, 57, 60]], [18.2, [46, 53, 58, 62]], [20.1, [48, 55, 58, 64]]].forEach(([t, c], i) => { PAD(t, c, 1.9, 0.055 + i * 0.01, { lp: 1700 + i * 300 }); ARP(t, 0.24, [c[0], c[1], c[2], c[3], c[2] + 12, c[3]], 8, 0.3); });
      SEQ('flute', 17.4, 0.48, [[0, 81, 1], [1, 84, 1], [2, 89, 2], [4, 86, 1], [5, 89, 1], [6, 91, 2], [8, 88, 1], [9, 96, 2]], 0.3);
      // 4) Tanzfest (22–29): die ganze Kapelle
      const st = 60 / 144 / 4, M0 = 22.3, mel = SONGS.fair.mel, bass = SONGS.fair.bass; let pos = 0;
      for (const [m, len] of mel) { const t = M0 + pos * st; if (t > 28.9) break; if (m) { N('picc', t, m + 12, len * st * 0.8, 0.26); N('clar', t, m, len * st * 0.9, 0.3); } pos += len; }
      for (let k = 0; k < 17; k++) { const t = M0 + k * st * 4, r = bass[Math.floor(k / 4) % 8]; if (t > 28.9) break; N('tuba', t, k % 2 ? r + 7 : r, st * 2.4, 0.6); N('horn', t + st * 2, r + 12, st, 0.26); N('horn', t + st * 2, r + 16, st, 0.22); HIT(t, 'bd_2', 0.4); HIT(t + st * 2, 'sn_2', 0.3); if (k % 4 === 0) HIT(t, 'tri_1', 0.25); }
      // 5) ENDE (29–34,5): Schlussklang
      [41, 53, 57, 60, 65].forEach((m, i) => N(i < 2 ? 'tuba' : 'tpt', 29.2, m, 1.0, i < 2 ? 0.6 : 0.3)); HIT(29.2, 'crash_2', 0.5); HIT(29.2, 'bd_3', 0.6);
      PAD(29.3, [41, 53, 57, 60, 65], 3.2, 0.07, { lp: 1900, rel: 1.8 }); for (let k = 0; k < 14; k++) N('harp', 29.5 + k * 0.08, 53 + [0, 4, 7, 12, 16, 19, 24, 28, 31, 36, 31, 28, 24, 19][k], 2, 0.3); N('glock', 30.7, 89, 1.6, 0.24); N('glock', 31.1, 96, 1.6, 0.22);
    }
    return ev.sort((x, y) => x[0] - y[0]);
  }
  function score(name, t) {
    if (!name) return scoreOff();
    if (!scoreSt || scoreSt.name !== name) { scoreSt = { name, ev: SCORES[name] || (SCORES[name] = buildScore(name)), i: 0, t: -9 }; loadSamples(); }
    const S = scoreSt, bus = scoreOut();
    if (t < S.t - 0.05 || t > S.t + 0.6) { S.i = S.ev.findIndex((e) => e[0] >= t - 0.06); if (S.i < 0) S.i = S.ev.length; } // Sprung oder Neubeginn: dort einsetzen, nichts nachholen
    S.t = t; bus.gain.cancelScheduledValues(ctx.currentTime); bus.gain.setTargetAtTime(SCORE_GAIN, ctx.currentTime, 0.06);
    while (S.i < S.ev.length && S.ev[S.i][0] <= t + 0.3) { const e = S.ev[S.i++]; try { e[1](ctx.currentTime + Math.max(0.012, e[0] - t)); } catch (err) { console.warn(err); } }
  }
  // ---------- Mausfreunde: himmlische Musik, solange die Mäuse laufen (eigene Komposition, D-Dur mit lydischem Glanz) ----------
  // heaven(true) beim Rufen: Chor und Harfe schwellen in der Pause an (1,5 s), dann blüht alles auf und läuft taktweise weiter.
  // heaven(false), sobald die Mäuse durch sind: Schlussakkord klingt aus. Das laufende Lied wird solange leiser.
  const HV_BAR = 1.6, HV_HOLD = 1.5;
  // „Aah“-Chor: je Stimme drei verstimmte Sägezähne mit eigenem Vibrato durch vier Formantfilter
  function choir(ms, T, dur, vol, bus, o = {}) {
    const a = o.a == null ? 0.35 : o.a, rel = o.rel == null ? 0.8 : o.rel, hold = Math.max(a, dur), end = T + hold + rel + 0.1;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, T); g.gain.linearRampToValueAtTime(vol, T + a); g.gain.setValueAtTime(vol, T + hold); g.gain.linearRampToValueAtTime(0.0001, T + hold + rel); g.connect(bus);
    const pre = ctx.createGain();
    [[760, 4, 1], [1150, 5, 0.62], [2750, 7, 0.3], [3500, 8, 0.14]].forEach(([f, q, lv]) => { const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q; const fg = ctx.createGain(); fg.gain.value = lv; pre.connect(bp); bp.connect(fg); fg.connect(g); });
    const low = ctx.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 520; const lg = ctx.createGain(); lg.gain.value = 0.3; pre.connect(low); low.connect(lg); lg.connect(g); // Brustklang
    ms.forEach((m, i) => {
      const vib = ctx.createOscillator(), vg = ctx.createGain(); vib.frequency.value = 4.6 + i * 0.37; vg.gain.setValueAtTime(0, T); vg.gain.linearRampToValueAtTime(11, T + 0.5); vib.connect(vg); vib.start(T); vib.stop(end);
      [-9, 1, 8].forEach((det, k) => { const osc = ctx.createOscillator(), og = ctx.createGain(); osc.type = 'sawtooth'; osc.frequency.value = n(m); osc.detune.value = det; vg.connect(osc.detune); og.gain.value = 0.34 / Math.sqrt(ms.length);
        if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = (k - 1) * 0.5 + (i % 2 ? 0.15 : -0.15); osc.connect(og); og.connect(p); p.connect(pre); } else { osc.connect(og); og.connect(pre); }
        osc.start(T); osc.stop(end); });
    });
  }
  const hvNote = (inst, m, T, dur, vol, bus, o) => { if (loaded) note(inst, m, T, dur, vol, bus, o); };
  // vier Takte, die sich im Kreis drehen: D – E/D (lydisch) – h-Moll – G/A; beim zweiten Durchlauf singt der Sopran eine Oktave höher
  const HV_BARS = [
    { ch: [62, 66, 69, 76], bass: 38, harp: [50, 57, 62, 66, 69, 74, 78, 81], mel: [[74, 2], [78, 1], [81, 1]] },
    { ch: [62, 68, 71, 76], bass: 38, harp: [50, 56, 59, 64, 68, 71, 76, 80], mel: [[80, 3], [76, 1]] },
    { ch: [59, 66, 69, 74], bass: 35, harp: [47, 54, 59, 62, 66, 69, 74, 78], mel: [[78, 2], [74, 1], [71, 1]] },
    { ch: [59, 62, 67, 74], ch2: [61, 64, 69, 76], bass: 31, bass2: 33, harp: [43, 50, 55, 59, 45, 52, 57, 64], mel: [[74, 2], [76, 2]] },
  ];
  function hvBar(k, T) {
    const B = HV_BARS[k % 4], out = hv.g, hi = k % 8 >= 4, q = HV_BAR / 4;
    if (B.ch2) { choir(B.ch, T, q * 2 - 0.1, 0.5, out, { a: 0.12, rel: 0.5 }); choir(B.ch2, T + q * 2, q * 2 - 0.1, 0.55, out, { a: 0.12, rel: 0.6 }); }
    else choir(hi ? B.ch.concat(B.ch[3] + 12) : B.ch, T, HV_BAR - 0.1, 0.52, out, { a: k ? 0.12 : 0.05, rel: 0.6 });
    pad([B.bass, B.bass + 12], T, B.bass2 ? q * 2 : HV_BAR, 0.1, { a: 0.1, rel: 0.5, lp: 700, bus: out }); if (B.bass2) pad([B.bass2, B.bass2 + 12], T + q * 2, q * 2, 0.11, { a: 0.1, rel: 0.5, lp: 700, bus: out });
    B.harp.forEach((m, i) => hvNote('harp', m + (hi ? 12 : 0), T + i * q / 2, 0.5, 0.34 + i * 0.02, out, { pan: -0.5 + i * 0.14 }));
    let at = 0; B.mel.forEach(([m, len]) => { const d = len * q; hvNote('horn', m - 12, T + at, d - 0.04, 0.3, out, { rel: 0.15 }); hvNote('flute', m + (hi ? 12 : 0), T + at, d - 0.04, 0.22, out, { rel: 0.12 }); hvNote('glock', m + 12, T + at, 0.3, 0.16, out); at += d; });
    if (k % 4 === 0) { hvNote('timp', 38, T, 0.9, 0.3, out, { ring: true }); hvNote('tri', 84, T, 0.6, 0.16, out, { ring: true }); }
    if (!loaded) B.mel.reduce((a, [m, len]) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.value = n(m); g.gain.setValueAtTime(0.0001, T + a); g.gain.linearRampToValueAtTime(0.12, T + a + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, T + a + len * q); o.connect(g); g.connect(out); o.start(T + a); o.stop(T + a + len * q + 0.05); return a + len * q; }, 0);
  }
  function heaven(on) {
    const now = ctx.currentTime;
    if (on) {
      if (hv) heavenEnd(true);
      loadSamples();
      const g = ctx.createGain(), T0 = now + 0.03, B0 = T0 + HV_HOLD; g.connect(hvBus);
      const h = hv = { g, T0, B0, k: 0, timer: null };
      if (songBus) { songBus.gain.cancelScheduledValues(now); songBus.gain.setTargetAtTime(0.22, now, 0.12); }
      // Auftakt in der Pause: der Chor schwillt aus dem Nichts an, die Harfe rauscht hinauf, Paukenwirbel
      choir([57, 62, 64, 69], T0, HV_HOLD - 0.1, 0.42, g, { a: HV_HOLD - 0.15, rel: 0.35 });
      [50, 54, 57, 62, 64, 66, 69, 74, 76, 78, 81, 86].forEach((m, i) => hvNote('harp', m, B0 - 0.72 + i * 0.058, 0.5, 0.2 + i * 0.022, g, { pan: -0.6 + i * 0.1 }));
      for (let i = 0; i < 14; i++) hvNote('timp', 38, B0 - 0.8 + i * 0.056, 0.2, 0.05 + i * 0.016, g, { ring: true });
      hvNote('crash', 60, B0, 1.5, 0.2, g, { ring: true }); [86, 90, 93].forEach((m, i) => hvNote('glock', m, B0 + i * 0.07, 0.4, 0.2, g));
      const step = () => { if (hv !== h) return; while (h.B0 + h.k * HV_BAR < ctx.currentTime + 0.35) { try { hvBar(h.k, Math.max(ctx.currentTime + 0.01, h.B0 + h.k * HV_BAR)); } catch (e) { console.warn(e); } h.k++; } };
      h.timer = setInterval(step, 90);
    } else if (hv) heavenEnd(false);
  }
  function heavenEnd(quick) {
    const h = hv, now = ctx.currentTime; hv = null; clearInterval(h.timer);
    h.g.gain.cancelScheduledValues(now); h.g.gain.setTargetAtTime(0, now, quick ? 0.04 : 0.16);
    if (songBus) { songBus.gain.cancelScheduledValues(now); songBus.gain.setTargetAtTime(1, now + (quick ? 0 : 1.2), 0.5); }
    if (quick || now < h.B0) return; // abgebrochen, bevor die Mäuse losliefen: kein Schlussakkord
    const e = ctx.createGain(); e.connect(hvBus); // Schlussakkord: reines D-Dur, klingt lange aus
    choir([62, 66, 69, 74, 78], now + 0.02, 0.5, 0.5, e, { a: 0.08, rel: 1.9 });
    pad([38, 50], now + 0.02, 0.6, 0.1, { a: 0.05, rel: 1.6, lp: 700, bus: e });
    [62, 69, 74, 78, 81, 86, 90].forEach((m, i) => hvNote('harp', m, now + 0.02 + i * 0.05, 0.6, 0.3, e, { pan: -0.4 + i * 0.13 }));
    [86, 93, 98].forEach((m, i) => hvNote('glock', m, now + 0.1 + i * 0.12, 0.5, 0.18, e)); hvNote('tri', 84, now + 0.02, 0.6, 0.14, e, { ring: true });
  }
  // ---------- Boss besiegt: erst Spannung (Zeitlupe und Rückblick), dann eine Fanfare, die sich aufbaut ----------
  // Eigene Komposition in D-Dur. 'rise' dauert so lange wie Zeitlupe und Rückblick zusammen (dur in Sekunden), 'party' gut sieben Sekunden, 'off' bricht ab.
  let tr = null;
  function triumph(part, dur) {
    const now = ctx.currentTime, T = now + 0.03;
    if (part === 'off') { if (tr) { tr.gain.cancelScheduledValues(now); tr.gain.setTargetAtTime(0, now, 0.08); tr = null; } return; }
    loadSamples();
    if (!tr) { tr = ctx.createGain(); tr.gain.value = 1.25; tr.connect(hvBus); }
    const g = tr;
    if (part === 'rise') {
      // Herzschlag in der Zeitlupe, darunter ein tiefer Orgelpunkt, der anschwillt
      [0, 0.62, 1.24].forEach((at) => { tone(52, 0.22, { to: 38, vol: 0.5, at }); tone(48, 0.2, { to: 36, vol: 0.32, at: at + 0.17 }); });
      pad([38, 45, 50], T, Math.max(0.6, dur - 0.3), 0.05, { a: 0.4, rel: 0.3, lp0: 240, lp: 1500, swell: 3.2, bus: g });
      // die Harfe steigt Stufe um Stufe und wird dabei immer dichter
      const steps = [50, 54, 57, 62, 64, 66, 69, 74, 76, 78, 81, 86]; let at = 1.9, gap = 0.42, i = 0;
      while (at < dur - 0.5 && i < 40) { hvNote('harp', steps[i % steps.length] + (i >= steps.length ? 12 : 0), T + at, 0.5, 0.16 + Math.min(0.2, i * 0.014), g, { pan: -0.5 + (i % 8) * 0.14 }); at += gap; gap = Math.max(0.13, gap * 0.93); i++; }
      // Paukenwirbel und ein anschwellendes Becken führen in den Schlag
      const R0 = Math.max(0, dur - 1.3); for (let k = 0; k < 22; k++) hvNote('timp', 38, T + R0 + k * 0.058, 0.2, 0.05 + k * 0.014, g, { ring: true });
      noise(1.2, { filter: 'highpass', freq: 3500, vol: 0.12, attack: 1.1, at: Math.max(0, dur - 1.25), bus: g });
      return;
    }
    if (!loaded) { fx.victory(); return; }
    const q = 0.4545, B = (b) => T + b * q; // 132 Schläge pro Minute
    const brass = (ms, b, len, vol) => ms.forEach((m) => hvNote('horn', m, B(b), len * q - 0.05, vol, g, { rel: 0.12 }));
    const tp = (m, b, len, vol = 0.34) => { hvNote('tpt', m, B(b), len * q - 0.04, vol, g, { rel: 0.08 }); hvNote('picc', m + 12, B(b), len * q - 0.04, vol * 0.3, g, { rel: 0.08 }); };
    const hit = (b, m, vol) => { hvNote('timp', m, B(b), 0.9, vol, g, { ring: true }); tone(70, 0.18, { to: 40, vol: vol * 0.7, at: B(b) - now, bus: g }); };
    // Schlag: Becken, Pauke, voller Akkord – dann Takt 1 in D
    hvNote('crash', 60, T, 2, 0.3, g, { ring: true }); hit(0, 38, 0.5);
    brass([50, 57, 62, 66], 0, 4, 0.2); choir([62, 69], T, 4 * q - 0.1, 0.2, g, { a: 0.1, rel: 0.3 });
    [[74, 0, 0.5], [74, 0.5, 0.25], [74, 0.75, 0.25], [78, 1, 1], [81, 2, 2]].forEach(([m, b, l]) => tp(m, b, l));
    // Takt 2: G – A, eine Stimme mehr
    brass([47, 55, 59, 62], 4, 2, 0.2); brass([45, 57, 61, 64], 6, 2, 0.22); hit(4, 43, 0.36); hit(6, 45, 0.4);
    choir([62, 67, 71], B(4), 2 * q - 0.05, 0.26, g, { a: 0.08, rel: 0.25 }); choir([64, 69, 73], B(6), 2 * q - 0.05, 0.28, g, { a: 0.08, rel: 0.25 });
    [[83, 4, 0.75], [81, 4.75, 0.25], [79, 5, 1], [81, 6, 2]].forEach(([m, b, l]) => tp(m, b, l));
    // Takt 3: h-Moll – G – A, die Trompete steigt weiter, die Pauke wirbelt in den Schluss
    brass([47, 54, 59, 62], 8, 2, 0.22); brass([43, 55, 59, 62], 10, 1, 0.22); brass([45, 57, 61, 64], 11, 1, 0.24); hit(8, 47, 0.4);
    choir([62, 66, 71, 74], B(8), 2 * q - 0.05, 0.32, g, { a: 0.08, rel: 0.25 }); choir([62, 67, 71, 74], B(10), q - 0.04, 0.34, g, { a: 0.06, rel: 0.2 }); choir([64, 69, 73, 76], B(11), q - 0.04, 0.36, g, { a: 0.06, rel: 0.2 });
    [[86, 8, 1.5], [85, 9.5, 0.5], [86, 10, 0.5], [88, 10.5, 0.5], [90, 11, 1]].forEach(([m, b, l]) => tp(m, b, l));
    for (let k = 0; k < 8; k++) hvNote('timp', 45, B(11) + k * 0.057, 0.2, 0.14 + k * 0.03, g, { ring: true });
    // Schlussakkord: reines D-Dur mit Chor, Harfe und Glockenspiel, klingt lange aus
    const E = B(12); hvNote('crash', 60, E, 2.5, 0.34, g, { ring: true }); hit(12, 38, 0.55);
    choir([62, 66, 69, 74, 78], E, 1.6, 0.5, g, { a: 0.05, rel: 1.8 }); brass([50, 57, 62, 66, 69], 12, 4.5, 0.24); tp(86, 12, 4.5, 0.36); tp(90, 12, 4.5, 0.2);
    [62, 66, 69, 74, 78, 81, 86, 90].forEach((m, i) => hvNote('harp', m, E + 0.05 + i * 0.045, 0.6, 0.3, g, { pan: -0.5 + i * 0.14 }));
    [86, 90, 93, 98].forEach((m, i) => hvNote('glock', m, E + 0.2 + i * 0.11, 0.5, 0.2, g));
  }
  function scoreOff() { if (scoreBus) { scoreBus.gain.cancelScheduledValues(ctx.currentTime); scoreBus.gain.setTargetAtTime(0, ctx.currentTime, 0.14); } if (scoreSt) scoreSt.t = -9; }
  return {
    init, music, stopMusic, tick, rebuild, get stalled() { return !!(ctx && badSince && performance.now() - badSince > 2500); }, get state() { return ctx ? ctx.state : 'none'; }, get rebuilds() { return rebuilds; }, setIntense(v) { intense = !!v; }, engine(l, p) { try { engine(l, p); } catch (e) {} },
    missile(n, c) { try { missile(n, c); } catch (e) {} },
    rotor(n, m) { try { rotor(n, m); } catch (e) {} },
    toneNote(nn, wrong) { try { toneNote(nn, wrong); } catch (e) {} },
    blip(voice, ch, k) { try { blip(voice, ch, k); } catch (e) {} },
    ambient(on, quick) { try { if (!ctx) init(); ambient(on, quick); } catch (e) {} },
    wx(kind) { try { wxBed(kind || null); } catch (e) {} },
    scene(kind) { try { if (!ctx) init(); scene(kind || null); } catch (e) { console.warn(e); } },
    loop(name, level) { try { if (!ctx) return; loop(name, level); } catch (e) { console.warn(e); } },
    loopsOff() { try { if (ctx) loopsOff(); } catch (e) {} },
    // Filmmusik: jedes Bild mit Szenenname ('intro', 'cliff:berg', 'outro') und Szenenzeit aufrufen; scoreOff() blendet aus
    score(name, t) { try { if (!ctx) return; score(name, t); } catch (e) { console.warn(e); } },
    scoreOff() { try { if (ctx) scoreOff(); } catch (e) {} },
    // Mausfreunde-Musik: true beim Rufen, false sobald die Mäuse durch sind
    heaven(on) { try { if (ctx && hvBus) heaven(!!on); } catch (e) { console.warn(e); } },
    rage(on) { try { if (!ctx || rage === !!on || !mus || !(ARR[mus.name] && ARR[mus.name].stress)) return; rage = !!on; if (rage) { const T = ctx.currentTime + 0.02; for (let k = 0; k < 10; k++) hvNote('timp', 38, T + k * 0.06, 0.2, 0.12 + k * 0.03, mus.g, { ring: true }); hvNote('crash', 60, T + 0.6, 1.5, 0.3, mus.g, { ring: true }); } } catch (e) { console.warn(e); } },
    triumph(part, dur) { try { if (ctx && hvBus) triumph(part, dur || 0); } catch (e) { console.warn(e); } },
    get heavenOn() { return !!hv; },
    get scoreNames() { return ['intro', 'cliff:berg', 'cliff:sumpf', 'cliff:nacht', 'cliff:fluss', 'cliff:burg', 'outro']; },
    play(name) { try { if (!ctx) return; playOut(name, sfxPick[name] || (recOn ? 'auto' : 'syn')); } catch (e) {} },
    // Klang-Studio: einen Platz gezielt als Aufnahme ('rec'), bisherigen Klang ('syn') oder beides ('both') spielen
    // Schussklang eines Waffen-Platzes (maus, doppel, gross, leicht, salve, schwer, quer, kroete, boss, rakete, moerser, mg)
    gun(slot) { try { if (!ctx) return; gun(slot); } catch (e) {} },
    gunAs(slot, i) { try { if (!ctx) init(); const e = (GUNS[slot] || GUNS.maus).v[i]; if (e && e[2] && !sbuf[e[2]]) loadNeu(e[2]).then(() => gun(slot, i)); else gun(slot, i); } catch (e) {} },
    get gunSlots() { const o = {}; for (const k in GUNS) o[k] = { de: GUNS[k].de, who: GUNS[k].who, def: GUNS[k].def, names: GUNS[k].v.map((x) => x[0]), neu: GUNS[k].v.map((x) => !!x[2]) }; return o; },
    get gunPick() { return gunPick; },
    setGunPick(slot, i) { if (i === null || i === undefined || i === GUNS[slot].def) delete gunPick[slot]; else { gunPick[slot] = i; const e = GUNS[slot].v[i]; if (e && e[2]) loadNeu(e[2]); } localStorage.setItem('bp_gunpick', JSON.stringify(gunPick)); },
    playAs(name, mode, variant) { try { if (!ctx) init(); playOut(name, mode, variant); } catch (e) {} },
    sfxReady() { return loadSfx(); },
    get sfxSlots() { return SFX; },
    get fxNames() { return Object.keys(fx); },
    get recOn() { return recOn; },
    setRec(on) { recOn = on; localStorage.setItem('bp_rec', on ? '1' : '0'); },
    get sfxPick() { return sfxPick; },
    get sfxNeu() { return NEU; },
    setPick(name, mode) { if (mode) { sfxPick[name] = mode; if (mode.slice(0, 2) === 'n:') loadNeu(mode.slice(2)); } else delete sfxPick[name]; localStorage.setItem('bp_sfxpick', JSON.stringify(sfxPick)); },
    get ready() { return loaded; },
    testNote(inst, m, at, dur, vol) { if (loaded) note(inst, m, ctx.currentTime + at, dur, vol, jBus); },
    get muted() { return muted; },
    get musicOn() { return musicOn; },
    setMuted(m) { muted = m; localStorage.setItem('bp_muted', m ? '1' : '0'); if (master) master.gain.value = m ? 0 : 0.8; },
    get sfxOn() { return sfxOn; },
    // Motoren je Panzertyp: Plätze und Varianten fürs Klang-Studio, Auswahl je Gerät, 4-Sekunden-Vorführung
    get motorSlots() { const o = {}; for (const k in MOTORS) o[k] = { de: MOTORS[k].de, who: MOTORS[k].who, def: MOTORS[k].def, names: MOTORS[k].v.map((x) => x[0]) }; return o; },
    get motorPick() { return Object.assign({}, motorPick); },
    get motorOn() { return Object.keys(MV).concat(Object.keys(LOOPS).map((k) => 'alt:' + k)); },
    setMotorPick(slot, i) { if (i === null || i === undefined || i === MOTORS[slot].def) delete motorPick[slot]; else motorPick[slot] = i; localStorage.setItem('bp_motorpick', JSON.stringify(motorPick)); },
    motorAs(slot, i) { try { if (!ctx) init(); motorDemo(slot, i); } catch (e) { console.warn(e); } },
    // Nachhall im Freien an/aus (Klang-Studio, zum Vergleichen)
    get tail() { return tailOn; }, setTail(on) { tailOn = !!on; localStorage.setItem('bp_tail', on ? '1' : '0'); },
    setSfx(on) { sfxOn = on; localStorage.setItem('bp_sfx', on ? '1' : '0'); if (sfxBus) sfxBus.gain.value = on ? 0.9 : 0; if (jSend) jSend.gain.value = on ? 0.25 : 0; if (hvBus) hvBus.gain.value = sfxOn || musicOn ? HV_GAIN : 0; },
    setMusic(on) { musicOn = on; localStorage.setItem('bp_music', on ? '1' : '0'); if (musBus) musBus.gain.value = on ? 0.32 : 0; if (hvBus) hvBus.gain.value = sfxOn || musicOn ? HV_GAIN : 0; },
  };
})();
