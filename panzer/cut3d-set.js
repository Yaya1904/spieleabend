// Blechpanzer – 3D-Zwischensequenzen, Teil 4: Kulisse der Waldlichtung
// Himmel (Poly Haven, CC0), Waldboden mit Textur, feines Gras, Blumen, Pilze, Waldweg, Effekte.
(() => {
  const C3 = window.C3; if (!C3 || !C3.ok) return;
  const { T, V, lerp, clamp, mat, shiny, glowMat, mesh, SPH, SPH_LO, CYL, CONE, HEMI, lathe, tex, canvasTex, glowTex, smokeTex } = C3;
  const merge = (l) => T.BufferGeometryUtils.mergeGeometries(l, false);
  function colored(g, hex) { // Geometrie einfärben (für zusammengesetzte Blumen)
    g = g.index ? g.toNonIndexed() : g; const c = new T.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new T.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g;
  }
  const part = (geo, hex, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => { const g = geo.clone(); g.scale(sx, sy, sz); g.rotateX(rx); g.rotateZ(rz); g.rotateY(ry); g.translate(x, y, z); return colored(g, hex); };
  let sd = 9; const rd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };

  // ---------- Lageplan der Lichtung ----------
  // Ein Waldweg quert die Lichtung von links nach rechts; auf ihm kommt der Baron, geht Mama, starten die Mäuse.
  const trailZ = (x) => -1.4 - 0.03 * x;
  const PLAN = {
    trailZ, kitz: [1.0, 0.9], hide: [3.4, -3.35], park: [[4.8, -4.45], [5.1, -5.3]],
    // Kreise, in denen nichts Großes stehen darf (Steine, Büsche, Unterholz)
    keep: [[1.0, 0.9, 1.6], [-0.6, 0.75, 1.3], [3.4, -3.4, 1.0], [4.95, -4.85, 1.15], [6.4, -3.4, 0.8], [4.45, -3.3, 0.7]],
  };
  PLAN.onTrail = (x, z, w = 1.45) => Math.abs(z - trailZ(x)) < w;
  // Fahrweg der Mäusepanzer vom Versteck auf den Waldweg
  PLAN.ramp = (x, z) => x > 4.1 && x < 8.6 && Math.abs(z - (-4.5 + (x - 4.9) * 0.806)) < 1.05;
  // Grashöhe an einer Stelle (0 = kein Gras)
  PLAN.grass = (x, z) => {
    const dt = Math.abs(z - trailZ(x));
    if (dt < 1.2 || PLAN.ramp(x, z)) return 0;
    if (Math.hypot(x - 3.4, z + 3.25) < 0.42) return 0; // Felsen am Versteck
    let h = 0.2 + clamp((Math.hypot(x - 0.5, (z - 0.4) * 1.25) - 5.5) / 5) * 0.14; // am Rand höher
    const mid = Math.hypot((x - 0.4) / 4.6, (z - 0.9) / 2.4); if (mid < 1) h = lerp(0.075, h, clamp((mid - 0.55) / 0.45)); // in der Mitte kurz
    if (dt < 1.9) h = Math.min(h, lerp(0.045, 0.12, (dt - 1.2) / 0.7)); // am Wegrand niedrig
    const hd = Math.hypot(x - 5.3, z + 4.3); if (hd < 2.7) h = Math.min(h, 0.06 + hd * 0.022);
    return h;
  };

  // ---------- Himmel ----------
  function makeSky(scene) {
    const m = new T.MeshBasicMaterial({ side: T.BackSide, depthWrite: false, fog: false, toneMapped: false, color: 0xffffff });
    const sky = new T.Mesh(new T.SphereGeometry(180, 48, 24), m); sky.renderOrder = -10; scene.add(sky);
    const maps = {}; ['tag', 'abend', 'nebel', 'nacht'].forEach((n) => { maps[n] = tex('himmel_' + n + '.jpg', { srgb: true }); maps[n].wrapS = T.RepeatWrapping; maps[n].wrapT = T.ClampToEdgeWrapping; });
    m.map = maps.tag;
    sky.userData.set = (name, tint, rot) => { if (m.map !== maps[name]) { m.map = maps[name]; m.needsUpdate = true; } m.color.set(tint == null ? 0xffffff : tint); sky.rotation.y = rot || 0; };
    sky.userData.maps = maps;
    return sky;
  }

  // ---------- Boden und Waldweg ----------
  function makeGround(scene) {
    const map = tex('boden.webp', { rep: 70, srgb: true, aniso: 16 }), nor = tex('boden_n.webp', { rep: 70, aniso: 8 });
    const g = new T.PlaneGeometry(260, 260); g.setAttribute('uv1', g.attributes.uv.clone());
    // großflächige Flecken gegen das Kachelmuster
    const macro = canvasTex(256, 256, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 240; i++) { const x = rd() * 256, y = rd() * 256, r = 6 + rd() * 22, gr = c.createRadialGradient(x, y, 0, x, y, r), d = rd() < 0.6; gr.addColorStop(0, d ? 'rgba(90,110,70,.5)' : 'rgba(255,255,235,.5)'); gr.addColorStop(1, d ? 'rgba(90,110,70,0)' : 'rgba(255,255,235,0)'); c.fillStyle = gr; c.fillRect(x - r, y - r, r * 2, r * 2); } }, { srgb: false });
    macro.channel = 1;
    const m = new T.MeshStandardMaterial({ map, normalMap: nor, normalScale: new T.Vector2(1.2, 1.2), roughness: 0.96, color: 0xcfe39a, aoMap: macro, aoMapIntensity: 1 });
    const ground = mesh(g, m, scene); ground.rotation.x = -Math.PI / 2; ground.castShadow = false;
    // Waldweg: Erde und Laub mit ausgefransten, weichen Rändern
    const alpha = canvasTex(1024, 128, (c, w, h) => {
      c.fillStyle = '#000'; c.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 3) { const a = 30 + Math.sin(x * 0.021) * 7 + Math.sin(x * 0.07 + 2) * 5 + rd() * 5, b = 98 - Math.sin(x * 0.017 + 1) * 7 - Math.sin(x * 0.06) * 5 - rd() * 5, gr = c.createLinearGradient(0, 0, 0, h);
        gr.addColorStop(0, '#000'); gr.addColorStop(Math.max(0.01, (a - 22) / h), '#000'); gr.addColorStop(a / h, '#fff'); gr.addColorStop(b / h, '#fff'); gr.addColorStop(Math.min(0.99, (b + 22) / h), '#000'); gr.addColorStop(1, '#000'); c.fillStyle = gr; c.fillRect(x, 0, 3, h); }
      const e = c.createLinearGradient(0, 0, w, 0); e.addColorStop(0, '#000'); e.addColorStop(0.08, 'rgba(0,0,0,0)'); e.addColorStop(0.92, 'rgba(0,0,0,0)'); e.addColorStop(1, '#000'); c.fillStyle = e; c.fillRect(0, 0, w, h);
    }, { srgb: false });
    const tm = new T.MeshStandardMaterial({ map: tex('weg.webp', { rep: 22, repY: 2, srgb: true, aniso: 16 }), normalMap: tex('weg_n.webp', { rep: 22, repY: 2 }), alphaMap: alpha, transparent: true, roughness: 1, color: 0xd9c8a8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const tg = new T.PlaneGeometry(64, 4.6, 64, 1); tg.rotateX(-Math.PI / 2);
    { const p = tg.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + trailZ(p.getX(i))); }
    const trail = new T.Mesh(tg, tm); trail.position.y = 0.008; trail.receiveShadow = true; trail.renderOrder = 1; scene.add(trail);
    // kleine Erdfläche am Versteck, wo die Blechpanzer stehen, und die Auffahrt zum Weg
    const pa = canvasTex(128, 128, (c) => { const gr = c.createRadialGradient(64, 64, 10, 64, 64, 62); gr.addColorStop(0, '#fff'); gr.addColorStop(0.55, '#fff'); gr.addColorStop(1, '#000'); c.fillStyle = gr; c.fillRect(0, 0, 128, 128); }, { srgb: false });
    const pm = tm.clone(); pm.alphaMap = pa; pm.map = tex('weg.webp', { rep: 2, srgb: true }); pm.normalMap = tex('weg_n.webp', { rep: 2 });
    for (const [x, z, sx, sz, ry] of [[4.95, -4.85, 2.7, 2.7, 0], [6.3, -3.4, 3.8, 2.4, -0.68], [7.7, -2.3, 3.2, 2.4, -0.68]]) { const p = new T.Mesh(new T.PlaneGeometry(1, 1), pm); p.rotation.set(-Math.PI / 2, 0, ry); p.scale.set(sx, sz, 1); p.position.set(x, 0.011, z); p.receiveShadow = true; p.renderOrder = 2; scene.add(p); }
    return { ground, trail };
  }

  // ---------- Gras: feine Halme auf gekreuzten Karten, wiegen sich im Wind ----------
  // Generator: Die 30 000 Halme werden in Scheiben gesetzt, damit der Aufbau nebenher im Menü kein Bild kostet (makeGrass baut in einem Zug)
  function* makeGrassG(scene, far) {
    const col = canvasTex(64, 128, (c) => { const g = c.createLinearGradient(0, 128, 0, 0); g.addColorStop(0, '#5f8f34'); g.addColorStop(0.5, '#8fc04a'); g.addColorStop(1, '#d3ec8e'); c.fillStyle = g; c.fillRect(0, 0, 64, 128); });
    const alpha = canvasTex(256, 128, (c, w, h) => {
      c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff';
      for (let i = 0; i < 26; i++) { const x = 8 + rd() * (w - 16), hh = h * (0.45 + rd() * 0.55), lean = (rd() - 0.5) * 34, bw = 2.2 + rd() * 2.4;
        c.beginPath(); c.moveTo(x - bw, h); c.quadraticCurveTo(x - bw * 0.6 + lean * 0.3, h - hh * 0.6, x + lean, h - hh); c.quadraticCurveTo(x + bw * 0.6 + lean * 0.3, h - hh * 0.6, x + bw, h); c.closePath(); c.fill(); }
    }, { srgb: false });
    const card = new T.PlaneGeometry(1, 1); card.translate(0, 0.5, 0);
    const geo = merge([0, 1.05, 2.1].map((a) => { const g = card.clone(); g.rotateY(a); return g; }));
    { const n = geo.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0); } // Licht wie der Boden: keine dunklen Rückseiten
    const m = new T.MeshStandardMaterial({ map: col, alphaMap: alpha, alphaTest: 0.4, alphaToCoverage: true, side: T.DoubleSide, roughness: 0.9 });
    m.onBeforeCompile = (sh) => { sh.uniforms.uTime = { value: 0 }; m.userData.sh = sh;
      sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\n float ph = instanceMatrix[3][0] * 1.3 + instanceMatrix[3][2] * 0.9; float k = uv.y * uv.y;\n transformed.x += (sin(uTime * 1.7 + ph) * 0.09 + sin(uTime * 3.1 + ph * 1.7) * 0.03) * k;\n transformed.z += cos(uTime * 1.3 + ph * 0.8) * 0.06 * k;\n#endif'); };
    const N = far ? 7000 : 30000, im = new T.InstancedMesh(geo, m, N), M = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), c = new T.Color(); let n = 0;
    for (let i = 0; i < N * 3 && n < N; i++) {
      if (i % 5000 === 4999) yield;
      let x, z, h, w;
      if (far) { const a = rd() * 6.283, r = 11 + rd() * 16; x = Math.cos(a) * r; z = Math.sin(a) * r * 0.85 - 2; if (z > 7 || PLAN.onTrail(x, z, 1.4)) continue; h = 0.26 + rd() * 0.2; w = 0.5 + rd() * 0.3; }
      else { const a = rd() * 6.283, r = Math.sqrt(rd()) * 12.5; x = Math.cos(a) * r; z = Math.sin(a) * r * 0.82 - 0.6; h = PLAN.grass(x, z); if (!h) continue; h *= 0.75 + rd() * 0.6; w = 0.2 + rd() * 0.14 + h * 0.5; }
      e.set(0, rd() * 6.283, 0); q.setFromEuler(e); M.compose(V(x, -0.004, z), q, V(w, h, w)); im.setMatrixAt(n, M);
      im.setColorAt(n, c.setHSL(0.225 + rd() * 0.05, 0.42 + rd() * 0.16, 0.6 + rd() * 0.16)); n++;
    }
    im.count = n; im.castShadow = false; im.receiveShadow = true; im.frustumCulled = false; scene.add(im);
    im.userData.wind = (t) => { if (m.userData.sh) m.userData.sh.uniforms.uTime.value = t; };
    return im;
  }
  const makeGrass = (scene, far) => { const g = makeGrassG(scene, far); let r; while (!(r = g.next()).done); return r.value; };

  // ---------- Blumen: Gänseblümchen, Glockenblumen, Mohn (je eine zusammengesetzte Form, vielfach gesetzt) ----------
  function flowerGeos() {
    const S = new T.SphereGeometry(1, 6, 4), C = new T.CylinderGeometry(1, 1, 1, 5, 1, true), green = 0x4f8a2e, out = [];
    const stem = (h) => [part(C, green, 0, h / 2, 0, 0.0045, h, 0.0045), part(S, green, 0.02, h * 0.35, 0, 0.022, 0.004, 0.009, 0, 0, 0.5), part(S, green, -0.018, h * 0.2, 0.004, 0.02, 0.004, 0.008, 0, 0, -0.6)];
    { const h = 0.15, l = stem(h); l.push(part(S, 0xf6c21c, 0, h + 0.004, 0, 0.014, 0.008, 0.014)); for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283; l.push(part(S, 0xffffff, Math.cos(a) * 0.024, h + 0.003, -Math.sin(a) * 0.024, 0.017, 0.0028, 0.0065, 0, a, 0.18)); } out.push(merge(l)); }
    { const h = 0.2, l = stem(h); for (let i = 0; i < 3; i++) { const y = h - i * 0.035, a = i * 2.2; l.push(part(new T.ConeGeometry(1, 1, 6, 1, true), 0x7f6bff, Math.cos(a) * 0.016, y - 0.012, Math.sin(a) * 0.016, 0.014, 0.03, 0.014, 0, 0, 0)); l.push(part(S, 0xf6e27a, Math.cos(a) * 0.016, y - 0.026, Math.sin(a) * 0.016, 0.004, 0.006, 0.004)); } out.push(merge(l)); }
    { const h = 0.19, l = stem(h); l.push(part(S, 0x2a2018, 0, h + 0.006, 0, 0.009, 0.009, 0.009)); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; l.push(part(S, i % 2 ? 0xe2372c : 0xf0503a, Math.cos(a) * 0.017, h + 0.008, -Math.sin(a) * 0.017, 0.022, 0.004, 0.018, 0, a, 0.5)); } out.push(merge(l)); }
    { const h = 0.12, l = stem(h); l.push(part(S, 0xfff3a8, 0, h + 0.004, 0, 0.008, 0.006, 0.008)); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; l.push(part(S, 0xff9ec4, Math.cos(a) * 0.017, h + 0.003, -Math.sin(a) * 0.017, 0.013, 0.003, 0.0085, 0, a, 0.25)); } out.push(merge(l)); }
    return out;
  }
  function makeFlowers(scene) {
    const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: T.DoubleSide }), M = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), all = [];
    flowerGeos().forEach((g, k) => {
      const N = [230, 110, 90, 170][k], im = new T.InstancedMesh(g, m, N); let n = 0;
      for (let i = 0; i < N * 6 && n < N; i++) {
        // in lockeren Gruppen
        const cx = (rd() - 0.5) * 21, cz = (rd() - 0.5) * 13 - 0.5, cnt = 2 + Math.floor(rd() * 5);
        for (let j = 0; j < cnt && n < N; j++) { const x = cx + (rd() - 0.5) * 0.7, z = cz + (rd() - 0.5) * 0.7, gh = PLAN.grass(x, z); if (!gh || Math.hypot(x - 1, z - 0.9) < 0.75) continue;
          const s = (0.75 + rd() * 0.6) * (gh < 0.1 ? 0.8 : 1.15); e.set((rd() - 0.5) * 0.3, rd() * 6.283, (rd() - 0.5) * 0.3); q.setFromEuler(e); M.compose(V(x, 0, z), q, V(s, s * (0.9 + rd() * 0.3), s)); im.setMatrixAt(n++, M); }
      }
      im.count = n; im.castShadow = false; im.receiveShadow = true; im.frustumCulled = false; scene.add(im); all.push(im);
    });
    return all;
  }

  // ---------- Pilze: Fliegenpilz mit Lamellen, Manschette und Tupfen ----------
  let gillT = null;
  const CAP = [[0, 1], [0.36, 0.97], [0.7, 0.82], [0.93, 0.45], [1, 0.03]], capY = (u) => { for (let i = 0; i < CAP.length - 1; i++) if (u <= CAP[i + 1][0]) return lerp(CAP[i][1], CAP[i + 1][1], (u - CAP[i][0]) / (CAP[i + 1][0] - CAP[i][0])); return 0; };
  function mushroom(parent, x, z, s, o = {}) {
    const g = new T.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); g.rotation.set((rd() - 0.5) * 0.16, rd() * 6.28, (rd() - 0.5) * 0.16); parent.add(g);
    const capM = new T.MeshPhysicalMaterial({ color: o.col || 0xcf2a22, roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.25 }), stemM = mat(0xf4ecd9, 0.85), wart = mat(0xfff8ea, 0.7);
    stemM.bumpMap = C3.furTex(); stemM.bumpScale = 0.6;
    if (!gillT) gillT = canvasTex(256, 256, (c) => { c.fillStyle = '#f1e4c6'; c.fillRect(0, 0, 256, 256); c.strokeStyle = 'rgba(150,120,80,.75)'; c.lineWidth = 1.4; for (let i = 0; i < 90; i++) { const a = i / 90 * 6.283; c.beginPath(); c.moveTo(128 + Math.cos(a) * 14, 128 + Math.sin(a) * 14); c.lineTo(128 + Math.cos(a) * 128, 128 + Math.sin(a) * 128); c.stroke(); } });
    const flat = o.flat || 0; // 0 = junger runder Hut, 1 = aufgeschirmt
    mesh(lathe([[0.066, 0], [0.07, 0.02], [0.056, 0.07], [0.044, 0.15], [0.039, 0.24], [0.036, 0.3]], 20), stemM, g);
    mesh(lathe([[0.039, 0.215], [0.06, 0.2], [0.07, 0.172]], 20), new T.MeshStandardMaterial({ color: 0xf4ecd9, roughness: 0.85, side: T.DoubleSide }), g); // Manschette
    const R = lerp(0.17, 0.25, flat), H = lerp(0.16, 0.085, flat), y0 = 0.28;
    mesh(lathe([[R * 0.985, 0.0], [R, 0.012], [R * 0.93, H * 0.45], [R * 0.7, H * 0.82], [R * 0.36, H * 0.97], [0.0, H]], 36), capM, g, 0, y0, 0);
    const under = mesh(new T.CircleGeometry(R * 0.985, 36), new T.MeshStandardMaterial({ map: gillT, roughness: 0.9, side: T.DoubleSide }), g, 0, y0 + 0.002, 0); under.rotation.x = Math.PI / 2;
    const n = 12 + Math.floor(rd() * 7);
    for (let k = 0; k < n; k++) { const a = rd() * 6.283, u = 0.12 + rd() * 0.8, rr = u * R, yy = y0 + H * capY(u) + 0.003, w = mesh(SPH_LO, wart, g, Math.cos(a) * rr, yy, Math.sin(a) * rr, 0.017 + rd() * 0.012, 0.007, 0.017 + rd() * 0.012); w.rotation.set(Math.sin(a) * u * 0.9, 0, -Math.cos(a) * u * 0.9); w.castShadow = false; }
    g.userData = { r: R * s, h: (y0 + H) * s };
    return g;
  }

  // ---------- Effekte ----------
  function makeFx(scene) {
    const fx = {};
    const flashT = canvasTex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,250,220,1)'); gr.addColorStop(0.25, 'rgba(255,200,90,.85)'); gr.addColorStop(1, 'rgba(255,120,20,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(255,240,200,.9)'; g.lineWidth = 3; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + 0.2; g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + Math.cos(a) * (36 + (i % 2) * 24), 64 + Math.sin(a) * (36 + (i % 2) * 24)); g.stroke(); } });
    fx.flash = new T.Sprite(new T.SpriteMaterial({ map: flashT, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); scene.add(fx.flash);
    fx.flashL = new T.PointLight(0xffb060, 0, 9, 1.5); scene.add(fx.flashL);
    fx.tracer = mesh(CYL, new T.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false }), scene); fx.tracer.castShadow = false; fx.tracer.receiveShadow = false;
    const sm = smokeTex();
    fx.puffs = Array.from({ length: 40 }, () => { const s = new T.Sprite(new T.SpriteMaterial({ map: sm, transparent: true, depthWrite: false, opacity: 0, rotation: rd() * 6.28 })); s.userData.r = rd() * 6.28; scene.add(s); return s; });
    fx.tears = Array.from({ length: 6 }, () => { const o = mesh(SPH, new T.MeshPhysicalMaterial({ color: 0xbfe6ff, roughness: 0.02, clearcoat: 1, transparent: true, opacity: 0.82, emissive: 0x4f8fc0, emissiveIntensity: 0.25 }), scene, 0, -5, 0, 0.014, 0.02, 0.014); o.castShadow = false; return o; });
    fx.birds = Array.from({ length: 9 }, () => { const b = new T.Group(); mesh(SPH_LO, mat(0x2a2a30), b, 0, 0, 0, 0.07, 0.03, 0.03); for (const k of [-1, 1]) { const w = new T.Group(); b.add(w); const p = mesh(new T.PlaneGeometry(0.1, 0.2), new T.MeshStandardMaterial({ color: 0x2a2a30, side: T.DoubleSide }), w, 0, 0, 0.1 * k); p.rotation.x = Math.PI / 2; } scene.add(b); return b; });
    fx.dust = Array.from({ length: 46 }, () => { const s = new T.Sprite(new T.SpriteMaterial({ map: glowTex('rgba(255,250,220,.9)', 'rgba(255,250,220,0)'), transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0.5 })); s.scale.setScalar(0.028); s.userData = { x: (rd() - 0.5) * 9, y: 0.25 + rd() * 2.5, z: (rd() - 0.5) * 6, p: rd() * 6 }; scene.add(s); return s; });
    // Schmetterling mit gemusterten Flügeln
    const wt = canvasTex(64, 64, (g) => { g.clearRect(0, 0, 64, 64); g.fillStyle = '#ffb02e'; g.beginPath(); g.ellipse(34, 22, 26, 18, -0.3, 0, 6.3); g.fill(); g.beginPath(); g.ellipse(26, 46, 18, 14, 0.4, 0, 6.3); g.fill(); g.strokeStyle = '#3a2410'; g.lineWidth = 3; g.beginPath(); g.ellipse(34, 22, 25, 17, -0.3, 0, 6.3); g.stroke(); g.beginPath(); g.ellipse(26, 46, 17, 13, 0.4, 0, 6.3); g.stroke(); g.fillStyle = '#fff'; for (const [x, y] of [[50, 14], [44, 28], [34, 52]]) { g.beginPath(); g.arc(x, y, 3, 0, 6.3); g.fill(); } });
    const bfo = new T.Group(); bfo.scale.setScalar(1.5); scene.add(bfo); const bf = new T.Group(); bfo.add(bf);
    mesh(SPH_LO, mat(0x2a1c12), bf, 0, 0, 0, 0.03, 0.007, 0.007).castShadow = false;
    fx.wings = [-1, 1].map((k) => { const w = new T.Group(); bf.add(w); const m = mesh(new T.PlaneGeometry(0.1, 0.1), new T.MeshStandardMaterial({ map: wt, transparent: true, alphaTest: 0.5, side: T.DoubleSide, roughness: 0.7, emissive: 0x553300, emissiveIntensity: 0.4 }), w, 0.005, 0, 0.05 * k); m.rotation.x = -Math.PI / 2 * k; m.scale.y = k; return w; });
    fx.bf = bfo;
    // Beerenzweig, den Mama im Maul trägt
    const tw = fx.twig = new T.Group(); scene.add(tw);
    const wood = mat(0x5a3d22, 0.9), leaf = new T.MeshStandardMaterial({ color: 0x4f9a35, roughness: 0.7, side: T.DoubleSide }), berry = shiny(0x7a1f8a);
    mesh(C3.tube([[-0.16, 0, 0], [-0.05, 0.012, 0.01], [0.06, 0.0, -0.01], [0.17, 0.02, 0.0]], 0.007, { seg: 12, taper: 0.5 }), wood, tw);
    for (const [x, z, a] of [[-0.12, 0.03, 0.9], [-0.04, -0.035, -1.0], [0.05, 0.035, 0.8], [0.12, -0.03, -0.9], [0.17, 0.012, 0.2]]) { const l = mesh(SPH_LO, leaf, tw, x, 0.012, z, 0.036, 0.004, 0.018); l.rotation.y = a; }
    for (const [x, y, z] of [[-0.09, -0.03, 0.012], [-0.07, -0.045, -0.012], [-0.05, -0.03, 0.016], [0.02, -0.035, -0.014], [0.04, -0.05, 0.008], [0.065, -0.032, -0.006], [0.11, -0.03, 0.012]]) { mesh(SPH_LO, berry, tw, x, y, z, 0.017, 0.017, 0.017); const st = mesh(CYL, wood, tw, x, y / 2 + 0.008, z, 0.0018, Math.abs(y), 0.0018); st.castShadow = false; }
    return fx;
  }
  // Rauchwölkchen i an Ort (x,y,z); k = Alter 0..1, s = Größe, op = Deckkraft, col = Farbe
  function puff(fx, i, x, y, z, k, s, op, col) {
    const p = fx.puffs[i]; if (!p) return; p.position.set(x, y + k * 0.6 * s, z); p.scale.setScalar(s * (0.45 + k * 1.1)); p.material.opacity = Math.sin(Math.min(1, k * 4) * Math.PI / 2) * (1 - k) * op; p.material.rotation = p.userData.r + k * 1.2; p.material.color.set(col == null ? 0xffffff : col);
  }

  Object.assign(C3, { PLAN, makeSky, makeGround, makeGrass, makeGrassG, makeFlowers, mushroom, makeFx, puff, setRd: (n) => { sd = n; } });
})();
