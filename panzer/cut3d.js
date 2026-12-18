// Blechpanzer – Zwischensequenzen in 3D (Three.js), Teil 5: Bühne, Regie und Schnittstelle
// Figuren und Fahrzeuge sind selbst modelliert (cut3d-figs.js, cut3d-tanks.js); Bäume, Büsche, Farne und Felsen stammen aus
// Quaternius „Stylized Nature MegaKit“ (CC0), Himmel und Bodentexturen von Poly Haven (CC0) – siehe models/LIZENZ.md und tex/LIZENZ.md.
// API: Cut3D.ok · Cut3D.init(canvas) · Cut3D.render('intro'|'outro'|'cliff', t, colors, v) · Cut3D.still(which, t, w, h, colors, v) -> Canvas
//      Cut3D.ready() -> Promise · Cut3D.overlaps(which, t, v) -> [Text] (Kollisionssuche fürs Szenen-Studio)
(() => {
  const C3 = window.C3 || {}, T = window.THREE;
  let wald = null, waldP = null;
  const HERE = ((document.currentScript && document.currentScript.src) || location.href).replace(/[^/]*$/, '');
  const api = { ok: false, init, initLazy, render, still, warm, prepare, overlaps, scene: () => scene, /* für Prüfwerkzeuge */ ready: () => Promise.all([waldP || Promise.resolve(false), C3.texReady ? C3.texReady() : 0]).then((r) => r[0]), get wald() { return !!(world && world.waldOn); }, info: () => (R ? { calls: R.info.render.calls, tris: R.info.render.triangles, progs: R.info.programs ? R.info.programs.length : 0, geo: R.info.memory.geometries, tex: R.info.memory.textures, lost: R.getContext().isContextLost() } : null) };
  window.Cut3D = api;
  if (!T || !C3.ok || !C3.makeMouse || !C3.makeTank || !C3.makeSky) return;
  try { const c = document.createElement('canvas'); if (!(c.getContext('webgl2') || c.getContext('webgl'))) return; } catch (e) { return; }
  api.ok = true;
  const { clamp, seg, sm, lerp, V, rnd, mixA, mat, shiny, glowMat, mesh, SPH, SPH_LO, CYL, CONE, rbox, blob, glowTex, makeDeer, poseDeer, deerLids, makeMouse, poseMouse, makeBaron, poseBaron, makeTank, makeBoss, placeTank, PLAN } = C3;
  const trailZ = PLAN.trailZ;

  // ---------- Welt ----------
  let R, scene, cam, sun, hemi, sky, world = null, cvs = null, sizeKey = '', resK = 1, lastDraw = 0, frames = 0, slow = 0;
  // Der Aufbau der Welt ist in Abschnitte geteilt (build ist ein Generator, jedes yield ist eine Sollbruchstelle):
  // init() baut alles auf einmal – initLazy(canvas) je Bild nur wenige Millisekunden. So entsteht die Welt nebenher
  // im Menü, ohne dass dessen Bild stockt. Braucht eine Szene die Welt früher, baut init() den Rest sofort fertig.
  const jobs = []; // offene Bauabschnitte (Generatoren), der Reihe nach
  let pumping = false, envDone = '', waldFail = false;
  function begin(canvas) {
    if (R && cvs === canvas) return true;
    cvs = canvas;
    try {
      R = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: false });
      R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.05; R.outputColorSpace = T.SRGBColorSpace; R.localClippingEnabled = true;
      jobs.push(build());
    } catch (e) { console.warn('3D-Szene nicht verfügbar', e); api.ok = false; return false; }
    return true;
  }
  // einen Abschnitt weiter; false = alles fertig
  function step() {
    if (!jobs.length) return false;
    const a = performance.now(); let d = true;
    try { const r = jobs[0].next(); d = r.done; if (r.value) stat.at = r.value; } catch (e) { console.warn('3D-Szene: Bauabschnitt fehlgeschlagen', e); if (!world || !world.orte) { api.ok = false; jobs.length = 0; return false; } }
    if (d) jobs.shift();
    const ms = performance.now() - a; stat.initSteps = (stat.initSteps || 0) + 1; stat.initSum = Math.round((stat.initSumF = (stat.initSumF || 0) + ms)); if (ms > (stat.initMaxF || 0)) { stat.initMaxF = ms; stat.initMax = Math.round(ms); } (stat.steps = stat.steps || []).push(Math.round(ms)); if (ms > 12) (stat.slow = stat.slow || []).push((stat.at || '?') + ' ' + Math.round(ms));
    return jobs.length > 0;
  }
  function init(canvas) { // alles sofort fertig bauen
    if (!begin(canvas)) return false;
    while (step());
    return api.ok;
  }
  // nebenher bauen: je Bild nur wenige Millisekunden. Das Versprechen meldet, wenn nichts mehr offen ist.
  let idleRes = [];
  function pump() {
    if (pumping) return; pumping = true;
    const tick = () => {
      const t0 = performance.now(); let more = jobs.length > 0;
      while (more && performance.now() - t0 < 3) more = step();
      if (more) { let ran = false; const go = () => { if (!ran) { ran = true; tick(); } }; requestAnimationFrame(go); setTimeout(go, 120); } // der Timer hilft, wenn das Fenster verdeckt ist
      else { pumping = false; const r = idleRes; idleRes = []; r.forEach((f) => f(api.ok)); }
    };
    tick();
  }
  function initLazy(canvas) {
    if (!begin(canvas)) return Promise.resolve(false);
    if (!jobs.length) return Promise.resolve(true);
    return new Promise((res) => { idleRes.push(res); pump(); });
  }
  function* build() {
    C3.setSeed(5); C3.setRd(9);
    scene = new T.Scene();
    cam = new T.PerspectiveCamera(42, 16 / 9, 0.02, 400);
    scene.environmentIntensity = 0.35; // die Spiegelungen selbst kommen später (ensureEnv), wenn der Himmel geladen ist
    loadWald(); // die Modelle des Waldes laden derweil
    scene.fog = new T.Fog(0xcfe3f0, 14, 55);
    sky = C3.makeSky(scene);
    hemi = new T.HemisphereLight(0xcfe4ff, 0x4f6a2a, 1.1); scene.add(hemi);
    sun = new T.DirectionalLight(0xfff0d0, 3.0); sun.position.set(9, 14, 7); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = -13; sc.right = 13; sc.top = 12; sc.bottom = -12; sc.near = 1; sc.far = 50; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.radius = 3;
    scene.add(sun); scene.add(sun.target);
    world = {};
    const forest = world.forest = new T.Group(); scene.add(forest); // der ganze Zauberwald hängt an einer Gruppe: die Zwischenszenen spielen an eigenen Orten
    yield 'boden'; Object.assign(world, C3.makeGround(forest));
    yield 'gras'; world.grass = yield* C3.makeGrassG(forest, false);
    yield 'gras fern'; world.grassFar = yield* C3.makeGrassG(forest, true);
    yield 'blumen'; world.flowers = C3.makeFlowers(forest);
    yield 'effekte'; world.fx = C3.makeFx(scene);
    // Abgas des Barons: dicke schwarze Wolken aus beiden Rohren (er verpestet den Wald)
    { const maps = [1, 2, 3, 4].map((i) => C3.tex('rauch' + i + '.webp', { srgb: true }));
      world.soot = Array.from({ length: 28 }, (_, i) => { const sp = new T.Sprite(new T.SpriteMaterial({ map: maps[i % 4], color: 0x17141a, transparent: true, depthWrite: false, opacity: 0, rotation: i * 1.7 })); sp.userData.r = i * 1.7; sp.scale.setScalar(0.01); sp.renderOrder = 3; scene.add(sp); return sp; }); }
    yield 'bäume';
    const cc = new T.Color();
    // Bäume (bis die Modelle geladen sind: einfache Platzhalter). Der Waldweg bleibt frei.
    const bark = mat(0x5a3d26, 0.95), nearTrees = [], trees = [], stones = [];
    const clear = (x, z) => { const d = z - trailZ(x); return Math.abs(d) < 2.5 ? trailZ(x) + (d < 0 ? -1 : 1) * (2.5 + rnd() * 1.2) : z; };
    // Gebaut werden die Platzhalter erst, wenn sie wirklich gebraucht werden (placeholders): Fast immer sind die Modelle längst da.
    for (let i = 0; i < 70; i++) {
      const a = (i / 70) * 6.283 + rnd() * 0.08, r = 9 + rnd() * 16, x = Math.cos(a) * r, z = clear(x, Math.sin(a) * r * 0.85 - 3);
      if (z > 3.4 && Math.abs(x) < 9.5) continue; // Blick der Kamera frei lassen
      const h = 2.4 + rnd() * 2.6, tr = new T.Group(); tr.position.set(x, 0, z); forest.add(tr);
      const hsl = [0.24 + rnd() * 0.08, 0.5, 0.2 + rnd() * 0.1], bl = [];
      for (let k = 0; k < 4; k++) bl.push([1, 3, 0.18, rnd() * 10, (rnd() - 0.5) * 1.2, h + (rnd() - 0.2) * 1.0, (rnd() - 0.5) * 1.2, 0.9 + rnd() * 0.7, 0.8 + rnd() * 0.5, 0.9 + rnd() * 0.7]);
      tr.userData = { h, ph: i * 1.7, pl: { st: [0.12, 0.22, 10], hsl, ro: 0.85, bl } }; trees.push(tr);
      if (z > 3 && z < 8 && Math.abs(x) < 5) nearTrees.push(tr); // stehen beim Tanzfest der Kamera im Weg
    }
    for (let i = 0; i < 60; i++) { // ferne Bäume
      const a = (i / 60) * 6.283, r = 27 + rnd() * 10, x = Math.cos(a) * r, z = clear(x, Math.sin(a) * r * 0.85 - 3), h = 3 + rnd() * 3, tr = new T.Group(); tr.position.set(x, 0, z); forest.add(tr);
      const hsl = [0.25 + rnd() * 0.06, 0.45, 0.22], bl = [];
      for (let k = 0; k < 2; k++) bl.push([1.4, 2, 0.15, rnd() * 10, (rnd() - 0.5), h + k * 0.8, (rnd() - 0.5), 1.1, 1, 1.1]);
      tr.userData = { h, far: true, ph: i * 2.3, pl: { st: [0.15, 0.25, 8], hsl, ro: 0.9, bl } }; trees.push(tr);
    }
    world.bark = bark;
    yield 'steine';
    // Steine am Rand der Lichtung
    const free = (x, z, r) => !PLAN.onTrail(x, z, 1.5 + r) && !PLAN.ramp(x, z) && !PLAN.keep.some((k) => Math.hypot(x - k[0], z - k[1]) < k[2] + r);
    for (let i = 0; i < 26; i++) { const a = rnd() * 6.283, r = 5.2 + rnd() * 5.5, x = Math.cos(a) * r, z = Math.sin(a) * r * 0.7 - 1, sr = 0.22 + rnd() * 0.3; if (z > 2.6 || !free(x, z, sr)) continue; const st = mesh(blob(sr, 2, 0.25, rnd() * 9), mat(0x8a8a84, 0.9), forest, x, 0.05, z, 1, 0.6, 1); st.userData = { r: sr }; stones.push(st); }
    yield 'versteck';
    // Versteck der Mäuse hinten rechts: zwei Felsen, Fliegenpilze, Farn – dahinter parken die Blechpanzer hinter einem Busch
    const H = PLAN.hide, hide = world.hide = new T.Group(); forest.add(hide);
    world.rocks = [[H[0] - 0.24, H[1] + 0.13, 0.25, 0.3], [H[0] + 0.25, H[1] + 0.08, 0.19, 0.2]].map(([x, z, r, h], i) => { const g = new T.Group(); g.position.set(x, 0, z); g.userData = { r, h }; hide.add(g); mesh(blob(r, 2, 0.2, 3 + i * 4), mat(0x8a8a84, 0.9), g, 0, h * 0.42, 0, 1, h / r * 0.62, 0.8); return g; });
    world.shrooms = [];
    for (const [x, z, s, fl] of [[H[0] - 0.62, H[1] + 0.32, 0.72, 0.15], [H[0] + 0.66, H[1] + 0.3, 0.5, 0.9], [H[0] + 0.02, H[1] + 0.42, 0.34, 0.4], [H[0] - 0.86, H[1] - 0.05, 0.4, 0.0], [-2.6, 1.9, 0.85, 0.2], [-2.95, 2.25, 0.5, 0.8], [-2.3, 2.3, 0.32, 0], [-5.6, -3.9, 0.7, 0.6], [6.9, 0.9, 0.6, 0.3], [7.2, 1.25, 0.36, 0.9]]) { yield 'pilz'; world.shrooms.push(C3.mushroom(forest, x, z, s, { flat: fl })); }
    const bush = new T.Group(); bush.position.set(4.45, 0, -3.3); forest.add(bush);
    mesh(blob(0.6, 3, 0.15, 3), mat(0x2f5a24, 0.85), bush, 0, 0.42, 0, 1.2, 0.8, 0.9);
    Object.assign(world, { nearTrees, trees, stones, bush });

    // Figuren (jede ein eigener Abschnitt)
    yield 'reh'; world.mama = makeDeer(1.0, false); scene.add(world.mama.root);
    yield 'kitz'; world.kitz = makeDeer(0.62, true); scene.add(world.kitz.root);
    world.mice = [];
    for (const [fur, col, nm] of [[0xc9c3c8, 0x2f6dff, 'kruemel'], [0xd8b08a, 0xff4f9a, 'flocke']]) { yield 'maus'; const m = yield* C3.makeMouseG(fur, col, nm); world.mice.push(m); scene.add(m.root); m.clip = new T.Plane(V(0, 1, 0), 100); m.mats.forEach((mt) => { mt.clippingPlanes = [m.clip]; mt.clipShadows = true; }); }
    world.mtanks = [];
    for (const [col, num] of [[0x2f6dff, '1'], [0xff4f9a, '2']]) { yield 'panzer'; const t = yield* C3.makeTankG(col, MSC, { num }); world.mtanks.push(t); scene.add(t.root); }
    yield 'baronpanzer'; world.btank = yield* C3.makeBossG(1.9); scene.add(world.btank.root);
    yield 'baron'; world.baron = makeBaron(); resetBaron();
    yield 'krankenhaus';
    world.mud = mesh(new T.CircleGeometry(1, 32), new T.MeshPhysicalMaterial({ color: 0x3d2a18, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.3, envMapIntensity: 0.35 }), forest, -1.6, 0.012, -0.9, 1.3, 1.3, 1); world.mud.rotation.x = -Math.PI / 2;
    // Waldkrankenhaus (Outro): weißes Häuschen mit rotem Dach und rotem Kreuz, davor ein Bettchen
    const hosp = world.hosp = new T.Group(); hosp.position.set(-7.0, 0, 1.4); hosp.rotation.y = 1.0; forest.add(hosp);
    const white = mat(0xf4f1ea, 0.8), red = mat(0xd8352a, 0.6);
    mesh(new T.BoxGeometry(2.4, 1.5, 1.6), white, hosp, 0, 0.75, 0);
    const roofG = new T.CylinderGeometry(1.15, 1.15, 2.7, 3); roofG.rotateZ(Math.PI / 2); roofG.rotateX(-Math.PI / 2);
    mesh(roofG, red, hosp, 0, 1.9, 0, 1, 0.7, 0.92);
    mesh(new T.BoxGeometry(0.5, 0.9, 0.04), mat(0x6a8ab0, 0.5), hosp, 0, 0.45, 0.81); // Tür
    mesh(new T.SphereGeometry(0.035, 12, 8), mat(0xffd34d, 0.3, 0.6), hosp, 0.17, 0.45, 0.84);
    for (const wx of [-0.8, 0.8]) { mesh(new T.BoxGeometry(0.46, 0.42, 0.04), new T.MeshStandardMaterial({ color: 0xbfe4ff, roughness: 0.1, emissive: 0xffd9a0, emissiveIntensity: 0.35 }), hosp, wx, 0.85, 0.81); mesh(new T.BoxGeometry(0.5, 0.05, 0.06), white, hosp, wx, 0.62, 0.83); }
    mesh(new T.CylinderGeometry(0.26, 0.26, 0.04, 32), white, hosp, 0, 1.22, 0.82).rotation.x = Math.PI / 2;
    mesh(new T.BoxGeometry(0.32, 0.1, 0.03), red, hosp, 0, 1.22, 0.85); mesh(new T.BoxGeometry(0.1, 0.32, 0.03), red, hosp, 0, 1.22, 0.85); // rotes Kreuz
    const bed = world.bed = new T.Group(); bed.position.set(-5.4, 0, 2.5); bed.rotation.y = 0.75; forest.add(bed);
    for (const [lx, lz] of [[-0.45, -0.25], [0.45, -0.25], [-0.45, 0.25], [0.45, 0.25]]) mesh(new T.BoxGeometry(0.05, 0.28, 0.05), mat(0x8a6a4a), bed, lx, 0.14, lz);
    mesh(new T.BoxGeometry(1.0, 0.08, 0.6), mat(0x8a6a4a), bed, 0, 0.3, 0);
    mesh(rbox(0.96, 0.08, 0.56, 0.03), mat(0xffffff, 0.9), bed, 0, 0.35, 0);
    mesh(SPH, mat(0xffffff, 0.9), bed, -0.36, 0.43, 0, 0.14, 0.06, 0.2); // Kissen
    world.blanket = mesh(rbox(0.6, 0.06, 0.58, 0.03), mat(0x7ab8ff, 0.85), bed, 0.15, 0.4, 0);
    world.hosp.visible = bed.visible = false;
    yield 'herzen';
    // Herzchen über dem Bett
    const hc = document.createElement('canvas'); hc.width = hc.height = 64; const hx = hc.getContext('2d'); hx.fillStyle = '#ff6f9a'; hx.beginPath(); hx.moveTo(32, 56); hx.bezierCurveTo(2, 34, 6, 9, 21, 9); hx.bezierCurveTo(27, 9, 32, 14, 32, 20); hx.bezierCurveTo(32, 14, 37, 9, 43, 9); hx.bezierCurveTo(58, 9, 62, 34, 32, 56); hx.fill(); // gezeichnet statt Schriftzeichen: sieht auf jedem Gerät gleich aus
    const heartT = new T.CanvasTexture(hc); heartT.colorSpace = T.SRGBColorSpace;
    world.hearts = Array.from({ length: 6 }, () => { const s = new T.Sprite(new T.SpriteMaterial({ map: heartT, transparent: true, depthWrite: false })); s.scale.setScalar(0.18); scene.add(s); return s; });
    // Konfetti und bunte Partylichter fürs Tanzfest
    const NC = 260; world.confetti = new T.InstancedMesh(new T.PlaneGeometry(0.04, 0.025), new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.5, emissive: 0x222222 }), NC);
    world.confData = Array.from({ length: NC }, (_, i) => { world.confetti.setColorAt(i, cc.set([0xff4f9a, 0xffd34d, 0x4fc3ff, 0x7dff8a, 0xb38cff, 0xff8a3d][i % 6])); return { x: (rnd() - 0.5) * 6, z: (rnd() - 0.5) * 4, y: rnd() * 4, sp: 0.4 + rnd() * 0.5, r: rnd() * 6, w: 2 + rnd() * 4 }; });
    world.confetti.castShadow = false; world.confetti.visible = false; scene.add(world.confetti);
    world.party = [0xff4f9a, 0x4fc3ff, 0xffd34d].map((c) => { const l = new T.PointLight(c, 0, 7, 1.4); scene.add(l); return l; });
    // eigene Orte für die Zwischenszenen am Kapitelende, jeder ein eigener Abschnitt
    const orte = {};
    for (const k in C3.orteG || {}) { yield 'ort ' + k; orte[k] = yield* C3.orteG[k](scene); orte[k].g.visible = false; }
    world.orte = orte;
    yield 'wald'; if (wald) yield* applyWald(); else if (waldFail) yield* placeholders();
    world.done = true;
  }
  // einfache Bäume aus Stamm und Laubkugeln: nur, wenn die Modelle fehlen (Datei nicht ladbar) oder zu spät kommen
  function* placeholders() {
    if (!world || world.waldOn || world.phOn) return;
    world.phOn = true;
    for (let i = 0; i < world.trees.length; i++) {
      if (i % 4 === 3) yield;
      if (world.waldOn) return;
      const tr = world.trees[i], d = tr.userData, P = d.pl; if (!P || tr.children.length) continue;
      mesh(new T.CylinderGeometry(P.st[0], P.st[1], d.h, P.st[2]), world.bark, tr, 0, d.h / 2, 0);
      const leaf = new T.MeshStandardMaterial({ color: new T.Color().setHSL(P.hsl[0], P.hsl[1], P.hsl[2]), roughness: P.ro });
      for (const b of P.bl) mesh(blob(b[0], b[1], b[2], b[3]), leaf, tr, b[4], b[5], b[6], b[7], b[8], b[9]);
    }
  }
  // vor dem ersten Bild: Spiegelungen da? Bäume da (Modelle oder ersatzweise die einfachen)?
  function ensureLook() { if (!envDone) ensureEnv(); if (world && world.done && !world.waldOn && !world.phOn) for (const _ of placeholders()); }
  // Spiegelungen: aus dem echten Himmel, sobald er geladen ist – bis dahin aus einem neutralen Raum. Erst beim ersten Bedarf,
  // weil das Erzeugen kurz die Grafikkarte belegt (und die Shader zur Größe der Spiegelkarte passen müssen).
  let pmrem = null;
  function ensureEnv() {
    if (envDone === 'sky' || !R || !scene) return;
    try {
      const m = sky.userData.maps.tag; pmrem = pmrem || new T.PMREMGenerator(R);
      if (m && m.image) {
        // aus einer verkleinerten Kopie (1024 × 512): Das Hochladen des großen Himmelsbildes kostete hier allein ein paar Bilder,
        // und die Spiegelkarte wird so genauso groß wie die Ersatzkarte – die Shader passen dann zu beiden.
        const c = document.createElement('canvas'); c.width = 1024; c.height = 512; c.getContext('2d').drawImage(m.image, 0, 0, 1024, 512);
        const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.mapping = T.EquirectangularReflectionMapping; t.generateMipmaps = false; t.minFilter = T.LinearFilter;
        scene.environment = pmrem.fromEquirectangular(t).texture; t.dispose(); envDone = 'sky';
      }
      else if (!envDone) { scene.environment = pmrem.fromScene(new T.RoomEnvironment(), 0.04).texture; envDone = 'room'; C3.texReady().then(() => { if (lazyP) lazyP.then(ensureEnv); else ensureEnv(); }); }
    } catch (e) { envDone = envDone || 'room'; }
  }
  const MSC = 0.42; // Größe der Mäusepanzer

  // ---------- Wald aus Modellen: eine kleine GLB mit Bäumen, Busch, Farn, Blumen und Felsen ----------
  // Die selbst gebauten Platzhalter bleiben stehen, bis die Datei geladen ist (und falls sie fehlt).
  function loadWald() {
    if (waldP) return waldP;
    if (!T.GLTFLoader) { waldFail = true; waldP = Promise.resolve(false); return waldP; }
    waldP = new Promise((res) => {
      try {
        new T.GLTFLoader().load(HERE + 'models/wald.glb?v=1', (g) => {
          const lib = {}, barkN = C3.tex('rinde_n.webp', {});
          g.scene.updateMatrixWorld(true);
          g.scene.children.slice().forEach((o) => {
            const bb = new T.Box3().setFromObject(o);
            o.traverse((m) => {
              if (!m.isMesh) return;
              m.castShadow = true; m.receiveShadow = true;
              const mt = m.material; if (mt.userData.bp) return; mt.userData.bp = 1;
              mt.roughness = 0.9; mt.metalness = 0; mt.envMapIntensity = 0.6;
              if (/Lea|Gras|Flow/.test(mt.name)) mt.color.setRGB(1.55, 1.6, 1.35); // Blattwerk aufhellen, es ist sonst sehr dunkel
              if (/Bark/i.test(mt.name) && mt.map) { barkN.wrapS = barkN.wrapT = T.RepeatWrapping; mt.normalMap = barkN; mt.normalScale = new T.Vector2(1.6, 1.6); mt.needsUpdate = true; } // Rinde mit Relief
            });
            lib[o.name] = { o, h: bb.max.y - bb.min.y, w: Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z), y0: bb.min.y };
          });
          wald = lib;
          // Steht die Welt schon, wird der Wald als eigener Abschnitt eingesetzt (sonst macht das der Aufbau selbst an seinem Ende)
          if (world && world.done) { jobs.push(applyWald()); jobs.push((function* () { res(true); if (lazyP) lazyP.then(compileSliced); })()); pump(); } else res(true);
        }, undefined, () => { waldFail = true; if (world && world.done) { jobs.push(placeholders()); pump(); } res(false); });
      } catch (e) { waldFail = true; res(false); }
    });
    return waldP;
  }
  function* applyWald() {
    if (!wald || !world || world.waldOn) return;
    const need = ['CommonTree_3', 'CommonTree_4', 'CommonTree_5', 'Pine_2', 'Pine_4', 'Pine_5', 'Rock_Medium_1', 'Bush_Common_Flowers'];
    if (need.some((n) => !wald[n])) return;
    world.waldOn = true;
    let sd = 11; const rd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }; // eigener Zufall: die Szene bleibt, wie sie ist
    const put = (name, parent, height, ground, rot) => {
      const t = wald[name], w = new T.Group(), s = height / t.h;
      w.add(t.o.clone()); w.scale.setScalar(s); w.rotation.y = rot == null ? rd() * 6.283 : rot; if (ground) w.position.y = -t.y0 * s - height * 0.04;
      parent.add(w); return w;
    };
    const empty = (g) => g.children.slice().forEach((c) => { g.remove(c); if (c.geometry) c.geometry.dispose(); });
    const LAUB = ['CommonTree_3', 'CommonTree_4', 'CommonTree_5', 'CommonTree_1', 'CommonTree_2'].filter((n) => wald[n]), NADEL = ['Pine_2', 'Pine_4', 'Pine_5', 'Pine_1', 'Pine_3'].filter((n) => wald[n]);
    for (let i = 0; i < world.trees.length; i++) {
      if (i % 10 === 0) yield;
      const tr = world.trees[i], d = tr.userData, pine = d.far ? i % 3 !== 0 : i % 5 < 2, nm = d.far ? (pine ? 'Pine_5' : 'CommonTree_5') : (pine ? NADEL : LAUB)[Math.floor(rd() * (pine ? NADEL : LAUB).length)];
      empty(tr); put(nm, tr, d.h + (d.far ? 2.4 : 1.7) + rd() * 0.8);
    }
    yield;
    // Die fernen Bäume stehen still (nur die nahen wiegen sich) und sind nur zwei Modelle: je Form ein Sammelnetz mit allen
    // Standorten. Schatten werfen sie dort hinten ohnehin nicht ins Bild.
    const farG = world.farTrees = new T.Group(); world.forest.add(farG);
    world.trees.forEach((tr) => { if (tr.userData.far) farG.add(tr); });
    C3.instanceDeep(farG, { shadow: false });
    yield;
    const stoneG = new T.Group(); world.forest.add(stoneG);
    world.stones.forEach((st, i) => {
      st.visible = false; const g = new T.Group(); g.position.set(st.position.x, 0, st.position.z); stoneG.add(g);
      put('Rock_Medium_' + (1 + i % 3), g, st.userData.r * 1.5, true);
    });
    C3.instanceDeep(stoneG);
    world.rocks.forEach((g, i) => { empty(g); put('Rock_Medium_' + (i ? 3 : 1), g, g.userData.h, true, i ? 0.6 : 2.1); });
    empty(world.bush); put('Bush_Common_Flowers', world.bush, 1.05, true).scale.multiply(V(1.25, 1, 1.0));
    const dec = (name, x, z, h, parent) => { if (!wald[name]) return; const g = new T.Group(); g.position.set(x, 0, z); (parent || world.forest).add(g); put(name, g, h, true); return g; };
    dec('Fern_1', PLAN.hide[0] + 0.1, PLAN.hide[1] - 0.5, 0.42, world.hide); dec('Fern_1', PLAN.hide[0] - 0.75, PLAN.hide[1] - 0.35, 0.3, world.hide); dec('Grass_Wispy_Tall', PLAN.hide[0] + 0.7, PLAN.hide[1] - 0.25, 0.4, world.hide);
    yield;
    // Unterholz hinter der Lichtung und Blumenbüschel am Rand (nicht dort, wo Figuren laufen oder Panzer fahren)
    const deco = world.deco = new T.Group(); world.forest.add(deco);
    const kinds = [['Fern_1', 0.34, 0.5], ['Plant_1_Big', 0.45, 0.8], ['Flower_3_Group', 0.3, 0.42], ['Flower_4_Group', 0.3, 0.42], ['Grass_Wispy_Tall', 0.38, 0.55], ['Bush_Common_Flowers', 0.8, 1.15], ['Fern_1', 0.3, 0.45], ['Mushroom_Common', 0.14, 0.2]];
    for (let i = 0, n = 0; i < 400 && n < 54; i++) {
      const x = (rd() - 0.5) * 19, z = -6.7 - rd() * 3.0, k = kinds[n % kinds.length];
      if (!wald[k[0]]) { n++; continue; }
      dec(k[0], x, z, k[1] + rd() * (k[2] - k[1]), deco); n++; if (n % 12 === 0) yield;
    }
    yield; C3.instanceDeep(deco);
    yield;
    const meadow = world.meadow = new T.Group(); world.forest.add(meadow);
    const mk = [['Flower_3_Group', 0.24, 0.34], ['Flower_4_Group', 0.24, 0.34], ['Fern_1', 0.26, 0.4], ['Flower_3_Group', 0.2, 0.3], ['Grass_Wispy_Tall', 0.3, 0.42], ['Flower_4_Group', 0.2, 0.3], ['Mushroom_Common', 0.1, 0.16]];
    for (let i = 0, n = 0; i < 900 && n < 60; i++) {
      const a = rd() * 6.283, r = 3.2 + rd() * 7.5, x = Math.cos(a) * r + 0.4, z = Math.sin(a) * r * 0.62 - 0.2, k = mk[n % mk.length];
      if (PLAN.grass(x, z) < 0.13 || PLAN.onTrail(x, z, 2.2) || PLAN.keep.some((c) => Math.hypot(x - c[0], z - c[1]) < c[2] + 0.4)) continue;
      dec(k[0], x, z, k[1] + rd() * (k[2] - k[1]), meadow); n++; if (n % 12 === 0) yield;
    }
    yield; C3.instanceDeep(meadow);
  }
  // sanfter Wind: die nahen Bäume wiegen sich ganz leicht, das Gras bewegt sich
  function sway(t) {
    if (!world) return;
    world.grass.userData.wind(t); world.grassFar.userData.wind(t);
    if (!world.waldOn) return;
    for (const tr of world.trees) { const d = tr.userData; if (d.far) continue; tr.rotation.z = Math.sin(t * 0.9 + d.ph) * 0.011; tr.rotation.x = Math.cos(t * 0.7 + d.ph * 1.3) * 0.008; }
  }

  // Werkzeuge, die die Orte (cut3d-orte.js) für ihre Handlung brauchen
  const X = {
    get world() { return world; }, get cam() { return cam; }, get sun() { return sun; }, get hemi() { return hemi; }, get sky() { return sky; },
    placeTank, poseBaron, poseMouse, poseDeer, route, bossSmoke, camShot: (shots, t) => camShot(shots, t), puff: (...a) => puff(...a),
    // Maus i sitzt in ihrer Luke und schaut heraus
    ride(i, t, o) {
      const m = world.mice[i], tk = world.mtanks[i]; tk.root.updateMatrixWorld(true); tk.tur.getWorldPosition(wq);
      m.clip.constant = -(wq.y + tk.floorY * tk.sc); m.root.visible = tk.root.visible; m.root.scale.setScalar(1); m.body.scale.y = 1;
      m.root.position.set(wq.x, wq.y + tk.rimY * tk.sc - 0.088, wq.z); m.root.rotation.set(0, tk.root.rotation.y, 0); poseMouse(m, t, Object.assign({ ph: i, hold: true }, o));
    },
    // der Baron dreht sich in seiner Kuppel zum Punkt (x, z); k = wie weit (0..1)
    baronLook(x, z, k) { const b = world.btank.root; world.baron.g.rotation.y = Math.atan2(Math.sin(-b.rotation.y - Math.atan2(z - b.position.z, x - b.position.x)), Math.cos(-b.rotation.y - Math.atan2(z - b.position.z, x - b.position.x))) * k; },
    baronDuck(k) { world.baron.g.position.y = 0.085 - 0.36 * k; },
  };
  function cliffOrt(t, v) {
    const O = world.orte[v], M = O.mood, { mama, kitz, mice, mtanks } = world;
    hideFx(); world.forest.visible = false; O.g.visible = true;
    sun.color.set(M.sun); sun.intensity = M.si; sun.position.set(M.sunPos[0], M.sunPos[1], M.sunPos[2]); hemi.intensity = M.hemi; hemi.groundColor.set(M.hemiG || 0x4f6a2a);
    scene.fog.color.set(M.fog); scene.fog.near = M.fn; scene.fog.far = M.ff; sky.userData.set(M.sky, M.tint, M.rot); scene.environmentIntensity = M.env; R.toneMappingExposure = M.exp;
    mama.root.visible = kitz.root.visible = false; mice.forEach((m) => { m.root.visible = false; m.clip.constant = 100; }); mtanks.forEach((tk) => { tk.root.visible = false; tk.root.rotation.set(0, 0, 0); tk.body.rotation.x = 0; });
    world.fx.dust.forEach((d) => { d.visible = false; });
    O.play(t, X);
  }
  function cliff(t, v) { cliffOrt(t, world.orte[v] ? v : 'berg'); }

  // ---------- Animation ----------
  const puff = (i, x, y, z, k, s, op, col) => C3.puff(world.fx, i, x, y, z, k, s, op, col);
  // Weg durch Wegpunkte [[Zeit, x, z], …], weich gerundet -> Ort, Blickrichtung, bewegt sich?
  function route(pts, t) {
    const n = pts.length, t0 = pts[0][0], t1 = pts[n - 1][0];
    const at = (tt) => { tt = clamp(tt, t0, t1); let i = 0; while (i < n - 2 && tt > pts[i + 1][0]) i++; const k = clamp((tt - pts[i][0]) / (pts[i + 1][0] - pts[i][0])), p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n - 1, i + 2)];
      const cr = (a, b, c, d) => 0.5 * ((2 * b) + (-a + c) * k + (2 * a - 5 * b + 4 * c - d) * k * k + (-a + 3 * b - 3 * c + d) * k * k * k); return [cr(p0[1], p1[1], p2[1], p3[1]), cr(p0[2], p1[2], p2[2], p3[2])]; };
    const tc = clamp(t, t0 + 0.05, t1 - 0.05), p = at(t), q = at(tc + 0.05), b = at(tc - 0.05);
    return { x: p[0], z: p[1], a: Math.atan2(q[1] - b[1], q[0] - b[0]), mov: t > t0 && t < t1 ? 1 : 0 };
  }
  // Gangphase eines Rehs entlang einer Route: Die Schrittlänge hängt vom Tempo ab (Schritt, Trab, Galopp),
  // deshalb wird der Weg einmal vorab aufsummiert. So bleiben die Hufe am Boden stehen, statt zu rutschen.
  const gaitTabs = new Map();
  function gaitOn(pts, s, u) {
    let g = gaitTabs.get(pts);
    if (!g) {
      const dt = 1 / 60, t0 = pts[0][0], t1 = pts[pts.length - 1][0], ph = [0], vs = [0]; let prev = route(pts, t0), acc = 0;
      for (let t = t0 + dt; t < t1 + dt; t += dt) { const r = route(pts, Math.min(t, t1)), v = Math.hypot(r.x - prev.x, r.z - prev.z) / dt; acc += v * dt / (C3.deerGait(v / s).D * s); ph.push(acc); vs.push(v); prev = r; }
      vs[0] = vs[1]; vs[vs.length - 1] = vs[vs.length - 2]; g = { dt, t0, ph, vs }; gaitTabs.set(pts, g);
    }
    const i = clamp((u - g.t0) / g.dt, 0, g.ph.length - 1.001), j = Math.floor(i);
    return { ph: lerp(g.ph[j], g.ph[j + 1], i - j), v: lerp(g.vs[j], g.vs[j + 1], i - j), amp: 1 };
  }
  const wp = new T.Vector3(), wq = new T.Vector3();
  function camShot(shots, t) {
    let s = shots[0]; for (const x of shots) if (t >= x.t) s = x;
    const k = s.lin ? seg(t, s.t, s.t + s.d) : sm(seg(t, s.t, s.t + s.d)), f = s.from, to = s.to || s.from;
    let ox = 0, oy = 0, oz = 0;
    if (s.on) { const o = s.on(); ox = o.x; oy = o.y; oz = o.z; } // Kamera hängt an einer Figur
    cam.position.set(ox + lerp(f[0], to[0], k), oy + lerp(f[1], to[1], k), oz + lerp(f[2], to[2], k));
    cam.lookAt(ox + lerp(f[3], to[3], k), oy + lerp(f[4], to[4], k), oz + lerp(f[5], to[5], k));
    cam.fov = lerp(s.fov || 42, s.fov2 || s.fov || 42, k); cam.updateProjectionMatrix();
    if (s.shake) { const a = s.shake * (s.grow ? seg(t, s.t, s.t + s.d) : Math.max(0, 1 - (t - s.t) / s.d)); cam.position.x += Math.sin(t * 61) * a; cam.position.y += Math.sin(t * 47) * a; }
  }
  const INTRO_SHOTS = [ // Zeiten in Sekunden; die Texte dazu stehen in story.js (INTRO)
    { t: 0, d: 7, from: [0.2, 2.5, 9.4, 0.3, 0.7, 0], to: [1.0, 1.75, 7.0, 0.4, 0.6, 0] },                       // Lichtung mit Mama und Pünktchen
    { t: 7, d: 5.5, from: [2.7, 1.05, 4.3, 0.15, 0.78, 0.75], to: [3.1, 1.15, 4.7, 0.9, 0.72, 0.4], fov: 38 },     // „Ich hole Beeren“ – Mama geht den Weg entlang davon
    { t: 12.5, d: 4.5, from: [2.5, 0.85, 3.6, 0.9, 0.45, 0.9], to: [2.1, 0.7, 3.2, 0.9, 0.42, 0.9] },           // Pünktchen jagt den Schmetterling
    { t: 17, d: 3, on: () => world.kitz.head.getWorldPosition(wp), from: [-0.42, 0.05, 1.25, 0.03, -0.02, 0], to: [-0.36, 0.04, 1.05, 0.03, -0.02, 0], fov: 28 },     // der Schmetterling landet auf der Nase
    // Der Boden bebt: Pünktchen erstarrt und dreht sich um; die Kamera schwenkt ihrem Blick nach – am Waldrand steht längst der Panzer des Barons
    { t: 20, d: 1.1, from: [0.95, 0.8, 3.45, 1.35, 0.45, 1.0], to: [1.0, 0.82, 3.5, 1.3, 0.45, 1.0], fov: 38, shake: 0.03 },
    { t: 21.1, d: 2.5, from: [1.0, 0.82, 3.5, 1.3, 0.45, 1.0], to: [2.3, 1.0, 4.2, -1.6, 1.0, -0.6], fov: 38, shake: 0.012 },
    { t: 23.6, d: 1.0, from: [2.3, 1.0, 4.2, -1.6, 1.0, -0.6], to: [2.26, 1.0, 4.12, -1.7, 1.03, -0.62], fov: 38, shake: 0.012, grow: true },
    { t: 24.6, d: 4.9, from: [-2.5, 2.55, 0.9, -4.85, 2.32, -1.25], to: [-2.9, 2.5, 0.55, -4.85, 2.32, -1.25], fov: 34 }, // „Hahaha! Ein Reh!“
    { t: 29.5, d: 1.8, from: [-6.9, 3.15, -2.6, 1.25, 0.2, 1.1], to: [-6.7, 3.05, -2.55, 1.25, 0.2, 1.1], fov: 36 },      // er legt das Gewehr an
    { t: 31.3, d: 1.7, from: [-0.3, 0.6, 2.9, 1.15, 0.2, 1.15], to: [-0.1, 0.5, 2.7, 1.15, 0.18, 1.15], fov: 34 },             // Pünktchen sinkt ins Gras
    { t: 33, d: 3.5, from: [1.2, 2.0, 7.6, -3, 1.2, -1.3], to: [3.0, 2.2, 7.6, 7, 1.0, -1.6] },                             // der Baron fährt lachend davon
    { t: 36.5, d: 5, from: [2.5, 0.2, -1.75, 3.4, 0.2, -3.35], to: [2.72, 0.22, -2.05, 3.4, 0.21, -3.35], fov: 30 },        // zwei Mäuse haben alles gesehen
    { t: 41.5, d: 3.3, from: [4.9, 1.3, 5.0, 3.8, 0.7, -0.6], to: [3.4, 1.1, 4.4, 1.9, 0.55, 0.5] },                        // Mama kommt mit dem Beerenzweig zurück
    { t: 44.8, d: 2.7, on: () => world.mama.head.getWorldPosition(wp), from: [-0.95, -0.26, 0.95, 0.04, -0.03, 0], to: [-0.78, -0.24, 0.78, 0.04, -0.03, 0], fov: 26, lin: true }, // Tränen
    { t: 47.5, d: 2.8, from: [-0.9, 0.85, 3.9, 1.45, 0.5, 0.7], to: [-0.6, 0.7, 3.5, 1.4, 0.45, 0.7], fov: 34 },             // Mama tritt neben ihr Kind und stupst es an
    { t: 50.3, d: 3.7, from: [-0.25, 0.6, 3.2, 1.2, 0.32, 0.75], to: [0.1, 0.42, 2.6, 1.15, 0.3, 0.8], fov: 32 },           // sie legt sich dazu und den Kopf über Pünktchen
    { t: 54, d: 4.5, from: [2.62, 0.42, -2.0, 3.4, 0.3, -3.3], to: [2.8, 0.4, -2.25, 3.4, 0.3, -3.3], fov: 30 },            // „Das lassen wir nicht zu!“
    { t: 58.5, d: 5.5, from: [6.8, 0.95, -3.25, 4.8, 0.12, -4.75], to: [6.45, 0.8, -3.5, 4.9, 0.16, -4.85], fov: 36 },           // zu den Blechpanzern, Klappe auf und rein
    { t: 64, d: 3.1, on: () => world.mtanks[0].root.getWorldPosition(wp), from: [1.6, 0.7, 1.0, 0.1, 0.15, -0.2], to: [1.95, 0.62, 0.85, -0.1, 0.15, -0.35], fov: 36, fov2: 40 }, // die Verfolgung beginnt: Kamera fährt vor den Panzern her
    { t: 67.1, d: 3.4, from: [7.3, 0.9, -0.15, 12.5, 0.3, -1.8], to: [9.0, 1.1, 0.4, 16.5, 0.3, -1.9], fov: 38 },            // … und sie brausen den Waldweg hinunter davon
  ];
  const OUTRO_SHOTS = [
    { t: 0, d: 4.5, from: [-0.5, 1.0, 1.3, -1.6, 0.55, -0.9], to: [-0.7, 0.95, 1.1, -1.6, 0.55, -0.9], fov: 38 },
    { t: 4.5, d: 5, from: [2.4, 2.4, 7.5, -0.5, 0.6, -0.5], to: [1.6, 2.0, 6.5, -0.5, 0.6, -0.3] },
    { t: 9.5, d: 6.5, from: [-2.3, 1.6, 4.9, -6.0, 0.6, 1.7], to: [-3.0, 1.0, 4.1, -5.5, 0.45, 2.3], fov: 40 },
    { t: 16, d: 6, from: [2.1, 0.55, 3.2, 1.2, 0.3, 1.1], to: [1.7, 0.5, 2.9, 1.2, 0.28, 1.1], fov: 40 },
    { t: 22, d: 7, from: [1.6, 1.45, 6.6, 0.0, 0.5, 2.4], to: [-1.6, 1.45, 6.6, 0.0, 0.5, 2.4], fov: 50 },
    { t: 29, d: 5.5, from: [-1.6, 1.45, 6.6, 0.0, 0.5, 2.4], to: [0.0, 4.2, 7.2, 0.0, 0.3, 2.3], fov: 50 },
  ];

  function hideFx() {
    const fx = world.fx;
    fx.flash.visible = false; fx.flashL.intensity = 0; fx.tracer.visible = false; fx.twig.visible = false; fx.bf.visible = false;
    fx.puffs.forEach((p) => { p.material.opacity = 0; }); world.soot.forEach((p) => { p.material.opacity = 0; }); fx.tears.forEach((s) => { s.visible = false; }); fx.birds.forEach((b) => { b.visible = false; }); fx.dust.forEach((d) => { d.visible = true; });
    world.mud.visible = false; world.kitz.band.visible = false;
    world.hosp.visible = world.bed.visible = false; world.hearts.forEach((h) => { h.visible = false; }); world.confetti.visible = false; world.party.forEach((l) => { l.intensity = 0; });
    world.nearTrees.forEach((tr) => { tr.visible = true; });
    world.mtanks.forEach((tk) => { tk.root.visible = true; tk.hatch.rotation.z = 0; tk.tur.rotation.y = 0; });
    world.kitz.root.visible = world.mama.root.visible = world.btank.root.visible = true; world.hide.visible = true;
    world.mice.forEach((m) => { m.root.visible = true; m.root.rotation.set(0, 0, 0); m.root.scale.setScalar(1); m.body.scale.setScalar(1); m.clip.constant = 100; });
    const b = world.btank; b.tur.rotation.y = 0; b.gunYaw.rotation.y = 0; b.gun.rotation.z = 0.35; b.hatch.rotation.z = 1.9;
  }
  function setLight(evening) {
    sun.color.set(evening ? 0xffc890 : 0xfff0d0); sun.intensity = evening ? 2.4 : 3.0; sun.position.set(evening ? -10 : 9, evening ? 6 : 14, evening ? 4 : 7);
    hemi.intensity = evening ? 0.8 : 1.1; hemi.groundColor.set(0x4f6a2a); scene.fog.color.set(evening ? 0xf0c9a8 : 0xcfe3f0); scene.fog.near = 14; scene.fog.far = 55; scene.environmentIntensity = evening ? 0.35 : 0.5; R.toneMappingExposure = 1.05;
    sky.userData.set(evening ? 'abend' : 'tag', evening ? 0xffe2c6 : 0xffffff, evening ? 2.2 : 1.0);
  }
  function tint(colors) {
    if (!colors) return;
    world.mtanks.forEach((tk, i) => { if (!colors[i] || tk.col === colors[i]) return; tk.col = colors[i]; tk.root.traverse((o) => { const m = o.material; if (m && m.userData.tint) { m.color.set(colors[i]); if (m.userData.tint !== 1) m.color.multiplyScalar(m.userData.tint); } }); });
  }
  const dustMove = (t, op) => world.fx.dust.forEach((d) => { const ud = d.userData; d.position.set(ud.x + Math.sin(t * 0.3 + ud.p) * 0.3, ud.y + Math.sin(t * 0.5 + ud.p) * 0.2, ud.z); if (op) d.material.opacity = 0.25 + 0.25 * Math.sin(t + ud.p); });
  // Abgaswolken aus den Rohren des Baron-Panzers und Staub hinter den Ketten
  function bossSmoke(t, mov, idle, dust) { // dust: Farbe des Staubs hinter den Ketten (false = keiner)
    const b = world.btank; b.root.updateMatrixWorld(true);
    const ha = -b.root.rotation.y, hx = Math.cos(ha), hz = Math.sin(ha), N = world.soot.length / 2, vis = b.root.visible && (mov || idle);
    b.pipes.forEach((p, j) => {
      wq.set(p[0], p[1], p[2]); b.body.localToWorld(wq);
      for (let i = 0; i < N; i++) {
        const sp = world.soot[j * N + i], k = ((t * (mov ? 0.6 : 0.34) + i / N + j * 0.037) % 1), w = Math.sin(i * 2.3 + j * 1.7), back = (mov ? 4.2 : 0.5) * k, side = w * 0.4 * k;
        sp.position.set(wq.x - hx * back - hz * side, wq.y + 0.06 + k * (mov ? 2.3 : 2.6) + Math.sin(i * 1.3) * 0.15 * k, wq.z - hz * back + hx * side);
        sp.scale.setScalar((mov ? 0.5 : 0.34) + k * (mov ? 3.3 : 2.0)); sp.material.rotation = sp.userData.r + k * 1.4 * (i % 2 ? 1 : -1);
        sp.material.opacity = vis ? Math.sin(Math.min(1, k * 8) * Math.PI / 2) * Math.pow(1 - k, 1.2) * (mov ? 0.96 : 0.7) : 0;
      }
    });
    if (mov) for (let i = 0; i < 8; i++) { const k = ((t * 1.2 + i / 8) % 1), a = -b.root.rotation.y; puff(8 + i, b.root.position.x - Math.cos(a) * (2.0 + k * 1.6) - Math.sin(a) * Math.sin(i * 3) * 0.9, b.root.position.y + 0.12, b.root.position.z - Math.sin(a) * (2.0 + k * 1.6) + Math.cos(a) * Math.sin(i * 3) * 0.9, k, 1.0, dust === false ? 0 : 0.42, dust == null ? 0xcbb894 : dust); }
  }

  // ---------- Intro ----------
  const SHOT_AT = 30.9;
  // Mamas Wege: Beeren holen, zurückrennen, neben ihr Kind treten
  const M_HOME = [-0.8, 0.75], M_STOP = [2.25, 0.25], M_LIE = [1.55, 0.5];
  const M_OUT = [[8.7, M_HOME[0], M_HOME[1]], [9.6, 0.4, -0.75], [10.5, 3.2, -1.45], [12.4, 12.5, -1.75], [12.9, 15, -1.85]];
  const M_BACK = [[41.5, 13.5, -1.8], [42.5, 7.5, -1.6], [43.4, 3.6, -0.9], [44.0, M_STOP[0], M_STOP[1]]];
  const M_NEAR = [[47.6, M_STOP[0], M_STOP[1]], [48.5, 1.92, 0.42], [49.3, M_LIE[0], M_LIE[1]]];
  // Ab LIE_AT legt sich Mama zu Pünktchen (LIE_LEN Sekunden). Die Mäuse und ihre Panzer laufen danach nach ihrer alten Uhr weiter.
  const LIE_AT = 47.5, LIE_LEN = 6.5;
  function intro(u) {
    setLight(false); hideFx();
    const { mama, kitz, mice, mtanks, btank, baron, fx } = world;
    // --- Pünktchen: steht bei Mama, jagt den Schmetterling, erstarrt, wird getroffen und sinkt ins Gras
    const cx = 0.85, cz = 0.9, angEnd = 4.5 * 1.5, ang = clamp(u - 12.5, 0, 4.5) * 1.5, chase = u > 12.5 && u < 17;
    const kEnd = [cx + Math.cos(angEnd) * 0.42, cz + Math.sin(angEnd) * 0.3];
    let kx = PLAN.kitz[0], kz = PLAN.kitz[1], ka = Math.PI - 0.25, kw = 0, ky = 0;
    const btx = -4.4, btz = trailZ(-4.4);
    if (u < 7) { ky = u > 2.2 && u < 4.2 ? Math.abs(Math.sin((u - 2.2) * Math.PI * 1.5)) * 0.1 : 0; }
    if (u >= 8.6 && u < 12.5) ka = mixA(Math.PI - 0.25, -0.35, sm(seg(u, 8.8, 10.2))); // schaut Mama nach
    if (u >= 12.5) { const k0 = sm(seg(u, 12.5, 13.1)); kx = lerp(PLAN.kitz[0], cx + Math.cos(ang) * 0.42, k0); kz = lerp(PLAN.kitz[1], cz + Math.sin(ang) * 0.3, k0); ka = mixA(-0.35, ang + Math.PI / 2, k0); kw = chase ? 1 : 0; ky = chase ? Math.abs(Math.sin(u * 5.2)) * 0.11 : 0; }
    if (u >= 17) { kx = kEnd[0]; kz = kEnd[1]; ka = angEnd + Math.PI / 2; }
    const toBaron = Math.atan2(btz - kEnd[1], btx - kEnd[0]);
    if (u >= 20) ka = mixA(angEnd + Math.PI / 2, toBaron, sm(seg(u, 20.3, 21.2)));
    const hitK = seg(u, SHOT_AT, SHOT_AT + 0.75), down = sm(seg(u, SHOT_AT + 0.08, SHOT_AT + 0.75)), hit = u >= SHOT_AT;
    if (hit) ky = Math.sin(clamp(hitK * 2.2) * Math.PI) * 0.09;
    kitz.root.position.set(kx, ky, kz); kitz.root.rotation.y = -ka;
    const tremble = u > 21.5 && !hit ? Math.sin(u * 40) * 0.004 : 0; kitz.root.position.x += tremble;
    const khop = chase ? (u * 5.2 / Math.PI) % 1 : u > 2.2 && u < 4.2 ? ((u - 2.2) * 1.5) % 1 : undefined; // hüpft auf allen vieren
    const kturn = u < 12 ? Math.sin(seg(u, 8.8, 10.2) * Math.PI) : u < 22 ? Math.sin(seg(u, 20.3, 21.2) * Math.PI) : 0; // tritt beim Umdrehen auf der Stelle
    poseDeer(kitz, u, 0, u < 2 ? 0.35 * (1 - seg(u, 1.2, 2)) : 0, { hop: khop, lift: ky, shuffle: kturn, still: u >= 16.5 && u < 20.3, scared: u > 20.2 && !hit, down, closed: hit ? sm(seg(u, SHOT_AT + 0.5, SHOT_AT + 1.6)) : undefined,
      look: u >= 17 && u < 20 ? -0.12 : u > 7 && u < 8.6 ? 0.12 : 0, headTurn: u > 7 && u < 8.6 ? 0.25 : 0, tilt: u >= 17.6 && u < 20 ? Math.sin((u - 17.6) * 2.2) * 0.12 : 0 });
    if (down > 0.99) kitz.body.position.y += Math.sin(u * 2.6) * 0.006; // atmet: verletzt, nicht tot
    if (u > 18.7 && u < 20) [[18.7, 19.15, 0], [19.35, 19.95, 1]].forEach(([a, b, e]) => { if (u > a && u < b) kitz.ears[e].rotation.z += Math.sin((u - a) * 30) * 0.26 * Math.sin(seg(u, a, b) * Math.PI); }); // die Ohren zucken: Da brummt etwas im Wald
    // --- Mama: grast, verabschiedet sich, geht den Waldweg entlang davon, kommt mit dem Beerenzweig zurück
    const mHome = M_HOME, mStop = M_STOP;
    let mx = mHome[0], mz = mHome[1], ma = 0.05, mg = u < 6.4 ? 0.5 + 0.5 * Math.sin(u * 0.8 - 0.4) : 0, mo = {};
    if (u >= 6.4 && u < 8.7) { mg = 0.16 * sm(seg(u, 7.0, 7.6)); mo.nod = u > 7.2 ? Math.sin(u * 7) * 0.06 : 0; } // spricht mit Pünktchen
    if (u >= 8.7 && u < 41.5) { // erst im Schritt, dann trabt sie an und springt den Waldweg hinunter
      const r = route(M_OUT, u); mx = r.x; mz = r.z; ma = r.a; if (u < 9.0) ma = mixA(0.05, r.a, sm(seg(u, 8.7, 9.0)));
      mo.gait = gaitOn(M_OUT, mama.s, u); mo.gait.amp = sm(seg(u, 8.7, 9.05)); }
    const face = Math.atan2(kEnd[1] - mStop[1], kEnd[0] - mStop[0]);
    if (u >= 41.5) { // im Galopp zurück, dann bremst sie ab
      const r = route(M_BACK, u); mx = r.x; mz = r.z; ma = r.a;
      mo.gait = gaitOn(M_BACK, mama.s, u); mo.gait.amp = 1 - sm(seg(u, 43.85, 44.25)); mo.shuffle = Math.sin(seg(u, 44.0, 44.45) * Math.PI) * 0.8;
      if (u >= 44.0) ma = mixA(r.a, face, sm(seg(u, 44.0, 44.35))); mo.sad = u > 44.3; mo.look = u > 44.0 && u <= 44.3 ? 0.1 : 0;
      const up = sm(seg(u, 44.75, 45.4)) * (1 - sm(seg(u, 47.3, 47.5))); if (up > 0) { mo.look = 0.3 * up; mo.nod = 0.2 * up + Math.sin(u * 1.7) * 0.02; } } // in der Nahaufnahme hebt sie den Kopf ein Stück: man sieht ihr in die Augen
    if (u >= 47.6) { // sie tritt neben ihr Kind, stupst es mit der Nase an, legt sich dazu und den Kopf über seinen Rücken
      const r = route(M_NEAR, u); mx = r.x; mz = r.z; ma = mixA(face, Math.PI, sm(seg(u, 47.6, 49.2)));
      const g = gaitOn(M_NEAR, mama.s, u); g.amp = sm(seg(u, 47.6, 47.9)) * (1 - sm(seg(u, 49.1, 49.4)));
      const nuz = sm(seg(u, 49.2, 49.8)) * (1 - sm(seg(u, 50.1, 50.6))), lieF = sm(seg(u, 50.2, 51.3)), lieH = sm(seg(u, 50.8, 51.9)), lay = sm(seg(u, 51.5, 53.2));
      mg = 1.25 * nuz;
      mo = { gait: g, sad: true, downF: lieF, downH: lieH, roll: -0.1, rest: lerp(0.1, 0.42, lay), turn: 0.5 * nuz + 0.95 * lay, look: 0.25 * lieH * (1 - lay), nod: nuz * Math.sin(u * 9) * 0.07, closed: lerp(0.24, 0.62, sm(seg(u, 52.6, 53.8))) };
    }
    mama.root.visible = u < 12.9 || u >= 41.5; mama.root.position.set(mx, 0, mz); mama.root.rotation.y = -ma;
    poseDeer(mama, u, 0, mg, mo);
    if (u > 52.7 && u < 53.3) kitz.ears[0].rotation.z += Math.sin((u - 52.7) * 31) * 0.3 * Math.sin(seg(u, 52.7, 53.3) * Math.PI); // Pünktchens Ohr zuckt: Sie spürt, dass Mama da ist
    if (u >= 41.5) { // Zweig im Maul, fällt vor Schreck herunter
      const k = seg(u, 44.3, 44.75), tw = fx.twig; tw.visible = true; mama.mouthPt.getWorldPosition(wp);
      if (k <= 0) { tw.position.copy(wp); tw.rotation.set(0, -ma + Math.PI / 2, 0); } else { if (!tw.userData.p || u < tw.userData.u) tw.userData.p = wp.clone(); const p0 = tw.userData.p; tw.position.set(p0.x, lerp(p0.y, 0.035, k * k), p0.z); tw.rotation.set(k * 0.4, -ma + Math.PI / 2 + k * 0.5, k * 0.25); }
      tw.userData.u = u; if (k <= 0) tw.userData.p = wp.clone();
    }
    if (u > 44.9) fx.tears.forEach((tr, i) => { // Tränen quellen am Auge und rollen die Wange hinunter
      const side = i % 2, c = mama.cheeks[side]; c.getWorldPosition(wp); const p = (((u - 44.9) * 0.5 + Math.floor(i / 2) * 0.37 + side * 0.18) % 1);
      tr.visible = true; const fall = Math.max(0, p - 0.55); tr.position.set(wp.x, wp.y + 0.03 - p * 0.13 - fall * fall * 2.2, wp.z); const s = Math.min(1, p * 6) * (0.75 + 0.25 * side); tr.scale.set(0.017 * s, 0.024 * s * (1 + fall * 2), 0.017 * s);
    });
    // --- Schmetterling: flattert über den Blumen, lockt Pünktchen im Kreis, setzt sich auf die Nase, fliegt erschrocken weg
    const bf = fx.bf; bf.visible = u < 22.4; let flap = 24;
    if (u < 12.5) { const a = u * 1.3; bf.position.set(1.7 + Math.cos(a) * 0.5, 0.55 + Math.sin(u * 3) * 0.1, 0.9 + Math.sin(a * 1.3) * 0.35); bf.rotation.y = -a - Math.PI / 2; }
    else if (u < 17) { const a = ang + 0.75, k = sm(seg(u, 16.2, 17)); bf.position.set(cx + Math.cos(a) * 0.62, 0.5 + Math.sin(u * 3) * 0.1, cz + Math.sin(a) * 0.45); bf.rotation.y = -a - Math.PI / 2; kitz.head.getWorldPosition(wp); bf.position.lerp(wq.set(wp.x, wp.y + 0.1, wp.z), k * 0.9); }
    else { kitz.head.updateWorldMatrix(true, false); wp.set(0.3 * kitz.s * 1.25, 0.0, 0); kitz.head.localToWorld(wp); const away = Math.max(0, u - 20.15); bf.position.set(wp.x + away * 1.5, wp.y + 0.012 + away * (1.2 + away * 0.4), wp.z + away * 0.6); bf.rotation.y = -ka + Math.PI + away; flap = away ? 30 : 5; }
    // Flügel schlagen nach OBEN (vorher hingen sie nach unten: Der Falter stand kopf)
    fx.wings.forEach((w, k) => { w.rotation.x = (k ? -1 : 1) * (0.15 + Math.abs(Math.sin(u * flap)) * (flap < 10 ? 0.5 : 1.15)); });
    // --- Vögel fliegen auf, als der Boden bebt
    if (u > 20.2 && u < 25) fx.birds.forEach((b, i) => { b.visible = true; const k = u - 20.2 - i * 0.07; b.position.set(-9 + i * 0.9 + k * 2.4, 3.2 + Math.max(0, k) * 1.7 + (i % 3) * 0.3, -6.5 + (i % 4) * 0.7 - k * 0.5); b.rotation.y = 0.3; b.children.forEach((w, j) => { if (j) w.rotation.x = (j === 1 ? 1 : -1) * Math.sin(u * 19 + i) * 0.8; }); });
    // --- Baron Krawall: rollt auf dem Waldweg heran, lacht, legt das Gewehr an, schießt, fährt lachend davon
    let bx = -19, bmov = 0;
    if (u >= 17.3) { const k = 1 - Math.pow(1 - seg(u, 17.3, 20.3), 2); bx = lerp(-16.5, btx, k); bmov = k < 1 ? 1 : 0; } // rollt heran, während die Kamera noch an Pünktchens Nase hängt: Man hört ihn nur
    if (u >= 33.6) { const k = seg(u, 33.6, 37.6); bx = lerp(btx, 19, k * k); bmov = k > 0 && k < 1 ? 1 : 0; }
    const bang = Math.atan(-0.03);
    placeTank(btank, bx, trailZ(bx), bang, u, bmov); btank.root.visible = u >= 17.2 && u < 37.7; btank.root.updateMatrixWorld(true);
    btank.gunYaw.getWorldPosition(wp);
    const aimY = Math.atan2(kEnd[1] - wp.z, kEnd[0] - wp.x) - bang, aimP = -Math.atan2(wp.y + 0.2 - 0.35, Math.hypot(kEnd[0] - wp.x, kEnd[1] - wp.z));
    const grab = sm(seg(u, 27.9, 29.4)) * (1 - sm(seg(u, 32.4, 33.4))), rec = u >= SHOT_AT ? Math.exp(-(u - SHOT_AT) * 7) : 0;
    btank.gunYaw.rotation.y = -aimY * grab; btank.gun.rotation.z = lerp(0.35, aimP, grab) + rec * 0.16; btank.gun.position.x = -rec * 0.05;
    const laugh = (u > 24.9 && u < 27.6) || (u > 31.6 && u < 37.6) ? 1 : 0, talk = u > 27.6 && u < 29.3 ? 1 : 0;
    poseBaron(baron, u, { laugh, talk, lookY: -aimY * grab * 0.3 - (u < 27.9 ? 0.55 : 0), armZ: grab > 0.05 ? lerp(0.75, 1.5, grab) : undefined, armX: grab > 0.05 ? lerp(-0.3, 0.42, grab) : undefined });
    baron.g.rotation.y = -aimY * grab * 0.75; baron.g.rotation.z += -grab * 0.1;
    // Schuss: Mündungsblitz, Leuchtspur, Pulverdampf
    btank.muzzle.getWorldPosition(wp);
    if (u >= SHOT_AT && u < SHOT_AT + 0.11) { fx.flash.visible = true; fx.flash.position.copy(wp); fx.flash.scale.setScalar(0.9 + (u - SHOT_AT) * 5); fx.flash.material.rotation = u * 40; fx.flashL.position.copy(wp); fx.flashL.intensity = 26; }
    if (u >= SHOT_AT && u < SHOT_AT + 0.07) { const tr = fx.tracer; tr.visible = true; wq.set(kEnd[0], 0.42, kEnd[1]); const len = wp.distanceTo(wq); tr.position.copy(wp).lerp(wq, 0.5); tr.scale.set(0.012, len, 0.012); tr.quaternion.setFromUnitVectors(V(0, 1, 0), wq.clone().sub(wp).normalize()); }
    for (let i = 0; i < 5; i++) { const k = seg(u, SHOT_AT + i * 0.04, SHOT_AT + 1.3 + i * 0.1); if (k > 0 && k < 1) puff(16 + i, wp.x + k * 0.5 + Math.sin(i * 2) * 0.05, wp.y + 0.02, wp.z + Math.cos(i * 3) * 0.06, k, 0.55, 0.6, 0xe8e4dc); }
    for (let i = 0; i < 4; i++) { const k = seg(u, SHOT_AT + 0.05 + i * 0.03, SHOT_AT + 1.2 + i * 0.05); if (k > 0 && k < 1) puff(21 + i, kEnd[0] + Math.sin(i * 2.1) * 0.22, 0.15, kEnd[1] + Math.cos(i * 1.7) * 0.2, k, 0.45, 0.5, 0xd8d0b8); }
    if (btank.root.visible) bossSmoke(u, bmov, u > 20.3 && u < 33.6);
    const w = u < LIE_AT ? u : u < LIE_AT + LIE_LEN ? LIE_AT - 0.001 : u - LIE_LEN; // Uhr der Mäuse: steht still, während Mama sich hinlegt
    // --- Blechpanzer der Mäuse: stehen hinter dem Busch am Versteck; Luke springt auf, Mäuse hüpfen hinein, dann dem Baron hinterher
    const hatchAt = [53.7, 54.15], jumpAt = [54.2, 54.65], tw = new T.Vector3();
    const R0 = [[57.7, PLAN.park[0][0], PLAN.park[0][1]], [59.1, 6.35, -3.2], [60.3, 8.0, -1.8], [61.6, 11.5, -1.55], [63.8, 19, -1.75]], R1 = [[58.0, PLAN.park[1][0], PLAN.park[1][1]], [59.5, 6.55, -3.9], [60.8, 8.1, -2.5], [62.0, 11, -2.25], [64.4, 19, -2.45]];
    mtanks.forEach((tk, i) => {
      const r = route(i ? R1 : R0, w), a = r.mov ? r.a : w >= 60 ? 0 : 0.68;
      placeTank(tk, r.x, r.z, a, w, r.mov); tk.root.visible = w >= 36.2;
      if (!r.mov) tk.key.rotation.x = w * (w > 56.4 ? 10 : 0.6); // Aufziehschlüssel dreht schneller, kurz bevor es losgeht
      const ho = sm(seg(w, hatchAt[i], hatchAt[i] + 0.3));
      tk.hatch.rotation.z = ho * 1.95 + (ho > 0 && ho < 1 ? Math.sin(ho * 9) * 0.08 : 0);
      if (r.mov) for (let j = 0; j < 3; j++) { const k = ((w * 2 + j * 0.33 + i * 0.2) % 1); puff(26 + i * 3 + j, r.x - Math.cos(a) * (0.3 + k * 0.35), 0.06, r.z - Math.sin(a) * (0.3 + k * 0.35), k, 0.22, 0.5, 0xcbb894); }
      tk.root.updateMatrixWorld(true);
    });
    // --- Krümel und Flocke: ducken sich hinter den Felsen, tauchen nach dem Schuss auf, werden wütend, rennen zu ihren Panzern
    const RK = [world.rocks[1], world.rocks[0]]; // Krümel hinter dem kleinen rechten Felsen, Flocke hinter dem großen linken
    const HS = [[RK[0].position.x + 0.03, RK[0].position.z - 0.22], [RK[1].position.x - 0.02, RK[1].position.z - 0.28]];
    const topY = [RK[0].userData.h, RK[1].userData.h], faceK = Math.atan2(kEnd[1] - PLAN.hide[1], kEnd[0] - PLAN.hide[0]);
    mice.forEach((m, i) => {
      const tk = mtanks[i]; tk.tur.getWorldPosition(tw);
      const rimY = tw.y + tk.rimY * tk.sc, floorY = tw.y + tk.floorY * tk.sc, seatY = rimY - 0.088;
      const side = [tw.x - 0.02, tw.z + 0.36]; // Absprungpunkt neben dem Panzer (zur Kamera hin)
      const peekAt = 36.7 + i * 0.7, peekY = topY[i] - (i ? 0.172 : 0.115), upAt = 47.7 + i * 0.45, runAt = 52.0 + i * 0.4;
      let x = HS[i][0], z = HS[i][1], a = faceK, y = -0.3, run = 0, crouch = 0, inside = false, o = { ph: i * 1.3 };
      m.root.visible = w >= 36.4;
      // 1) vorsichtig hervorgucken: erst die Ohren, dann die Augen
      const pk = sm(seg(w, peekAt, peekAt + 1.1)); y = lerp(-0.12, peekY, pk) - (w > 40.6 && w < 41.4 ? Math.sin(seg(w, 40.6, 41.4) * Math.PI) * 0.05 : 0);
      o.scared = pk; o.cover = i === 0 && w > 38.6 && w < 47.3; o.sad = w > 41.5 && w < 47.5; o.earsBack = w < 41.5 ? 0.35 * pk : 0;
      o.lookY = w > 39.4 && w < 40.5 ? (i ? 0.9 : -0.9) * sm(Math.min(seg(w, 39.4, 39.7), 1 - seg(w, 40.2, 40.5))) : 0;
      // 2) hinauf auf den Felsen: jetzt reicht es!
      const uk = seg(w, upAt, upAt + 0.5);
      if (uk > 0) { y = lerp(peekY, topY[i] - 0.012, uk) + Math.sin(uk * Math.PI) * 0.12; z = lerp(HS[i][1], RK[i].position.z - 0.02, sm(uk)); o = { ph: i * 1.3, angry: true, fists: w > upAt + 0.6 && w < 50.6, nod: w > 50.7 && w < 51.7 };
        o.lookY = w > 49.6 && w < 50.7 ? (i ? 0.9 : -0.9) * sm(Math.min(seg(w, 49.6, 49.9), 1 - seg(w, 50.4, 50.7))) : 0; }
      // 3) hinunter und zum eigenen Panzer rennen – um Busch und Nachbarpanzer herum
      const r1 = seg(w, runAt, runAt + 0.35), L = i ? [RK[1].position.x + 0.12, RK[1].position.z - 0.42] : [RK[0].position.x + 0.3, RK[0].position.z - 0.32], t0 = runAt + 0.35;
      const way = i ? [[t0, L[0], L[1]], [t0 + 0.5, 3.95, -4.7], [t0 + 0.85, 4.4, -5.08], [t0 + 1.35, side[0], side[1]]] : [[t0, L[0], L[1]], [t0 + 0.5, 4.3, -4.12], [t0 + 1.1, side[0], side[1]]], tEnd = way[way.length - 1][0];
      if (r1 > 0) { x = lerp(HS[i][0], L[0], r1); z = lerp(RK[i].position.z - 0.02, L[1], r1); y = lerp(topY[i] - 0.012, 0, r1) + Math.sin(r1 * Math.PI) * 0.1; a = Math.atan2(L[1] - z, L[0] - x) || faceK; o = { ph: i, angry: true, armsUp: r1 < 1 };
        if (w > t0) { const rr = route(way, w); x = rr.x; z = rr.z; y = 0; a = rr.a; run = rr.mov; o = { ph: i, angry: true, run }; } }
      const look = Math.atan2(tw.z - side[1], tw.x - side[0]);
      if (w >= tEnd) a = mixA(a, look, sm(seg(w, tEnd, tEnd + 0.2)));
      if (w > jumpAt[i] - 0.25 && w < jumpAt[i]) crouch = sm(seg(w, jumpAt[i] - 0.25, jumpAt[i] - 0.05));
      // 4) Sprung im hohen Bogen durch die offene Luke – unterhalb des Lukenbodens wird die Figur abgeschnitten
      const jk = seg(w, jumpAt[i], jumpAt[i] + 0.6);
      if (jk > 0) { const hz = sm(Math.min(1, jk * 1.3)); x = lerp(side[0], tw.x, hz); z = lerp(side[1], tw.z, hz); y = lerp(0, seatY - 0.1, jk) + 4 * 0.42 * jk * (1 - jk); a = mixA(look, tk.root.rotation.y * -1, sm(jk)); o = { ph: i, angry: true, armsUp: true, earsBack: jk > 0.6 ? 1 : 0, lookUp: jk > 0.6 ? 0.5 : 0 }; if (hz >= 1) m.clip.constant = -floorY; }
      if (jk >= 1) { // drin: kurz verschwunden, dann taucht der Kopf auf
        const pop = sm(seg(w, jumpAt[i] + 0.75, jumpAt[i] + 1.1)); inside = true; m.clip.constant = -floorY;
        x = tw.x; z = tw.z; y = seatY - 0.1 + pop * 0.1 + (pop > 0 && pop < 1 ? Math.sin(pop * Math.PI) * 0.025 : 0); a = -tk.root.rotation.y;
        o = { ph: i, angry: true, hold: pop >= 1 && !(i === 0 && w > 56.4 && w < 57.5), earsBack: 1 - pop, wave: i === 0 && w > 56.4 && w < 57.5, nod: w > 56.0 && w < 56.4 };
        o.lookY = w > 55.6 && w < 56.4 ? (i ? 0.8 : -0.8) * sm(Math.min(seg(w, 55.6, 55.9), 1 - seg(w, 56.1, 56.4))) : 0;
      }
      m.root.position.set(x, y, z); m.root.rotation.y = -a;
      poseMouse(m, u, o);
      m.body.scale.y = 1 - crouch * 0.18;
    });
    dustMove(u, true);
    camShot(INTRO_SHOTS, u);
  }

  const deerOf = (i) => i < 2;
  function outro(t) {
    setLight(true); hideFx(); world.mice.forEach((m) => { m.clip.constant = 100; });
    const { mama, kitz, mice, mtanks, btank, baron } = world;
    // Baron sitzt im Matsch neben seinem kaputten Panzer und heult
    world.mud.visible = true; world.mud.position.y = 0.02; world.mud.renderOrder = 3;
    placeTank(btank, -3.4, -2.2, 0.5, t, 0); btank.tur.rotation.y = 0.9; btank.root.rotation.z = 0.12;
    if (baron.g.parent !== scene) scene.add(baron.g);
    baron.g.scale.setScalar(1); baron.g.position.set(-1.6, -0.05, -0.9); baron.g.rotation.y = -0.4;
    poseBaron(baron, t, { talk: 1, armZ: 2.6 + Math.sin(t * 7) * 0.2, armX: -0.3 }); baron.arm2.rotation.set(0.3, 0, 2.6 + Math.cos(t * 7) * 0.2); baron.head.rotation.z = Math.sin(t * 9) * 0.08 - 0.15;
    for (let i = 0; i < 6; i++) { const k = ((t * 0.5 + i / 6) % 1); puff(i, -3.6 + Math.sin(i) * 0.4, 1.3, -2.2, k, 1.6, 0.6); }
    world.fx.tears.slice(0, 2).forEach((tr, k) => { tr.visible = t < 9.5; tr.scale.set(0.03, 0.045, 0.03); const u = ((t + k * 0.4) % 0.8) / 0.8, hp = new T.Vector3(); baron.head.getWorldPosition(hp); tr.position.set(hp.x + 0.1, hp.y - u * 0.4, hp.z + (k ? 0.08 : -0.08)); });
    mtanks.forEach((tk, i) => { placeTank(tk, 2.2 + i * 0.88, 1.6 - i * 0.5, Math.PI + 0.4, t, 0); tk.hatch.rotation.z = t > 9.5 ? 1.95 : 0; });
    dustMove(t);
    kitz.neck.rotation.z = 0; kitz.body.rotation.z = 0; mama.body.rotation.z = 0;
    if (t < 9.5) { // Pünktchen ist schon im Krankenhaus
      kitz.root.visible = mama.root.visible = false; mice.forEach((m) => { m.root.visible = false; });
    } else if (t < 16) { // Waldkrankenhaus: Pünktchen liegt mit Verband im Bettchen, Mama und die Mäuse passen auf
      const u = t - 9.5;
      world.hosp.visible = world.bed.visible = true;
      kitz.band.visible = true; poseDeer(kitz, t, 0, 0, { down: 1, roll: 0, closed: u < 3 ? 1 : undefined }); // erst schläft sie, dann macht sie die Augen auf
      kitz.root.position.set(-5.4, 0.345, 2.5); kitz.root.rotation.y = 0.75 + Math.PI; // liegt, Kopf auf dem Kissen
      if (u >= 3) { kitz.neck.rotation.z = -0.5 + Math.sin(t * 1.5) * 0.05; kitz.head.rotation.z = 0.25; }
      mama.root.position.set(-6.5, 0, 3.1); mama.root.rotation.y = 0.45; poseDeer(mama, t, 0, 0.45 + 0.08 * Math.sin(t * 1.2), {});
      mice.forEach((m, i) => { m.root.position.set(-4.75 + i * 0.22, 0, 2.3 + i * 0.3); m.root.scale.setScalar(1.3); m.root.rotation.y = -Math.atan2(2.5 - m.root.position.z, -5.4 - m.root.position.x); poseMouse(m, t, { ph: i, wave: u > 3.5 && i === 1, nod: u > 3.5 && i === 0 }); });
      world.hearts.forEach((h, k) => { const q = ((u * 0.45 + k / 6) % 1); h.visible = u > 3; h.position.set(-5.4 + Math.sin(k * 2 + u) * 0.25, 0.7 + q * 1.1, 2.5 + Math.cos(k * 3) * 0.2); h.material.opacity = Math.sin(q * Math.PI); });
    } else if (t < 22) { // ein paar Tage später: wieder gesund, Mäuse steigen aus und winken
      const tc = t - 6.5;
      kitz.band.visible = true;
      const hop = Math.abs(Math.sin(t * 4)) * 0.1;
      kitz.root.position.set(0.9, hop, 0.9); kitz.root.rotation.y = -0.4; poseDeer(kitz, t, 0, 0, { hop: (t * 4 / Math.PI) % 1, lift: hop });
      mama.root.position.set(0.15, 0, 1.45); mama.root.rotation.y = 0.2; poseDeer(mama, t, 0, 0.15 + 0.15 * Math.sin(t), {});
      mice.forEach((m, i) => {
        const out = seg(tc, 9.8 + i * 0.3, 10.5 + i * 0.3), tk = mtanks[i];
        tk.root.updateMatrixWorld(true); const hp = new T.Vector3(); tk.tur.getWorldPosition(hp); const y0 = hp.y + tk.rimY * tk.sc - 0.088;
        const x = lerp(hp.x, 1.55 + i * 0.3, out), z = lerp(hp.z, 1.4 - i * 0.6, out), y = out < 1 ? lerp(y0, 0, out) + 4 * 0.32 * out * (1 - out) : 0;
        m.root.visible = true; m.root.position.set(x, y, z); m.root.rotation.y = -Math.atan2(4 - z, 0.5 - x);
        poseMouse(m, t, { ph: i, wave: tc > 11, run: out > 0 && out < 1 ? 1 : 0 });
      });
      kitz.neck.rotation.z = tc > 12 && tc < 14 ? -0.6 : 0;
    } else { // Tanzfest: alle hüpfen im Kreis, Konfetti, bunte Lichter
      const u = t - 22, cx = 0, cz = 2.6, beat = Math.abs(Math.sin(u * Math.PI * 2.1));
      const dancers = [mama, kitz, mice[0], mice[1]];
      dancers.forEach((d, i) => {
        const a = u * 0.55 + i * Math.PI / 2, R = i === 0 ? 1.15 : 0.95;
        if (!deerOf(i)) d.root.scale.setScalar(1.7);
        const x = cx + Math.cos(a) * R, z = cz + Math.sin(a) * R * 0.75;
        const deer = i < 2, j = deer ? beat * (i === 1 ? 0.18 : 0.08) : Math.abs(Math.sin(u * Math.PI * 2.1 + i)) * 0.12;
        d.root.position.set(x, j, z);
        if (deer) { d.root.rotation.y = -(a + Math.PI / 2); poseDeer(d, t, 0, 0, { hop: (u * 2.1) % 1, lift: j, look: Math.sin(u * 6.6 + i) * 0.25 }); d.body.rotation.z = Math.sin(u * 6.6 + i) * 0.08; if (i === 1) d.band.visible = false; }
        else { d.root.rotation.y = u * (i === 2 ? 5 : -5); poseMouse(d, t, { ph: i, cheer: true, nod: true }); }
      });
      world.nearTrees.forEach((tr) => { tr.visible = false; });
      world.confetti.visible = true; const mm = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), one = V(1, 1, 1);
      world.confData.forEach((c, i) => { const y = 3.6 - ((c.y + u * c.sp) % 3.8); e.set(c.r + u * c.w, c.r * 2 + u * c.w * 0.7, 0); q.setFromEuler(e); mm.compose(V(cx + c.x + Math.sin(u * 2 + c.r) * 0.2, y, cz + c.z), q, one); world.confetti.setMatrixAt(i, mm); });
      world.confetti.instanceMatrix.needsUpdate = true;
      world.party.forEach((l, k) => { const a = u * 1.6 + k * 2.1; l.color.set([0xff4f9a, 0x4fc3ff, 0xffd34d][k]); l.distance = 7; l.position.set(cx + Math.cos(a) * 2, 1.6, cz + Math.sin(a) * 1.4); l.intensity = 5 + 3 * Math.sin(u * 7 + k * 2); });
    }
    camShot(OUTRO_SHOTS, t);
  }

  function resetBaron() { const { btank, baron } = world; if (baron.g.parent !== btank.cup) btank.cup.add(baron.g); baron.g.position.set(0, 0.085, 0); baron.g.scale.setScalar(0.62); baron.g.rotation.set(0, 0, 0); btank.root.rotation.z = 0; }
  function pose(which, t, v) {
    world.mtanks.forEach((tk) => { tk.root.rotation.x = tk.root.rotation.z = 0; tk.root.position.y = 0; });
    if (which === 'outro') outro(t); else if (which === 'cliff') { resetBaron(); cliff(t, v); } else { resetBaron(); intro(t); }
    if (which !== 'cliff' || !world.orte[v]) world.forest.visible = true;
    for (const k in world.orte) if (which !== 'cliff' || k !== v) world.orte[k].g.visible = false;
    if (world.deco) world.deco.visible = which !== 'cliff';
    sway(t);
  }
  // Auf- und Abblenden gehört zur Szene (im Spiel und im Szenen-Studio gleich): Helligkeit statt Durchsicht, damit nichts durchscheint
  function fadeK(which, t) { const S = window.TANK_STORY || {}, L = which === 'intro' ? S.INTRO_LEN || 70.5 : which === 'cliff' ? S.CLIFF_LEN || 10.2 : 1e9; return sm(clamp(Math.min(0.2 + t / 0.8, (L - t) / 0.9))); }
  function size(w, h) { const k = w + 'x' + h; if (k !== sizeKey) { sizeKey = k; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); } }
  const built = () => !!(R && world && world.done); // solange die Welt noch entsteht, wird nichts gezeichnet
  function render(which, t, colors, v) {
    if (!built()) return;
    const w = cvs.clientWidth || innerWidth || 1280, h = cvs.clientHeight || innerHeight || 720;
    // Läuft es zäh (unter ~42 Bildern pro Sekunde), rechnet die Szene stufenweise in kleinerer Auflösung: flüssig geht vor scharf
    const now = performance.now(), gap = now - lastDraw; lastDraw = now;
    if (gap < 250) { frames++; if (gap > 24) slow++; if (frames >= 40) { if (slow > 24 && resK > 0.5) resK = Math.max(0.5, resK * 0.8); frames = slow = 0; } }
    if (!envDone || !(world.waldOn || world.phOn)) ensureLook();
    R.setPixelRatio(Math.min(2, devicePixelRatio || 1) * resK); size(w, h);
    tint(colors);
    pose(which, t, v);
    R.render(scene, cam);
    const f = fadeK(which, t); if (cvs.dataset.f !== String(f)) { cvs.dataset.f = String(f); cvs.style.filter = f < 1 ? 'brightness(' + f.toFixed(3) + ')' : ''; }
  }
  // Vorbereiten in zwei Teilen, damit weder das Menü noch die Szene hakt:
  // lazy  = alles, was das Bild nicht anhält: auf Modelle und Texturen warten, Shader nebenher übersetzen (läuft im Menü mit).
  // voll  = dazu wird einmal ALLES gezeichnet, auch was gerade unsichtbar ist (Baron-Panzer, Krankenhaus, alle Orte der Zwischenszenen).
  //         Das lädt jede Geometrie und Textur auf die Grafikkarte – sonst lädt jede Figur bei ihrem ersten Auftritt nach und Bild und
  //         Filmmusik stocken. Dieser Teil blockiert kurz und gehört deshalb ins Schwarz vor einer Szene.
  let prepP = null, lazyP = null;
  const stat = api.stat = {};
  function everything(fn) {
    const hid = [], cull = [];
    scene.traverse((o) => { if (o.isLight) return; if (!o.visible) { hid.push(o); o.visible = true; } if (o.frustumCulled) { cull.push(o); o.frustumCulled = false; } });
    try { return fn(); } finally { hid.forEach((o) => { o.visible = false; }); cull.forEach((o) => { o.frustumCulled = true; }); }
  }
  // Shader in Scheiben übersetzen: je Material und Bauart ein Vertreter, je Bild nur wenige Millisekunden.
  // (R.compileAsync(scene) baut alle Shader-Texte in einem Stück – das hielt das Menü für einen Augenblick an.)
  const compiled = new Set();
  let compP = null;
  function compileSliced() {
    if (compP) return compP;
    const list = [];
    scene.traverse((o) => {
      if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite) || !o.material) return;
      const g = o.geometry, ms = Array.isArray(o.material) ? o.material : [o.material];
      const k = ms.map((m) => m.uuid).join('+') + '|' + (o.isInstancedMesh ? 'i' + (o.instanceColor ? 'c' : '') : '') + (o.isSkinnedMesh ? 's' : '') + (o.receiveShadow ? 'r' : '') + '|' + (g ? Object.keys(g.attributes).join(',') + (g.morphAttributes ? Object.keys(g.morphAttributes).join(',') : '') : '');
      if (!compiled.has(k)) { compiled.add(k); list.push(o); }
    });
    stat.compileObjs = (stat.compileObjs || 0) + list.length;
    compP = new Promise((res) => {
      let i = 0; const t1 = performance.now();
      const ready = () => { // warten, bis die Grafikkarte die Programme fertig hat (fragt nur ab, hält nichts an)
        let ok = true; try { ok = !R.info.programs || R.info.programs.every((p) => !p.isReady || p.isReady()); } catch (e) {}
        if (ok || performance.now() - t1 > 6000) { stat.compileWait = Math.round(performance.now() - t1); compP = null; res(true); } else setTimeout(ready, 40);
      };
      const tick = () => {
        const t0 = performance.now();
        try { while (i < list.length && performance.now() - t0 < 3) { const a = performance.now(); R.compile(list[i++], cam, scene); const ms = performance.now() - a; stat.compileSum = Math.round((stat.compileSumF = (stat.compileSumF || 0) + ms)); if (ms > (stat.sliceMaxF || 0)) { stat.sliceMaxF = ms; stat.sliceMax = Math.round(ms); } } } catch (e) { i = list.length; }
        if (i < list.length) { let ran = false; const go = () => { if (!ran) { ran = true; tick(); } }; requestAnimationFrame(go); setTimeout(go, 120); } else ready();
      };
      tick();
    });
    return compP;
  }
  const nextFrame = () => new Promise((res) => { let ran = false; const go = () => { if (!ran) { ran = true; res(); } }; requestAnimationFrame(go); setTimeout(go, 120); });
  function prepare(colors, lazy) {
    if (!R || !world || !world.done) return Promise.resolve(false);
    const first = () => { ensureEnv(); R.setPixelRatio(Math.min(2, devicePixelRatio || 1)); size(innerWidth || 1280, innerHeight || 720); tint(colors); resetBaron(); intro(0.5); };
    if (!lazyP) {
      const late = new Promise((res) => setTimeout(res, 3500)), t0 = performance.now();
      lazyP = Promise.race([api.ready(), late]).catch(() => {})
        .then(() => { stat.assets = Math.round(performance.now() - t0); const t1 = performance.now(); ensureEnv(); stat.env = Math.round(performance.now() - t1); return nextFrame(); })
        .then(() => { const t1 = performance.now(); first(); stat.first = Math.round(performance.now() - t1); return nextFrame(); })
        .then(() => compileSliced()).catch(() => {});
    }
    if (lazy) return lazyP.then(() => true);
    // voll: im Schwarz lohnt es, länger auf Modelle und Texturen zu warten – was erst später ankommt, würde mitten in der Szene nachladen
    if (!prepP) prepP = Promise.race([api.ready(), new Promise((res) => setTimeout(res, 8000))]).catch(() => {}).then(() => lazyP).then(() => { while (step()); const t1 = performance.now();
      try { ensureLook(); first(); everything(() => R.render(scene, cam));
        // dieselben Dinge noch im Abendlicht und an jedem Ort der Zwischenszenen: Nebel und Himmel wechseln dort, das sind eigene Shader-Fassungen
        pose('outro', 0.5); R.render(scene, cam);
        for (const k in world.orte) { pose('cliff', 0.5, k); R.render(scene, cam); }
        first(); pose('intro', 0.5); R.render(scene, cam);
      } catch (e) { console.error(e); }
      stat.render = Math.round(performance.now() - t1); return true; });
    return prepP;
  }
  function warm(colors) {
    if (!built()) return;
    R.setPixelRatio(Math.min(2, devicePixelRatio || 1)); size(innerWidth || 1280, innerHeight || 720); tint(colors);
    ensureLook(); resetBaron(); intro(0.5); try { R.compile(scene, cam); } catch (e) {} R.render(scene, cam);
  }

  // Für das Szenen-Studio: Was steckt ineinander? Figuren und Fahrzeuge untereinander (Hüllquader, leicht verkleinert)
  // und gegen alles, was fest steht: Bäume, Felsen, Pilze, Busch (Kreise am Boden).
  function overlaps(which, t, v) {
    if (!built()) return [];
    pose(which, t, v);
    scene.updateMatrixWorld(true);
    const { mice, mtanks, btank, mama, kitz } = world, out = [];
    const box = (o, sh) => { const b = new T.Box3().setFromObject(o); b.expandByScalar(-(sh || 0.012)); return b; };
    const vis = (o) => { let p = o; while (p) { if (!p.visible) return false; p = p.parent; } return true; };
    const items = [['Krümel', mice[0].root, 0.02, 0.05], ['Flocke', mice[1].root, 0.02, 0.05], ['Panzer Krümel', mtanks[0].root, 0, 0.2], ['Panzer Flocke', mtanks[1].root, 0, 0.2], ['Baron-Panzer', btank.root, 0.05, 1.3], ['Mama Reh', mama.root, 0.04, 0.3], ['Pünktchen', kitz.root, 0.03, 0.2]];
    const tw = new T.Vector3();
    for (let a = 0; a < items.length; a++) for (let b = a + 1; b < items.length; b++) {
      const A = items[a], B = items[b]; if (!vis(A[1]) || !vis(B[1])) continue;
      if (!box(A[1], A[2]).intersectsBox(box(B[1], B[2]))) continue;
      if (a < 2 && (b === a + 2)) { mtanks[a].tur.getWorldPosition(tw); const p = A[1].position; if (Math.hypot(p.x - tw.x, p.z - tw.z) < 0.45) continue; } // Maus steigt gerade ein oder sitzt in ihrer Luke
      out.push(A[0] + ' ↔ ' + B[0]);
    }
    // feste Hindernisse
    const obst = [], ort = which === 'cliff' && world.orte[v];
    if (ort) (ort.obst ? ort.obst(t) : []).forEach((o) => obst.push(o));
    else {
    world.trees.forEach((tr) => { if (vis(tr) && !tr.userData.far) obst.push(['Baum', tr.position.x, tr.position.z, 0.3]); });
    world.stones.forEach((s) => obst.push(['Stein', s.position.x, s.position.z, s.userData.r * 0.8]));
    if (vis(world.hide)) { world.rocks.forEach((g) => obst.push(['Fels am Versteck', g.position.x, g.position.z, g.userData.r * 0.75])); }
    world.shrooms.forEach((g) => obst.push(['Pilz', g.position.x, g.position.z, g.userData.r * 0.6]));
    obst.push(['Busch', world.bush.position.x, world.bush.position.z, 0.45]);
    }
    items.forEach((A) => { if (!vis(A[1])) return; const p = A[1].position; if (!ort && (p.y > 0.08 || p.y < -0.05)) return; // springt gerade oder duckt sich hinter den Felsen
      const ry = A[1].rotation.y, pts = A[0] === 'Baron-Panzer' ? [[p.x + 0.95 * Math.cos(ry), p.z - 0.95 * Math.sin(ry)], [p.x - 0.95 * Math.cos(ry), p.z + 0.95 * Math.sin(ry)]] : [[p.x, p.z]];
      for (const o of obst) if (pts.some((q) => Math.hypot(q[0] - o[1], q[1] - o[2]) < o[3] + A[3])) { out.push(A[0] + ' ↔ ' + o[0]); break; } });
    return out;
  }
  function still(which, t, w, h, colors, v) {
    if (!built()) return null;
    ensureLook();
    R.setPixelRatio(1); size(w, h); tint(colors);
    pose(which, t, v);
    R.render(scene, cam);
    const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(R.domElement, 0, 0, w, h);
    sizeKey = ''; return c;
  }
})();
