// Blechpanzer – Zeichnen (Canvas 2D, Spielzeug-Look)
(function () {
  'use strict';
  const E = window.TankEngine;
  const { W, H, TANK_R } = E;
  const TAU = Math.PI * 2;

  const THEMES = {
    sand: {
      floor: '#e9d09a', speck: ['#d9bb7c', '#f3dfb0', '#cfae6c'], frame: '#a8693a', frameDark: '#7d4b27', frameLight: '#c98a52',
      blocks: ['#e5483f', '#f08a24', '#f2c230', '#3fae5a'], crate: '#c99a5f', hole: '#2f8fd0', holeEdge: '#cbb27e', track: 'rgba(110,70,30,.3)', scorch: 'rgba(60,40,20,.5)', bg: '#3a2a1c', weather: 'dust',
    },
    rug: {
      floor: '#3c8f8c', speck: ['#367f7c', '#46a29e', '#2f7471'], frame: '#efe9dc', frameDark: '#c9c0ad', frameLight: '#ffffff', rug: true,
      blocks: ['#f28b82', '#c58af9', '#fdd663', '#a8dab5'], crate: '#c99a5f', hole: '#2f8fd0', holeEdge: '#d9d2c3', track: 'rgba(225,245,235,.3)', scorch: 'rgba(20,25,25,.5)', bg: '#20303a', weather: 'motes', light: 'window',
    },
    table: {
      floor: '#f4efe6', check: '#d84a4a', speck: ['#efe6d8', '#ffffff'], frame: '#6b4226', frameDark: '#4a2c18', frameLight: '#8a5a36',
      blocks: ['#c98d55', '#a8703f', '#ddb07a', '#8c5a2f'], crate: '#c99a5f', hole: '#6b4428', holeEdge: '#caa27a', track: 'rgba(90,40,30,.16)', scorch: 'rgba(40,25,15,.5)', bg: '#2b1d14',
    },
    hall: {
      floor: '#b98a5c', parquet: true, speck: ['#a87a4f', '#c89a6a'], frame: '#5a3a22', frameDark: '#3e2716', frameLight: '#7a5232', blockStyle: 'books',
      blocks: ['#8c2f39', '#7a4a2a', '#2f7a4f', '#b8862f', '#5a3f8c'], crate: '#c99a5f', hole: '#2f8fd0', holeEdge: '#8a6440', track: 'rgba(255,228,185,.26)', scorch: 'rgba(30,20,10,.5)', bg: '#20160e', weather: 'chalk', light: 'projector',
    },
    pitch: {
      floor: '#3f9a4a', grass: '#47a853', pitch: true, speck: ['#3a8f44', '#4caf57'], frame: '#e8e8e8', frameDark: '#b0b0b0', frameLight: '#ffffff', blockStyle: 'boxes',
      blocks: ['#d6452f', '#f4f4f4', '#d6452f', '#e8b923'], crate: '#c99a5f', hole: '#2f8fd0', holeEdge: '#d8d8d8', track: 'rgba(225,255,200,.3)', scorch: 'rgba(30,30,15,.5)', bg: '#0f1d12', weather: 'drizzle',
    },
    snow: {
      floor: '#e3e9f1', cobble: true, blockStyle: 'house', speck: ['#ffffff', '#dce8f5', '#e6eef8'], frame: '#8d97a6', frameDark: '#6b7482', frameLight: '#b4bcc8',
      blocks: ['#e9b8a0', '#f3d9a4', '#bcd8c4', '#c8c2e6', '#f0c7c7'], roofs: ['#a8442f', '#7a4a32', '#4f6f52', '#8c3b3b'], crate: '#c99a5f', hole: '#2f8fd0', holeEdge: '#f4f8fc', snowCap: true, track: 'rgba(80,110,150,.4)', weather: 'snow', scorch: 'rgba(40,45,60,.45)', bg: '#1b2433',
    },
    mine: {
      floor: '#57504a', speck: ['#4a443e', '#655d55', '#3f3a35', '#6e655c'], frame: '#6b4a2a', frameDark: '#4a311b', frameLight: '#8a6238', blockStyle: 'rock', rails: true,
      blocks: ['#7d746b', '#6b635b', '#8a8076', '#5e5750'], crate: '#c99a5f', hole: '#2b6f8f', holeEdge: '#6e655c', track: 'rgba(235,215,170,.28)', scorch: 'rgba(15,12,10,.55)', bg: '#141210',
      weather: 'mine', dark: 0.6, lamp: '#ffc56b',
    },
    beach: {
      floor: '#d6bd86', speck: ['#c9ad74', '#e3cc98', '#bfa067', '#efe2c0'], frame: '#8a6a45', frameDark: '#5e4628', frameLight: '#a88660', shells: true,
      blocks: ['#e8493f', '#f2c230', '#f6f1e7', '#3fae5a'], crate: '#c99a5f', hole: '#2a86b8', holeEdge: '#efe2c0', track: 'rgba(95,65,30,.34)', scorch: 'rgba(40,30,20,.5)', bg: '#1d2a33',
      weather: 'storm', dark: 0.3,
    },
    fair: {
      floor: '#34303d', speck: ['#2c2834', '#3d3848', '#ff5d8f', '#ffd34d', '#5fd0ff', '#7be07b'], frame: '#7a2f3a', frameDark: '#541f28', frameLight: '#9c4150', blockStyle: 'booth', confetti: true,
      blocks: ['#e8493f', '#f2c230', '#ef4f9a', '#3fae5a', '#5b8cff'], crate: '#c99a5f', hole: '#3a7fc0', holeEdge: '#8a8496', track: 'rgba(255,235,190,.26)', scorch: 'rgba(10,8,15,.55)', bg: '#120f18',
      weather: 'fireworks', dark: 0.5, lamp: 'multi',
    },
  };
  const LAMP_COLS = ['#ff6b8a', '#ffd34d', '#6fd6ff', '#8ef08e', '#c58af9'];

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

  // ---------- Extras: runde Plakette mit eigenem Symbol (wird auch in der Lobby benutzt) ----------
  function glyph(c, kind, R) {
    c.fillStyle = '#fff'; c.strokeStyle = '#fff'; c.lineJoin = 'round'; c.lineCap = 'round';
    if (kind === 'guard') {
      c.beginPath(); c.moveTo(0, -0.6 * R); c.quadraticCurveTo(0.32 * R, -0.42 * R, 0.52 * R, -0.44 * R); c.lineTo(0.5 * R, 0.02 * R);
      c.quadraticCurveTo(0.42 * R, 0.42 * R, 0, 0.64 * R); c.quadraticCurveTo(-0.42 * R, 0.42 * R, -0.5 * R, 0.02 * R); c.lineTo(-0.52 * R, -0.44 * R);
      c.quadraticCurveTo(-0.32 * R, -0.42 * R, 0, -0.6 * R); c.fill();
      c.fillStyle = 'rgba(0,60,140,.35)'; c.fillRect(-0.07 * R, -0.45 * R, 0.14 * R, 0.95 * R); c.fillRect(-0.36 * R, -0.12 * R, 0.72 * R, 0.14 * R);
    } else if (kind === 'missile') {
      c.save(); c.rotate(-Math.PI / 4);
      c.fillStyle = '#ffd34d'; c.beginPath(); c.moveTo(-0.42 * R, -0.12 * R); c.lineTo(-0.72 * R, 0); c.lineTo(-0.42 * R, 0.12 * R); c.fill();
      c.fillStyle = '#fff'; rrect(c, -0.45 * R, -0.16 * R, 0.7 * R, 0.32 * R, 0.08 * R); c.fill();
      c.beginPath(); c.moveTo(0.24 * R, -0.16 * R); c.quadraticCurveTo(0.6 * R, -0.1 * R, 0.66 * R, 0); c.quadraticCurveTo(0.6 * R, 0.1 * R, 0.24 * R, 0.16 * R); c.fill();
      c.beginPath(); c.moveTo(-0.3 * R, -0.16 * R); c.lineTo(-0.48 * R, -0.36 * R); c.lineTo(-0.48 * R, -0.16 * R); c.fill();
      c.beginPath(); c.moveTo(-0.3 * R, 0.16 * R); c.lineTo(-0.48 * R, 0.36 * R); c.lineTo(-0.48 * R, 0.16 * R); c.fill();
      c.fillStyle = 'rgba(160,40,10,.5)'; c.fillRect(0.12 * R, -0.16 * R, 0.07 * R, 0.32 * R);
      c.restore();
    } else if (kind === 'rapid') {
      c.beginPath(); c.moveTo(0.12 * R, -0.66 * R); c.lineTo(-0.4 * R, 0.08 * R); c.lineTo(-0.04 * R, 0.08 * R); c.lineTo(-0.14 * R, 0.66 * R); c.lineTo(0.42 * R, -0.12 * R); c.lineTo(0.06 * R, -0.12 * R); c.closePath(); c.fill();
    } else if (kind === 'rubber') {
      c.lineWidth = 0.1 * R; c.setLineDash([0.12 * R, 0.1 * R]);
      c.beginPath(); c.moveTo(-0.55 * R, -0.35 * R); c.lineTo(-0.12 * R, 0.45 * R); c.lineTo(0.22 * R, -0.12 * R); c.stroke(); c.setLineDash([]);
      c.fillRect(-0.6 * R, 0.5 * R, 0.9 * R, 0.1 * R);
      c.beginPath(); c.arc(0.36 * R, -0.34 * R, 0.24 * R, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(20,110,40,.55)'; c.lineWidth = 0.05 * R; c.beginPath(); c.arc(0.2 * R, -0.5 * R, 0.24 * R, 0.1, 1.4); c.stroke();
    } else if (kind === 'turbo') {
      c.lineWidth = 0.17 * R;
      for (const dx of [-0.3, 0.12]) { c.beginPath(); c.moveTo((dx - 0.12) * R, -0.4 * R); c.lineTo((dx + 0.22) * R, 0); c.lineTo((dx - 0.12) * R, 0.4 * R); c.stroke(); }
    } else if (kind === 'life') {
      c.beginPath(); c.moveTo(0, 0.56 * R);
      c.bezierCurveTo(-0.7 * R, 0.05 * R, -0.5 * R, -0.62 * R, 0, -0.26 * R);
      c.bezierCurveTo(0.5 * R, -0.62 * R, 0.7 * R, 0.05 * R, 0, 0.56 * R); c.fill();
    }
  }
  function drawItemIcon(c, kind, x, y, R) {
    const P = E.PICKUPS[kind]; if (!P) return;
    c.save(); c.translate(x, y);
    const g = c.createRadialGradient(-R * 0.35, -R * 0.4, R * 0.1, 0, 0, R);
    g.addColorStop(0, shade(P.color, 0.35)); g.addColorStop(0.7, P.color); g.addColorStop(1, shade(P.color, -0.3));
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill();
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, R * 0.86, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = Math.max(1, R * 0.06); c.beginPath(); c.arc(0, 0, R, 0, TAU); c.stroke();
    c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = R * 0.15; c.shadowOffsetY = R * 0.06;
    glyph(c, kind, R * 0.86);
    c.shadowColor = 'transparent';
    c.fillStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.ellipse(-R * 0.18, -R * 0.5, R * 0.48, R * 0.2, -0.3, 0, TAU); c.fill();
    c.restore();
  }
  // goldene Extra-Kiste (von oben), x/y = linke obere Ecke der Oberseite
  function drawItemCrate(c, px, py, ts, h, hurt) {
    const col = '#f0b429';
    c.fillStyle = shade(col, -0.35); c.fillRect(px + ts * 0.03, py + ts, ts * 0.94, h);
    const g = c.createLinearGradient(px, py, px + ts, py + ts);
    g.addColorStop(0, shade(col, 0.25)); g.addColorStop(1, shade(col, -0.1));
    c.fillStyle = g; c.fillRect(px + ts * 0.03, py, ts * 0.94, ts);
    c.strokeStyle = shade(col, -0.45); c.lineWidth = Math.max(1, ts * 0.04); c.strokeRect(px + ts * 0.06, py + ts * 0.03, ts * 0.88, ts * 0.94);
    c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(px + ts * 0.08, py + ts * 0.06, ts * 0.84, ts * 0.08);
    c.font = '900 ' + Math.round(ts * 0.62) + 'px system-ui, -apple-system, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = ts * 0.09; c.strokeStyle = '#7a4a05'; c.strokeText('?', px + ts * 0.5, py + ts * 0.54);
    c.fillStyle = '#ffffff'; c.fillText('?', px + ts * 0.5, py + ts * 0.54);
    c.textBaseline = 'alphabetic';
    if (hurt) {
      c.strokeStyle = 'rgba(80,40,0,.85)'; c.lineWidth = Math.max(1, ts * 0.035);
      c.beginPath(); c.moveTo(px + ts * 0.15, py + ts * 0.12); c.lineTo(px + ts * 0.35, py + ts * 0.42); c.lineTo(px + ts * 0.24, py + ts * 0.7); c.stroke();
      c.beginPath(); c.moveTo(px + ts * 0.85, py + ts * 0.2); c.lineTo(px + ts * 0.68, py + ts * 0.5); c.lineTo(px + ts * 0.8, py + ts * 0.85); c.stroke();
    }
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
      let dpr = Math.min(window.devicePixelRatio || 1, 3);
      // mindestens ~2560 Pixel breit rendern (scharf auf großen Fernsehern)
      if (cssW * dpr < 2560) dpr = Math.min(3, 2560 / Math.max(1, cssW));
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
      this.parts = []; this.stamps = new Map(); this.wx = []; this.wxT = 0; this.bolt = 0; this.boltT = 6 + Math.random() * 6; this.lights = [];
      this.buildStatic(false); this.buildLamps();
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
      if (th.parquet) {
        const pw = ts * 0.5, pl = ts * 2;
        for (let y = 0; y * pw < fh; y++) {
          const off = (y % 2) * pl / 2;
          for (let x = -1; x * pl < fw; x++) {
            const px = x * pl + off, sh = (hash(x, y) - 0.5) * 0.16;
            c.fillStyle = shade(th.floor, sh); c.fillRect(px, y * pw, pl, pw);
            c.strokeStyle = 'rgba(60,35,15,.35)'; c.lineWidth = Math.max(1, ts * 0.02); c.strokeRect(px, y * pw, pl, pw);
            c.strokeStyle = 'rgba(60,35,15,.1)'; c.beginPath(); c.moveTo(px + ts * 0.1, y * pw + pw * 0.4); c.bezierCurveTo(px + pl * 0.3, y * pw + pw * 0.2, px + pl * 0.6, y * pw + pw * 0.7, px + pl - ts * 0.1, y * pw + pw * 0.5); c.stroke();
          }
        }
      }
      if (th.pitch) {
        for (let x = 0; x < W; x += 2) { c.fillStyle = th.grass; c.fillRect(x * ts, 0, ts, fh); }
        c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = ts * 0.08;
        const m = ts * 0.5;
        c.strokeRect(m, m, fw - 2 * m, fh - 2 * m);
        c.beginPath(); c.moveTo(fw / 2, m); c.lineTo(fw / 2, fh - m); c.stroke();
        c.beginPath(); c.arc(fw / 2, fh / 2, ts * 2.2, 0, TAU); c.stroke();
        c.fillStyle = '#fff'; c.beginPath(); c.arc(fw / 2, fh / 2, ts * 0.12, 0, TAU); c.fill();
        c.strokeRect(m, fh / 2 - ts * 4, ts * 3.2, ts * 8); c.strokeRect(fw - m - ts * 3.2, fh / 2 - ts * 4, ts * 3.2, ts * 8);
        c.strokeRect(m, fh / 2 - ts * 2, ts * 1.2, ts * 4); c.strokeRect(fw - m - ts * 1.2, fh / 2 - ts * 2, ts * 1.2, ts * 4);
        c.beginPath(); c.arc(m + ts * 3.2, fh / 2, ts * 1.4, -1.0, 1.0); c.stroke();
        c.beginPath(); c.arc(fw - m - ts * 3.2, fh / 2, ts * 1.4, Math.PI - 1.0, Math.PI + 1.0); c.stroke();
      }
      if (th.cobble) {
        for (let y = 0; y < H * 3; y++) for (let x = 0; x < W * 3 + 1; x++) {
          const cx = (x + (y % 2) * 0.5) * ts / 3, cy = y * ts / 3;
          c.fillStyle = shade('#9aa3ae', (hash(x, y) - 0.5) * 0.25);
          rrect(c, cx + 1.5, cy + 1.5, ts / 3 - 3, ts / 3 - 3, ts * 0.06); c.fill();
        }
        for (let i = 0; i < 45; i++) {
          const x = rnd() * fw, y = rnd() * fh, r = (0.5 + rnd() * 1.4) * ts;
          const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(250,252,255,.95)'); g.addColorStop(0.6, 'rgba(240,245,252,.7)'); g.addColorStop(1, 'rgba(240,245,252,0)');
          c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
        }
      }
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
      if (th.rails) { // Grubengleise
        for (const ry of [3.5, 11.5]) {
          c.fillStyle = 'rgba(70,45,25,.55)';
          for (let x = 0; x < W * 2; x++) c.fillRect(x * ts / 2 + ts * 0.05, (ry - 0.32) * ts, ts * 0.16, ts * 0.64);
          c.fillStyle = 'rgba(160,160,165,.45)'; c.fillRect(0, (ry - 0.22) * ts, fw, ts * 0.06); c.fillRect(0, (ry + 0.16) * ts, fw, ts * 0.06);
        }
      }
      if (th.shells) {
        for (let i = 0; i < 26; i++) {
          const x = rnd() * fw, y = rnd() * fh, r = (0.06 + rnd() * 0.05) * ts;
          c.fillStyle = ['#f7e6e0', '#f3d1c4', '#fff6ea'][i % 3]; c.beginPath(); c.arc(x, y, r, Math.PI, 0); c.fill();
          c.strokeStyle = 'rgba(150,110,90,.5)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - r); c.stroke();
        }
        const g = c.createLinearGradient(0, 0, fw, fh); g.addColorStop(0, 'rgba(90,70,40,.12)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, fw, fh);
      }
      if (th.confetti) {
        for (let i = 0; i < 260; i++) {
          const x = rnd() * fw, y = rnd() * fh;
          c.fillStyle = LAMP_COLS[i % LAMP_COLS.length]; c.globalAlpha = 0.55;
          c.save(); c.translate(x, y); c.rotate(rnd() * TAU); c.fillRect(-ts * 0.05, -ts * 0.025, ts * 0.1, ts * 0.05); c.restore();
        }
        c.globalAlpha = 1;
      }
      // Pfützen gehören zum Boden
      const G = this.game;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (G.cell(x, y) === '~') this.drawHole(c, x, y, true);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (G.cell(x, y) === '~') this.drawHole(c, x, y, false);
      // Abziehbilder (Spuren, Brandflecken)
      if (!keepDecal || this.decal.width !== fw) { this.decal.width = fw; this.decal.height = fh; }
      this.buildBlocks();
    }
    // Wasser: tiefer gelegt mit Rand – Panzer kommen nicht durch, Schüsse fliegen drüber
    drawHole(c, x, y, rim) {
      const ts = this.ts, th = this.theme, G = this.game;
      const isH = (a, b) => G.cell(a, b) === '~';
      const pad = ts * 0.09;
      const x0 = x * ts + (isH(x - 1, y) ? 0 : pad), x1 = (x + 1) * ts - (isH(x + 1, y) ? 0 : pad);
      const y0 = y * ts + (isH(x, y - 1) ? 0 : pad), y1 = (y + 1) * ts - (isH(x, y + 1) ? 0 : pad);
      // Steinrand
      if (rim) {
        c.fillStyle = shade(th.holeEdge, -0.15); c.fillRect(x0 - pad * 0.6, y0 - pad * 0.6, x1 - x0 + pad * 1.2, y1 - y0 + pad * 1.2);
        c.fillStyle = th.holeEdge; c.fillRect(x0 - pad * 0.45, y0 - pad * 0.5, x1 - x0 + pad * 0.9, y1 - y0 + pad * 0.8);
        return;
      }
      // Wasser
      const g = c.createLinearGradient(0, y * ts, 0, (y + 1) * ts);
      g.addColorStop(0, shade(th.hole, -0.12)); g.addColorStop(1, shade(th.hole, 0.04));
      c.fillStyle = g; c.fillRect(x0, y0, x1 - x0 + (isH(x + 1, y) ? 1 : 0), y1 - y0 + (isH(x, y + 1) ? 1 : 0));
      // Innenschatten an den Rändern (wirkt vertieft)
      if (!isH(x, y - 1)) { const s1 = c.createLinearGradient(0, y0, 0, y0 + ts * 0.3); s1.addColorStop(0, 'rgba(0,20,40,.55)'); s1.addColorStop(1, 'rgba(0,20,40,0)'); c.fillStyle = s1; c.fillRect(x0, y0, x1 - x0, ts * 0.3); }
      if (!isH(x - 1, y)) { const s2 = c.createLinearGradient(x0, 0, x0 + ts * 0.2, 0); s2.addColorStop(0, 'rgba(0,20,40,.35)'); s2.addColorStop(1, 'rgba(0,20,40,0)'); c.fillStyle = s2; c.fillRect(x0, y0, ts * 0.2, y1 - y0); }
      // Wellen
      c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = ts * 0.035; c.lineCap = 'round';
      for (const [wx, wy] of [[0.18, 0.38], [0.5, 0.7]]) {
        c.beginPath(); const bx = x * ts + wx * ts, by = y * ts + wy * ts;
        c.moveTo(bx, by); c.quadraticCurveTo(bx + ts * 0.08, by - ts * 0.06, bx + ts * 0.16, by); c.quadraticCurveTo(bx + ts * 0.24, by + ts * 0.06, bx + ts * 0.32, by); c.stroke();
      }
    }
    buildBlocks() {
      const ts = this.ts, th = this.theme, G = this.game;
      const b = this.blocks; b.width = Math.round(W * ts); b.height = Math.round(H * ts + ts * 1.5);
      const c = b.getContext('2d');
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, b.width, b.height);
      c.translate(0, ts);
      const h = ts * 0.22; // Höhe der Seitenfläche
      // weiche Schatten zuerst (werden von den Klötzen verdeckt, nur der Rand bleibt sichtbar)
      c.save();
      c.shadowColor = 'rgba(20,12,4,.42)'; c.shadowBlur = ts * 0.4; c.shadowOffsetX = ts * 0.2; c.shadowOffsetY = ts * 0.24;
      c.fillStyle = 'rgba(0,0,0,.25)';
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const k = G.cell(x, y); if (k !== '#' && k !== 'b' && k !== 'w' && k !== 'x') continue;
        if (k === 'x') { c.beginPath(); c.arc((x + 0.5) * ts, (y + 0.5) * ts - h, ts * 0.42, 0, TAU); c.fill(); continue; }
        c.fillRect(x * ts, y * ts - h, ts, ts + h);
      }
      c.restore();
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const k = G.cell(x, y);
        const px = x * ts, py = y * ts - h + h; // Oberseite um h nach oben versetzt (über offset im Canvas)
        if (k === '#') this.drawBlock(c, x, y, px, py, h);
        else if (k === 'x') this.drawBarrel(c, px, py - h, h);
        else if (k === 'w') this.drawFence(c, x, y, px, py, h);
        else if (k === 'b' && G.hidden && G.hidden.has(y * W + x)) drawItemCrate(c, px, py - h, ts, h, G.whp && G.whp.get(y * W + x) === 1);
        else if (k === 'b') {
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
    // Sprengfass von oben (rot mit Warnzeichen)
    drawBarrel(c, px, top, h) {
      const ts = this.ts, cx = px + ts / 2, cy = top + ts / 2, r = ts * 0.42;
      c.fillStyle = '#8a1f16'; c.fillRect(cx - r, cy, r * 2, h + 1); c.beginPath(); c.ellipse(cx, cy + h, r, r * 0.35, 0, 0, Math.PI); c.fill();
      const g = c.createRadialGradient(cx - r * 0.35, cy - r * 0.35, r * 0.1, cx, cy, r);
      g.addColorStop(0, '#ff6a4d'); g.addColorStop(1, '#c42a1c');
      c.fillStyle = g; c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.fill();
      c.strokeStyle = '#6e150e'; c.lineWidth = ts * 0.04; c.beginPath(); c.arc(cx, cy, r * 0.97, 0, TAU); c.stroke();
      c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = ts * 0.025; c.beginPath(); c.arc(cx, cy, r * 0.72, 0, TAU); c.stroke();
      c.fillStyle = '#ffd34d'; c.beginPath(); c.moveTo(cx, cy - r * 0.48); c.lineTo(cx + r * 0.46, cy + r * 0.34); c.lineTo(cx - r * 0.46, cy + r * 0.34); c.closePath(); c.fill();
      c.strokeStyle = '#2a1a0a'; c.lineWidth = ts * 0.025; c.stroke();
      c.fillStyle = '#2a1a0a'; c.fillRect(cx - ts * 0.022, cy - r * 0.22, ts * 0.044, r * 0.34); c.beginPath(); c.arc(cx, cy + r * 0.2, ts * 0.026, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.ellipse(cx - r * 0.3, cy - r * 0.5, r * 0.35, r * 0.12, -0.5, 0, TAU); c.fill();
    }
    // Laternen auf manchen Klötzen (nur in dunklen Welten)
    buildLamps() {
      const G = this.game, th = this.theme; this.lamps = [];
      if (!th.dark || !th.lamp) return;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        if (G.cell(x, y) !== '#' || hash(x * 11 + 7, y * 5 + 3) > 0.16) continue;
        if (this.lamps.some((l) => Math.hypot(l.x - x - 0.5, l.y - y - 0.5) < 4)) continue;
        this.lamps.push({ x: x + 0.5, y: y + 0.5, col: th.lamp === 'multi' ? LAMP_COLS[this.lamps.length % LAMP_COLS.length] : th.lamp, ph: hash(x, y) * TAU });
      }
    }
    drawBlock(c, x, y, px, py, h) {
      const ts = this.ts, th = this.theme, st = th.blockStyle || 'wood';
      const col = th.blocks[Math.floor(hash(x * 7 + 3, y * 13 + 5) * th.blocks.length)];
      const top = py - h;
      if (st === 'house') {
        // kleines Haus von oben: Fassade vorne, Satteldach oben
        const wall = col, roof = th.roofs[Math.floor(hash(x * 3 + 1, y * 5 + 2) * th.roofs.length)];
        c.fillStyle = wall; c.fillRect(px, py + ts - h, ts, h + 1);
        c.fillStyle = 'rgba(60,70,90,.7)'; c.fillRect(px + ts * 0.2, py + ts - h * 0.8, ts * 0.18, h * 0.55); c.fillRect(px + ts * 0.62, py + ts - h * 0.8, ts * 0.18, h * 0.55);
        const G = this.game, solid = (a, b) => G.cell(a, b) === '#';
        const ridgeV = !(solid(x - 1, y) || solid(x + 1, y)) && (solid(x, y - 1) || solid(x, y + 1));
        const g = ridgeV ? c.createLinearGradient(px, 0, px + ts, 0) : c.createLinearGradient(0, top, 0, top + ts);
        g.addColorStop(0, shade(roof, 0.12)); g.addColorStop(0.5, shade(roof, -0.05)); g.addColorStop(0.51, shade(roof, -0.3)); g.addColorStop(1, shade(roof, -0.15));
        c.fillStyle = g; c.fillRect(px, top, ts, ts);
        c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = Math.max(1, ts * 0.02);
        for (let i = 1; i < 5; i++) { c.beginPath(); if (ridgeV) { c.moveTo(px, top + ts * i / 5); c.lineTo(px + ts, top + ts * i / 5); } else { c.moveTo(px + ts * i / 5, top); c.lineTo(px + ts * i / 5, top + ts); } c.stroke(); }
        // Schnee auf dem Dach
        c.fillStyle = 'rgba(255,255,255,.9)';
        if (ridgeV) c.fillRect(px + ts * 0.32, top, ts * 0.36, ts); else c.fillRect(px, top + ts * 0.32, ts, ts * 0.36);
        // Giebelkanten zwischen Nachbarhäusern
        c.fillStyle = 'rgba(0,0,0,.25)';
        if (ridgeV) c.fillRect(px, top, ts, Math.max(1, ts * 0.03)); else c.fillRect(px, top, Math.max(1, ts * 0.03), ts);
        if (hash(x, y) < 0.35) { c.fillStyle = '#7a6a60'; c.fillRect(px + ts * 0.7, top + ts * 0.12, ts * 0.14, ts * 0.14); }
        return;
      }
      if (st === 'books') {
        // Bücherstapel: Deckel oben, Seiten an der Front
        c.fillStyle = '#efe6cf'; c.fillRect(px + ts * 0.04, py + ts - h, ts * 0.92, h + 1);
        c.strokeStyle = 'rgba(120,100,70,.35)'; c.lineWidth = 1;
        for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(px + ts * 0.04, py + ts - h + h * i / 4); c.lineTo(px + ts * 0.96, py + ts - h + h * i / 4); c.stroke(); }
        c.fillStyle = shade(col, -0.2); c.fillRect(px, py + ts - h, ts * 0.06, h + 1);
        const g = c.createLinearGradient(px, top, px + ts, top + ts); g.addColorStop(0, shade(col, 0.15)); g.addColorStop(1, shade(col, -0.1));
        c.fillStyle = g; rrect(c, px, top, ts, ts, ts * 0.05); c.fill();
        c.fillStyle = shade(col, -0.3); c.fillRect(px, top, ts * 0.12, ts);
        c.strokeStyle = 'rgba(255,225,150,.55)'; c.lineWidth = Math.max(1, ts * 0.025);
        c.strokeRect(px + ts * 0.22, top + ts * 0.18, ts * 0.62, ts * 0.22);
        c.fillStyle = 'rgba(255,225,150,.45)'; c.fillRect(px + ts * 0.3, top + ts * 0.6, ts * 0.46, ts * 0.04); c.fillRect(px + ts * 0.3, top + ts * 0.7, ts * 0.3, ts * 0.04);
        return;
      }
      if (st === 'boxes') {
        // Trainingskisten mit Streifen
        c.fillStyle = shade(col, -0.35); c.fillRect(px, py + ts - h, ts, h + 1);
        c.fillStyle = col; c.fillRect(px, top, ts, ts);
        c.fillStyle = col === '#f4f4f4' ? '#d6452f' : '#ffffff'; c.globalAlpha = 0.85;
        c.fillRect(px, top + ts * 0.42, ts, ts * 0.16); c.globalAlpha = 1;
        c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = Math.max(1, ts * 0.025); c.strokeRect(px + 1, top + 1, ts - 2, ts - 2);
        c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(px, top, ts, ts * 0.06);
        return;
      }
      if (st === 'rock') {
        // Felsbrocken mit Kohleadern
        c.fillStyle = shade(col, -0.45); c.fillRect(px, py + ts - h, ts, h + 1);
        const g = c.createRadialGradient(px + ts * 0.35, top + ts * 0.3, ts * 0.1, px + ts * 0.5, top + ts * 0.5, ts * 0.8);
        g.addColorStop(0, shade(col, 0.2)); g.addColorStop(1, shade(col, -0.15));
        c.fillStyle = g; rrect(c, px, top, ts, ts, ts * 0.12); c.fill();
        c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = Math.max(1, ts * 0.025);
        c.beginPath(); c.moveTo(px + ts * (0.1 + hash(x, y) * 0.3), top + ts * 0.2); c.lineTo(px + ts * 0.5, top + ts * (0.4 + hash(y, x) * 0.2)); c.lineTo(px + ts * 0.85, top + ts * 0.75); c.stroke();
        c.fillStyle = 'rgba(25,22,20,.75)';
        for (let i = 0; i < 3; i++) { const hx = hash(x * 5 + i, y * 3), hy = hash(y * 7 + i, x * 2); c.beginPath(); c.arc(px + ts * (0.2 + hx * 0.6), top + ts * (0.2 + hy * 0.6), ts * (0.05 + hx * 0.05), 0, TAU); c.fill(); }
        c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(px + ts * 0.1, top + ts * 0.06, ts * 0.5, ts * 0.06);
        return;
      }
      if (st === 'booth') {
        // Jahrmarktbude: gestreiftes Zeltdach
        c.fillStyle = shade(col, -0.4); c.fillRect(px, py + ts - h, ts, h + 1);
        c.fillStyle = '#ffffff'; c.fillRect(px, top, ts, ts);
        c.fillStyle = col; for (let i = 0; i < 4; i += 2) c.fillRect(px + i * ts / 4, top, ts / 4, ts);
        const g = c.createRadialGradient(px + ts / 2, top + ts / 2, ts * 0.05, px + ts / 2, top + ts / 2, ts * 0.75);
        g.addColorStop(0, 'rgba(255,255,255,.25)'); g.addColorStop(1, 'rgba(0,0,0,.25)'); c.fillStyle = g; c.fillRect(px, top, ts, ts);
        c.fillStyle = shade(col, -0.2); for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(px + ts * (i + 0.5) / 4, py + ts - h, ts / 8, 0, Math.PI); c.fill(); }
        c.fillStyle = '#ffd34d'; c.beginPath(); c.arc(px + ts / 2, top + ts / 2, ts * 0.06, 0, TAU); c.fill();
        return;
      }
      // Standard: bemalter Holzklotz
      c.fillStyle = shade(col, -0.35); c.fillRect(px, py + ts - h, ts, h + 1);
      const g = c.createLinearGradient(px, top, px, top + ts);
      g.addColorStop(0, shade(col, 0.18)); g.addColorStop(1, col);
      c.fillStyle = g; c.fillRect(px, top, ts, ts);
      c.strokeStyle = shade(col, -0.2); c.lineWidth = Math.max(1, ts * 0.03);
      c.strokeRect(px + ts * 0.08, top + ts * 0.08, ts * 0.84, ts * 0.84);
      c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(px, top, ts, ts * 0.06); c.fillRect(px, top, ts * 0.05, ts);
      c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(px + ts * 0.95, top, ts * 0.05, ts);
      const gl = c.createLinearGradient(px, top, px + ts, top + ts); gl.addColorStop(0, 'rgba(255,255,255,.18)'); gl.addColorStop(0.5, 'rgba(255,255,255,0)'); gl.addColorStop(1, 'rgba(0,0,0,.08)');
      c.fillStyle = gl; c.fillRect(px, top, ts, ts);
      c.strokeStyle = 'rgba(0,0,0,.08)'; c.lineWidth = 1;
      for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(px + ts * 0.12, top + ts * (i * 0.22 + hash(x, y + i) * 0.05)); c.lineTo(px + ts * 0.88, top + ts * (i * 0.22 + hash(y, x + i) * 0.05)); c.stroke(); }
      if (th.snowCap) { c.fillStyle = 'rgba(255,255,255,.95)'; rrect(c, px - ts * 0.02, top - ts * 0.04, ts * 1.04, ts * 0.34, ts * 0.14); c.fill(); }
    }
    drawFence(c, x, y, px, py, h) {
      // Zerbrechliche Wand: helle Holzlatten, beschädigt mit Rissen
      const ts = this.ts, top = py - h, G = this.game;
      const dmg = G.whp && G.whp.get(y * W + x) === 1;
      const wood = '#e2bf86';
      c.fillStyle = shade(wood, -0.35); c.fillRect(px + ts * 0.04, py + ts - h, ts * 0.92, h + 1);
      for (let i = 0; i < 4; i++) {
        const lx = px + ts * (0.04 + i * 0.23);
        c.fillStyle = shade(wood, (i % 2 ? -0.06 : 0.04) + (hash(x + i, y) - 0.5) * 0.1);
        c.fillRect(lx, top + ts * 0.02, ts * 0.22, ts * 0.96);
        c.fillStyle = 'rgba(90,60,30,.5)'; c.beginPath(); c.arc(lx + ts * 0.11, top + ts * 0.18, ts * 0.025, 0, TAU); c.arc(lx + ts * 0.11, top + ts * 0.82, ts * 0.025, 0, TAU); c.fill();
      }
      c.fillStyle = shade(wood, -0.15); c.fillRect(px + ts * 0.04, top + ts * 0.44, ts * 0.92, ts * 0.12);
      if (dmg) {
        c.strokeStyle = 'rgba(60,35,10,.8)'; c.lineWidth = Math.max(1, ts * 0.035);
        c.beginPath(); c.moveTo(px + ts * 0.2, top + ts * 0.1); c.lineTo(px + ts * 0.42, top + ts * 0.45); c.lineTo(px + ts * 0.3, top + ts * 0.7); c.lineTo(px + ts * 0.55, top + ts * 0.95); c.stroke();
        c.beginPath(); c.moveTo(px + ts * 0.8, top + ts * 0.15); c.lineTo(px + ts * 0.62, top + ts * 0.5); c.stroke();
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
    addLight(x, y, r, col, life, a) { if (this.theme && this.theme.dark) this.lights.push({ x, y, r, col, life: life || 0.5, a: a || 0.95, t: 0 }); }
    onEvents(evs) {
      for (const ev of evs) {
        const LT = { shot: [1.8, 0.14], boom: [4, 0.5], blast: [3.6, 0.45], mboom: [6, 0.8], mega: [10, 1.2], revive: [2.5, 0.6], guard: [2.2, 0.5] }[ev.e];
        if (LT && ev.x !== undefined) this.addLight(ev.x, ev.y, LT[0], '#ffd9a0', LT[1]);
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
            this.stampScorch(ev.x, ev.y, ev.boss ? 1.3 : 0.75, ev.color);
            this.shake = Math.max(this.shake, ev.boss ? 0.5 : 0.18); this.flash = ev.boss ? 0.5 : 0.25;
            if (ev.boss) { this.burst(ev.x, ev.y, 50, { colors: ['#ffef9a', '#ffb347', '#ff6b3d'], speed: 6, life: 1, size: 0.25, grow: 0.8 }); this.parts.push({ x: ev.x, y: ev.y, vx: 0, vy: 0, life: 0.6, t: 0, size: 3, kind: 'ring', color: '#fff2c0', drag: 0, grow: 0 }); }
            break;
          case 'blast':
            this.burst(ev.x, ev.y, 40, { colors: ['#fff3b0', '#ffc04d', '#ff7a33', '#ff4d2e'], speed: 5, life: 0.6, size: 0.26, grow: 0.8 });
            this.burst(ev.x, ev.y, 22, { colors: ['rgba(80,80,80,.6)', 'rgba(130,120,110,.5)'], speed: 1.8, life: 1.6, size: 0.4, grow: 1, drag: 1.4 });
            this.parts.push({ x: ev.x, y: ev.y, vx: 0, vy: 0, life: 0.35, t: 0, size: ev.r, kind: 'ring', color: '#fff2c0', drag: 0, grow: 0 });
            this.stampScorch(ev.x, ev.y, ev.r * 0.9);
            this.shake = Math.max(this.shake, 0.3);
            break;
          case 'mlaunch':
            this.burst(ev.x + Math.cos(ev.a) * 0.6, ev.y + Math.sin(ev.a) * 0.6, 20, { colors: ['rgba(240,240,240,.85)', 'rgba(200,200,200,.7)', '#ffd36b'], speed: 2.2, life: 0.8, size: 0.16, grow: 0.8, drag: 2 });
            this.shake = Math.max(this.shake, 0.15);
            break;
          case 'mboom':
            this.burst(ev.x, ev.y, 70, { colors: ['#fff8d0', '#ffd36b', '#ff9a3d', '#ff5a2a', '#e03a1e'], speed: 7, life: 0.9, size: 0.32, grow: 0.9 });
            this.burst(ev.x, ev.y, 26, { colors: ['rgba(60,55,50,.4)', 'rgba(110,100,90,.35)', 'rgba(150,140,130,.3)'], speed: 2.6, life: 1.4, size: 0.3, grow: 0.7, drag: 1.4 });
            this.burst(ev.x, ev.y, 24, { colors: ['#3a3a3a', '#6a5a4a', '#ffb347'], speed: 6, life: 1.1, size: 0.12, kind: 'chunk' });
            this.parts.push({ x: ev.x, y: ev.y, vx: 0, vy: 0, life: 0.5, t: 0, size: ev.r * 1.25, kind: 'ring', color: '#fff2c0', drag: 0, grow: 0 });
            this.parts.push({ x: ev.x, y: ev.y, vx: 0, vy: 0, life: 0.8, t: 0, size: ev.r * 1.7, kind: 'ring', color: 'rgba(255,160,80,.8)', drag: 0, grow: 0 });
            this.stampScorch(ev.x, ev.y, ev.r * 1.1);
            this.shake = Math.max(this.shake, 0.7); this.flash = 0.7;
            break;
          case 'crate':
            this.burst(ev.x, ev.y, 14, { colors: ['#c99a5f', '#b07f45', '#e0c08a'], speed: 3, life: 0.9, size: 0.12, kind: 'chunk' });
            this.buildBlocks();
            break;
          case 'mine':
            this.burst(ev.x, ev.y, 6, { colors: this.theme.speck, speed: 1, life: 0.5, size: 0.08 });
            break;
          case 'hurt':
            this.burst(ev.x, ev.y, ev.boss ? 16 : 10, { colors: ['#ffffff', '#ffd36b', '#ff9a4d'], speed: 3, life: 0.4, size: 0.1 });
            this.shake = Math.max(this.shake, ev.boss ? 0.12 : 0.06);
            break;
          case 'wallhit': case 'wallbreak':
            this.burst(ev.x, ev.y, ev.e === 'wallbreak' ? 18 : 7, { colors: ['#e2bf86', '#c9a26a', '#f1d9ae'], speed: 2.6, life: 0.8, size: 0.1, kind: 'chunk' });
            this.buildBlocks();
            break;
          case 'ring':
            this.parts.push({ x: ev.x, y: ev.y, vx: 0, vy: 0, life: 0.35, t: 0, size: 1.4, kind: 'ring', color: '#ffd36b', drag: 0, grow: 0 });
            break;
          case 'pickup': case 'drop':
            this.burst(ev.x, ev.y, ev.e === 'pickup' ? 24 : 12, { colors: ['#fff6b0', '#ffd34d', '#ffffff', '#9ef0ff'], speed: 3, life: 0.7, size: 0.08 });
            if (ev.e === 'pickup') this.parts.push({ x: ev.x, y: ev.y, vx: 0, vy: 0, life: 0.5, t: 0, size: 1.1, kind: 'ring', color: '#fff2a0', drag: 0, grow: 0 });
            break;
          case 'revive':
            this.burst(ev.x, ev.y, 30, { colors: ['#ffffff', '#b8f5c8', '#7ee0a0', '#fff2a0'], speed: 3.5, life: 0.9, size: 0.1 });
            this.parts.push({ x: ev.x, y: ev.y, vx: 0, vy: 0, life: 0.6, t: 0, size: 1.6, kind: 'ring', color: '#b8f5c8', drag: 0, grow: 0 });
            break;
          case 'barrel':
            this.burst(ev.x, ev.y, 55, { colors: ['#fff3b0', '#ffc04d', '#ff7a33', '#ff4d2e', '#c42a1c'], speed: 6, life: 0.75, size: 0.3, grow: 0.9 });
            this.burst(ev.x, ev.y, 26, { colors: ['rgba(50,45,40,.55)', 'rgba(100,90,80,.45)'], speed: 2, life: 1.8, size: 0.4, grow: 1, drag: 1.3 });
            this.burst(ev.x, ev.y, 16, { colors: ['#8a1f16', '#c42a1c', '#3a3a3a'], speed: 6, life: 1, size: 0.14, kind: 'chunk' });
            this.parts.push({ x: ev.x, y: ev.y, vx: 0, vy: 0, life: 0.4, t: 0, size: ev.r * 1.2, kind: 'ring', color: '#ffd9a0', drag: 0, grow: 0 });
            this.stampScorch(ev.x, ev.y, ev.r);
            this.addLight(ev.x, ev.y, 5, '#ffb347', 0.8);
            this.shake = Math.max(this.shake, 0.5); this.flash = Math.max(this.flash, 0.35);
            this.buildBlocks();
            break;
          case 'cratehit':
            this.burst(ev.x, ev.y, 9, { colors: ['#f0b429', '#ffd76a', '#c98a10'], speed: 2.6, life: 0.7, size: 0.1, kind: 'chunk' });
            this.buildBlocks();
            break;
          case 'guard':
            this.burst(ev.x, ev.y, 22, { colors: ['#bfe6ff', '#6fc0ff', '#ffffff'], speed: 3, life: 0.6, size: 0.08 });
            this.parts.push({ x: ev.x, y: ev.y, vx: 0, vy: 0, life: 0.45, t: 0, size: 1.3, kind: 'ring', color: '#9fd8ff', drag: 0, grow: 0 });
            break;
          case 'deflect':
            this.burst(ev.x, ev.y, 10, { colors: ['#ffffff', '#bfe6ff', '#ffe27a'], speed: 3.5, life: 0.3, size: 0.06 });
            this.parts.push({ x: ev.x, y: ev.y, vx: 0, vy: 0, life: 0.25, t: 0, size: 0.5, kind: 'ring', color: '#ffffff', drag: 0, grow: 0 });
            break;
          case 'mega':
            this.burst(ev.x, ev.y, 140, { colors: ['#ffffff', '#fff2a0', '#ffd36b', '#ff9a3d', '#ff4fd8', '#7ad7ff'], speed: 11, life: 1.2, size: 0.36, grow: 1 });
            this.burst(ev.x, ev.y, 40, { colors: ['rgba(60,55,50,.4)', 'rgba(110,100,90,.35)', 'rgba(150,140,130,.3)'], speed: 4, life: 1.8, size: 0.35, grow: 0.8, drag: 1.2 });
            this.burst(ev.x, ev.y, 40, { colors: ['#3a3a3a', '#6a5a4a', '#ffb347', '#ffffff'], speed: 9, life: 1.3, size: 0.14, kind: 'chunk' });
            [[0.5, '#ffffff', 1.0], [0.8, '#ffe27a', 1.25], [1.1, 'rgba(255,120,220,.9)', 1.5], [1.4, 'rgba(120,210,255,.8)', 1.75]].forEach(([l, col, k]) =>
              this.parts.push({ x: ev.x, y: ev.y, vx: 0, vy: 0, life: l, t: 0, size: ev.r * k, kind: 'ring', color: col, drag: 0, grow: 0 }));
            this.stampScorch(ev.x, ev.y, ev.r * 0.9);
            this.mega = { x: ev.x, y: ev.y, r: ev.r, t: 0 };
            this.shake = Math.max(this.shake, 1.3); this.flash = 1.1;
            break;
          case 'shield':
            this.burst(ev.x, ev.y, 18, { colors: ['#bff4ff', '#6fd6ff', '#ffffff'], speed: 3, life: 0.5, size: 0.08 });
            this.parts.push({ x: ev.x, y: ev.y, vx: 0, vy: 0, life: 0.4, t: 0, size: 1.0, kind: 'ring', color: '#9ee8ff', drag: 0, grow: 0 });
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
      const sc = (t.r || TANK_R) / TANK_R; c.scale(sc, sc);
      // Schatten
      const sg = c.createRadialGradient(ts * 0.1, ts * 0.13, ts * 0.1, ts * 0.1, ts * 0.13, ts * 0.56);
      sg.addColorStop(0, 'rgba(0,0,0,.38)'); sg.addColorStop(0.7, 'rgba(0,0,0,.16)'); sg.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = sg; c.beginPath(); c.arc(ts * 0.1, ts * 0.13, ts * 0.56, 0, TAU); c.fill();
      c.rotate(t.a);
      const L = 0.8 * ts, Wd = 0.66 * ts;
      // Ketten
      const tread = '#2a2a2e';
      c.fillStyle = tread;
      rrect(c, -L / 2, -Wd / 2, L, Wd * 0.26, ts * 0.06); c.fill();
      rrect(c, -L / 2, Wd / 2 - Wd * 0.26, L, Wd * 0.26, ts * 0.06); c.fill();
      c.strokeStyle = '#55555c'; c.lineWidth = Math.max(1, ts * 0.025);
      // Laufrollen
      c.fillStyle = '#3c3c42';
      for (const wy of [-Wd / 2 + Wd * 0.13, Wd / 2 - Wd * 0.13]) for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(-L * 0.33 + k * L * 0.22, wy, Wd * 0.09, 0, TAU); c.fill(); }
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
      // Glanzkante + Lüftungsgitter hinten
      c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = Math.max(1, ts * 0.02);
      c.beginPath(); c.moveTo(-L * 0.38, -Wd * 0.31); c.lineTo(L * 0.38, -Wd * 0.31); c.stroke();
      c.strokeStyle = shade(col, -0.4); c.lineWidth = Math.max(1, ts * 0.018);
      for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(-L * 0.4 + k * ts * 0.045, -Wd * 0.2); c.lineTo(-L * 0.4 + k * ts * 0.045, Wd * 0.2); c.stroke(); }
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
      if (t.T && (t.T.hp > 1)) {
        // Panzerplatten
        c.fillStyle = shade(col, -0.3); c.strokeStyle = shade(col, 0.25); c.lineWidth = Math.max(1, ts * 0.02);
        for (const sy of [-1, 1]) { rrect(c, -L * 0.42, sy * Wd * 0.3 - Wd * 0.07, L * 0.84, Wd * 0.14, ts * 0.03); c.fill(); c.stroke(); }
      }
      c.restore();
      // Turm
      c.save(); c.globalAlpha = alpha;
      c.translate(t.x * ts, t.y * ts); c.scale(sc, sc); c.rotate(t.ta);
      const rec = (t.recoil || 0) * ts * 0.08;
      const bg = c.createLinearGradient(0, -ts * 0.06, 0, ts * 0.06);
      bg.addColorStop(0, shade(col, -0.1)); bg.addColorStop(0.35, shade(col, 0.25)); bg.addColorStop(1, shade(col, -0.5));
      c.fillStyle = bg;
      rrect(c, ts * 0.05 - rec, -ts * 0.06, ts * 0.52, ts * 0.12, ts * 0.03); c.fill();
      c.fillStyle = shade(col, -0.3); c.fillRect(ts * 0.47 - rec, -ts * 0.078, ts * 0.1, ts * 0.156);
      c.fillStyle = 'rgba(0,0,0,.6)'; c.beginPath(); c.arc(ts * 0.57 - rec, 0, ts * 0.035, 0, TAU); c.fill();
      const g2 = c.createRadialGradient(-ts * 0.05, -ts * 0.06, ts * 0.02, 0, 0, ts * 0.24);
      g2.addColorStop(0, shade(col, 0.4)); g2.addColorStop(1, shade(col, -0.15));
      c.fillStyle = g2; c.beginPath(); c.arc(0, 0, ts * 0.22, 0, TAU); c.fill();
      c.strokeStyle = shade(col, -0.45); c.lineWidth = Math.max(1, ts * 0.025); c.stroke();
      c.fillStyle = shade(col, -0.25); c.beginPath(); c.arc(-ts * 0.05, 0, ts * 0.08, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.ellipse(-ts * 0.07, -ts * 0.1, ts * 0.08, ts * 0.04, -0.5, 0, TAU); c.fill();
      if (t.T && t.T.accent) { c.fillStyle = t.T.accent; c.beginPath(); c.arc(-ts * 0.05, 0, ts * 0.045, 0, TAU); c.fill(); }
      c.restore();
      if (t.T && t.T.crown) {
        c.save(); c.globalAlpha = alpha; c.translate(t.x * ts, (t.y - 0.05) * ts);
        const k = ts * 0.32;
        c.fillStyle = '#f2c14e'; c.strokeStyle = '#8a6a1c'; c.lineWidth = Math.max(1, ts * 0.025);
        c.beginPath(); c.moveTo(-k, k * 0.35); c.lineTo(-k, -k * 0.35); c.lineTo(-k * 0.5, 0); c.lineTo(0, -k * 0.6); c.lineTo(k * 0.5, 0); c.lineTo(k, -k * 0.35); c.lineTo(k, k * 0.35); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = '#e5484d'; c.beginPath(); c.arc(0, k * 0.05, k * 0.14, 0, TAU); c.fill();
        c.restore();
      }
      if (t.hurt > 0) {
        c.save(); c.globalAlpha = t.hurt * 0.7; c.fillStyle = '#ffffff';
        c.beginPath(); c.arc(t.x * ts, t.y * ts, (t.r || TANK_R) * ts * 1.1, 0, TAU); c.fill(); c.restore();
      }
      if (t.maxHp > 1 && t.alive && !(t.T && t.T.boss)) {
        const w = ts * 0.7, x0 = t.x * ts - w / 2, y0 = (t.y - t.r - 0.22) * ts;
        c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(x0, y0, w, ts * 0.08);
        c.fillStyle = '#f2c14e'; c.fillRect(x0, y0, w * t.hp / t.maxHp, ts * 0.08);
      }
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
        // gut sichtbar auf hellem und dunklem Boden: dunkler Rand, helle Füllung in Schützenfarbe
        const col = b.color || '#ffb21f';
        c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(ts * 0.04, ts * 0.06, ts * 0.13, ts * 0.07, 0, 0, TAU); c.fill();
        c.strokeStyle = col; c.globalAlpha = 0.5; c.lineWidth = ts * 0.07; c.lineCap = 'round';
        c.beginPath(); c.moveTo(-ts * 0.1, 0); c.lineTo(-ts * 0.32, 0); c.stroke(); c.globalAlpha = 1;
        rrect(c, -ts * 0.13, -ts * 0.07, ts * 0.26, ts * 0.14, ts * 0.07);
        c.fillStyle = '#16120e'; c.fill();
        rrect(c, -ts * 0.1, -ts * 0.042, ts * 0.2, ts * 0.084, ts * 0.042);
        c.fillStyle = col; c.fill();
        c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(-ts * 0.06, -ts * 0.03, ts * 0.12, ts * 0.022);
      }
      c.restore();
      // Punkte hinter dem Geschoss = wie oft es noch abprallt
      if (b.b > 0 && !b.rocket) {
        const ux = Math.cos(a), uy = Math.sin(a), n = Math.min(4, b.b);
        const col = n >= 2 ? '#ff5d3a' : '#ffd84d';
        for (let k = 0; k < n; k++) {
          const d = ts * (0.2 + k * 0.15), x = b.x * ts - ux * d, y = b.y * ts - uy * d;
          c.fillStyle = 'rgba(0,0,0,.55)'; c.beginPath(); c.arc(x, y, ts * 0.058, 0, TAU); c.fill();
          c.fillStyle = col; c.beginPath(); c.arc(x, y, ts * 0.04, 0, TAU); c.fill();
        }
      }
    }
    drawMissile(c, m) {
      const ts = this.ts;
      c.save(); c.translate(m.x * ts, m.y * ts); c.rotate(m.a); c.scale(1.45, 1.45);
      const fl = 0.35 + Math.random() * 0.2;
      const fg = c.createLinearGradient(-ts * (0.3 + fl), 0, -ts * 0.25, 0); fg.addColorStop(0, 'rgba(255,90,30,0)'); fg.addColorStop(0.6, 'rgba(255,170,60,.9)'); fg.addColorStop(1, '#fff6c8');
      c.fillStyle = fg; c.beginPath(); c.moveTo(-ts * 0.25, -ts * 0.08); c.lineTo(-ts * (0.3 + fl), 0); c.lineTo(-ts * 0.25, ts * 0.08); c.fill();
      c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(ts * 0.06, ts * 0.12, ts * 0.3, ts * 0.08, 0, 0, TAU); c.fill();
      c.fillStyle = '#5a5f6a'; c.beginPath(); c.moveTo(-ts * 0.24, -ts * 0.2); c.lineTo(-ts * 0.08, -ts * 0.08); c.lineTo(-ts * 0.08, ts * 0.08); c.lineTo(-ts * 0.24, ts * 0.2); c.fill();
      const bg = c.createLinearGradient(0, -ts * 0.09, 0, ts * 0.09); bg.addColorStop(0, '#ffffff'); bg.addColorStop(0.5, '#d9dde4'); bg.addColorStop(1, '#8d939e');
      c.fillStyle = bg; rrect(c, -ts * 0.26, -ts * 0.085, ts * 0.46, ts * 0.17, ts * 0.08); c.fill();
      c.fillStyle = '#e5333b'; c.beginPath(); c.moveTo(ts * 0.18, -ts * 0.085); c.quadraticCurveTo(ts * 0.36, 0, ts * 0.18, ts * 0.085); c.fill();
      c.fillStyle = '#f2c14e'; c.fillRect(-ts * 0.05, -ts * 0.085, ts * 0.05, ts * 0.17);
      c.restore();
    }
    drawMissileAim(c, al) {
      const ts = this.ts;
      let x = al.x, y = al.y; const dx = Math.cos(al.a), dy = Math.sin(al.a);
      let len = 0; while (len < 40 && x > 0.15 && y > 0.15 && x < W - 0.15 && y < H - 0.15) { x += dx * 0.1; y += dy * 0.1; len += 0.1; }
      c.save();
      c.strokeStyle = '#ff5a2a'; c.globalAlpha = 0.45 + 0.4 * al.charge; c.lineWidth = ts * 0.09; c.lineCap = 'round';
      c.setLineDash([ts * 0.25, ts * 0.18]); c.lineDashOffset = -this.time * ts * 3;
      c.beginPath(); c.moveTo(al.x * ts, al.y * ts); c.lineTo(x * ts, y * ts); c.stroke();
      c.setLineDash([]); c.globalAlpha = 0.12 + 0.2 * al.charge; c.fillStyle = '#ff5a2a';
      c.beginPath(); c.arc(x * ts, y * ts, E.MISSILE_BLAST * ts * (0.6 + 0.4 * al.charge), 0, TAU); c.fill();
      // Ladering um den Panzer
      c.globalAlpha = 1; c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = ts * 0.14;
      c.beginPath(); c.arc(al.x * ts, al.y * ts, ts * 0.62, 0, TAU); c.stroke();
      c.strokeStyle = al.charge > 0.98 ? '#ffffff' : '#ffb02e'; c.lineWidth = ts * 0.1;
      c.beginPath(); c.arc(al.x * ts, al.y * ts, ts * 0.62, -Math.PI / 2, -Math.PI / 2 + TAU * al.charge); c.stroke();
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
      // Wasser glitzert
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (G.grid[y * W + x] === '~') {
        const ph = this.time * 1.6 + x * 1.3 + y * 0.7, a = 0.5 + 0.5 * Math.sin(ph);
        c.fillStyle = 'rgba(255,255,255,' + (0.08 + a * 0.22) + ')';
        c.beginPath(); c.ellipse((x + 0.3 + 0.4 * ((ph * 0.13) % 1)) * ts, (y + 0.55) * ts, ts * 0.12 * a + ts * 0.02, ts * 0.025, 0, 0, TAU); c.fill();
      }
      if (aims) for (const al of aims) {
        if (al && al.missile) { this.drawMissileAim(c, al); continue; }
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
      // Wracks, die wiederbelebt werden können
      for (const p of G.players) {
        if (!p.down || (p.tank && p.tank.alive)) continue;
        const x = p.down.x * ts, y = p.down.y * ts, pulse = 0.5 + 0.5 * Math.sin(this.time * 5);
        c.save();
        c.strokeStyle = p.color; c.globalAlpha = 0.45 + pulse * 0.35; c.lineWidth = ts * 0.05; c.setLineDash([ts * 0.12, ts * 0.1]);
        c.beginPath(); c.arc(x, y, E.REVIVE_R * ts * 0.8, 0, TAU); c.stroke(); c.setLineDash([]);
        if (p.reviveP > 0) { c.globalAlpha = 1; c.strokeStyle = '#8ef0a8'; c.lineWidth = ts * 0.12; c.beginPath(); c.arc(x, y, ts * 0.55, -Math.PI / 2, -Math.PI / 2 + TAU * p.reviveP); c.stroke(); }
        c.globalAlpha = 0.9; c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x, y - ts * 0.75, ts * 0.2, 0, TAU); c.fill();
        c.fillStyle = '#e5484d'; c.fillRect(x - ts * 0.05, y - ts * 0.88, ts * 0.1, ts * 0.26); c.fillRect(x - ts * 0.13, y - ts * 0.8, ts * 0.26, ts * 0.1);
        c.restore();
      }
      // Extras: Plakette mit Symbol, Leuchtring am Boden, Name darunter, Restzeit-Ring
      for (const k of G.pickups || []) {
        const P = E.PICKUPS[k.kind]; if (!P) continue;
        const left = k.life - k.t, blink = left < 3 && Math.sin(this.time * 18) < 0;
        const bob = Math.sin(this.time * 3 + k.id) * ts * 0.06, x = k.x * ts, y = k.y * ts - ts * 0.08 + bob, R = ts * 0.36;
        c.save();
        for (let j = 0; j < 2; j++) { // pulsierende Ringe am Boden in der Extra-Farbe
          const ph = ((this.time * 0.9 + j * 0.5 + k.id * 0.13) % 1);
          c.globalAlpha = (1 - ph) * 0.55; c.strokeStyle = P.color; c.lineWidth = ts * 0.06;
          c.beginPath(); c.ellipse(k.x * ts, k.y * ts + ts * 0.18, ts * (0.35 + ph * 0.55), ts * (0.16 + ph * 0.26), 0, 0, TAU); c.stroke();
        }
        c.globalAlpha = 1;
        c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(k.x * ts + ts * 0.05, k.y * ts + ts * 0.2, ts * 0.3, ts * 0.12, 0, 0, TAU); c.fill();
        const g = c.createRadialGradient(x, y, 0, x, y, ts * 0.75); g.addColorStop(0, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g; c.beginPath(); c.arc(x, y, ts * 0.75, 0, TAU); c.fill();
        if (!blink) {
          drawItemIcon(c, k.kind, x, y, R);
          c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = ts * 0.05; // Restzeit
          c.beginPath(); c.arc(x, y, R + ts * 0.07, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(0, left / k.life)); c.stroke();
        }
        // Name
        c.font = '900 ' + Math.round(ts * 0.2) + 'px system-ui, -apple-system, sans-serif'; c.textAlign = 'center';
        const lw = c.measureText(P.label).width + ts * 0.18, ly = k.y * ts + ts * 0.46;
        c.fillStyle = 'rgba(20,16,10,.78)'; rrect(c, k.x * ts - lw / 2, ly - ts * 0.16, lw, ts * 0.24, ts * 0.1); c.fill();
        c.fillStyle = '#fff'; c.fillText(P.label, k.x * ts, ly + ts * 0.025);
        c.restore();
      }
      // Panzer (von oben nach unten sortiert)
      const tanks = G.tanks.filter((t) => t.alive).sort((a, b) => a.y - b.y);
      for (const t of tanks) {
        let alpha = 1;
        if (t.T && t.T.invisible) {
          const start = Math.max(0, 1 - Math.max(0, G.time - 1.5) / 1.2);
          alpha = Math.max(start, G.opts.difficulty === 'leicht' ? 0.16 : 0.05);
        }
        if (t.team === 'p') {
          const p = G.players[t.pIdx], bf = p && p.buffs;
          const auraCol = bf && (bf.rapid > 0 ? '#ffd34d' : bf.rubber > 0 ? '#5fdc7a' : bf.turbo > 0 ? '#6fd6ff' : null);
          if (auraCol) { c.save(); c.globalAlpha = 0.35 + 0.15 * Math.sin(this.time * 8); c.fillStyle = auraCol; c.beginPath(); c.arc(t.x * ts, t.y * ts, ts * 0.58, 0, TAU); c.fill(); c.restore(); if (bf.turbo > 0 && t.moving > 0.5 && Math.random() < 0.5) this.parts.push({ x: t.x - Math.cos(t.a) * 0.4, y: t.y - Math.sin(t.a) * 0.4, vx: 0, vy: 0, life: 0.4, t: 0, size: 0.07, color: 'rgba(160,230,255,.8)', drag: 0, grow: 0.3, kind: 'dot' }); }
        }
        this.drawTank(c, t, alpha);
        if (t.shield || t.shieldHit) {
          c.save(); const x = t.x * ts, y = t.y * ts;
          const g = c.createRadialGradient(x, y, ts * 0.3, x, y, ts * 0.62);
          g.addColorStop(0, 'rgba(140,225,255,0)'); g.addColorStop(1, 'rgba(140,225,255,' + (t.shield ? 0.55 : t.shieldHit * 0.8) + ')');
          c.fillStyle = g; c.beginPath(); c.arc(x, y, ts * 0.62, 0, TAU); c.fill();
          c.strokeStyle = 'rgba(220,250,255,.8)'; c.lineWidth = ts * 0.03; c.beginPath(); c.arc(x, y, ts * 0.6, this.time * 2, this.time * 2 + 1.2); c.stroke();
          c.restore();
        }
        if (t.guardT > 0) {
          c.save(); const x = t.x * ts, y = t.y * ts, R = E.GUARD_R * ts, end = t.guardT < 1 && Math.sin(this.time * 24) < 0;
          const g = c.createRadialGradient(x, y, R * 0.45, x, y, R);
          g.addColorStop(0, 'rgba(120,200,255,0)'); g.addColorStop(0.8, 'rgba(120,200,255,' + (end ? 0.12 : 0.28) + ')'); g.addColorStop(1, 'rgba(200,240,255,' + (end ? 0.3 : 0.75) + ')');
          c.fillStyle = g; c.beginPath(); c.arc(x, y, R, 0, TAU); c.fill();
          c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = ts * 0.035;
          for (let j = 0; j < 3; j++) { const a0 = this.time * 3 + j * TAU / 3; c.beginPath(); c.arc(x, y, R, a0, a0 + 0.8); c.stroke(); }
          c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(x - R * 0.3, y - R * 0.45, R * 0.35, R * 0.13, -0.5, 0, TAU); c.fill();
          c.restore();
        }
        if (t.spawnFx) { c.save(); c.globalAlpha = t.spawnFx; c.strokeStyle = '#b8f5c8'; c.lineWidth = ts * 0.08; c.beginPath(); c.arc(t.x * ts, t.y * ts, ts * (1.2 - t.spawnFx * 0.6), 0, TAU); c.stroke(); c.restore(); }
        if (t.team === 'p') {
          c.fillStyle = t.color; c.font = '800 ' + Math.round(ts * 0.3) + 'px -apple-system, system-ui, sans-serif'; c.textAlign = 'center';
          c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = ts * 0.08; c.lineJoin = 'round';
          const lbl = 'P' + (t.pIdx + 1);
          c.strokeText(lbl, t.x * ts, (t.y - 0.55) * ts); c.fillText(lbl, t.x * ts, (t.y - 0.55) * ts);
        }
      }
      for (const b of G.bullets) this.drawBullet(c, b);
      for (const m of G.missiles || []) {
        this.drawMissile(c, m);
        if (Math.random() < 0.9) this.parts.push({ x: m.x - Math.cos(m.a) * 0.35, y: m.y - Math.sin(m.a) * 0.35, vx: (Math.random() - 0.5) * 0.4, vy: (Math.random() - 0.5) * 0.4, life: 0.9, t: 0, size: 0.12, color: 'rgba(225,225,225,.55)', drag: 0.5, grow: 0.5, kind: 'dot', top: true });
      }
      // Klötze über den Panzern
      c.drawImage(this.blocks, 0, -ts);
      // Extra-Kisten funkeln
      if (G.hidden) for (const i of G.hidden.keys()) {
        if (G.grid[i] !== 'b') continue;
        const x = i % W, y = (i - x) / W, ph = (this.time * 0.8 + hash(x, y) * 5) % 1.6;
        if (ph > 1) continue;
        const sx2 = (x + 0.15 + hash(x * 3, y + Math.floor(this.time * 0.8 + hash(x, y) * 5)) * 0.7) * ts, sy2 = (y - 0.2 + hash(x, y * 3 + Math.floor(this.time * 0.8 + hash(x, y) * 5)) * 0.6) * ts;
        const r2 = ts * 0.16 * Math.sin(ph * Math.PI);
        c.fillStyle = 'rgba(255,255,255,.95)'; c.beginPath();
        c.moveTo(sx2, sy2 - r2); c.lineTo(sx2 + r2 * 0.25, sy2 - r2 * 0.25); c.lineTo(sx2 + r2, sy2); c.lineTo(sx2 + r2 * 0.25, sy2 + r2 * 0.25);
        c.lineTo(sx2, sy2 + r2); c.lineTo(sx2 - r2 * 0.25, sy2 + r2 * 0.25); c.lineTo(sx2 - r2, sy2); c.lineTo(sx2 - r2 * 0.25, sy2 - r2 * 0.25); c.fill();
      }
      // Glut nach Raketen: solange sie glüht, kann der Partner mit seiner Rakete die Team-Combo auslösen
      for (const o of G.blasts || []) {
        const k = 1 - o.t / o.life, x = o.x * ts, y = o.y * ts, R = o.r * ts, pc = G.players[o.p] ? G.players[o.p].color : '#ff9a3d';
        c.save();
        const g = c.createRadialGradient(x, y, 0, x, y, R);
        g.addColorStop(0, 'rgba(255,170,60,' + 0.22 * k + ')'); g.addColorStop(0.75, 'rgba(255,110,40,' + 0.14 * k + ')'); g.addColorStop(1, 'rgba(255,80,30,0)');
        c.fillStyle = g; c.beginPath(); c.arc(x, y, R, 0, TAU); c.fill();
        c.globalAlpha = 0.35 + 0.4 * k * (0.6 + 0.4 * Math.sin(this.time * 10)); c.strokeStyle = pc; c.lineWidth = ts * 0.07; c.setLineDash([ts * 0.25, ts * 0.15]); c.lineDashOffset = this.time * ts;
        c.beginPath(); c.arc(x, y, R, 0, TAU); c.stroke();
        c.restore();
        if (Math.random() < 0.5 * k) this.parts.push({ x: o.x + (Math.random() - 0.5) * o.r * 1.4, y: o.y + (Math.random() - 0.5) * o.r * 1.4, vx: 0, vy: -0.6, life: 0.6, t: 0, size: 0.06, color: 'rgba(255,190,80,.9)', drag: 0, grow: 0.2, kind: 'dot' });
      }
      // Mega-Explosion: kurzer greller Feuerball
      if (this.mega) {
        const m = this.mega; m.t += dt; const k = m.t / 0.9;
        if (k >= 1) this.mega = null;
        else {
          c.save(); const x = m.x * ts, y = m.y * ts, R = m.r * ts * (0.5 + k * 0.7);
          const g = c.createRadialGradient(x, y, 0, x, y, R);
          g.addColorStop(0, 'rgba(255,255,255,' + (1 - k) + ')'); g.addColorStop(0.35, 'rgba(255,230,120,' + 0.8 * (1 - k) + ')'); g.addColorStop(0.7, 'rgba(255,120,60,' + 0.5 * (1 - k) + ')'); g.addColorStop(1, 'rgba(255,60,120,0)');
          c.fillStyle = g; c.beginPath(); c.arc(x, y, R, 0, TAU); c.fill(); c.restore();
        }
      }
      for (const m of G.missiles || []) this.drawMissile(c, m); // Raketen fliegen über die Klötze
      this.drawAmbient(c);
      this.drawWeather(c, dt);
      if (th.dark) this.drawDark(c, dt);
      // Licht: warmer Schein oben links, dunklere Ecken
      if (!this.light || this.light.width !== Math.round(W * ts)) {
        const lc = this.light = document.createElement('canvas'); lc.width = Math.round(W * ts); lc.height = Math.round(H * ts);
        const l = lc.getContext('2d');
        const g1 = l.createRadialGradient(lc.width * 0.3, lc.height * 0.2, 0, lc.width * 0.3, lc.height * 0.2, lc.width * 0.8);
        g1.addColorStop(0, 'rgba(255,244,214,.14)'); g1.addColorStop(0.5, 'rgba(255,244,214,0)'); g1.addColorStop(1, 'rgba(0,0,0,0)');
        l.fillStyle = g1; l.fillRect(0, 0, lc.width, lc.height);
        const g2 = l.createRadialGradient(lc.width / 2, lc.height / 2, lc.height * 0.45, lc.width / 2, lc.height / 2, lc.width * 0.62);
        g2.addColorStop(0, 'rgba(0,0,0,0)'); g2.addColorStop(1, 'rgba(10,5,0,.3)');
        l.fillStyle = g2; l.fillRect(0, 0, lc.width, lc.height);
      }
      c.drawImage(this.light, 0, 0);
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
  // ---------- Wetter, Licht und Dunkelheit ----------
  Renderer.prototype.drawAmbient = function (c) {
    const th = this.theme, ts = this.ts, t = this.time;
    if (th.light === 'window') { // Sonnenlicht fällt schräg durchs Fenster und wandert langsam
      c.save(); c.globalCompositeOperation = 'screen';
      for (let k = 0; k < 2; k++) {
        const x0 = (3 + k * 8 + Math.sin(t * 0.05 + k) * 1.5) * ts, w = (3.2 - k * 0.8) * ts;
        const g = c.createLinearGradient(x0, 0, x0 + w + 5 * ts, H * ts); g.addColorStop(0, 'rgba(255,240,200,.16)'); g.addColorStop(1, 'rgba(255,240,200,.04)');
        c.fillStyle = g; c.beginPath(); c.moveTo(x0, 0); c.lineTo(x0 + w, 0); c.lineTo(x0 + w + 5 * ts, H * ts); c.lineTo(x0 + 5 * ts, H * ts); c.closePath(); c.fill();
      }
      c.restore();
    } else if (th.light === 'projector') { // Lichtkegel vom Beamer
      c.save(); c.globalCompositeOperation = 'screen';
      const fl = 0.9 + 0.1 * Math.sin(t * 13) * Math.sin(t * 3.1);
      const g = c.createLinearGradient(0, 0, 0, H * ts); g.addColorStop(0, 'rgba(255,250,230,' + 0.2 * fl + ')'); g.addColorStop(1, 'rgba(255,250,230,.02)');
      c.fillStyle = g; c.beginPath(); c.moveTo((W / 2 - 1) * ts, 0); c.lineTo((W / 2 + 1) * ts, 0); c.lineTo((W / 2 + 6) * ts, H * ts); c.lineTo((W / 2 - 6) * ts, H * ts); c.closePath(); c.fill();
      c.restore();
    }
  };
  Renderer.prototype.drawWeather = function (c, dt) {
    const th = this.theme, ts = this.ts, type = th.weather, wx = this.wx; if (!type) return;
    const R = Math.random;
    c.save(); c.beginPath(); c.rect(0, 0, W * ts, H * ts); c.clip();
    const want = { dust: 45, motes: 34, chalk: 26, drizzle: 70, storm: 230, snow: 150, mine: 40, fireworks: 0 }[type] || 0;
    while (wx.length < want) {
      const p = { x: R() * (W + 2) - 1, y: R() * (H + 2) - 1, s: R(), ph: R() * TAU, t: R() * 0.5 };
      wx.push(p);
    }
    this.wxT += dt;
    c.save();
    if (type === 'dust' || type === 'mine' || type === 'motes' || type === 'chalk') {
      const gust = type === 'dust' ? Math.max(0, Math.sin(this.time * 0.35)) ** 8 : 0;
      for (const p of wx) {
        if (type === 'dust') { p.x += dt * (0.5 + p.s * 0.8 + gust * 6); p.y += dt * Math.sin(this.time + p.ph) * 0.2; }
        else if (type === 'mine') { p.y += dt * (0.25 + p.s * 0.35); p.x += dt * Math.sin(this.time * 0.7 + p.ph) * 0.1; }
        else { p.x += dt * Math.sin(this.time * 0.3 + p.ph) * 0.15; p.y += dt * Math.cos(this.time * 0.25 + p.ph) * 0.12 - dt * 0.05; }
        if (p.x > W + 1) p.x = -1; if (p.x < -1) p.x = W + 1; if (p.y > H + 1) p.y = -1; if (p.y < -1) p.y = H + 1;
        const tw = type === 'motes' || type === 'chalk' ? 0.4 + 0.6 * Math.abs(Math.sin(this.time * 1.3 + p.ph)) : 1;
        c.globalAlpha = (type === 'dust' ? 0.35 + gust * 0.3 : type === 'mine' ? 0.4 : 0.55) * tw;
        c.fillStyle = type === 'dust' ? '#fff3d0' : type === 'mine' ? '#d9d0c0' : '#fffbea';
        const sz = (type === 'dust' ? 0.025 + p.s * 0.03 : 0.02 + p.s * 0.03) * ts;
        if (type === 'chalk' && Math.abs(p.x - W / 2) > 1 + p.y * 0.38) continue; // Kreidestaub nur im Beamerlicht
        c.fillRect(p.x * ts, p.y * ts, sz, sz);
      }
    } else if (type === 'snow') {
      for (const p of wx) {
        p.y += dt * (0.5 + p.s * 0.8); p.x += dt * (0.25 + Math.sin(this.time * 0.8 + p.ph) * 0.35);
        if (p.y > H + 1) { p.y = -1; p.x = R() * (W + 2) - 1; } if (p.x > W + 1) p.x = -1;
        c.globalAlpha = 0.55 + p.s * 0.4; c.fillStyle = '#ffffff';
        c.beginPath(); c.arc(p.x * ts, p.y * ts, (0.025 + p.s * 0.05) * ts, 0, TAU); c.fill();
      }
    } else if (type === 'drizzle' || type === 'storm') {
      const storm = type === 'storm', vx = storm ? 4.5 + Math.sin(this.time * 0.4) * 1.5 : 1, vy = storm ? 13 : 9, len = storm ? 0.055 : 0.035;
      c.strokeStyle = storm ? 'rgba(210,225,240,.5)' : 'rgba(220,235,255,.38)'; c.lineWidth = Math.max(1, ts * 0.025); c.lineCap = 'round';
      c.beginPath();
      for (const p of wx) {
        p.t += dt;
        const life = 0.25 + p.s * 0.35;
        if (p.t >= life) { // Tropfen landet: kleiner Spritzring
          if (R() < (storm ? 0.35 : 0.5)) this.parts.push({ x: p.x, y: p.y, vx: 0, vy: 0, life: 0.25, t: 0, size: 0.16, kind: 'ring', color: 'rgba(230,240,255,.5)', drag: 0, grow: 0 });
          p.x = R() * (W + 4) - (storm ? 3 : 1); p.y = R() * (H + 1) - 0.5; p.t = 0;
        }
        const k = p.t / life, x = p.x - vx * (life - p.t) * 0.12, y = p.y - vy * (life - p.t) * 0.12;
        if (k < 0.05) continue;
        c.moveTo(x * ts, y * ts); c.lineTo((x - vx * len) * ts, (y - vy * len) * ts);
      }
      c.stroke();
      if (storm) { // Blitze
        this.boltT -= dt;
        if (this.boltT <= 0) { this.bolt = 1; this.thunder = true; this.boltT = 7 + R() * 9; }
        if (this.bolt > 0) {
          this.bolt = Math.max(0, this.bolt - dt * 2.2);
          const fl = this.bolt > 0.75 || (this.bolt > 0.4 && this.bolt < 0.55) ? 1 : 0.35;
          c.globalAlpha = this.bolt * 0.45 * fl; c.fillStyle = '#eef4ff'; c.fillRect(-ts, -ts, (W + 2) * ts, (H + 2) * ts);
        }
      }
    } else if (type === 'fireworks') {
      this.fwT = (this.fwT || 2) - dt;
      if (this.fwT <= 0) {
        this.fwT = 2.2 + R() * 3.5;
        const x = 2 + R() * (W - 4), y = 1.5 + R() * (H - 3), col = LAMP_COLS[Math.floor(R() * LAMP_COLS.length)];
        for (let i = 0; i < 46; i++) { const a = R() * TAU, sp = 2 + R() * 2.2; this.parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1 + R() * 0.6, t: 0, size: 0.05, color: i % 4 ? col : '#ffffff', drag: 1.6, grow: 0, kind: 'dot' }); }
        this.addLight(x, y, 4.5, col, 1.1, 0.7); this.firework = true;
      }
    }
    c.restore(); c.restore();
  };
  Renderer.prototype.drawDark = function (c, dt) {
    const th = this.theme, ts = this.ts, G = this.game, fw = Math.round(W * ts), fh = Math.round(H * ts);
    if (!this.darkCv) this.darkCv = document.createElement('canvas');
    const cv = this.darkCv; if (cv.width !== fw || cv.height !== fh) { cv.width = fw; cv.height = fh; }
    const d = cv.getContext('2d');
    d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, fw, fh);
    d.fillStyle = 'rgba(8,8,22,' + th.dark * (1 - Math.min(1, this.bolt || 0) * 0.85) + ')'; d.fillRect(0, 0, fw, fh);
    d.globalCompositeOperation = 'destination-out';
    const hole = (x, y, r, a) => { if (r <= 0 || a <= 0) return; const g = d.createRadialGradient(x * ts, y * ts, 0, x * ts, y * ts, r * ts); g.addColorStop(0, 'rgba(0,0,0,' + a + ')'); g.addColorStop(0.55, 'rgba(0,0,0,' + a * 0.6 + ')'); g.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = g; d.beginPath(); d.arc(x * ts, y * ts, r * ts, 0, TAU); d.fill(); };
    const cone = (x, y, a, len, spread, al) => { const g = d.createRadialGradient(x * ts, y * ts, ts * 0.3, x * ts, y * ts, len * ts); g.addColorStop(0, 'rgba(0,0,0,' + al + ')'); g.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = g; d.beginPath(); d.moveTo(x * ts, y * ts); d.arc(x * ts, y * ts, len * ts, a - spread, a + spread); d.closePath(); d.fill(); };
    for (const l of this.lamps || []) hole(l.x, l.y, 3.4, 0.9 * (0.88 + 0.12 * Math.sin(this.time * 7 + l.ph) * Math.sin(this.time * 2.3 + l.ph)));
    for (const t of G.tanks) {
      if (!t.alive || (t.T && t.T.invisible)) continue;
      if (t.team === 'p') { hole(t.x, t.y, 1.8, 0.9); cone(t.x, t.y, t.ta, 6, 0.42, 0.85); }
      else { hole(t.x, t.y, 1.1, 0.55); cone(t.x, t.y, t.ta, 2.6, 0.3, 0.45); }
    }
    for (const b of G.bullets) hole(b.x, b.y, 0.8, 0.7);
    for (const m of G.missiles || []) hole(m.x, m.y, 2.2, 0.9);
    for (const k of G.pickups || []) hole(k.x, k.y, 1.1, 0.75);
    for (const o of G.blasts || []) hole(o.x, o.y, o.r * 1.1, 0.6 * (1 - o.t / o.life));
    const keep = [];
    for (const L of this.lights) { L.t += dt; if (L.t >= L.life) continue; keep.push(L); const k = L.t / L.life; hole(L.x, L.y, L.r * (0.7 + 0.3 * k), L.a * (1 - k)); }
    this.lights = keep;
    c.drawImage(cv, 0, 0);
    // farbiges Licht und Laternen
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const l of this.lamps || []) {
      const fl = 0.85 + 0.15 * Math.sin(this.time * 7 + l.ph), x = l.x * ts, y = (l.y - 0.22) * ts;
      const g = c.createRadialGradient(x, y, 0, x, y, ts * 3); g.addColorStop(0, hexA(l.col, 0.17 * fl)); g.addColorStop(1, hexA(l.col, 0));
      c.fillStyle = g; c.beginPath(); c.arc(x, y, ts * 3, 0, TAU); c.fill();
      c.fillStyle = hexA(l.col, 0.95); c.beginPath(); c.arc(x, y, ts * 0.14, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.arc(x, y, ts * 0.06, 0, TAU); c.fill();
    }
    for (const L of this.lights) if (L.col && L.col !== '#ffd9a0') { const k = L.t / L.life, x = L.x * ts, y = L.y * ts, r = L.r * ts; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, hexA(L.col, 0.3 * (1 - k))); g.addColorStop(1, hexA(L.col, 0)); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
    c.restore();
  };
  function hexA(hex, a) { const n = parseInt(hex.slice(1), 16); return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + Math.max(0, a).toFixed(3) + ')'; }

  window.TankRenderer = Renderer;
  window.tankItemIcon = drawItemIcon;
  window.tankItemCrate = drawItemCrate;
  window.TANK_THEMES = THEMES;
  window.tankShade = shade;
})();
