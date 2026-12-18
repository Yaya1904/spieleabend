/* Blechpanzer – gefangene Waldtiere (Nebenmissionen) und ihr Tierlager.
   Alle Tiere sind von oben gezeichnet, Blick nach rechts (+x); Einheit = Körperlänge s in Pixeln. */
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  function ell(c, x, y, rx, ry, rot, fill, stroke, lw) {
    c.beginPath(); c.ellipse(x, y, Math.max(0.0001, rx), Math.max(0.0001, ry), rot || 0, 0, TAU);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 0.02; c.stroke(); }
  }
  // Augen: offen mit Glanzpunkt, oder zugekniffen (verletzt / schläft)
  function eyes(c, x, dy, r, shut) {
    for (const sg of [-1, 1]) {
      if (shut) { c.strokeStyle = '#1c1512'; c.lineWidth = r * 0.7; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - r, sg * dy - sg * r * 0.5); c.lineTo(x + r * 0.2, sg * dy); c.lineTo(x - r, sg * dy + sg * r * 0.5); c.stroke(); }
      else { ell(c, x, sg * dy, r, r, 0, '#1c1512'); ell(c, x + r * 0.35, sg * dy - r * 0.3, r * 0.36, r * 0.36, 0, '#ffffff'); }
    }
  }
  function paws(c, list, col, out) { for (const [x, y, rx, ry, rot] of list) for (const sg of [-1, 1]) ell(c, x, sg * y, rx, ry, sg * (rot || 0), col, out, 0.018); }
  // weicher Glanz auf dem Rücken
  function sheen(c, x, y, rx, ry, a) { const g = c.createRadialGradient(x + rx * 0.2, y - ry * 0.3, 0, x, y, Math.max(rx, ry)); g.addColorStop(0, 'rgba(255,255,255,' + (a || 0.22) + ')'); g.addColorStop(1, 'rgba(255,255,255,0)'); ell(c, x, y, rx, ry, 0, g); }
  function bandage(c, x, ry) { // weißer Verband quer über dem Rücken, mit kleinem Pflasterkreuz
    c.save(); c.beginPath(); c.ellipse(x, 0, 0.1, ry * 1.02, 0, 0, TAU); c.clip();
    c.fillStyle = '#f6f1e6'; c.fillRect(x - 0.1, -ry - 0.02, 0.2, ry * 2 + 0.04);
    c.strokeStyle = 'rgba(150,140,120,.55)'; c.lineWidth = 0.012; for (let k = -3; k <= 3; k++) { c.beginPath(); c.moveTo(x - 0.1, k * ry * 0.3 - 0.03); c.lineTo(x + 0.1, k * ry * 0.3 + 0.03); c.stroke(); }
    c.restore();
    c.fillStyle = '#e0525a'; c.fillRect(x - 0.045, -0.014, 0.09, 0.028); c.fillRect(x - 0.014, -0.045, 0.028, 0.09);
  }

  const DRAW = {
    hare(c, t, o) {
      const O = '#5d4226', F = '#b98f62', F2 = '#d4b58c', br = 1 + Math.sin(t * 3) * 0.02;
      paws(c, [[-0.3, 0.2, 0.17, 0.065, -0.25]], F2, O); // lange Hinterläufe
      ell(c, -0.42, 0, 0.1, 0.1, 0, '#fffaf0', '#cdbfa6', 0.018); // Blume
      ell(c, -0.05, 0, 0.36, 0.24 * br, 0, F, O, 0.024); ell(c, -0.1, 0, 0.22, 0.12, 0, F2); sheen(c, -0.05, 0, 0.34, 0.22);
      if (o.bandage) bandage(c, -0.08, 0.24);
      paws(c, [[0.2, 0.2, 0.08, 0.05, 0.3]], F2, O);
      const tw = Math.sin(t * 2.3) > 0.93 ? 0.25 : 0; // Ohrenzucken
      for (const sg of [-1, 1]) { c.save(); c.translate(0.26, sg * 0.09); c.rotate(Math.PI - sg * (0.35 + (sg > 0 ? tw : 0))); ell(c, 0.2, 0, 0.21, 0.062, 0, F, O, 0.022); ell(c, 0.21, 0, 0.15, 0.03, 0, '#eab5b0'); c.restore(); }
      ell(c, 0.32, 0, 0.17, 0.155, 0, F, O, 0.024); ell(c, 0.42, 0, 0.08, 0.09, 0, F2);
      eyes(c, 0.37, 0.105, 0.03, o.shut); ell(c, 0.485, 0, 0.026, 0.022, 0, '#e58c93');
      c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 0.008; for (const sg of [-1, 1]) for (const k of [0.5, 0.9]) { c.beginPath(); c.moveTo(0.46, sg * 0.03); c.lineTo(0.56, sg * (0.06 + k * 0.08)); c.stroke(); }
    },
    marmot(c, t, o) {
      const O = '#4a3a28', F = '#96805e', F2 = '#c4ad86', D = '#6d5a40', br = 1 + Math.sin(t * 2.4) * 0.025;
      ell(c, -0.44, Math.sin(t * 2) * 0.02, 0.13, 0.07, 0, D, O, 0.02);
      paws(c, [[-0.24, 0.26, 0.09, 0.06, -0.3], [0.2, 0.25, 0.075, 0.05, 0.3]], D, O);
      ell(c, -0.04, 0, 0.37, 0.3 * br, 0, F, O, 0.024); ell(c, -0.12, 0, 0.25, 0.19, 0, D); ell(c, -0.1, 0, 0.17, 0.11, 0, F); sheen(c, -0.04, 0, 0.35, 0.28, 0.18);
      if (o.bandage) bandage(c, -0.06, 0.3);
      for (const sg of [-1, 1]) ell(c, 0.25, sg * 0.165, 0.05, 0.05, 0, D, O, 0.018);
      ell(c, 0.33, 0, 0.19, 0.175, 0, F, O, 0.024); ell(c, 0.44, 0, 0.09, 0.1, 0, F2);
      eyes(c, 0.37, 0.1, 0.028, o.shut); ell(c, 0.52, 0, 0.03, 0.026, 0, '#2a1d14');
      c.fillStyle = '#fff'; c.fillRect(0.5, -0.012, 0.035, 0.024); c.strokeStyle = '#2a1d14'; c.lineWidth = 0.006; c.strokeRect(0.5, -0.012, 0.035, 0.024); ell(c, 0.52, 0, 0.03, 0.02, 0, '#2a1d14');
    },
    hedgehog(c, t, o) {
      const O = '#3a2a1e', F = '#dcbc90', S1 = '#5c4635', S2 = '#8a6f52', S3 = '#d8c3a0';
      paws(c, [[-0.2, 0.25, 0.06, 0.045, -0.3], [0.22, 0.2, 0.055, 0.04, 0.3]], F, O);
      ell(c, 0.38, 0, 0.17, 0.125, 0, F, O, 0.022); // spitzes Gesicht
      for (const sg of [-1, 1]) ell(c, 0.27, sg * 0.125, 0.045, 0.04, 0, '#c79f74', O, 0.016);
      // Stachelkleid: Kranz aus Stacheln, nach hinten gekämmt
      ell(c, -0.06, 0, 0.36, 0.3, 0, S1, O, 0.024);
      const q = Math.sin(t * 5) * (o.shut ? 0.035 : 0.012);
      for (let ring = 0; ring < 4; ring++) {
        const n = 22 - ring * 4, rr = 1 - ring * 0.24;
        for (let k = 0; k < n; k++) {
          const a = (k + (ring % 2) * 0.5) / n * TAU, bx = -0.06 + Math.cos(a) * 0.34 * rr, by = Math.sin(a) * 0.28 * rr;
          if (ring === 0 && Math.cos(a) > 0.82) continue; // vorn kein Stachel über dem Gesicht
          const ox = Math.cos(a) * 0.55 - 0.75, oy = Math.sin(a) * 0.8, ol = Math.hypot(ox, oy) || 1, L = 0.1 + (ring === 0 ? 0.035 : 0) + q;
          const ex = bx + ox / ol * L, ey = by + oy / ol * L;
          c.strokeStyle = ring === 0 ? '#4a372a' : ring % 2 ? S2 : S1; c.lineWidth = 0.03; c.lineCap = 'round'; c.beginPath(); c.moveTo(bx, by); c.lineTo(ex, ey); c.stroke();
          c.strokeStyle = S3; c.lineWidth = 0.016; c.beginPath(); c.moveTo(bx + (ex - bx) * 0.6, by + (ey - by) * 0.6); c.lineTo(ex, ey); c.stroke();
        }
      }
      if (o.bandage) bandage(c, -0.04, 0.29);
      eyes(c, 0.4, 0.07, 0.024, o.shut); ell(c, 0.545, 0, 0.032, 0.03, 0, '#1c1512'); ell(c, 0.555, -0.01, 0.01, 0.01, 0, 'rgba(255,255,255,.8)');
    },
    raccoon(c, t, o) {
      const O = '#2c2c33', F = '#8e8f96', F2 = '#c3c4ca', D = '#34343c', br = 1 + Math.sin(t * 2.6) * 0.02, wag = Math.sin(t * 2.2) * 0.25;
      c.save(); c.translate(-0.36, 0); c.rotate(wag); // Ringelschwanz
      for (let k = 6; k >= 0; k--) ell(c, -0.07 * k - 0.02, Math.sin(k * 0.5) * 0.03, 0.075 - k * 0.003, 0.085 - k * 0.006, 0, k % 2 ? F2 : D, O, 0.014);
      c.restore();
      paws(c, [[-0.24, 0.22, 0.085, 0.055, -0.3], [0.2, 0.22, 0.075, 0.05, 0.3]], D, O);
      ell(c, -0.04, 0, 0.36, 0.25 * br, 0, F, O, 0.024); ell(c, -0.1, 0, 0.24, 0.1, 0, '#74757c'); sheen(c, -0.04, 0, 0.34, 0.23, 0.2);
      if (o.bandage) bandage(c, -0.06, 0.25);
      for (const sg of [-1, 1]) { ell(c, 0.25, sg * 0.15, 0.062, 0.062, 0, F2, O, 0.018); ell(c, 0.25, sg * 0.15, 0.03, 0.03, 0, D); }
      ell(c, 0.32, 0, 0.18, 0.17, 0, F, O, 0.024);
      for (const sg of [-1, 1]) ell(c, 0.38, sg * 0.09, 0.07, 0.062, sg * 0.5, D); // Maske
      ell(c, 0.46, 0, 0.075, 0.07, 0, '#f1f1f4'); ell(c, 0.3, 0, 0.05, 0.03, 0, F2);
      for (const sg of [-1, 1]) if (o.shut) { c.strokeStyle = '#fff'; c.lineWidth = 0.014; c.beginPath(); c.moveTo(0.36, sg * 0.09); c.lineTo(0.41, sg * 0.09); c.stroke(); } else { ell(c, 0.385, sg * 0.09, 0.024, 0.024, 0, '#fff'); ell(c, 0.39, sg * 0.09, 0.014, 0.014, 0, '#111'); }
      ell(c, 0.525, 0, 0.028, 0.026, 0, '#17171b');
    },
    beaver(c, t, o) {
      const O = '#3a2414', F = '#84593a', F2 = '#b98c62', D = '#5c3d26', br = 1 + Math.sin(t * 2.2) * 0.02, sl = Math.sin(t * 3) > 0.9 ? 0.12 : 0;
      c.save(); c.translate(-0.36, 0); c.rotate(sl); // Kelle
      ell(c, -0.26, 0, 0.26, 0.145, 0, '#40332c', O, 0.022);
      c.save(); c.beginPath(); c.ellipse(-0.26, 0, 0.25, 0.135, 0, 0, TAU); c.clip(); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 0.012;
      for (let k = -6; k <= 6; k++) { c.beginPath(); c.moveTo(-0.55 + k * 0.07, -0.16); c.lineTo(-0.39 + k * 0.07, 0.16); c.stroke(); c.beginPath(); c.moveTo(-0.39 + k * 0.07, -0.16); c.lineTo(-0.55 + k * 0.07, 0.16); c.stroke(); }
      c.restore(); c.restore();
      paws(c, [[-0.26, 0.26, 0.11, 0.07, -0.35], [0.2, 0.24, 0.07, 0.05, 0.3]], D, O);
      ell(c, -0.03, 0, 0.38, 0.29 * br, 0, F, O, 0.024); ell(c, -0.1, 0, 0.25, 0.15, 0, D); ell(c, -0.1, 0, 0.16, 0.08, 0, F); sheen(c, -0.03, 0, 0.36, 0.27, 0.2);
      if (o.bandage) bandage(c, -0.05, 0.29);
      for (const sg of [-1, 1]) ell(c, 0.26, sg * 0.155, 0.045, 0.045, 0, D, O, 0.018);
      ell(c, 0.34, 0, 0.185, 0.17, 0, F, O, 0.024); ell(c, 0.45, 0, 0.09, 0.105, 0, F2);
      c.fillStyle = '#f39a2e'; c.strokeStyle = '#8a5210'; c.lineWidth = 0.008; for (const sg of [-1, 0]) { c.fillRect(0.515, sg * 0.03 + 0.002, 0.045, 0.026); c.strokeRect(0.515, sg * 0.03 + 0.002, 0.045, 0.026); }
      eyes(c, 0.37, 0.1, 0.026, o.shut); ell(c, 0.5, 0, 0.034, 0.03, 0, '#2a1a10');
    },
    squirrel(c, t, o) {
      const O = '#5a2a10', F = '#c9652b', F2 = '#f0a760', br = 1 + Math.sin(t * 4) * 0.02, wag = Math.sin(t * 3.1) * 0.18;
      c.save(); c.translate(-0.26, 0); c.rotate(wag); // buschiger Schweif, in großem Bogen
      c.beginPath(); c.moveTo(0, -0.06); c.bezierCurveTo(-0.3, -0.32, -0.72, -0.16, -0.62, 0.12); c.bezierCurveTo(-0.56, 0.3, -0.3, 0.3, -0.22, 0.16); c.bezierCurveTo(-0.3, 0.14, -0.4, 0.1, -0.36, 0); c.bezierCurveTo(-0.3, -0.08, -0.1, 0.02, 0, 0.06); c.closePath();
      c.fillStyle = '#d9772f'; c.fill(); c.strokeStyle = O; c.lineWidth = 0.024; c.lineJoin = 'round'; c.stroke();
      c.strokeStyle = F2; c.lineWidth = 0.05; c.lineCap = 'round'; c.beginPath(); c.moveTo(-0.1, -0.06); c.bezierCurveTo(-0.32, -0.22, -0.6, -0.1, -0.53, 0.1); c.stroke();
      c.strokeStyle = 'rgba(90,42,16,.45)'; c.lineWidth = 0.012; for (let k = 0; k < 7; k++) { const a = -0.6 - k * 0.42; c.beginPath(); c.moveTo(-0.36 + Math.cos(a) * 0.2, -0.02 + Math.sin(a) * 0.2); c.lineTo(-0.36 + Math.cos(a) * 0.29, -0.02 + Math.sin(a) * 0.27); c.stroke(); }
      c.restore();
      paws(c, [[-0.18, 0.17, 0.08, 0.045, -0.3], [0.17, 0.16, 0.06, 0.04, 0.3]], '#a84f1f', O);
      ell(c, -0.02, 0, 0.3, 0.19 * br, 0, F, O, 0.024); ell(c, -0.06, 0, 0.18, 0.08, 0, '#b0551f'); sheen(c, -0.02, 0, 0.28, 0.17, 0.24);
      if (o.bandage) bandage(c, -0.04, 0.19);
      c.fillStyle = F; c.strokeStyle = O; c.lineWidth = 0.02; for (const sg of [-1, 1]) { c.beginPath(); c.moveTo(0.2, sg * 0.08); c.lineTo(0.15, sg * 0.22); c.lineTo(0.3, sg * 0.13); c.closePath(); c.fill(); c.stroke(); } // Pinselohren
      ell(c, 0.29, 0, 0.155, 0.14, 0, F, O, 0.024); ell(c, 0.38, 0, 0.075, 0.08, 0, '#f6d9b4');
      eyes(c, 0.33, 0.09, 0.028, o.shut); ell(c, 0.445, 0, 0.022, 0.02, 0, '#2a1208');
    },
  };
  // Tier zeichnen. x,y = Mitte in Pixeln, s = Körperlänge in Pixeln, a = Blickrichtung.
  // o: { hop 0..1 (Sprunghöhe), shut (Augen zu), bandage, tremble, alpha, noShadow }
  function draw(c, kind, x, y, s, a, t, o) {
    o = o || {}; const fn = DRAW[kind]; if (!fn) return;
    const hop = o.hop || 0, jx = o.tremble ? Math.sin(t * 47) * s * 0.012 : 0;
    c.save(); if (o.alpha !== undefined) c.globalAlpha *= o.alpha;
    if (!o.noShadow) { c.fillStyle = 'rgba(0,0,0,' + (0.28 - hop * 0.12) + ')'; c.beginPath(); c.ellipse(x + s * 0.05 + hop * s * 0.12, y + s * 0.09 + hop * s * 0.3, s * 0.42 * (1 - hop * 0.2), s * 0.27 * (1 - hop * 0.2), a, 0, TAU); c.fill(); }
    c.translate(x + jx, y - hop * s * 0.22); c.rotate(a); const k = s * (1 + hop * 0.18); c.scale(k, k * (1 - hop * 0.04));
    c.lineJoin = 'round'; fn(c, t, o);
    c.restore();
  }

  // ---------- Tierlager: Lichtung mit Lagerfeuer, von oben gesehen ----------
  function rnd(seed) { let s = seed >>> 0; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) + 0x9e3779b9 | 0) >>> 0) / 4294967296; }
  function cheeseWedge(c, x, y, s, rot) {
    c.save(); c.translate(x, y); c.rotate(rot || 0);
    c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(s * 0.06, s * 0.1, s * 0.5, s * 0.34, 0, 0, TAU); c.fill();
    c.beginPath(); c.moveTo(-s * 0.5, s * 0.3); c.lineTo(s * 0.5, s * 0.3); c.lineTo(s * 0.5, -s * 0.05); c.quadraticCurveTo(s * 0.1, -s * 0.42, -s * 0.5, s * 0.3); c.closePath();
    c.fillStyle = '#ffd34d'; c.fill(); c.strokeStyle = '#9a6f16'; c.lineWidth = Math.max(1, s * 0.07); c.lineJoin = 'round'; c.stroke();
    c.fillStyle = '#e0a82a'; for (const [hx, hy, hr] of [[-0.05, 0.12, 0.08], [0.25, 0.05, 0.06], [0.2, 0.2, 0.04]]) { c.beginPath(); c.arc(hx * s, hy * s, hr * s, 0, TAU); c.fill(); }
    c.restore();
  }
  // list: [{ kind, name, rescued, bandage, fresh }] in fester Reihenfolge. k = Einblendung 0..1.
  function drawCamp(c, W, H, t, list) {
    const R = rnd(77), cx = W * 0.5, cy = H * 0.54, u = Math.min(W / 16, H / 6.4);
    // Waldboden
    const g = c.createRadialGradient(cx, cy, u * 0.5, cx, cy, W * 0.62); g.addColorStop(0, '#5f8a3c'); g.addColorStop(0.45, '#3f6a30'); g.addColorStop(1, '#1d3a22');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (let k = 0; k < 260; k++) { const x = R() * W, y = R() * H, l = (0.1 + R() * 0.12) * u; c.strokeStyle = R() < 0.5 ? 'rgba(150,200,100,.28)' : 'rgba(20,50,25,.3)'; c.lineWidth = Math.max(1, u * 0.025); c.beginPath(); c.moveTo(x, y); c.lineTo(x + (R() - 0.5) * l, y - l); c.stroke(); }
    // festgetretener Platz ums Feuer
    const gd = c.createRadialGradient(cx, cy, 0, cx, cy, u * 3.3); gd.addColorStop(0, 'rgba(120,96,62,.85)'); gd.addColorStop(0.7, 'rgba(110,92,58,.5)'); gd.addColorStop(1, 'rgba(110,92,58,0)');
    c.fillStyle = gd; c.beginPath(); c.ellipse(cx, cy, u * 4.4, u * 2.5, 0, 0, TAU); c.fill();
    // Blumen und Pilze am Rand
    for (let k = 0; k < 46; k++) {
      const x = R() * W, y = R() * H; if (Math.hypot((x - cx) / (u * 4.6), (y - cy) / (u * 2.7)) < 1) continue;
      if (R() < 0.3) { c.fillStyle = '#f3ead8'; c.beginPath(); c.ellipse(x, y + u * 0.05, u * 0.035, u * 0.06, 0, 0, TAU); c.fill(); c.fillStyle = '#d9483c'; c.beginPath(); c.arc(x, y, u * 0.09, 0, TAU); c.fill(); c.fillStyle = '#fff'; for (const [dx, dy] of [[-0.03, -0.02], [0.03, 0.01], [0, 0.04]]) { c.beginPath(); c.arc(x + dx * u, y + dy * u, u * 0.016, 0, TAU); c.fill(); } }
      else { const col = ['#ffe36e', '#ffffff', '#ff9ecb', '#b8a4ff'][Math.floor(R() * 4)]; c.fillStyle = col; for (let p = 0; p < 5; p++) { c.beginPath(); c.arc(x + Math.cos(p * 1.257) * u * 0.05, y + Math.sin(p * 1.257) * u * 0.05, u * 0.035, 0, TAU); c.fill(); } c.fillStyle = '#f0a020'; c.beginPath(); c.arc(x, y, u * 0.03, 0, TAU); c.fill(); }
    }
    // Büsche und Baumkronen am Bildrand
    for (let k = 0; k < 30; k++) {
      const side = k % 4, x = side < 2 ? R() * W : side === 2 ? R() * u * 0.9 : W - R() * u * 0.9, y = side === 0 ? R() * u * 0.6 : side === 1 ? H - R() * u * 0.5 : R() * H, r = (0.55 + R() * 0.6) * u;
      c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.arc(x + r * 0.12, y + r * 0.18, r, 0, TAU); c.fill();
      const gg = c.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r * 1.15); gg.addColorStop(0, '#4f9a45'); gg.addColorStop(1, '#1f5230'); c.fillStyle = gg;
      c.beginPath(); c.arc(x, y, r * 0.86, 0, Math.PI * 2); c.fill();
      for (let p = 0; p < 7; p++) { const a = p / 7 * Math.PI * 2 + k; c.beginPath(); c.arc(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.42, 0, Math.PI * 2); c.fill(); }
      c.fillStyle = 'rgba(190,235,140,.22)'; c.beginPath(); c.arc(x - r * 0.28, y - r * 0.3, r * 0.42, 0, TAU); c.fill();
    }
    // Baumstumpf mit dem Käsevorrat (wächst mit jedem befreiten Tier)
    const n = list.filter((a) => a.rescued).length, sx = cx + u * 5.6, sy = cy - u * 1.35;
    c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(sx + u * 0.1, sy + u * 0.16, u * 0.95, u * 0.8, 0, 0, TAU); c.fill();
    c.fillStyle = '#6b4a2b'; c.beginPath(); c.ellipse(sx, sy, u * 0.92, u * 0.78, 0, 0, TAU); c.fill();
    c.fillStyle = '#d9b680'; c.beginPath(); c.ellipse(sx, sy - u * 0.03, u * 0.78, u * 0.64, 0, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(120,84,44,.55)'; c.lineWidth = Math.max(1, u * 0.02); for (const k of [0.22, 0.42, 0.6]) { c.beginPath(); c.ellipse(sx, sy - u * 0.03, u * k, u * k * 0.82, 0, 0, TAU); c.stroke(); }
    for (let k = 0; k < n; k++) cheeseWedge(c, sx + [-0.3, 0.28, -0.02, -0.34, 0.3, 0][k] * u, sy + [-0.14, -0.2, 0.2, 0.24, 0.18, -0.38][k] * u, u * 0.44, [0.2, -0.5, 0.9, -0.2, 1.6, 0.4][k]);
    // Blätterzelte links
    for (const [tx, ty, rot, col] of [[cx - u * 6, cy - u * 1.5, 0.3, '#7a9a3c'], [cx - u * 6.4, cy + u * 1.4, -0.25, '#b9772f']]) {
      c.save(); c.translate(tx, ty); c.rotate(rot);
      c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(u * 0.1, u * 0.14, u * 1.0, u * 0.66, 0, 0, TAU); c.fill();
      c.fillStyle = col; c.beginPath(); c.moveTo(-u * 0.95, 0); c.quadraticCurveTo(0, -u * 0.75, u * 0.95, 0); c.quadraticCurveTo(0, u * 0.75, -u * 0.95, 0); c.fill();
      c.strokeStyle = 'rgba(40,50,20,.6)'; c.lineWidth = Math.max(1, u * 0.03); c.beginPath(); c.moveTo(-u * 0.95, 0); c.lineTo(u * 0.95, 0); c.stroke();
      for (let k = -3; k <= 3; k++) { c.beginPath(); c.moveTo(k * u * 0.24, 0); c.lineTo(k * u * 0.24 + u * 0.14, -u * 0.3 * (1 - Math.abs(k) / 4.5)); c.moveTo(k * u * 0.24, 0); c.lineTo(k * u * 0.24 + u * 0.14, u * 0.3 * (1 - Math.abs(k) / 4.5)); c.stroke(); }
      c.fillStyle = '#1a140e'; c.beginPath(); c.ellipse(u * 0.72, 0, u * 0.2, u * 0.24, 0, 0, TAU); c.fill();
      c.restore();
    }
    // Feuerstelle
    for (let k = 0; k < 11; k++) { const a = k / 11 * TAU, x = cx + Math.cos(a) * u * 0.62, y = cy + Math.sin(a) * u * 0.56; c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.arc(x + u * 0.03, y + u * 0.05, u * 0.15, 0, TAU); c.fill(); c.fillStyle = k % 2 ? '#8d8f94' : '#a7a9ad'; c.beginPath(); c.arc(x, y, u * 0.14, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.arc(x - u * 0.04, y - u * 0.05, u * 0.05, 0, TAU); c.fill(); }
    c.fillStyle = '#2a211b'; c.beginPath(); c.arc(cx, cy, u * 0.48, 0, TAU); c.fill();
    c.lineCap = 'round'; for (const a of [0.4, 1.45, 2.5]) { c.strokeStyle = '#4a2f1a'; c.lineWidth = u * 0.15; c.beginPath(); c.moveTo(cx - Math.cos(a) * u * 0.4, cy - Math.sin(a) * u * 0.4); c.lineTo(cx + Math.cos(a) * u * 0.4, cy + Math.sin(a) * u * 0.4); c.stroke(); c.strokeStyle = '#7a5230'; c.lineWidth = u * 0.06; c.stroke(); }
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 7; k++) { const ph = t * (5 + k) + k * 1.7, r = u * (0.2 + 0.12 * Math.sin(ph) + (k < 2 ? 0.14 : 0)), x = cx + Math.sin(ph * 0.7 + k) * u * 0.14, y = cy + Math.cos(ph * 0.9 + k * 2) * u * 0.12; const fg = c.createRadialGradient(x, y, 0, x, y, r); fg.addColorStop(0, 'rgba(255,240,170,.9)'); fg.addColorStop(0.45, 'rgba(255,150,40,.6)'); fg.addColorStop(1, 'rgba(255,80,10,0)'); c.fillStyle = fg; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
    for (let k = 0; k < 14; k++) { const life = ((t * 0.5 + k * 0.137) % 1), a = k * 2.4, x = cx + Math.cos(a) * u * (0.1 + life * 0.9) + Math.sin(t * 2 + k) * u * 0.05, y = cy + Math.sin(a) * u * (0.1 + life * 0.6) - life * u * 0.5; c.fillStyle = 'rgba(255,190,90,' + (1 - life) * 0.9 + ')'; c.beginPath(); c.arc(x, y, u * 0.03, 0, TAU); c.fill(); }
    const fl = 0.85 + 0.15 * Math.sin(t * 11) * Math.sin(t * 4.3), lg = c.createRadialGradient(cx, cy, 0, cx, cy, u * 4.6); lg.addColorStop(0, 'rgba(255,170,70,' + 0.3 * fl + ')'); lg.addColorStop(1, 'rgba(255,170,70,0)'); c.fillStyle = lg; c.fillRect(0, 0, W, H);
    c.restore();
    // die Tiere im Halbkreis ums Feuer; freie Plätze zeigen nur einen leeren Sitzstein
    const N = list.length; c.textAlign = 'center';
    list.forEach((an, i) => {
      const a = Math.PI * (0.06 + 0.88 * (i + 0.5) / N), px = cx - Math.cos(a) * u * 3.5, py = cy + (i % 2 ? 1 : -1) * u * (1.25 + 0.25 * Math.sin(a)) * 1.0 + u * 0.1;
      c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(px + u * 0.05, py + u * 0.1, u * 0.72, u * 0.56, 0, 0, TAU); c.fill();
      c.fillStyle = an.rescued ? '#8a6a44' : 'rgba(110,112,116,.55)'; c.beginPath(); c.ellipse(px, py, u * 0.7, u * 0.54, 0, 0, TAU); c.fill();
      c.fillStyle = an.rescued ? '#a98556' : 'rgba(150,152,156,.5)'; c.beginPath(); c.ellipse(px, py - u * 0.03, u * 0.6, u * 0.45, 0, 0, TAU); c.fill();
      const fs = Math.max(11, Math.round(u * 0.3));
      if (an.rescued) {
        const face = Math.atan2(cy - py, cx - px), hop = an.fresh ? Math.max(0, Math.sin(t * 5 + i)) * 0.7 : Math.max(0, Math.sin(t * 1.3 + i * 2.1)) ** 12 * 0.6;
        draw(c, an.kind, px, py - u * 0.04, u * 1.05, face + Math.sin(t * 0.8 + i) * 0.12, t + i * 1.3, { hop, bandage: an.bandage, shut: false });
        c.font = '800 ' + fs + 'px system-ui, sans-serif'; c.lineWidth = fs * 0.28; c.strokeStyle = 'rgba(20,30,16,.85)'; c.fillStyle = an.fresh ? '#ffe680' : '#fff6dc';
        const ly = py + (i % 2 ? 1 : -1) * u * 0.92 + fs * 0.35; c.strokeText(an.name, px, ly); c.fillText(an.name, px, ly);
      } else {
        c.font = '900 ' + Math.round(u * 0.5) + 'px system-ui, sans-serif'; c.fillStyle = 'rgba(255,255,255,.4)'; c.fillText('?', px, py + u * 0.15);
      }
    });
  }
  window.TANK_ANIMALS = { draw, drawCamp, cheeseWedge };
})();
