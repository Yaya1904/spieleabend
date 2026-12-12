// Blechpanzer – Zeichnen (Canvas 2D, Spielzeug-Look)
(function () {
  'use strict';
  const E = window.TankEngine;
  const { W, H, TANK_R } = E;
  const TAU = Math.PI * 2;

  const THEMES = {
    sand: {
      floor: '#e9d09a', speck: ['#d9bb7c', '#f3dfb0', '#cfae6c'], frame: '#a8693a', frameDark: '#7d4b27', frameLight: '#c98a52',
      blocks: ['#e5483f', '#3d86e6', '#f2c230', '#3fae5a'], crate: '#c99a5f', hole: '#4fa3e0', holeEdge: '#d8c08a', track: 'rgba(120,85,40,.22)', scorch: 'rgba(60,40,20,.5)', bg: '#3a2a1c',
    },
    rug: {
      floor: '#3c8f8c', speck: ['#367f7c', '#46a29e', '#2f7471'], frame: '#efe9dc', frameDark: '#c9c0ad', frameLight: '#ffffff', rug: true,
      blocks: ['#f28b82', '#8ab4f8', '#fdd663', '#a8dab5'], crate: '#c99a5f', hole: '#6cc0ef', holeEdge: '#2f7471', track: 'rgba(20,50,50,.25)', scorch: 'rgba(20,25,25,.5)', bg: '#20303a',
    },
    table: {
      floor: '#f4efe6', check: '#d84a4a', speck: ['#efe6d8', '#ffffff'], frame: '#6b4226', frameDark: '#4a2c18', frameLight: '#8a5a36',
      blocks: ['#c98d55', '#a8703f', '#ddb07a', '#8c5a2f'], crate: '#c99a5f', hole: '#6b4428', holeEdge: '#caa27a', track: 'rgba(90,40,30,.16)', scorch: 'rgba(40,25,15,.5)', bg: '#2b1d14',
    },
    snow: {
      floor: '#eef4fb', speck: ['#ffffff', '#dce8f5', '#e6eef8'], frame: '#8d97a6', frameDark: '#6b7482', frameLight: '#b4bcc8',
      blocks: ['#5b8dd6', '#d65b6e', '#5bb89a', '#9a7bd6'], crate: '#c99a5f', hole: '#7fb2dc', holeEdge: '#9fbfdc', snowCap: true, track: 'rgba(110,140,175,.35)', scorch: 'rgba(40,45,60,.45)', bg: '#1b2433',
    },
  };

  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    if (f > 0) { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; } else { r *= 1 + f; g *= 1 + f; b *= 1 + f; }
    return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')';
  }
  function hash(x, y) { let h = x * 374761393 + y * 668265263; h = (h ^ (h >> 13)) * 1274126177; return ((h ^ (h >> 16)) >>> 0) / 4294967296; }
  function rrect(c, x, y, w, h, r) {
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }

  class Renderer {
    constructor(canvas) {
      this.cv = canvas; this.ctx = canvas.getContext('2d');
      this.parts = []; this.shake = 0; this.flash = 0;
      this.floor = document.createElement('canvas');
      this.decal = document.createElement('canvas');
      this.blocks = document.createElement('canvas');
      this.stamps = new Map();
      this.aimLines = [];
      this.ts = 40;
    }
    resize(cssW, cssH) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.cv.style.width = cssW + 'px'; this.cv.style.height = cssH + 'px';
      this.cv.width = Math.round(cssW * dpr); this.cv.height = Math.round(cssH * dpr);
      this.dpr = dpr;
      // Spielfeld + Rahmen (0.55 Kacheln)
      this.ts = Math.min(this.cv.width / (W + 1.1), this.cv.height / (H + 1.1));
      this.ox = (this.cv.width - W * this.ts) / 2; this.oy = (this.cv.height - H * this.ts) / 2;
      if (this.game) this.buildStatic(true);
    }
    setGame(game, theme) {
      this.game = game; this.theme = THEMES[theme] || THEMES.sand; this.themeName = theme;
      this.parts = []; this.stamps = new Map();
      this.buildStatic(false);
    }
    buildStatic(keepDecal) {
      const ts = this.ts, th = this.theme;
      const fw = Math.round(W * ts), fh = Math.round(H * ts);
      // Boden
      const f = this.floor; f.width = fw; f.height = fh;
      const c = f.getContext('2d');
      c.fillStyle = th.floor; c.fillRect(0, 0, fw, fh);
      if (th.check) {
        c.fillStyle = th.check; c.globalAlpha = 0.85;
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ((x + y) % 2 === 0) c.fillRect(x * ts, y * ts, ts, ts);
        c.globalAlpha = 0.18; c.fillStyle = '#ffffff';
        for (let y = 0; y < H; y++) c.fillRect(0, y * ts + ts * 0.47, fw, ts * 0.06);
        for (let x = 0; x < W; x++) c.fillRect(x * ts + ts * 0.47, 0, ts * 0.06, fh);
        c.globalAlpha = 1;
      }
      const n = Math.round(W * H * 14);
      let seed = 12345;
      const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
      for (let i = 0; i < n; i++) {
        const x = rnd() * fw, y = rnd() * fh;
        c.fillStyle = th.speck[i % th.speck.length]; c.globalAlpha = th.check ? 0.25 : 0.55;
        const s = (0.02 + rnd() * 0.04) * ts;
        c.fillRect(x, y, s, s);
      }
      c.globalAlpha = 1;
      if (th.rug) {
        c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = ts * 0.12; c.setLineDash([ts * 0.3, ts * 0.2]);
        rrect(c, ts * 0.6, ts * 0.6, fw - ts * 1.2, fh - ts * 1.2, ts * 0.6); c.stroke();
        c.lineWidth = ts * 0.06; c.setLineDash([]);
        rrect(c, ts * 1.0, ts * 1.0, fw - ts * 2.0, fh - ts * 2.0, ts * 0.4); c.stroke();
        c.beginPath(); c.arc(fw / 2, fh / 2, ts * 2.2, 0, TAU); c.stroke();
      }
      if (th.snowCap) {
        for (let i = 0; i < 60; i++) {
          const x = rnd() * fw, y = rnd() * fh, r = (0.3 + rnd()) * ts;
          const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(200,220,245,.35)'); g.addColorStop(1, 'rgba(200,220,245,0)');
          c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
        }
      }
      // Pfützen gehören zum Boden
      const G = this.game;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (G.cell(x, y) === '~') this.drawHole(c, x, y);
      // Abziehbilder (Spuren, Brandflecken)
      if (!keepDecal || this.decal.width !== fw) { this.decal.width = fw; this.decal.height = fh; }
      this.buildBlocks();
    }
    drawHole(c, x, y) {
      const ts = this.ts, th = this.theme, G = this.game;
      const isH = (a, b) => G.cell(a, b) === '~';
      const pad = ts * 0.06;
      const x0 = x * ts + (isH(x - 1, y) ? 0 : pad), x1 = (x + 1) * ts - (isH(x + 1, y) ? 0 : pad);
      const y0 = y * ts + (isH(x, y - 1) ? 0 : pad), y1 = (y + 1) * ts - (isH(x, y + 1) ? 0 : pad);
      c.fillStyle = th.holeEdge; c.fillRect(x0 - pad * 0.5, y0 - pad * 0.5, x1 - x0 + pad, y1 - y0 + pad);
      const g = c.createLinearGradient(0, y0, 0, y1);
      g.addColorStop(0, shade(th.hole, -0.25)); g.addColorStop(1, shade(th.hole, 0.15));
      c.fillStyle = g; c.fillRect(x0, y0, x1 - x0, y1 - y0);
      if (!isH(x, y - 1)) { c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(x0, y0, x1 - x0, ts * 0.16); }
      if (!isH(x - 1, y)) { c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(x0, y0, ts * 0.1, y1 - y0); }
      if (th.snowCap) { c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = ts * 0.025; c.beginPath(); c.moveTo(x0 + ts * 0.3, y0 + ts * 0.5); c.lineTo(x0 + ts * 0.5, y0 + ts * 0.42); c.lineTo(x0 + ts * 0.62, y0 + ts * 0.7); c.stroke(); }
      c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = ts * 0.04;
      c.beginPath(); c.moveTo(x0 + ts * 0.2, y0 + ts * 0.3); c.lineTo(x0 + ts * 0.45, y0 + ts * 0.3); c.stroke();
      c.beginPath(); c.moveTo(x0 + ts * 0.5, y0 + ts * 0.62); c.lineTo(x0 + ts * 0.72, y0 + ts * 0.62); c.stroke();
    }
    buildBlocks() {
      const ts = this.ts, th = this.theme, G = this.game;
      const b = this.blocks; b.width = Math.round(W * ts); b.height = Math.round(H * ts + ts * 1.5);
      const c = b.getContext('2d');
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, b.width, b.height);
      c.translate(0, ts);
      const h = ts * 0.22; // Höhe der Seitenfläche
      // Schatten zuerst
      c.fillStyle = 'rgba(0,0,0,.22)';
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const k = G.cell(x, y); if (k !== '#' && k !== 'b') continue;
        c.fillRect(x * ts + ts * 0.18, y * ts + ts * 0.12 + h, ts, ts * 0.98);
      }
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const k = G.cell(x, y);
        const px = x * ts, py = y * ts - h + h; // Oberseite um h nach oben versetzt (über offset im Canvas)
        if (k === '#') {
          const col = th.blocks[Math.floor(hash(x * 7 + 3, y * 13 + 5) * th.blocks.length)];
          // Seite
          c.fillStyle = shade(col, -0.35); c.fillRect(px, py + ts - h, ts, h + 1);
          // Oberseite
          const g = c.createLinearGradient(px, py - h, px, py + ts - h);
          g.addColorStop(0, shade(col, 0.18)); g.addColorStop(1, col);
          c.fillStyle = g; c.fillRect(px, py - h, ts, ts);
          c.strokeStyle = shade(col, -0.2); c.lineWidth = Math.max(1, ts * 0.03);
          c.strokeRect(px + ts * 0.08, py - h + ts * 0.08, ts * 0.84, ts * 0.84);
          c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(px, py - h, ts, ts * 0.06);
          // Maserung
          c.strokeStyle = 'rgba(0,0,0,.08)'; c.lineWidth = 1;
          for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(px + ts * 0.12, py - h + ts * (i * 0.22 + hash(x, y + i) * 0.05)); c.lineTo(px + ts * 0.88, py - h + ts * (i * 0.22 + hash(y, x + i) * 0.05)); c.stroke(); }
          if (th.snowCap) {
            c.fillStyle = 'rgba(255,255,255,.95)';
            rrect(c, px - ts * 0.02, py - h - ts * 0.04, ts * 1.04, ts * 0.34, ts * 0.14); c.fill();
          }
        } else if (k === 'b') {
          const col = th.crate;
          c.fillStyle = shade(col, -0.3); c.fillRect(px + ts * 0.03, py + ts - h, ts * 0.94, h);
          c.fillStyle = col; c.fillRect(px + ts * 0.03, py - h, ts * 0.94, ts);
          c.fillStyle = shade(col, -0.12); c.fillRect(px + ts * 0.03, py - h + ts * 0.47, ts * 0.94, ts * 0.06);
          c.fillStyle = 'rgba(230,220,190,.75)'; c.fillRect(px + ts * 0.42, py - h, ts * 0.16, ts);
          c.strokeStyle = shade(col, -0.25); c.lineWidth = Math.max(1, ts * 0.025); c.strokeRect(px + ts * 0.03, py - h, ts * 0.94, ts);
          // kleiner Pfeil-Aufdruck
          c.fillStyle = 'rgba(90,60,30,.45)'; c.beginPath();
          c.moveTo(px + ts * 0.18, py - h + ts * 0.3); c.lineTo(px + ts * 0.26, py - h + ts * 0.18); c.lineTo(px + ts * 0.34, py - h + ts * 0.3); c.fill();
        }
      }
    }
    // ---------- Partikel ----------
    burst(x, y, n, o) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * TAU, s = (o.speed || 2) * (0.3 + Math.random());
        this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: (o.life || 0.6) * (0.6 + Math.random() * 0.8), t: 0, size: (o.size || 0.15) * (0.6 + Math.random() * 0.8), color: o.colors ? o.colors[(Math.random() * o.colors.length) | 0] : o.color, drag: o.drag ?? 3, grow: o.grow || 0, kind: o.kind || 'dot', z: o.z || 0 });
      }
    }
    stampScorch(x, y, r, color) {
      const c = this.decal.getContext('2d'), ts = this.ts;
      const g = c.createRadialGradient(x * ts, y * ts, 0, x * ts, y * ts, r * ts);
      g.addColorStop(0, this.theme.scorch); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.beginPath(); c.arc(x * ts, y * ts, r * ts, 0, TAU); c.fill();
      if (color) {
        for (let i = 0; i < 7; i++) {
          const a = Math.random() * TAU, d = Math.random() * r * 0.8 * ts;
          c.fillStyle = shade(color, -0.2 - Math.random() * 0.3);
          c.save(); c.translate(x * ts + Math.cos(a) * d, y * ts + Math.sin(a) * d); c.rotate(Math.random() * TAU);
          c.fillRect(-ts * 0.06, -ts * 0.04, ts * 0.12, ts * 0.08); c.restore();
        }
      }
    }
    onEvents(evs) {
      for (const ev of evs) {
        switch (ev.e) {
          case 'shot':
            this.burst(ev.x, ev.y, ev.rocket ? 8 : 5, { color: 'rgba(240,240,240,.8)', speed: 1.2, life: 0.35, size: 0.1, grow: 0.4 });
            break;
          case 'bounce':
            this.burst(ev.x, ev.y, 6, { colors: ['#fff6c2', '#ffd36b'], speed: 3, life: 0.25, size: 0.06 });
            break;
          case 'fizzle': case 'clash':
            this.burst(ev.x, ev.y, 10, { colors: ['#ffffff', '#ffd36b', '#bbbbbb'], speed: 2.4, life: 0.35, size: 0.08 });
            break;
          case 'boom':
            this.burst(ev.x, ev.y, 26, { colors: ['#ffef9a', '#ffb347', '#ff6b3d', '#e0e0e0'], speed: 3.6, life: 0.7, size: 0.2, grow: 0.6 });
            this.burst(ev.x, ev.y, 16, { colors: ['rgba(70,70,70,.7)', 'rgba(110,110,110,.6)'], speed: 1.2, life: 1.4, size: 0.3, grow: 0.8, drag: 1.5 });
            this.burst(ev.x, ev.y, 10, { color: ev.color, speed: 4, life: 0.9, size: 0.1, kind: 'chunk' });
            this.stampScorch(ev.x, ev.y, 0.75, ev.color);
            this.shake = Math.max(this.shake, 0.18); this.flash = 0.25;
            break;
          case 'blast':
            this.burst(ev.x, ev.y, 40, { colors: ['#fff3b0', '#ffc04d', '#ff7a33', '#ff4d2e'], speed: 5, life: 0.6, size: 0.26, grow: 0.8 });
            this.burst(ev.x, ev.y, 22, { colors: ['rgba(80,80,80,.6)', 'rgba(130,120,110,.5)'], speed: 1.8, life: 1.6, size: 0.4, grow: 1, drag: 1.4 });
            this.parts.push({ x: ev.x, y: ev.y, vx: 0, vy: 0, life: 0.35, t: 0, size: ev.r, kind: 'ring', color: '#fff2c0', drag: 0, grow: 0 });
            this.stampScorch(ev.x, ev.y, ev.r * 0.9);
            this.shake = Math.max(this.shake, 0.3);
            break;
          case 'crate':
            this.burst(ev.x, ev.y, 14, { colors: ['#c99a5f', '#b07f45', '#e0c08a'], speed: 3, life: 0.9, size: 0.12, kind: 'chunk' });
            this.buildBlocks();
            break;
          case 'mine':
            this.burst(ev.x, ev.y, 6, { colors: this.theme.speck, speed: 1, life: 0.5, size: 0.08 });
            break;
        }
      }
    }
    // ---------- Panzer ----------
    drawTank(c, t, alpha) {
      const ts = this.ts;
      c.save();
      c.globalAlpha = alpha;
      c.translate(t.x * ts, t.y * ts);
      // Schatten
      c.fillStyle = 'rgba(0,0,0,.25)';
      c.beginPath(); c.ellipse(ts * 0.07, ts * 0.1, ts * 0.44, ts * 0.38, t.a, 0, TAU); c.fill();
      c.rotate(t.a);
      const L = 0.8 * ts, Wd = 0.66 * ts;
      // Ketten
      const tread = '#2a2a2e';
      c.fillStyle = tread;
      rrect(c, -L / 2, -Wd / 2, L, Wd * 0.26, ts * 0.06); c.fill();
      rrect(c, -L / 2, Wd / 2 - Wd * 0.26, L, Wd * 0.26, ts * 0.06); c.fill();
      c.strokeStyle = '#55555c'; c.lineWidth = Math.max(1, ts * 0.025);
      const off = ((t.odo || 0) * ts * 1.4) % (ts * 0.13);
      for (let x = -L / 2 + off; x < L / 2; x += ts * 0.13) {
        c.beginPath(); c.moveTo(x, -Wd / 2 + 1); c.lineTo(x, -Wd / 2 + Wd * 0.26 - 1); c.stroke();
        c.beginPath(); c.moveTo(x, Wd / 2 - 1); c.lineTo(x, Wd / 2 - Wd * 0.26 + 1); c.stroke();
      }
      // Wanne
      const col = t.color;
      const g = c.createLinearGradient(0, -Wd * 0.4, 0, Wd * 0.4);
      g.addColorStop(0, shade(col, 0.28)); g.addColorStop(0.5, col); g.addColorStop(1, shade(col, -0.25));
      c.fillStyle = g;
      rrect(c, -L * 0.46, -Wd * 0.36, L * 0.92, Wd * 0.72, ts * 0.1); c.fill();
      c.strokeStyle = shade(col, -0.45); c.lineWidth = Math.max(1, ts * 0.03); c.stroke();
      // Nieten
      c.fillStyle = shade(col, 0.45);
      for (const [rx, ry] of [[-0.36, -0.27], [0.36, -0.27], [-0.36, 0.27], [0.36, 0.27]]) { c.beginPath(); c.arc(rx * L, ry * Wd, ts * 0.025, 0, TAU); c.fill(); }
      // Aufziehschlüssel hinten
      c.save(); c.translate(-L * 0.5 - ts * 0.04, 0);
      c.fillStyle = '#c9a23a'; c.fillRect(-ts * 0.06, -ts * 0.025, ts * 0.08, ts * 0.05);
      const sp = Math.cos((t.odo || 0) * 5 + (this.time || 0) * 2);
      c.scale(1, Math.max(0.2, Math.abs(sp)));
      c.fillStyle = '#e8c252'; c.strokeStyle = '#8a6a1c'; c.lineWidth = Math.max(1, ts * 0.02);
      c.beginPath(); c.ellipse(-ts * 0.1, -ts * 0.09, ts * 0.06, ts * 0.07, 0, 0, TAU); c.fill(); c.stroke();
      c.beginPath(); c.ellipse(-ts * 0.1, ts * 0.09, ts * 0.06, ts * 0.07, 0, 0, TAU); c.fill(); c.stroke();
      c.restore();
      if (t.T && t.T.accent) { c.fillStyle = t.T.accent; c.fillRect(L * 0.18, -Wd * 0.36, L * 0.08, Wd * 0.72); }
      c.restore();
      // Turm
      c.save(); c.globalAlpha = alpha;
      c.translate(t.x * ts, t.y * ts); c.rotate(t.ta);
      const rec = (t.recoil || 0) * ts * 0.08;
      c.fillStyle = shade(col, -0.35);
      rrect(c, ts * 0.05 - rec, -ts * 0.06, ts * 0.52, ts * 0.12, ts * 0.03); c.fill();
      c.fillStyle = shade(col, -0.15); c.fillRect(ts * 0.47 - rec, -ts * 0.075, ts * 0.1, ts * 0.15);
      const g2 = c.createRadialGradient(-ts * 0.05, -ts * 0.06, ts * 0.02, 0, 0, ts * 0.24);
      g2.addColorStop(0, shade(col, 0.4)); g2.addColorStop(1, shade(col, -0.15));
      c.fillStyle = g2; c.beginPath(); c.arc(0, 0, ts * 0.22, 0, TAU); c.fill();
      c.strokeStyle = shade(col, -0.45); c.lineWidth = Math.max(1, ts * 0.025); c.stroke();
      c.fillStyle = shade(col, -0.25); c.beginPath(); c.arc(-ts * 0.05, 0, ts * 0.08, 0, TAU); c.fill();
      if (t.T && t.T.accent) { c.fillStyle = t.T.accent; c.beginPath(); c.arc(-ts * 0.05, 0, ts * 0.045, 0, TAU); c.fill(); }
      c.restore();
    }
    drawMine(c, m, time) {
      const ts = this.ts;
      const x = m.x * ts, y = m.y * ts, r = E.MINE_R * ts;
      c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.arc(x + ts * 0.04, y + ts * 0.05, r, 0, TAU); c.fill();
      c.fillStyle = '#e9c43a'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
      c.strokeStyle = '#2a2a2a'; c.lineWidth = r * 0.28; c.beginPath(); c.arc(x, y, r * 0.78, 0, TAU); c.stroke();
      const left = E.MINE_FUSE - m.t;
      const rate = m.trig >= 0 ? 20 : left < 3 ? 8 : 2;
      const on = Math.sin(time * rate * Math.PI) > 0;
      c.fillStyle = on ? '#ff3b30' : '#7a1d18';
      c.beginPath(); c.arc(x, y, r * 0.32, 0, TAU); c.fill();
      if (on) { c.fillStyle = 'rgba(255,60,48,.35)'; c.beginPath(); c.arc(x, y, r * 0.75, 0, TAU); c.fill(); }
    }
    drawBullet(c, b) {
      const ts = this.ts, a = Math.atan2(b.vy, b.vx);
      c.save(); c.translate(b.x * ts, b.y * ts); c.rotate(a);
      if (b.rocket) {
        c.fillStyle = 'rgba(255,140,40,.85)'; c.beginPath(); c.moveTo(-ts * 0.1, -ts * 0.05); c.lineTo(-ts * (0.24 + Math.random() * 0.1), 0); c.lineTo(-ts * 0.1, ts * 0.05); c.fill();
        c.fillStyle = '#f4f4f4'; rrect(c, -ts * 0.12, -ts * 0.055, ts * 0.24, ts * 0.11, ts * 0.05); c.fill();
        c.fillStyle = '#e04434'; c.beginPath(); c.arc(ts * 0.1, 0, ts * 0.055, -Math.PI / 2, Math.PI / 2); c.fill();
      } else {
        c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(ts * 0.03, ts * 0.05, ts * 0.11, ts * 0.06, 0, 0, TAU); c.fill();
        c.fillStyle = b.team === 'p' ? '#f8f8f8' : '#f1e3c6';
        rrect(c, -ts * 0.1, -ts * 0.055, ts * 0.2, ts * 0.11, ts * 0.055); c.fill();
        c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = Math.max(1, ts * 0.02); c.stroke();
      }
      c.restore();
    }
    // ---------- Frame ----------
    draw(dt, aims) {
      const G = this.game; if (!G) return;
      this.time = (this.time || 0) + dt;
      const c = this.ctx, ts = this.ts, th = this.theme;
      // Spuren stempeln
      const dc = this.decal.getContext('2d');
      for (const t of G.tanks) {
        if (!t.alive) continue;
        const last = this.stamps.get(t.id);
        if (!last || Math.hypot(t.x - last.x, t.y - last.y) > 0.16) {
          this.stamps.set(t.id, { x: t.x, y: t.y });
          if (!last) continue;
          dc.save(); dc.translate(t.x * ts, t.y * ts); dc.rotate(t.a); dc.fillStyle = th.track;
          dc.fillRect(-ts * 0.05, -ts * 0.31, ts * 0.1, ts * 0.15); dc.fillRect(-ts * 0.05, ts * 0.16, ts * 0.1, ts * 0.15);
          dc.restore();
        }
      }
      // Rauchspur der Geschosse
      for (const b of G.bullets) if (Math.random() < (b.rocket ? 0.9 : 0.35)) this.parts.push({ x: b.x - b.vx * 0.02, y: b.y - b.vy * 0.02, vx: 0, vy: 0, life: b.rocket ? 0.6 : 0.4, t: 0, size: b.rocket ? 0.08 : 0.05, color: b.rocket ? 'rgba(230,230,230,.6)' : 'rgba(255,255,255,.45)', drag: 0, grow: 0.25, kind: 'dot' });

      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, this.cv.width, this.cv.height);
      let sx = 0, sy = 0;
      if (this.shake > 0) { this.shake -= dt; const m = this.shake * ts * 0.35; sx = (Math.random() - 0.5) * m; sy = (Math.random() - 0.5) * m; }
      c.translate(this.ox + sx, this.oy + sy);
      // Rahmen
      const fr = ts * 0.5;
      c.fillStyle = 'rgba(0,0,0,.35)'; rrect(c, -fr + ts * 0.12, -fr + ts * 0.16, W * ts + fr * 2, H * ts + fr * 2, ts * 0.2); c.fill();
      const fg = c.createLinearGradient(0, -fr, 0, H * ts + fr);
      fg.addColorStop(0, th.frameLight); fg.addColorStop(1, th.frameDark);
      c.fillStyle = fg; rrect(c, -fr, -fr, W * ts + fr * 2, H * ts + fr * 2, ts * 0.2); c.fill();
      c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = Math.max(1, ts * 0.02);
      for (let i = 1; i < 3; i++) { c.strokeRect(-fr * i / 3, -fr * i / 3, W * ts + fr * 2 * i / 3, H * ts + fr * 2 * i / 3); }
      c.drawImage(this.floor, 0, 0);
      c.drawImage(this.decal, 0, 0);
      // Innenschatten am Rahmen
      c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(0, 0, W * ts, ts * 0.12); c.fillRect(0, 0, ts * 0.1, H * ts);
      // Ziellinien der Spieler
      if (aims) for (const al of aims) {
        if (!al || al.pts.length < 2) continue;
        c.save();
        c.strokeStyle = al.color; c.globalAlpha = al.strong ? 0.75 : 0.32; c.lineWidth = ts * 0.06; c.lineCap = 'round';
        c.setLineDash([ts * 0.02, ts * 0.2]); c.lineDashOffset = -this.time * ts * 1.2;
        c.beginPath(); c.moveTo(al.pts[0][0] * ts, al.pts[0][1] * ts);
        for (let i = 1; i < al.pts.length; i++) c.lineTo(al.pts[i][0] * ts, al.pts[i][1] * ts);
        c.stroke();
        const e = al.pts[al.pts.length - 1];
        c.setLineDash([]); c.globalAlpha *= 0.8; c.lineWidth = ts * 0.04;
        c.beginPath(); c.arc(e[0] * ts, e[1] * ts, ts * 0.12, 0, TAU); c.stroke();
        c.restore();
      }
      for (const m of G.mines) this.drawMine(c, m, this.time);
      // Panzer (von oben nach unten sortiert)
      const tanks = G.tanks.filter((t) => t.alive).sort((a, b) => a.y - b.y);
      for (const t of tanks) {
        let alpha = 1;
        if (t.T && t.T.invisible) {
          const start = Math.max(0, 1 - Math.max(0, G.time - 1.5) / 1.2);
          alpha = Math.max(start, G.opts.difficulty === 'leicht' ? 0.16 : 0.05);
        }
        this.drawTank(c, t, alpha);
        if (t.team === 'p') {
          c.fillStyle = t.color; c.font = '800 ' + Math.round(ts * 0.3) + 'px -apple-system, system-ui, sans-serif'; c.textAlign = 'center';
          c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = ts * 0.08; c.lineJoin = 'round';
          const lbl = 'P' + (t.pIdx + 1);
          c.strokeText(lbl, t.x * ts, (t.y - 0.55) * ts); c.fillText(lbl, t.x * ts, (t.y - 0.55) * ts);
        }
      }
      for (const b of G.bullets) this.drawBullet(c, b);
      // Klötze über den Panzern
      c.drawImage(this.blocks, 0, -ts);
      // Partikel
      const keep = [];
      for (const p of this.parts) {
        p.t += dt; if (p.t >= p.life) continue; keep.push(p);
        const k = p.t / p.life;
        p.x += p.vx * dt; p.y += p.vy * dt; const dr = Math.max(0, 1 - p.drag * dt); p.vx *= dr; p.vy *= dr;
        c.globalAlpha = 1 - k;
        if (p.kind === 'ring') {
          c.strokeStyle = p.color; c.lineWidth = ts * 0.15 * (1 - k);
          c.beginPath(); c.arc(p.x * ts, p.y * ts, p.size * ts * (0.3 + k * 0.8), 0, TAU); c.stroke();
        } else if (p.kind === 'chunk') {
          c.fillStyle = p.color; c.save(); c.translate(p.x * ts, p.y * ts); c.rotate(p.t * 8); c.fillRect(-p.size * ts / 2, -p.size * ts / 3, p.size * ts, p.size * ts * 0.66); c.restore();
        } else {
          c.fillStyle = p.color; c.beginPath(); c.arc(p.x * ts, p.y * ts, Math.max(0.5, (p.size + p.grow * k * p.size * 3) * ts), 0, TAU); c.fill();
        }
      }
      c.globalAlpha = 1;
      this.parts = keep.length > 900 ? keep.slice(-900) : keep;
      if (this.flash > 0) { this.flash -= dt; c.fillStyle = 'rgba(255,240,200,' + Math.max(0, this.flash) * 0.5 + ')'; c.fillRect(-fr, -fr, W * ts + fr * 2, H * ts + fr * 2); }
    }
  }
  window.TankRenderer = Renderer;
  window.TANK_THEMES = THEMES;
  window.tankShade = shade;
})();
