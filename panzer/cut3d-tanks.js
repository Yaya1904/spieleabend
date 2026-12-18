// Blechpanzer – 3D-Zwischensequenzen, Teil 3: Fahrzeuge (selbst modelliert)
// Aufzieh-Blechpanzer der Mäuse und der große Panzer von Baron Krawall. Fahrtrichtung ist +x.
(() => {
  const C3 = window.C3; if (!C3 || !C3.ok) return;
  const { T, V, lerp, mat, shiny, tin, glowMat, mesh, SPH, SPH_LO, SPH_XS, CYL, CONE, BOX, HEMI, cap, rbox, prism, lathe, tube, many, bake, canvasTex, stick, tex } = C3;

  // Kette aus einzelnen Gliedern, die um die Laufräder läuft; ret(phase) bewegt sie
  function track(parent, o) {
    const len = o.x1 - o.x0, L = 2 * len + 2 * Math.PI * o.r, n = o.n, M = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), p = V(0, 0, 0), s = V(1, 1, 1);
    const link = new T.BoxGeometry(L / n * 0.82, o.t || 0.03, o.w), im = new T.InstancedMesh(link, o.mat, n), grip = new T.InstancedMesh(new T.BoxGeometry(L / n * 0.3, (o.t || 0.03) * 1.9, o.w * 0.86), o.mat, n);
    function at(d) { // Weg d -> Ort und Winkel
      d = ((d % L) + L) % L;
      if (d < len) return [o.x0 + d, o.cy + o.r, 0];
      d -= len; if (d < Math.PI * o.r) { const a = d / o.r; return [o.x1 + Math.sin(a) * o.r, o.cy + Math.cos(a) * o.r, -a]; }
      d -= Math.PI * o.r; if (d < len) return [o.x1 - d, o.cy - o.r, Math.PI];
      d -= len; const a = d / o.r; return [o.x0 - Math.sin(a) * o.r, o.cy - Math.cos(a) * o.r, Math.PI - a];
    }
    function set(ph) {
      for (let i = 0; i < n; i++) { const [x, y, a] = at(i * L / n + ph); e.set(0, 0, a); q.setFromEuler(e); p.set(x, y, o.z); M.compose(p, q, s); im.setMatrixAt(i, M); grip.setMatrixAt(i, M); }
      im.instanceMatrix.needsUpdate = true; grip.instanceMatrix.needsUpdate = true;
    }
    im.castShadow = grip.castShadow = true; im.receiveShadow = true; parent.add(im); parent.add(grip); set(0);
    return set;
  }
  // Laufrad mit Nabe; Achse = z
  function wheel(parent, x, y, z, r, w, rim, hub, teeth) {
    const g = new T.Group(); g.position.set(x, y, z); parent.add(g);
    const c = mesh(CYL, rim, g, 0, 0, 0, r, w, r); c.rotation.x = Math.PI / 2;
    const h = mesh(CYL, hub, g, 0, 0, 0, r * 0.45, w * 1.25, r * 0.45); h.rotation.x = Math.PI / 2;
    const k = z > 0 ? 1 : -1;
    for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; mesh(SPH_XS, hub, g, Math.cos(a) * r * 0.68, Math.sin(a) * r * 0.68, k * w * 0.5, r * 0.09, r * 0.09, r * 0.06); }
    if (teeth) for (let i = 0; i < teeth; i++) { const a = i / teeth * 6.283, t = mesh(BOX, hub, g, Math.cos(a) * r * 1.02, Math.sin(a) * r * 1.02, 0, r * 0.2, r * 0.16, w * 0.5); t.rotation.z = a; }
    return g;
  }
  function decal(txt, col) {
    return new T.MeshStandardMaterial({ map: canvasTex(128, 128, (g) => { g.clearRect(0, 0, 128, 128); g.fillStyle = col || '#fff'; g.beginPath(); g.arc(64, 64, 56, 0, 6.3); g.fill(); g.globalCompositeOperation = 'destination-out'; g.font = '900 84px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 64, 70); }), transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 });
  }

  // ================= Blechpanzer der Mäuse =================
  function* makeTankG(col, sc, opts = {}) {
    const root = new T.Group(), body = new T.Group(); root.add(body); body.scale.setScalar(sc);
    const paint = tin(col, 0.6), trim = tin(col, 0.5); paint.userData.tint = 1; trim.userData.tint = 0.58; trim.color.multiplyScalar(0.58);
    const dark = mat(0x26242a, 0.6, 0.3), rubber = mat(0x1b1a1e, 0.85, 0.1), steel = tin(0xa4aab2, 0.2, { m: 0.9, r: 0.3 }), gold = tin(0xdcaa3a, 0.3, { m: 1, r: 0.25 }), hole = mat(0x09080c, 1);
    const cream = tin(0xf3ead2, 0.5, { m: 0.2 });
    // Wanne: dunkler Unterbau, darauf der lackierte Aufbau mit schräger Bugplatte
    mesh(prism([[-0.54, 0.15], [-0.59, 0.3], [0.5, 0.3], [0.62, 0.23], [0.53, 0.15]], 0.5), trim, body);
    mesh(prism([[-0.57, 0.295], [-0.5, 0.435], [0.2, 0.435], [0.57, 0.295]], 0.6, 0.016), paint, body);
    mesh(rbox(0.5, 0.02, 0.44, 0.008), trim, body, -0.13, 0.443, 0); // Deckplatte
    for (const k of [-1, 1]) {
      mesh(rbox(1.26, 0.026, 0.21, 0.01), trim, body, 0, 0.283, 0.392 * k); // Kettenblech
      const mf = mesh(rbox(0.16, 0.024, 0.21, 0.01), trim, body, 0.685, 0.243, 0.392 * k); mf.rotation.z = -0.6; const mr = mesh(rbox(0.14, 0.024, 0.21, 0.01), trim, body, -0.68, 0.25, 0.392 * k); mr.rotation.z = 0.55;
      mesh(rbox(0.98, 0.15, 0.12, 0.04), dark, body, 0, 0.13, 0.33 * k);
      mesh(BOX, cream, body, -0.13, 0.365, 0.3005 * k, 0.72, 0.032, 0.004); // Zierstreifen
      for (const dx of [-0.36, 0.08]) mesh(BOX, dark, body, dx, 0.365, 0.3012 * k, 0.008, 0.12, 0.003); // Blechfugen
      const hl = new T.Group(); body.add(hl); hl.position.set(0.44, 0.39, 0.2 * k); hl.rotation.z = -0.36; // Scheinwerfer
      mesh(CYL, steel, hl, 0, 0, 0, 0.05, 0.05, 0.05).rotation.z = Math.PI / 2; mesh(SPH, glowMat(0xfff2c0, 1.4), hl, 0.024, 0, 0, 0.014, 0.041, 0.041);
      const d = mesh(new T.PlaneGeometry(0.13, 0.13), decal(opts.num || '1', '#f3ead2'), body, -0.3, 0.365, 0.3035 * k); d.rotation.y = k > 0 ? 0 : Math.PI; d.castShadow = false;
      mesh(rbox(0.2, 0.06, 0.07, 0.015), steel, body, 0.02, 0.325, 0.42 * k); // Werkzeugkasten auf dem Kettenblech
    }
    const rv = []; for (const k of [-1, 1]) { for (let i = 0; i < 11; i++) rv.push([-0.5 + i * 0.1, 0.318, 0.301 * k, 0.01]); for (let i = 0; i < 6; i++) rv.push([-0.35 + i * 0.09, 0.455, 0.2 * k, 0.008]); }
    for (let i = 0; i < 5; i++) rv.push([0.585, 0.2, -0.2 + i * 0.1, 0.01]);
    many(SPH_XS, steel, body, rv);
    const sp = mesh(rbox(0.07, 0.16, 0.05, 0.012), rubber, body, 0.4, 0.37, 0); sp.rotation.z = -0.36 + Math.PI / 2; // Ersatz-Kettenglieder auf dem Bug
    yield;
    // Laufwerk
    const wheels = [], tracks = [];
    for (const k of [-1, 1]) {
      for (let i = 0; i < 4; i++) wheels.push(wheel(body, -0.33 + i * 0.22, 0.105, 0.475 * k, 0.085, 0.05, steel, paint));
      wheels.push(wheel(body, 0.5, 0.135, 0.475 * k, 0.09, 0.05, steel, gold, 9)); wheels.push(wheel(body, -0.5, 0.135, 0.475 * k, 0.09, 0.05, steel, paint));
      tracks.push(track(body, { x0: -0.5, x1: 0.5, cy: 0.135, r: 0.112, z: 0.39 * k, w: 0.19, n: 38, t: 0.022, mat: rubber }));
    }
    yield;
    // Turm mit echter Einstiegsluke
    const tur = new T.Group(); body.add(tur); tur.position.set(-0.1, 0.47, 0);
    const hr = opts.hr || 0.165;
    mesh(lathe([[0.265, -0.035], [0.285, 0.0], [0.275, 0.06], [hr + 0.05, 0.11], [hr + 0.052, 0.15], [hr + 0.034, 0.17], [hr, 0.165]], 44), paint, tur);
    mesh(new T.TorusGeometry(0.283, 0.012, 6, 44), cream, tur, 0, 0.02, 0).rotation.x = Math.PI / 2;
    const well = mesh(new T.CylinderGeometry(hr, hr, 0.12, 36, 1, true), new T.MeshStandardMaterial({ color: 0x09080c, roughness: 1, side: T.BackSide }), tur, 0, 0.105, 0); well.castShadow = false;
    const floor = mesh(CYL, hole, tur, 0, 0.05, 0, hr, 0.01, hr); floor.castShadow = false;
    mesh(new T.TorusGeometry(hr + 0.04, 0.011, 8, 44), steel, tur, 0, 0.168, 0).rotation.x = Math.PI / 2;
    const rr = []; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283 + 0.2; rr.push([Math.cos(a) * 0.268, 0.075, Math.sin(a) * 0.268, 0.0095]); } many(SPH_XS, steel, tur, rr);
    const hatch = new T.Group(); tur.add(hatch); hatch.position.set(-hr - 0.045, 0.178, 0);
    const lid = mesh(lathe([[0.0, 0.03], [hr * 0.6, 0.028], [hr + 0.03, 0.016], [hr + 0.04, 0.0], [0, 0]], 36, false), paint, hatch, hr + 0.045, 0, 0);
    mesh(new T.TorusGeometry(0.04, 0.009, 6, 16, Math.PI), steel, hatch, hr + 0.045, 0.028, 0); // Griff
    mesh(CYL, steel, hatch, 0, 0.004, 0, 0.02, 0.14, 0.02).rotation.x = Math.PI / 2; // Scharnier
    const barrel = new T.Group(); tur.add(barrel); barrel.position.set(0.23, 0.04, 0);
    mesh(SPH, trim, barrel, 0.0, 0, 0, 0.1, 0.08, 0.11); // Blende
    mesh(lathe([[0.05, 0], [0.05, 0.1], [0.04, 0.12], [0.04, 0.44], [0.058, 0.45], [0.058, 0.53], [0.036, 0.53], [0.036, 0.4]], 24, false), paint, barrel, 0.04, 0, 0).rotation.z = -Math.PI / 2;
    mesh(new T.TorusGeometry(0.042, 0.008, 6, 20), cream, barrel, 0.3, 0, 0).rotation.y = Math.PI / 2;
    yield;
    // Antenne mit Wimpel, Auspuff, Abschlepphaken
    stick(CYL, steel, tur, [-0.19, 0.08, -0.17], [-0.12, 1, 0], 0.42, 0.006);
    const flag = mesh(new T.PlaneGeometry(0.13, 0.07), new T.MeshStandardMaterial({ color: 0xffffff, side: T.DoubleSide, roughness: 0.8 }), tur, -0.305, 0.45, -0.17); flag.material.userData.tint = 1.25;
    mesh(CYL, steel, body, -0.52, 0.4, -0.2, 0.028, 0.2, 0.028).rotation.z = Math.PI / 2 - 0.4; mesh(CYL, hole, body, -0.613, 0.439, -0.2, 0.02, 0.01, 0.02).rotation.z = Math.PI / 2 - 0.4;
    mesh(new T.TorusGeometry(0.035, 0.01, 6, 14, Math.PI), steel, body, 0.6, 0.2, 0).rotation.set(Math.PI / 2, 0, -Math.PI / 2);
    // Aufziehschlüssel hinten – es sind ja Blechpanzer!
    const key = new T.Group(); body.add(key); key.position.set(-0.585, 0.3, 0.06);
    mesh(CYL, gold, key, -0.07, 0, 0, 0.018, 0.14, 0.018).rotation.z = Math.PI / 2; mesh(CYL, steel, key, -0.005, 0, 0, 0.035, 0.02, 0.035).rotation.z = Math.PI / 2;
    for (const k of [-1, 1]) mesh(new T.TorusGeometry(0.058, 0.017, 10, 24), gold, key, -0.15, 0, 0.06 * k).rotation.y = Math.PI / 2;
    yield;
    // ---------- Ausrüstung und Kleinteile: Es sind Mäuse auf großer Fahrt ----------
    const wood = mat(0x8a5a2e, 0.8), leather = mat(0x4f3220, 0.8), rope = mat(0xb8996a, 0.95), cheese = mat(0xf2c033, 0.5), rind = mat(0xc98f1e, 0.65), glass = shiny(0x1c2f48);
    const cloth = mat(0x7d8f5c, 0.95); cloth.bumpMap = C3.furTex(); cloth.bumpScale = 0.6;
    // Bugplatte: gepresste Sicken und der Sehschlitz des Fahrers
    for (const z of [-0.105, 0.105]) { const rib = mesh(rbox(0.3, 0.012, 0.022, 0.005), paint, body, 0.395, 0.366, z); rib.rotation.z = -0.362; }
    const visor = new T.Group(); body.add(visor); visor.position.set(0.262, 0.424, 0); visor.rotation.z = -0.362;
    mesh(rbox(0.07, 0.04, 0.17, 0.012), trim, visor); mesh(BOX, glass, visor, 0.036, 0.002, 0, 0.004, 0.014, 0.12); mesh(rbox(0.085, 0.01, 0.19, 0.004), paint, visor, 0.004, 0.023, 0);
    // Heck: Lüftungsgitter mit Lamellen, Tankdeckel
    { const ux = 0.447, uy = 0.894, a = Math.atan2(uy, ux);
      for (let i = 0; i < 5; i++) { const d = 0.03 + i * 0.026, sl = mesh(rbox(0.016, 0.014, 0.17, 0.004), dark, body, -0.57 + ux * d - uy * 0.007, 0.295 + uy * d + ux * 0.007, 0.185); sl.rotation.z = a; }
      const fr = mesh(rbox(0.15, 0.008, 0.2, 0.003), trim, body, -0.57 + ux * 0.082 - uy * 0.002, 0.295 + uy * 0.082 + ux * 0.002, 0.185); fr.rotation.z = a; }
    for (const k of [-1, 1]) { mesh(CYL, gold, body, -0.45, 0.441, 0.215 * k, 0.024, 0.012, 0.024); mesh(CYL, steel, body, -0.45, 0.449, 0.215 * k, 0.012, 0.01, 0.012);
      for (let i = 0; i < 3; i++) mesh(BOX, dark, body, -0.455, 0.345 + i * 0.016, 0.3012 * k, 0.07, 0.007, 0.003); // Kiemen in der Seitenwand
      for (const x of [-0.2, 0.15]) mesh(rbox(0.014, 0.008, 0.19, 0.003), trim, body, x, 0.299, 0.392 * k); } // Sicken im Kettenblech
    yield;
    // links hinten: ein Keil Käse als Proviant, mit einem Riemen festgezurrt
    const prov = new T.Group(); body.add(prov); prov.position.set(-0.42, 0.297, 0.392); prov.rotation.y = 0.1;
    const wedge = prism([[-0.1, 0], [0.085, -0.075], [0.085, 0.075]], 0.085, 0.01); wedge.rotateX(-Math.PI / 2); wedge.translate(0, 0.0425, 0);
    mesh(wedge, cheese, prov);
    mesh(rbox(0.012, 0.08, 0.146, 0.004), rind, prov, 0.087, 0.0425, 0); // Rinde am breiten Ende
    const holes = [[-0.01, 0.0865, 0.0, 0.02, 0.004, 0.02], [0.045, 0.0865, 0.03, 0.014, 0.004, 0.014], [0.04, 0.0865, -0.035, 0.011, 0.004, 0.011], [-0.05, 0.0865, -0.005, 0.009, 0.004, 0.009]];
    for (const k of [-1, 1]) for (const [x, y, r] of [[0.03, 0.05, 0.016], [-0.02, 0.03, 0.011], [0.06, 0.022, 0.009]]) { const zz = (0.075 * (x + 0.1) / 0.185 + 0.002) * k; holes.push([x, y, zz, r, r, 0.004, 0, -0.385 * k, 0]); }
    many(SPH_XS, rind, prov, holes).castShadow = false;
    const strap = mesh(rbox(0.02, 0.1, 0.13, 0.006), leather, prov, 0.035, 0.044, 0); strap.scale.z = 1.02; mesh(BOX, steel, prov, 0.035, 0.096, 0.02, 0.026, 0.006, 0.02);
    // rechts hinten: Schlafrolle, mit zwei Riemen aufs Kettenblech geschnallt
    const roll = new T.Group(); body.add(roll); roll.position.set(-0.42, 0.336, -0.395);
    mesh(CYL, cloth, roll, 0, 0, 0, 0.04, 0.2, 0.04).rotation.z = Math.PI / 2;
    for (const x of [-0.1, 0.1]) mesh(new T.TorusGeometry(0.03, 0.006, 5, 18), mat(0x9aab78, 0.95), roll, x, 0, 0).rotation.y = Math.PI / 2; // die aufgerollten Enden
    for (const x of [-0.05, 0.05]) mesh(new T.TorusGeometry(0.042, 0.006, 5, 18), leather, roll, x, 0, 0).rotation.y = Math.PI / 2;
    // links vorn: Schaufel; rechts vorn: aufgeschossenes Abschleppseil
    stick(CYL, wood, body, [0.17, 0.306, 0.44], [1, 0, 0], 0.27, 0.008); mesh(rbox(0.085, 0.01, 0.06, 0.012), steel, body, 0.475, 0.306, 0.44); mesh(CYL, steel, body, 0.425, 0.306, 0.44, 0.011, 0.03, 0.011).rotation.z = Math.PI / 2;
    for (const x of [0.22, 0.36]) mesh(rbox(0.016, 0.022, 0.04, 0.004), steel, body, x, 0.305, 0.44); // Halteklammern
    for (const [r, y] of [[0.062, 0.304], [0.05, 0.305], [0.058, 0.318]]) mesh(new T.TorusGeometry(r, 0.009, 6, 22), rope, body, 0.33, y, -0.4).rotation.x = Math.PI / 2;
    mesh(rbox(0.02, 0.03, 0.05, 0.005), steel, body, 0.33, 0.31, -0.345);
    yield;
    // Turm: Winkelspiegel, Griffstangen, Suchscheinwerfer, Ring auf dem Lukendeckel
    for (const az of [-0.62, 0.62]) { const pg = new T.Group(); tur.add(pg); pg.position.set(Math.cos(az) * (hr + 0.02), 0.158, Math.sin(az) * (hr + 0.02)); pg.rotation.y = -az;
      mesh(rbox(0.045, 0.036, 0.062, 0.008), trim, pg); mesh(BOX, glass, pg, 0.0232, 0.004, 0, 0.003, 0.016, 0.044); }
    for (const k of [-1, 1]) { const pts = []; for (let i = 0; i <= 8; i++) { const a = (1.02 + i / 8 * 1.1) * k; pts.push([Math.cos(a) * 0.292, 0.088, Math.sin(a) * 0.292]); }
      const a0 = 1.02 * k, a1 = 2.12 * k; pts.unshift([Math.cos(a0) * 0.272, 0.08, Math.sin(a0) * 0.272]); pts.push([Math.cos(a1) * 0.272, 0.08, Math.sin(a1) * 0.272]);
      mesh(tube(pts, 0.0065, { seg: 20, rad: 6 }), steel, tur); }
    const lamp = new T.Group(); tur.add(lamp); lamp.position.set(0.185, 0.135, -0.145); lamp.rotation.y = 0.5;
    mesh(lathe([[0.012, -0.035], [0.03, -0.02], [0.04, 0.02], [0.042, 0.03]], 20), steel, lamp).rotation.z = -Math.PI / 2; mesh(SPH, glowMat(0xfff2c0, 1.2), lamp, 0.022, 0, 0, 0.012, 0.036, 0.036);
    mesh(CYL, steel, lamp, -0.005, -0.045, 0, 0.008, 0.05, 0.008);
    mesh(new T.TorusGeometry(hr * 0.56, 0.006, 6, 30), cream, hatch, hr + 0.045, 0.0295, 0).rotation.x = Math.PI / 2;
    yield;
    bake(root, [lid, flag]); // starre Teile je Material verschmelzen: rund 50 statt 150 Zeichenaufrufe
    return { root, body, tur, barrel, hatch, lid, key, wheels, tracks, flag, sc, hr, rimY: 0.165, floorY: 0.055 };
  }

  // ================= Der Panzer von Baron Krawall =================
  function* makeBossG(sc) {
    const root = new T.Group(), body = new T.Group(); root.add(body); body.scale.setScalar(sc);
    const armor = tin(0x3d2f5e, 0.45, { m: 0.6, r: 0.42, rep: 3 }), plate = tin(0x2a2140, 0.3, { m: 0.65, r: 0.5, rep: 3 }), dark = mat(0x1b1920, 0.6, 0.4), rubber = mat(0x151418, 0.85, 0.1);
    const steel = tin(0x8d939c, 0.15, { m: 0.95, r: 0.32 }), gold = tin(0xdcaa3a, 0.3, { m: 1, r: 0.25 }), red = glowMat(0xff3018, 2.6), hole = mat(0x070609, 1), wood = mat(0x6a4226, 0.7);
    const floorN = tex('riffel_n.webp', { rep: 3 }); const deck = new T.MeshStandardMaterial({ color: 0x2c2a33, roughness: 0.55, metalness: 0.7, normalMap: floorN });
    // Wanne: lang, kantig, mit schräger Front
    mesh(rbox(1.56, 0.3, 0.8, 0.05), armor, body, 0, 0.4, 0);
    mesh(rbox(1.2, 0.04, 0.72, 0.012), deck, body, -0.1, 0.565, 0);
    const nose = mesh(rbox(0.46, 0.06, 0.78, 0.02), plate, body, 0.68, 0.47, 0); nose.rotation.z = -0.72;
    const low = mesh(rbox(0.34, 0.05, 0.76, 0.02), plate, body, 0.76, 0.28, 0); low.rotation.z = 0.75;
    // Rammschild mit Zähnen
    const ram = new T.Group(); body.add(ram); ram.position.set(0.98, 0.2, 0);
    mesh(rbox(0.07, 0.3, 1.24, 0.02), steel, ram, 0, 0.02, 0).rotation.z = -0.22;
    for (let i = 0; i < 7; i++) { const t = mesh(CONE, steel, ram, 0.075, -0.07, -0.51 + i * 0.17, 0.05, 0.16, 0.05); t.rotation.z = -Math.PI / 2 - 0.35; }
    for (const k of [-1, 1]) { stick(CYL, dark, body, [0.72, 0.36, 0.3 * k], [1, -0.45, 0.25 * k], 0.3, 0.03); } // Streben
    // grimmige rote Scheinwerfer unter schrägen Blenden
    const eyes = [];
    for (const k of [-1, 1]) {
      const e = mesh(SPH, red, body, 0.775, 0.455, 0.2 * k, 0.03, 0.045, 0.085); eyes.push(e);
      const brow = mesh(rbox(0.1, 0.03, 0.24, 0.01), plate, body, 0.775, 0.512, 0.2 * k); brow.rotation.set(0.34 * k, 0, -0.5);
    }
    yield;
    // Laufwerk: breite Ketten, große Räder, Stachel-Schürzen
    const wheels = [], tracks = [];
    for (const k of [-1, 1]) {
      mesh(rbox(1.5, 0.2, 0.2, 0.06), dark, body, 0, 0.19, 0.5 * k);
      for (let i = 0; i < 5; i++) wheels.push(wheel(body, -0.5 + i * 0.25, 0.14, 0.64 * k, 0.115, 0.06, steel, armor));
      wheels.push(wheel(body, 0.72, 0.2, 0.64 * k, 0.13, 0.06, steel, gold, 11)); wheels.push(wheel(body, -0.72, 0.2, 0.64 * k, 0.13, 0.06, steel, armor));
      tracks.push(track(body, { x0: -0.72, x1: 0.72, cy: 0.2, r: 0.165, z: 0.52 * k, w: 0.27, n: 44, t: 0.03, mat: rubber }));
      mesh(rbox(1.66, 0.035, 0.3, 0.012), plate, body, 0, 0.4, 0.545 * k); // Kettenblech
      const skirt = mesh(rbox(1.3, 0.2, 0.03, 0.01), plate, body, -0.02, 0.31, 0.685 * k); skirt.rotation.x = -0.12 * k;
      for (let i = 0; i < 6; i++) { const sp = mesh(CONE, steel, body, -0.55 + i * 0.21, 0.31, 0.74 * k, 0.04, 0.14, 0.04); sp.rotation.x = Math.PI / 2 * k; }
      // Seitenkanzel mit kleinem Geschütz
      const pod = new T.Group(); body.add(pod); pod.position.set(0.3, 0.52, 0.36 * k);
      mesh(HEMI, armor, pod, 0, 0, 0, 0.13, 0.11, 0.13); stick(CYL, steel, pod, [0.05, 0.05, 0], [1, 0.08, 0.35 * k], 0.26, 0.018);
      // Auspuffrohre hinten
      mesh(CYL, steel, body, -0.66, 0.74, 0.27 * k, 0.045, 0.42, 0.045); mesh(CYL, hole, body, -0.66, 0.951, 0.27 * k, 0.034, 0.01, 0.034);
      mesh(new T.TorusGeometry(0.047, 0.012, 6, 16), dark, body, -0.66, 0.86, 0.27 * k).rotation.x = Math.PI / 2;
    }
    yield;
    const rv = [];
    for (const k of [-1, 1]) { for (let i = 0; i < 15; i++) { rv.push([-0.7 + i * 0.1, 0.52, 0.404 * k, 0.014]); rv.push([-0.7 + i * 0.1, 0.29, 0.404 * k, 0.014]); } for (let i = 0; i < 11; i++) rv.push([-0.62 + i * 0.13, 0.395, 0.701 * k, 0.012]); }
    many(SPH_XS, steel, body, rv);
    // Ketten am Bug
    for (const k of [-1, 1]) for (let i = 0; i < 5; i++) { const l = mesh(new T.TorusGeometry(0.022, 0.006, 5, 10), steel, body, 0.93, 0.43 - i * 0.036, 0.5 * k); l.rotation.y = i % 2 ? 0 : Math.PI / 2; }
    yield;
    // Turm: kantig, wuchtig, mit dickem Rohr
    const tur = new T.Group(); body.add(tur); tur.position.set(-0.1, 0.59, 0);
    mesh(lathe([[0.38, 0], [0.4, 0.03], [0.4, 0.06]], 8, false), plate, tur, 0, 0, 0).rotation.y = Math.PI / 8; // Drehkranz
    mesh(rbox(0.78, 0.24, 0.62, 0.05), armor, tur, 0, 0.18, 0);
    const tf = mesh(rbox(0.3, 0.05, 0.6, 0.02), plate, tur, 0.42, 0.2, 0); tf.rotation.z = -1.0;
    for (const k of [-1, 1]) { const sd = mesh(rbox(0.74, 0.2, 0.04, 0.015), plate, tur, -0.02, 0.17, 0.325 * k); sd.rotation.x = 0.12 * k; }
    const tr = []; for (const k of [-1, 1]) for (let i = 0; i < 8; i++) tr.push([-0.34 + i * 0.095, 0.3, 0.292 * k, 0.012]); many(SPH_XS, steel, tur, tr);
    const barrel = new T.Group(); tur.add(barrel); barrel.position.set(0.42, 0.17, 0);
    mesh(rbox(0.2, 0.2, 0.3, 0.05), plate, barrel, 0.0, 0, 0);
    mesh(lathe([[0.09, 0], [0.09, 0.16], [0.07, 0.19], [0.07, 0.62], [0.105, 0.63], [0.105, 0.8], [0.062, 0.8], [0.062, 0.6]], 28, false), armor, barrel, 0.06, 0, 0).rotation.z = -Math.PI / 2;
    for (const dx of [0.3, 0.74, 0.82]) mesh(new T.TorusGeometry(dx > 0.7 ? 0.107 : 0.074, 0.012, 6, 24), gold, barrel, dx, 0, 0).rotation.y = Math.PI / 2;
    // Suchscheinwerfer
    const lamp = new T.Group(); tur.add(lamp); lamp.position.set(0.2, 0.36, -0.2); mesh(CYL, dark, lamp, 0, 0, 0, 0.07, 0.09, 0.07).rotation.z = Math.PI / 2; mesh(SPH, glowMat(0xfff0c0, 1.2), lamp, 0.04, 0, 0, 0.012, 0.058, 0.058); mesh(CYL, steel, lamp, 0, -0.06, 0, 0.012, 0.06, 0.012);
    yield;
    // Kommandantenkuppel: hier schaut der Baron heraus
    const cup = new T.Group(); tur.add(cup); cup.position.set(-0.14, 0.3, 0);
    const cr = 0.165;
    mesh(lathe([[cr + 0.06, 0], [cr + 0.065, 0.05], [cr + 0.04, 0.1], [cr + 0.03, 0.12], [cr, 0.115]], 36), armor, cup);
    const well = mesh(new T.CylinderGeometry(cr, cr, 0.12, 32, 1, true), new T.MeshStandardMaterial({ color: 0x070609, roughness: 1, side: T.BackSide }), cup, 0, 0.06, 0); well.castShadow = false;
    mesh(CYL, hole, cup, 0, 0.02, 0, cr, 0.01, cr).castShadow = false;
    mesh(new T.TorusGeometry(cr + 0.035, 0.012, 8, 36), gold, cup, 0, 0.12, 0).rotation.x = Math.PI / 2;
    const hatch = new T.Group(); cup.add(hatch); hatch.position.set(-cr - 0.05, 0.125, 0);
    const lid = mesh(lathe([[0, 0.035], [cr * 0.6, 0.032], [cr + 0.03, 0.018], [cr + 0.04, 0], [0, 0]], 32, false), armor, hatch, cr + 0.05, 0, 0);
    mesh(CYL, steel, hatch, 0, 0.004, 0, 0.022, 0.18, 0.022).rotation.x = Math.PI / 2;
    // Gewehr auf einer Drehlafette vorn an der Kuppel
    const gunYaw = new T.Group(); cup.add(gunYaw); gunYaw.position.set(cr + 0.075, 0.1, 0);
    mesh(CYL, steel, gunYaw, 0, 0.035, 0, 0.016, 0.09, 0.016); mesh(SPH_LO, steel, gunYaw, 0, 0.085, 0, 0.026, 0.026, 0.026);
    const gun = new T.Group(); gunYaw.add(gun); gun.position.set(0, 0.105, 0);
    mesh(CYL, dark, gun, 0.2, 0, 0, 0.011, 0.44, 0.011).rotation.z = Math.PI / 2; // Lauf
    mesh(CYL, steel, gun, 0.425, 0, 0, 0.016, 0.05, 0.016).rotation.z = Math.PI / 2; // Mündung
    mesh(rbox(0.2, 0.045, 0.036, 0.012), dark, gun, 0.0, -0.004, 0); // Kasten
    const st = mesh(rbox(0.2, 0.06, 0.032, 0.014), wood, gun, -0.17, -0.02, 0); st.rotation.z = 0.16; // Kolben
    mesh(rbox(0.16, 0.028, 0.03, 0.01), wood, gun, 0.17, -0.016, 0); // Vorderschaft
    mesh(CYL, gold, gun, 0.02, 0.042, 0, 0.016, 0.2, 0.016).rotation.z = Math.PI / 2; mesh(CYL, shiny(0x6ac8ff), gun, 0.122, 0.042, 0, 0.0145, 0.004, 0.0145).rotation.z = Math.PI / 2; // Zielfernrohr
    for (const dx of [-0.04, 0.08]) mesh(CYL, steel, gun, dx, 0.022, 0, 0.006, 0.03, 0.006);
    const muzzle = new T.Group(); gun.add(muzzle); muzzle.position.set(0.46, 0, 0);
    yield;
    // Fahne mit goldenem K
    const pole = new T.Group(); body.add(pole); pole.position.set(-0.7, 0.57, -0.3);
    mesh(CYL, steel, pole, 0, 0.36, 0, 0.012, 0.72, 0.012); mesh(SPH_LO, gold, pole, 0, 0.73, 0, 0.03, 0.03, 0.03);
    const fg = new T.PlaneGeometry(0.42, 0.26, 10, 1); fg.translate(-0.21, 0, 0);
    // Vorder- und Rückseite getrennt, damit das K auf beiden Seiten richtig herum steht
    const flagArt = (flip) => canvasTex(128, 80, (g) => { if (flip) { g.translate(128, 0); g.scale(-1, 1); } g.fillStyle = '#a3182c'; g.fillRect(0, 0, 128, 80); g.strokeStyle = '#e0b040'; g.lineWidth = 5; g.strokeRect(5, 5, 118, 70); g.fillStyle = '#e0b040'; g.font = '900 54px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('K', 64, 43); });
    const flag = mesh(fg, new T.MeshStandardMaterial({ side: T.FrontSide, roughness: 0.8, map: flagArt(false) }), pole, 0, 0.57, 0);
    mesh(fg, new T.MeshStandardMaterial({ side: T.BackSide, roughness: 0.8, map: flagArt(true) }), pole, 0, 0.57, 0);
    flag.userData.base = fg.attributes.position.array.slice();
    // Aufziehschlüssel – auch der Baron fährt Blech
    const key = new T.Group(); body.add(key); key.position.set(-0.8, 0.4, 0.0);
    mesh(CYL, gold, key, -0.09, 0, 0, 0.026, 0.2, 0.026).rotation.z = Math.PI / 2; mesh(CYL, steel, key, 0, 0, 0, 0.05, 0.03, 0.05).rotation.z = Math.PI / 2;
    for (const k of [-1, 1]) mesh(new T.TorusGeometry(0.085, 0.024, 10, 24), gold, key, -0.2, 0, 0.088 * k).rotation.y = Math.PI / 2;
    yield;
    bake(root, [lid, flag, ...eyes]);
    return { root, body, tur, barrel, hatch, lid, key, wheels, tracks, sc, boss: true, cup, gun, gunYaw, muzzle, flag, eyes, seatY: 0.0, pipes: [[-0.66, 0.97, 0.27], [-0.66, 0.97, -0.27]] };
  }
  // Fahne flattern lassen
  function waveFlag(flag, t) {
    const p = flag.geometry.attributes.position, b = flag.userData.base;
    for (let i = 0; i < p.count; i++) { const x = b[i * 3]; p.setZ(i, Math.sin(x * 14 + t * 7) * 0.035 * (-x / 0.42)); }
    p.needsUpdate = true;
  }
  // Fahrzeug hinstellen: a = Fahrtrichtung, moving = rollt gerade (0..1)
  function placeTank(tk, x, z, a, t, moving) {
    tk.root.position.set(x, 0, z); tk.root.rotation.set(0, -a, 0);
    tk.body.position.y = moving ? Math.abs(Math.sin(t * 22)) * 0.008 * tk.sc : 0;
    tk.body.rotation.z = moving ? Math.sin(t * 9) * 0.006 : 0;
    const ph = moving ? t * 1.7 : 0;
    tk.wheels.forEach((w) => { w.rotation.z = -ph / 0.1; });
    tk.tracks.forEach((s) => s(ph));
    tk.key.rotation.x = t * (moving ? 6 : 1.2);
    if (tk.boss) { waveFlag(tk.flag, t); tk.eyes.forEach((e) => { e.material.emissiveIntensity = 2.2 + Math.sin(t * 5) * 0.6; }); }
  }

  // Die Bauer sind Generatoren: Jedes yield ist eine Stelle, an der der Aufbau kurz Platz für ein Bild machen kann.
  // makeTank/makeBoss bauen in einem Zug, makeTankG/makeBossG stückweise (yield* in der Regie).
  const run = (g) => { let r; while (!(r = g.next()).done); return r.value; };
  const makeTank = (...a) => run(makeTankG(...a)), makeBoss = (...a) => run(makeBossG(...a));
  Object.assign(C3, { makeTank, makeBoss, makeTankG, makeBossG, placeTank });
})();
