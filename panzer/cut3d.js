// Blechpanzer – Zwischensequenzen in 3D (Three.js), Teil 5: Bühne, Regie und Schnittstelle
// Figuren und Fahrzeuge sind selbst modelliert (cut3d-figs.js, cut3d-tanks.js); Bäume, Büsche, Farne und Felsen stammen aus
// Quaternius „Stylized Nature MegaKit“ (CC0), Himmel und Bodentexturen von Poly Haven (CC0) – siehe models/LIZENZ.md und tex/LIZENZ.md.
// API: Cut3D.ok · Cut3D.init(canvas) · Cut3D.render('intro'|'outro'|'cliff', t, colors, v) · Cut3D.still(which, t, w, h, colors, v) -> Canvas
//      Cut3D.ready() -> Promise · Cut3D.overlaps(which, t, v) -> [Text] (Kollisionssuche fürs Szenen-Studio)
(() => {
  const C3 = window.C3 || {}, T = window.THREE;
  let wald = null, waldP = null;
  const HERE = ((document.currentScript && document.currentScript.src) || location.href).replace(/[^/]*$/, '');
  const api = { ok: false, init, render, still, warm, overlaps, ready: () => Promise.all([waldP || Promise.resolve(false), C3.texReady ? C3.texReady() : 0]).then((r) => r[0]), get wald() { return !!(world && world.waldOn); }, info: () => (R ? { calls: R.info.render.calls, tris: R.info.render.triangles } : null) };
  window.Cut3D = api;
  if (!T || !C3.ok || !C3.makeMouse || !C3.makeTank || !C3.makeSky) return;
  try { const c = document.createElement('canvas'); if (!(c.getContext('webgl2') || c.getContext('webgl'))) return; } catch (e) { return; }
  api.ok = true;
  const { clamp, seg, sm, lerp, V, rnd, mixA, mat, shiny, glowMat, mesh, SPH, SPH_LO, CYL, CONE, rbox, blob, glowTex, makeDeer, poseDeer, deerLids, makeMouse, poseMouse, makeBaron, poseBaron, makeTank, makeBoss, placeTank, PLAN } = C3;
  const trailZ = PLAN.trailZ;

  // ---------- Welt ----------
  let R, scene, cam, sun, hemi, sky, world = null, cvs = null, sizeKey = '', resK = 1, lastDraw = 0, frames = 0, slow = 0;
  function init(canvas) {
    if (R && cvs === canvas) return true;
    cvs = canvas;
    try {
      R = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: false });
      R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.05; R.outputColorSpace = T.SRGBColorSpace; R.localClippingEnabled = true;
      build();
    } catch (e) { console.warn('3D-Szene nicht verfügbar', e); api.ok = false; return false; }
    return true;
  }
  function build() {
    C3.setSeed(5); C3.setRd(9);
    scene = new T.Scene();
    cam = new T.PerspectiveCamera(42, 16 / 9, 0.02, 400);
    const pm = new T.PMREMGenerator(R); scene.environment = pm.fromScene(new T.RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.35;
    scene.fog = new T.Fog(0xcfe3f0, 14, 55);
    sky = C3.makeSky(scene);
    hemi = new T.HemisphereLight(0xcfe4ff, 0x4f6a2a, 1.1); scene.add(hemi);
    sun = new T.DirectionalLight(0xfff0d0, 3.0); sun.position.set(9, 14, 7); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = -13; sc.right = 13; sc.top = 12; sc.bottom = -12; sc.near = 1; sc.far = 50; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.radius = 3;
    scene.add(sun); scene.add(sun.target);
    world = {};
    Object.assign(world, C3.makeGround(scene));
    world.grass = C3.makeGrass(scene, false); world.grassFar = C3.makeGrass(scene, true);
    world.flowers = C3.makeFlowers(scene);
    world.fx = C3.makeFx(scene);
    const cc = new T.Color();
    // Bäume (bis die Modelle geladen sind: einfache Platzhalter). Der Waldweg bleibt frei.
    const bark = mat(0x5a3d26, 0.95), nearTrees = [], riverTrees = [], backTrees = [], trees = [], stones = [];
    const clear = (x, z) => { const d = z - trailZ(x); return Math.abs(d) < 2.5 ? trailZ(x) + (d < 0 ? -1 : 1) * (2.5 + rnd() * 1.2) : z; };
    for (let i = 0; i < 70; i++) {
      const a = (i / 70) * 6.283 + rnd() * 0.08, r = 9 + rnd() * 16, x = Math.cos(a) * r, z = clear(x, Math.sin(a) * r * 0.85 - 3);
      if (z > 3.4 && Math.abs(x) < 9.5) continue; // Blick der Kamera frei lassen
      const h = 2.4 + rnd() * 2.6, tr = new T.Group(); tr.position.set(x, 0, z); scene.add(tr);
      mesh(new T.CylinderGeometry(0.12, 0.22, h, 10), bark, tr, 0, h / 2, 0);
      const leaf = new T.MeshStandardMaterial({ color: new T.Color().setHSL(0.24 + rnd() * 0.08, 0.5, 0.2 + rnd() * 0.1), roughness: 0.85 });
      for (let k = 0; k < 4; k++) mesh(blob(1, 3, 0.18, rnd() * 10), leaf, tr, (rnd() - 0.5) * 1.2, h + (rnd() - 0.2) * 1.0, (rnd() - 0.5) * 1.2, 0.9 + rnd() * 0.7, 0.8 + rnd() * 0.5, 0.9 + rnd() * 0.7);
      tr.userData = { h, ph: i * 1.7 }; trees.push(tr);
      if (z < -6.5 && Math.abs(x) < 13) backTrees.push(tr); // verdecken in den Cliffhangern Berge, Burg und Fluss
      if (z > 3 && z < 8 && Math.abs(x) < 5) nearTrees.push(tr); // stehen beim Tanzfest der Kamera im Weg
      if (z > -13.5 && z < -8.5 && Math.abs(x) < 16) riverTrees.push(tr); // stünden im Fluss (Cliffhanger)
    }
    for (let i = 0; i < 60; i++) { // ferne Bäume
      const a = (i / 60) * 6.283, r = 27 + rnd() * 10, x = Math.cos(a) * r, z = clear(x, Math.sin(a) * r * 0.85 - 3), h = 3 + rnd() * 3, tr = new T.Group(); tr.position.set(x, 0, z); scene.add(tr);
      mesh(new T.CylinderGeometry(0.15, 0.25, h, 8), bark, tr, 0, h / 2, 0);
      const leaf = new T.MeshStandardMaterial({ color: new T.Color().setHSL(0.25 + rnd() * 0.06, 0.45, 0.22), roughness: 0.9 });
      for (let k = 0; k < 2; k++) mesh(blob(1.4, 2, 0.15, rnd() * 10), leaf, tr, (rnd() - 0.5), h + k * 0.8, (rnd() - 0.5), 1.1, 1, 1.1);
      tr.userData = { h, far: true, ph: i * 2.3 }; trees.push(tr);
      if (z > -13.5 && z < -8.5 && Math.abs(x) < 16) riverTrees.push(tr);
    }
    // Steine am Rand der Lichtung
    const free = (x, z, r) => !PLAN.onTrail(x, z, 1.5 + r) && !PLAN.ramp(x, z) && !PLAN.keep.some((k) => Math.hypot(x - k[0], z - k[1]) < k[2] + r);
    for (let i = 0; i < 26; i++) { const a = rnd() * 6.283, r = 5.2 + rnd() * 5.5, x = Math.cos(a) * r, z = Math.sin(a) * r * 0.7 - 1, sr = 0.22 + rnd() * 0.3; if (z > 2.6 || !free(x, z, sr)) continue; const st = mesh(blob(sr, 2, 0.25, rnd() * 9), mat(0x8a8a84, 0.9), scene, x, 0.05, z, 1, 0.6, 1); st.userData = { r: sr }; stones.push(st); }
    // Versteck der Mäuse hinten rechts: zwei Felsen, Fliegenpilze, Farn – dahinter parken die Blechpanzer hinter einem Busch
    const H = PLAN.hide, hide = world.hide = new T.Group(); scene.add(hide);
    world.rocks = [[H[0] - 0.24, H[1] + 0.13, 0.25, 0.3], [H[0] + 0.25, H[1] + 0.08, 0.19, 0.2]].map(([x, z, r, h], i) => { const g = new T.Group(); g.position.set(x, 0, z); g.userData = { r, h }; hide.add(g); mesh(blob(r, 2, 0.2, 3 + i * 4), mat(0x8a8a84, 0.9), g, 0, h * 0.42, 0, 1, h / r * 0.62, 0.8); return g; });
    world.shrooms = [[H[0] - 0.62, H[1] + 0.32, 0.72, 0.15], [H[0] + 0.66, H[1] + 0.3, 0.5, 0.9], [H[0] + 0.02, H[1] + 0.42, 0.34, 0.4], [H[0] - 0.86, H[1] - 0.05, 0.4, 0.0], [-2.6, 1.9, 0.85, 0.2], [-2.95, 2.25, 0.5, 0.8], [-2.3, 2.3, 0.32, 0], [-5.6, -3.9, 0.7, 0.6], [6.9, 0.9, 0.6, 0.3], [7.2, 1.25, 0.36, 0.9]].map(([x, z, s, fl]) => C3.mushroom(scene, x, z, s, { flat: fl }));
    const bush = new T.Group(); bush.position.set(4.45, 0, -3.3); scene.add(bush);
    mesh(blob(0.6, 3, 0.15, 3), mat(0x2f5a24, 0.85), bush, 0, 0.42, 0, 1.2, 0.8, 0.9);
    Object.assign(world, { nearTrees, riverTrees, backTrees, trees, stones, bush });

    // Figuren
    world.mama = makeDeer(1.0, false); scene.add(world.mama.root);
    world.kitz = makeDeer(0.62, true); scene.add(world.kitz.root);
    world.mice = [makeMouse(0xc9c3c8, 0x2f6dff, 'kruemel'), makeMouse(0xd8b08a, 0xff4f9a, 'flocke')];
    world.mice.forEach((m) => { scene.add(m.root); m.clip = new T.Plane(V(0, 1, 0), 100); m.mats.forEach((mt) => { mt.clippingPlanes = [m.clip]; mt.clipShadows = true; }); });
    world.mtanks = [makeTank(0x2f6dff, MSC, { num: '1' }), makeTank(0xff4f9a, MSC, { num: '2' })];
    world.mtanks.forEach((t) => scene.add(t.root));
    world.btank = makeBoss(1.9); scene.add(world.btank.root);
    world.baron = makeBaron(); resetBaron();
    world.mud = mesh(new T.CircleGeometry(1, 32), new T.MeshPhysicalMaterial({ color: 0x3d2a18, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.3, envMapIntensity: 0.35 }), scene, -1.6, 0.012, -0.9, 1.3, 1.3, 1); world.mud.rotation.x = -Math.PI / 2;
    // Waldkrankenhaus (Outro): weißes Häuschen mit rotem Dach und rotem Kreuz, davor ein Bettchen
    const hosp = world.hosp = new T.Group(); hosp.position.set(-7.0, 0, 1.4); hosp.rotation.y = 1.0; scene.add(hosp);
    const white = mat(0xf4f1ea, 0.8), red = mat(0xd8352a, 0.6);
    mesh(new T.BoxGeometry(2.4, 1.5, 1.6), white, hosp, 0, 0.75, 0);
    const roofG = new T.CylinderGeometry(1.15, 1.15, 2.7, 3); roofG.rotateZ(Math.PI / 2); roofG.rotateX(-Math.PI / 2);
    mesh(roofG, red, hosp, 0, 1.9, 0, 1, 0.7, 0.92);
    mesh(new T.BoxGeometry(0.5, 0.9, 0.04), mat(0x6a8ab0, 0.5), hosp, 0, 0.45, 0.81); // Tür
    mesh(new T.SphereGeometry(0.035, 12, 8), mat(0xffd34d, 0.3, 0.6), hosp, 0.17, 0.45, 0.84);
    for (const wx of [-0.8, 0.8]) { mesh(new T.BoxGeometry(0.46, 0.42, 0.04), new T.MeshStandardMaterial({ color: 0xbfe4ff, roughness: 0.1, emissive: 0xffd9a0, emissiveIntensity: 0.35 }), hosp, wx, 0.85, 0.81); mesh(new T.BoxGeometry(0.5, 0.05, 0.06), white, hosp, wx, 0.62, 0.83); }
    mesh(new T.CylinderGeometry(0.26, 0.26, 0.04, 32), white, hosp, 0, 1.22, 0.82).rotation.x = Math.PI / 2;
    mesh(new T.BoxGeometry(0.32, 0.1, 0.03), red, hosp, 0, 1.22, 0.85); mesh(new T.BoxGeometry(0.1, 0.32, 0.03), red, hosp, 0, 1.22, 0.85); // rotes Kreuz
    const bed = world.bed = new T.Group(); bed.position.set(-5.4, 0, 2.5); bed.rotation.y = 0.75; scene.add(bed);
    for (const [lx, lz] of [[-0.45, -0.25], [0.45, -0.25], [-0.45, 0.25], [0.45, 0.25]]) mesh(new T.BoxGeometry(0.05, 0.28, 0.05), mat(0x8a6a4a), bed, lx, 0.14, lz);
    mesh(new T.BoxGeometry(1.0, 0.08, 0.6), mat(0x8a6a4a), bed, 0, 0.3, 0);
    mesh(rbox(0.96, 0.08, 0.56, 0.03), mat(0xffffff, 0.9), bed, 0, 0.35, 0);
    mesh(SPH, mat(0xffffff, 0.9), bed, -0.36, 0.43, 0, 0.14, 0.06, 0.2); // Kissen
    world.blanket = mesh(rbox(0.6, 0.06, 0.58, 0.03), mat(0x7ab8ff, 0.85), bed, 0.15, 0.4, 0);
    world.hosp.visible = bed.visible = false;
    // Herzchen über dem Bett
    const hc = document.createElement('canvas'); hc.width = hc.height = 64; const hx = hc.getContext('2d'); hx.fillStyle = '#ff6f9a'; hx.font = '56px sans-serif'; hx.textAlign = 'center'; hx.textBaseline = 'middle'; hx.fillText('♥', 32, 36);
    const heartT = new T.CanvasTexture(hc); heartT.colorSpace = T.SRGBColorSpace;
    world.hearts = Array.from({ length: 6 }, () => { const s = new T.Sprite(new T.SpriteMaterial({ map: heartT, transparent: true, depthWrite: false })); s.scale.setScalar(0.18); scene.add(s); return s; });
    // Konfetti und bunte Partylichter fürs Tanzfest
    const NC = 260; world.confetti = new T.InstancedMesh(new T.PlaneGeometry(0.04, 0.025), new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.5, emissive: 0x222222 }), NC);
    world.confData = Array.from({ length: NC }, (_, i) => { world.confetti.setColorAt(i, cc.set([0xff4f9a, 0xffd34d, 0x4fc3ff, 0x7dff8a, 0xb38cff, 0xff8a3d][i % 6])); return { x: (rnd() - 0.5) * 6, z: (rnd() - 0.5) * 4, y: rnd() * 4, sp: 0.4 + rnd() * 0.5, r: rnd() * 6, w: 2 + rnd() * 4 }; });
    world.confetti.castShadow = false; world.confetti.visible = false; scene.add(world.confetti);
    world.party = [0xff4f9a, 0x4fc3ff, 0xffd34d].map((c) => { const l = new T.PointLight(c, 0, 7, 1.4); scene.add(l); return l; });
    buildCliff();
    if (wald) applyWald(); else loadWald();
    // Spiegelungen aus dem echten Himmel, sobald er geladen ist
    C3.texReady().then(() => { try { const m = sky.userData.maps.tag; if (m.image) { scene.environment = pm.fromEquirectangular(m).texture; } } catch (e) {} });
  }
  const MSC = 0.42; // Größe der Mäusepanzer

  // ---------- Wald aus Modellen: eine kleine GLB mit Bäumen, Busch, Farn, Blumen und Felsen ----------
  // Die selbst gebauten Platzhalter bleiben stehen, bis die Datei geladen ist (und falls sie fehlt).
  function loadWald() {
    if (waldP) return waldP;
    if (!T.GLTFLoader) { waldP = Promise.resolve(false); return waldP; }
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
          wald = lib; if (world) { applyWald(); try { if (R && R.compileAsync) R.compileAsync(scene, cam).catch(() => {}); } catch (e) {} } // Shader im Hintergrund übersetzen, damit die Szene nicht stockt
          res(true);
        }, undefined, () => res(false));
      } catch (e) { res(false); }
    });
    return waldP;
  }
  function applyWald() {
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
    world.trees.forEach((tr, i) => {
      const d = tr.userData, pine = d.far ? i % 3 !== 0 : i % 5 < 2, nm = d.far ? (pine ? 'Pine_5' : 'CommonTree_5') : (pine ? NADEL : LAUB)[Math.floor(rd() * (pine ? NADEL : LAUB).length)];
      empty(tr); put(nm, tr, d.h + (d.far ? 2.4 : 1.7) + rd() * 0.8);
    });
    world.stones.forEach((st, i) => {
      st.visible = false; const g = new T.Group(); g.position.set(st.position.x, 0, st.position.z); scene.add(g);
      put('Rock_Medium_' + (1 + i % 3), g, st.userData.r * 1.5, true);
    });
    world.rocks.forEach((g, i) => { empty(g); put('Rock_Medium_' + (i ? 3 : 1), g, g.userData.h, true, i ? 0.6 : 2.1); });
    empty(world.bush); put('Bush_Common_Flowers', world.bush, 1.05, true).scale.multiply(V(1.25, 1, 1.0));
    const dec = (name, x, z, h, parent) => { if (!wald[name]) return; const g = new T.Group(); g.position.set(x, 0, z); (parent || scene).add(g); put(name, g, h, true); return g; };
    dec('Fern_1', PLAN.hide[0] + 0.1, PLAN.hide[1] - 0.5, 0.42, world.hide); dec('Fern_1', PLAN.hide[0] - 0.75, PLAN.hide[1] - 0.35, 0.3, world.hide); dec('Grass_Wispy_Tall', PLAN.hide[0] + 0.7, PLAN.hide[1] - 0.25, 0.4, world.hide);
    // Unterholz hinter der Lichtung und Blumenbüschel am Rand (nicht dort, wo Figuren laufen oder Panzer fahren)
    const deco = world.deco = new T.Group(); scene.add(deco);
    const kinds = [['Fern_1', 0.34, 0.5], ['Plant_1_Big', 0.45, 0.8], ['Flower_3_Group', 0.3, 0.42], ['Flower_4_Group', 0.3, 0.42], ['Grass_Wispy_Tall', 0.38, 0.55], ['Bush_Common_Flowers', 0.8, 1.15], ['Fern_1', 0.3, 0.45], ['Mushroom_Common', 0.14, 0.2]];
    for (let i = 0, n = 0; i < 400 && n < 54; i++) {
      const x = (rd() - 0.5) * 19, z = -6.7 - rd() * 3.0, k = kinds[n % kinds.length];
      if (!wald[k[0]]) { n++; continue; }
      dec(k[0], x, z, k[1] + rd() * (k[2] - k[1]), deco); n++;
    }
    const meadow = world.meadow = new T.Group(); scene.add(meadow);
    const mk = [['Flower_3_Group', 0.24, 0.34], ['Flower_4_Group', 0.24, 0.34], ['Fern_1', 0.26, 0.4], ['Flower_3_Group', 0.2, 0.3], ['Grass_Wispy_Tall', 0.3, 0.42], ['Flower_4_Group', 0.2, 0.3], ['Mushroom_Common', 0.1, 0.16]];
    for (let i = 0, n = 0; i < 900 && n < 60; i++) {
      const a = rd() * 6.283, r = 3.2 + rd() * 7.5, x = Math.cos(a) * r + 0.4, z = Math.sin(a) * r * 0.62 - 0.2, k = mk[n % mk.length];
      if (PLAN.grass(x, z) < 0.13 || PLAN.onTrail(x, z, 2.2) || PLAN.keep.some((c) => Math.hypot(x - c[0], z - c[1]) < c[2] + 0.4)) continue;
      dec(k[0], x, z, k[1] + rd() * (k[2] - k[1]), meadow); n++;
    }
  }
  // sanfter Wind: die nahen Bäume wiegen sich ganz leicht, das Gras bewegt sich
  function sway(t) {
    if (!world) return;
    world.grass.userData.wind(t); world.grassFar.userData.wind(t);
    if (!world.waldOn) return;
    for (const tr of world.trees) { const d = tr.userData; if (d.far) continue; tr.rotation.z = Math.sin(t * 0.9 + d.ph) * 0.011; tr.rotation.x = Math.cos(t * 0.7 + d.ph * 1.3) * 0.008; }
  }

  // ---------- Cliffhanger-Kulissen (Kapitelende): Berge, Pumpen, Eulenbaum, Fluss mit Dampfer, Burg ----------
  function buildCliff() {
    const C = world.cliff = {};
    // Berge mit Schneekappen, weit hinten
    C.berg = new T.Group(); scene.add(C.berg);
    const rock = mat(0x7d8796, 0.95), snow = mat(0xf6f8fc, 0.6);
    [[-24, -55, 16, 30], [-8, -62, 21, 40], [8, -54, 15, 32], [22, -60, 19, 38], [36, -55, 14, 27], [-38, -52, 13, 24]].forEach(([x, z, r, h]) => {
      mesh(new T.ConeGeometry(r, h, 7), rock, C.berg, x, h / 2 - 0.5, z);
      mesh(new T.ConeGeometry(r * 0.38, h * 0.38, 7), snow, C.berg, x, h - h * 0.19 - 0.45, z);
    });
    C.snow = new T.InstancedMesh(SPH_LO, mat(0xffffff, 0.5), 500); C.snowD = Array.from({ length: 500 }, () => ({ x: (rnd() - 0.5) * 16, z: (rnd() - 0.5) * 14 - 1, y: rnd() * 6, s: 0.5 + rnd() * 0.6, p: rnd() * 6 }));
    C.snow.castShadow = false; scene.add(C.snow);
    // Sumpf-Pumpen: dicke Türme mit Kolben, Rohren und roter Warnlampe
    C.sumpf = new T.Group(); scene.add(C.sumpf); C.pistons = []; C.lamps = [];
    const steel = mat(0x4a5a52, 0.5, 0.5), rust = mat(0x8a5a3a, 0.8, 0.2);
    [[2.6, -6.5, 1], [-1.6, -8.5, 0.85]].forEach(([x, z, k]) => {
      const g = new T.Group(); g.position.set(x, 0, z); g.scale.setScalar(k); C.sumpf.add(g);
      mesh(CYL, steel, g, 0, 1.4, 0, 0.75, 2.8, 0.75);
      mesh(CYL, rust, g, 0, 0.25, 0, 0.95, 0.5, 0.95);
      C.pistons.push(mesh(CYL, mat(0xb8c0c8, 0.3, 0.8), g, 0, 3.1, 0, 0.3, 1.2, 0.3));
      const pipe = mesh(new T.TorusGeometry(0.9, 0.12, 10, 24, Math.PI), rust, g, 0.9, 1.8, 0); pipe.rotation.y = Math.PI / 2;
      C.lamps.push(mesh(SPH_LO, new T.MeshStandardMaterial({ color: 0xff3020, emissive: 0xff2010, emissiveIntensity: 2 }), g, 0, 3.9, 0, 0.16, 0.16, 0.16));
    });
    // Eulenbaum mit leuchtenden Augen
    C.nacht = new T.Group(); C.nacht.position.set(3.6, 0, -4.2); scene.add(C.nacht);
    mesh(new T.CylinderGeometry(0.22, 0.4, 3.2, 10), mat(0x3a2a1e, 0.95), C.nacht, 0, 1.6, 0);
    const lf = mat(0x1e3a24, 0.9); for (let k = 0; k < 5; k++) mesh(blob(1, 3, 0.18, k * 3), lf, C.nacht, (rnd() - 0.5) * 1.4, 3.3 + (rnd() - 0.3) * 0.8, (rnd() - 0.5) * 1.2, 1.1 + rnd() * 0.4, 0.9, 1.1);
    C.eyes = [-1, 1].map((k) => mesh(SPH_LO, new T.MeshStandardMaterial({ color: 0xffd34d, emissive: 0xffc030, emissiveIntensity: 4 }), C.nacht, k * 0.3, 2.9, 1.75, 0.19, 0.19, 0.08));
    C.eyeGlow = new T.PointLight(0xffc030, 0, 4, 1.5); C.eyeGlow.position.set(0, 2.9, 2.2); C.nacht.add(C.eyeGlow);
    C.moon = new T.Sprite(new T.SpriteMaterial({ map: glowTex('rgba(255,252,235,1)', 'rgba(200,215,255,0)'), transparent: true, depthWrite: false, fog: false })); C.moon.position.set(-14, 18, -45); C.moon.scale.setScalar(12); scene.add(C.moon);
    // Fluss mit Raddampfer
    C.fluss = new T.Group(); scene.add(C.fluss);
    const wc = document.createElement('canvas'); wc.width = wc.height = 256; const w2 = wc.getContext('2d'); w2.fillStyle = '#2f78b8'; w2.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 260; i++) { w2.fillStyle = `rgba(220,240,255,${0.15 + rnd() * 0.35})`; w2.fillRect(rnd() * 256, rnd() * 256, 8 + rnd() * 30, 1.5); }
    C.waterT = new T.CanvasTexture(wc); C.waterT.wrapS = C.waterT.wrapT = T.RepeatWrapping; C.waterT.repeat.set(20, 1); C.waterT.colorSpace = T.SRGBColorSpace;
    const water = mesh(new T.PlaneGeometry(90, 3.4), new T.MeshPhysicalMaterial({ map: C.waterT, roughness: 0.15, clearcoat: 1 }), C.fluss, 0, 0.04, -11); water.rotation.x = -Math.PI / 2; water.castShadow = false;
    const boat = C.boat = new T.Group(); boat.position.set(2.5, 0, -11.2); C.fluss.add(boat);
    mesh(rbox(3.2, 0.55, 1.2, 0.25), mat(0x2a3550, 0.5), boat, 0, 0.35, 0);
    mesh(new T.BoxGeometry(1.6, 0.6, 0.9), mat(0xf4f1ea, 0.7), boat, -0.2, 0.95, 0);
    mesh(new T.BoxGeometry(1.8, 0.08, 1.05), mat(0xe8d36b, 0.6), boat, -0.2, 1.29, 0);
    mesh(CYL, mat(0xc0392b, 0.6), boat, 0.3, 1.75, 0, 0.16, 0.9, 0.16);
    C.wheel = new T.Group(); C.wheel.position.set(-1.35, 0.45, 0); boat.add(C.wheel);
    mesh(new T.CylinderGeometry(0.5, 0.5, 0.9, 16, 1, true), mat(0x8a3a2a, 0.7), C.wheel, 0, 0, 0).rotation.x = Math.PI / 2;
    for (let k = 0; k < 6; k++) { const pdl = mesh(new T.BoxGeometry(0.08, 1.0, 0.86), mat(0x5a3a24), C.wheel, 0, 0, 0); pdl.rotation.z = k * Math.PI / 6; }
    // Burg auf dem Hügel
    C.burg = new T.Group(); scene.add(C.burg);
    mesh(SPH, mat(0x2f4a2a, 0.95), C.burg, 3, -3, -40, 22, 15, 12);
    const stone = mat(0x5a5468, 0.9), roofM = mat(0x5a2a7a, 0.6), win = new T.MeshStandardMaterial({ color: 0xffd36b, emissive: 0xffb040, emissiveIntensity: 2.2 });
    const cs = new T.Group(); cs.position.set(3, 11.5, -40); cs.scale.setScalar(1.6); C.burg.add(cs);
    mesh(new T.BoxGeometry(9, 3.2, 4), stone, cs, 0, 1.6, 0);
    for (let i = 0; i < 9; i++) mesh(new T.BoxGeometry(0.5, 0.5, 4.1), stone, cs, -4.25 + i * 1.06, 3.45, 0);
    [[-4.6, 2.2], [4.6, 2.2], [-4.6, -2.2], [4.6, -2.2], [0, 0]].forEach(([x, z], k) => { const h = k === 4 ? 7.5 : 5.2, r = k === 4 ? 1.3 : 0.95; mesh(new T.CylinderGeometry(r, r * 1.05, h, 14), stone, cs, x, h / 2, z); mesh(new T.ConeGeometry(r * 1.3, r * 2.2, 14), roofM, cs, x, h + r * 1.1, z); });
    for (let i = 0; i < 6; i++) mesh(new T.BoxGeometry(0.35, 0.55, 0.05), win, cs, -3.2 + i * 1.3, 1.9, 2.03);
    mesh(new T.BoxGeometry(1.2, 1.7, 0.08), mat(0x2a1a14), cs, 0, 0.85, 2.04);
    C.flag = mesh(new T.PlaneGeometry(1.4, 0.8), new T.MeshStandardMaterial({ color: 0xd8452f, side: T.DoubleSide }), cs, 0.7, 8.9, 0); 
    mesh(CYL, mat(0x333333), cs, 0, 8.6, 0, 0.05, 1.6, 0.05);
    ['berg', 'sumpf', 'nacht', 'fluss', 'burg'].forEach((k) => { C[k].visible = false; }); C.snow.visible = false; C.moon.visible = false;
  }
  const MOOD = {
    berg: { sky: 'tag', tint: 0xffffff, rot: 1.0, sun: 0xf0f6ff, si: 2.6, hemi: 1.1, fog: 0xdfe8f2, fn: 18, ff: 120, top: 0x6a9ad8, hor: 0xeef4fa, dir: [0.5, 0.35, -0.8] },
    sumpf: { sky: 'nebel', tint: 0xb4c4a8, rot: 0, sun: 0xd8e8c0, si: 1.5, hemi: 0.8, fog: 0x9fb39a, fn: 4, ff: 30, top: 0x6f8a78, hor: 0xb9c8b0, dir: [0.4, 0.3, -0.8] },
    nacht: { sky: 'nacht', tint: 0xffffff, rot: 2.4, sun: 0x8fa8ff, si: 0.9, hemi: 0.3, fog: 0x141c3a, fn: 10, ff: 60, top: 0x060a22, hor: 0x24345e, dir: [-0.3, 0.4, -0.9] },
    fluss: { sky: 'tag', tint: 0xfff0e0, rot: 0.3, sun: 0xffe0b0, si: 2.8, hemi: 1.0, fog: 0xd8e6f0, fn: 16, ff: 70, top: 0x5aa0e8, hor: 0xffe6c8, dir: [0.6, 0.25, -0.7] },
    burg: { sky: 'abend', tint: 0xd8707a, rot: 2.0, sun: 0xff9a7a, si: 1.6, hemi: 0.55, fog: 0x5a3a6a, fn: 14, ff: 90, top: 0x22143e, hor: 0xc0706a, dir: [-0.7, 0.15, -0.6] },
  };
  const CLIFF_SHOTS = {
    berg: [0, 6.2, 1.4, 1.2, 4.6, 0, 12, -55],
    sumpf: [6.2, 0, 2.2, 1.7, 1.0, 1, 1.8, -7.5],
    nacht: [6.2, 0, 1.6, 1.5, 3.4, 3.4, 2.8, -4.2],
    fluss: [6.2, 0, 1.4, 1.9, 1.6, 2.5, 0.9, -11.2],
    burg: [6.2, 0, 1.6, 1.0, 4.4, 3, 14, -40],
  };
  function cliff(t, v) {
    const M = MOOD[v] || MOOD.berg, C = world.cliff, { btank, baron, mama, kitz, mice, mtanks } = world;
    hideFx();
    sun.color.set(M.sun); sun.intensity = M.si; hemi.intensity = M.hemi; scene.fog.color.set(M.fog); scene.fog.near = M.fn; scene.fog.far = M.ff;
    sky.userData.set(M.sky, M.tint, M.rot);
    mama.root.visible = kitz.root.visible = false; mice.forEach((m) => { m.root.visible = false; }); mtanks.forEach((tk) => { tk.root.visible = false; });
    C[v].visible = true; world.nearTrees.forEach((tr) => { tr.visible = false; });
    if (v === 'berg' || v === 'burg' || v === 'fluss') world.backTrees.forEach((tr) => { tr.visible = false; }); // Blick auf die Kulisse frei
    scene.environmentIntensity = v === 'nacht' ? 0.06 : v === 'burg' ? 0.15 : v === 'sumpf' ? 0.2 : 0.35; R.toneMappingExposure = v === 'nacht' ? 0.85 : 1.05;
    if (v === 'berg') {
      C.snow.visible = true; const mm = new T.Matrix4(), one = V(1, 1, 1), q = new T.Quaternion();
      C.snowD.forEach((d, i) => { const y = 6 - ((d.y + t * 0.6 * d.s) % 6); mm.compose(V(d.x + Math.sin(t + d.p) * 0.3, y, d.z), q, one.set(0.025 * d.s, 0.025 * d.s, 0.025 * d.s)); C.snow.setMatrixAt(i, mm); });
      C.snow.instanceMatrix.needsUpdate = true;
    }
    if (v === 'sumpf') { C.pistons.forEach((p, k) => { p.position.y = 3.1 + Math.sin(t * 3 + k * 1.7) * 0.45; }); C.lamps.forEach((l, k) => { l.material.emissiveIntensity = Math.sin(t * 6 + k) > 0 ? 3 : 0.2; }); for (let i = 0; i < 8; i++) { const k = ((t * 0.4 + i / 8) % 1); puff(32 + i, i % 2 ? 2.6 : -1.6, 4.2, i % 2 ? -6.5 : -8.5, k, 1.4, 0.5); } }
    if (v === 'nacht') { C.moon.visible = true; const open = t > 6.6 && (t % 3.1) > 0.15; C.eyes.forEach((e) => { e.scale.y = open ? 0.19 : 0.01; }); C.eyeGlow.intensity = open ? 3 : 0; }
    if (v === 'fluss') { world.riverTrees.forEach((tr) => { tr.visible = false; }); C.waterT.offset.x = t * 0.12; C.wheel.rotation.z = -t * 3; C.boat.position.y = Math.sin(t * 2) * 0.03; for (let i = 0; i < 8; i++) { const k = ((t * 0.5 + i / 8) % 1); puff(32 + i, 2.8 - k * 1.2, 2.3, -11.2, k, 0.9, 0.55); } }
    if (v === 'burg') { const fl = (t % 3.3) < 0.09 || ((t + 0.15) % 3.3) < 0.05; hemi.intensity = fl ? 3 : M.hemi; if (fl) sky.userData.set(M.sky, 0xffffff, M.rot); C.flag.rotation.y = Math.sin(t * 3) * 0.25; }
    // Baron: rollt auf dem Waldweg heran, hält an, dreht sich zur Kamera und lacht, fährt dann weiter
    let bx = lerp(-13, -2.6, sm(seg(t, 0, 3.4))), bmov = t < 3.4 ? 1 : 0;
    if (t > 6.6) { const k = seg(t, 6.6, 10.2); bx = lerp(-2.6, 9, k * k); bmov = 1; }
    const bz = trailZ(bx);
    placeTank(btank, bx, bz, Math.atan(-0.03), t, bmov);
    const laugh = t > 3.6 && t < 6.4 ? 1 : 0, turn = sm(seg(t, 3.4, 4.0)) * (t < 6.2 ? 1 : 1 - sm(seg(t, 6.2, 6.6)));
    poseBaron(baron, t, { laugh }); baron.g.rotation.y = -Math.atan2(5.5 - bz, 1.2 - bx) * turn;
    bossSmoke(t, bmov, true);
    world.hide.visible = false;
    dustMove(t); world.fx.dust.forEach((d) => { d.visible = v !== 'nacht'; });
    const c = CLIFF_SHOTS[v] || CLIFF_SHOTS.berg;
    camShot([
      { t: 0, d: 6.2, from: [1.8, 1.5, 6.0, -5, 0.9, -1], to: [1.0, 1.3, 4.8, -3, 0.9, -1] },
      { t: 6.2, d: 4, from: [1.0, 1.3, 4.8, -3, 0.9, -1], to: [c[2], c[3], c[4], c[5], c[6], c[7]] },
    ], t);
  }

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
    { t: 20, d: 4.6, from: [5.6, 1.5, 2.6, -4, 1.0, -1.3], to: [5.1, 1.4, 2.3, -4.5, 1.2, -1.3], shake: 0.05, grow: true }, // der Boden bebt, der Baron rollt aus dem Wald
    { t: 24.6, d: 4.9, from: [-2.5, 2.55, 0.9, -4.85, 2.32, -1.25], to: [-2.9, 2.5, 0.55, -4.85, 2.32, -1.25], fov: 34 }, // „Hahaha! Ein Reh!“
    { t: 29.5, d: 1.8, from: [-6.9, 3.15, -2.6, 1.25, 0.2, 1.1], to: [-6.7, 3.05, -2.55, 1.25, 0.2, 1.1], fov: 36 },      // er legt das Gewehr an
    { t: 31.3, d: 1.7, from: [-0.3, 0.6, 2.9, 1.15, 0.2, 1.15], to: [-0.1, 0.5, 2.7, 1.15, 0.18, 1.15], fov: 34 },             // Pünktchen sinkt ins Gras
    { t: 33, d: 3.5, from: [1.2, 2.0, 7.6, -3, 1.2, -1.3], to: [3.0, 2.2, 7.6, 7, 1.0, -1.6] },                             // der Baron fährt lachend davon
    { t: 36.5, d: 5, from: [2.5, 0.2, -1.75, 3.4, 0.2, -3.35], to: [2.72, 0.22, -2.05, 3.4, 0.21, -3.35], fov: 30 },        // zwei Mäuse haben alles gesehen
    { t: 41.5, d: 3.3, from: [4.9, 1.3, 5.0, 3.8, 0.7, -0.6], to: [3.4, 1.1, 4.4, 1.9, 0.55, 0.5] },                        // Mama kommt mit dem Beerenzweig zurück
    { t: 44.8, d: 2.7, on: () => world.mama.head.getWorldPosition(wp), from: [-0.95, -0.26, 0.95, 0.04, -0.03, 0], to: [-0.78, -0.24, 0.78, 0.04, -0.03, 0], fov: 26, lin: true }, // Tränen
    { t: 47.5, d: 4.5, from: [2.62, 0.42, -2.0, 3.4, 0.3, -3.3], to: [2.8, 0.4, -2.25, 3.4, 0.3, -3.3], fov: 30 },          // „Das lassen wir nicht zu!“
    { t: 52, d: 5.5, from: [6.8, 0.95, -3.25, 4.8, 0.12, -4.75], to: [6.45, 0.8, -3.5, 4.9, 0.16, -4.85], fov: 36 },           // zu den Blechpanzern, Klappe auf und rein
    { t: 57.5, d: 3.1, on: () => world.mtanks[0].root.getWorldPosition(wp), from: [1.6, 0.7, 1.0, 0.1, 0.15, -0.2], to: [1.95, 0.62, 0.85, -0.1, 0.15, -0.35], fov: 36, fov2: 40 }, // die Verfolgung beginnt: Kamera fährt vor den Panzern her
    { t: 60.6, d: 3.4, from: [7.3, 0.9, -0.15, 12.5, 0.3, -1.8], to: [9.0, 1.1, 0.4, 16.5, 0.3, -1.9], fov: 38 },            // … und sie brausen den Waldweg hinunter davon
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
    const fx = world.fx, C = world.cliff;
    fx.flash.visible = false; fx.flashL.intensity = 0; fx.tracer.visible = false; fx.twig.visible = false; fx.bf.visible = false;
    fx.puffs.forEach((p) => { p.material.opacity = 0; }); fx.tears.forEach((s) => { s.visible = false; }); fx.birds.forEach((b) => { b.visible = false; }); fx.dust.forEach((d) => { d.visible = true; });
    world.mud.visible = false; world.kitz.band.visible = false;
    world.hosp.visible = world.bed.visible = false; world.hearts.forEach((h) => { h.visible = false; }); world.confetti.visible = false; world.party.forEach((l) => { l.intensity = 0; });
    world.nearTrees.forEach((tr) => { tr.visible = true; }); world.riverTrees.forEach((tr) => { tr.visible = true; }); world.backTrees.forEach((tr) => { tr.visible = true; });
    ['berg', 'sumpf', 'nacht', 'fluss', 'burg'].forEach((k) => { C[k].visible = false; }); C.snow.visible = C.moon.visible = false;
    world.mtanks.forEach((tk) => { tk.root.visible = true; tk.hatch.rotation.z = 0; tk.tur.rotation.y = 0; });
    world.kitz.root.visible = world.mama.root.visible = world.btank.root.visible = true; world.hide.visible = true;
    world.mice.forEach((m) => { m.root.visible = true; m.root.rotation.set(0, 0, 0); m.root.scale.setScalar(1); m.body.scale.setScalar(1); m.clip.constant = 100; });
    const b = world.btank; b.tur.rotation.y = 0; b.gunYaw.rotation.y = 0; b.gun.rotation.z = 0.35; b.hatch.rotation.z = 1.9;
  }
  function setLight(evening) {
    sun.color.set(evening ? 0xffc890 : 0xfff0d0); sun.intensity = evening ? 2.4 : 3.0; sun.position.set(evening ? -10 : 9, evening ? 6 : 14, evening ? 4 : 7);
    hemi.intensity = evening ? 0.8 : 1.1; scene.fog.color.set(evening ? 0xf0c9a8 : 0xcfe3f0); scene.fog.near = 14; scene.fog.far = 55; scene.environmentIntensity = evening ? 0.35 : 0.5; R.toneMappingExposure = 1.05;
    sky.userData.set(evening ? 'abend' : 'tag', evening ? 0xffe2c6 : 0xffffff, evening ? 2.2 : 1.0);
  }
  function tint(colors) {
    if (!colors) return;
    world.mtanks.forEach((tk, i) => { if (!colors[i] || tk.col === colors[i]) return; tk.col = colors[i]; tk.root.traverse((o) => { const m = o.material; if (m && m.userData.tint) { m.color.set(colors[i]); if (m.userData.tint !== 1) m.color.multiplyScalar(m.userData.tint); } }); });
  }
  const dustMove = (t, op) => world.fx.dust.forEach((d) => { const ud = d.userData; d.position.set(ud.x + Math.sin(t * 0.3 + ud.p) * 0.3, ud.y + Math.sin(t * 0.5 + ud.p) * 0.2, ud.z); if (op) d.material.opacity = 0.25 + 0.25 * Math.sin(t + ud.p); });
  // Abgaswolken aus den Rohren des Baron-Panzers und Staub hinter den Ketten
  function bossSmoke(t, mov, idle) {
    const b = world.btank; b.root.updateMatrixWorld(true);
    b.pipes.forEach((p, j) => { wq.set(p[0], p[1], p[2]); b.body.localToWorld(wq); for (let i = 0; i < 4; i++) { const k = ((t * (mov ? 1.5 : 0.7) + i / 4 + j * 0.13) % 1); puff(j * 4 + i, wq.x - k * (mov ? 1.3 : 0.15), wq.y, wq.z + Math.sin(i * 2.3 + j) * 0.08 * k, k, mov ? 0.75 : 0.5, mov ? 0.55 : idle ? 0.3 : 0, 0x4a4650); } });
    if (mov) for (let i = 0; i < 8; i++) { const k = ((t * 1.2 + i / 8) % 1), a = -b.root.rotation.y; puff(8 + i, b.root.position.x - Math.cos(a) * (2.0 + k * 1.6), 0.12, b.root.position.z - Math.sin(a) * (2.0 + k * 1.6) + Math.sin(i * 3) * 0.9, k, 1.0, 0.42, 0xcbb894); }
  }

  // ---------- Intro ----------
  const SHOT_AT = 30.9;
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
    poseDeer(kitz, u, kw, u < 2 ? 0.35 * (1 - seg(u, 1.2, 2)) : 0, { scared: u > 20.2 && !hit, down, closed: hit ? sm(seg(u, SHOT_AT + 0.5, SHOT_AT + 1.6)) : undefined,
      look: u >= 17 && u < 20 ? -0.12 : u > 7 && u < 8.6 ? 0.12 : 0, headTurn: u > 7 && u < 8.6 ? 0.25 : 0, tilt: u >= 17.6 && u < 20 ? Math.sin((u - 17.6) * 2.2) * 0.12 : 0 });
    if (down > 0.99) kitz.body.position.y += Math.sin(u * 2.6) * 0.006; // atmet: verletzt, nicht tot
    // --- Mama: grast, verabschiedet sich, geht den Waldweg entlang davon, kommt mit dem Beerenzweig zurück
    const mHome = [-0.8, 0.75], mStop = [2.25, 0.25];
    let mx = mHome[0], mz = mHome[1], ma = 0.05, mw = 0, mg = u < 6.4 ? 0.5 + 0.5 * Math.sin(u * 0.8 - 0.4) : 0, mo = {};
    if (u >= 6.4 && u < 8.7) { mg = 0.16 * sm(seg(u, 7.0, 7.6)); mo.nod = u > 7.2 ? Math.sin(u * 7) * 0.06 : 0; } // spricht mit Pünktchen
    if (u >= 8.7 && u < 41.5) { const r = route([[8.7, mHome[0], mHome[1]], [9.6, 0.4, -0.75], [10.5, 3.2, -1.45], [12.4, 12.5, -1.75], [12.9, 15, -1.85]], u); mx = r.x; mz = r.z; ma = r.a; mw = r.mov ? 1 : 0; if (u < 9.0) ma = mixA(0.05, r.a, sm(seg(u, 8.7, 9.0))); }
    if (u >= 41.5) { const r = route([[41.5, 13.5, -1.8], [42.5, 7.5, -1.6], [43.4, 3.6, -0.9], [44.0, mStop[0], mStop[1]]], u); mx = r.x; mz = r.z; ma = r.a; mw = r.mov ? 1.15 : 0;
      const face = Math.atan2(kEnd[1] - mStop[1], kEnd[0] - mStop[0]); if (u >= 44.0) ma = mixA(r.a, face, sm(seg(u, 44.0, 44.35))); mo.sad = u > 44.3; mo.look = u > 44.0 && u <= 44.3 ? 0.1 : 0;
      const up = sm(seg(u, 44.75, 45.4)) * (1 - sm(seg(u, 47.3, 47.5))); if (up > 0) { mo.look = 0.3 * up; mo.nod = 0.2 * up + Math.sin(u * 1.7) * 0.02; } } // in der Nahaufnahme hebt sie den Kopf ein Stück: man sieht ihr in die Augen
    mama.root.visible = u < 12.9 || u >= 41.5; mama.root.position.set(mx, 0, mz); mama.root.rotation.y = -ma;
    poseDeer(mama, u, mw, mg, mo);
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
    fx.wings.forEach((w, k) => { w.rotation.x = (k ? 1 : -1) * (0.15 + Math.abs(Math.sin(u * flap)) * (flap < 10 ? 0.5 : 1.15)); });
    // --- Vögel fliegen auf, als der Boden bebt
    if (u > 20.2 && u < 25) fx.birds.forEach((b, i) => { b.visible = true; const k = u - 20.2 - i * 0.07; b.position.set(-9 + i * 0.9 + k * 2.4, 3.2 + Math.max(0, k) * 1.7 + (i % 3) * 0.3, -6.5 + (i % 4) * 0.7 - k * 0.5); b.rotation.y = 0.3; b.children.forEach((w, j) => { if (j) w.rotation.x = (j === 1 ? 1 : -1) * Math.sin(u * 19 + i) * 0.8; }); });
    // --- Baron Krawall: rollt auf dem Waldweg heran, lacht, legt das Gewehr an, schießt, fährt lachend davon
    let bx = -19, bmov = 0;
    if (u >= 20.6) { const k = sm(seg(u, 20.6, 24.4)); bx = lerp(-16.5, btx, k); bmov = k < 1 ? 1 : 0; }
    if (u >= 33.6) { const k = seg(u, 33.6, 37.6); bx = lerp(btx, 19, k * k); bmov = k > 0 && k < 1 ? 1 : 0; }
    const bang = Math.atan(-0.03);
    placeTank(btank, bx, trailZ(bx), bang, u, bmov); btank.root.visible = u >= 20.4 && u < 37.7; btank.root.updateMatrixWorld(true);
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
    if (btank.root.visible) bossSmoke(u, bmov, u > 24.4 && u < 33.6);
    // --- Blechpanzer der Mäuse: stehen hinter dem Busch am Versteck; Luke springt auf, Mäuse hüpfen hinein, dann dem Baron hinterher
    const hatchAt = [53.7, 54.15], jumpAt = [54.2, 54.65], tw = new T.Vector3();
    const R0 = [[57.7, PLAN.park[0][0], PLAN.park[0][1]], [59.1, 6.35, -3.2], [60.3, 8.0, -1.8], [61.6, 11.5, -1.55], [63.8, 19, -1.75]], R1 = [[58.0, PLAN.park[1][0], PLAN.park[1][1]], [59.5, 6.55, -3.9], [60.8, 8.1, -2.5], [62.0, 11, -2.25], [64.4, 19, -2.45]];
    mtanks.forEach((tk, i) => {
      const r = route(i ? R1 : R0, u), a = r.mov ? r.a : u >= 60 ? 0 : 0.68;
      placeTank(tk, r.x, r.z, a, u, r.mov); tk.root.visible = u >= 36.2;
      if (!r.mov) tk.key.rotation.x = u * (u > 56.4 ? 10 : 0.6); // Aufziehschlüssel dreht schneller, kurz bevor es losgeht
      const ho = sm(seg(u, hatchAt[i], hatchAt[i] + 0.3));
      tk.hatch.rotation.z = ho * 1.95 + (ho > 0 && ho < 1 ? Math.sin(ho * 9) * 0.08 : 0);
      if (r.mov) for (let j = 0; j < 3; j++) { const k = ((u * 2 + j * 0.33 + i * 0.2) % 1); puff(26 + i * 3 + j, r.x - Math.cos(a) * (0.3 + k * 0.35), 0.06, r.z - Math.sin(a) * (0.3 + k * 0.35), k, 0.22, 0.5, 0xcbb894); }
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
      m.root.visible = u >= 36.4;
      // 1) vorsichtig hervorgucken: erst die Ohren, dann die Augen
      const pk = sm(seg(u, peekAt, peekAt + 1.1)); y = lerp(-0.12, peekY, pk) - (u > 40.6 && u < 41.4 ? Math.sin(seg(u, 40.6, 41.4) * Math.PI) * 0.05 : 0);
      o.scared = pk; o.cover = i === 0 && u > 38.6 && u < 47.3; o.sad = u > 41.5 && u < 47.5; o.earsBack = u < 41.5 ? 0.35 * pk : 0;
      o.lookY = u > 39.4 && u < 40.5 ? (i ? 0.9 : -0.9) * sm(Math.min(seg(u, 39.4, 39.7), 1 - seg(u, 40.2, 40.5))) : 0;
      // 2) hinauf auf den Felsen: jetzt reicht es!
      const uk = seg(u, upAt, upAt + 0.5);
      if (uk > 0) { y = lerp(peekY, topY[i] - 0.012, uk) + Math.sin(uk * Math.PI) * 0.12; z = lerp(HS[i][1], RK[i].position.z - 0.02, sm(uk)); o = { ph: i * 1.3, angry: true, fists: u > upAt + 0.6 && u < 50.6, nod: u > 50.7 && u < 51.7 };
        o.lookY = u > 49.6 && u < 50.7 ? (i ? 0.9 : -0.9) * sm(Math.min(seg(u, 49.6, 49.9), 1 - seg(u, 50.4, 50.7))) : 0; }
      // 3) hinunter und zum eigenen Panzer rennen – um Busch und Nachbarpanzer herum
      const r1 = seg(u, runAt, runAt + 0.35), L = i ? [RK[1].position.x + 0.12, RK[1].position.z - 0.42] : [RK[0].position.x + 0.3, RK[0].position.z - 0.32], t0 = runAt + 0.35;
      const way = i ? [[t0, L[0], L[1]], [t0 + 0.5, 3.95, -4.7], [t0 + 0.85, 4.4, -5.08], [t0 + 1.35, side[0], side[1]]] : [[t0, L[0], L[1]], [t0 + 0.5, 4.3, -4.12], [t0 + 1.1, side[0], side[1]]], tEnd = way[way.length - 1][0];
      if (r1 > 0) { x = lerp(HS[i][0], L[0], r1); z = lerp(RK[i].position.z - 0.02, L[1], r1); y = lerp(topY[i] - 0.012, 0, r1) + Math.sin(r1 * Math.PI) * 0.1; a = Math.atan2(L[1] - z, L[0] - x) || faceK; o = { ph: i, angry: true, armsUp: r1 < 1 };
        if (u > t0) { const rr = route(way, u); x = rr.x; z = rr.z; y = 0; a = rr.a; run = rr.mov; o = { ph: i, angry: true, run }; } }
      const look = Math.atan2(tw.z - side[1], tw.x - side[0]);
      if (u >= tEnd) a = mixA(a, look, sm(seg(u, tEnd, tEnd + 0.2)));
      if (u > jumpAt[i] - 0.25 && u < jumpAt[i]) crouch = sm(seg(u, jumpAt[i] - 0.25, jumpAt[i] - 0.05));
      // 4) Sprung im hohen Bogen durch die offene Luke – unterhalb des Lukenbodens wird die Figur abgeschnitten
      const jk = seg(u, jumpAt[i], jumpAt[i] + 0.6);
      if (jk > 0) { const hz = sm(Math.min(1, jk * 1.3)); x = lerp(side[0], tw.x, hz); z = lerp(side[1], tw.z, hz); y = lerp(0, seatY - 0.1, jk) + 4 * 0.42 * jk * (1 - jk); a = mixA(look, tk.root.rotation.y * -1, sm(jk)); o = { ph: i, angry: true, armsUp: true, earsBack: jk > 0.6 ? 1 : 0, lookUp: jk > 0.6 ? 0.5 : 0 }; if (hz >= 1) m.clip.constant = -floorY; }
      if (jk >= 1) { // drin: kurz verschwunden, dann taucht der Kopf auf
        const pop = sm(seg(u, jumpAt[i] + 0.75, jumpAt[i] + 1.1)); inside = true; m.clip.constant = -floorY;
        x = tw.x; z = tw.z; y = seatY - 0.1 + pop * 0.1 + (pop > 0 && pop < 1 ? Math.sin(pop * Math.PI) * 0.025 : 0); a = -tk.root.rotation.y;
        o = { ph: i, angry: true, hold: pop >= 1 && !(i === 0 && u > 56.4 && u < 57.5), earsBack: 1 - pop, wave: i === 0 && u > 56.4 && u < 57.5, nod: u > 56.0 && u < 56.4 };
        o.lookY = u > 55.6 && u < 56.4 ? (i ? 0.8 : -0.8) * sm(Math.min(seg(u, 55.6, 55.9), 1 - seg(u, 56.1, 56.4))) : 0;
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
      kitz.root.position.set(0.9, hop, 0.9); kitz.root.rotation.y = -0.4; poseDeer(kitz, t, 0, 0, {});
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
        if (deer) { d.root.rotation.y = -(a + Math.PI / 2); poseDeer(d, t, 0.6, 0, { look: Math.sin(u * 6.6 + i) * 0.25 }); d.body.rotation.z = Math.sin(u * 6.6 + i) * 0.08; if (i === 1) d.band.visible = false; }
        else { d.root.rotation.y = u * (i === 2 ? 5 : -5); poseMouse(d, t, { ph: i, cheer: true, nod: true }); }
      });
      world.nearTrees.forEach((tr) => { tr.visible = false; });
      world.confetti.visible = true; const mm = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), one = V(1, 1, 1);
      world.confData.forEach((c, i) => { const y = 3.6 - ((c.y + u * c.sp) % 3.8); e.set(c.r + u * c.w, c.r * 2 + u * c.w * 0.7, 0); q.setFromEuler(e); mm.compose(V(cx + c.x + Math.sin(u * 2 + c.r) * 0.2, y, cz + c.z), q, one); world.confetti.setMatrixAt(i, mm); });
      world.confetti.instanceMatrix.needsUpdate = true;
      world.party.forEach((l, k) => { const a = u * 1.6 + k * 2.1; l.position.set(cx + Math.cos(a) * 2, 1.6, cz + Math.sin(a) * 1.4); l.intensity = 5 + 3 * Math.sin(u * 7 + k * 2); });
    }
    camShot(OUTRO_SHOTS, t);
  }

  function resetBaron() { const { btank, baron } = world; if (baron.g.parent !== btank.cup) btank.cup.add(baron.g); baron.g.position.set(0, 0.085, 0); baron.g.scale.setScalar(0.62); baron.g.rotation.set(0, 0, 0); btank.root.rotation.z = 0; }
  function pose(which, t, v) {
    if (which === 'outro') outro(t); else if (which === 'cliff') { resetBaron(); cliff(t, v); } else { resetBaron(); intro(t); }
    if (world.deco) world.deco.visible = which !== 'cliff';
    sway(t);
  }
  // Auf- und Abblenden gehört zur Szene (im Spiel und im Szenen-Studio gleich): Helligkeit statt Durchsicht, damit nichts durchscheint
  function fadeK(which, t) { const S = window.TANK_STORY || {}, L = which === 'intro' ? S.INTRO_LEN || 64 : which === 'cliff' ? S.CLIFF_LEN || 10.2 : 1e9; return sm(clamp(Math.min(0.2 + t / 0.8, (L - t) / 0.9))); }
  function size(w, h) { const k = w + 'x' + h; if (k !== sizeKey) { sizeKey = k; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); } }
  function render(which, t, colors, v) {
    if (!R) return;
    const w = cvs.clientWidth || innerWidth || 1280, h = cvs.clientHeight || innerHeight || 720;
    // Läuft es zäh (unter ~42 Bildern pro Sekunde), rechnet die Szene stufenweise in kleinerer Auflösung: flüssig geht vor scharf
    const now = performance.now(), gap = now - lastDraw; lastDraw = now;
    if (gap < 250) { frames++; if (gap > 24) slow++; if (frames >= 40) { if (slow > 24 && resK > 0.5) resK = Math.max(0.5, resK * 0.8); frames = slow = 0; } }
    R.setPixelRatio(Math.min(2, devicePixelRatio || 1) * resK); size(w, h);
    tint(colors);
    pose(which, t, v);
    R.render(scene, cam);
    const f = fadeK(which, t); if (cvs.dataset.f !== String(f)) { cvs.dataset.f = String(f); cvs.style.filter = f < 1 ? 'brightness(' + f.toFixed(3) + ')' : ''; }
  }
  // Vorwärmen im Menü: Shader übersetzen und einmal in voller Größe zeichnen, damit der Start der Szene nicht hängt
  function warm(colors) {
    if (!R) return;
    R.setPixelRatio(Math.min(2, devicePixelRatio || 1)); size(innerWidth || 1280, innerHeight || 720); tint(colors);
    resetBaron(); intro(0.5); try { R.compile(scene, cam); } catch (e) {} R.render(scene, cam);
  }

  // Für das Szenen-Studio: Was steckt ineinander? Figuren und Fahrzeuge untereinander (Hüllquader, leicht verkleinert)
  // und gegen alles, was fest steht: Bäume, Felsen, Pilze, Busch (Kreise am Boden).
  function overlaps(which, t, v) {
    if (!R) return [];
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
    const obst = [];
    world.trees.forEach((tr) => { if (vis(tr) && !tr.userData.far) obst.push(['Baum', tr.position.x, tr.position.z, 0.3]); });
    world.stones.forEach((s) => obst.push(['Stein', s.position.x, s.position.z, s.userData.r * 0.8]));
    if (vis(world.hide)) { world.rocks.forEach((g) => obst.push(['Fels am Versteck', g.position.x, g.position.z, g.userData.r * 0.75])); }
    world.shrooms.forEach((g) => obst.push(['Pilz', g.position.x, g.position.z, g.userData.r * 0.6]));
    obst.push(['Busch', world.bush.position.x, world.bush.position.z, 0.45]);
    items.forEach((A) => { if (!vis(A[1])) return; const p = A[1].position; if (p.y > 0.08 || p.y < -0.05) return; // springt gerade oder duckt sich hinter den Felsen
      const pts = A[0] === 'Baron-Panzer' ? [[p.x + 0.95, p.z], [p.x - 0.95, p.z]] : [[p.x, p.z]];
      for (const o of obst) if (pts.some((q) => Math.hypot(q[0] - o[1], q[1] - o[2]) < o[3] + A[3])) { out.push(A[0] + ' ↔ ' + o[0]); break; } });
    return out;
  }
  function still(which, t, w, h, colors, v) {
    if (!R) return null;
    R.setPixelRatio(1); size(w, h); tint(colors);
    pose(which, t, v);
    R.render(scene, cam);
    const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(R.domElement, 0, 0, w, h);
    sizeKey = ''; return c;
  }
})();
