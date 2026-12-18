// Spieleabend – mystischer 3D-Hintergrund für die Menüs (eigenes Design, Three.js)
// Glas-Türme aus Würfeln, schwebende Lichter und Lichtschweife in Lila/Blau, Flug in die Welt beim Start.
// Nutzung: Bg3D.start(canvas, { hue }) · Bg3D.fly() startet den Anflug · Bg3D.pause(true/false) · Bg3D.ok
(() => {
  const T = window.THREE;
  const api = { ok: false, start, fly, dive, arrive, leave, pause, save, ready: () => frames > 2, snapshot: null };
  window.Bg3D = api;
  if (!T) return;
  try { const c = document.createElement('canvas'); if (!(c.getContext('webgl2') || c.getContext('webgl'))) return; } catch (e) { return; }
  api.ok = true;

  let R, scene, cam, comp, bloom, lastNow = 0, cv, paused = false, flyT = -1, running = false, diveT = -1, diveLen = 1.7, arrT = -1, arrDir = 1, leaveT = -1, leaveLen = 0.8, frames = 0;
  let towers, edges, glowTops, orbs, orbData, streaks, nebula = [], mist = [], beams = [], keyL, rimL, dprCap = 1.5, slow = 0, fast = 0;
  const ease = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);

  // weiches Leuchtpunkt-Bild für Lichter
  function dotTex() {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
  }
  function streakTex() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 16;
    const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 256, 0);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.85, 'rgba(255,255,255,.7)'); gr.addColorStop(1, 'rgba(255,255,255,1)');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 16);
    const v = g.createLinearGradient(0, 0, 0, 16); v.addColorStop(0, 'rgba(0,0,0,1)'); v.addColorStop(0.5, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,1)');
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = v; g.fillRect(0, 0, 256, 16);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
  }

  function build(opts) {
    scene = new T.Scene();
    scene.background = new T.Color(0x0e0a2a);
    scene.fog = new T.FogExp2(0x1d1248, 0.036);
    cam = new T.PerspectiveCamera(52, 16 / 9, 0.1, 200);
    scene.add(new T.HemisphereLight(0x9a8dff, 0x0a0620, 0.85));
    const key = keyL = new T.PointLight(0xb47bff, 80, 44, 1.5); key.position.set(0, 8, -6); scene.add(key);
    const rim = rimL = new T.PointLight(0x3fb4ff, 55, 44, 1.5); rim.position.set(-10, 3, 6); scene.add(rim);
    // heller Horizont: Lichtband in Lila und Blau hinter den Türmen
    { const c = document.createElement('canvas'); c.width = 8; c.height = 256; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
      gr.addColorStop(0, 'rgba(20,10,60,0)'); gr.addColorStop(0.45, 'rgba(120,60,255,.55)'); gr.addColorStop(0.62, 'rgba(60,150,255,.75)'); gr.addColorStop(0.75, 'rgba(200,90,255,.35)'); gr.addColorStop(1, 'rgba(20,10,60,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 8, 256); const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace;
      const hz = new T.Mesh(new T.PlaneGeometry(220, 34), new T.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, fog: false, blending: T.AdditiveBlending }));
      hz.position.set(0, 4, -70); scene.add(hz); }

    // Glas-Türme aus gestapelten Würfeln (Instanzen)
    let sd = 11; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    const cells = [];
    for (let x = -11; x <= 11; x++) for (let z = -16; z <= 8; z++) {
      if (Math.abs(x) < 2.5) continue; // freier Flugkorridor in der Mitte
      if (rnd() < 0.32) continue;
      const h = 1 + Math.floor(rnd() * rnd() * 7 * (Math.abs(x) > 5 ? 1.3 : 0.8));
      for (let k = 0; k < h; k++) cells.push([x, k, z, k === h - 1 && rnd() < 0.22]);
    }
    const box = new T.BoxGeometry(0.9, 0.9, 0.9);
    const glass = new T.MeshStandardMaterial({ color: 0x2a3a8a, emissive: 0x0b1240, roughness: 0.25, metalness: 0.4, transparent: true, opacity: 0.32, depthWrite: false });
    towers = new T.InstancedMesh(box, glass, cells.length);
    const eg = new T.EdgesGeometry(box);
    const lineMat = new T.LineBasicMaterial({ color: 0x8fc6ff, transparent: true, opacity: 0.22, fog: true });
    edges = new T.Group();
    const m = new T.Matrix4(), tops = [];
    cells.forEach((c, i) => {
      m.makeTranslation(c[0], c[1] * 0.95 - 1.6, c[2]); towers.setMatrixAt(i, m);
      const l = new T.LineSegments(eg, lineMat); l.position.set(c[0], c[1] * 0.95 - 1.6, c[2]); edges.add(l);
      if (c[3]) tops.push(c);
    });
    scene.add(towers); scene.add(edges);
    // leuchtende Würfel auf manchen Türmen (pulsieren)
    glowTops = tops.map((c, i) => {
      const hue = [0.76, 0.62, 0.84, 0.55][i % 4];
      const mat = new T.MeshBasicMaterial({ color: new T.Color().setHSL(hue, 0.9, 0.62), transparent: true, opacity: 0.85 });
      const g = new T.Mesh(new T.BoxGeometry(0.62, 0.62, 0.62), mat); g.position.set(c[0], c[1] * 0.95 - 1.6, c[2]);
      g.userData = { ph: i * 1.7, base: g.position.y }; scene.add(g); return g;
    });
    // Spiegelnder Boden mit Gitter
    const floor = new T.Mesh(new T.PlaneGeometry(80, 80), new T.MeshStandardMaterial({ color: 0x0d0b2c, roughness: 0.3, metalness: 0.75 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -2.06; scene.add(floor);
    const grid = new T.GridHelper(80, 80, 0x3b2a8a, 0x1b1550); grid.position.y = -2.05; grid.material.transparent = true; grid.material.opacity = 0.35; scene.add(grid);

    // Nebel-Wolken weit hinten
    const dt = dotTex();
    [[0x6a2cff, -6, 5, -34, 40], [0x1f6bff, 10, 2, -30, 30], [0xc13cff, -14, 8, -26, 26], [0x2a1aff, 4, 12, -40, 50]].forEach(([col, x, y, z, s]) => {
      const sp = new T.Sprite(new T.SpriteMaterial({ map: dt, color: col, transparent: true, opacity: 0.35, blending: T.AdditiveBlending, depthWrite: false, fog: false }));
      sp.position.set(x, y, z); sp.scale.set(s, s * 0.7, 1); scene.add(sp); nebula.push(sp);
    });

    // Bodennebel: große, langsam ziehende Schwaden in Lila, Blau und Magenta
    for (let i = 0; i < 16; i++) {
      const col = [0x7a3cff, 0x2f7bff, 0xd04cff, 0x4a5cff][i % 4];
      const sp = new T.Sprite(new T.SpriteMaterial({ map: dt, color: col, transparent: true, opacity: 0.16, blending: T.AdditiveBlending, depthWrite: false }));
      sp.userData = { x: -30 + rnd() * 60, y: -1.4 + rnd() * 2.2, z: -26 + rnd() * 30, v: (0.25 + rnd() * 0.5) * (rnd() < 0.5 ? -1 : 1), s: 10 + rnd() * 12, ph: rnd() * 6.3 };
      sp.scale.set(sp.userData.s, sp.userData.s * 0.28, 1); scene.add(sp); mist.push(sp);
    }
    // Suchscheinwerfer: Lichtkegel, die langsam über den Himmel schwenken
    { const c = document.createElement('canvas'); c.width = 4; c.height = 128; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 128);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 4, 128); // hell am Scheinwerfer, zum Ende hin verblassend
      const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace;
      const geo = new T.CylinderGeometry(0.06, 2.6, 40, 24, 1, true); geo.translate(0, -20, 0); geo.rotateX(Math.PI); // Spitze unten, Kegel nach oben
      [[-9, -24, 0x9b6bff], [8, -28, 0x4aa8ff], [-3, -36, 0xff6bd8], [12, -20, 0x7f8bff]].forEach(([x, z, col], i) => {
        const b = new T.Mesh(geo, new T.MeshBasicMaterial({ map: tx, color: col, transparent: true, opacity: 0.11, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false }));
        b.position.set(x, -1.6, z); b.userData = { ph: i * 1.9, sp: 0.18 + i * 0.05 }; scene.add(b); beams.push(b);
      }); }
    // schwebende Lichter (lila, violett, blau, etwas Türkis)
    const N = 340, pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
    orbData = [];
    const pal = [[0.72, 0.4, 1], [0.95, 0.45, 1], [0.45, 0.55, 1], [0.4, 0.95, 1], [1, 0.6, 0.95]];
    for (let i = 0; i < N; i++) {
      const d = { r: 2 + rnd() * 14, a: rnd() * 6.283, y: -1.5 + rnd() * 9, z: -24 + rnd() * 32, sp: (0.04 + rnd() * 0.14) * (rnd() < 0.5 ? -1 : 1), bob: rnd() * 6.283 };
      orbData.push(d);
      const p = pal[i % pal.length]; col.set(p, i * 3);
    }
    const og = new T.BufferGeometry(); og.setAttribute('position', new T.BufferAttribute(pos, 3)); og.setAttribute('color', new T.BufferAttribute(col, 3));
    orbs = new T.Points(og, new T.PointsMaterial({ size: 0.22, map: dt, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, sizeAttenuation: true }));
    scene.add(orbs);

    // Lichtschweife, die in Bögen durch die Welt ziehen
    const st = streakTex();
    streaks = [];
    for (let i = 0; i < 26; i++) {
      const c = new T.Color().setHSL([0.76, 0.82, 0.68, 0.58][i % 4], 1, 0.66);
      const mat = new T.MeshBasicMaterial({ map: st, color: c, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
      const s = new T.Mesh(new T.PlaneGeometry(1, 1), mat);
      s.userData = { t: rnd() * 10, dur: 5 + rnd() * 6, y0: -1 + rnd() * 7, z: -20 + rnd() * 24, dir: rnd() < 0.5 ? 1 : -1, amp: 1 + rnd() * 3, len: 1.5 + rnd() * 3 };
      scene.add(s); streaks.push(s);
    }

    comp = new T.EffectComposer(R);
    comp.addPass(new T.RenderPass(scene, cam));
    bloom = new T.UnrealBloomPass(new T.Vector2(512, 512), 0.8, 0.7, 0.2);
    comp.addPass(bloom);
    comp.addPass(new T.OutputPass());
  }

  function resize() {
    const w = cv.clientWidth || innerWidth, h = cv.clientHeight || innerHeight;
    const dpr = Math.min(dprCap, devicePixelRatio || 1);
    if (R.getPixelRatio() !== dpr) R.setPixelRatio(dpr);
    const sz = R.getSize(new T.Vector2());
    if (sz.x !== w || sz.y !== h) { R.setSize(w, h, false); comp.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  }

  let t = 0;
  function frame() {
    if (!running) return;
    requestAnimationFrame(frame);
    if (paused || document.hidden) { lastNow = performance.now(); return; }
    const now = performance.now(), dt = Math.min(0.05, (now - lastNow) / 1000); lastNow = now; t += dt;
    resize();
    // Kamera: Anflug aus der Dunkelheit, danach sanftes Schweben
    let fk = 0;
    if (flyT >= 0) { flyT += dt; fk = ease(flyT / 4.2); }
    const drift = Math.sin(t * 0.13) * 1.6, sway = Math.sin(t * 0.09) * 0.25;
    // Eintauchen: durch die Türme hindurch bis ins Leuchten am Horizont; Ankommen: aus der Ferne heranfliegen und sanft abbremsen
    let dz = 0, dk = 0, wide = 0;
    if (diveT >= 0) { diveT += dt; dk = Math.min(1, diveT / diveLen); dz = Math.pow(dk, 2.4) * 36; wide = dk * dk * 24; }
    if (arrT >= 0) { arrT += dt; const k = Math.min(1, arrT / 2.6), e = 1 - Math.pow(1 - k, 3); dz = -(1 - e) * 24 * arrDir; wide = (1 - e) * 20; if (k >= 1) arrT = -1; }
    if (leaveT >= 0) { leaveT += dt; const k = Math.min(1, leaveT / leaveLen); dz = -Math.pow(k, 2.2) * 26; wide = k * k * 20; }
    const calm = 1 - dk;
    cam.position.set(drift * fk * calm, 3.4 + (1 - fk) * 7 - Math.max(0, dz) * 0.05, 13 + (1 - fk) * 26 - dz);
    cam.lookAt((drift * 0.4 + sway) * calm, 1.4 - (1 - fk) * 2, -14 - Math.max(0, dz));
    const fov = 52 + wide; if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix(); }
    bloom.strength = 0.6 + (1 - fk) * 1.5 + dk * 1.6;
    R.toneMappingExposure = flyT < 0 ? 0.55 : 0.55 + 0.5 * Math.min(1, flyT / 1.6) - 0.1 * fk;
    // Nebel, Scheinwerfer und Licht in Bewegung
    mist.forEach((m) => { const u = m.userData; u.x += u.v * dt; if (u.x > 34) u.x = -34; if (u.x < -34) u.x = 34; m.position.set(u.x, u.y + Math.sin(t * 0.3 + u.ph) * 0.3, u.z); m.material.opacity = 0.12 + 0.07 * Math.sin(t * 0.25 + u.ph); });
    beams.forEach((b) => { const u = b.userData; b.rotation.set(Math.sin(t * u.sp + u.ph) * 0.5 - 0.15, 0, Math.sin(t * u.sp * 0.7 + u.ph * 2) * 0.55); b.material.opacity = 0.08 + 0.05 * (0.5 + 0.5 * Math.sin(t * 0.8 + u.ph)); });
    keyL.color.setHSL(0.74 + 0.06 * Math.sin(t * 0.17), 0.9, 0.62); rimL.color.setHSL(0.58 + 0.05 * Math.sin(t * 0.21 + 1), 0.95, 0.6);
    // ruckelt es, wird die Auflösung des Hintergrunds gesenkt (er ist ohnehin weich)
    if (dt > 0.024) { slow += dt; fast = 0; } else { fast += dt; slow = Math.max(0, slow - dt * 0.5); }
    if (slow > 1.2 && dprCap > 0.75) { dprCap = Math.max(0.75, dprCap - 0.25); slow = 0; }
    // Lichter
    const p = orbs.geometry.attributes.position.array;
    orbData.forEach((d, i) => { d.a += d.sp * dt; p[i * 3] = Math.cos(d.a) * d.r; p[i * 3 + 1] = d.y + Math.sin(t * 0.6 + d.bob) * 0.35; p[i * 3 + 2] = d.z + Math.sin(d.a) * d.r * 0.5; });
    orbs.geometry.attributes.position.needsUpdate = true;
    glowTops.forEach((g) => { const k = 0.5 + 0.5 * Math.sin(t * 0.9 + g.userData.ph); g.material.opacity = 0.2 + 0.5 * k; g.position.y = g.userData.base + Math.sin(t * 0.7 + g.userData.ph) * 0.06; g.rotation.y = t * 0.3 + g.userData.ph; });
    // Lichtschweife fliegen in Bögen quer durchs Bild
    streaks.forEach((s) => {
      const u = s.userData; u.t += dt; const k = (u.t % u.dur) / u.dur;
      const x = (k * 2 - 1) * 16 * u.dir, y = u.y0 + Math.sin(k * Math.PI) * u.amp;
      const dx = 32 * u.dir / u.dur, dy = Math.cos(k * Math.PI) * Math.PI * u.amp / u.dur;
      s.position.set(x, y, u.z); s.rotation.set(0, 0, Math.atan2(dy, dx));
      s.scale.set(u.len, 0.07, 1);
      s.material.opacity = Math.sin(k * Math.PI) * 0.9;
    });
    nebula.forEach((n, i) => { n.material.opacity = 0.26 + 0.1 * Math.sin(t * 0.2 + i); });
    comp.render(); frames++;
  }

  function start(canvas, opts = {}) {
    if (running && cv === canvas) return true;
    cv = canvas;
    try {
      R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
      R.toneMapping = T.ACESFilmicToneMapping; R.outputColorSpace = T.SRGBColorSpace;
      build(opts);
    } catch (e) { console.warn('3D-Hintergrund nicht verfügbar', e); api.ok = false; return false; }
    lastNow = performance.now(); running = true; if (opts.fly) fly(); if (opts.resume) resume(); resize(); frame();
    return true;
  }
  // Nahtloser Seitenwechsel: Spieleauswahl und Spiele zeigen dieselbe Welt. Vor dem Wechsel merkt sich save() den genauen Stand
  // (Zeit, Nebel, Lichter, Schweife); die nächste Seite startet mit { resume: true } exakt in diesem Bild weiter – der Hintergrund bleibt stehen,
  // nur das Menü davor wechselt.
  function save() {
    if (!running) return;
    try { sessionStorage.setItem('sa_bg', JSON.stringify({ at: Date.now(), t, m: mist.map((m) => +m.userData.x.toFixed(4)), o: orbData.map((d) => +d.a.toFixed(5)), s: streaks.map((x) => +x.userData.t.toFixed(4)), cap: dprCap })); } catch (e) {}
  }
  function resume() {
    try {
      const s = JSON.parse(sessionStorage.getItem('sa_bg') || 'null'); sessionStorage.removeItem('sa_bg');
      if (!s || Date.now() - s.at > 20000) return fly(true);
      t = s.t; flyT = 99; if (s.cap) dprCap = s.cap;
      mist.forEach((m, i) => { if (s.m && s.m[i] != null) m.userData.x = s.m[i]; });
      orbData.forEach((d, i) => { if (s.o && s.o[i] != null) d.a = s.o[i]; });
      streaks.forEach((x, i) => { if (s.s && s.s[i] != null) x.userData.t = s.s[i]; });
    } catch (e) { fly(true); }
  }
  function fly(instant) { flyT = instant ? 99 : 0; }
  // Eintauchen beim Spielstart: Kamera schießt nach vorn in die Lichter
  function dive(len) { diveT = 0; diveLen = len || 1.7; }
  // Ankommen im Spiel: Die Fahrt geht weiter, die Kamera fliegt aus der Ferne heran
  // dir 1: von hinten heran (hinein ins Spiel) · dir -1: von tief drinnen rückwärts heraus (zurück in die Auswahl)
  function arrive(dir) { flyT = 99; arrT = 0; arrDir = dir === -1 ? -1 : 1; }
  // Verlassen: Die Kamera zieht sich schnell nach hinten zurück
  function leave(len) { leaveT = 0; leaveLen = len || 0.8; }
  function pause(p) { paused = !!p; }
})();
