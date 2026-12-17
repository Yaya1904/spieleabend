// Blechpanzer – Zwischensequenzen in 3D (Three.js; Figuren und Fahrzeuge selbst modelliert,
// Bäume, Büsche, Farne und Felsen aus Quaternius „Stylized Nature MegaKit“, CC0 – siehe models/LIZENZ.md)
// Wald-Lichtung mit Mama Reh, Rehkitz Pünktchen, Baron Krawall in seinem Panzer und zwei kleinen Mäusen,
// die alles beobachten und dann in ihre Blechpanzer springen.
// API: Cut3D.ok · Cut3D.init(canvas) · Cut3D.render('intro'|'outro', t, colors) · Cut3D.still(which, t, w, h, colors) -> Canvas
(() => {
  const T = window.THREE;
  let wald = null, waldP = null;
  const HERE = ((document.currentScript && document.currentScript.src) || location.href).replace(/[^/]*$/, '');
  const api = { ok: false, init, render, still, warm, overlaps, ready: () => (waldP || Promise.resolve(false)), get wald() { return !!(world && world.waldOn); }, info: () => (R ? { calls: R.info.render.calls, tris: R.info.render.triangles } : null) };
  window.Cut3D = api;
  if (!T) return;
  try { const c = document.createElement('canvas'); if (!(c.getContext('webgl2') || c.getContext('webgl'))) return; } catch (e) { return; }
  api.ok = true;

  // ---------- Helfer ----------
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const sm = (x) => x * x * (3 - 2 * x);
  const lerp = (a, b, k) => a + (b - a) * k;
  const V = (x, y, z) => new T.Vector3(x, y, z);
  let seed = 5; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const fur = (c, sheen) => new T.MeshPhysicalMaterial({ color: c, roughness: 0.85, sheen: 1, sheenRoughness: 0.6, sheenColor: new T.Color(sheen || c).offsetHSL(0, -0.1, 0.25) });
  const mat = (c, r = 0.7, m = 0) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
  const shiny = (c) => new T.MeshPhysicalMaterial({ color: c, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.05 });
  function mesh(geo, m, parent, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) {
    const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; o.receiveShadow = true; if (parent) parent.add(o); return o;
  }
  const SPH = new T.SphereGeometry(1, 32, 24), SPH_LO = new T.SphereGeometry(1, 16, 12), CYL = new T.CylinderGeometry(1, 1, 1, 24), CONE = new T.ConeGeometry(1, 1, 24);
  const cap = (r, l) => new T.CapsuleGeometry(r, l, 8, 16);
  function rbox(w, h, d, r) { // abgerundeter Quader
    const s = new T.Shape(), x = -w / 2 + r, y = -d / 2 + r, W = w - 2 * r, D = d - 2 * r;
    s.moveTo(x, y - r); s.lineTo(x + W, y - r); s.quadraticCurveTo(x + W + r, y - r, x + W + r, y); s.lineTo(x + W + r, y + D); s.quadraticCurveTo(x + W + r, y + D + r, x + W, y + D + r);
    s.lineTo(x, y + D + r); s.quadraticCurveTo(x - r, y + D + r, x - r, y + D); s.lineTo(x - r, y); s.quadraticCurveTo(x - r, y - r, x, y - r);
    const g = new T.ExtrudeGeometry(s, { depth: Math.max(0.001, h - 2 * r), bevelEnabled: true, bevelThickness: r, bevelSize: r * 0.9, bevelSegments: 4, curveSegments: 6 });
    g.rotateX(-Math.PI / 2); g.translate(0, -(h - 2 * r) / 2, 0); g.computeVertexNormals(); return g;
  }
  function blob(r, detail, amp, sd) { // organische Kugel (Baumkronen, Steine)
    let g = new T.IcosahedronGeometry(r, detail); g.deleteAttribute('normal'); g.deleteAttribute('uv'); g = T.BufferGeometryUtils.mergeVertices(g);
    const p = g.attributes.position, v = new T.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = Math.sin(v.x * 3.1 + sd) * Math.cos(v.y * 2.7 + sd * 1.3) * Math.sin(v.z * 3.3 + sd * 0.7); v.multiplyScalar(1 + n * amp); p.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals(); return g;
  }
  function glowTex(inner, outer) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, inner); gr.addColorStop(1, outer);
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
  }

  // ---------- Figuren ----------
  function makeDeer(s, kid) {
    const root = new T.Group(), body = new T.Group(); root.add(body); body.position.y = 0.95 * s;
    const coat = fur(kid ? 0xb8703c : 0xa0613a), light = fur(0xf3e2c8), dark = mat(0x2a1a12, 0.5), pink = fur(0xe8a3a0);
    mesh(cap(0.27 * s, 0.62 * s), coat, body, 0, 0, 0).rotation.z = Math.PI / 2;
    mesh(SPH, light, body, 0.05 * s, -0.12 * s, 0, 0.42 * s, 0.17 * s, 0.22 * s);
    mesh(SPH, light, body, -0.52 * s, 0.1 * s, 0, 0.08 * s, 0.1 * s, 0.06 * s); // Schwänzchen
    if (kid) for (let i = 0; i < 12; i++) { const a = rnd() * 6.28, u = rnd(); mesh(SPH_LO, light, body, (-0.35 + u * 0.7) * s, (0.18 + Math.sin(a) * 0.05) * s, (Math.cos(a) * 0.16) * s, 0.04 * s, 0.022 * s, 0.04 * s); }
    const neck = new T.Group(); body.add(neck); neck.position.set(0.38 * s, 0.12 * s, 0);
    mesh(cap(0.12 * s, 0.4 * s), coat, neck, 0.06 * s, 0.22 * s, 0).rotation.z = -0.35;
    const head = new T.Group(); neck.add(head); head.position.set(0.16 * s, 0.5 * s, 0);
    const hk = kid ? 1.25 : 1; // Kitz: größerer Kopf
    mesh(SPH, coat, head, 0, 0, 0, 0.17 * s * hk, 0.15 * s * hk, 0.14 * s * hk);
    mesh(SPH, coat, head, 0.15 * s * hk, -0.05 * s * hk, 0, 0.12 * s * hk, 0.08 * s * hk, 0.085 * s * hk);
    mesh(SPH, light, head, 0.17 * s * hk, -0.1 * s * hk, 0, 0.08 * s * hk, 0.04 * s * hk, 0.07 * s * hk);
    mesh(SPH, dark, head, 0.26 * s * hk, -0.035 * s * hk, 0, 0.035 * s * hk, 0.03 * s * hk, 0.04 * s * hk); // Nase
    const eyes = [], xs = [], ears = [];
    for (const k of [-1, 1]) {
      const e = new T.Group(); head.add(e); e.position.set(0.07 * s * hk, 0.03 * s * hk, 0.11 * s * hk * k);
      mesh(SPH, shiny(0x140c08), e, 0, 0, 0, 0.045 * s * hk, 0.05 * s * hk, 0.03 * s * hk);
      mesh(SPH_LO, mat(0xffffff, 0.2), e, 0.025 * s * hk, 0.02 * s * hk, 0.016 * k * s * hk, 0.012 * s * hk, 0.012 * s * hk, 0.012 * s * hk);
      eyes.push(e);
      const x = new T.Group(); head.add(x); x.position.copy(e.position); x.visible = false;
      for (const r of [0.7, -0.7]) { const b = mesh(new T.BoxGeometry(1, 1, 1), dark, x, 0.01 * s, 0, 0, 0.012 * s * hk, 0.08 * s * hk, 0.02 * s * hk); b.rotation.x = r; }
      xs.push(x);
      const ear = new T.Group(); head.add(ear); ear.position.set(-0.06 * s * hk, 0.11 * s * hk, 0.09 * s * hk * k); ear.rotation.x = -0.5 * k;
      mesh(SPH, coat, ear, 0, 0.1 * s * hk, 0, 0.05 * s * hk, 0.13 * s * hk, 0.03 * s * hk);
      mesh(SPH, pink, ear, 0.012 * s, 0.1 * s * hk, 0.005 * k, 0.035 * s * hk, 0.1 * s * hk, 0.018 * s * hk);
      ears.push(ear);
    }
    const legs = [];
    for (const [x, z] of [[0.3, 0.13], [0.3, -0.13], [-0.32, 0.13], [-0.32, -0.13]]) {
      const l = new T.Group(); body.add(l); l.position.set(x * s, -0.12 * s, z * s);
      mesh(cap(0.05 * s, 0.62 * s), coat, l, 0, -0.38 * s, 0);
      mesh(SPH_LO, dark, l, 0.01 * s, -0.78 * s, 0, 0.05 * s, 0.04 * s, 0.05 * s);
      legs.push(l);
    }
    const band = mesh(CYL, mat(0xffffff, 0.9), legs[0], 0, -0.48 * s, 0, 0.065 * s, 0.09 * s, 0.065 * s); band.visible = false; // Verband (Outro)
    return { root, body, neck, head, eyes, xs, ears, legs, band, s };
  }
  function poseDeer(d, t, walk, graze, opt = {}) {
    const s = d.s, ph = t * 9 * (walk || 0);
    d.legs.forEach((l, i) => { l.rotation.z = walk ? Math.sin(ph + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.45 * walk : 0; });
    d.body.position.y = 0.95 * s + (walk ? Math.abs(Math.sin(ph)) * 0.04 * s : Math.sin(t * 2) * 0.006 * s);
    d.neck.rotation.z = -(graze || 0) * 1.15 + (opt.sad ? -0.5 : 0) + (opt.look || 0);
    d.head.rotation.z = (graze || 0) * 0.4 + (opt.sad ? -0.3 : 0);
    const blink = (t % 3.7) < 0.12;
    d.eyes.forEach((e, k) => { e.visible = !opt.x; e.scale.y = blink ? 0.15 : 1; });
    d.xs.forEach((x) => { x.visible = !!opt.x; });
    d.ears.forEach((e, k) => { e.rotation.x = (k ? 1 : -1) * (opt.scared ? -0.2 : 0.5 + Math.sin(t * 1.3 + k) * 0.08) + (opt.sad ? (k ? -0.6 : 0.6) : 0); e.rotation.z = opt.scared ? 0.9 : 0; });
    d.root.rotation.x = 0;
  }

  function makeMouse(furCol, scarfCol) {
    const root = new T.Group(), body = new T.Group(); root.add(body);
    const f = fur(furCol), belly = fur(0xfaf1ea), pink = fur(0xf4a6b8), eyeM = shiny(0x0d0a12), white = mat(0xffffff, 0.15);
    mesh(SPH, f, body, 0, 0.07, 0, 0.062, 0.07, 0.056);
    mesh(SPH, belly, body, 0.03, 0.06, 0, 0.04, 0.05, 0.042);
    const head = new T.Group(); body.add(head); head.position.set(0.025, 0.15, 0);
    mesh(SPH, f, head, 0, 0, 0, 0.058, 0.054, 0.056);
    mesh(SPH, f, head, 0.045, -0.012, 0, 0.034, 0.028, 0.03); // Schnäuzchen
    mesh(SPH, pink, head, 0.078, -0.006, 0, 0.011, 0.01, 0.012); // Nase
    const eyes = [], brows = [], ears = [];
    for (const k of [-1, 1]) {
      const e = new T.Group(); head.add(e); e.position.set(0.036, 0.012, 0.03 * k);
      mesh(SPH, eyeM, e, 0, 0, 0, 0.016, 0.019, 0.014);
      mesh(SPH_LO, white, e, 0.011, 0.007, 0.004 * k, 0.005, 0.005, 0.005);
      mesh(SPH_LO, white, e, 0.012, -0.004, 0.008 * k, 0.0025, 0.0025, 0.0025);
      eyes.push(e);
      const b = mesh(cap(0.003, 0.016), mat(0x3a2a2a), head, 0.042, 0.04, 0.03 * k); b.rotation.x = Math.PI / 2; brows.push(b);
      const ear = new T.Group(); head.add(ear); ear.position.set(-0.005, 0.03, 0.04 * k); ear.rotation.set(-0.8 * k, 0.55 * k, 0);
      mesh(SPH, f, ear, 0, 0.04, 0, 0.012, 0.046, 0.046);
      mesh(SPH, pink, ear, 0.007, 0.04, 0, 0.007, 0.035, 0.035);
      ears.push(ear);
      for (const a of [-0.25, 0, 0.25]) { const w = mesh(CYL, mat(0xf0e8e0, 0.6), head, 0.07, -0.012, 0.012 * k, 0.0012, 0.05, 0.0012); w.rotation.set(Math.PI / 2, 0, a); w.position.z += 0.02 * k; }
      const cheek = mesh(SPH_LO, new T.MeshStandardMaterial({ color: 0xff8fa8, transparent: true, opacity: 0.45 }), head, 0.04, -0.016, 0.042 * k, 0.012, 0.008, 0.006);
      cheek.castShadow = false;
    }
    const mouth = mesh(new T.TorusGeometry(0.008, 0.0018, 6, 12, Math.PI), mat(0x5a2a2a), head, 0.064, -0.03, 0); mouth.rotation.set(0, Math.PI / 2, Math.PI);
    // Schal in Spielerfarbe
    const scarf = mat(scarfCol, 0.8);
    mesh(new T.TorusGeometry(0.04, 0.012, 10, 24), scarf, body, 0.02, 0.12, 0, 1, 1, 1).rotation.x = Math.PI / 2;
    const tailS = mesh(rbox(0.02, 0.006, 0.05, 0.002), scarf, body, -0.03, 0.1, 0.035); tailS.rotation.set(0.4, 0.3, 1.1);
    const arms = [], legs = [];
    for (const k of [-1, 1]) {
      const a = new T.Group(); body.add(a); a.position.set(0.02, 0.1, 0.05 * k); mesh(cap(0.011, 0.03), f, a, 0, -0.022, 0); mesh(SPH_LO, pink, a, 0, -0.045, 0, 0.012, 0.01, 0.012); arms.push(a);
      const l = new T.Group(); body.add(l); l.position.set(0, 0.03, 0.03 * k); mesh(SPH, pink, l, 0.02, -0.025, 0, 0.026, 0.008, 0.014); legs.push(l);
    }
    const curve = new T.CatmullRomCurve3([V(-0.05, 0.03, 0), V(-0.11, 0.02, 0.02), V(-0.16, 0.06, -0.02), V(-0.19, 0.12, 0.01)]);
    const tail = mesh(new T.TubeGeometry(curve, 20, 0.004, 6), pink, body);
    return { root, body, head, eyes, brows, ears, arms, legs, mouth, tail };
  }
  function poseMouse(m, t, o = {}) {
    const blink = ((t + (o.ph || 0)) % 3.1) < 0.1;
    m.eyes.forEach((e) => { e.scale.y = blink ? 0.15 : 1; });
    m.brows.forEach((b, k) => { b.rotation.y = o.angry ? (k ? -0.6 : 0.6) : 0; b.position.y = o.angry ? 0.034 : 0.044; });
    m.mouth.rotation.z = o.angry ? 0 : Math.PI; m.mouth.position.y = o.angry ? -0.034 : -0.03;
    m.ears.forEach((e, k) => { e.rotation.z = Math.sin(t * 2.3 + k * 2 + (o.ph || 0)) * 0.12; });
    const run = o.run || 0;
    m.body.position.y = run ? Math.abs(Math.sin(t * 18)) * 0.03 : Math.sin(t * 3 + (o.ph || 0)) * 0.002;
    m.legs.forEach((l, k) => { l.rotation.z = run ? Math.sin(t * 18 + k * Math.PI) * 0.8 : 0; });
    m.arms.forEach((a, k) => { a.rotation.z = o.wave && k ? -2.4 + Math.sin(t * 10) * 0.4 : run ? Math.sin(t * 18 + k * Math.PI) * 0.6 : 0.2; a.rotation.x = (k ? -1 : 1) * 0.2; });
    m.head.rotation.z = o.nod ? Math.sin(t * 8) * 0.15 : 0;
    m.body.scale.setScalar(1);
  }

  function makeTank(col, sc, opts = {}) {
    const root = new T.Group(), body = new T.Group(); root.add(body); body.scale.setScalar(sc);
    const paint = new T.MeshPhysicalMaterial({ color: col, roughness: 0.35, metalness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.25 });
    const dark = mat(0x26242a, 0.6, 0.3), steel = mat(0x9aa0a8, 0.35, 0.8), gold = mat(0xd8a637, 0.3, 0.9);
    mesh(rbox(1.1, 0.28, 0.62, 0.07), paint, body, 0, 0.3, 0);
    const wheels = [];
    for (const k of [-1, 1]) {
      mesh(rbox(1.24, 0.22, 0.2, 0.09), dark, body, 0, 0.13, 0.36 * k);
      for (let i = 0; i < 5; i++) { const w = mesh(CYL, steel, body, -0.44 + i * 0.22, 0.12, 0.47 * k, 0.075, 0.03, 0.075); w.rotation.x = Math.PI / 2; wheels.push(w); }
      for (let i = 0; i < 10; i++) mesh(new T.BoxGeometry(0.04, 0.025, 0.21), mat(0x3a3840, 0.8), body, -0.56 + i * 0.125, 0.245, 0.36 * k);
    }
    const tur = new T.Group(); body.add(tur); tur.position.set(-0.05, 0.44, 0);
    mesh(SPH, paint, tur, 0, 0, 0, 0.27, 0.16, 0.25);
    mesh(CYL, paint, tur, 0, -0.03, 0, 0.27, 0.08, 0.25);
    const barrel = new T.Group(); tur.add(barrel); barrel.position.set(0.18, 0.03, 0);
    mesh(CYL, paint, barrel, 0.25, 0, 0, 0.045, 0.5, 0.045).rotation.z = Math.PI / 2;
    mesh(CYL, dark, barrel, 0.5, 0, 0, 0.055, 0.06, 0.055).rotation.z = Math.PI / 2;
    const hr = opts.hr || 0.11, hatch = new T.Group(); tur.add(hatch);
    let lid;
    if (opts.hr) { // Mäuse-Panzer: richtige Einstiegsluke mit Rand, Maus passt hinein
      hatch.position.set(-hr - 0.02, 0.165, 0);
      lid = mesh(CYL, paint, hatch, hr + 0.02, 0.012, 0, hr + 0.02, 0.025, hr + 0.02);
      mesh(CYL, paint, tur, 0, 0.11, 0, hr + 0.025, 0.1, hr + 0.025);
      mesh(CYL, mat(0x0c0b10, 0.9), tur, 0, 0.158, 0, hr, 0.012, hr);
    } else {
      hatch.position.set(-0.12, 0.15, 0);
      lid = mesh(CYL, paint, hatch, 0.12, 0.01, 0, 0.12, 0.025, 0.12);
      mesh(CYL, dark, tur, 0, 0.15, 0, 0.11, 0.012, 0.11);
    }
    // Aufziehschlüssel hinten – es sind ja Blechpanzer!
    const key = new T.Group(); body.add(key); key.position.set(-0.62, 0.36, 0);
    mesh(CYL, gold, key, -0.06, 0, 0, 0.018, 0.12, 0.018).rotation.z = Math.PI / 2;
    for (const k of [-1, 1]) mesh(new T.TorusGeometry(0.06, 0.018, 10, 24), gold, key, -0.13, 0, 0.06 * k).rotation.y = Math.PI / 2;
    if (opts.spikes) for (const k of [-1, 1]) for (let i = 0; i < 3; i++) mesh(CONE, steel, body, -0.3 + i * 0.3, 0.46, 0.27 * k, 0.04, 0.12, 0.04);
    return { root, body, tur, barrel, hatch, lid, key, wheels, sc };
  }
  function makeBaron() {
    const g = new T.Group(), skin = fur(0xf2c4a0), uni = mat(0x3b2a5a, 0.7), gold = mat(0xe0b040, 0.25, 0.9), black = mat(0x1a1418, 0.5);
    mesh(cap(0.16, 0.22), uni, g, 0, 0.12, 0);
    for (let i = 0; i < 3; i++) mesh(SPH_LO, gold, g, 0.15, 0.06 + i * 0.07, 0, 0.018, 0.018, 0.018);
    const head = new T.Group(); g.add(head); head.position.set(0, 0.42, 0);
    mesh(SPH, skin, head, 0, 0, 0, 0.16, 0.17, 0.15);
    mesh(SPH, fur(0xe8a888), head, 0.15, -0.01, 0, 0.055, 0.05, 0.05); // Knollennase
    const mo = new T.CatmullRomCurve3([V(0.14, -0.05, -0.14), V(0.16, -0.08, -0.05), V(0.17, -0.06, 0), V(0.16, -0.08, 0.05), V(0.14, -0.05, 0.14)]);
    mesh(new T.TubeGeometry(mo, 24, 0.022, 8), black, head);
    for (const k of [-1, 1]) {
      mesh(SPH, shiny(0x120c10), head, 0.12, 0.05, 0.06 * k, 0.025, 0.028, 0.02);
      const br = mesh(cap(0.012, 0.06), black, head, 0.13, 0.1, 0.06 * k); br.rotation.set(Math.PI / 2, 0.5 * k, 0);
    }
    const mono = mesh(new T.TorusGeometry(0.04, 0.006, 8, 24), gold, head, 0.14, 0.05, 0.06); mono.rotation.y = Math.PI / 2;
    const mouth = mesh(SPH, mat(0x5a1a20), head, 0.13, -0.11, 0, 0.03, 0.02, 0.06);
    const helm = new T.Group(); head.add(helm); helm.position.y = 0.06;
    mesh(new T.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), black, helm, 0, 0.02, 0, 0.17, 0.15, 0.16);
    mesh(CYL, black, helm, 0.03, 0.01, 0, 0.2, 0.012, 0.18);
    mesh(CONE, gold, helm, 0, 0.24, 0, 0.03, 0.14, 0.03);
    const arm = new T.Group(); g.add(arm); arm.position.set(0.05, 0.24, 0.16);
    mesh(cap(0.04, 0.16), uni, arm, 0, 0.1, 0); mesh(SPH_LO, skin, arm, 0, 0.22, 0, 0.05, 0.05, 0.05);
    return { g, head, mouth, arm };
  }

  // ---------- Welt ----------
  let R, scene, cam, sun, hemi, sky, world = null, cvs = null, sizeKey = '';
  function init(canvas) {
    if (R && cvs === canvas) return true;
    cvs = canvas;
    try {
      R = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: false });
      R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.05; R.outputColorSpace = T.SRGBColorSpace;
      build();
    } catch (e) { console.warn('3D-Szene nicht verfügbar', e); api.ok = false; return false; }
    return true;
  }
  function build() {
    seed = 5;
    scene = new T.Scene();
    cam = new T.PerspectiveCamera(42, 16 / 9, 0.02, 300);
    const pm = new T.PMREMGenerator(R); scene.environment = pm.fromScene(new T.RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.35;
    scene.fog = new T.Fog(0xcfe3f0, 14, 55);
    // Himmel
    sky = new T.Mesh(new T.SphereGeometry(150, 32, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new T.Color(0x3f86d8) }, hor: { value: new T.Color(0xd6ecf7) }, sunDir: { value: V(0.5, 0.35, -0.8).normalize() }, sunCol: { value: new T.Color(0xfff2c8) } },
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 top; uniform vec3 hor; uniform vec3 sunDir; uniform vec3 sunCol; varying vec3 vP; void main(){ float h = clamp(vP.y,0.0,1.0); vec3 c = mix(hor, top, pow(h,0.6)); float s = max(dot(vP, sunDir),0.0); c += sunCol * (pow(s,200.0)*1.5 + pow(s,8.0)*0.25); gl_FragColor = vec4(c,1.0); }' }));
    scene.add(sky);
    hemi = new T.HemisphereLight(0xcfe4ff, 0x4f6a2a, 1.1); scene.add(hemi);
    sun = new T.DirectionalLight(0xfff0d0, 3.0); sun.position.set(9, 14, 7); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = -12; sc.right = 12; sc.top = 12; sc.bottom = -12; sc.near = 1; sc.far = 50; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.radius = 3;
    scene.add(sun); scene.add(sun.target);
    // Boden mit Gras-Textur
    const gc = document.createElement('canvas'); gc.width = gc.height = 512; const g2 = gc.getContext('2d');
    g2.fillStyle = '#4f7a2c'; g2.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 9000; i++) { const h = 80 + rnd() * 30, l = 22 + rnd() * 22; g2.fillStyle = `hsla(${h},55%,${l}%,.55)`; g2.fillRect(rnd() * 512, rnd() * 512, 1 + rnd() * 3, 1 + rnd() * 6); }
    const gt = new T.CanvasTexture(gc); gt.wrapS = gt.wrapT = T.RepeatWrapping; gt.repeat.set(30, 30); gt.colorSpace = T.SRGBColorSpace; gt.anisotropy = 8;
    const ground = mesh(new T.PlaneGeometry(240, 240), new T.MeshStandardMaterial({ map: gt, roughness: 0.95 }), scene); ground.rotation.x = -Math.PI / 2; ground.castShadow = false;
    // Gräser (Instanzen) rund um die Lichtung
    const blade = new T.PlaneGeometry(0.035, 0.22, 1, 3); blade.translate(0, 0.11, 0);
    { const p = blade.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) * (1 - y / 0.24)); p.setZ(i, y * y * 0.8); } blade.computeVertexNormals(); }
    const N = 14000, grass = new T.InstancedMesh(blade, new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, side: T.DoubleSide }), N);
    const mm = new T.Matrix4(), q = new T.Quaternion(), cc = new T.Color();
    for (let i = 0; i < N; i++) {
      const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 11, x = Math.cos(a) * r - 1, z = Math.sin(a) * r * 0.8 + 1;
      if (Math.hypot(x + 3.3, z - 2.7) < 1.1 || (z > 2.15 && z < 3.45 && x > -4.6 && x < 6)) { grass.setMatrixAt(i, mm.makeScale(0, 0, 0)); grass.setColorAt(i, cc.set(0)); continue; } // Mäuse-Versteck und Trampelpfad
      q.setFromEuler(new T.Euler(0, rnd() * 6.283, (rnd() - 0.5) * 0.3)); const s = 0.6 + rnd() * 1.1;
      mm.compose(V(x, 0, z), q, V(s, s * (0.7 + rnd() * 0.8), s)); grass.setMatrixAt(i, mm);
      grass.setColorAt(i, cc.setHSL(0.22 + rnd() * 0.07, 0.55, 0.22 + rnd() * 0.16));
    }
    grass.receiveShadow = true; scene.add(grass);
    const path = mesh(new T.PlaneGeometry(11, 1.25), new T.MeshStandardMaterial({ color: 0x7a6040, roughness: 1, transparent: true, opacity: 0.55 }), scene, 0.7, 0.006, 2.8); path.rotation.x = -Math.PI / 2; path.castShadow = false;
    // Blumen
    const fl = new T.InstancedMesh(new T.SphereGeometry(0.022, 8, 6), new T.MeshStandardMaterial({ roughness: 0.6 }), 500);
    for (let i = 0; i < 500; i++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 10, fx = Math.cos(a) * r - 1, fz = Math.sin(a) * r * 0.8 + 1; mm.makeTranslation(fx, 0.13 + rnd() * 0.08, fz); if (Math.hypot(fx + 3.3, fz - 2.7) < 1.3 || (fz > 2 && fz < 3.55 && fx > -4.8)) mm.makeScale(0, 0, 0); fl.setMatrixAt(i, mm); fl.setColorAt(i, cc.set([0xffffff, 0xffe15a, 0xff8ab0, 0xb79bff, 0xffb347][i % 5])); }
    scene.add(fl);
    // Bäume
    const bark = mat(0x5a3d26, 0.95), nearTrees = [], riverTrees = [], backTrees = [], trees = [], stones = [];
    // Fahrspur des Barons (kommt von links, fährt nach rechts hinten ab): Bäume rücken zur Seite
    const lane = (x, z) => (x < -7.5 && z > -2.9 && z < 0.9) ? (z > -1 ? 1.6 : -3.6) : (x > 7.5 && z > -5.6 && z < -1.0) ? (z > -3.2 ? -0.1 : -6.4) : z;
    for (let i = 0; i < 70; i++) {
      const a = (i / 70) * 6.283 + rnd() * 0.08, r = 9 + rnd() * 16, x = Math.cos(a) * r, z0 = Math.sin(a) * r * 0.85 - 3, z = lane(x, z0);
      if (z > 6 && Math.abs(x) < 8) continue; // Blick der Kamera frei lassen
      const h = 2.4 + rnd() * 2.6, tr = new T.Group(); tr.position.set(x, 0, z); scene.add(tr);
      const trunk = mesh(new T.CylinderGeometry(0.12, 0.22, h, 10), bark, tr, 0, h / 2, 0);
      const leafC = new T.Color().setHSL(0.24 + rnd() * 0.08, 0.5, 0.2 + rnd() * 0.1);
      const leaf = new T.MeshStandardMaterial({ color: leafC, roughness: 0.85 });
      for (let k = 0; k < 4; k++) mesh(blob(1, 3, 0.18, rnd() * 10), leaf, tr, (rnd() - 0.5) * 1.2, h + (rnd() - 0.2) * 1.0, (rnd() - 0.5) * 1.2, 0.9 + rnd() * 0.7, 0.8 + rnd() * 0.5, 0.9 + rnd() * 0.7);
      trunk.castShadow = true; tr.userData = { h, ph: i * 1.7 }; trees.push(tr);
      if (z < -6.5 && Math.abs(x) < 13) backTrees.push(tr); // verdecken in den Cliffhangern Berge, Burg und Fluss
      if (z > 3 && z < 8 && Math.abs(x) < 5) nearTrees.push(tr); // stehen beim Tanzfest der Kamera im Weg
      if (z > -13.5 && z < -8.5 && Math.abs(x) < 16) riverTrees.push(tr); // stünden im Fluss (Cliffhanger)
    }
    for (let i = 0; i < 60; i++) { // ferne Bäume
      const a = (i / 60) * 6.283, r = 27 + rnd() * 10, x = Math.cos(a) * r, z = Math.sin(a) * r * 0.85 - 3, h = 3 + rnd() * 3, tr = new T.Group(); tr.position.set(x, 0, z); scene.add(tr);
      mesh(new T.CylinderGeometry(0.15, 0.25, h, 8), bark, tr, 0, h / 2, 0);
      const leaf = new T.MeshStandardMaterial({ color: new T.Color().setHSL(0.25 + rnd() * 0.06, 0.45, 0.22), roughness: 0.9 });
      for (let k = 0; k < 2; k++) mesh(blob(1.4, 2, 0.15, rnd() * 10), leaf, tr, (rnd() - 0.5), h + k * 0.8, (rnd() - 0.5), 1.1, 1, 1.1);
      tr.userData = { h, far: true, ph: i * 2.3 }; trees.push(tr);
      if (z > -13.5 && z < -8.5 && Math.abs(x) < 16) riverTrees.push(tr);
    }
    // Steine, Farne, Pilze
    for (let i = 0; i < 18; i++) { const a = rnd() * 6.283, r = 5.5 + rnd() * 5; if (Math.sin(a) * r * 0.7 - 1 > 1.4) continue; const sr = 0.25 + rnd() * 0.3, st = mesh(blob(sr, 2, 0.25, rnd() * 9), mat(0x8a8a84, 0.9), scene, Math.cos(a) * r, 0.05, Math.sin(a) * r * 0.7 - 1, 1, 0.6, 1); st.userData = { r: sr }; stones.push(st); }
    function mushroom(x, z, s, col) {
      const m = new T.Group(); m.position.set(x, 0, z); m.scale.setScalar(s); scene.add(m);
      mesh(new T.CylinderGeometry(0.07, 0.09, 0.28, 16), mat(0xf3ead8, 0.8), m, 0, 0.14, 0);
      mesh(new T.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), mat(col, 0.5), m, 0, 0.26, 0, 0.22, 0.16, 0.22);
      for (let k = 0; k < 7; k++) { const a = rnd() * 6.28, u = 0.3 + rnd() * 0.6; mesh(SPH_LO, mat(0xffffff, 0.6), m, Math.cos(a) * 0.19 * u, 0.26 + Math.sqrt(1 - u * u) * 0.15, Math.sin(a) * 0.19 * u, 0.025, 0.012, 0.025); }
      return m;
    }
    mushroom(-2.98, 2.28, 1.0, 0xd8352a); mushroom(-3.5, 2.2, 0.6, 0xd8352a); mushroom(2.6, -1.6, 0.7, 0xc48a3a); mushroom(-1.8, -2.2, 0.5, 0xd8352a);
    // Beeren-Strauch für Mama
    const bush = new T.Group(); bush.position.set(5.6, 0, -5.4); scene.add(bush);
    mesh(blob(0.7, 3, 0.15, 3), mat(0x2f5a24, 0.85), bush, 0, 0.5, 0, 1.2, 0.8, 1);

    // Figuren
    world = { nearTrees, riverTrees, backTrees, trees, stones, bush };
    world.mama = makeDeer(1.0, false); scene.add(world.mama.root);
    world.kitz = makeDeer(0.62, true); scene.add(world.kitz.root);
    world.mice = [makeMouse(0xc9c3c8, 0x2f6dff), makeMouse(0xd8b08a, 0xff4f9a)];
    world.mice.forEach((m) => scene.add(m.root));
    world.mtanks = [makeTank(0x2f6dff, 0.32, { hr: 0.21 }), makeTank(0xff4f9a, 0.32, { hr: 0.21 })];
    world.mtanks.forEach((t) => scene.add(t.root));
    world.btank = makeTank(0x4a3a6a, 1.9, { spikes: true }); scene.add(world.btank.root);
    world.baron = makeBaron(); world.btank.tur.add(world.baron.g); world.baron.g.position.set(-0.12 / 1, 0.06, 0); world.baron.g.scale.setScalar(0.55);
    // Beeren, die Mama fallen lässt
    world.berries = new T.Group(); scene.add(world.berries);
    for (let i = 0; i < 6; i++) mesh(SPH_LO, shiny(0x6a1a6a), world.berries, (rnd() - 0.5) * 0.12, 0, (rnd() - 0.5) * 0.12, 0.035, 0.035, 0.035);
    // Schmetterling
    const bf = new T.Group(); scene.add(bf); const wingM = new T.MeshStandardMaterial({ color: 0xffb347, side: T.DoubleSide, roughness: 0.6, emissive: 0x442200 });
    world.wings = [-1, 1].map((k) => { const w = new T.Group(); bf.add(w); const m = mesh(new T.CircleGeometry(0.05, 12), wingM, w, 0, 0, 0.04 * k); m.scale.set(1, 0.8, 1); m.rotation.y = Math.PI / 2; return w; });
    world.bf = bf;
    // Effekte: Mündungsblitz, Geschoss, Rauch, Sterne, Tränen, Vögel, Matsch
    const glow = glowTex('rgba(255,240,180,1)', 'rgba(255,140,40,0)');
    world.flash = new T.Sprite(new T.SpriteMaterial({ map: glow, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); scene.add(world.flash);
    world.flashL = new T.PointLight(0xffb060, 0, 8, 1.5); scene.add(world.flashL);
    world.ball = mesh(SPH, mat(0x2a2a2e, 0.3, 0.8), scene, 0, 0, 0, 0.07, 0.07, 0.07);
    const smokeT = glowTex('rgba(230,230,230,.9)', 'rgba(200,200,200,0)');
    world.puffs = Array.from({ length: 26 }, () => { const s = new T.Sprite(new T.SpriteMaterial({ map: smokeT, transparent: true, depthWrite: false, opacity: 0 })); scene.add(s); return s; });
    world.stars = Array.from({ length: 4 }, () => { const s = new T.Sprite(new T.SpriteMaterial({ map: glowTex('rgba(255,240,120,1)', 'rgba(255,200,0,0)'), transparent: true, blending: T.AdditiveBlending, depthWrite: false })); s.scale.setScalar(0.09); scene.add(s); return s; });
    world.tears = Array.from({ length: 2 }, () => mesh(SPH_LO, new T.MeshPhysicalMaterial({ color: 0x8fd0ff, roughness: 0, transmission: 0.6, transparent: true, opacity: 0.85 }), scene, 0, -5, 0, 0.03, 0.045, 0.03));
    world.birds = Array.from({ length: 7 }, () => { const b = new T.Group(); for (const k of [-1, 1]) { const w = mesh(new T.PlaneGeometry(0.18, 0.05), mat(0x2a2a30), b, 0, 0, 0.08 * k); w.rotation.x = Math.PI / 2; } scene.add(b); return b; });
    world.mud = mesh(new T.CircleGeometry(1, 32), new T.MeshPhysicalMaterial({ color: 0x4a3420, roughness: 0.2, clearcoat: 1 }), scene, -1.6, 0.012, -0.9, 1.3, 1.3, 1); world.mud.rotation.x = -Math.PI / 2;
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
    world.dust = Array.from({ length: 40 }, () => { const s = new T.Sprite(new T.SpriteMaterial({ map: glowTex('rgba(255,250,220,.9)', 'rgba(255,250,220,0)'), transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0.5 })); s.scale.setScalar(0.03); s.userData = { x: (rnd() - 0.5) * 8, y: 0.3 + rnd() * 2.5, z: (rnd() - 0.5) * 5, p: rnd() * 6 }; scene.add(s); return s; });
  }

  // ---------- Cliffhanger-Kulissen (Kapitelende): Berge, Pumpen, Eulenbaum, Fluss mit Dampfer, Burg ----------
  // ---------- Wald aus Modellen: eine kleine GLB mit Bäumen, Busch, Farn, Blumen und Felsen ----------
  // Die selbst gebauten Kugelbäume bleiben stehen, bis die Datei geladen ist (und falls sie fehlt).
  function loadWald() {
    if (waldP) return waldP;
    if (!T.GLTFLoader) { waldP = Promise.resolve(false); return waldP; }
    waldP = new Promise((res) => {
      try {
        new T.GLTFLoader().load(HERE + 'models/wald.glb?v=1', (g) => {
          const lib = {};
          g.scene.updateMatrixWorld(true);
          g.scene.children.slice().forEach((o) => {
            const bb = new T.Box3().setFromObject(o);
            o.traverse((m) => {
              if (!m.isMesh) return;
              m.castShadow = true; m.receiveShadow = true;
              const mt = m.material; if (mt.userData.bp) return; mt.userData.bp = 1;
              mt.roughness = 0.9; mt.metalness = 0; mt.envMapIntensity = 0.6;
              if (/Lea|Gras|Flow/.test(mt.name)) mt.color.setRGB(1.55, 1.6, 1.35); // Blattwerk aufhellen, es ist sonst sehr dunkel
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
    const put = (name, parent, height, ground) => {
      const t = wald[name], w = new T.Group(), s = height / t.h;
      w.add(t.o.clone()); w.scale.setScalar(s); w.rotation.y = rd() * 6.283; if (ground) w.position.y = -t.y0 * s - height * 0.04;
      parent.add(w); return w;
    };
    const empty = (g) => g.children.slice().forEach((c) => { g.remove(c); if (c.geometry) c.geometry.dispose(); });
    const LAUB = ['CommonTree_3', 'CommonTree_4', 'CommonTree_5'], NADEL = ['Pine_2', 'Pine_4', 'Pine_5'];
    world.trees.forEach((tr, i) => {
      const d = tr.userData, pine = d.far ? i % 3 !== 0 : i % 5 < 2, nm = d.far ? (pine ? 'Pine_5' : 'CommonTree_5') : (pine ? NADEL : LAUB)[Math.floor(rd() * 3)];
      empty(tr); put(nm, tr, d.h + (d.far ? 2.4 : 1.7) + rd() * 0.8);
    });
    world.stones.forEach((st, i) => {
      st.visible = false; const g = new T.Group(); g.position.set(st.position.x, 0, st.position.z); scene.add(g);
      put('Rock_Medium_' + (1 + i % 3), g, st.userData.r * 1.5, true);
    });
    empty(world.bush); put('Bush_Common_Flowers', world.bush, 1.25, true).scale.multiply(V(1.25, 1, 1.15));
    // Unterholz hinter der Lichtung (nicht dort, wo Figuren laufen oder Panzer fahren)
    const deco = world.deco = new T.Group(); scene.add(deco);
    const kinds = [['Fern_1', 0.34, 0.5], ['Plant_1_Big', 0.45, 0.8], ['Flower_3_Group', 0.3, 0.42], ['Flower_4_Group', 0.3, 0.42], ['Grass_Wispy_Tall', 0.38, 0.55], ['Bush_Common_Flowers', 0.8, 1.15], ['Fern_1', 0.3, 0.45], ['Mushroom_Common', 0.14, 0.2]];
    for (let i = 0, n = 0; i < 400 && n < 54; i++) {
      const x = (rd() - 0.5) * 19, z = -6.7 - rd() * 3.0, k = kinds[n % kinds.length];
      if (!wald[k[0]] || Math.hypot(x - 5.6, z + 5.4) < 1.7) continue;
      const g = new T.Group(); g.position.set(x, 0, z); deco.add(g); put(k[0], g, k[1] + rd() * (k[2] - k[1]), true); n++;
    }
  }
  // sanfter Wind: die nahen Bäume wiegen sich ganz leicht
  function sway(t) {
    if (!world || !world.waldOn) return;
    for (const tr of world.trees) { const d = tr.userData; if (d.far) continue; tr.rotation.z = Math.sin(t * 0.9 + d.ph) * 0.011; tr.rotation.x = Math.cos(t * 0.7 + d.ph * 1.3) * 0.008; }
  }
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
    berg: { sun: 0xf0f6ff, si: 2.6, hemi: 1.1, fog: 0xdfe8f2, fn: 18, ff: 120, top: 0x6a9ad8, hor: 0xeef4fa, dir: [0.5, 0.35, -0.8] },
    sumpf: { sun: 0xd8e8c0, si: 1.5, hemi: 0.8, fog: 0x9fb39a, fn: 4, ff: 30, top: 0x6f8a78, hor: 0xb9c8b0, dir: [0.4, 0.3, -0.8] },
    nacht: { sun: 0x8fa8ff, si: 0.9, hemi: 0.3, fog: 0x141c3a, fn: 10, ff: 60, top: 0x060a22, hor: 0x24345e, dir: [-0.3, 0.4, -0.9] },
    fluss: { sun: 0xffe0b0, si: 2.8, hemi: 1.0, fog: 0xd8e6f0, fn: 16, ff: 70, top: 0x5aa0e8, hor: 0xffe6c8, dir: [0.6, 0.25, -0.7] },
    burg: { sun: 0xff9a7a, si: 1.6, hemi: 0.55, fog: 0x5a3a6a, fn: 14, ff: 90, top: 0x22143e, hor: 0xc0706a, dir: [-0.7, 0.15, -0.6] },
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
    sky.material.uniforms.top.value.set(M.top); sky.material.uniforms.hor.value.set(M.hor); sky.material.uniforms.sunDir.value.set(...M.dir).normalize();
    mama.root.visible = kitz.root.visible = false; mice.forEach((m) => { m.root.visible = false; }); mtanks.forEach((tk) => { tk.root.visible = false; });
    C[v].visible = true; world.nearTrees.forEach((tr) => { tr.visible = false; });
    if (v === 'berg' || v === 'burg' || v === 'fluss') world.backTrees.forEach((tr) => { tr.visible = false; }); // Blick auf die Kulisse frei
    scene.environmentIntensity = v === 'nacht' ? 0.06 : v === 'burg' ? 0.15 : v === 'sumpf' ? 0.2 : 0.35; R.toneMappingExposure = v === 'nacht' ? 0.85 : 1.05;
    if (v === 'berg') {
      C.snow.visible = true; const mm = new T.Matrix4(), one = V(1, 1, 1), q = new T.Quaternion();
      C.snowD.forEach((d, i) => { const y = 6 - ((d.y + t * 0.6 * d.s) % 6); mm.compose(V(d.x + Math.sin(t + d.p) * 0.3, y, d.z), q, one.set(0.025 * d.s, 0.025 * d.s, 0.025 * d.s)); C.snow.setMatrixAt(i, mm); });
      C.snow.instanceMatrix.needsUpdate = true;
    }
    if (v === 'sumpf') { C.pistons.forEach((p, k) => { p.position.y = 3.1 + Math.sin(t * 3 + k * 1.7) * 0.45; }); C.lamps.forEach((l, k) => { l.material.emissiveIntensity = Math.sin(t * 6 + k) > 0 ? 3 : 0.2; }); for (let i = 0; i < 8; i++) { const k = ((t * 0.4 + i / 8) % 1); puff(i, i % 2 ? 2.6 : -1.6, 4.2, i % 2 ? -6.5 : -8.5, k, 1.4, 0.5); } }
    if (v === 'nacht') { C.moon.visible = true; const open = t > 6.6 && (t % 3.1) > 0.15; C.eyes.forEach((e) => { e.scale.y = open ? 0.19 : 0.01; }); C.eyeGlow.intensity = open ? 3 : 0; }
    if (v === 'fluss') { world.riverTrees.forEach((tr) => { tr.visible = false; }); C.waterT.offset.x = t * 0.12; C.wheel.rotation.z = -t * 3; C.boat.position.y = Math.sin(t * 2) * 0.03; for (let i = 0; i < 8; i++) { const k = ((t * 0.5 + i / 8) % 1); puff(i, 2.8 - k * 1.2, 2.3, -11.2, k, 0.9, 0.55); } }
    if (v === 'burg') { const fl = (t % 3.3) < 0.09 || ((t + 0.15) % 3.3) < 0.05; hemi.intensity = fl ? 3 : M.hemi; if (fl) sky.material.uniforms.top.value.set(0x9a8ad8); C.flag.rotation.y = Math.sin(t * 3) * 0.25; }
    // Baron: rollt heran, hält an, dreht sich zur Kamera und lacht, fährt dann weiter
    let bx = lerp(-12, -2.6, sm(seg(t, 0, 3.4))), bz = -1, bang = 0, bmov = t < 3.4 ? 1 : 0;
    if (t > 6.6) { const k = seg(t, 6.6, 10.2); bx = lerp(-2.6, 7, k * k); bz = lerp(-1, -4, k * k); bang = Math.atan2(-3, 9.6); bmov = 1; }
    placeTank(btank, bx, bz, bang, t, bmov);
    btank.tur.rotation.y = t > 3.4 && t < 6.6 ? -Math.atan2(5.5 - bz, 1.2 - bx) * sm(seg(t, 3.4, 4.0)) * (t < 6.2 ? 1 : 1 - sm(seg(t, 6.2, 6.6))) : 0;
    const laugh = t > 3.6 && t < 6.4;
    baron.head.rotation.z = laugh ? Math.sin(t * 14) * 0.12 : 0; baron.head.position.y = 0.42 + (laugh ? Math.abs(Math.sin(t * 14)) * 0.03 : 0);
    baron.mouth.scale.y = laugh ? 0.02 + Math.abs(Math.sin(t * 14)) * 0.035 : 0.01;
    baron.arm.rotation.z = laugh ? -0.6 + Math.sin(t * 10) * 0.5 : 0.2;
    btank.lid.parent.rotation.z = 1.4;
    for (let i = 8; i < 14; i++) { const k = ((t * 1.2 + i / 6) % 1); puff(i, bx - 1.2, 0.3, bz, k, 0.5, bmov ? 0.45 : 0); }
    world.dust.forEach((d) => { const u = d.userData; d.position.set(u.x + Math.sin(t * 0.3 + u.p) * 0.3, u.y + Math.sin(t * 0.5 + u.p) * 0.2, u.z); d.visible = v !== 'nacht'; });
    const c = CLIFF_SHOTS[v] || CLIFF_SHOTS.berg;
    camShot([
      { t: 0, d: 6.2, from: [1.8, 1.5, 6.0, -5, 0.9, -1], to: [1.0, 1.3, 4.8, -3, 0.9, -1] },
      { t: 6.2, d: 4, from: [1.0, 1.3, 4.8, -3, 0.9, -1], to: [c[2], c[3], c[4], c[5], c[6], c[7]] },
    ], t);
  }

  // ---------- Animation ----------
  function placeTank(tk, x, z, a, t, moving) {
    tk.root.position.set(x, 0, z); tk.root.rotation.y = -a;
    tk.body.position.y = moving ? Math.abs(Math.sin(t * 22)) * 0.012 * tk.sc : 0;
    tk.wheels.forEach((w) => { w.rotation.y = moving ? t * 12 : 0; });
    tk.key.rotation.x = t * (moving ? 6 : 1.2);
  }
  function puff(i, x, y, z, k, s, op) { const p = world.puffs[i]; p.position.set(x, y + k * 0.6, z); p.scale.setScalar(s * (0.4 + k)); p.material.opacity = (1 - k) * op; }
  function camShot(shots, t) {
    let s = shots[0]; for (const x of shots) if (t >= x.t) s = x;
    const k = sm(seg(t, s.t, s.t + s.d)), f = s.from, to = s.to || s.from;
    cam.position.set(lerp(f[0], to[0], k), lerp(f[1], to[1], k), lerp(f[2], to[2], k));
    cam.lookAt(lerp(f[3], to[3], k), lerp(f[4], to[4], k), lerp(f[5], to[5], k));
    if (s.follow && world.followX != null) { const fx = world.followX; cam.position.x = fx + 1.2; cam.lookAt(fx + 0.6, 0.15, s.fz || 2.65); }
    cam.fov = s.fov || 42; cam.updateProjectionMatrix();
    if (s.shake) { const a = s.shake * Math.max(0, 1 - (t - s.t) / s.d); cam.position.x += Math.sin(t * 61) * a; cam.position.y += Math.sin(t * 47) * a; }
  }
  const INTRO_SHOTS = [ // ruhiger geschnitten: Zeiten in Sekunden der neuen, 60 s langen Fassung
    { t: 0, d: 7, from: [0.4, 2.3, 9.5, 0, 0.8, 0], to: [1.1, 1.95, 8.0, 0.25, 0.72, 0] },
    { t: 7, d: 5.5, from: [1.1, 1.95, 8.0, 0.25, 0.72, 0], to: [1.9, 1.7, 6.6, 1.6, 0.8, -2.2] },
    { t: 12.5, d: 4, from: [2.6, 0.9, 3.3, 0.7, 0.5, 0.2], to: [2.1, 0.75, 2.8, 0.8, 0.45, 0.3] },
    { t: 16.5, d: 5, from: [-2.12, 0.25, 3.16, -3.2, 0.14, 2.73], to: [-2.3, 0.21, 3.08, -3.2, 0.15, 2.73], fov: 34 },
    { t: 21.5, d: 3.5, from: [2.4, 2.4, 8.5, -3, 0.9, -1], to: [2, 2.2, 8, -3.5, 0.9, -1], shake: 0.05 },
    { t: 25, d: 4.5, from: [-2.6, 1.55, 0.6, -4.5, 1.42, -0.95], to: [-2.9, 1.5, 0.35, -4.5, 1.42, -0.95], fov: 36 },
    { t: 29.5, d: 3, from: [-7.6, 2.8, -0.6, 0.7, 0.4, 0.2], to: [-7.2, 2.6, -0.4, 0.7, 0.4, 0.2] },
    { t: 32.5, d: 3.5, from: [1.2, 2.2, 8, -2, 1, -1.5], to: [2.2, 2.4, 8, 6, 1, -3] },
    { t: 36, d: 5, from: [3.0, 1.3, 3.2, 1.5, 0.45, 0.0], to: [2.6, 1.1, 2.8, 1.5, 0.4, 0.0] },
    { t: 41, d: 5.5, from: [-2.25, 0.2, 3.0, -3.2, 0.15, 2.73], to: [-2.42, 0.17, 2.94, -3.2, 0.15, 2.73], fov: 32 },
    { t: 46.5, d: 2.5, from: [-2.55, 0.8, 3.55, -3.7, 0.1, 2.92], to: [-2.75, 0.7, 3.4, -3.8, 0.1, 2.94], fov: 40 },
    { t: 49, d: 1.4, from: [-2.95, 0.62, 2.96, -3.97, 0.26, 2.95], to: [-3.0, 0.6, 2.96, -3.97, 0.24, 2.95], fov: 46 },
    { t: 50.4, d: 3.1, from: [-3.22, 0.42, 3.0, -3.97, 0.16, 2.95], to: [-3.34, 0.36, 2.98, -3.97, 0.18, 2.95], fov: 42 },
    { t: 53.5, d: 6.5, follow: true, fz: 2.95, from: [-2.6, 0.55, 4.4, -3.7, 0.12, 2.95], to: [1.5, 0.8, 4.9, 3.5, 0.15, 2.95], fov: 40 },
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
    world.flash.visible = false; world.flashL.intensity = 0; world.ball.visible = false;
    world.puffs.forEach((p) => { p.material.opacity = 0; }); world.stars.forEach((s) => { s.visible = false; }); world.tears.forEach((s) => { s.visible = false; });
    world.birds.forEach((b) => { b.visible = false; }); world.mud.visible = false; world.berries.visible = false; world.kitz.band.visible = false;
    world.hosp.visible = world.bed.visible = false; world.hearts.forEach((h) => { h.visible = false; }); world.confetti.visible = false; world.party.forEach((l) => { l.intensity = 0; });
    world.mice.forEach((m) => m.root.scale.setScalar(1)); world.nearTrees.forEach((tr) => { tr.visible = true; }); world.riverTrees.forEach((tr) => { tr.visible = true; }); world.backTrees.forEach((tr) => { tr.visible = true; });
    const C = world.cliff; ['berg', 'sumpf', 'nacht', 'fluss', 'burg'].forEach((k) => { C[k].visible = false; }); C.snow.visible = C.moon.visible = false; world.mtanks.forEach((tk) => { tk.root.visible = true; }); world.dust.forEach((d) => { d.visible = true; }); world.kitz.root.visible = world.mama.root.visible = world.btank.root.visible = true; world.kitz.body.rotation.z = world.mama.body.rotation.z = 0; world.mice.forEach((m) => { m.root.visible = true; m.root.rotation.set(0, 0, 0); m.body.scale.setScalar(1); });
  }
  function setLight(evening) {
    sun.color.set(evening ? 0xffc890 : 0xfff0d0); sun.intensity = evening ? 2.4 : 3.0; sun.position.set(evening ? -10 : 9, evening ? 6 : 14, evening ? 4 : 7);
    hemi.intensity = evening ? 0.8 : 1.1; scene.fog.color.set(evening ? 0xf0c9a8 : 0xcfe3f0); scene.fog.near = 14; scene.fog.far = 55; scene.environmentIntensity = 0.35; R.toneMappingExposure = 1.05;
    sky.material.uniforms.top.value.set(evening ? 0x5a6fc0 : 0x3f86d8); sky.material.uniforms.hor.value.set(evening ? 0xffc9a0 : 0xd6ecf7);
    sky.material.uniforms.sunDir.value.set(evening ? -0.8 : 0.5, evening ? 0.12 : 0.35, evening ? -0.5 : -0.8).normalize();
  }
  function tint(colors) {
    if (!colors) return;
    world.mtanks.forEach((tk, i) => tk.body.traverse((o) => { if (o.material && o.material.clearcoat === 0.6 && colors[i]) o.material.color.set(colors[i]); }));
  }

  // Intro: u = Zeit der neuen 60-s-Fassung, t = Zeit der ursprünglichen Choreografie (Story-Zeitplan INTRO_MAP)
  const MTX = -3.95, MTZ = [2.66, 3.24];
  function intro(u) {
    const t = window.TANK_STORY && TANK_STORY.introOld ? TANK_STORY.introOld(u) : u;
    setLight(false); hideFx();
    const { mama, kitz, mice, mtanks, btank, baron } = world;
    // Mama: grast, geht Beeren holen, kommt traurig zurück
    let mx = -0.6, mz = 0.25, ma = 0, mw = 0, mg = 0.5 + 0.5 * Math.sin(u * 0.8);
    if (t > 5 && t < 26) { const k = seg(t, 6.2, 9.5); mx = lerp(-0.6, 6, k); mz = lerp(0.25, -6.5, k); ma = Math.atan2(-6.75, 6.6); mw = t < 9.5 && t > 6.2 ? 0.8 : 0; mg = 0; if (t < 6.2) { ma = lerp(0, Math.atan2(-6.75, 6.6), seg(t, 5.2, 6.2)); mw = 0.4; } }
    if (t >= 26) { const k = seg(t, 26, 28.4); mx = lerp(5.4, 2.15, k); mz = lerp(-5.8, -0.35, k); ma = Math.atan2(-0.35 + 5.8, 2.15 - 5.4); mw = k < 1 ? 0.8 : 0; mg = 0; if (k >= 1) ma = Math.PI + 0.45; }
    mama.root.position.set(mx, 0, mz); mama.root.rotation.y = -ma;
    poseDeer(mama, u, mw, mg, { sad: t > 28.4, look: t > 5 && t < 6.2 ? 0.2 : 0 });
    if (t > 27.6) { world.berries.visible = true; const k = seg(t, 28.2, 28.6); world.berries.position.set(mx + Math.cos(ma) * 0.75, lerp(0.95, 0.03, k * k), mz + Math.sin(ma) * 0.75); }
    // Kitz: spielt mit dem Schmetterling, erschrickt, wird getroffen (X-Augen, Sternchen)
    let kx = 1.0, kz = 0.42, ka = Math.PI + 0.15, kw = 0, hit = t > 20.9;
    const play = t > 9.5 && t < 13;
    if (play) { const ang = (u - 12.5) * 1.32; kx = 0.85 + Math.cos(ang) * 0.4; kz = 0.35 + Math.sin(ang) * 0.3; ka = ang + Math.PI / 2; kw = 1; }
    if (t >= 13 && !hit) { kx = 0.85 + 0.4; kz = 0.35; ka = Math.atan2(-1.0 - kz, -4.6 - kx); }
    if (hit) { kx = 1.25; kz = 0.35; ka = Math.atan2(-1.0 - 0.35, -4.6 - 1.25); }
    kitz.root.position.set(kx, play ? Math.abs(Math.sin(u * 5)) * 0.12 : 0, kz); kitz.root.rotation.y = -ka;
    poseDeer(kitz, u, kw, t < 5 ? 0.3 : 0, { scared: t > 13 && !hit, x: hit });
    kitz.root.rotation.x = hit ? -sm(seg(t, 20.9, 21.4)) * 1.35 : 0;
    if (hit) kitz.root.position.y = 0.04;
    if (hit) world.stars.forEach((s, i) => { s.visible = true; const a = u * 3 + i * 1.57; s.position.set(kx + Math.cos(a) * 0.18, 0.42 + Math.sin(u * 5 + i) * 0.02, kz + 0.35 + Math.sin(a) * 0.14); });
    if (t > 28.6 && t < 30.5) { const tr = world.tears[0]; tr.visible = true; const k = ((u - 37.6) % 0.9) / 0.9; const hp = new T.Vector3(); mama.head.getWorldPosition(hp); tr.position.set(hp.x + 0.08, hp.y - 0.05 - Math.max(0, k) * 0.6, hp.z + 0.12); }
    // Schmetterling (umkreist das Kitz, fliegt weg, als der Boden bebt)
    const ba = u * 1.6, away = Math.max(0, t - 13); world.bf.visible = t < 15; world.bf.position.set(0.9 + Math.cos(ba) * 0.55 + away * 1.4, 0.55 + Math.sin(u * 3) * 0.12 + away * 1.2, 0.35 + Math.sin(ba) * 0.4 - away); world.bf.rotation.y = -ba;
    world.wings.forEach((w, k) => { w.rotation.x = (k ? 1 : -1) * Math.abs(Math.sin(u * 24)) * 1.1; });
    // Vögel fliegen auf
    if (t > 13 && t < 18) world.birds.forEach((b, i) => { b.visible = true; const k = t - 13; b.position.set(-6 + i * 0.7 + k * 2.2, 3 + k * 1.5 + i * 0.2, -8 + i * 0.4); b.children.forEach((w, j) => { w.rotation.x = Math.PI / 2 + (j ? 1 : -1) * Math.sin(u * 20 + i) * 0.7; }); });
    // Baron: rollt heran, lacht, schießt, fährt lachend davon
    let bx = -18, bz = -1.0, bang = 0, bmov = 0;
    if (t >= 13 && t < 22.5) { const k = sm(seg(t, 13, 16)); bx = lerp(-14, -4.6, k); bmov = k < 1 ? 1 : 0; }
    if (t >= 22.5) { const k = seg(t, 23, 26.5); bx = lerp(-4.6, 16, k * k); bz = lerp(-1.0, -3.5, k); bang = Math.atan2(-2.5, 20.6) * (k > 0 ? 1 : 0); bmov = k > 0 && k < 1 ? 1 : 0; }
    placeTank(btank, bx, bz, bang, u, bmov); btank.root.visible = t >= 12.9 && t < 26.6;
    const aim = Math.atan2(0.35 - bz, 1.25 - bx) - bang;
    btank.tur.rotation.y = t > 17 && t < 22.5 ? -aim * sm(seg(t, 17, 19)) : 0;
    const laugh = (t > 16 && t < 20) || (t > 22.5 && t < 26.5);
    baron.head.rotation.z = laugh ? Math.sin(u * 14) * 0.12 : 0; baron.head.position.y = 0.42 + (laugh ? Math.abs(Math.sin(u * 14)) * 0.03 : 0);
    baron.mouth.scale.y = laugh ? 0.02 + Math.abs(Math.sin(u * 14)) * 0.035 : 0.01;
    baron.arm.rotation.z = laugh ? -0.6 + Math.sin(u * 10) * 0.5 : 0.2;
    btank.lid.parent.rotation.z = 1.4;
    // Schuss
    if (t > 20.55 && t < 20.75) { const bp = new T.Vector3(0.78, 0, 0); btank.barrel.localToWorld(bp); world.flash.visible = true; world.flash.position.copy(bp); world.flash.scale.setScalar(1.2); world.flashL.position.copy(bp); world.flashL.intensity = 30; }
    if (t > 20.6 && t < 20.9) { const k = seg(t, 20.6, 20.9), bp = new T.Vector3(0.8, 0, 0); btank.barrel.localToWorld(bp); world.ball.visible = true; world.ball.position.set(lerp(bp.x, kx, k), lerp(bp.y, 0.45, k) + Math.sin(k * Math.PI) * 0.3, lerp(bp.z, kz, k)); }
    for (let i = 0; i < 8; i++) { const k = seg(t, 20.9 + i * 0.03, 22.4 + i * 0.05); if (k > 0 && k < 1) puff(i, kx + Math.sin(i * 2.1) * 0.25, 0.3, kz + Math.cos(i * 1.7) * 0.2, k, 0.6, 0.8); }
    // Staub hinter dem Panzer
    for (let i = 0; i < 10; i++) { const k = ((u * 1.2 + i * 0.1) % 1); if (bmov) puff(10 + i, bx - 2 - k * 1.5, 0.15, bz + Math.sin(i * 3) * 0.6, k, 1.0, 0.45); }
    // Panzer der Mäuse: geparkt am Pfad, Luke springt auf, Mäuse hüpfen hinein, dann los!
    const tw = new T.Vector3(), hatchAt = [48.5, 49.0], jumpAt = [49.0, 49.5];
    mtanks.forEach((tk, i) => {
      const go = seg(u, 53.4 + i * 0.2, 59.6), x = lerp(MTX, 4.5, go * go), z = MTZ[i];
      placeTank(tk, x, z, 0, u, go > 0 && go < 1); if (i === 1) world.followX = x;
      if (go <= 0) tk.key.rotation.x = u * (u > 52.4 ? 9 : 0.6); // Aufziehschlüssel dreht schneller, kurz bevor es losgeht
      const ho = sm(seg(u, hatchAt[i], hatchAt[i] + 0.3));
      tk.hatch.rotation.z = ho * 1.95 + (ho > 0 && ho < 1 ? Math.sin(ho * 9) * 0.08 : 0);
      tk.tur.rotation.y = 0;
      if (go > 0) for (let j = 0; j < 3; j++) { const k = ((u * 2 + j * 0.33 + i * 0.2) % 1); puff(20 + i * 3 + j, x - 0.25 - k * 0.3, 0.06, z, k, 0.18, 0.5); }
      tk.root.updateMatrixWorld(true);
    });
    // Mäuse: hinter dem Pilz, werden wütend, rennen zu ihren Panzern, springen durch die Luke hinein
    const hide = [[-3.27, 2.6], [-3.13, 2.86]], face = Math.atan2(0.3 - 2.7, 1.2 + 3.2);
    mice.forEach((m, i) => {
      const tk = mtanks[i]; tk.tur.getWorldPosition(tw);
      const rimY = tw.y + 0.165 * tk.sc, sideZ = MTZ[i] + (i ? -0.215 : 0.215), wp = i ? [-3.45, 3.0] : [-3.55, 2.95];
      const d0 = i * 0.5, r0 = 46.6 + d0;
      let x = hide[i][0], z = hide[i][1], a = face, run = 0, y = 0, crouch = 0, armsUp = false, inside = false;
      // Laufen: Versteck -> Zwischenpunkt -> neben den eigenen Panzer
      const k1 = seg(u, r0, r0 + 0.75), k2 = seg(u, r0 + 0.75, r0 + 1.6);
      if (k1 > 0) { x = lerp(hide[i][0], wp[0], k1); z = lerp(hide[i][1], wp[1], k1); a = Math.atan2(wp[1] - hide[i][1], wp[0] - hide[i][0]); run = 1; }
      if (k2 > 0) { x = lerp(wp[0], tw.x, k2); z = lerp(wp[1], sideZ, k2); a = Math.atan2(sideZ - wp[1], tw.x - wp[0]); run = k2 < 1 ? 1 : 0; }
      const look = Math.atan2(MTZ[i] - sideZ, 0); // zum Panzer drehen
      if (k2 >= 1) a = lerp(a, look, sm(seg(u, r0 + 1.6, r0 + 1.85)));
      if (u > jumpAt[i] - 0.25 && u < jumpAt[i]) crouch = sm(seg(u, jumpAt[i] - 0.25, jumpAt[i] - 0.05));
      // Sprung in hohem Bogen durch die offene Luke
      const jk = seg(u, jumpAt[i], jumpAt[i] + 0.6);
      if (jk > 0) { const hz = sm(Math.min(1, jk * 1.25)); z = lerp(sideZ, MTZ[i], hz); x = tw.x; y = lerp(0, rimY - 0.24, jk) + 4 * 0.46 * jk * (1 - jk); armsUp = jk < 1; a = lerp(look, 0, sm(jk)); }
      if (jk >= 1) { // drin: kurz versteckt, dann taucht der Kopf auf
        const pop = sm(seg(u, jumpAt[i] + 0.8, jumpAt[i] + 1.1)); inside = true;
        x = tw.x; z = tw.z; y = rimY - 0.24 + pop * 0.12 + (pop > 0 && pop < 1 ? Math.sin(pop * Math.PI) * 0.03 : 0); a = 0;
      }
      m.root.visible = true; m.root.position.set(x, y, z); m.root.rotation.y = -a;
      m.root.scale.setScalar(1);
      const watchHop = u > 19.6 && u < 20.6 ? Math.abs(Math.sin((u - 19.6) * Math.PI * 2 + i)) * 0.025 : 0; // freuen sich über das spielende Kitz
      if (!inside && jk <= 0 && k1 <= 0) m.root.position.y = watchHop;
      poseMouse(m, u, { ph: i * 1.3, angry: t > 30.5, run, nod: (t > 33.5 && t < 35) || (u > 51.6 && u < 52.4), wave: inside && i === 0 && u > 51 && u < 52 });
      m.body.scale.y = 1 - crouch * 0.18;
      if (armsUp) m.arms.forEach((ar, k) => { ar.rotation.z = -2.6; ar.rotation.x = (k ? -1 : 1) * 0.35; });
      let hy = 0;
      if (t > 32 && t < 33.5) hy = i ? 0.7 : -0.7; // schauen sich an
      if (u > 18.2 && u < 19.6) hy = (i ? 0.7 : -0.7) * sm(Math.min(seg(u, 18.2, 18.5), 1 - seg(u, 19.3, 19.6)));
      if (inside && u > 50.8 && u < 51.6) hy = i ? 0.8 : -0.8;
      m.head.rotation.y = hy;
    });
    world.dust.forEach((d, i) => { const ud = d.userData; d.position.set(ud.x + Math.sin(u * 0.3 + ud.p) * 0.3, ud.y + Math.sin(u * 0.5 + ud.p) * 0.2, ud.z); d.material.opacity = 0.25 + 0.25 * Math.sin(u + ud.p); });
    camShot(INTRO_SHOTS, u);
  }

  const deerOf = (i) => i < 2;
  function outro(t) {
    setLight(true); hideFx();
    const { mama, kitz, mice, mtanks, btank, baron } = world;
    // Baron sitzt im Matsch neben seinem kaputten Panzer und heult
    world.mud.visible = true;
    placeTank(btank, -3.4, -2.2, 0.5, t, 0); btank.tur.rotation.y = 0.9; btank.root.rotation.z = 0.12;
    btank.tur.remove(baron.g); scene.add(baron.g);
    baron.g.scale.setScalar(1); baron.g.position.set(-1.6, -0.05, -0.9); baron.g.rotation.y = -0.4;
    baron.head.rotation.z = Math.sin(t * 9) * 0.08; baron.mouth.scale.y = 0.03 + Math.abs(Math.sin(t * 6)) * 0.03; baron.arm.rotation.z = 0.2;
    for (let i = 0; i < 6; i++) { const k = ((t * 0.5 + i / 6) % 1); puff(i, -3.6 + Math.sin(i) * 0.4, 1.3, -2.2, k, 1.6, 0.6); }
    world.tears.forEach((tr, k) => { tr.visible = t < 9.5; const u = ((t + k * 0.4) % 0.8) / 0.8, hp = new T.Vector3(); baron.head.getWorldPosition(hp); tr.position.set(hp.x + 0.1, hp.y - u * 0.4, hp.z + (k ? 0.08 : -0.08)); });
    mtanks.forEach((tk, i) => { placeTank(tk, 1.9 + i * 0.68, 1.6 - i * 0.42, Math.PI + 0.4, t, 0); tk.hatch.rotation.z = t > 9.5 ? 1.6 : 0; });
    world.dust.forEach((d) => { const u = d.userData; d.position.set(u.x + Math.sin(t * 0.3 + u.p) * 0.3, u.y + Math.sin(t * 0.5 + u.p) * 0.2, u.z); });
    kitz.neck.rotation.z = 0; kitz.body.rotation.z = 0; mama.body.rotation.z = 0;
    if (t < 9.5) { // Pünktchen ist schon im Krankenhaus
      kitz.root.visible = mama.root.visible = false; mice.forEach((m) => { m.root.visible = false; });
    } else if (t < 16) { // Waldkrankenhaus: Pünktchen liegt mit Verband im Bettchen, Mama und die Mäuse passen auf
      const u = t - 9.5;
      world.hosp.visible = world.bed.visible = true;
      kitz.band.visible = true; poseDeer(kitz, t, 0, 0, {});
      kitz.root.position.set(-5.4, 0.4, 2.5); kitz.root.rotation.y = 0.75 + Math.PI; // liegt, Kopf auf dem Kissen
      kitz.body.position.y = 0.2 * kitz.s; kitz.legs.forEach((l, i) => { l.rotation.z = i < 2 ? 1.35 : -1.35; });
      kitz.neck.rotation.z = -0.35 + Math.sin(t * 1.5) * 0.05;
      kitz.eyes.forEach((e) => { e.scale.y = u < 3 ? 0.15 : (t % 3.7) < 0.12 ? 0.15 : 1; }); // erst schläft sie, dann macht sie die Augen auf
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
        tk.root.updateMatrixWorld(true); const hp = new T.Vector3(); tk.tur.getWorldPosition(hp); const y0 = hp.y + 0.165 * tk.sc - 0.12;
        const x = lerp(hp.x, 1.35 + i * 0.22, out), z = lerp(hp.z, 1.35 + i * 0.12, out), y = out < 1 ? lerp(y0, 0, out) + 4 * 0.32 * out * (1 - out) : 0;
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
        else { d.root.rotation.y = u * (i === 2 ? 5 : -5); poseMouse(d, t, { ph: i, wave: true, nod: true }); d.arms.forEach((ar, k) => { ar.rotation.z = -2.4 + Math.sin(u * 13 + k * Math.PI) * 0.5; }); }
      });
      world.nearTrees.forEach((tr) => { tr.visible = false; });
      world.confetti.visible = true; const mm = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), one = V(1, 1, 1);
      world.confData.forEach((c, i) => { const y = 3.6 - ((c.y + u * c.sp) % 3.8); e.set(c.r + u * c.w, c.r * 2 + u * c.w * 0.7, 0); q.setFromEuler(e); mm.compose(V(cx + c.x + Math.sin(u * 2 + c.r) * 0.2, y, cz + c.z), q, one); world.confetti.setMatrixAt(i, mm); });
      world.confetti.instanceMatrix.needsUpdate = true;
      world.party.forEach((l, k) => { const a = u * 1.6 + k * 2.1; l.position.set(cx + Math.cos(a) * 2, 1.6, cz + Math.sin(a) * 1.4); l.intensity = 5 + 3 * Math.sin(u * 7 + k * 2); });
    }
    camShot(OUTRO_SHOTS, t);
  }

  function resetBaron() { const { btank, baron } = world; if (baron.g.parent !== btank.tur) { scene.remove(baron.g); btank.tur.add(baron.g); } baron.g.position.set(-0.12, 0.06, 0); baron.g.scale.setScalar(0.55); baron.g.rotation.set(0, 0, 0); btank.root.rotation.z = 0; }
  function pose(which, t, v) {
    if (which === 'outro') outro(t); else if (which === 'cliff') { resetBaron(); cliff(t, v); } else { resetBaron(); intro(t); }
    if (world.deco) world.deco.visible = which !== 'cliff';
    sway(t);
  }
  function size(w, h) { const k = w + 'x' + h; if (k !== sizeKey) { sizeKey = k; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); } }
  function render(which, t, colors, v) {
    if (!R) return;
    const w = cvs.clientWidth || innerWidth || 1280, h = cvs.clientHeight || innerHeight || 720;
    R.setPixelRatio(Math.min(2, devicePixelRatio || 1)); size(w, h);
    tint(colors);
    pose(which, t, v);
    R.render(scene, cam);
  }
  // Vorwärmen im Menü: Shader übersetzen und einmal in voller Größe zeichnen, damit der Start der Szene nicht hängt
  function warm(colors) {
    if (!R) return;
    R.setPixelRatio(Math.min(2, devicePixelRatio || 1)); size(innerWidth || 1280, innerHeight || 720); tint(colors);
    resetBaron(); intro(0.5); try { R.compile(scene, cam); } catch (e) {} R.render(scene, cam);
  }

  // Für das Szenen-Studio: welche Figuren stecken ineinander? (Hüllquader, leicht verkleinert)
  function overlaps(which, t, v) {
    if (!R) return [];
    pose(which, t, v);
    scene.updateMatrixWorld(true);
    const { mice, mtanks, btank, mama, kitz } = world, out = [];
    const box = (o, sh) => { const b = new T.Box3().setFromObject(o); b.expandByScalar(-(sh || 0.012)); return b; };
    const vis = (o) => { let p = o; while (p) { if (!p.visible) return false; p = p.parent; } return true; };
    const items = [['Krümel', mice[0].root, 0.02], ['Flocke', mice[1].root, 0.02], ['Panzer Krümel', mtanks[0].root], ['Panzer Flocke', mtanks[1].root], ['Baron-Panzer', btank.root, 0.05], ['Mama Reh', mama.root, 0.04], ['Pünktchen', kitz.root, 0.03]];
    const tw = new T.Vector3();
    for (let a = 0; a < items.length; a++) for (let b = a + 1; b < items.length; b++) {
      const A = items[a], B = items[b]; if (!vis(A[1]) || !vis(B[1])) continue;
      if (!box(A[1], A[2]).intersectsBox(box(B[1], B[2]))) continue;
      if (a < 2 && (b === a + 2)) { mtanks[a].tur.getWorldPosition(tw); const p = A[1].position; if (Math.hypot(p.x - tw.x, p.z - tw.z) < 0.03) continue; } // Maus sitzt in ihrer Luke
      out.push(A[0] + ' ↔ ' + B[0]);
    }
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
