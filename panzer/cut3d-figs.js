// Blechpanzer – 3D-Zwischensequenzen, Teil 2: Figuren (alle selbst modelliert)
// Mama Reh und Rehkitz Pünktchen, die Mäuse Krümel und Flocke, Baron Krawall.
// Blickrichtung jeder Figur ist +x, oben ist +y.
(() => {
  const C3 = window.C3; if (!C3 || !C3.ok) return;
  const { T, V, rnd, lerp, clamp, fur, mat, shiny, glowMat, mesh, SPH, SPH_LO, CYL, CONE, BOX, HEMI, cap, rbox, lathe, tube, matsOf } = C3;
  const UP = V(0, 1, 0);
  // dünnes Teil (Zylinder/Kegel) von einem Punkt aus in eine Richtung legen
  function stick(geo, m, parent, from, dir, len, r) {
    const d = V(dir[0], dir[1], dir[2]).normalize(), o = mesh(geo, m, parent, from[0] + d.x * len / 2, from[1] + d.y * len / 2, from[2] + d.z * len / 2, r, len, r);
    o.quaternion.setFromUnitVectors(UP, d); return o;
  }

  // ================= Rehe =================
  const { seg, sm } = C3;
  // Beinmaße in Körper-Einheiten: Oberschenkel, Unterschenkel bis zur Fessel, Hufhöhe; Rumpfhöhe im Stand
  const LEG_A = 0.4, LEG_B = 0.38, HOOF = 0.038, STAND = 0.93;
  // Zwei-Gelenk-Bein: Ziel der Fessel (x nach vorn, y nach oben, von der Hüfte aus) -> Hüft- und Kniewinkel.
  // Vorn knickt das Gelenk nach vorn (Handwurzel), hinten nach hinten (Sprunggelenk).
  function legIK(x, y, hind) {
    const d = clamp(Math.hypot(x, y), 0.14, LEG_A + LEG_B - 0.002), th = Math.atan2(x, -y);
    const al = Math.acos(clamp((LEG_A * LEG_A + d * d - LEG_B * LEG_B) / (2 * LEG_A * d), -1, 1)), bend = Math.PI - Math.acos(clamp((LEG_A * LEG_A + LEG_B * LEG_B - d * d) / (2 * LEG_A * LEG_B), -1, 1));
    return hind ? [th - al, bend] : [th + al, -bend];
  }
  // Gangarten: halbe Schrittweite X, Anteil der Stützphase, Hub des Hufs, Einsatz der Beine (vorn links, vorn rechts, hinten links, hinten rechts)
  const GAITS = [
    { X: 0.22, duty: 0.62, lift: 0.1, off: [0.25, 0.75, 0, 0.5] },   // Schritt: vier Takte
    { X: 0.36, duty: 0.48, lift: 0.17, off: [0.5, 1.0, 0, 0.5] },    // Trab: diagonal
    { X: 0.55, duty: 0.34, lift: 0.24, off: [0.5, 0.62, 0, 0.12] },  // Galopp: erst die Hinterläufe, dann die Vorderläufe
  ];
  // vn = Tempo in Körperlängen je Sekunde -> Gangart (0 Schritt … 2 Galopp) und Weg D je Schrittfolge
  function deerGait(vn) {
    const g = sm(seg(vn, 1.15, 1.7)) + sm(seg(vn, 3.3, 4.2)), i = Math.min(1, Math.floor(g)), k = g - i, a = GAITS[i], b = GAITS[i + 1];
    const X = lerp(a.X, b.X, k), duty = lerp(a.duty, b.duty, k);
    return { g, X, duty, lift: lerp(a.lift, b.lift, k), off: a.off.map((o, j) => lerp(o, b.off[j], k)), D: 2 * X / duty };
  }
  function makeDeer(s, kid) {
    const root = new T.Group(), body = new T.Group(); root.add(body); body.position.y = 0.95 * s;
    const coat = fur(kid ? 0xa8683a : 0x8a5532, { rep: 7 }), light = fur(0xf1e2cb, { rep: 6 }), dark = mat(0x2a1a12, 0.35), pink = fur(0xe9a7a2, { plain: true }), hoofM = mat(0x241812, 0.3);
    // Rumpf: Brust, Bauch, Kruppe
    mesh(lathe([[0, -0.6], [0.19, -0.57], [0.285, -0.36], [0.268, -0.1], [0.262, 0.1], [0.288, 0.32], [0.21, 0.53], [0, 0.6]], 40), coat, body, 0, 0, 0, s, s, s * 0.9).rotation.z = -Math.PI / 2;
    mesh(SPH, light, body, 0.0, -0.118 * s, 0, 0.42 * s, 0.165 * s, 0.2 * s);
    mesh(SPH, light, body, 0.44 * s, -0.03 * s, 0, 0.13 * s, 0.19 * s, 0.15 * s); // heller Latz
    const tail = new T.Group(); body.add(tail); tail.position.set(-0.56 * s, 0.12 * s, 0); tail.rotation.z = 0.5;
    mesh(SPH, coat, tail, -0.03 * s, 0.02 * s, 0, 0.08 * s, 0.05 * s, 0.05 * s); mesh(SPH, light, tail, -0.05 * s, -0.005 * s, 0, 0.075 * s, 0.045 * s, 0.055 * s);
    if (kid) for (let i = 0; i < 16; i++) { // weiße Tupfen, flach auf dem Rücken
      const a = (rnd() - 0.5) * 1.9, u = -0.42 + rnd() * 0.8, R = 0.262;
      const sp = mesh(SPH_LO, light, body, u * s, Math.cos(a) * R * s, Math.sin(a) * R * s, 0.036 * s, 0.012 * s, 0.03 * s); sp.rotation.x = a; sp.castShadow = false;
    }
    // Hals und Kopf
    const neck = new T.Group(); body.add(neck); neck.position.set(0.38 * s, 0.1 * s, 0);
    mesh(lathe([[0, -0.27], [0.15, -0.24], [0.125, 0.0], [0.105, 0.22], [0, 0.27]], 28), coat, neck, 0.07 * s, 0.22 * s, 0, s, s, s).rotation.z = -0.35;
    const head = new T.Group(); neck.add(head); head.position.set(0.16 * s, 0.5 * s, 0);
    const hk = kid ? 1.25 : 1, h = s * hk;
    mesh(SPH, coat, head, 0, 0, 0, 0.17 * h, 0.15 * h, 0.142 * h);
    mesh(lathe([[0.0, 0], [0.085, 0.01], [0.1, 0.07], [0.08, 0.16], [0.056, 0.22], [0.0, 0.245]], 28), coat, head, 0.04 * h, -0.035 * h, 0, h, h, h * 0.92).rotation.z = -Math.PI / 2 - 0.12; // Schnauze
    mesh(SPH, light, head, 0.19 * h, -0.1 * h, 0, 0.085 * h, 0.04 * h, 0.066 * h);
    mesh(SPH, dark, head, 0.285 * h, -0.045 * h, 0, 0.034 * h, 0.03 * h, 0.042 * h); // Nase
    mesh(new T.TorusGeometry(0.03 * h, 0.0045 * h, 6, 16, Math.PI), dark, head, 0.262 * h, -0.092 * h, 0).rotation.set(Math.PI / 2, 0, Math.PI / 2 + 0.2); // Mundlinie
    const mouthPt = new T.Group(); head.add(mouthPt); mouthPt.position.set(0.29 * h, -0.1 * h, 0);
    const eyes = [], lids = [], ears = [], cheeks = [];
    for (const k of [-1, 1]) {
      const e = new T.Group(); head.add(e); e.position.set(0.075 * h, 0.025 * h, 0.111 * h * k);
      mesh(SPH, shiny(0x140c08), e, 0, 0, 0, 0.049 * h, 0.056 * h, 0.034 * h);
      const hl = mesh(SPH_LO, glowMat(0xffffff, 0.6), e, 0.018 * h, 0.022 * h, 0.026 * k * h, 0.012 * h, 0.012 * h, 0.008 * h); hl.castShadow = false;
      const hl2 = mesh(SPH_LO, glowMat(0xffffff, 0.4), e, -0.012 * h, -0.012 * h, 0.03 * k * h, 0.006 * h, 0.006 * h, 0.004 * h); hl2.castShadow = false;
      eyes.push(e);
      // Lid mit Wimpernrand: klappt von oben über das Auge
      const lid = new T.Group(); e.add(lid);
      mesh(HEMI, coat, lid, 0, 0, 0, 0.06 * h, 0.06 * h, 0.06 * h);
      const lash = mesh(new T.TorusGeometry(1, 0.075, 6, 28), dark, lid, 0, 0, 0, 0.06 * h, 0.06 * h, 0.06 * h); lash.rotation.x = Math.PI / 2; lash.castShadow = false;
      lid.userData.k = k; lids.push(lid);
      const ear = new T.Group(); head.add(ear); ear.position.set(-0.07 * h, 0.1 * h, 0.085 * h * k); ear.rotation.x = 0.5 * k;
      mesh(SPH, coat, ear, 0, 0.11 * h, 0, 0.05 * h, 0.135 * h, 0.028 * h);
      mesh(SPH, pink, ear, 0.014 * h, 0.105 * h, 0.004 * k * h, 0.034 * h, 0.1 * h, 0.018 * h);
      ears.push(ear);
      const ck = new T.Group(); head.add(ck); ck.position.set(0.1 * h, -0.03 * h, 0.115 * h * k); cheeks.push(ck); // hier laufen die Tränen los
    }
    // Beine mit Gelenk und Huf
    const legs = [], shins = [], hoofs = [];
    for (const [x, z, hind] of [[0.3, 0.13, 0], [0.3, -0.13, 0], [-0.32, 0.13, 1], [-0.32, -0.13, 1]]) {
      const l = new T.Group(); body.add(l); l.position.set(x * s, (hind ? -0.146 : -0.12) * s, z * s);
      mesh(lathe(hind ? [[0, -0.42], [0.046, -0.4], [0.062, -0.22], [0.105, -0.03], [0, 0.06]] : [[0, -0.42], [0.044, -0.4], [0.054, -0.2], [0.082, -0.03], [0, 0.05]], 20), coat, l, 0, 0, 0, s, s, s);
      const k = new T.Group(); l.add(k); k.position.y = -0.4 * s;
      mesh(lathe([[0, -0.4], [0.03, -0.39], [0.031, -0.2], [0.046, -0.01], [0, 0.035]], 18), coat, k, 0, 0, 0, s, s, s);
      const hf = new T.Group(); k.add(hf); hf.position.y = -LEG_B * s; // Fesselgelenk: der Huf bleibt flach am Boden, auch wenn das Bein schräg steht
      mesh(lathe([[0.0, 0], [0.05, 0.004], [0.048, 0.05], [0.036, 0.075]], 16, false), hoofM, hf, 0.004 * s, -HOOF * s, 0, s, s, s);
      l.userData.hind = hind; l.userData.hx = x; l.userData.hy = hind ? -0.146 : -0.12; legs.push(l); shins.push(k); hoofs.push(hf);
    }
    const band = mesh(CYL, mat(0xffffff, 0.9), shins[0], 0, -0.16 * s, 0, 0.05 * s, 0.13 * s, 0.05 * s); band.visible = false; // Verband (Outro)
    // starre Teile je Gruppe und Material verschmelzen (z. B. die vielen Fellflecken); alles, was die Regie einzeln bewegt, bleibt
    if (C3.bake) C3.bake(root, [...eyes, ...lids, ...ears, ...cheeks, ...legs, ...shins, ...hoofs, band, tail, mouthPt, neck, head, body].filter((o) => o && o.isMesh));
    return { root, body, neck, head, eyes, lids, ears, cheeks, legs, shins, hoofs, band, tail, mouthPt, s, kid };
  }
  // Lider: 0 = offen, 1 = zu
  function deerLids(d, k) { d.lids.forEach((l) => { l.rotation.x = l.userData.k * lerp(-1.0, Math.PI / 2, clamp(k, -0.3, 1)); }); }
  // opt.gait = { ph, v, amp }: Schrittfolge-Zähler, Tempo und Stärke (aus der Route gerechnet, siehe cut3d.js gaitOn)
  // opt.hop = 0…1 innerhalb eines Hüpfers, opt.lift = Höhe der Figur über dem Boden, opt.shuffle = Treten auf der Stelle (beim Drehen)
  // opt.downF / opt.downH: Vorder- und Hinterhand getrennt ablegen (sonst beide nach opt.down)
  function poseDeer(d, t, walk, graze, opt = {}) {
    const s = d.s, down = opt.down || 0, dF = opt.downF == null ? down : opt.downF, dH = opt.downH == null ? down : opt.downH, dn = (dF + dH) / 2;
    const seed = d.kid ? 2.1 : 0.4, hop = opt.hop, sh = opt.shuffle || 0, lift = (opt.lift || 0) / s;
    let ga = opt.gait; if (!ga && walk && hop == null) ga = { ph: t * 1.4 * walk, v: (walk > 1 ? 2.4 : 0.9) * s, amp: 1 };
    const G = ga ? deerGait(ga.v / s) : null, amp = ga ? (ga.amp == null ? 1 : ga.amp) : 0, ph = ga ? ga.ph : 0, c2 = ph * Math.PI * 2;
    const g0 = G ? clamp(1 - G.g) * amp : 0, g1 = G ? (1 - Math.abs(clamp(G.g, 0, 2) - 1)) * amp : 0, g2 = G ? clamp(G.g - 1) * amp : 0;
    // Rumpf: nickt im Galopp, federt im Trab, wiegt sich im Schritt; im Stand verlagert es das Gewicht
    let pitch = g2 * 0.11 * Math.sin(c2) - (dF - dH) * 0.3, bob = g0 * 0.008 * Math.cos(c2 * 2) + g1 * 0.02 * Math.cos(c2 * 2) + g2 * 0.05 * Math.cos(c2 + 0.19);
    if (hop != null) pitch += 0.1 * Math.sin(hop * Math.PI * 2);
    const quiet = !ga && hop == null && !dn && !sh, calm = quiet && !opt.scared && !opt.sad && !opt.still;
    const sway = quiet ? Math.sin(t * 0.6 + seed) * 0.014 : 0;
    const stamp = calm ? ((t + seed * 3) % (d.kid ? 4.3 : 7.1)) / 0.5 : 9; // ab und zu hebt es einen Vorderhuf
    const bodyY = lerp(STAND, 0.335, dn) + bob + Math.sin(t * 2) * 0.006 * (1 + dn * 2);
    d.legs.forEach((l, i) => {
      const hind = l.userData.hind, k = hind ? dH : dF;
      const hy = bodyY + l.userData.hy + l.userData.hx * Math.sin(pitch) + lift; // Höhe der Hüfte über dem Boden
      let x = hind ? 0.03 : 0, y = 0, droop = 0; // Ziel des Hufs: x vor der Hüfte, y über dem Boden
      if (G && amp > 0) {
        const c = ((ph - G.off[i]) % 1 + 1) % 1; let gx, gy = 0, gd = 0;
        if (c < G.duty) gx = G.X * (1 - 2 * c / G.duty); // Stützphase: der Huf steht, der Körper zieht darüber hinweg
        else { const q = (c - G.duty) / (1 - G.duty); gx = G.X * (2 * sm(q) - 1); gy = G.lift * Math.sin(Math.PI * q); gd = -Math.sin(Math.PI * Math.min(1, q * 1.5)) * (0.5 + 0.3 * G.g); } // Schwungphase
        x += gx * amp + (hind ? 0.06 : 0.03) * g2; y = gy * amp; droop = gd * amp;
      }
      if (hop != null) { const c = (hop + (hind ? 0.94 : 0)) % 1, air = Math.sin(Math.PI * c); x -= Math.cos(Math.PI * 2 * c) * 0.1; y = lift * 0.8 + 0.08 * air; droop = -0.6 * air; }
      if (sh) { const up = Math.max(0, Math.sin(t * 16 + (i === 0 || i === 3 ? 0 : Math.PI))) * sh; y = Math.max(y, 0.07 * up); droop -= 0.35 * up; }
      if (stamp < 1 && i === 0) { const up = Math.sin(Math.PI * stamp); y = 0.13 * up; x += 0.07 * up; droop = -0.7 * up; }
      let [hip, knee] = legIK(x, y - (hy - HOOF), hind), hoof = -(hip + knee) + droop; hip -= pitch;
      if (k > 0.45) { const f = sm(seg(k, 0.45, 1)); hip = lerp(hip, hind ? -1.2 : 1.35, f); knee = lerp(knee, hind ? 2.72 : -2.6, f); hoof = lerp(hoof, 0, f); } // erst knickt das Bein ein (Huf bleibt stehen), dann legt es sich unter den Rumpf
      l.rotation.set(sway / Math.max(0.3, hy), 0, hip); d.shins[i].rotation.z = knee; d.hoofs[i].rotation.z = hoof;
    });
    d.body.position.y = bodyY * s; d.body.position.z = sway * s;
    d.body.rotation.set(dn * (opt.roll == null ? 0.22 : opt.roll) + g0 * 0.03 * Math.sin(c2), g0 * 0.025 * Math.sin(c2), pitch);
    const nodW = g0 * 0.05 * Math.sin(c2 * 2), chew = (graze || 0) > 0.3 ? Math.sin(t * 7) * 0.015 : 0;
    const rest = opt.rest == null ? 1 : opt.rest; // wie weit der Kopf im Liegen abgelegt ist
    d.neck.rotation.z = -(graze || 0) * 1.15 + (opt.sad ? -0.5 : 0) + (opt.look || 0) - dn * 1.2 * rest - pitch * 0.8 + nodW - g2 * 0.18;
    d.neck.rotation.y = opt.turn || 0;
    d.head.rotation.z = (graze || 0) * 0.4 + (opt.sad ? -0.3 : 0) + dn * 0.75 * rest + (opt.nod || 0) - nodW * 0.6 + chew + g2 * 0.2;
    d.head.rotation.y = opt.headTurn != null ? opt.headTurn : calm ? Math.sin(t * 0.45 + seed) * 0.07 : 0; d.head.rotation.x = opt.tilt || 0;
    const blink = (t % 3.7) < 0.13;
    deerLids(d, opt.closed != null ? opt.closed : blink ? 1 : opt.sad ? 0.24 : opt.scared ? -0.25 : 0);
    d.eyes.forEach((e) => { e.visible = true; e.scale.set(1, 1, 1); });
    d.ears.forEach((e, k) => { const sg = k ? 1 : -1; e.rotation.x = sg * (opt.scared ? 0.15 : 0.5 + Math.sin(t * 1.3 + k) * 0.08) + (opt.sad || dn ? sg * 0.75 : 0); e.rotation.z = (opt.scared ? 0.55 : (opt.sad || dn ? 0.5 : 0) + (Math.sin(t * 0.7 + k * 2) > 0.96 ? 0.25 : 0)) + g2 * 0.5; });
    d.tail.rotation.z = 0.5 + (ga || hop != null ? Math.sin(t * 11) * 0.25 : Math.sin(t * 1.7) > 0.9 ? Math.sin(t * 30) * 0.3 : 0) - dn * 0.6 + g2 * 0.8; // im Galopp steht der weiße Wedel hoch
    d.root.rotation.x = 0;
  }

  // ================= Mäuse =================
  function* makeMouseG(furCol, scarfCol, kind) {
    const root = new T.Group(), body = new T.Group(); root.add(body);
    const f = fur(furCol, { rep: 5, bump: 1.3 }), belly = fur(0xfaf1ea, { rep: 4, bump: 1.1 }), pink = new T.MeshPhysicalMaterial({ color: 0xf2a2b4, roughness: 0.5, sheen: 0.6, sheenColor: new T.Color(0xffd0da) });
    const eyeM = shiny(0x0d0a12), white = glowMat(0xffffff, 0.5), whiskM = mat(0xf4efe8, 0.5), toothM = mat(0xfffdf4, 0.25);
    mesh(lathe([[0.0, 0.004], [0.043, 0.01], [0.064, 0.05], [0.06, 0.09], [0.043, 0.126], [0.0, 0.142]], 36), f, body);
    mesh(SPH, belly, body, 0.026, 0.062, 0, 0.044, 0.052, 0.045);
    const head = new T.Group(); body.add(head); head.position.set(0.02, 0.166, 0);
    mesh(SPH, f, head, 0, 0, 0, 0.06, 0.056, 0.06);
    mesh(SPH, f, head, 0.044, -0.013, 0, 0.036, 0.028, 0.032); // Schnäuzchen
    mesh(SPH, belly, head, 0.05, -0.024, 0, 0.027, 0.017, 0.027);
    mesh(SPH, shiny(0xf08aa2), head, 0.08, -0.006, 0, 0.0115, 0.0105, 0.0125); // Nase
    const eyes = [], brows = [], ears = [];
    for (const k of [-1, 1]) {
      const e = new T.Group(); head.add(e); e.position.set(0.039, 0.013, 0.031 * k);
      mesh(SPH, eyeM, e, 0, 0, 0, 0.0155, 0.0195, 0.014);
      const h1 = mesh(SPH_LO, white, e, 0.0115, 0.0075, 0.004 * k, 0.005, 0.005, 0.005), h2 = mesh(SPH_LO, white, e, 0.0125, -0.005, 0.007 * k, 0.0024, 0.0024, 0.0024); h1.castShadow = h2.castShadow = false;
      eyes.push(e);
      const b = mesh(cap(0.003, 0.016), mat(0x3a2a2a), head, 0.047, 0.041, 0.03 * k); b.rotation.x = Math.PI / 2; brows.push(b);
      // Ohr: runde Scheibe, nach außen geneigt – die beiden Ohren berühren sich nicht
      const ear = new T.Group(); head.add(ear); ear.position.set(-0.008, 0.034, 0.044 * k); ear.rotation.set(0.5 * k, -0.32 * k, 0); ear.userData.k = k;
      mesh(SPH, f, ear, 0, 0.036, 0, 0.0095, 0.038, 0.038);
      mesh(SPH, pink, ear, 0.0055, 0.035, 0, 0.006, 0.029, 0.029);
      if (kind === 'flocke' && k === 1) mesh(BOX, mat(0xf6f0e0, 0.9), ear, 0.011, 0.05, 0.004, 0.003, 0.012, 0.03).rotation.x = 0.5; // Pflaster am Ohr
      ears.push(ear);
      for (const a of [-0.38, 0, 0.38]) stick(CYL, whiskM, head, [0.06, -0.013 + a * 0.008, 0.024 * k], [0.3, a * 0.8, k], 0.044, 0.0006).castShadow = false;
      for (const [dx, dy] of [[-0.25, -0.15], [-0.05, -0.4], [-0.45, -0.45]]) stick(CONE, f, head, [0.012, -0.022, 0.05 * k], [dx, dy, k], 0.016, 0.008); // Backenfell
      const cheek = mesh(SPH_LO, new T.MeshStandardMaterial({ color: 0xff8fa8, transparent: true, opacity: 0.4 }), head, 0.041, -0.015, 0.043 * k, 0.012, 0.008, 0.006); cheek.castShadow = false;
      mesh(BOX, toothM, head, 0.068, -0.037, 0.0042 * k, 0.004, 0.011, 0.0072);
    }
    yield;
    const mouth = mesh(new T.TorusGeometry(0.008, 0.0018, 6, 12, Math.PI), mat(0x5a2a2a), head, 0.064, -0.03, 0); mouth.rotation.set(0, Math.PI / 2, Math.PI);
    if (kind === 'flocke') for (const [dz, l, ax] of [[-0.008, 0.017, 0.9], [0, 0.022, 0.55], [0.008, 0.016, 0.2]]) stick(CONE, f, head, [0.02, 0.05, dz], [ax, 1, dz * 14], l, 0.0065); // freche Stirnlocke
    if (kind === 'kruemel') { // Tüftlerin: Schutzbrille auf der Stirn
      const brass = mat(0xc9963a, 0.3, 0.9), leather = mat(0x5a3a26, 0.8), g = new T.Group(); head.add(g); g.rotation.z = 0.3;
      mesh(new T.TorusGeometry(0.0585, 0.0045, 8, 40), leather, g, 0.0, 0.03, 0).rotation.x = Math.PI / 2;
      for (const k of [-1, 1]) { const l = new T.Group(); g.add(l); l.position.set(0.052, 0.03, 0.021 * k); l.rotation.set(0, 0, -Math.PI / 2); l.rotation.y = -0.33 * k;
        mesh(CYL, brass, l, 0, 0.004, 0, 0.0165, 0.012, 0.0165); mesh(CYL, new T.MeshPhysicalMaterial({ color: 0x8fd0ff, roughness: 0.05, clearcoat: 1, metalness: 0.3 }), l, 0, 0.0105, 0, 0.013, 0.002, 0.013); }
    }
    yield;
    // Halstuch in Spielerfarbe mit Knoten
    const scarf = mat(scarfCol, 0.85); scarf.bumpMap = C3.furTex(); scarf.bumpScale = 0.5;
    mesh(new T.TorusGeometry(0.042, 0.0125, 12, 32), scarf, body, 0.012, 0.128, 0, 1, 1, 0.8).rotation.x = Math.PI / 2;
    mesh(SPH, scarf, body, -0.012, 0.122, 0.042, 0.012, 0.011, 0.012);
    const e1 = mesh(rbox(0.02, 0.005, 0.05, 0.002), scarf, body, -0.03, 0.1, 0.05); e1.rotation.set(0.5, 0.3, 1.15);
    const e2 = mesh(rbox(0.018, 0.005, 0.042, 0.002), scarf, body, -0.02, 0.097, 0.058); e2.rotation.set(0.9, -0.2, 1.3);
    yield;
    // ---------- Kleinigkeiten, die man erst beim zweiten Hinsehen bemerkt ----------
    for (const k of [-1, 1]) mesh(SPH_LO, mat(0xb85a72, 0.6), head, 0.0885, -0.0085, 0.0052 * k, 0.0022, 0.0026, 0.002).castShadow = false; // Nasenlöcher
    ears.forEach((ear) => { for (const dz of [-0.009, 0, 0.009]) stick(CONE, belly, ear, [0.007, 0.002, dz], [0.5, 1, dz * 22], 0.015 - Math.abs(dz) * 0.3, 0.0042).castShadow = false; }); // Flaum im Ohr
    for (const e of [e1, e2]) for (const dx of [-0.006, 0, 0.006]) mesh(BOX, scarf, e, dx, 0, 0.028, 0.0032, 0.003, 0.011); // Fransen am Halstuch
    { // Gürtel um die Hüfte: folgt der Form von Körper und Bauch, vorn eine Messingschnalle, an der Seite ein Täschchen
      const leather = mat(0x5a3a26, 0.8), brass = mat(0xc9963a, 0.3, 0.9), by = 0.046, pts = [];
      const rad = (th) => { const c = Math.cos(th), sn = Math.sin(th), a = 0.0416, b = 0.0425, A = c * c / (a * a) + sn * sn / (b * b), B = -2 * 0.026 * c / (a * a), C = 0.026 * 0.026 / (a * a) - 1, D = B * B - 4 * A * C;
        return Math.max(0.0625, D > 0 ? (-B + Math.sqrt(D)) / (2 * A) : 0) + 0.003; };
      for (let i = 0; i <= 40; i++) { const th = Math.PI + i / 40 * 6.2832, r = rad(th); pts.push([Math.cos(th) * r, by, Math.sin(th) * r]); }
      mesh(tube(pts, 0.0042, { seg: 60, rad: 6 }), leather, body, 0, 0, 0, 1, 1.5, 1).position.y = -by * 0.5; // etwas höher als breit: ein Riemen, kein Seil
      mesh(rbox(0.005, 0.016, 0.017, 0.002), brass, body, rad(0) + 0.002, by, 0); mesh(BOX, leather, body, rad(0) + 0.0045, by, 0, 0.002, 0.008, 0.009);
      const side = kind === 'flocke' ? 1 : -1, th = 0.66 * side, pr = rad(th) + 0.007, pouch = new T.Group(); body.add(pouch); pouch.position.set(Math.cos(th) * pr, by - 0.004, Math.sin(th) * pr); pouch.rotation.y = -th;
      mesh(rbox(0.014, 0.022, 0.022, 0.004), leather, pouch); mesh(rbox(0.016, 0.01, 0.024, 0.003), mat(0x6f4a30, 0.75), pouch, 0.001, 0.008, 0); // Klappe
      mesh(SPH_LO, kind === 'flocke' ? mat(0xf2c23c, 0.5) : brass, pouch, 0.009, 0.004, 0, 0.003, 0.003, 0.003); // Knopf
      if (kind === 'kruemel') { // Tüftlerin: Schraubenschlüssel schaut aus der Tasche
        const st = mat(0xaeb4bc, 0.25, 0.9); stick(CYL, st, pouch, [0, 0.008, 0.004], [-0.15, 1, 0.1], 0.024, 0.0022);
        mesh(new T.TorusGeometry(0.0048, 0.0018, 6, 12, Math.PI * 1.5), st, pouch, -0.004, 0.036, 0.0065).rotation.set(0, Math.PI / 2, 0.6); }
    }
    if (kind === 'kruemel') { // Bleistift, hinter den Riemen der Schutzbrille geklemmt
      const pen = new T.Group(); head.add(pen); pen.position.set(0.016, -0.004, -0.0615); pen.quaternion.setFromUnitVectors(UP, V(0.3, 1, -0.1).normalize());
      mesh(new T.CylinderGeometry(0.0027, 0.0027, 0.05, 6), mat(0xf2c12e, 0.5), pen, 0, 0.025, 0);
      mesh(new T.ConeGeometry(0.0027, 0.008, 6), mat(0xd9b88a, 0.8), pen, 0, 0.054, 0); mesh(new T.ConeGeometry(0.001, 0.003, 6), mat(0x2a2a2e, 0.5), pen, 0, 0.0568, 0);
      mesh(CYL, mat(0xc9963a, 0.3, 0.9), pen, 0, -0.001, 0, 0.0029, 0.004, 0.0029); mesh(CYL, pink, pen, 0, -0.005, 0, 0.0027, 0.005, 0.0027);
    }
    if (kind === 'flocke') {
      // Gänseblümchen hinter dem Ohr und lange Wimpern
      const n = V(0.4, 0.74, -0.54).normalize(), fl = new T.Group(); head.add(fl); fl.position.set(n.x * 0.062, n.y * 0.058, n.z * 0.062); fl.quaternion.setFromUnitVectors(UP, V(0.75, 0.6, -0.28).normalize());
      const petal = mat(0xffffff, 0.6), mid = mat(0xf6c21c, 0.6);
      for (let i = 0; i < 9; i++) { const a = i / 9 * 6.2832, pt = mesh(SPH_LO, petal, fl, Math.cos(a) * 0.0085, 0.002, Math.sin(a) * 0.0085, 0.0062, 0.0012, 0.0028); pt.rotation.y = -a; }
      mesh(SPH_LO, mid, fl, 0, 0.003, 0, 0.0042, 0.003, 0.0042);
      stick(CYL, mat(0x4f8a2e, 0.8), fl, [0, 0, 0], [-0.9, -0.5, -0.2], 0.014, 0.0011);
      eyes.forEach((e, i) => { const k = i ? 1 : -1; for (const [dy, dz, l] of [[0.9, 0.55, 0.0085], [0.55, 0.95, 0.0075]]) stick(CONE, mat(0x2a1c1c, 0.6), e, [0.004, 0.0165, 0.009 * k], [0.5, dy, dz * k], l, 0.0011).castShadow = false; });
    }
    const arms = [], legs = [];
    for (const k of [-1, 1]) {
      const a = new T.Group(); body.add(a); a.position.set(0.022, 0.108, 0.05 * k);
      mesh(cap(0.0105, 0.03), f, a, 0, -0.022, 0); mesh(SPH, pink, a, 0, -0.046, 0, 0.0115, 0.0105, 0.012);
      for (const dz of [-0.007, 0, 0.007]) mesh(SPH_LO, pink, a, 0.004, -0.055, dz, 0.0042, 0.006, 0.0038);
      arms.push(a);
      const l = new T.Group(); body.add(l); l.position.set(0, 0.03, 0.033 * k);
      mesh(SPH, f, l, -0.002, 0.002, 0, 0.03, 0.03, 0.024);
      mesh(SPH, pink, l, 0.024, -0.0225, 0, 0.028, 0.0078, 0.0145);
      for (const dz of [-0.008, 0, 0.008]) mesh(SPH_LO, pink, l, 0.05, -0.0225, dz, 0.0065, 0.006, 0.0048);
      legs.push(l);
    }
    yield;
    const tail = mesh(tube([[-0.05, 0.03, 0], [-0.1, 0.018, 0.022], [-0.15, 0.05, -0.02], [-0.185, 0.11, 0.008], [-0.17, 0.15, 0.02]], 0.0052, { seg: 30, taper: 0.3 }), pink, body);
    yield;
    if (C3.bake) C3.bake(root, [...brows, mouth, tail]); // starre Teile je Gruppe und Material verschmelzen (Brauen, Mund und Schwanz bewegen sich einzeln)
    return { root, body, head, eyes, brows, ears, arms, legs, mouth, tail, kind, mats: matsOf(root) };
  }
  const makeMouse = (...a) => { const g = makeMouseG(...a); let r; while (!(r = g.next()).done); return r.value; };
  function poseMouse(m, t, o = {}) {
    const ph = o.ph || 0, blink = ((t + ph) % 3.1) < 0.1, run = o.run || 0, sc = o.scared || 0;
    m.eyes.forEach((e) => { e.scale.set(1 + sc * 0.12, blink ? 0.15 : 1 + sc * 0.18, 1); });
    m.brows.forEach((b, k) => { b.rotation.y = o.angry ? (k ? -0.6 : 0.6) : o.sad || sc ? (k ? 0.45 : -0.45) : 0; b.position.y = o.angry ? 0.035 : 0.045 + sc * 0.006; });
    m.mouth.rotation.z = o.angry || o.sad || sc ? 0 : Math.PI; m.mouth.position.y = o.angry || o.sad || sc ? -0.034 : -0.03;
    const back = o.earsBack || 0;
    m.ears.forEach((e, k) => { const sg = e.userData.k; e.rotation.set(sg * (0.5 + (o.sad ? 0.35 : 0) - back * 0.35), -0.32 * sg, Math.sin(t * 2.3 + k * 2 + ph) * 0.1 + back * 1.25 + sc * 0.35); });
    m.body.position.y = run ? Math.abs(Math.sin(t * 18)) * 0.03 : Math.sin(t * 3 + ph) * 0.002;
    m.body.rotation.z = run ? -0.22 : (o.lean || 0);
    m.legs.forEach((l, k) => { l.rotation.z = run ? Math.sin(t * 18 + k * Math.PI) * 0.8 : 0; });
    m.arms.forEach((a, k) => {
      const sg = k ? 1 : -1; let rz = 0.2, rx = -sg * 0.2;
      if (run) rz = Math.sin(t * 18 + k * Math.PI) * 0.7;
      if (o.cheer || (o.wave && k)) { rz = 0.35; rx = -sg * (2.45 + Math.sin(t * 11 + k * Math.PI * (o.cheer ? 1 : 0)) * 0.35); }
      if (o.armsUp) { rz = 0.5; rx = -sg * 2.75; }
      if (o.cover) { rz = 2.05; rx = sg * 0.55; } // Pfoten vor den Mund: erschrocken
      if (o.fists) { rz = 1.0 + Math.sin(t * 16 + k * Math.PI) * 0.25; rx = -sg * 0.5; }
      if (o.hold) { rz = 1.35; rx = -sg * 0.75; } // am Lukenrand festhalten
      a.rotation.set(rx, 0, rz);
    });
    m.head.rotation.set(o.tilt || 0, o.lookY || 0, (o.nod ? Math.sin(t * 8) * 0.15 : 0) + (o.lookUp || 0));
    m.tail.rotation.y = Math.sin(t * 2.1 + ph) * 0.18 + (run ? Math.sin(t * 18) * 0.2 : 0);
    m.body.scale.setScalar(1);
  }

  // ================= Baron Krawall =================
  function makeBaron() {
    const g = new T.Group(), skin = fur(0xf2c4a0, { rep: 3, bump: 0.35 }), uni = mat(0x3b2a5a, 0.75), gold = mat(0xe0b040, 0.25, 0.9), black = mat(0x1a1418, 0.45), red = mat(0xb02a3a, 0.6), white = mat(0xfbf7ee, 0.4), glove = mat(0xf4efe2, 0.6);
    uni.bumpMap = C3.furTex(); uni.bumpScale = 0.4;
    mesh(lathe([[0.0, -0.08], [0.15, -0.07], [0.172, 0.05], [0.165, 0.17], [0.13, 0.27], [0.075, 0.3], [0.0, 0.305]], 36), uni, g);
    mesh(new T.TorusGeometry(0.17, 0.016, 8, 36), black, g, 0, 0.035, 0).rotation.x = Math.PI / 2; // Gürtel
    mesh(rbox(0.02, 0.05, 0.06, 0.008), gold, g, 0.176, 0.035, 0);
    const sash = mesh(new T.TorusGeometry(0.176, 0.02, 8, 36), red, g, 0, 0.14, 0, 1, 1, 0.5); sash.rotation.set(Math.PI / 2 - 0.65, 0.35, 0); // Schärpe
    for (let i = 0; i < 4; i++) mesh(SPH_LO, gold, g, 0.165 - i * 0.008, 0.075 + i * 0.055, -0.03, 0.014, 0.014, 0.014);
    for (const [dz, c] of [[0.055, 0xe0b040], [0.095, 0xd8d8e0]]) { mesh(CYL, mat(c, 0.25, 0.9), g, 0.158, 0.165, dz, 0.02, 0.008, 0.02).rotation.z = Math.PI / 2; mesh(BOX, red, g, 0.156, 0.2, dz, 0.006, 0.04, 0.022); } // Orden
    mesh(CYL, red, g, 0, 0.295, 0, 0.085, 0.045, 0.085); // Stehkragen
    for (const k of [-1, 1]) { const ep = mesh(SPH, gold, g, 0, 0.262, 0.128 * k, 0.07, 0.022, 0.058); ep.rotation.x = 0.35 * k; } // Schulterstücke
    const head = new T.Group(); g.add(head); head.position.set(0, 0.42, 0);
    mesh(SPH, skin, head, 0, 0, 0, 0.158, 0.168, 0.15);
    mesh(SPH, skin, head, 0.04, -0.1, 0, 0.12, 0.085, 0.125); // Doppelkinn
    mesh(SPH, fur(0xe8a080, { plain: true }), head, 0.156, -0.005, 0, 0.055, 0.05, 0.052); // Knollennase
    for (const k of [-1, 1]) {
      mesh(SPH, skin, head, -0.01, 0.0, 0.15 * k, 0.03, 0.045, 0.022); // Ohr
      mesh(SPH, white, head, 0.118, 0.055, 0.06 * k, 0.03, 0.033, 0.024);
      mesh(SPH, shiny(0x120c10), head, 0.138, 0.052, 0.062 * k, 0.014, 0.016, 0.012);
      const br = mesh(cap(0.014, 0.06), black, head, 0.135, 0.105, 0.06 * k); br.rotation.set(Math.PI / 2, 0, 0); br.rotation.y = 0.0; br.rotation.z = 0; br.rotation.x = Math.PI / 2 + 0.45 * k;
      // gezwirbelter Schnurrbart
      mesh(tube([[0.165, -0.06, 0.005 * k], [0.168, -0.078, 0.06 * k], [0.15, -0.07, 0.125 * k], [0.13, -0.03, 0.165 * k], [0.125, 0.0, 0.15 * k]], 0.024, { seg: 24, taper: 0.15 }), black, head);
    }
    const mono = mesh(new T.TorusGeometry(0.042, 0.006, 8, 28), gold, head, 0.143, 0.052, 0.062); mono.rotation.y = Math.PI / 2 - 0.4;
    mesh(tube([[0.13, 0.012, 0.085], [0.11, -0.1, 0.12], [0.09, -0.2, 0.1]], 0.003, { seg: 12 }), gold, head).castShadow = false; // Kettchen
    const mouth = mesh(SPH, mat(0x4a1218, 0.5), head, 0.128, -0.105, 0, 0.036, 0.02, 0.062);
    const teeth = mesh(rbox(0.012, 0.016, 0.08, 0.004), white, head, 0.15, -0.092, 0);
    const helm = new T.Group(); head.add(helm); helm.position.y = 0.078;
    mesh(HEMI, black, helm, 0, 0.02, 0, 0.172, 0.155, 0.164);
    mesh(new T.TorusGeometry(1, 0.06, 8, 40), gold, helm, 0, 0.022, 0, 0.172, 0.164, 0.2).rotation.x = Math.PI / 2;
    mesh(CYL, black, helm, 0.07, 0.014, 0, 0.135, 0.01, 0.13); // Schirm
    mesh(CYL, gold, helm, 0, 0.18, 0, 0.04, 0.02, 0.04); mesh(CONE, gold, helm, 0, 0.26, 0, 0.026, 0.15, 0.026); // Spitze
    const crest = mesh(CYL, gold, helm, 0.162, 0.075, 0, 0.045, 0.012, 0.05); crest.rotation.z = Math.PI / 2 - 0.35; // Wappenschild
    const arms = [];
    for (const k of [-1, 1]) { const arm = new T.Group(); g.add(arm); arm.position.set(0.0, 0.25, 0.168 * k);
      mesh(cap(0.043, 0.17), uni, arm, 0, -0.1, 0); mesh(CYL, gold, arm, 0, -0.19, 0, 0.047, 0.02, 0.047); mesh(SPH, glove, arm, 0, -0.238, 0, 0.053, 0.053, 0.053); arms.push(arm); }
    arms[0].rotation.set(0.3, 0, 0.75); // liegt lässig auf dem Lukenrand
    return { g, head, mouth, teeth, arm: arms[1], arm2: arms[0] };
  }
  // lachen / reden / Arm
  function poseBaron(b, t, o = {}) {
    const laugh = o.laugh || 0, talk = o.talk || 0, w = Math.abs(Math.sin(t * 14));
    b.head.rotation.set(0, o.lookY || 0, laugh ? Math.sin(t * 14) * 0.12 * laugh + 0.12 * laugh : 0);
    b.head.position.y = 0.42 + w * 0.03 * laugh;
    b.mouth.scale.y = 0.006 + laugh * (0.02 + w * 0.04) + talk * Math.abs(Math.sin(t * 9)) * 0.03;
    b.teeth.visible = laugh > 0.3 || talk > 0.3;
    b.arm.rotation.set(o.armX == null ? (laugh ? -1.15 : -0.3) : o.armX, 0, o.armZ != null ? o.armZ : laugh ? 2.35 + Math.sin(t * 10) * 0.35 : 0.75);
    b.g.rotation.z = laugh ? Math.sin(t * 14) * 0.02 : 0;
    b.arm2.rotation.set(0.3, 0, 0.75);
  }

  Object.assign(C3, { makeDeer, poseDeer, deerGait, deerLids, makeMouse, makeMouseG, poseMouse, makeBaron, poseBaron, stick });
})();
