// Blechpanzer – Zwischensequenzen in 3D (Three.js), Teil 5: die Orte der Kapitel-Zwischenszenen.
// Jedes Kapitel endet an einem eigenen Ort mit eigener kleiner Handlung: Bergpass (Lawine), Nebelsumpf (Steg),
// finsterer Wald (Uhu), Flussanleger (Raddampfer) und Burgtor (Zugbrücke). Alles selbst modelliert;
// Bodentexturen von Poly Haven (CC0), Rauch aus dem Kenney „Particle Pack“ (CC0) – siehe tex/LIZENZ.md.
// C3.makeOrte(scene) -> { berg: { g, mood, play(t, X), obst }, … }; X sind die Werkzeuge der Regie aus cut3d.js.
(() => {
  const C3 = window.C3 || {}, T = window.THREE;
  if (!T || !C3.ok) return;
  const { V, lerp, clamp, seg, sm, mat, shiny, glowMat, mesh, SPH, SPH_LO, SPH_XS, CYL, CONE, BOX, HEMI, rbox, lathe, tube, blob, many, tex, canvasTex, glowTex } = C3;
  let sd = 7; const rd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }, rr = (a, b) => a + rd() * (b - a);
  const TAU = Math.PI * 2, M4 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P3 = new T.Vector3(), S3 = new T.Vector3();
  const put = (im, i, x, y, z, s, sy, sz, rx, ry, rz) => { E.set(rx || 0, ry || 0, rz || 0); Q.setFromEuler(E); M4.compose(P3.set(x, y, z), Q, S3.set(s, sy == null ? s : sy, sz == null ? s : sz)); im.setMatrixAt(i, M4); };

  // ---------- Bausteine ----------
  // Boden: große Fläche mit Textur und Relief
  function ground(g, name, rep, col, o = {}) {
    const m = new T.MeshStandardMaterial({ map: tex(name + '.webp', { rep, srgb: true, aniso: 16 }), normalMap: tex(name + '_n.webp', { rep, aniso: 8 }), color: col, roughness: o.rough == null ? 0.95 : o.rough, metalness: 0 });
    if (o.ns) m.normalScale = new T.Vector2(o.ns, o.ns);
    const p = mesh(new T.PlaneGeometry(o.size || 180, o.size || 180), m, g, 0, o.y || 0, 0); p.rotation.x = -Math.PI / 2; p.castShadow = false; return p;
  }
  // Streifen (Weg, Steg-Belag) mit ausgefransten Rändern: L lang (x), W breit (z)
  function strip(g, name, L, W, rep, col, y, o = {}) {
    const alpha = canvasTex(64, 64, (c) => { const gr = c.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, '#000'); gr.addColorStop(0.2, '#fff'); gr.addColorStop(0.8, '#fff'); gr.addColorStop(1, '#000'); c.fillStyle = gr; c.fillRect(0, 0, 64, 64); for (let i = 0; i < 90; i++) { c.fillStyle = i % 2 ? 'rgba(0,0,0,.5)' : 'rgba(255,255,255,.5)'; const top = i % 4 < 2; c.beginPath(); c.arc(rd() * 64, top ? rr(4, 16) : rr(48, 60), rr(2, 6), 0, TAU); c.fill(); } });
    alpha.wrapS = T.RepeatWrapping; alpha.repeat.set(L / 6, 1);
    const map = tex(name + '.webp', { rep, srgb: true, aniso: 16 }), m = new T.MeshStandardMaterial({ map, normalMap: tex(name + '_n.webp', { rep }), color: col, roughness: 1, transparent: !o.hard, alphaMap: o.hard ? null : alpha, depthWrite: !!o.hard });
    const p = mesh(new T.PlaneGeometry(L, W), m, g, 0, y, 0); p.rotation.x = -Math.PI / 2; p.castShadow = false; p.renderOrder = 1; return p;
  }
  // Fels: kantiger Brocken (flach schattiert, passt zu den Modellen aus dem Wald)
  const ROCKS = [];
  function rockGeo(k) {
    if (ROCKS[k]) return ROCKS[k];
    const g = new T.IcosahedronGeometry(1, 2), p = g.attributes.position, v = new T.Vector3(), s = 3 + k * 5.3;
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = Math.sin(v.x * 2.3 + s) * Math.cos(v.y * 2.9 + s * 1.7) + Math.sin(v.z * 3.1 + s * 0.6) * 0.6 + Math.sin((v.x + v.z) * 5 + s) * 0.25; v.multiplyScalar(1 + n * 0.17); p.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals(); ROCKS[k] = g; return g;
  }
  const rockMat = (col, rep) => new T.MeshStandardMaterial({ map: tex('fels.webp', { rep: rep || 2, srgb: true }), normalMap: tex('fels_n.webp', { rep: rep || 2 }), color: col, roughness: 0.95, flatShading: true });
  // Rauch, Schneestaub, Dampf, Gischt: eigene Wölkchen je Ort (weiche Rauchbilder)
  function puffs(g, n, col) {
    const maps = [1, 2, 3, 4].map((i) => { const t = tex('rauch' + i + '.webp', { srgb: true }); return t; });
    return Array.from({ length: n }, (_, i) => { const s = new T.Sprite(new T.SpriteMaterial({ map: maps[i % 4], color: col == null ? 0xffffff : col, transparent: true, depthWrite: false, opacity: 0, rotation: rd() * TAU })); s.userData.r = s.material.rotation; s.scale.setScalar(0.01); g.add(s); return s; });
  }
  // Wölkchen p: Ort, Alter k (0..1), Größe s, Deckkraft op; steigt um rise auf
  function pf(p, x, y, z, k, s, op, rise) {
    if (!p) return; if (k <= 0 || k >= 1) { p.material.opacity = 0; return; }
    p.position.set(x, y + k * (rise == null ? 0.5 : rise) * s, z); p.scale.setScalar(s * (0.5 + k * 1.2)); p.material.opacity = Math.sin(Math.min(1, k * 5) * Math.PI / 2) * (1 - k) * op; p.material.rotation = p.userData.r + k * 0.9;
  }
  // Schild aus Brettern mit Aufschrift
  function board(g, text, x, y, z, ry, w, flip) {
    const t = canvasTex(256, 64, (c) => { c.fillStyle = '#9a6d3c'; c.fillRect(0, 0, 256, 64); for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(60,35,10,' + rr(0.05, 0.2) + ')'; c.fillRect(0, rd() * 64, 256, 1.5); } c.fillStyle = '#2a1808'; c.font = 'bold 34px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 128, 34); }, { srgb: true });
    const sh = new T.Shape(), h = w * 0.26, tip = h * 0.6, k = flip ? -1 : 1; sh.moveTo(-w / 2 * k, -h / 2); sh.lineTo(w / 2 * k, -h / 2); sh.lineTo((w / 2 + tip) * k, 0); sh.lineTo(w / 2 * k, h / 2); sh.lineTo(-w / 2 * k, h / 2); sh.closePath();
    const b = mesh(new T.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: false }), mat(0x8a6238, 0.9), g, x, y, z); b.rotation.y = ry;
    const f = mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: t, roughness: 0.9 }), b, 0, 0, 0.032); f.castShadow = false; return b;
  }
  // Blick des Barons zur Kamera, Kopf einziehen
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

  // =====================================================================================
  // 1) BERGPASS – der Baron lacht so laut, dass sich oben der Schnee löst; die Lawine versperrt den Mäusen den Weg
  // =====================================================================================
  function* makeBergG(scene) {
    const g = new T.Group(); scene.add(g); sd = 21;
    const snow = mat(0xf3f7ff, 0.82), snowT = new T.MeshStandardMaterial({ map: tex('schnee.webp', { rep: 46, srgb: true }), normalMap: tex('schnee_n.webp', { rep: 46 }), color: 0xf4f8ff, roughness: 0.85 });
    const gr = mesh(new T.PlaneGeometry(200, 200), snowT, g); gr.rotation.x = -Math.PI / 2; gr.castShadow = false;
    strip(g, 'kiesel', 70, 4.2, 14, 0x8f8a86, 0.012).material.map.repeat.set(16, 1);
    yield;
    // Felswand hinter der Straße, oben Schnee
    const rm = rockMat(0x9aa0aa, 2), wall = [], caps = [];
    for (let i = 0; i < 24; i++) { const x = -34 + i * 3 + rr(-0.6, 0.6), r = rr(2.6, 3.6), h = rr(2.0, 2.7) * (Math.abs(x - 5.2) < 4 ? 1.05 : 1), z = -4.6 - rr(0, 1.4); wall.push([x, r * h * 0.42, z, r, r * h, r * 0.9, rr(-0.1, 0.1), rd() * TAU, rr(-0.1, 0.1)]); caps.push([x, r * h * 0.42 + r * h * 0.86, z - 0.3, r * 0.92, r * 0.3, r * 0.85, 0, rd() * TAU, 0]); }
    for (let i = 0; i < 16; i++) { const x = -34 + i * 4.6 + rr(-1, 1), r = rr(4, 6); wall.push([x, r * 1.1, -10 - rr(0, 3), r, r * 2.6, r, 0, rd() * TAU, 0]); caps.push([x, r * 1.1 + r * 2.3, -10.5, r * 0.8, r * 0.5, r * 0.8, 0, rd() * TAU, 0]); }
    many(rockGeo(0), rm, g, wall.filter((_, i) => i % 2 === 0)); many(rockGeo(1), rm, g, wall.filter((_, i) => i % 2 === 1));
    many(blobGeo(0), snow, g, caps);
    yield;
    // kleine Brocken und Schneewehen am Fuß der Wand und am Straßenrand
    const small = [], drifts = [];
    for (let i = 0; i < 30; i++) { const x = rr(-24, 24), back = i % 3 > 0, r = rr(0.25, 0.7); small.push([x, r * 0.3, back ? rr(-3.1, -2.4) : rr(2.5, 5.5), r, r * 0.75, r, 0, rd() * TAU, 0]); }
    for (let i = 0; i < 26; i++) { const x = rr(-26, 26), back = i % 2, r = rr(0.8, 1.8); drifts.push([x, -r * 0.12, back ? rr(-3.4, -2.6) : rr(2.6, 7), r * 1.4, r * 0.34, r, 0, rd() * TAU, 0]); }
    many(rockGeo(2), rm, g, small); many(blobGeo(1), snow, g, drifts);
    yield;
    // Pfosten mit Seil am Abgrund, mit Schneemützen
    const wood = mat(0x6a4a2e, 0.9), posts = [], hats = [], rope = [];
    for (let i = 0; i < 15; i++) { const x = -21 + i * 3; posts.push([x, 0.4, 2.45, 0.07, 0.8, 0.07]); hats.push([x, 0.83, 2.45, 0.13, 0.07, 0.13]); rope.push([x, 0.62, 2.45]); }
    many(CYL, wood, g, posts); many(SPH_LO, snow, g, hats);
    for (let i = 0; i < rope.length - 1; i++) { const a = rope[i], b = rope[i + 1]; if (b[0] - a[0] > 3.5) continue; mesh(tube([[a[0], a[1], a[2]], [(a[0] + b[0]) / 2, a[1] - 0.16, a[2]], [b[0], b[1], b[2]]], 0.015, { seg: 10, rad: 5 }), mat(0xb8a078, 0.9), g); }
    yield;
    // Wegweiser
    const sign = new T.Group(); sign.position.set(-2.6, 0, 2.8); g.add(sign);
    mesh(CYL, wood, sign, 0, 0.85, 0, 0.06, 1.7, 0.06); mesh(SPH_LO, snow, sign, 0, 1.72, 0, 0.12, 0.07, 0.12);
    board(sign, 'BERGPASS', 0.05, 1.42, 0.07, 0, 0.82, true); board(sign, 'SEILBAHN', -0.05, 1.12, 0.07, 0, 0.82, false);
    yield;
    // ferne Gipfel ringsum: kantig, oben weiß
    const pk = new T.Group(); g.add(pk);
    const peakM = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true, fog: true }), cR = new T.Color(0x7f8896), cS = new T.Color(0xf8fbff), cc = new T.Color();
    [[-52, -58, 20, 36], [-22, -70, 26, 48], [10, -62, 20, 38], [38, -66, 24, 44], [66, -52, 18, 30], [-78, -40, 18, 28], [-70, 30, 20, 30], [70, 34, 22, 34], [-30, 80, 26, 40], [26, 84, 24, 36]].forEach(([x, z, r, h], n) => {
      const ge = new T.ConeGeometry(r, h, 9, 5).toNonIndexed(), p = ge.attributes.position, col = new Float32Array(p.count * 3), v = new T.Vector3();
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 + Math.sin(v.y * 0.5 + n * 2 + Math.atan2(v.z, v.x) * 3) * 0.16; if (v.y < h / 2 - 0.1) p.setXYZ(i, v.x * k, v.y, v.z * k); }
      for (let i = 0; i < p.count; i += 3) { const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3 / h + 0.5, a = Math.atan2(p.getZ(i), p.getX(i)); cc.copy(y > 0.5 + Math.sin(a * 5 + n) * 0.09 ? cS : cR); for (let j = 0; j < 3; j++) cc.toArray(col, (i + j) * 3); }
      ge.setAttribute('color', new T.BufferAttribute(col, 3)); ge.computeVertexNormals();
      const m = mesh(ge, peakM, pk, x, h / 2 - 1, z); m.castShadow = false; m.receiveShadow = false;
    });
    yield;
    // Schneeflocken
    const NF = 420, fl = new T.InstancedMesh(SPH_XS, new T.MeshBasicMaterial({ color: 0xffffff }), NF), flD = Array.from({ length: NF }, () => ({ x: rr(-11, 11), z: rr(-5, 9), y: rd() * 7, s: rr(0.5, 1.1), p: rd() * 6 }));
    fl.castShadow = false; fl.frustumCulled = false; g.add(fl);
    yield;
    // Schneewechte oben an der Wand – sie bricht ab
    const AX = 5.2, cor = new T.Group(); cor.position.set(AX, 6.75, -3.2); g.add(cor);
    mesh(rockGeo(1), rm, g, AX, 5.0, -4.0, 3.6, 1.35, 2.3).rotation.y = 0.4; // Felsnase, auf der die Wechte sitzt
    [[0, 0, 0, 2.6, 0.75, 1.5], [-1.9, -0.1, 0.15, 1.6, 0.6, 1.2], [1.9, -0.12, 0.1, 1.7, 0.62, 1.25], [0.5, 0.32, -0.2, 1.7, 0.6, 1.1]].forEach(([x, y, z, a, b, c], i) => mesh(blobGeo(i % 2), snow, cor, x, y, z, a, b, c));
    yield;
    // Lawine: Schneebälle, die herunterpoltern, und der Schneeberg, der auf der Straße liegen bleibt
    const NB = 90, balls = new T.InstancedMesh(SPH_LO, snow, NB), bD = Array.from({ length: NB }, (_, i) => ({ x: AX + rr(-3.2, 3.2), dx: rr(-0.8, 0.8), z1: rr(-2.0, 2.3), r: i < 12 ? rr(0.07, 0.16) : rr(0.16, 0.5), d: i < 12 ? rr(0, 2.2) : rr(0, 1.3), b: rr(0.3, 1.0) }));
    balls.frustumCulled = false; g.add(balls);
    const mound = new T.Group(); mound.position.set(AX + 0.2, 0, -0.3); g.add(mound);
    [[0, 0.5, -0.4, 2.7, 1.9, 2.5], [-1.9, 0.2, 0.3, 1.9, 1.25, 2.1], [1.5, 0.25, 0.2, 1.8, 1.3, 2.0], [0.3, 0.2, 1.5, 2.2, 1.0, 1.4], [-0.6, 1.3, -1.6, 2.0, 1.6, 1.6]].forEach(([x, y, z, a, b, c], i) => mesh(blobGeo(i % 2), snow, mound, x, y, z, a, b, c));
    const cloud = puffs(g, 22, 0xf4f8ff), plop = mesh(SPH_LO, snow, g, 0, -5, 0, 0.09, 0.07, 0.09);
    const T_FALL = 9.0; // die Wechte bricht
    function play(t, X) {
      const { world } = X, { btank, baron, mtanks } = world;
      // Flocken
      flD.forEach((d, i) => { const y = 7 - ((d.y + t * 0.55 * d.s) % 7); put(fl, i, d.x + Math.sin(t * 0.8 + d.p) * 0.35, y, d.z, 0.022 * d.s); }); fl.instanceMatrix.needsUpdate = true;
      // Baron: kommt von rechts die Passstraße herauf, hält, lacht – bis es oben knirscht; dann nichts wie weg
      const stop = 1.0; let bx = lerp(15, stop, sm(seg(t, 0, 3.5))), mov = t < 3.5 ? 1 : 0;
      if (t > 9.4) { const k = seg(t, 9.4, 11.4); bx = lerp(stop, -18, k * (0.35 + 0.65 * k)); mov = 1; }
      X.placeTank(btank, bx, 0.15, Math.PI, t, mov); X.bossSmoke(t, mov, true, 0xf4f8ff);
      const laugh = t > 3.7 && t < 6.2 ? 1 : 0, scared = t > 6.9 && t < 9.5, duck = sm(seg(t, 9.3, 9.7));
      X.poseBaron(baron, t, scared ? { talk: t > 9 ? 1 : 0, armZ: 2.5 + Math.sin(t * 16) * 0.15, armX: -0.3 } : { laugh });
      if (scared) baron.arm2.rotation.set(0.3, 0, 2.5 + Math.cos(t * 16) * 0.15);
      X.baronLook(-6, 6, sm(seg(t, 3.5, 4.0)) * (1 - sm(seg(t, 6.3, 6.8)))); if (scared) { baron.g.rotation.y = wrap(Math.PI - Math.atan2(-3.5 - 0.15, AX - bx)) * sm(seg(t, 6.9, 7.3)); baron.head.rotation.z = 0.5 * sm(seg(t, 6.9, 7.3)); }
      X.baronDuck(duck);
      // Wechte: knirscht, bröckelt, bricht ab
      const crack = seg(t, 6.2, T_FALL), gone = sm(seg(t, T_FALL, T_FALL + 0.5));
      cor.position.set(AX + Math.sin(t * 43) * 0.03 * crack, 6.75 - crack * 0.2 - gone * 2.2, -3.2 + crack * 0.35 + gone * 1.2); cor.rotation.x = crack * 0.12 + gone * 0.7; cor.scale.setScalar(Math.max(0.001, 1 - gone));
      bD.forEach((d, i) => {
        const t0 = (i < 12 ? 6.6 : T_FALL + 0.05) + d.d, k = seg(t, t0, t0 + 0.95), land = seg(t, t0 + 0.95, t0 + 1.5);
        if (k <= 0) { put(balls, i, 0, -9, 0, 0.001); return; }
        const kk = k * k, y = lerp(6.6, d.r * 0.6, kk) + Math.sin(k * Math.PI * 3) * 0.25 * (1 - k) + (k >= 1 ? Math.abs(Math.sin(land * Math.PI)) * d.b * (1 - land) * 0.5 : 0);
        put(balls, i, d.x + d.dx * k, y, lerp(-2.4, d.z1, Math.pow(k, 1.5)) + land * 0.4 * (d.z1 > 0 ? 1 : -1), d.r, d.r, d.r, t * 5 + i, i, 0);
      }); balls.instanceMatrix.needsUpdate = true;
      const grow = sm(seg(t, T_FALL + 0.5, T_FALL + 2.0)); mound.visible = grow > 0; mound.scale.set(0.5 + grow * 0.5, Math.max(0.001, grow), 0.5 + grow * 0.5);
      cloud.forEach((p, i) => { const t0 = T_FALL + 0.3 + (i % 11) * 0.16, k = seg(t, t0, t0 + 2.6 + (i % 3) * 0.5), a = i * 2.4; pf(p, AX + Math.cos(a) * (1.2 + k * 2.6) * 1.3, 0.5 + (i % 4) * 0.5, -0.4 + Math.sin(a) * (1 + k * 2.2), k, 2.6 + (i % 3) * 0.7, 0.75, 0.5); });
      // Krümel und Flocke kommen zu spät: Vollbremsung vor dem Schneeberg
      const arrive = [12.0, 12.4], endX = [AX + 4.9, AX + 6.4], zz = [-0.55, 0.75];
      mtanks.forEach((tk, i) => {
        const k = seg(t, arrive[i] - 1.7, arrive[i]), e = 1 - (1 - k) * (1 - k), x = lerp(22, endX[i], e), mv = k > 0 && k < 1 ? 1 : 0, dip = k >= 1 ? Math.sin(Math.min(1, (t - arrive[i]) * 2.5) * Math.PI) * 0.07 : 0;
        tk.root.visible = t > arrive[0] - 1.8; X.placeTank(tk, x, zz[i], Math.PI, t, mv); tk.body.rotation.z = -dip; tk.hatch.rotation.z = 1.95;
        if (mv) for (let j = 0; j < 3; j++) { const q = ((t * 2 + j * 0.33 + i * 0.2) % 1); X.puff(26 + i * 3 + j, x + 0.3 + q * 0.4, 0.07, zz[i], q, 0.24, 0.6, 0xffffff); }
        const done = t - arrive[i];
        X.ride(i, t, { scared: done > 0 && done < 1.3 ? 1 : 0, earsBack: k < 1 ? 0.6 : 0, sad: done > 1.6, lookY: done > 1.9 ? (i ? -0.9 : 0.9) * sm(seg(done, 1.9, 2.3)) : 0, lookUp: done > 0.2 && done < 1.7 ? 0.35 : 0 });
      });
      // ein letzter Schneeklumpen plumpst Flocke auf den Kopf
      const pk2 = seg(t, 13.75, 14.15); if (pk2 > 0) { world.mice[1].head.getWorldPosition(P3); plop.position.set(P3.x, lerp(P3.y + 2.6, P3.y + 0.1, pk2 * pk2), P3.z); plop.scale.set(0.09 + (pk2 >= 1 ? 0.03 : 0), pk2 >= 1 ? 0.045 : 0.08, 0.09 + (pk2 >= 1 ? 0.03 : 0)); } else plop.position.y = -5;
      X.camShot([
        { t: 0, d: 3.6, from: [-6.2, 0.75, 1.5, 2.5, 1.3, -0.2], to: [-5.2, 0.9, 1.7, 1.5, 1.4, -0.2], fov: 40 },            // er rollt die Passstraße herauf
        { t: 3.6, d: 2.6, from: [-2.3, 2.3, 2.5, 1.35, 2.05, 0.1], to: [-2.0, 2.25, 2.2, 1.35, 2.05, 0.1], fov: 30 },         // „Über den Bergpass kriegt ihr mich nie!“
        { t: 6.2, d: 2.8, from: [-1.8, 0.6, 7.2, 3.9, 4.6, -3.0], to: [-0.6, 0.55, 6.2, 4.7, 5.6, -3.2], fov: 50, shake: 0.03, grow: true }, // oben knirscht der Schnee
        { t: 9.0, d: 2.6, from: [0.6, 1.5, 9.4, 3.2, 1.9, 0], to: [1.6, 1.7, 10.2, 4.0, 2.1, 0], fov: 46, shake: 0.06 },    // die Lawine donnert herunter, der Baron gibt Gas
        { t: 11.6, d: 1.6, from: [AX + 10.2, 0.62, 1.9, AX + 4.2, 0.9, 0], to: [AX + 9.8, 0.7, 1.8, AX + 4.0, 1.1, -0.1], fov: 38 }, // zu spät: Vollbremsung
        { t: 13.2, d: 1.8, from: [AX + 3.5, 0.9, 2.0, AX + 5.5, 0.45, 0.05], to: [AX + 3.7, 0.8, 1.8, AX + 5.5, 0.45, 0.05], fov: 36 }, // die beiden starren den Schneeberg an
      ], t);
    }
    const mood = { sky: 'tag', tint: 0xf4f8ff, rot: 1.0, sun: 0xfff4e6, si: 2.9, hemi: 1.35, hemiG: 0xbfd0e6, fog: 0xe4ecf6, fn: 22, ff: 150, env: 0.5, exp: 1.0, sunPos: [8, 13, 9] };
    return { g, mood, play, obst: (t) => (t > T_FALL + 1.2 ? [['Schneeberg', AX + 0.2, -0.3, 3.0]] : []) };
  }

  // =====================================================================================
  // 2) NEBELSUMPF – auf dem Bohlensteg taucht neben dem Baron die Schnappkröte auf
  // =====================================================================================
  function makeToad() {
    const g = new T.Group(), skin = new T.MeshStandardMaterial({ color: 0x4f6b32, roughness: 0.45 }), belly = mat(0xc9c08a, 0.6), dark = mat(0x34481f, 0.6);
    mesh(blobGeo(0), skin, g, 0, 0, 0, 0.62, 0.3, 0.5); // Rücken
    const jaw = new T.Group(); jaw.position.set(-0.25, -0.02, 0); g.add(jaw);
    mesh(SPH, belly, jaw, 0.42, -0.06, 0, 0.5, 0.13, 0.46); mesh(SPH, new T.MeshStandardMaterial({ color: 0xb8405a, roughness: 0.5 }), jaw, 0.42, -0.02, 0, 0.44, 0.07, 0.4);
    const top = new T.Group(); top.position.set(-0.25, 0.02, 0); g.add(top);
    mesh(SPH, skin, top, 0.44, 0.07, 0, 0.52, 0.17, 0.47);
    const eyes = [-1, 1].map((k) => { const e = new T.Group(); e.position.set(0.5, 0.26, 0.24 * k); top.add(e); mesh(SPH, skin, e, -0.07, -0.05, 0, 0.12, 0.11, 0.12); mesh(SPH, glowMat(0xffd23a, 1.3), e, 0.02, 0.0, 0, 0.125, 0.125, 0.125); mesh(SPH_LO, mat(0x0a0a0a, 0.2), e, 0.105, 0.0, 0, 0.035, 0.03, 0.095); const lid = mesh(HEMI, skin, e, 0.02, 0, 0, 0.133, 0.133, 0.133); return { e, lid }; });
    const warts = []; for (let i = 0; i < 16; i++) { const a = rd() * TAU, r = rr(0.1, 0.5); warts.push([Math.cos(a) * r * 1.0 - 0.1, 0.27 - r * r * 0.5, Math.sin(a) * r * 0.8, rr(0.03, 0.06)]); } many(SPH_XS, dark, g, warts);
    for (const k of [-1, 1]) { mesh(SPH_LO, skin, g, -0.3, -0.12, 0.46 * k, 0.3, 0.14, 0.2); mesh(SPH_LO, skin, g, 0.3, -0.14, 0.44 * k, 0.16, 0.1, 0.14); }
    return { g, jaw, top, eyes };
  }
  function* makeSumpfG(scene) {
    const g = new T.Group(); scene.add(g); sd = 33;
    yield;
    // trübes Wasser, darunter Schlamm; Inseln aus Matsch
    ground(g, 'matsch', 40, 0x6a5a40, { y: -0.35 });
    const wn = tex('matsch_n.webp', { rep: 30 }), water = mesh(new T.PlaneGeometry(180, 180), new T.MeshPhysicalMaterial({ color: 0x2c3a24, roughness: 0.16, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.1, normalMap: wn, normalScale: new T.Vector2(0.25, 0.25), transparent: true, opacity: 0.9 }), g, 0, 0, 0);
    water.rotation.x = -Math.PI / 2; water.castShadow = false;
    const mud = new T.MeshStandardMaterial({ color: 0x4a3b26, roughness: 0.75 }), isl = [];
    for (let i = 0; i < 22; i++) { const a = rd() * TAU, r = rr(4, 22), x = Math.cos(a) * r, z = Math.sin(a) * r - 6, s = rr(1.2, 3.4); if (Math.abs(x) < 2.6 + s) continue; isl.push([x, -0.12, z, s, 0.3, s * rr(0.6, 1), 0, rd() * TAU, 0]); }
    many(blobGeo(1), mud, g, isl);
    yield;
    // Bohlensteg auf Pfählen, mit Geländer aus Stangen
    const DECK = 0.46, pm = new T.MeshStandardMaterial({ map: tex('planken.webp', { rep: 1, srgb: true }), normalMap: tex('planken_n.webp', { rep: 1 }), roughness: 0.9 }), log = mat(0x5a4630, 0.9); pm.color.setRGB(1.7, 1.55, 1.35);
    const pl = [], po = [];
    for (let z = -46; z < 30; z += 0.47) pl.push([rr(-0.06, 0.06), DECK - 0.04 + rr(-0.01, 0.01), z, 3.3 + rr(-0.15, 0.15), 0.08, 0.42, 0, rr(-0.03, 0.03), rr(-0.012, 0.012)]);
    many(BOX, pm, g, pl);
    for (let z = -45; z < 30; z += 3) for (const k of [-1, 1]) { po.push([k * 1.5, 0.15, z, 0.09, 1.5, 0.09]); }
    many(CYL, log, g, po);
    for (const k of [-1, 1]) { const b = mesh(CYL, log, g, k * 1.5, DECK - 0.14, -8, 0.07, 76, 0.07); b.rotation.x = Math.PI / 2; }
    yield;
    // Schilf und Rohrkolben in Büscheln, Seerosenblätter
    const reed = [], cat = [], pad = [];
    for (let c = 0; c < 46; c++) { const a = rd() * TAU, r = rr(2.4, 20), cx = Math.cos(a) * r, cz = Math.sin(a) * r - 5; if (Math.abs(cx) < 2.1) continue; if (Math.abs(cx) < 6.8 && cz > -4.6) continue; const n = 6 + Math.floor(rd() * 9);
      for (let i = 0; i < n; i++) { const x = cx + rr(-0.5, 0.5), z = cz + rr(-0.5, 0.5), h = rr(0.7, 1.7); reed.push([x, h / 2 - 0.05, z, 0.022, h, 0.022, rr(-0.12, 0.12), 0, rr(-0.12, 0.12)]); if (i % 4 === 0) cat.push([x, h - 0.02, z, 0.035, 0.2, 0.035]); } }
    many(CONE, new T.MeshStandardMaterial({ color: 0x6f8a3e, roughness: 0.8 }), g, reed).castShadow = false; many(CYL, mat(0x4a2e18, 0.9), g, cat);
    for (let i = 0; i < 46; i++) { const a = rd() * TAU, r = rr(2.6, 14); const x = Math.cos(a) * r, z = Math.sin(a) * r - 4; if (Math.abs(x) < 2.0) continue; pad.push([x, 0.012, z, rr(0.14, 0.3), 0.01, rr(0.14, 0.3), 0, rd() * TAU, 0]); }
    many(new T.CylinderGeometry(1, 1, 1, 14, 1, false, 0.3, TAU - 0.6), new T.MeshStandardMaterial({ color: 0x4f8a3a, roughness: 0.5 }), g, pad).castShadow = false;
    yield;
    // kahle Sumpfbäume
    const dead = mat(0x3c3630, 0.95);
    [[-5.5, -7, 1.0], [6.5, -4, 1.2], [-9, -1, 0.9], [9.5, -12, 1.3], [-4.2, -16, 1.1], [4.6, -20, 1.0], [-12, -12, 1.4], [13, -3, 1.1], [-7, 4, 0.9], [7.5, 5, 1.0], [-3.6, -27, 1.2], [5.5, -32, 1.3]].forEach(([x, z, k], n) => {
      const tr = new T.Group(); tr.position.set(x, -0.1, z); tr.scale.setScalar(k); tr.rotation.y = n * 1.3; g.add(tr);
      const lean = rr(-0.3, 0.3); mesh(tube([[0, 0, 0], [lean * 0.4, 1.3, 0.1], [lean, 2.7, -0.1], [lean * 1.3, 4.2, 0.1]], 0.2, { seg: 10, rad: 7, taper: 0.3 }), dead, tr);
      for (let b = 0; b < 4; b++) { const y = 1.6 + b * 0.65, a = b * 1.9 + n, L = rr(0.9, 1.6); mesh(tube([[lean * y / 3.5, y, 0], [lean * y / 3.5 + Math.cos(a) * L * 0.5, y + 0.3, Math.sin(a) * L * 0.5], [lean * y / 3.5 + Math.cos(a) * L, y + 0.25 + rr(0, 0.5), Math.sin(a) * L]], 0.06, { seg: 6, rad: 5, taper: 0.25 }), dead, tr); }
    });
    yield;
    // Pumpen des Ministers im Nebel: Kessel, Kolben, Rohr, rote Warnlampe
    const steel = new T.MeshStandardMaterial({ color: 0x55665c, roughness: 0.45, metalness: 0.6, map: tex('rost.webp', { rep: 2, srgb: true }) }), rust = mat(0x8a5a3a, 0.8, 0.2), pumps = [];
    [[-7.5, -15, 1.25], [6.5, -22, 1.5], [-3.5, -34, 1.7]].forEach(([x, z, k]) => {
      const p = new T.Group(); p.position.set(x, -0.1, z); p.scale.setScalar(k); g.add(p);
      mesh(CYL, rust, p, 0, 0.3, 0, 1.05, 0.6, 1.05); mesh(CYL, steel, p, 0, 1.7, 0, 0.8, 2.8, 0.8); mesh(lathe([[0.8, 0], [0.7, 0.25], [0.4, 0.4], [0.34, 0.5]], 24, false), steel, p, 0, 3.1, 0);
      for (const y of [0.9, 1.7, 2.5]) mesh(new T.TorusGeometry(0.81, 0.035, 6, 28), rust, p, 0, y, 0).rotation.x = Math.PI / 2;
      const piston = mesh(CYL, new T.MeshStandardMaterial({ color: 0xc0c8d0, roughness: 0.25, metalness: 0.9 }), p, 0, 3.9, 0, 0.26, 1.6, 0.26), head = mesh(CYL, rust, piston, 0, 0.5, 0, 1.9, 0.12, 1.9);
      const pipe = mesh(new T.TorusGeometry(0.95, 0.13, 8, 20, Math.PI), rust, p, 0.95, 1.6, 0); pipe.rotation.y = Math.PI / 2;
      const lamp = mesh(SPH_LO, new T.MeshStandardMaterial({ color: 0xff3020, emissive: 0xff2010, emissiveIntensity: 2, fog: false }), p, 0.55, 3.25, 0.55, 0.14, 0.14, 0.14);
      pumps.push({ p, piston, lamp, x, z, k });
    });
    const toad = makeToad(); toad.g.scale.setScalar(1.55); g.add(toad.g);
    const NBU = 14, bub = new T.InstancedMesh(SPH_XS, new T.MeshPhysicalMaterial({ color: 0xcfe0c0, roughness: 0.1, transparent: true, opacity: 0.6 }), NBU); bub.castShadow = false; bub.frustumCulled = false; g.add(bub);
    const mist = puffs(g, 14, 0xb9c8b0), steam = puffs(g, 9, 0xe8efe4), splash = puffs(g, 8, 0xc8d4b8);
    const TZ = -1.0; // hier hält der Baron
    function play(t, X) {
      const { world } = X, { btank, baron, mtanks } = world;
      wn.offset.set(t * 0.004, t * 0.006);
      pumps.forEach((p, k) => { const s = Math.sin(t * 2.6 + k * 1.9); p.piston.position.y = 3.9 + s * 0.5; p.lamp.material.emissiveIntensity = Math.sin(t * 6 + k) > 0 ? 3.2 : 0.2; for (let i = 0; i < 3; i++) { const q = ((t * 0.35 + i / 3 + k * 0.2) % 1); pf(steam[k * 3 + i], p.x, (4.4 + q * 1.4) * p.k, p.z, q, 2.2 * p.k, 0.4, 1.2); } });
      mist.forEach((p, i) => { const q = ((t * 0.035 + i / 14) % 1), a = i * 2.4; pf(p, Math.cos(a) * 7 + (q - 0.5) * 6, 0.35, Math.sin(a) * 6 - 5, q, 4.5, 0.2, 0.1); });
      // Baron: rollt auf dem Steg aus dem Nebel auf die Kamera zu, hält, lacht – dann quakt es hinter ihm
      let bz = lerp(-30, TZ, sm(seg(t, 0, 3.5))), mov = t < 3.5 ? 1 : 0;
      const jump = t > 9.35 && t < 9.9 ? Math.sin(seg(t, 9.35, 9.9) * Math.PI) * 0.16 : 0;
      if (t > 9.9) { const k = seg(t, 9.9, 11.6); bz = lerp(TZ, 26, k * (0.3 + 0.7 * k)); mov = 1; }
      X.placeTank(btank, 0, bz, Math.PI / 2, t, mov); btank.root.position.y = DECK + jump; X.bossSmoke(t, mov, true, false);
      const laugh = (t > 5.0 && t < 6.3) || (t > 7.0 && t < 9.2) ? 1 : 0, fright = t > 9.3;
      X.poseBaron(baron, t, fright ? { talk: 1, armZ: 2.5 + Math.sin(t * 17) * 0.15, armX: -0.3 } : { laugh, talk: t > 3.7 && t < 5.0 ? 1 : 0 }); if (fright) baron.arm2.rotation.set(0.3, 0, 2.5 + Math.cos(t * 17) * 0.15);
      if (fright) X.baronLook(TX, toadZ, sm(seg(t, 9.3, 9.5)) * (1 - sm(seg(t, 10.1, 10.5)))); else X.baronLook(2.2, 4.6, sm(seg(t, 3.5, 4.0)) * (1 - sm(seg(t, 6.3, 6.8))));
      // Schnappkröte: Blasen, Augen, dann der ganze Kopf – und ein lautes Quak; später taucht sie neben den Mäusen wieder auf
      const second = t > 12.2, tx = second ? 2.65 : TX, tz = second ? -5.2 : toadZ;
      const up = second ? sm(seg(t, 12.7, 13.4)) * 0.47 : sm(seg(t, 7.1, 7.8)) * 0.45 + sm(seg(t, 8.5, 9.1)) * 0.55 - sm(seg(t, 10.5, 11.1));
      toad.g.position.set(tx, -0.66 + up * 0.72 + Math.sin(t * 2.2) * 0.012, tz); toad.g.rotation.y = second ? -2.0 : -2.1;
      const quak = second ? 0 : Math.sin(seg(t, 9.25, 9.85) * Math.PI); toad.jaw.rotation.z = -quak * 0.12; toad.top.rotation.z = quak * 0.8;
      const bl = second ? (t > 14.1 && t < 14.25) : (t > 8.0 && t < 8.15); toad.eyes.forEach((e) => { e.lid.rotation.z = bl ? -1.2 : 0.75; }); // Lid: halbe Kugel, klappt zum Blinzeln nach vorn
      for (let i = 0; i < NBU; i++) { const t0 = (second ? 12.2 : 6.4) + (i % 7) * 0.13, k = ((t - t0) * 1.1 + i * 0.37) % 1, on = t > t0 && t < (second ? 13.0 : 7.5); put(bub, i, tx + Math.sin(i * 2.4) * 0.35, on ? -0.05 + k * 0.12 : -3, tz + Math.cos(i * 1.7) * 0.3, on ? 0.02 + 0.03 * Math.sin(k * Math.PI) : 0.001); } bub.instanceMatrix.needsUpdate = true;
      splash.forEach((p, i) => { const t0 = 10.55 + (i % 4) * 0.07, k = seg(t, t0, t0 + 0.9), a = i * 0.8; pf(p, TX + Math.cos(a) * 0.5 * (0.4 + k), 0.1, toadZ + Math.sin(a) * 0.5 * (0.4 + k), k, 0.9, 0.55, 1.4); });
      // Krümel und Flocke kommen hintereinander über den Steg – und neben ihnen blinzeln zwei gelbe Augen
      const arrive = [12.6, 12.95], endZ = [-4.1, -5.95];
      mtanks.forEach((tk, i) => {
        const k = seg(t, arrive[i] - 1.8, arrive[i]), e = 1 - (1 - k) * (1 - k), z = lerp(-22, endZ[i], e), mv = k > 0 && k < 1 ? 1 : 0;
        tk.root.visible = t > arrive[0] - 1.85; X.placeTank(tk, i ? 0.25 : -0.2, z, Math.PI / 2, t, mv); tk.root.position.y = DECK; tk.hatch.rotation.z = 1.95;
        const d = t - arrive[i]; X.ride(i, t, { scared: d > 0.9 ? 1 : 0, earsBack: d > 0.9 ? 0.7 : 0, lookY: d > 0.8 ? 0.85 * sm(seg(d, 0.8, 1.1)) : 0, cover: i === 1 && d > 1.3 });
      });
      X.camShot([
        { t: 0, d: 3.6, from: [2.9, 0.75, 6.2, 0, 1.7, -3], to: [2.4, 0.95, 5.0, 0, 1.75, -2], fov: 42 },                // aus dem Nebel
        { t: 3.6, d: 2.8, from: [2.1, 2.75, 3.0, 0, 2.5, TZ - 0.25], to: [1.8, 2.7, 2.6, 0, 2.5, TZ - 0.25], fov: 30 },  // „Im Sumpf wartet mein Freund, der Minister.“
        { t: 6.4, d: 2.9, from: [5.4, 0.9, 2.6, 1.3, 1.0, -1.5], to: [5.0, 0.8, 2.2, 1.5, 0.9, -1.5], fov: 40 },       // hinter ihm blubbert es
        { t: 9.3, d: 2.4, from: [5.0, 0.8, 2.2, 1.5, 0.9, -1.5], to: [5.6, 1.0, 2.8, 1.0, 1.1, -0.8], fov: 42, shake: 0.05 }, // QUAK! – und weg ist er
        { t: 11.7, d: 3.3, from: [4.9, 1.2, -1.9, 1.0, 0.55, -5.4], to: [4.5, 1.1, -2.3, 1.0, 0.55, -5.4], fov: 36 },       // die Mäuse und die Augen im Wasser
      ], t);
    }
    const TX = 2.75, toadZ = -1.2;
    const mood = { sky: 'nebel', tint: 0xa8b89c, rot: 0, sun: 0xe4f0c8, si: 2.2, hemi: 1.05, hemiG: 0x3a4a2e, fog: 0x9fb39a, fn: 6, ff: 42, env: 0.3, exp: 1.0, sunPos: [7, 12, 8] };
    return { g, mood, play, obst: () => [] };
  }

  // =====================================================================================
  // 3) FINSTERER WALD – die Laternen gehen aus, und im Baum öffnen sich zwei große gelbe Augen: Uhu Unhold
  // =====================================================================================
  function makeOwl() {
    const g = new T.Group(), fe = new T.MeshStandardMaterial({ color: 0x6a5238, roughness: 0.85 }), fe2 = mat(0xb89a6a, 0.85), dk = mat(0x3a2a1a, 0.8);
    mesh(lathe([[0.02, 0], [0.26, 0.1], [0.33, 0.35], [0.3, 0.62], [0.2, 0.8], [0.02, 0.86]], 24), fe, g);
    mesh(SPH, fe2, g, 0.13, 0.36, 0, 0.22, 0.3, 0.24);
    const head = new T.Group(); head.position.set(0.02, 0.92, 0); g.add(head);
    mesh(SPH, fe, head, 0, 0, 0, 0.3, 0.26, 0.31);
    for (const k of [-1, 1]) { const tf = mesh(CONE, dk, head, -0.02, 0.25, 0.2 * k, 0.07, 0.24, 0.05); tf.rotation.x = 0.35 * k;
      mesh(CYL, fe2, head, 0.24, 0.02, 0.125 * k, 0.125, 0.03, 0.125).rotation.z = Math.PI / 2; }
    const eyes = [-1, 1].map((k) => { const e = mesh(SPH, new T.MeshStandardMaterial({ color: 0xffd23a, emissive: 0xffc020, emissiveIntensity: 3.5, fog: false }), head, 0.255, 0.02, 0.125 * k, 0.03, 0.095, 0.095); mesh(SPH_LO, new T.MeshBasicMaterial({ color: 0x050505, fog: false }), e, 0.85, 0, 0, 0.4, 0.3, 0.3); return e; });
    mesh(CONE, mat(0xd8a030, 0.4), head, 0.3, -0.07, 0, 0.035, 0.1, 0.045).rotation.z = -Math.PI / 2 - 0.5;
    const wings = [-1, 1].map((k) => { const w = new T.Group(); w.position.set(0, 0.66, 0.26 * k); g.add(w); mesh(SPH, fe, w, -0.02, -0.02, 0.36 * k, 0.26, 0.05, 0.42); mesh(SPH, dk, w, -0.1, -0.03, 0.72 * k, 0.2, 0.035, 0.3); return w; });
    for (const k of [-1, 1]) mesh(SPH_LO, mat(0xd8a030, 0.5), g, 0.08, 0.0, 0.1 * k, 0.07, 0.03, 0.05);
    const glow = new T.Sprite(new T.SpriteMaterial({ map: glowTex('rgba(255,210,70,.9)', 'rgba(255,190,40,0)'), transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })); glow.position.set(0.3, 0.02, 0); glow.scale.set(0.9, 0.45, 1); head.add(glow);
    return { g, head, eyes, wings, glow };
  }
  function* makeNachtG(scene) {
    const g = new T.Group(); scene.add(g); sd = 47;
    ground(g, 'laub', 44, 0x6f7488);
    const path = strip(g, 'weg', 80, 4.0, 14, 0x8a8494, 0.012); path.rotation.z = Math.PI / 2; path.material.map.repeat.set(18, 1);
    yield;
    // alte Bäume links und rechts des Wegs: dicke Stämme mit Wurzeln, dunkle Kronen
    const bark = new T.MeshStandardMaterial({ color: 0x3e3430, roughness: 0.95, normalMap: tex('rinde_n.webp', { rep: 3 }), normalScale: new T.Vector2(2, 2) }), crown = mat(0x16281c, 0.9), tr = [], cr = [], rt = [], trunks = [];
    for (let i = 0; i < 84; i++) { const side = i % 2 ? 1 : -1, z = 34 - i * 0.95 + rr(-0.5, 0.5), x = side * rr(3.0, 13), r = rr(0.22, 0.5), h = rr(5, 8);
      if (Math.hypot(x - 2.9, z + 9) < 1.6) continue;
      tr.push([x, h / 2, z, r, h, r, rr(-0.04, 0.04), 0, rr(-0.04, 0.04)]); trunks.push([x, z, r]);
      for (let k = 0; k < 3; k++) cr.push([x + rr(-1.2, 1.2), h + rr(-0.6, 1.2), z + rr(-1.2, 1.2), rr(1.4, 2.4), rr(1.0, 1.6), rr(1.4, 2.4), 0, rd() * TAU, 0]);
      for (let k = 0; k < 4; k++) { const a = k * 1.6 + i; rt.push([x + Math.cos(a) * r * 1.2, 0.12, z + Math.sin(a) * r * 1.2, r * 0.5, 0.5, r * 0.5, Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9]); } }
    many(new T.CylinderGeometry(0.8, 1, 1, 10), bark, g, tr); many(blobGeo(0), crown, g, cr).castShadow = false; many(CONE, bark, g, rt);
    const fern = []; for (let i = 0; i < 160; i++) { const side = i % 2 ? 1 : -1, x = side * rr(2.3, 9), z = rr(-22, 14); fern.push([x, 0.14, z, rr(0.25, 0.5), rr(0.12, 0.3), rr(0.25, 0.5), 0, rd() * TAU, 0]); }
    many(blobGeo(1), mat(0x1f3a22, 0.9), g, fern).castShadow = false;
    yield;
    // Laternen am Weg
    const iron = mat(0x1c1c22, 0.5, 0.7), LZ = [8, 4, 0, -4, -8], lan = LZ.map((z, i) => {
      const s = i % 2 ? 1 : -1, l = new T.Group(); l.position.set(s * 2.25, 0, z); g.add(l);
      mesh(CYL, iron, l, 0, 0.9, 0, 0.035, 1.8, 0.035); mesh(tube([[0, 1.8, 0], [-s * 0.12, 1.98, 0], [-s * 0.36, 1.95, 0]], 0.022, { seg: 8, rad: 5 }), iron, l);
      const box = new T.Group(); box.position.set(-s * 0.36, 1.72, 0); l.add(box);
      mesh(CONE, iron, box, 0, 0.15, 0, 0.13, 0.1, 0.13); mesh(CYL, iron, box, 0, -0.13, 0, 0.09, 0.03, 0.09);
      const glass = mesh(CYL, new T.MeshStandardMaterial({ color: 0xffe0a0, emissive: 0xffb040, emissiveIntensity: 3, roughness: 0.3, fog: false }), box, 0, 0, 0, 0.08, 0.22, 0.08);
      const halo = new T.Sprite(new T.SpriteMaterial({ map: glowTex('rgba(255,200,110,.85)', 'rgba(255,170,60,0)'), transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })); halo.scale.setScalar(1.5); box.add(halo);
      return { z, x: -s * 0.36 + s * 2.25, glass, halo, off: 0 };
    });
    yield;
    // der Uhubaum: knorriger Riese mit Astloch und einem dicken Ast
    const big = new T.Group(); big.position.set(2.9, 0, -9); g.add(big);
    mesh(lathe([[1.15, 0], [0.8, 0.5], [0.62, 1.6], [0.56, 3.4], [0.5, 5.2], [0.62, 6.4]], 14), bark, big);
    mesh(tube([[0, 3.3, 0], [-0.8, 3.45, 0.5], [-1.7, 3.3, 0.9], [-2.4, 3.5, 1.1]], 0.17, { seg: 12, rad: 7, taper: 0.5 }), bark, big);
    mesh(SPH_LO, new T.MeshBasicMaterial({ color: 0x050403 }), big, -0.5, 2.3, 0.33, 0.12, 0.3, 0.2);
    for (let k = 0; k < 6; k++) mesh(blobGeo(k % 2), crown, big, rr(-2, 2), 6.6 + rr(-0.3, 1.2), rr(-2, 2), rr(1.8, 2.8), 1.4, rr(1.8, 2.8)).castShadow = false;
    const owl = makeOwl(); owl.g.scale.setScalar(1.15); g.add(owl.g);
    const PERCH = [2.9 - 1.25, 3.56, -9 + 0.72];
    yield;
    // viele Augenpaare im Dunkeln (Schattenschleicher)
    const eyeM = new T.SpriteMaterial({ map: glowTex('rgba(255,235,120,1)', 'rgba(255,200,40,0)'), transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false });
    const pairs = [[-2.6, 0.55, 6.6], [2.7, 0.8, 7.4], [-3.6, 1.2, 8.8], [3.6, 0.5, 9.4], [-2.2, 0.4, 9.6], [2.4, 1.5, 10.6], [-4.6, 0.7, 7.2], [4.6, 1.1, 8.2], [-3.2, 1.7, 11.5], [3.2, 0.45, 12], [-1.3, 0.5, 12.6], [1.3, 0.9, 13.4], [-5.2, 1.9, 10], [5.4, 1.8, 11]].map(([x, y, z], i) => { const p = new T.Group(); p.position.set(x, y, z); g.add(p); for (const k of [-1, 1]) { const s = new T.Sprite(eyeM); s.position.x = k * 0.1; s.scale.set(0.16, 0.1, 1); p.add(s); } p.userData.at = 13.0 + i * 0.13; return p; });
    yield;
    // Lichtkegel: Suchscheinwerfer des Barons, Lämpchen der Mäusepanzer
    const beamM = new T.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: 0.06, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false });
    const beamG = new T.ConeGeometry(1, 1, 20, 1, true); beamG.translate(0, -0.5, 0); beamG.rotateZ(-Math.PI / 2); // Spitze im Ursprung, Kegel nach +x
    const beams = [0, 1, 2].map((i) => { const b = mesh(beamG, beamM, g); b.castShadow = b.receiveShadow = false; return b; });
    const moon = new T.Sprite(new T.SpriteMaterial({ map: glowTex('rgba(255,252,235,1)', 'rgba(200,215,255,0)'), transparent: true, depthWrite: false, fog: false })); moon.position.set(-16, 22, -60); moon.scale.setScalar(13); g.add(moon);
    const TZ = -3.6;
    function play(t, X) {
      const { world } = X, { btank, baron, mtanks } = world, L = world.party;
      // Baron fährt in den Wald hinein, von der Kamera weg; hinter ihm gehen die Laternen aus
      let bz = lerp(13, TZ, sm(seg(t, 0, 3.5))), mov = t < 3.5 ? 1 : 0;
      if (t > 10.7) { const k = seg(t, 10.7, 12.2); bz = lerp(TZ, -34, k * k); mov = 1; }
      X.placeTank(btank, 0, bz, -Math.PI / 2, t, mov); X.bossSmoke(t, mov, true, 0x8a8494);
      lan.forEach((l, i) => { const t0 = i < 3 ? 0.9 + i * 0.95 : i === 3 ? 6.4 : 8.9, k = t - t0, on = k < 0 ? 1 : k < 0.45 ? (Math.sin(k * 60) > 0 ? 0.25 : 1) : 0; l.on = on; l.glass.material.emissiveIntensity = on * 3; l.glass.material.color.setScalar(0.06 + on * 0.94); l.halo.material.opacity = on * 0.9; });
      const lit = lan.filter((l) => l.on > 0).slice(0, 2);
      [1, 2].forEach((n, j) => { const l = lit[j]; if (l && t < 9.3) { L[n].color.set(0xffb050); L[n].intensity = 14 * l.on; L[n].distance = 9; L[n].position.set(l.x, 1.7, l.z); } else if (t < 9.3) L[n].intensity = 0; else if (n === 2) L[n].intensity = 0; });
      // Scheinwerferkegel des Barons
      const sweep = t > 3.6 && t < 6.4 ? Math.sin(t * 1.7) * 0.5 : t >= 6.4 && t < 9.2 ? 0.5 * sm(seg(t, 6.4, 7.0)) : 0, ba = -Math.PI / 2 + sweep, bx0 = 0.2, by0 = 1.55;
      beams[0].visible = bz > -30; beams[0].position.set(bx0, by0, bz - 1.2); beams[0].rotation.set(0, -ba, -0.14); beams[0].scale.set(9, 2.4, 2.4);
      L[0].color.set(0xfff0c0); L[0].intensity = bz > -30 ? 9 : 0; L[0].distance = 10; L[0].position.set(bx0 + Math.cos(ba) * 4.5, 1.0, bz - 1.2 + Math.sin(ba) * 4.5);
      // er ist nicht gern im Dunkeln: schaut sich um, schlottert – bis er seinen Freund erkennt
      const afraid = t > 6.5 && t < 8.4, glad = t > 8.4 && t < 10.5, duck = Math.sin(seg(t, 9.75, 10.5) * Math.PI);
      X.poseBaron(baron, t, glad ? { laugh: 1 } : { talk: t > 3.7 && t < 6.3 ? 1 : 0, lookY: afraid ? 0 : Math.sin(t * 2.1) * 0.5 * seg(t, 3.5, 4) });
      if (t < 6.4) X.baronLook(-1.9, -8.2, sm(seg(t, 3.5, 4.0))); else X.baronLook(PERCH[0], PERCH[2], 1);
      if (afraid) { baron.g.rotation.z = Math.sin(t * 38) * 0.035; baron.head.rotation.z = 0.35; } else baron.g.rotation.z = 0; if (glad) baron.head.rotation.z = 0.3 * (1 - duck);
      X.baronDuck(duck * 0.8);
      // Uhu: Augen auf (7.0), breitet die Flügel aus (9.2), stößt herab und fliegt dicht über die Kamera hinweg
      const fly = seg(t, 9.3, 11.35), fp = X.route([[0, PERCH[0], PERCH[2]], [0.3, 0.9, -6.4], [0.62, 0.15, TZ + 0.4], [1, -1.15, 1.9]], fly);
      const fy = fly <= 0 ? PERCH[1] : lerp(PERCH[1], 2.75, sm(seg(fly, 0, 0.5))) - Math.sin(seg(fly, 0.35, 0.9) * Math.PI) * 0.0 - sm(seg(fly, 0.62, 1)) * 0.75;
      owl.g.visible = t > 6.3 && t < 11.4; owl.g.position.set(fp.x, fy + (fly <= 0 ? Math.sin(t * 1.4) * 0.008 : 0), fp.z); owl.g.rotation.set(0, fly > 0 ? -fp.a : -Math.atan2(TZ - PERCH[2], 0 - PERCH[0]), fly > 0 ? -0.5 * Math.sin(Math.min(1, fly * 1.6) * Math.PI) - 0.25 : 0);
      const open = sm(seg(t, 7.0, 7.3)) * ((t > 8.1 && t < 8.22) ? 0.05 : 1); owl.eyes.forEach((e) => { e.scale.y = Math.max(0.004, 0.095 * open); }); owl.glow.material.opacity = open * 0.8;
      const flap = fly > 0 ? Math.sin(t * 13) * 0.75 : -1.25 + sm(seg(t, 9.0, 9.3)) * 1.25; owl.wings.forEach((w, k) => { w.rotation.x = (k ? -1 : 1) * flap; });
      owl.head.rotation.y = fly > 0 ? 0 : Math.sin(t * 0.9) * 0.25 * open;
      // Krümel und Flocke: Lämpchen an, hinein in den Wald – und überall öffnen sich Augen
      const arrive = [12.7, 12.95], endZ = [5.7, 6.4], xx = [-0.75, 0.75];
      mtanks.forEach((tk, i) => {
        const k = seg(t, arrive[i] - 1.5, arrive[i]), e = 1 - (1 - k) * (1 - k), z = lerp(15, endZ[i], e), mv = k > 0 && k < 1 ? 1 : 0;
        tk.root.visible = t > arrive[0] - 1.55; X.placeTank(tk, xx[i], z, -Math.PI / 2, t, mv); tk.hatch.rotation.z = 1.95;
        const d = t - arrive[i], look = d > 0.5 ? Math.sin((t + i * 0.7) * 3.1) * 0.9 : 0; X.ride(i, t, { scared: d > 0.4 ? 1 : 0, earsBack: d > 0.4 ? 0.8 : 0, lookY: look });
        const b = beams[1 + i]; b.visible = tk.root.visible; b.position.set(xx[i], 0.3, z - 0.5); b.rotation.set(0, Math.PI / 2, -0.06); b.scale.set(3.2, 0.5, 0.5);
      });
      if (t > 9.3 && t <= 11.6) { L[1].color.set(0x9fb4ff); L[1].intensity = 12; L[1].distance = 12; L[1].position.set(-1.2, 3.6, -1.5); }
      if (t > 11.6) { [1, 2].forEach((n, i) => { L[n].color.set(0xfff0c0); L[n].intensity = 3.5; L[n].distance = 6; L[n].position.set(xx[i], 0.8, mtanks[i].root.position.z - 1.6); }); }
      pairs.forEach((p) => { const k = sm(seg(t, p.userData.at, p.userData.at + 0.25)), bl = Math.sin(t * 2.3 + p.position.x * 3) > 0.96 ? 0.1 : 1; p.visible = k > 0; p.scale.set(1, k * bl, 1); });
      X.camShot([
        { t: 0, d: 3.6, on: () => btank.root.position, from: [1.7, 2.3, 5.4, 0, 1.3, -3], to: [1.4, 2.0, 4.8, 0, 1.3, -3], fov: 44 },   // hinterher in den finsteren Wald
        { t: 3.6, d: 2.8, from: [-1.5, 2.25, TZ - 3.6, 0.1, 2.12, TZ + 0.3], to: [-1.2, 2.2, TZ - 3.3, 0.1, 2.12, TZ + 0.3], fov: 32 },  // „Gleich wird es dunkel …“
        { t: 6.4, d: 2.9, from: [-3.4, 1.0, -1.9, 1.3, 3.2, -8.6], to: [-3.1, 0.95, -2.5, 1.4, 3.35, -8.6], fov: 42 },                      // zwei große gelbe Augen
        { t: 9.3, d: 2.4, from: [-1.3, 1.7, 2.3, 0.6, 2.7, -6], to: [-1.25, 1.75, 2.2, 0.2, 2.5, -4], fov: 46, lin: true },                // der Uhu stößt herab
        { t: 11.7, d: 3.3, from: [0.9, 0.62, 3.4, 0, 0.5, 6.0], to: [0.6, 0.6, 3.8, 0, 0.5, 6.0], fov: 38 },                             // überall Augen
      ], t);
    }
    const mood = { sky: 'nacht', tint: 0xffffff, rot: 2.4, sun: 0x9fb4ff, si: 1.25, hemi: 0.42, hemiG: 0x101830, fog: 0x0b1130, fn: 7, ff: 44, env: 0.07, exp: 0.95, sunPos: [-7, 12, -5] };
    return { g, mood, play, obst: () => trunks.map((q) => ['Baum', q[0], q[1], q[2] + 0.1]).concat(lan.map((l) => ['Laterne', l.x > 0 ? 2.25 : -2.25, l.z, 0.06])) };
  }

  // =====================================================================================
  // 4) WILDER FLUSS – der Baron rollt über den Anleger auf den Raddampfer und dampft davon
  // =====================================================================================
  function makeBoat() {
    const b = new T.Group(), navy = new T.MeshStandardMaterial({ color: 0x24304e, roughness: 0.45, metalness: 0.2 }), white = mat(0xf2efe6, 0.6), red = mat(0xc23a2c, 0.5), gold = mat(0xe2b23a, 0.35, 0.7);
    const deckM = new T.MeshStandardMaterial({ map: tex('planken.webp', { rep: 3, srgb: true }), normalMap: tex('planken_n.webp', { rep: 3 }), roughness: 0.85 }); deckM.color.setRGB(1.6, 1.45, 1.25);
    const sh = new T.Shape(); sh.moveTo(-4.6, -1.9); sh.lineTo(3.4, -1.9); sh.quadraticCurveTo(5.6, -1.2, 6.0, 0); sh.quadraticCurveTo(5.6, 1.2, 3.4, 1.9); sh.lineTo(-4.6, 1.9); sh.closePath();
    const hull = mesh(new T.ExtrudeGeometry(sh, { depth: 0.95, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2 }), navy, b, 0, -0.42, 0); hull.rotation.x = -Math.PI / 2;
    const dk = mesh(new T.ShapeGeometry(sh), deckM, b, 0, 0.625, 0); dk.rotation.x = -Math.PI / 2; dk.castShadow = false;
    const wl = mesh(new T.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: false }), red, b, 0, 0.02, 0); wl.rotation.x = -Math.PI / 2; wl.scale.set(1.012, 1.02, 1);
    // Aufbau hinten: Kajüte, Brücke, Schornstein
    mesh(rbox(2.6, 1.25, 2.6, 0.08), white, b, -3.0, 1.25, 0); mesh(rbox(2.9, 0.1, 2.9, 0.04), gold, b, -3.0, 1.92, 0);
    mesh(rbox(1.5, 0.95, 1.9, 0.06), white, b, -3.2, 2.45, 0); mesh(rbox(1.8, 0.09, 2.2, 0.04), red, b, -3.2, 2.97, 0);
    const win = new T.MeshStandardMaterial({ color: 0x9fd0ff, roughness: 0.1, emissive: 0xffd9a0, emissiveIntensity: 0.5 });
    for (const z of [-0.8, 0, 0.8]) { mesh(CYL, gold, b, -1.69, 1.35, z, 0.2, 0.03, 0.2).rotation.z = Math.PI / 2; mesh(CYL, win, b, -1.675, 1.35, z, 0.16, 0.03, 0.16).rotation.z = Math.PI / 2; }
    for (const z of [-0.5, 0.5]) mesh(rbox(0.04, 0.5, 0.7, 0.01), win, b, -2.44, 2.5, z);
    mesh(CYL, red, b, -2.3, 3.3, 0, 0.3, 2.9, 0.3); mesh(CYL, mat(0x15151a, 0.5), b, -2.3, 4.55, 0, 0.32, 0.4, 0.32); mesh(new T.TorusGeometry(0.31, 0.04, 8, 24), gold, b, -2.3, 3.9, 0).rotation.x = Math.PI / 2;
    const pipe = mesh(CYL, gold, b, -2.8, 3.3, 0.45, 0.05, 0.7, 0.05); // Dampfpfeife
    // Schaufelrad am Heck
    const wheel = new T.Group(); wheel.position.set(-5.3, 0.75, 0); b.add(wheel);
    const wm = mat(0x8a3a2a, 0.7); for (const z of [-1.55, 1.55]) { mesh(new T.TorusGeometry(1.15, 0.07, 8, 28), wm, wheel, 0, 0, z); for (let k = 0; k < 4; k++) mesh(BOX, wm, wheel, 0, 0, z, 2.3, 0.07, 0.07).rotation.z = k * Math.PI / 4; }
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, pd = mesh(BOX, mat(0x6a4a2e, 0.8), wheel, Math.cos(a) * 1.0, Math.sin(a) * 1.0, 0, 0.4, 0.06, 3.1); pd.rotation.z = a; }
    mesh(CYL, mat(0x222228, 0.4, 0.6), wheel, 0, 0, 0, 0.1, 3.4, 0.1).rotation.x = Math.PI / 2;
    for (const z of [-1.75, 1.75]) mesh(rbox(0.9, 0.12, 0.12, 0.03), navy, b, -4.9, 0.75, z);
    // Reling mit Pfosten, vorn offen zum Anleger hin (Seite +z)
    const rp = [], rail = mat(0xe8e2d2, 0.5);
    for (let x = -1.2; x <= 3.4; x += 0.92) rp.push([x, 0.95, -1.8, 0.035, 0.62, 0.035]); for (const x of [-1.2, 3.4]) rp.push([x, 0.95, 1.8, 0.035, 0.62, 0.035]);
    many(CYL, rail, b, rp); const r1 = mesh(CYL, rail, b, 1.1, 1.26, -1.8, 0.03, 4.6, 0.03); r1.rotation.z = Math.PI / 2;
    const flag = mesh(new T.PlaneGeometry(0.7, 0.42, 8, 1), new T.MeshStandardMaterial({ color: 0x3a8ad8, side: T.DoubleSide, roughness: 0.8 }), b, 5.15, 1.75, 0); mesh(CYL, rail, b, 5.5, 1.3, 0, 0.025, 1.4, 0.025);
    return { g: b, wheel, flag, funnel: [-2.3, 4.8, 0], pipe: [-2.8, 3.7, 0.45] };
  }
  function* makeFlussG(scene) {
    const g = new T.Group(); scene.add(g); sd = 59;
    ground(g, 'kiesel', 34, 0xb8b0a4);
    yield;
    // Fluss: bewegtes Wasser, am Ufer etwas Schaum
    const SH = -3.4, wn = tex('matsch_n.webp', { rep: 22 }), wm = new T.MeshPhysicalMaterial({ color: 0x2f6f9a, roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.08, normalMap: wn, normalScale: new T.Vector2(0.35, 0.35), transparent: true, opacity: 0.93 });
    const water = mesh(new T.PlaneGeometry(220, 70), wm, g, 0, 0.14, SH - 35); water.rotation.x = -Math.PI / 2; water.castShadow = false;
    const foamT = canvasTex(256, 32, (c) => { c.clearRect(0, 0, 256, 32); for (let i = 0; i < 150; i++) { c.fillStyle = 'rgba(255,255,255,' + rr(0.2, 0.8) + ')'; c.beginPath(); c.ellipse(rd() * 256, 16 + rr(-9, 9), rr(3, 12), rr(1, 3), 0, 0, TAU); c.fill(); } }, { rep: 14, repY: 1 });
    const foam = mesh(new T.PlaneGeometry(220, 0.9), new T.MeshBasicMaterial({ map: foamT, transparent: true, opacity: 0.7, depthWrite: false }), g, 0, 0.15, SH - 0.3); foam.rotation.x = -Math.PI / 2; foam.castShadow = false;
    yield;
    // Ufersteine, Schilf, Treibholz am Strand
    const rm = rockMat(0xa8a6a0, 1), st = [], reed = [];
    for (let i = 0; i < 46; i++) { const x = rr(-26, 26), r = rr(0.2, 0.75); if (Math.abs(x) < 2.6) continue; st.push([x, r * 0.25, SH + rr(-1.2, 2.2), r, r * 0.7, r, 0, rd() * TAU, 0]); }
    for (let i = 0; i < 14; i++) { const x = rr(-24, 24), r = rr(0.5, 1.3); if (Math.abs(x) < 5) continue; st.push([x, r * 0.3, rr(1, 9), r, r * 0.75, r, 0, rd() * TAU, 0]); }
    many(rockGeo(0), rm, g, st);
    for (let c = 0; c < 22; c++) { const cx = rr(-24, 24), cz = SH + rr(-1.4, 0.8); if (Math.abs(cx) < 3.4) continue; for (let i = 0; i < 9; i++) { const h = rr(0.8, 1.7); reed.push([cx + rr(-0.5, 0.5), h / 2, cz + rr(-0.4, 0.4), 0.022, h, 0.022, rr(-0.1, 0.1), 0, rr(-0.1, 0.1)]); } }
    many(CONE, new T.MeshStandardMaterial({ color: 0x7f9a46, roughness: 0.8 }), g, reed).castShadow = false;
    yield;
    // anderes Ufer im Dunst: Hügel und Wald
    const far = mat(0x4f7a48, 0.95), fh = []; for (let i = 0; i < 26; i++) fh.push([-75 + i * 6 + rr(-2, 2), rr(-1, 1), SH - 68 - rr(0, 10), rr(6, 11), rr(4, 9), rr(5, 8), 0, rd() * TAU, 0]);
    many(blobGeo(0), far, g, fh).castShadow = false;
    yield;
    // Anleger: Rampe vom Strand, dann Bohlen auf Pfählen hinaus zum Dampfer
    const DECK = 0.62, END = -9.3, pmat = new T.MeshStandardMaterial({ map: tex('planken.webp', { rep: 1, srgb: true }), normalMap: tex('planken_n.webp', { rep: 1 }), roughness: 0.9 }), log = mat(0x5a4630, 0.9); pmat.color.setRGB(1.7, 1.55, 1.35);
    const deckY = (z) => DECK * clamp((1.6 - z) / 3.0), pl = [], po = [];
    for (let z = 1.75; z > END; z -= 0.47) pl.push([rr(-0.05, 0.05), deckY(z) - 0.04, z, 3.5 + rr(-0.12, 0.12), 0.08, 0.43, z > -1.4 ? -Math.atan(DECK / 3.0) : 0, rr(-0.025, 0.025), 0]);
    many(BOX, pmat, g, pl);
    for (let z = -1.6; z > END; z -= 2.5) for (const k of [-1, 1]) po.push([k * 1.62, 0.25, z, 0.1, 1.5, 0.1]);
    many(CYL, log, g, po);
    for (const k of [-1, 1]) { mesh(CYL, log, g, k * 1.62, 1.15, -4.2, 0.045, 5.0, 0.045).rotation.x = Math.PI / 2; }
    const lamp = new T.Group(); lamp.position.set(1.62, 1.0, END + 0.3); g.add(lamp); mesh(CYL, log, lamp, 0, 0.6, 0, 0.05, 1.2, 0.05); mesh(SPH_LO, glowMat(0xffe0a0, 1.5), lamp, 0, 1.3, 0, 0.11, 0.13, 0.11);
    const sign = new T.Group(); sign.position.set(2.5, 0, 1.6); sign.rotation.y = -0.3; g.add(sign); mesh(CYL, log, sign, 0, 0.8, 0, 0.06, 1.6, 0.06); board(sign, 'ANLEGER', 0.02, 1.35, 0.07, 0, 0.86, false);
    yield;
    // Raddampfer am Ende des Anlegers
    const boat = makeBoat(), BZ = END - 2.15; g.add(boat.g);
    yield;
    // ein altes Floß aus Stämmen treibt vorbei
    const raft = new T.Group(); g.add(raft);
    for (let k = 0; k < 5; k++) mesh(CYL, mat(0x7a5a38, 0.9), raft, 0, 0.22, -0.56 + k * 0.28, 0.13, 2.2 + (k % 2) * 0.2, 0.13).rotation.z = Math.PI / 2;
    for (const x of [-0.7, 0.7]) mesh(CYL, mat(0xc8b890, 0.9), raft, x, 0.33, 0, 0.035, 1.5, 0.035).rotation.x = Math.PI / 2;
    mesh(CYL, mat(0x5a4630, 0.9), raft, 0.75, 0.5, 0.3, 0.03, 0.55, 0.03).rotation.z = -0.5; // eine Stakstange liegt noch darauf
    const steam = puffs(g, 12, 0xffffff), spray = puffs(g, 10, 0xe8f4ff);
    const TZ = -4.6, RX = 0.9; // hier hält der Baron auf dem Anleger; Platz des Panzers auf dem Deck
    function play(t, X) {
      const { world } = X, { btank, baron, mtanks } = world;
      wn.offset.set(t * 0.03, t * 0.004); foamT.offset.x = t * 0.02;
      // Dampfer: liegt am Anleger, taucht ein, als der Panzer aufrollt, und legt dann flussabwärts ab
      const off = seg(t, 9.0, 12.0), bxo = off * off * 20, load = sm(seg(t, 7.2, 7.8));
      boat.g.position.set(bxo, -load * 0.07 + Math.sin(t * 1.6) * 0.02, BZ); boat.g.rotation.set(Math.sin(t * 1.9) * 0.012 + Math.sin(seg(t, 7.2, 8.4) * Math.PI * 2) * 0.03, 0, Math.sin(t * 1.3) * 0.008);
      const spin = t < 8.4 ? 0 : (t - 8.4) * 1.2 + Math.pow(Math.max(0, t - 8.4), 2) * 0.8; boat.wheel.rotation.z = -spin;
      { const p = boat.flag.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(t * 6 + p.getX(i) * 7) * 0.05 * (p.getX(i) + 0.35)); p.needsUpdate = true; }
      steam.forEach((p, i) => { const whistle = i >= 8, q = whistle ? seg(t, 5.5 + (i - 8) * 0.1, 6.3 + (i - 8) * 0.1) : ((t * 0.5 + i / 8) % 1), src = whistle ? boat.pipe : boat.funnel; pf(p, bxo + src[0] - (whistle ? 0 : q * (0.5 + off * 3)), src[1], BZ + src[2], q, whistle ? 0.7 : 1.5 + off, whistle ? 0.9 : 0.55, whistle ? 1.6 : 1.3); });
      spray.forEach((p, i) => { const q = ((t * 1.5 + i / 10) % 1); pf(p, bxo - 5.4 - q * 1.2, 0.25, BZ + Math.sin(i * 2.3) * 1.3, t > 8.6 ? q : 0, 1.1, 0.7, 0.9); });
      // Baron: den Strand hinunter, die Rampe hinauf, hält auf dem Anleger; dann aufs Deck und ab die Fahrt
      let r = X.route([[0, 5.2, 8.6], [1.5, 2.4, 5.2], [2.5, 0.2, 2.2], [3.5, 0, TZ]], t), bx = r.x, bz = r.z, ba = r.a, mov = r.mov, by, pitch = 0;
      if (t >= 3.5) { ba = -Math.PI / 2; bx = 0; bz = TZ; }
      if (t > 6.4) { const k = sm(seg(t, 6.4, 8.2)); bz = lerp(TZ, BZ + 0.1, k); bx = lerp(0, RX, sm(seg(t, 7.0, 8.2))); mov = k < 1 ? 1 : 0; }
      by = bz > END ? deckY(bz) : 0.665 + boat.g.position.y; if (bz < 1.9 && bz > -1.7 && t < 3.5) pitch = Math.atan(DECK / 3.0) * Math.sin(clamp((1.9 - bz) / 3.6) * Math.PI);
      if (t > 8.2) { bx = RX + bxo; }
      X.placeTank(btank, bx, bz, ba, t, mov); btank.root.position.y = by; btank.root.rotation.z = pitch + (bz <= END ? boat.g.rotation.z : 0); X.bossSmoke(t, mov, true, bz > 1 ? 0xb8b0a4 : false);
      const wave = t > 9.4 && t < 12.5;
      X.poseBaron(baron, t, wave ? { laugh: 1, armZ: 2.3 + Math.sin(t * 7) * 0.45, armX: 0 } : { laugh: t > 5.4 && t < 6.3 ? 1 : 0, talk: t > 3.7 && t < 5.4 ? 1 : 0 });
      if (wave) X.baronLook(0, END, sm(seg(t, 9.2, 9.7))); else X.baronLook(-2.4, -8.4, sm(seg(t, 3.5, 4.0)) * (1 - sm(seg(t, 6.2, 6.6))));
      // Krümel und Flocke: Vollgas über den Anleger – Krümel bremst erst an der Kante, der Panzer wippt
      const arrive = [12.3, 12.6], endZ = [END + 0.62, END + 2.15];
      mtanks.forEach((tk, i) => {
        const k = seg(t, arrive[i] - 1.4, arrive[i]), e = 1 - (1 - k) * (1 - k), z = lerp(5, endZ[i], e), mv = k > 0 && k < 1 ? 1 : 0, d = t - arrive[i];
        tk.root.visible = t > arrive[0] - 1.45; X.placeTank(tk, i ? 0.35 : -0.3, z, -Math.PI / 2, t, mv); tk.root.position.y = deckY(z);
        tk.root.rotation.z = i === 0 && d > 0 ? -0.2 * Math.exp(-d * 1.6) * Math.cos(d * 7) - 0.03 : z > -1.4 && z < 1.7 ? Math.atan(DECK / 3.0) : 0; tk.hatch.rotation.z = 1.95;
        X.ride(i, t, { scared: i === 0 && d > 0 && d < 1.1 ? 1 : 0, earsBack: d > 0 && d < 1.1 ? 0.7 : 0, sad: d > 1.1 && t < 13.9, lookY: d > 1.0 ? (t > 13.9 ? 0.5 : -0.8) * sm(seg(d, 1.0, 1.3)) : 0, wave: i === 1 && t > 14.0, cheer: i === 0 && t > 14.3 });
      });
      // Floß treibt von links heran
      const rk = seg(t, 11.4, 15.2); raft.visible = rk > 0; raft.position.set(lerp(-9, 1.5, rk), 0.02 + Math.sin(t * 2.2) * 0.02, END - 1.0); raft.rotation.set(Math.sin(t * 1.7) * 0.03, 0.15 + rk * 0.3, Math.sin(t * 2.1) * 0.03);
      X.camShot([
        { t: 0, d: 3.5, from: [-5.8, 1.1, 7.4, 1.6, 1.3, 0.5], to: [-4.6, 1.3, 5.2, 0.4, 1.4, -4.5], fov: 44 },                 // hinunter zum Anleger
        { t: 3.5, d: 2.9, from: [-2.5, 2.9, TZ - 3.4, 0, 2.65, TZ - 0.2], to: [-2.1, 2.85, TZ - 3.1, 0, 2.65, TZ - 0.2], fov: 32 }, // „Ahoi! Die Kapitänin …“
        { t: 6.4, d: 2.6, from: [8.5, 1.5, -5.0, 0.5, 1.4, BZ + 0.5], to: [9.3, 1.7, -4.4, 0.5, 1.5, BZ + 0.3], fov: 42 },           // der Panzer rollt aufs Deck
        { t: 9.0, d: 2.6, from: [-1.9, 1.9, -6.2, 3.5, 1.3, BZ], to: [-1.9, 1.9, -6.2, 14, 1.5, BZ], fov: 46, lin: true },           // Leinen los!
        { t: 11.6, d: 3.4, from: [-3.5, 1.8, END - 3.6, 0.2, 0.5, END + 0.2], to: [-3.2, 1.7, END - 3.3, 0.2, 0.5, END + 0.2], fov: 36 }, // zu spät – aber da treibt ein Floß
      ], t);
    }
    const mood = { sky: 'tag', tint: 0xfff2e2, rot: 0.3, sun: 0xffe6bc, si: 3.0, hemi: 1.05, hemiG: 0x6a705a, fog: 0xd6e6f0, fn: 20, ff: 95, env: 0.5, exp: 1.02, sunPos: [10, 12, 6] };
    return { g, mood, play, obst: () => [] };
  }

  // =====================================================================================
  // 5) BURG KRAWALL – der Baron rollt über die Zugbrücke, das Fallgitter rasselt herunter, die Brücke geht hoch
  // =====================================================================================
  function* makeBurgG(scene) {
    const g = new T.Group(); scene.add(g); sd = 71;
    ground(g, 'kiesel', 30, 0x7a7684);
    const path = strip(g, 'weg', 60, 4.4, 10, 0x8a8290, 0.012); path.rotation.z = Math.PI / 2; path.position.z = 27;
    const WZ = -9.4, M0 = -4.2, M1 = -8.0; // Mauer; Burggraben von M0 bis M1
    const stone = (rep, repY) => { const m = new T.MeshStandardMaterial({ map: tex('mauer.webp', { rep, srgb: true }), normalMap: tex('mauer_n.webp', { rep }), color: 0xa49cae, roughness: 0.92 }); return m; };
    yield;
    // Burggraben: dunkles Wasser zwischen zwei Steinkanten
    const wn = tex('matsch_n.webp', { rep: 16 }), moat = mesh(new T.PlaneGeometry(120, M0 - M1), new T.MeshPhysicalMaterial({ color: 0x1c2438, roughness: 0.12, clearcoat: 1, normalMap: wn, normalScale: new T.Vector2(0.3, 0.3) }), g, 0, 0.03, (M0 + M1) / 2); moat.rotation.x = -Math.PI / 2; moat.castShadow = false;
    const curb = [], sm1 = stone(1); for (let x = -40; x < 40; x += 1.02) for (const z of [M0 + 0.2, M1 - 0.2]) { if (z === M1 - 0.2 && Math.abs(x) < 2.6) continue; curb.push([x + rr(-0.02, 0.02), 0.14, z, 1.0, 0.3 + rr(0, 0.06), 0.46, 0, rr(-0.04, 0.04), 0]); }
    many(BOX, sm1, g, curb);
    yield;
    // Mauer mit Zinnen, Torbogen, zwei Tortürme
    const big = stone(6), mid = stone(2), H = 6.2, GW = 2.35, GH = 4.3;
    const uvBox = (w, h, d, k) => { const ge = new T.BoxGeometry(w, h, d), uv = ge.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / k, uv.getY(i) * h / k); return ge; };
    for (const s of [-1, 1]) mesh(uvBox(30, H, 1.8, 6), mid, g, s * (GW + 15 + 1.9), H / 2, WZ - 1.2);
    mesh(uvBox(GW * 2 + 4, H - GH, 1.8, 6), mid, g, 0, GH + (H - GH) / 2, WZ - 1.2);
    mesh(uvBox(GW * 2 + 3.6, 3.4, 2.4, 6), mid, g, 0, H + 1.7, WZ - 1.2); // Torhaus: dahinter verschwindet das hochgezogene Fallgitter
    const zin = []; for (let x = -34; x <= 34; x += 1.3) { if (Math.abs(x) < GW + 1.9) continue; zin.push([x, H + 0.3, WZ - 0.5, 0.75, 0.6, 0.4]); } for (let x = -GW - 1.5; x <= GW + 1.5; x += 1.25) zin.push([x, H + 3.7, WZ - 0.2, 0.7, 0.6, 0.4]); many(BOX, sm1, g, zin);
    const roofM = new T.MeshStandardMaterial({ color: 0x4a2a6a, roughness: 0.55 }), winM = new T.MeshStandardMaterial({ color: 0xffd36b, emissive: 0xffa030, emissiveIntensity: 2.6, fog: false }), dark = new T.MeshBasicMaterial({ color: 0x07060a });
    const tower = (x, z, r, h) => { const tw = new T.Group(); tw.position.set(x, 0, z); g.add(tw);
      const c = new T.CylinderGeometry(r, r * 1.08, h, 24), uv = c.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * r * 1.6, uv.getY(i) * h / 4); mesh(c, mid, tw, 0, h / 2, 0);
      mesh(CYL, sm1, tw, 0, h + 0.15, 0, r * 1.14, 0.3, r * 1.14); const zz = []; for (let k = 0; k < 10; k++) { const a = k * TAU / 10; zz.push([Math.cos(a) * r * 1.05, h + 0.55, Math.sin(a) * r * 1.05, 0.5, 0.5, 0.34, 0, -a + Math.PI / 2, 0]); } many(BOX, sm1, tw, zz);
      mesh(CONE, roofM, tw, 0, h + 0.3 + r * 1.1, 0, r * 1.0, r * 2.2, r * 1.0); mesh(SPH_LO, mat(0xe2b23a, 0.3, 0.8), tw, 0, h + 0.3 + r * 2.25, 0, 0.12, 0.12, 0.12);
      for (const [y, a] of [[h * 0.45, 0.25], [h * 0.72, -0.2]]) { const w = mesh(rbox(0.32, 0.62, 0.1, 0.03), winM, tw, Math.sin(a) * r * 1.02, y, Math.cos(a) * r * 1.02); w.rotation.y = a; }
      return tw; };
    tower(-GW - 1.9, WZ, 1.9, 8.6); tower(GW + 1.9, WZ, 1.9, 8.6);
    [[-15, WZ - 1, 1.6, 7.6], [15, WZ - 1, 1.6, 7.6], [-27, WZ - 1, 1.7, 8.2], [27, WZ - 1, 1.7, 8.2]].forEach(([x, z, r, h]) => tower(x, z, r, h));
    yield;
    // Bergfried und Palas dahinter
    tower(-2.5, WZ - 12, 3.2, 15); tower(8, WZ - 10, 2.2, 11.5); tower(-12, WZ - 9, 2.0, 10.5);
    const palas = mesh(uvBox(12, 8, 6, 6), mid, g, 3, 4, WZ - 9); for (let i = 0; i < 5; i++) mesh(rbox(0.4, 0.8, 0.1, 0.03), winM, g, -1.2 + i * 2.1, 5.6, WZ - 5.96);
    const flag = mesh(new T.PlaneGeometry(2.2, 1.3, 10, 1), new T.MeshStandardMaterial({ color: 0xc8322a, side: T.DoubleSide, roughness: 0.8 }), g, -1.3, 23.4, WZ - 12); mesh(CYL, mat(0x2a2a30, 0.5), g, -2.5, 22.6, WZ - 12, 0.05, 3.2, 0.05);
    yield;
    // Tor: dunkler Gang, Fallgitter, Banner, Fackeln
    mesh(BOX, dark, g, 0, GH / 2, WZ - 2.0, GW * 2, GH, 0.2);
    const bars = [], gate = new T.Group(); g.add(gate); for (let x = -GW + 0.25; x < GW; x += 0.5) bars.push([x, GH / 2, 0, 0.07, GH, 0.07]); for (let y = 0.5; y < GH; y += 0.75) bars.push([0, y, 0, GW * 2, 0.07, 0.07]);
    many(BOX, new T.MeshStandardMaterial({ color: 0x2a2a32, roughness: 0.4, metalness: 0.8 }), gate, bars); for (let x = -GW + 0.25; x < GW; x += 0.5) mesh(CONE, mat(0x2a2a32, 0.4, 0.8), gate, x, -0.12, 0, 0.07, 0.26, 0.07).rotation.x = Math.PI;
    gate.position.set(0, GH, WZ - 0.6);
    const banT = canvasTex(64, 128, (c) => { c.fillStyle = '#b8281e'; c.fillRect(0, 0, 64, 128); c.fillStyle = '#e8c040'; c.font = 'bold 54px serif'; c.textAlign = 'center'; c.fillText('K', 32, 72); c.fillRect(4, 4, 56, 5); c.fillRect(4, 112, 56, 5); });
    for (const s of [-1, 1]) { const b = mesh(new T.PlaneGeometry(1.0, 2.1), new T.MeshStandardMaterial({ map: banT, side: T.DoubleSide, roughness: 0.85 }), g, s * (GW + 1.9), 5.2, WZ + 2.02); b.castShadow = false; }
    const torchM = mat(0x3a2a1a, 0.8), torches = [-1, 1].map((s) => { mesh(CYL, torchM, g, s * (GW + 0.3), 2.3, WZ - 0.22, 0.05, 0.7, 0.05).rotation.x = 0.4; return [s * (GW + 0.3), 2.75, WZ - 0.05]; });
    const fl = torches.map(() => puffs(g, 4, 0xffa040)); fl.flat().forEach((p) => { p.material.blending = T.AdditiveBlending; p.material.fog = false; });
    yield;
    // Zugbrücke mit Ketten
    const BL = M0 - M1 + 0.5, bridge = new T.Group(); bridge.position.set(0, 0.3, M1 - 0.25); g.add(bridge);
    const bm = new T.MeshStandardMaterial({ map: tex('planken.webp', { rep: 1, srgb: true }), normalMap: tex('planken_n.webp', { rep: 1 }), roughness: 0.9 }); bm.color.setRGB(1.3, 1.15, 1.0);
    const bp = []; for (let z = 0.25; z < BL; z += 0.5) bp.push([0, 0, z, GW * 2 - 0.1, 0.12, 0.47]); many(BOX, bm, bridge, bp); for (const s of [-1, 1]) mesh(BOX, mat(0x3a2e22, 0.8), bridge, s * (GW - 0.1), 0.08, BL / 2, 0.14, 0.2, BL);
    const chainM = new T.MeshStandardMaterial({ color: 0x55555e, roughness: 0.4, metalness: 0.8 }), chains = [-1, 1].map((s) => mesh(CYL, chainM, g, 0, 0, 0, 0.035, 1, 0.035));
    yield;
    // Felsen, kahle Bäume, Warnschild am Weg
    const rm = rockMat(0x8a8696, 1), rk = []; for (let i = 0; i < 30; i++) { const s = i % 2 ? 1 : -1, x = s * rr(3.2, 16), r = rr(0.3, 1.2); rk.push([x, r * 0.3, rr(M0 + 1.2, 16), r, r * 0.8, r, 0, rd() * TAU, 0]); } many(rockGeo(1), rm, g, rk);
    const dead = mat(0x2e2a30, 0.95); [[-4.6, 3.5, 1.0], [5.2, 6.5, 1.2], [-7.5, -1, 1.1], [8.4, 0.5, 0.9], [-5.5, 11, 1.2], [6.5, 13, 1.0]].forEach(([x, z, k], n) => { const tr = new T.Group(); tr.position.set(x, 0, z); tr.scale.setScalar(k); tr.rotation.y = n * 1.7; g.add(tr); mesh(tube([[0, 0, 0], [0.1, 1.3, 0.05], [-0.15, 2.6, 0], [0.1, 3.8, 0.1]], 0.17, { seg: 10, rad: 7, taper: 0.3 }), dead, tr); for (let b = 0; b < 4; b++) { const y = 1.5 + b * 0.6, a = b * 2.1 + n, L = rr(0.8, 1.4); mesh(tube([[0, y, 0], [Math.cos(a) * L * 0.5, y + 0.3, Math.sin(a) * L * 0.5], [Math.cos(a) * L, y + 0.5, Math.sin(a) * L]], 0.05, { seg: 6, rad: 5, taper: 0.25 }), dead, tr); } });
    const sign = new T.Group(); sign.position.set(2.9, 0, 0.6); sign.rotation.y = -0.25; g.add(sign); mesh(CYL, mat(0x4a3826, 0.9), sign, 0, 0.75, 0, 0.06, 1.5, 0.06); board(sign, 'KEIN ZUTRITT', 0, 1.3, 0.07, 0, 1.05, false);
    yield;
    // ---- Feinheiten: Die Burg ist auch eine Dreckschleuder – Schlote, Abwasserrohr, Suchscheinwerfer ----
    yield;
    // Mauerwerk: Sockel, Gesims mit Kragsteinen, Strebepfeiler, Schießscharten
    const trim = [], slits = [];
    for (const sd2 of [-1, 1]) {
      trim.push([sd2 * (GW + 16.9), 0.5, WZ - 0.2, 30, 1.0, 0.5], [sd2 * (GW + 16.9), H - 0.05, WZ - 0.22, 30, 0.22, 0.42]);
      for (let x = GW + 4.6; x < 34; x += 1.3) trim.push([sd2 * x, H - 0.36, WZ - 0.2, 0.3, 0.42, 0.34]);
      for (let x = GW + 7.2; x < 34; x += 6.4) trim.push([sd2 * x, 2.3, WZ - 0.02, 1.0, 4.6, 0.7], [sd2 * x, 4.85, WZ - 0.14, 0.8, 0.6, 0.46, 0.5, 0, 0]);
      for (let x = GW + 10.4; x < 34; x += 6.4) slits.push([sd2 * x, 3.7, WZ - 0.29, 0.13, 0.95, 0.06], [sd2 * x, 3.8, WZ - 0.29, 0.42, 0.12, 0.06]);
    }
    many(BOX, sm1, g, trim); many(BOX, dark, g, slits);
    yield;
    // Torbogen: Pfeiler, Keilsteine, darüber das eitle Bildnis des Hausherrn im Goldrahmen
    const arch = [[-GW - 0.16, GH / 2, WZ + 0.08, 0.36, GH, 0.34], [GW + 0.16, GH / 2, WZ + 0.08, 0.36, GH, 0.34]];
    for (let i = 0; i < 9; i++) { const k = (i - 4) / 4; arch.push([k * (GW + 0.1), GH + 0.26 + (1 - k * k) * 0.16, WZ + 0.08, 0.6, i === 4 ? 0.72 : 0.5, 0.36, 0, 0, -k * 0.2]); }
    many(BOX, sm1, g, arch);
    const porT = canvasTex(256, 320, (c) => {
      const gr = c.createLinearGradient(0, 0, 0, 320); gr.addColorStop(0, '#5a3486'); gr.addColorStop(1, '#22143a'); c.fillStyle = gr; c.fillRect(0, 0, 256, 320);
      c.save(); c.translate(128, 150); for (let i = 0; i < 16; i++) { c.rotate(TAU / 16); c.fillStyle = i % 2 ? 'rgba(232,192,64,.26)' : 'rgba(232,192,64,.08)'; c.beginPath(); c.moveTo(0, 0); c.lineTo(-24, -280); c.lineTo(24, -280); c.fill(); } c.restore();
      c.fillStyle = '#3a2a6e'; c.beginPath(); c.ellipse(128, 334, 124, 92, 0, 0, TAU); c.fill();
      c.fillStyle = '#e8c040'; for (const x of [62, 194]) { c.beginPath(); c.ellipse(x, 262, 28, 12, 0, 0, TAU); c.fill(); } for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(128, 262 + i * 20, 5, 0, TAU); c.fill(); }
      c.fillStyle = '#f0c8a0'; c.beginPath(); c.ellipse(128, 162, 60, 68, 0, 0, TAU); c.fill();
      c.fillStyle = '#22222c'; c.beginPath(); c.ellipse(128, 122, 68, 54, 0, Math.PI, 0); c.fill(); c.fillRect(54, 114, 148, 12);
      c.fillStyle = '#e8c040'; c.fillRect(54, 122, 148, 7); c.beginPath(); c.moveTo(117, 70); c.lineTo(128, 18); c.lineTo(139, 70); c.fill(); c.beginPath(); c.arc(128, 98, 12, 0, TAU); c.fill();
      c.fillStyle = '#1a1210'; c.beginPath(); c.arc(104, 158, 7, 0, TAU); c.fill(); c.beginPath(); c.arc(152, 158, 7, 0, TAU); c.fill();
      c.strokeStyle = '#e8c040'; c.lineWidth = 4; c.beginPath(); c.arc(152, 158, 17, 0, TAU); c.stroke(); c.lineWidth = 2; c.beginPath(); c.moveTo(166, 170); c.quadraticCurveTo(190, 214, 172, 252); c.stroke();
      c.strokeStyle = '#3a2a1a'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(88, 140); c.lineTo(116, 147); c.moveTo(168, 138); c.lineTo(140, 147); c.stroke();
      c.fillStyle = '#e0a880'; c.beginPath(); c.ellipse(128, 178, 12, 10, 0, 0, TAU); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.ellipse(128, 206, 22, 9, 0, 0, Math.PI); c.fill();
      c.lineWidth = 13; c.beginPath(); c.moveTo(128, 194); c.quadraticCurveTo(92, 204, 70, 186); c.quadraticCurveTo(62, 178, 64, 168); c.moveTo(128, 194); c.quadraticCurveTo(164, 204, 186, 186); c.quadraticCurveTo(194, 178, 192, 168); c.stroke();
      c.strokeStyle = '#e8c040'; c.lineWidth = 10; c.strokeRect(5, 5, 246, 310);
    }, { srgb: true });
    mesh(rbox(2.1, 2.6, 0.12, 0.05), mat(0xd8a830, 0.35, 0.85), g, 0, GH + 2.35, WZ + 0.04);
    mesh(new T.PlaneGeometry(1.84, 2.3), new T.MeshStandardMaterial({ map: porT, roughness: 0.7, emissive: 0xffffff, emissiveMap: porT, emissiveIntensity: 0.22 }), g, 0, GH + 2.35, WZ + 0.11).castShadow = false;
    yield;
    // zwei Schlote hinter der Mauer: dicker schwarzer Qualm – hier wird Tag und Nacht Krach und Dreck gemacht
    const brick = new T.MeshStandardMaterial({ color: 0x4a3c44, roughness: 0.9 }), warn = new T.MeshStandardMaterial({ color: 0xd83a2a, emissive: 0xd83a2a, emissiveIntensity: 0.5, roughness: 0.6 });
    const STACK = [[11.2, 14.5, WZ - 6.5, 0.95], [13.6, 17, WZ - 8.5, 0.8], [-19, 12.5, WZ - 7, 0.85]];
    STACK.forEach(([x, h, z, r]) => { mesh(new T.CylinderGeometry(r * 0.72, r, h, 20), brick, g, x, h / 2, z); mesh(CYL, warn, g, x, h - 1.1, z, r * 0.78, 0.5, r * 0.78); mesh(CYL, mat(0x2a2630, 0.6, 0.4), g, x, h + 0.1, z, r * 0.8, 0.3, r * 0.8); });
    const stackSmoke = STACK.map(() => puffs(g, 9, 0x14121a));
    yield;
    // Abwasserrohr: giftgrüne Brühe tropft in den Burggraben
    const PX = -9.6, pipeM = new T.MeshStandardMaterial({ color: 0x3a3a44, roughness: 0.45, metalness: 0.7 }), rustM = new T.MeshStandardMaterial({ color: 0x8a5a3a, roughness: 0.8, metalness: 0.3 }), gooM = new T.MeshStandardMaterial({ color: 0x4fd02a, emissive: 0x3fc81a, emissiveIntensity: 0.9, roughness: 0.3 });
    const pipe = mesh(CYL, rustM, g, PX, 1.35, WZ + 0.75, 0.36, 2.3, 0.36); pipe.rotation.x = Math.PI / 2; mesh(new T.TorusGeometry(0.38, 0.08, 8, 20), pipeM, g, PX, 1.35, WZ + 1.9); mesh(new T.TorusGeometry(0.38, 0.06, 8, 20), pipeM, g, PX, 1.35, WZ + 0.9);
    mesh(new T.CircleGeometry(0.3, 16), new T.MeshBasicMaterial({ color: 0x0a0c08 }), g, PX, 1.35, WZ + 1.905); mesh(SPH_LO, gooM, g, PX, 1.14, WZ + 1.93, 0.2, 0.12, 0.1);
    const gooFall = mesh(CYL, gooM, g, PX, 0.62, WZ + 2.0, 0.09, 1.2, 0.09), drips = [0, 1, 2].map(() => mesh(SPH_LO, gooM, g, PX, 1, WZ + 2.0, 0.07, 0.1, 0.07));
    const pool = mesh(new T.PlaneGeometry(4.2, 2.6), new T.MeshBasicMaterial({ map: glowTex('rgba(140,255,80,.75)', 'rgba(120,255,60,0)'), transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false }), g, PX + 0.3, 0.05, WZ + 2.5); pool.rotation.x = -Math.PI / 2; pool.castShadow = false; pool.renderOrder = 2;
    const gooFog = puffs(g, 4, 0x9dff6a);
    yield;
    // Feuerschalen auf den Mauern
    const BOWL = [[-11, H + 0.75, WZ - 0.6], [11, H + 0.75, WZ - 0.6], [-21, H + 0.75, WZ - 0.6], [21, H + 0.75, WZ - 0.6]];
    BOWL.forEach(([x, y, z]) => { mesh(CYL, mat(0x2a2630, 0.5, 0.7), g, x, y - 0.3, z, 0.06, 0.6, 0.06); mesh(new T.CylinderGeometry(0.3, 0.14, 0.2, 12), mat(0x2a2630, 0.5, 0.7), g, x, y, z); });
    const bowlFire = BOWL.map(() => puffs(g, 3, 0xffa040)); bowlFire.flat().forEach((p2) => { p2.material.blending = T.AdditiveBlending; p2.material.fog = false; });
    yield;
    // Suchscheinwerfer auf den Tortürmen und rote Warnleuchten
    const LAMP = [-1, 1].map((sd2) => V(sd2 * (GW + 1.9), 9.75, WZ + 1.5));
    const beamM = new T.MeshBasicMaterial({ color: 0xfff2c8, transparent: true, opacity: 0.085, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false });
    const beamG = new T.ConeGeometry(1, 1, 24, 1, true); beamG.translate(0, -0.5, 0); // Spitze im Ursprung, öffnet sich nach unten
    const beams = LAMP.map((p0) => { mesh(BOX, pipeM, g, p0.x, p0.y - 0.3, p0.z - 0.35, 0.5, 0.5, 0.5); const head = mesh(SPH_LO, new T.MeshBasicMaterial({ color: 0xfff6d8, fog: false }), g, p0.x, p0.y, p0.z, 0.2, 0.2, 0.2); head.castShadow = false;
      const b = new T.Mesh(beamG, beamM); b.position.copy(p0); b.renderOrder = 4; g.add(b);
      const spot = mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: glowTex('rgba(255,244,205,.5)', 'rgba(255,244,205,0)'), transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false }), g, 0, 0.04, 0); spot.rotation.x = -Math.PI / 2; spot.castShadow = false; spot.renderOrder = 3; return { b, spot }; });
    const alarmM = new T.MeshStandardMaterial({ color: 0x5a1210, emissive: 0xff2a1a, emissiveIntensity: 0, roughness: 0.4, fog: false });
    for (const sd2 of [-1, 1]) { mesh(CYL, pipeM, g, sd2 * (GW + 1.2), H + 3.55, WZ + 1.05, 0.12, 0.3, 0.12); mesh(SPH_LO, alarmM, g, sd2 * (GW + 1.2), H + 3.8, WZ + 1.05, 0.17, 0.17, 0.17); }
    yield;
    // Blitz am Himmel: gezackte Bahn weit hinter der Burg
    const boltM = new T.MeshBasicMaterial({ color: 0xf2f4ff, fog: false }), bolt = new T.Group(); bolt.position.set(0, 0, -70); bolt.visible = false; g.add(bolt);
    { const seg2 = []; let x = 0, y = 52; const line = (x0, y0, x1, y1, w) => { const dx = x1 - x0, dy = y1 - y0; seg2.push([(x0 + x1) / 2, (y0 + y1) / 2, 0, w, Math.hypot(dx, dy) + w * 0.5, w, 0, 0, Math.atan2(-dx, dy)]); };
      for (let i = 0; i < 11; i++) { const nx = x + rr(-3.2, 3.2), ny = y - rr(3.2, 5); line(x, y, nx, ny, 0.34 - i * 0.015); if (i === 4) { let bx = nx, by = ny; for (let j = 0; j < 4; j++) { const cx = bx + rr(1.5, 4), cy = by - rr(2, 3.6); line(bx, by, cx, cy, 0.14); bx = cx; by = cy; } } x = nx; y = ny; }
      many(BOX, boltM, bolt, seg2); bolt.traverse((o) => { o.castShadow = false; o.frustumCulled = false; }); }
    yield;
    // Fledermäuse stieben vom Torturm auf, als das Fallgitter kracht
    const batM = new T.MeshBasicMaterial({ color: 0x0c0a12, side: T.DoubleSide }), batG = new T.BufferGeometry(); batG.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, 0.34, 0.05, -0.1, 0.3, 0, 0.14, 0, 0, 0, 0.3, 0, 0.14, 0.12, 0, 0.1], 3));
    const bats = Array.from({ length: 9 }, (_, i) => { const b = new T.Group(); const w = [1, -1].map((k) => { const m = new T.Mesh(batG, batM); m.scale.z = k; m.frustumCulled = false; b.add(m); return m; }); w[1].rotation.y = Math.PI; mesh(SPH_LO, batM, b, 0, 0, 0, 0.05, 0.04, 0.09).castShadow = false; b.visible = false; g.add(b); return { b, w, vx: rr(-2.6, 2.2), vy: rr(1.0, 2.4), vz: rr(2.2, 5), ph: rd() * 6, d: i * 0.07 }; });
    yield;
    // Pfützen auf dem Vorplatz
    const pud = new T.MeshPhysicalMaterial({ color: 0x2a3046, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.5 });
    [[1.6, 2.4, 0.9, 0.5], [-2.2, 4.6, 1.2, 0.6], [0.6, 7.5, 0.8, 0.5], [-1.3, 0.2, 0.7, 0.4], [2.6, 9.6, 1.1, 0.55], [-3.4, -1.6, 0.9, 0.5]].forEach(([x, z, a, b], i) => { const m = mesh(new T.CircleGeometry(1, 22), pud, g, x, 0.02, z, a, b, 1); m.rotation.x = -Math.PI / 2; m.rotation.z = i * 1.3; m.castShadow = false; m.renderOrder = 2; });
    yield;
    // Regen
    const NR = 420, rain = new T.InstancedMesh(BOX, new T.MeshBasicMaterial({ color: 0xaab8dc, transparent: true, opacity: 0.32, depthWrite: false }), NR), rD = Array.from({ length: NR }, () => ({ x: rr(-12, 12), z: rr(-12, 10), y: rd() * 9, s: rr(0.8, 1.3) })); rain.castShadow = false; rain.frustumCulled = false; g.add(rain);
    const dust = puffs(g, 6, 0xb8b0a8);
    const TZ = -6.0, FLASH = [1.3, 8.35, 12.9];
    function play(t, X) {
      const { world } = X, { btank, baron, mtanks } = world, L = world.party;
      rD.forEach((d, i) => { const y = 9 - ((d.y + t * 11 * d.s) % 9); put(rain, i, d.x + y * 0.12, y, d.z, 0.012, 0.42, 0.012, 0, 0, 0.12); }); rain.instanceMatrix.needsUpdate = true;
      wn.offset.set(t * 0.01, t * 0.02);
      { const p = flag.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(t * 7 + p.getX(i) * 4) * 0.12 * (p.getX(i) + 1.1)); p.needsUpdate = true; }
      // Gewitter: Blitze erhellen kurz alles
      let fl2 = 0; FLASH.forEach((f) => { const d = t - f; if (d > 0 && d < 0.5) fl2 = Math.max(fl2, (d < 0.08 ? 1 : d < 0.16 ? 0.15 : d < 0.24 ? 0.8 : 0.8 * (1 - (d - 0.24) / 0.26))); });
      X.hemi.intensity = mood.hemi + fl2 * 3.2; X.sky.userData.set(mood.sky, fl2 > 0.3 ? 0xffffff : mood.tint, mood.rot);
      torches.forEach((p, k) => { fl[k].forEach((s, i) => { const q = ((t * 2.2 + i / 4 + k * 0.3) % 1); pf(s, p[0] + Math.sin(t * 9 + i) * 0.02, p[1], p[2], q, 0.42, 0.95, 0.9); }); L[1 + k].color.set(0xff9a40); L[1 + k].distance = 9; L[1 + k].intensity = 10 + Math.sin(t * 17 + k * 2) * 2.5; L[1 + k].position.set(p[0], p[1] + 0.1, p[2] + 0.5); });
      // etwas Licht auf die Gesichter: beim Baron vom Fackelschein, bei den Mäusen vom Wetterleuchten
      L[0].distance = 9; if (t >= 3.5 && t < 6.5) { L[0].color.set(0xffb070); L[0].intensity = 16; L[0].position.set(1.4, 3.3, TZ - 2.4); } else if (t >= 12.3) { L[0].color.set(0xfff0c8); L[0].intensity = 13 * sm(seg(t, 12.3, 13.0)); L[0].position.set(-0.6, 2.6, M0 + 0.2); } else L[0].intensity = 0;
      // Schlote qualmen, der Wind drückt den Rauch nach rechts
      STACK.forEach(([x, h, z, r2], n) => stackSmoke[n].forEach((p2, i) => { const k = ((t * 0.16 + i / 9 + n * 0.13) % 1); pf(p2, x + k * k * 9 + Math.sin(i * 2.1 + n) * 0.5 * k, h + 0.4 + k * 6.5, z, k, 2.2 + r2 * 2.6, 0.9, 0); }));
      // giftgrüne Brühe: Strahl wabert, Tropfen fallen, über dem Graben steht ein Schimmer
      gooFall.scale.x = gooFall.scale.z = 0.08 + Math.sin(t * 7) * 0.02; drips.forEach((d2, i) => { const k = ((t * 1.3 + i / 3) % 1); d2.position.y = 1.2 - k * k * 1.15; d2.position.x = PX + Math.sin(i * 2.4) * 0.12; d2.scale.y = 0.1 + k * 0.08; });
      pool.material.opacity = 0.55 + Math.sin(t * 2.3) * 0.12; gooFog.forEach((p2, i) => { const k = ((t * 0.3 + i / 4) % 1); pf(p2, PX + Math.sin(i * 1.9) * 0.7, 0.1, WZ + 2.4 + Math.cos(i * 2.7) * 0.5, k, 1.3, 0.22, 1.2); });
      BOWL.forEach((p0, n) => bowlFire[n].forEach((p2, i) => { const k = ((t * 2.0 + i / 3 + n * 0.27) % 1); pf(p2, p0[0] + Math.sin(t * 8 + i + n) * 0.03, p0[1] + 0.12, p0[2], k, 0.6, 0.95, 0.9); }));
      // Suchscheinwerfer streichen über den Vorplatz – und bleiben an zwei kleinen Panzern hängen
      const lock = sm(seg(t, 12.25, 13.0));
      beams.forEach((bm2, k) => { const p0 = LAMP[k], sd2 = k ? 1 : -1, tx = lerp(sd2 * 2.6 + Math.sin(t * 0.55 + k * 2.2) * 5.5, k ? 0.85 : -0.85, lock), tz = lerp(4.5 + Math.cos(t * 0.41 + k * 1.3) * 5, M0 + (k ? 1.95 : 1.55), lock);
        P3.set(tx - p0.x, -p0.y, tz - p0.z); const len = P3.length(), wd = len * 0.085; P3.normalize(); bm2.b.quaternion.setFromUnitVectors(S3.set(0, -1, 0), P3); bm2.b.scale.set(wd, len, wd);
        bm2.spot.position.set(tx, 0.045, tz); bm2.spot.scale.set(wd * 3.4, wd * 4.4, 1); bm2.spot.material.opacity = 0.5 + lock * 0.3; });
      alarmM.emissiveIntensity = t > 12.6 ? (Math.sin(t * 11) > 0 ? 4.5 : 0.3) : 0;
      // Blitz: bei jedem Einschlag an anderer Stelle am Himmel
      { let on = false; FLASH.forEach((f, n) => { const d2 = t - f; if ((d2 > 0 && d2 < 0.09) || (d2 > 0.16 && d2 < 0.26)) { on = true; bolt.position.x = [-26, 30, -8][n]; bolt.scale.x = n % 2 ? -1 : 1; } }); bolt.visible = on; }
      bats.forEach((o) => { const d2 = t - 8.4 - o.d; o.b.visible = d2 > 0 && d2 < 4.2; if (!o.b.visible) return; o.b.position.set(GW + 1.9 + o.vx * d2, 9.4 + o.vy * d2 + Math.sin(d2 * 5 + o.ph) * 0.25, WZ + 0.6 + o.vz * d2); o.b.rotation.y = -Math.atan2(o.vz, o.vx); const fl3 = Math.sin(d2 * 24 + o.ph) * 0.9; o.w[0].rotation.x = fl3; o.w[1].rotation.x = fl3; });
      // Baron: den Weg herauf, hält mitten auf der Brücke, dreht sich um – und verschwindet im Tor
      let r = X.route([[0, 2.2, 15], [1.8, 0.4, 5], [3.5, 0, TZ]], t), bx = r.x, bz = r.z, ba = r.a, mov = r.mov;
      if (t >= 3.5) { bx = 0; bz = TZ; ba = -Math.PI / 2; }
      if (t > 6.5) { const k = seg(t, 6.5, 8.6); bz = lerp(TZ, -22, k * (0.4 + 0.6 * k)); mov = 1; }
      X.placeTank(btank, bx, bz, ba, t, mov); btank.root.position.y = bz < M0 + 0.3 && bz > M1 - 0.6 ? 0.36 : bz <= M1 - 0.6 ? 0.1 : 0; btank.root.visible = bz > -21; X.bossSmoke(t, mov, true, bz > M0 ? 0x9a94a0 : false);
      X.poseBaron(baron, t, { laugh: t > 5.2 && t < 6.4 ? 1 : 0, talk: t > 3.7 && t < 5.2 ? 1 : 0 }); X.baronLook(1.7, TZ - 3.5, sm(seg(t, 3.5, 4.0)) * (1 - sm(seg(t, 6.3, 6.7))));
      // Fallgitter rasselt herunter (8.35), dann geht die Zugbrücke hoch
      const drop = seg(t, 8.05, 8.35), gy = GH * (1 - drop * drop) + (drop >= 1 ? Math.abs(Math.sin((t - 8.35) * 18)) * 0.08 * Math.max(0, 1 - (t - 8.35) * 3) : 0); gate.position.y = gy;
      dust.forEach((p, i) => { const k = seg(t, 8.35, 9.4); pf(p, -GW + 0.4 + i * (GW * 2 - 0.8) / 5, 0.15, WZ - 0.3, k, 1.1, 0.5, 0.7); });
      const lift = sm(seg(t, 9.2, 11.3)), ang = lift * 1.32 + (lift >= 1 ? 0 : Math.sin(t * 30) * 0.004 * (lift > 0 ? 1 : 0)); bridge.rotation.x = -ang;
      chains.forEach((c, k) => { const s = k ? 1 : -1, ax = s * (GW - 0.15), a0 = V(ax, 5.3, WZ + 0.1), tip = V(ax, 0.3 + Math.sin(ang) * BL * 0.92, M1 - 0.25 + Math.cos(ang) * BL * 0.92), mid2 = a0.clone().add(tip).multiplyScalar(0.5); c.position.copy(mid2); c.scale.y = a0.distanceTo(tip); c.quaternion.setFromUnitVectors(V(0, 1, 0), tip.clone().sub(a0).normalize()); });
      // Krümel und Flocke kommen am Graben an: Brücke oben, Tor zu – aber aufgeben? Niemals.
      const arrive = [12.2, 12.45], xx = [-0.85, 0.85], endZ = [M0 + 1.55, M0 + 1.95];
      mtanks.forEach((tk, i) => {
        const k = seg(t, arrive[i] - 1.5, arrive[i]), e = 1 - (1 - k) * (1 - k), z = lerp(14, endZ[i], e), mv = k > 0 && k < 1 ? 1 : 0, d = t - arrive[i];
        tk.root.visible = t > arrive[0] - 1.55; X.placeTank(tk, xx[i], z, -Math.PI / 2, t, mv); tk.hatch.rotation.z = 1.95;
        if (mv) for (let j = 0; j < 3; j++) { const q = ((t * 2 + j * 0.33 + i * 0.2) % 1); X.puff(26 + i * 3 + j, xx[i], 0.07, z + 0.3 + q * 0.4, q, 0.24, 0.5, 0x9a94a0); }
        X.ride(i, t, { lookUp: d > 0.2 && d < 1.3 ? 0.45 : 0, sad: d > 0.2 && d < 1.3, angry: d >= 1.3, fists: i === 1 && d > 1.6, nod: i === 0 && d > 1.7, lookY: d > 1.3 && d < 1.9 ? (i ? 0.8 : -0.8) * Math.sin(seg(d, 1.3, 1.9) * Math.PI) : 0 });
      });
      X.camShot([
        { t: 0, d: 3.5, from: [-3.6, 0.7, 9.5, 0.6, 3.4, -8], to: [-3.0, 0.9, 6.5, 0.2, 3.6, -9], fov: 48 },                       // die Burg im Gewitter
        { t: 3.5, d: 3.0, from: [1.9, 2.6, TZ - 3.7, 0, 2.45, TZ + 0.25], to: [1.6, 2.55, TZ - 3.4, 0, 2.45, TZ + 0.25], fov: 32 },    // „Endlich zu Hause!“
        { t: 6.5, d: 2.7, from: [-4.6, 1.4, 0.8, 0, 2.2, WZ], to: [-4.0, 1.5, 0.2, 0, 2.4, WZ], fov: 44, shake: 0.02, grow: true }, // ins Tor, das Fallgitter fällt
        { t: 9.2, d: 2.4, from: [5.6, 1.2, 2.4, 0, 3.2, WZ + 0.5], to: [5.0, 1.5, 1.6, 0, 3.6, WZ + 0.5], fov: 46 },               // die Zugbrücke geht hoch
        { t: 11.6, d: 1.6, from: [2.2, 0.45, 1.4, 0, 3.6, WZ], to: [1.9, 0.5, 0.9, 0, 3.9, WZ], fov: 50 },                         // zwei kleine Panzer vor der großen Burg
        { t: 13.2, d: 1.8, from: [-1.5, 0.8, M0 - 1.3, 0, 0.5, M0 + 1.7], to: [-1.2, 0.75, M0 - 1.0, 0, 0.5, M0 + 1.7], fov: 34 }, // … aber aufgeben? Niemals.
      ], t);
    }
    const mood = { sky: 'abend', tint: 0x9a6a8a, rot: 2.0, sun: 0xc8a8ff, si: 1.5, hemi: 0.62, hemiG: 0x221a30, fog: 0x3a2c4c, fn: 12, ff: 80, env: 0.16, exp: 1.12, sunPos: [-9, 11, 8] };
    return { g, mood, play, obst: (t) => [['Fallgitter', 0, WZ - 0.6, t > 8.3 ? 0.4 : 0]].filter((o) => o[3] > 0) };
  }
  const BLOBS = []; function blobGeo(k) { return BLOBS[k] || (BLOBS[k] = blob(1, 3, 0.16, 2 + k * 5)); }

  // einzeln, damit die Regie die Orte in Abschnitten bauen kann (Reihenfolge bleibt gleich, also auch der Zufall)
  const run = (g) => { let r; while (!(r = g.next()).done); return r.value; };
  C3.orteG = { berg: makeBergG, sumpf: makeSumpfG, nacht: makeNachtG, fluss: makeFlussG, burg: makeBurgG }; // stückweise (yield* in der Regie)
  C3.orte = {}; for (const k in C3.orteG) C3.orte[k] = (scene) => run(C3.orteG[k](scene));
  C3.makeOrte = (scene) => { const o = {}; for (const k in C3.orte) { o[k] = C3.orte[k](scene); o[k].g.visible = false; } return o; };
})();
