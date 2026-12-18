// Blechpanzer – 3D-Zwischensequenzen, Teil 1: Werkzeugkasten (Mathe, Formen, Materialien, Texturen)
// Wird von cut3d-figs.js, cut3d-tanks.js und cut3d.js benutzt (window.C3).
(() => {
  const T = window.THREE;
  const C3 = window.C3 = { T, ok: !!T };
  if (!T) return;
  const HERE = ((document.currentScript && document.currentScript.src) || location.href).replace(/[^/]*$/, '');
  C3.HERE = HERE;

  // ---------- Mathe ----------
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const sm = (x) => x * x * (3 - 2 * x);
  const lerp = (a, b, k) => a + (b - a) * k;
  const V = (x, y, z) => new T.Vector3(x, y, z);
  let seed = 5;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  C3.setSeed = (n) => { seed = n; };
  // Stück eines Weges: pts = [[t, x, z], …] -> {x, z, a (Blickrichtung), mov}
  function along(pts, t) {
    if (t <= pts[0][0]) { const p = pts[0], n = pts[1] || p; return { x: p[1], z: p[2], a: Math.atan2(n[2] - p[2], n[1] - p[1]), mov: 0 }; }
    for (let i = 0; i < pts.length - 1; i++) {
      const p = pts[i], n = pts[i + 1];
      if (t <= n[0]) { const k = (t - p[0]) / (n[0] - p[0] || 1), still = p[1] === n[1] && p[2] === n[2]; let a = Math.atan2(n[2] - p[2], n[1] - p[1]); if (still) { const q = pts[i - 1] || p; a = Math.atan2(p[2] - q[2], p[1] - q[1]); } return { x: lerp(p[1], n[1], k), z: lerp(p[2], n[2], k), a, mov: still ? 0 : 1 }; }
    }
    const p = pts[pts.length - 1], q = pts[pts.length - 2] || p; return { x: p[1], z: p[2], a: Math.atan2(p[2] - q[2], p[1] - q[1]), mov: 0 };
  }
  // Winkel auf kürzestem Weg mischen
  const mixA = (a, b, k) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * k; };

  // ---------- Texturen ----------
  const VER = '?v=3', loader = new T.TextureLoader(), cache = {}, pending = [];
  function tex(name, o = {}) {
    const key = name + '|' + (o.rep || 1) + '|' + (o.srgb ? 1 : 0);
    if (cache[key]) return cache[key];
    let done; pending.push(new Promise((r) => { done = r; }));
    const t = loader.load(HERE + 'tex/' + name + VER, () => done(true), undefined, () => done(false));
    t.wrapS = t.wrapT = T.RepeatWrapping; const rp = o.rep || 1; t.repeat.set(rp, o.repY || rp);
    if (o.srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = o.aniso || 8;
    cache[key] = t; return t;
  }
  C3.texReady = () => Promise.all(pending);
  function canvasTex(w, h, draw, o = {}) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); if (o.srgb !== false) t.colorSpace = T.SRGBColorSpace;
    if (o.rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(o.rep, o.repY || o.rep); } t.anisotropy = 8; return t;
  }
  function glowTex(inner, outer) {
    return canvasTex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, inner); gr.addColorStop(1, outer); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
  }
  // weiche Wolke für Rauch und Staub (mehrere überlagerte Kreise statt eines glatten Verlaufs)
  let smokeT = null;
  function smokeTex() {
    if (smokeT) return smokeT;
    let s = 77; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    smokeT = canvasTex(256, 256, (g) => {
      for (let i = 0; i < 46; i++) { const a = r() * 6.28, d = r() * 62, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, R = 26 + r() * 40, gr = g.createRadialGradient(x, y, 0, x, y, R); const l = 215 + Math.floor(r() * 40); gr.addColorStop(0, `rgba(${l},${l},${l},.20)`); gr.addColorStop(1, `rgba(${l},${l},${l},0)`); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
    });
    return smokeT;
  }
  // feines Fell: viele kurze Striche als Höhenkarte
  let furT = null;
  function furTex() {
    if (furT) return furT;
    let s = 31; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    furT = canvasTex(256, 256, (g) => {
      g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256); g.lineCap = 'round';
      for (let i = 0; i < 5200; i++) { const x = r() * 256, y = r() * 256, l = 5 + r() * 9, a = Math.PI / 2 + (r() - 0.5) * 0.7, v = Math.floor(70 + r() * 150); g.strokeStyle = `rgba(${v},${v},${v},.55)`; g.lineWidth = 0.6 + r() * 0.9;
        for (const [ox, oy] of [[0, 0], [256, 0], [-256, 0], [0, 256], [0, -256]]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l); g.stroke(); } }
    }, { srgb: false, rep: 1 });
    furT.wrapS = furT.wrapT = T.RepeatWrapping; return furT;
  }
  // gebürstetes, leicht zerkratztes Blech
  let tinT = null;
  function tinTex() {
    if (tinT) return tinT;
    let s = 53; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    tinT = canvasTex(256, 256, (g) => {
      g.fillStyle = '#8a8a8a'; g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 900; i++) { const v = Math.floor(100 + r() * 90); g.fillStyle = `rgba(${v},${v},${v},.35)`; g.fillRect(r() * 256, r() * 256, 20 + r() * 90, 0.7 + r()); }
      for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(${r() < 0.5 ? 40 : 220},${r() < 0.5 ? 40 : 220},${r() < 0.5 ? 40 : 220},.5)`; g.lineWidth = 0.6; g.beginPath(); const x = r() * 256, y = r() * 256; g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 60, y + (r() - 0.5) * 60); g.stroke(); }
    }, { srgb: false, rep: 1 });
    tinT.wrapS = tinT.wrapT = T.RepeatWrapping; return tinT;
  }

  // ---------- Materialien ----------
  function fur(c, o = {}) {
    const col = new T.Color(c), m = new T.MeshPhysicalMaterial({ color: col, roughness: 0.92, sheen: 1, sheenRoughness: 0.55, sheenColor: col.clone().offsetHSL(0, -0.08, 0.22) });
    if (o.plain) return m;
    const b = furTex().clone(); b.needsUpdate = true; b.repeat.set(o.rep || 5, (o.rep || 5) * (o.ry || 1)); m.bumpMap = b; m.bumpScale = o.bump == null ? 1.6 : o.bump; return m;
  }
  const mat = (c, r = 0.7, m = 0) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
  const shiny = (c) => new T.MeshPhysicalMaterial({ color: c, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.05 });
  // lackiertes Blech; cc = Stärke des Klarlacks (0.6 kennzeichnet die Spielerfarbe, siehe tint)
  function tin(c, cc = 0.6, o = {}) {
    const m = new T.MeshPhysicalMaterial({ color: c, roughness: o.r == null ? 0.38 : o.r, metalness: o.m == null ? 0.45 : o.m, clearcoat: cc, clearcoatRoughness: 0.22 });
    const b = tinTex().clone(); b.needsUpdate = true; b.repeat.set(o.rep || 2, o.rep || 2); m.bumpMap = b; m.bumpScale = 0.35; return m;
  }
  const glowMat = (c, i = 2) => new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i, roughness: 0.4 });

  // ---------- Formen ----------
  function mesh(geo, m, parent, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) {
    const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; o.receiveShadow = true; if (parent) parent.add(o); return o;
  }
  const SPH = new T.SphereGeometry(1, 32, 20), SPH_LO = new T.SphereGeometry(1, 12, 8), SPH_XS = new T.SphereGeometry(1, 7, 5), CYL = new T.CylinderGeometry(1, 1, 1, 32), CONE = new T.ConeGeometry(1, 1, 24), BOX = new T.BoxGeometry(1, 1, 1);
  const HEMI = new T.SphereGeometry(1, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  const cap = (r, l) => new T.CapsuleGeometry(r, l, 10, 20);
  function rbox(w, h, d, r) { // abgerundeter Quader, außen genau w x h x d
    r = Math.min(r, w / 4.2, d / 4.2, h / 2.05); const bs = r * 0.9;
    const s = new T.Shape(), W = w - 2 * bs - 2 * r, D = d - 2 * bs - 2 * r, x = -W / 2, y = -D / 2;
    s.moveTo(x, y - r); s.lineTo(x + W, y - r); s.quadraticCurveTo(x + W + r, y - r, x + W + r, y); s.lineTo(x + W + r, y + D); s.quadraticCurveTo(x + W + r, y + D + r, x + W, y + D + r);
    s.lineTo(x, y + D + r); s.quadraticCurveTo(x - r, y + D + r, x - r, y + D); s.lineTo(x - r, y); s.quadraticCurveTo(x - r, y - r, x, y - r);
    const g = new T.ExtrudeGeometry(s, { depth: Math.max(0.001, h - 2 * r), bevelEnabled: true, bevelThickness: r, bevelSize: bs, bevelSegments: 4, curveSegments: 6 });
    g.rotateX(-Math.PI / 2); g.translate(0, -(h - 2 * r) / 2, 0); g.computeVertexNormals(); return g;
  }
  // Blechprofil: Seitenansicht [[x, y], …] wird quer (z) auf die Breite w gezogen, Kanten leicht gebrochen
  function prism(pts, w, bev = 0.012) {
    const s = new T.Shape(); pts.forEach((p, i) => (i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1]))); s.closePath();
    const g = new T.ExtrudeGeometry(s, { depth: w - 2 * bev, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelOffset: -bev, bevelSegments: 2 });
    g.translate(0, 0, -(w - 2 * bev) / 2); g.computeVertexNormals(); return g;
  }
  // Drehkörper aus einem Profil [[Radius, Höhe], …]; weich gerundet
  function lathe(pts, n = 40, smooth = true) {
    let p = pts.map(([r, y]) => new T.Vector2(Math.max(0.0001, r), y));
    if (smooth) p = new T.SplineCurve(p).getPoints(pts.length * 6);
    const g = new T.LatheGeometry(p, n); g.computeVertexNormals(); return g;
  }
  // Rohr entlang einer Kurve aus Punkten, auf Wunsch zum Ende hin dünner
  function tube(pts, r, o = {}) {
    const c = new T.CatmullRomCurve3(pts.map((p) => (p.isVector3 ? p : V(p[0], p[1], p[2])))), g = new T.TubeGeometry(c, o.seg || 24, r, o.rad || 8);
    if (o.taper != null) { const P = g.attributes.position, n = (o.seg || 24) + 1, m = (o.rad || 8) + 1, ctr = c.getSpacedPoints(o.seg || 24); const pts2 = c.getPoints(o.seg || 24);
      for (let i = 0; i < n; i++) { const k = 1 - (1 - o.taper) * (i / (n - 1)), cc = c.getPointAt(i / (n - 1)); for (let j = 0; j < m; j++) { const ix = i * m + j, v = V(P.getX(ix), P.getY(ix), P.getZ(ix)).sub(cc).multiplyScalar(k).add(cc); P.setXYZ(ix, v.x, v.y, v.z); } } g.computeVertexNormals(); }
    return g;
  }
  function blob(r, detail, amp, sd) { // organische Kugel
    let g = new T.IcosahedronGeometry(r, detail); g.deleteAttribute('normal'); g.deleteAttribute('uv'); g = T.BufferGeometryUtils.mergeVertices(g);
    const p = g.attributes.position, v = new T.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = Math.sin(v.x * 3.1 + sd) * Math.cos(v.y * 2.7 + sd * 1.3) * Math.sin(v.z * 3.3 + sd * 0.7); v.multiplyScalar(1 + n * amp); p.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals(); return g;
  }
  // viele gleiche Kleinteile (Nieten, Kettenglieder) in einem Zug
  function many(geo, m, parent, list) {
    const im = new T.InstancedMesh(geo, m, list.length), M = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler();
    list.forEach((d, i) => { e.set(d[6] || 0, d[7] || 0, d[8] || 0); q.setFromEuler(e); M.compose(V(d[0], d[1], d[2]), q, V(d[3] == null ? 1 : d[3], d[4] == null ? (d[3] == null ? 1 : d[3]) : d[4], d[5] == null ? (d[3] == null ? 1 : d[3]) : d[5])); im.setMatrixAt(i, M); });
    im.castShadow = true; im.receiveShadow = true; parent.add(im); return im;
  }
  // Starre Teile zusammenfassen: Alle einfachen Meshes, die direkt in derselben Gruppe hängen und dasselbe Material haben, werden zu einem
  // einzigen Mesh verschmolzen (ein Zeichenaufruf statt vieler – ein Panzer bestand aus über 150 Einzelteilen). Gruppen bleiben erhalten,
  // also auch alles, was sich als Gruppe bewegt (Räder, Turm, Luke). keep = Meshes, die einzeln bleiben müssen, weil die Regie sie anfasst.
  function bake(root, keep = []) {
    const U = T.BufferGeometryUtils, skip = new Set(keep); if (!U || !U.mergeGeometries) return root;
    const visit = (g) => {
      const buckets = new Map();
      for (const o of g.children) {
        if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.children.length || skip.has(o) || !o.visible || Array.isArray(o.material) || o.userData.keep) continue;
        const ge = o.geometry; if (!ge || !ge.attributes.position || !ge.attributes.normal || !ge.attributes.uv || ge.morphAttributes.position) continue;
        const key = [o.material.uuid, +o.castShadow, +o.receiveShadow, o.renderOrder, +o.frustumCulled].join('|');
        (buckets.get(key) || buckets.set(key, []).get(key)).push(o);
      }
      for (const list of buckets.values()) {
        if (list.length < 2) continue;
        const parts = list.map((o) => {
          o.updateMatrix(); let ge = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
          for (const k of Object.keys(ge.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') ge.deleteAttribute(k);
          ge.applyMatrix4(o.matrix);
          if (o.matrix.determinant() < 0) for (const k of ['position', 'normal', 'uv']) { const a = ge.attributes[k], n = a.itemSize, d = a.array; for (let i = 0; i < d.length; i += 3 * n) for (let j = 0; j < n; j++) { const t = d[i + n + j]; d[i + n + j] = d[i + 2 * n + j]; d[i + 2 * n + j] = t; } } // gespiegelt: Dreiecke wieder richtig herum drehen
          return ge;
        });
        let merged = null; try { merged = U.mergeGeometries(parts, false); } catch (e) {}
        parts.forEach((ge) => ge.dispose());
        if (!merged) continue;
        const f = list[0], m = new T.Mesh(merged, f.material); m.castShadow = f.castShadow; m.receiveShadow = f.receiveShadow; m.renderOrder = f.renderOrder; m.frustumCulled = f.frustumCulled;
        list.forEach((o) => g.remove(o)); g.add(m);
      }
      g.children.slice().forEach((c) => { if (!c.isMesh && !skip.has(c) || (c.isMesh && c.children.length)) visit(c); });
    };
    visit(root); return root;
  }
  // Alles Starre unterhalb von root – egal wie tief verschachtelt – in Sammelnetze umsetzen: Gleiche Form mit gleichem Material
  // wird EIN Zeichenaufruf mit vielen Standorten (InstancedMesh). Für Dinge, die sich nie einzeln bewegen und aus wenigen
  // Modellen bestehen (ferne Bäume, Unterholz, Steine): aus Hunderten Zeichenaufrufen wird eine Handvoll, ohne die Formen zu
  // kopieren. o.shadow === false: Die Sammelnetze werfen keinen Schatten.
  function instanceDeep(root, o = {}) {
    root.updateMatrixWorld(true);
    const inv = new T.Matrix4().copy(root.matrixWorld).invert(), buckets = new Map(), M = new T.Matrix4();
    root.traverse((m) => {
      if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || m.userData.keep || !m.geometry) return;
      for (let v = m; v && v !== root; v = v.parent) if (!v.visible) return;
      const key = m.geometry.uuid + '|' + (Array.isArray(m.material) ? m.material.map((x) => x.uuid).join('+') : m.material.uuid) + '|' + (+m.castShadow) + (+m.receiveShadow) + '|' + m.renderOrder;
      (buckets.get(key) || buckets.set(key, []).get(key)).push(m);
    });
    for (const list of buckets.values()) {
      if (list.length < 2) continue;
      const f = list[0], im = new T.InstancedMesh(f.geometry, f.material, list.length);
      list.forEach((m, i) => im.setMatrixAt(i, M.multiplyMatrices(inv, m.matrixWorld)));
      im.instanceMatrix.needsUpdate = true; im.castShadow = o.shadow === false ? false : f.castShadow; im.receiveShadow = f.receiveShadow; im.renderOrder = f.renderOrder;
      list.forEach((m) => { if (m.parent) m.parent.remove(m); }); root.add(im);
    }
    return root;
  }
  // alle Materialien einer Figur einsammeln (zum Abschneiden an der Lukenkante)
  function matsOf(root) { const s = new Set(); root.traverse((o) => { if (o.material) s.add(o.material); }); return [...s]; }
  function clipBelow(mats, y) { // y == null: nichts abschneiden
    const pl = y == null ? null : [new T.Plane(V(0, 1, 0), -y)];
    mats.forEach((m) => { m.clippingPlanes = pl; m.clipShadows = true; });
  }

  Object.assign(C3, { instanceDeep, clamp, seg, sm, lerp, V, rnd, along, mixA, tex, canvasTex, glowTex, smokeTex, furTex, fur, mat, shiny, tin, glowMat, mesh, SPH, SPH_LO, SPH_XS, CYL, CONE, BOX, HEMI, cap, rbox, prism, lathe, tube, blob, many, bake, matsOf, clipBelow });
})();
