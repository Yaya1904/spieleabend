// Blechpanzer – Zeichnen (Canvas 2D, Spielzeug-Look)
(function () {
  'use strict';
  const E = window.TankEngine;
  const { TANK_R } = E;
  let W = 22, H = 15; // Kartengröße der aktuellen Mission
  const syncWH = () => { W = E.W; H = E.H; };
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
  Object.assign(THEMES, {
    forest: {
      floor: '#5f8f3e', speck: ['#557f37', '#6c9c47', '#4c7431', '#7aa951', '#e8e3a0', '#f2a7c3'], frame: '#6b4a2a', frameDark: '#4a311b', frameLight: '#8a6238', blockStyle: 'tree', meadow: true,
      blocks: ['#3f7d3a', '#4a8a3f', '#356d33', '#5a9446'], crate: '#b98a52', hole: '#2a6f86', holeEdge: '#7b8f55', track: 'rgba(60,40,15,.32)', scorch: 'rgba(30,25,10,.5)', bg: '#16200f', weather: 'leaves', light: 'sun',
    },
    dusk: {
      floor: '#58783c', speck: ['#4e6c35', '#5f8442', '#46632f', '#d9a34a'], frame: '#6b4a2a', frameDark: '#4a311b', frameLight: '#8a6238', blockStyle: 'tree', meadow: true,
      blocks: ['#3c6f36', '#4a7a3a', '#33602f', '#5a8441'], crate: '#b98a52', hole: '#285f78', holeEdge: '#6c7c4a', track: 'rgba(50,35,15,.34)', scorch: 'rgba(30,25,10,.5)', bg: '#1a140e', weather: 'fireflies', dark: 0.32, lamp: '#ffcf7a',
    },
    night: {
      floor: '#3f5a36', speck: ['#36502f', '#47653c', '#2f4729', '#9fd6ff'], frame: '#4a3a2a', frameDark: '#33281b', frameLight: '#665038', blockStyle: 'tree', meadow: true,
      blocks: ['#2f5a33', '#3a6638', '#28502c', '#41703c'], crate: '#a07a4a', hole: '#2f6f96', holeEdge: '#55684a', track: 'rgba(210,230,190,.22)', scorch: 'rgba(10,15,10,.55)', bg: '#0b1010', weather: 'fireflies', dark: 0.58, lamp: '#9fe8ff',
    },
    deepnight: {
      floor: '#33473c', speck: ['#2c3f35', '#3b5244', '#26372e', '#9fb7d6'], frame: '#3a3030', frameDark: '#262020', frameLight: '#544646', blockStyle: 'tree', meadow: true,
      blocks: ['#26442c', '#2f4f33', '#213c27', '#365a3a'], crate: '#8a6a44', hole: '#22445e', holeEdge: '#4a5a48', track: 'rgba(210,230,200,.2)', scorch: 'rgba(5,10,5,.55)', bg: '#06080a', weather: 'fireflies', dark: 0.9, blackout: true,
    },
    river: {
      floor: '#6f9c4c', speck: ['#62903f', '#7aa955', '#5a8538', '#e8e3a0', '#ffffff'], frame: '#6b4a2a', frameDark: '#4a311b', frameLight: '#8a6238', blockStyle: 'tree', meadow: true,
      blocks: ['#3f7d3a', '#4a8a3f', '#356d33', '#5a9446'], crate: '#b98a52', hole: '#2f86b8', holeEdge: '#d8c690', track: 'rgba(60,40,15,.3)', scorch: 'rgba(30,25,10,.5)', bg: '#13202a', weather: 'leaves', light: 'sun',
    },
    swamp: {
      floor: '#5a6438', speck: ['#4e5832', '#667044', '#434b2b', '#7c7a4a', '#9fb066'], frame: '#4a3a2a', frameDark: '#33281b', frameLight: '#665038', blockStyle: 'tree',
      blocks: ['#3d5a34', '#47663b', '#33502e', '#52703f'], crate: '#8f7048', hole: '#36584a', holeEdge: '#6b7448', track: 'rgba(30,26,12,.42)', scorch: 'rgba(20,20,10,.55)', bg: '#10140c', weather: 'mist', dark: 0.2, lamp: '#d9f28a',
    },
    mountain: {
      floor: '#d9e3ee', speck: ['#ffffff', '#c6d3e2', '#eef3f9', '#b8c7d9'], frame: '#6b7482', frameDark: '#4f5763', frameLight: '#8d97a6', blockStyle: 'rock', snowCap: true, chasm: true,
      blocks: ['#7f8794', '#8d95a1', '#737b88', '#99a1ad'], crate: '#b98a52', hole: '#1a2433', holeEdge: '#f4f8fc', track: 'rgba(80,110,150,.38)', scorch: 'rgba(40,45,60,.45)', bg: '#16202c', weather: 'snow', light: 'sun',
    },
    castle: {
      floor: '#4a4540', cobble: true, cobbleCol: '#857c6e', speck: ['#7d776c', '#97907f', '#6f695f'], frame: '#4f4a52', frameDark: '#36323a', frameLight: '#6d6772', blockStyle: 'stone',
      blocks: ['#8f8a84', '#a09a92', '#7f7a74', '#96918a'], crate: '#a07a4a', hole: '#2f6f96', holeEdge: '#a8a196', track: 'rgba(40,30,20,.3)', scorch: 'rgba(20,15,10,.55)', bg: '#141018', weather: 'embers', dark: 0.35, lamp: '#ff9a4d',
    },
  });
  const TONE_COLS = ['#ff5d6c', '#ffb02e', '#ffe14d', '#5fdc7a', '#4fb7ff'];
  const LAMP_COLS = ['#ff6b8a', '#ffd34d', '#6fd6ff', '#8ef08e', '#c58af9'];

  function shade(hex, f) {
    let r, g, b;
    if (hex[0] === '#') { const n = parseInt(hex.slice(1), 16); r = (n >> 16) & 255; g = (n >> 8) & 255; b = n & 255; }
    else { const m = hex.match(/[\d.]+/g) || [0, 0, 0]; r = +m[0]; g = +m[1]; b = +m[2]; } // auch 'rgb(r,g,b)' (z. B. schon einmal getönt)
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
      syncWH();
      let dpr = Math.min(window.devicePixelRatio || 1, 3);
      // mindestens ~2560 Pixel breit rendern (scharf auf großen Fernsehern)
      if (cssW * dpr < 2560) dpr = Math.min(3, 2560 / Math.max(1, cssW));
      this.cv.style.width = cssW + 'px'; this.cv.style.height = cssH + 'px';
      this.cv.width = Math.round(cssW * dpr); this.cv.height = Math.round(cssH * dpr);
      this.dpr = dpr;
      // Spielfeld füllt die ganze Fläche bis auf den schmalen Rahmen (0.3 Kacheln). Die Anzeige liegt durchsichtig darüber;
      // bleibt oben und unten Platz (iPad), rückt das Feld um die Höhe der Anzeige nach unten.
      this.ts = Math.min(this.cv.width / (W + 0.7), this.cv.height / (H + 0.7));
      const free = this.cv.height - (H + 0.7) * this.ts, top = Math.min(free, (this.hudH || 0) * dpr);
      this.ox = (this.cv.width - W * this.ts) / 2; this.oy = 0.35 * this.ts + top + (free - top) / 2;
      if (this.game) this.buildStatic(true);
    }
    setGame(game, theme) {
      syncWH();
      this.game = game; this.theme = THEMES[theme] || THEMES.sand; this.themeName = theme;
      this.doomT = undefined; this.doomLine = -1; this.doomDragT = 0; this.doomFox = 0; this.doomReady = false; this.doomHook = false;
      this.parts = []; this.freed = []; this.helpAn = []; this.poolSm = new Map(); this.cageShake = 0; this.cageCall = 3; this.stamps = new Map(); this.wx = []; this.wxPools = {}; this.wxTypes = String((game.level && game.level.weather) || this.theme.weather || '').split('+').filter(Boolean); this.wxT = 0; this.bolt = 0; this.boltT = 6 + Math.random() * 6; this.lights = [];
      this.buildStatic(false); this.buildLamps();
      const L = game.level || {};
      this.cameo = L.cameo ? { t: 0, idle: 0, go: false, dur: L.cameo.dur || 5.4, x0: L.cameo.from[0], y0: L.cameo.from[1], x1: L.cameo.to[0], y1: L.cameo.to[1] } : null;
    }
    // „Fast erwischt“: Der Baron steht beim Reinfahren noch im Raum und braust los, sobald das Spiel beginnt
    cameoGo() { const cm = this.cameo; if (cm && !cm.go) { cm.go = true; cm.t = 0; } }
    cameoLevel() { const cm = this.cameo; return cm && cm.go && cm.t < cm.dur ? Math.min(1, cm.t * 2, (cm.dur - cm.t) * 1.5) : cm && !cm.go ? 0.25 : 0; }
    buildStatic(keepDecal) {
      syncWH();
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
          c.fillStyle = shade(th.cobbleCol || '#9aa3ae', (hash(x, y) - 0.5) * (th.cobbleCol ? 0.35 : 0.25));
          rrect(c, cx + 1.5, cy + 1.5, ts / 3 - 3, ts / 3 - 3, ts * 0.06); c.fill();
        }
        if (!th.cobbleCol) for (let i = 0; i < 45; i++) { // Schneewehen (nur Winter)
          const x = rnd() * fw, y = rnd() * fh, r = (0.5 + rnd() * 1.4) * ts;
          const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(250,252,255,.95)'); g.addColorStop(0.6, 'rgba(240,245,252,.7)'); g.addColorStop(1, 'rgba(240,245,252,0)');
          c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
        }
      }
      const G0 = this.game;
      if (G0 && G0.mud && G0.mud.size) { // Schlamm: dunkle, glänzende Pfützen, die ineinanderlaufen
        for (const i of G0.mud) {
          const x = (i % W + 0.5) * ts, y = (((i / W) | 0) + 0.5) * ts;
          for (let k = 0; k < 3; k++) {
            const ox = (hash(i, k) - 0.5) * ts * 0.5, oy = (hash(k, i) - 0.5) * ts * 0.5, r = ts * (0.55 + hash(i + 7, k) * 0.25);
            const g = c.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
            g.addColorStop(0, 'rgba(58,44,26,.95)'); g.addColorStop(0.7, 'rgba(70,54,30,.85)'); g.addColorStop(1, 'rgba(70,54,30,0)');
            c.fillStyle = g; c.beginPath(); c.arc(x + ox, y + oy, r, 0, TAU); c.fill();
          }
        }
        for (const i of G0.mud) { // Glanzlichter und Blasen
          const x = (i % W + 0.3 + hash(i, 3) * 0.4) * ts, y = (((i / W) | 0) + 0.3 + hash(3, i) * 0.4) * ts;
          c.fillStyle = 'rgba(255,240,200,.12)'; c.beginPath(); c.ellipse(x, y, ts * 0.16, ts * 0.05, -0.4, 0, TAU); c.fill();
          c.strokeStyle = 'rgba(30,22,12,.6)'; c.lineWidth = Math.max(1, ts * 0.02); c.beginPath(); c.arc(x + ts * 0.15, y + ts * 0.12, ts * 0.05, 0, TAU); c.stroke();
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
      if (th.meadow) { // Wiese: dunklere Flecken, Grasbüschel, Blumen, Pilze
        for (let i = 0; i < W * H * 0.5; i++) {
          const x = rnd() * fw, y = rnd() * fh, r = (0.8 + rnd() * 1.8) * ts;
          const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rnd() < 0.5 ? 'rgba(30,60,15,.16)' : 'rgba(200,220,120,.1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
          c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
        }
        c.lineCap = 'round';
        for (let i = 0; i < W * H * 3; i++) {
          const x = rnd() * fw, y = rnd() * fh, l = (0.08 + rnd() * 0.1) * ts;
          c.strokeStyle = rnd() < 0.5 ? 'rgba(40,80,20,.45)' : 'rgba(150,200,90,.4)'; c.lineWidth = Math.max(1, ts * 0.018);
          c.beginPath(); c.moveTo(x, y); c.lineTo(x - l * 0.3, y - l); c.moveTo(x, y); c.lineTo(x + l * 0.35, y - l * 0.9); c.stroke();
        }
        for (let i = 0; i < W * H * 0.35; i++) {
          const x = rnd() * fw, y = rnd() * fh, col = ['#fff6d6', '#ffd34d', '#f2a7c3', '#c9b6ff'][i % 4], r = ts * 0.035;
          c.fillStyle = col; for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(x + Math.cos(k * 1.26) * r, y + Math.sin(k * 1.26) * r, r * 0.8, 0, TAU); c.fill(); }
          c.fillStyle = '#e0a020'; c.beginPath(); c.arc(x, y, r * 0.6, 0, TAU); c.fill();
        }
        for (let i = 0; i < W * H * 0.04; i++) {
          const x = rnd() * fw, y = rnd() * fh, r = ts * (0.07 + rnd() * 0.04);
          c.fillStyle = '#efe6d2'; c.fillRect(x - r * 0.3, y, r * 0.6, r * 0.9);
          c.fillStyle = '#d93a2f'; c.beginPath(); c.arc(x, y, r, Math.PI, 0); c.fill();
          c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x - r * 0.4, y - r * 0.45, r * 0.16, 0, TAU); c.arc(x + r * 0.3, y - r * 0.6, r * 0.13, 0, TAU); c.fill();
        }
      }
      this.buildBack(f);
      // Pfützen gehören zum Boden
      const G = this.game;
      // Zielfeld (Flagge) mit Schachbrett
      if (G.goal && G.goal.size) for (const i of G.goal) {
        const x = i % W, y = (i / W) | 0;
        for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) { c.fillStyle = (a + b) % 2 ? 'rgba(255,255,255,.75)' : 'rgba(20,20,20,.7)'; c.fillRect((x + a / 4) * ts, (y + b / 4) * ts, ts / 4, ts / 4); }
      }
      // Kontaktschatten (Umgebungsverdeckung) rund um alle Klötze
      c.save(); c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = ts * 0.45; c.fillStyle = 'rgba(0,0,0,.5)';
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ('#ETYV'.includes(G.cell(x, y))) c.fillRect(x * ts + ts * 0.08, y * ts + ts * 0.08, ts * 0.84, ts * 0.84); // Zerstörbares bekommt seinen Kontaktschatten in buildBlocks, damit nach dem Zerbrechen kein dunkles Feld bleibt
      c.restore();
      this.drawWater(c);
      // Abziehbilder (Spuren, Brandflecken)
      if (!keepDecal || this.decal.width !== fw) { this.decal.width = fw; this.decal.height = fh; }
      this.buildBlocks();
    }
    // Umland: Der Boden des Raums läuft gespiegelt bis an den Bildrand weiter, abgedunkelt, damit das Feld hervortritt (kein schwarzer Rahmen).
    buildBack(f) {
      const b = this.back || (this.back = document.createElement('canvas')), cw = this.cv.width, ch = this.cv.height;
      if (b.width !== cw || b.height !== ch) { b.width = cw; b.height = ch; }
      const c = b.getContext('2d'), fw = f.width, fh = f.height, ox = Math.round(this.ox), oy = Math.round(this.oy);
      c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = this.theme.floor; c.fillRect(0, 0, cw, ch);
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
        const x = ox + i * fw, y = oy + j * fh; if (x >= cw || y >= ch || x + fw <= 0 || y + fh <= 0) continue;
        c.setTransform(i ? -1 : 1, 0, 0, j ? -1 : 1, i ? x + fw : x, j ? y + fh : y); c.drawImage(f, 0, 0);
      }
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.fillStyle = 'rgba(8,10,18,.42)'; c.fillRect(0, 0, cw, ch);
      const g = c.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * 0.45, cw / 2, ch / 2, Math.hypot(cw, ch) * 0.56);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.5)'); c.fillStyle = g; c.fillRect(0, 0, cw, ch);
    }
    // Wasser: weiches Ufer, Tiefe zur Mitte hin dunkler, Himmelsspiegelung (Bewegung kommt pro Bild dazu)
    drawWater(c) {
      const ts = this.ts, th = this.theme, G = this.game, cells = [];
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (G.cell(x, y) === '~') cells.push([x, y]);
      this.waterCells = cells; if (!cells.length) return;
      // Abstand zum Ufer
      const dist = new Map(), q = [];
      for (const [x, y] of cells) { const sh = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => G.cell(x + a, y + b) !== '~'); if (sh) { dist.set(y * W + x, 0); q.push([x, y]); } }
      while (q.length) { const [x, y] = q.shift(), d = dist.get(y * W + x); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + a, ny = y + b, k = ny * W + nx; if (G.cell(nx, ny) === '~' && !dist.has(k)) { dist.set(k, d + 1); q.push([nx, ny]); } } }
      this.waterDist = dist;
      const mask = () => { c.beginPath(); for (const [x, y] of cells) c.rect(x * ts - 0.5, y * ts - 0.5, ts + 1, ts + 1); };
      // nasses Ufer
      c.save(); c.shadowColor = 'rgba(15,25,10,.6)'; c.shadowBlur = ts * 0.35; c.fillStyle = shade(th.holeEdge, -0.35);
      for (const [x, y] of cells) c.fillRect(x * ts - ts * 0.1, y * ts - ts * 0.1, ts * 1.2, ts * 1.2);
      c.restore();
      // Tiefe (weich gezeichnet über eine kleine Hilfsfläche)
      // Ein Bildpunkt je Feld, dann in zwei Schritten weich vergrößert: So verläuft die Tiefe fließend statt in Kästchen.
      const aux = document.createElement('canvas'); aux.width = W; aux.height = H;
      const a = aux.getContext('2d'); a.fillStyle = shade(th.hole, 0.02); a.fillRect(0, 0, W, H);
      for (const [x, y] of cells) { const d = Math.min(3, dist.get(y * W + x)); a.fillStyle = shade(th.hole, 0.02 - d * 0.16); a.fillRect(x, y, 1, 1); }
      const mid = document.createElement('canvas'); mid.width = W * 3; mid.height = H * 3; const mg = mid.getContext('2d'); mg.imageSmoothingEnabled = true; mg.imageSmoothingQuality = 'high'; mg.drawImage(aux, 0, 0, mid.width, mid.height);
      const big = document.createElement('canvas'); big.width = W * 12; big.height = H * 12; const bg = big.getContext('2d'); bg.imageSmoothingEnabled = true; bg.imageSmoothingQuality = 'high'; bg.drawImage(mid, 0, 0, big.width, big.height);
      c.save(); mask(); c.clip();
      c.fillStyle = th.hole; c.fillRect(0, 0, W * ts, H * ts);
      c.imageSmoothingEnabled = true; c.drawImage(big, 0, 0, W * ts, H * ts);
      const sky = c.createLinearGradient(0, 0, W * ts, H * ts); sky.addColorStop(0, 'rgba(255,255,255,.1)'); sky.addColorStop(0.5, 'rgba(255,255,255,0)'); sky.addColorStop(1, 'rgba(255,255,255,.05)');
      c.fillStyle = sky; c.fillRect(0, 0, W * ts, H * ts);
      // Uferschatten innen (wirkt vertieft)
      c.shadowColor = 'rgba(0,15,30,.75)'; c.shadowBlur = ts * 0.4; c.shadowOffsetY = ts * 0.12; c.fillStyle = 'rgba(0,0,0,1)';
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (G.cell(x, y) !== '~' && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([p, r]) => G.cell(x + p, y + r) === '~')) c.fillRect(x * ts, y * ts, ts, ts);
      c.restore();
    }
    drawWaterFx(c) { // sanfte Lichtflecken und Glitzern – keine Linien mehr
      const cells = this.waterCells; if (!cells || !cells.length) return;
      if (this.theme.chasm) { // Schlucht: ziehender Nebel statt Wasser
        const ts = this.ts, t = this.time;
        c.save(); c.beginPath(); for (const [x, y] of cells) c.rect(x * ts - 0.5, y * ts - 0.5, ts + 1, ts + 1); c.clip();
        for (const [x, y] of cells) { const ph = x * 1.3 + y * 2.1, px = (x + 0.5 + Math.sin(t * 0.25 + ph) * 0.6) * ts, py = (y + 0.5) * ts, r = ts * 0.9; const g = c.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, 'rgba(220,232,245,.16)'); g.addColorStop(1, 'rgba(220,232,245,0)'); c.fillStyle = g; c.fillRect(px - r, py - r, r * 2, r * 2); }
        c.restore(); return;
      }
      const ts = this.ts, t = this.time, dist = this.waterDist || new Map();
      c.save(); c.beginPath(); for (const [x, y] of cells) c.rect(x * ts - 0.5, y * ts - 0.5, ts + 1, ts + 1); c.clip();
      c.globalCompositeOperation = 'screen';
      for (const [x, y] of cells) {
        const ph = x * 1.7 + y * 2.3, d = dist.get(y * W + x) || 0;
        const px = (x + 0.5 + Math.sin(t * 0.4 + ph) * 0.35) * ts, py = (y + 0.5 + Math.cos(t * 0.33 + ph * 1.3) * 0.35) * ts, r = ts * (0.55 + 0.15 * Math.sin(t * 0.7 + ph));
        const g = c.createRadialGradient(px, py, 0, px, py, r);
        g.addColorStop(0, `rgba(170,225,255,${0.05 + (d ? 0.02 : 0.03)})`); g.addColorStop(1, 'rgba(190,235,255,0)');
        c.fillStyle = g; c.fillRect(px - r, py - r, r * 2, r * 2);
        const sp = Math.sin(t * 2.1 + ph * 3.7); // Glitzerpunkt
        if (sp > 0.9) { c.fillStyle = `rgba(255,255,255,${(sp - 0.9) * 6})`; c.beginPath(); c.arc((x + 0.3 + (ph % 0.4)) * ts, (y + 0.35) * ts, ts * 0.03, 0, TAU); c.fill(); }
      }
      c.globalCompositeOperation = 'source-over';
      const cur = this.game && this.game.current;
      if (cur && (cur[0] || cur[1])) { // Strömung: helle Striche ziehen mit
        const sp = Math.hypot(cur[0], cur[1]), ux = cur[0] / sp, uy = cur[1] / sp;
        c.strokeStyle = 'rgba(235,248,255,.35)'; c.lineWidth = Math.max(1, ts * 0.03); c.lineCap = 'round'; c.beginPath();
        for (const [x, y] of cells) for (let k = 0; k < 2; k++) {
          const ph = ((t * sp * 0.6 + hash(x * 3 + k, y)) % 1), px = (x + hash(x, y * 7 + k) + ux * ph) * ts, py = (y + hash(y, x * 5 + k) + uy * ph) * ts;
          c.moveTo(px, py); c.lineTo(px + ux * ts * 0.35, py + uy * ts * 0.35);
        }
        c.stroke();
      }
      if (this.themeName === 'swamp') for (const [x, y] of cells) { // Seerosenblätter, die leicht schaukeln
        if (hash(x, y) > 0.3) continue;
        const ph = x * 2.3 + y * 1.1, px = (x + 0.3 + hash(y, x) * 0.4 + Math.sin(t * 0.5 + ph) * 0.05) * ts, py = (y + 0.3 + hash(x + 3, y) * 0.4) * ts, r = ts * (0.16 + hash(x, y + 5) * 0.1), a0 = hash(x + 9, y) * TAU;
        c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.arc(px + ts * 0.03, py + ts * 0.04, r, 0, TAU); c.fill();
        c.fillStyle = '#4f8a3a'; c.beginPath(); c.moveTo(px, py); c.arc(px, py, r, a0 + 0.35, a0 + TAU - 0.05); c.closePath(); c.fill();
        c.strokeStyle = 'rgba(30,60,20,.5)'; c.lineWidth = Math.max(1, ts * 0.015); c.beginPath(); c.moveTo(px, py); c.lineTo(px + Math.cos(a0 + 3) * r * 0.9, py + Math.sin(a0 + 3) * r * 0.9); c.stroke();
        if (hash(y + 2, x) < 0.1) { c.fillStyle = '#f6c6dc'; for (let k = 0; k < 5; k++) { const aa = k * TAU / 5 + t * 0.1; c.beginPath(); c.ellipse(px + Math.cos(aa) * r * 0.25, py + Math.sin(aa) * r * 0.25, r * 0.28, r * 0.12, aa, 0, TAU); c.fill(); } c.fillStyle = '#ffd34d'; c.beginPath(); c.arc(px, py, r * 0.12, 0, TAU); c.fill(); }
      }
      c.restore();
    }
    // Verstecke (Wiesengras, Gemüsebeet): kleine Kacheln mit Überstand, einmal gemalt und dann nur noch gestempelt
    coverTile(kind, v, gone) {
      const ts = Math.round(this.ts), key = kind + v + (gone ? 'x' : '') + '_' + ts; this.coverCache = this.coverCache || {};
      if (this.coverCache[key]) return this.coverCache[key];
      const pad = Math.ceil(ts * 0.16), cv = document.createElement('canvas'); cv.width = cv.height = ts + pad * 2;
      const c = cv.getContext('2d'); c.translate(pad, pad);
      let seed = (kind.charCodeAt(0) * 131 + v * 977 + (gone ? 7 : 0)) >>> 0; const R = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
      if (kind === 'gras') {
        if (!gone) {
          c.fillStyle = '#2c6a2b'; rrect(c, -pad * 0.5, -pad * 0.5, ts + pad, ts + pad, ts * 0.22); c.fill();
          const greens = ['#3f8f3a', '#58a845', '#2e7030', '#76bd52', '#4a9a3e', '#8fd063'];
          c.lineCap = 'round';
          for (let i = 0; i < 90; i++) { // Halme, von hinten nach vorn
            const x = R() * (ts + pad) - pad * 0.5, y = (i / 90) * (ts + pad) - pad * 0.3, len = ts * (0.16 + R() * 0.16), lean = (R() - 0.5) * ts * 0.14;
            c.strokeStyle = greens[(R() * greens.length) | 0]; c.lineWidth = Math.max(1, ts * (0.02 + R() * 0.02));
            c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + lean * 0.3, y - len * 0.6, x + lean, y - len); c.stroke();
          }
          for (let i = 0; i < 4; i++) { const x = R() * ts, y = R() * ts; c.fillStyle = i % 2 ? '#fff6c9' : '#ffffff'; c.beginPath(); c.arc(x, y, ts * 0.028, 0, TAU); c.fill(); c.fillStyle = '#f2b632'; c.beginPath(); c.arc(x, y, ts * 0.012, 0, TAU); c.fill(); }
        } else { // platt gewalzt: Erde, Kettenabdrücke, ein paar geknickte Halme
          c.fillStyle = '#6f5334'; rrect(c, -pad * 0.35, -pad * 0.35, ts + pad * 0.7, ts + pad * 0.7, ts * 0.2); c.fill();
          for (let i = 0; i < 26; i++) { c.fillStyle = i % 3 ? 'rgba(60,42,24,.5)' : 'rgba(140,110,74,.5)'; c.beginPath(); c.ellipse(R() * ts, R() * ts, ts * (0.03 + R() * 0.05), ts * 0.025, R() * 3, 0, TAU); c.fill(); }
          c.lineCap = 'round';
          for (let i = 0; i < 16; i++) { const x = R() * ts, y = R() * ts, a = R() * TAU; c.strokeStyle = i % 2 ? '#7f9a48' : '#a3ae5c'; c.lineWidth = Math.max(1, ts * 0.025); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * ts * 0.13, y + Math.sin(a) * ts * 0.06); c.stroke(); }
        }
      } else { // Gemüsebeet: v 0/1 = Möhren, 2/3 = Tomaten
        c.fillStyle = gone ? '#58391f' : '#5f3f25'; c.fillRect(0, 0, ts, ts);
        for (let i = 0; i < 4; i++) { c.fillStyle = 'rgba(40,24,12,.35)'; c.fillRect(0, ts * (0.1 + i * 0.25), ts, ts * 0.05); } // Furchen
        for (let i = 0; i < 18; i++) { c.fillStyle = i % 2 ? 'rgba(120,88,56,.5)' : 'rgba(40,26,14,.4)'; c.beginPath(); c.arc(R() * ts, R() * ts, ts * (0.012 + R() * 0.02), 0, TAU); c.fill(); }
        const carrot = v < 2;
        if (!gone) {
          for (let k = 0; k < 4; k++) {
            const x = ts * (0.25 + (k % 2) * 0.5) + (R() - 0.5) * ts * 0.08, y = ts * (0.27 + ((k / 2) | 0) * 0.5) + (R() - 0.5) * ts * 0.06;
            if (carrot) { // Möhrenkraut: gefiederte Büschel, darunter schaut es orange hervor
              c.fillStyle = '#e8862a'; c.beginPath(); c.arc(x, y + ts * 0.03, ts * 0.055, 0, TAU); c.fill(); c.fillStyle = '#f3a54a'; c.beginPath(); c.arc(x - ts * 0.015, y + ts * 0.015, ts * 0.02, 0, TAU); c.fill();
              c.lineCap = 'round';
              for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.42 + (R() - 0.5) * 0.2, len = ts * (0.13 + R() * 0.07); c.strokeStyle = i % 2 ? '#4fa63f' : '#6cc04f'; c.lineWidth = Math.max(1, ts * 0.03); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); c.stroke(); }
            } else { // Tomatenstaude am Stab mit roten Früchten
              c.fillStyle = '#2f7a35'; c.beginPath(); c.arc(x, y, ts * 0.15, 0, TAU); c.fill();
              c.fillStyle = '#48a04a'; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(x + (R() - 0.5) * ts * 0.2, y + (R() - 0.5) * ts * 0.2, ts * 0.06, 0, TAU); c.fill(); }
              c.fillStyle = '#c9a36a'; c.fillRect(x - ts * 0.012, y - ts * 0.17, ts * 0.024, ts * 0.2);
              for (let i = 0; i < 3; i++) { const fx = x + Math.cos(i * 2.2 + k) * ts * 0.09, fy = y + Math.sin(i * 2.2 + k) * ts * 0.09; c.fillStyle = '#d8322b'; c.beginPath(); c.arc(fx, fy, ts * 0.042, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(fx - ts * 0.012, fy - ts * 0.014, ts * 0.012, 0, TAU); c.fill(); }
            }
          }
        } else { // zerquetscht: Kettenspur, Matsch in Orange oder Rot, plattes Grün
          c.fillStyle = 'rgba(30,18,8,.35)'; c.fillRect(0, ts * 0.12, ts, ts * 0.2); c.fillRect(0, ts * 0.68, ts, ts * 0.2);
          for (let i = 0; i < 9; i++) { c.fillStyle = carrot ? (i % 2 ? '#e8862a' : '#c96a1c') : (i % 2 ? '#d8322b' : '#a82520'); c.beginPath(); c.ellipse(R() * ts, R() * ts, ts * (0.03 + R() * 0.04), ts * 0.022, R() * 3, 0, TAU); c.fill(); }
          c.lineCap = 'round'; for (let i = 0; i < 9; i++) { const x = R() * ts, y = R() * ts, a = R() * TAU; c.strokeStyle = '#4f8a3c'; c.lineWidth = Math.max(1, ts * 0.03); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * ts * 0.1, y + Math.sin(a) * ts * 0.05); c.stroke(); }
        }
      }
      cv.pad = pad; this.coverCache[key] = cv; return cv;
    }
    drawCovers(c, G) {
      const ts = this.ts;
      for (const pass of [1, 0]) for (const [i, cv] of G.cover) { // erst Plattgewalztes, dann das, was noch steht (überlappt die Ränder)
        if ((cv.gone ? 1 : 0) !== pass) continue;
        const x = i % W, y = (i / W) | 0, im = this.coverTile(cv.kind, cv.kind === 'beet' ? (y % 2) * 2 + (x % 2) : (x * 3 + y * 5) % 4, cv.gone);
        c.drawImage(im, Math.round(x * ts) - im.pad, Math.round(y * ts) - im.pad);
      }
      // Holzrahmen um das Beet
      c.save(); c.lineCap = 'square';
      for (const [i, cv] of G.cover) {
        if (cv.kind !== 'beet') continue; const x = i % W, y = (i / W) | 0;
        for (const [dx, dy, x0, y0, x1, y1] of [[0, -1, 0, 0, 1, 0], [0, 1, 0, 1, 1, 1], [-1, 0, 0, 0, 0, 1], [1, 0, 1, 0, 1, 1]]) {
          const nb = G.cover.get((y + dy) * W + x + dx); if (nb && nb.kind === 'beet') continue;
          c.strokeStyle = '#3d2a17'; c.lineWidth = ts * 0.12; c.beginPath(); c.moveTo((x + x0) * ts, (y + y0) * ts); c.lineTo((x + x1) * ts, (y + y1) * ts); c.stroke();
          c.strokeStyle = '#9a6f3f'; c.lineWidth = ts * 0.07; c.beginPath(); c.moveTo((x + x0) * ts, (y + y0) * ts); c.lineTo((x + x1) * ts, (y + y1) * ts); c.stroke();
        }
      }
      c.restore();
    }
    // Bodenplatten, offene Tür, Zielflagge
    drawFloorFx(c) {
      const ts = this.ts, G = this.game, t = this.time;
      // Erst Wiese/Beet (auch plattgewalzt), dann die Platten obendrauf – sonst bleiben gefundene Platten unsichtbar
      if (G.cover && G.cover.size) this.drawCovers(c, G);
      const solved = G.puzzles && G.puzzles.some((q) => q.kind === 'plates' && q.solved);
      for (const i of G.plates || []) {
        const cv = G.cover && G.cover.get(i);
        if (cv && !cv.gone) continue; // noch versteckt
        const x = i % W, y = (i / W) | 0, on = G.tanks.some((k) => k.alive && k.team === 'p' && Math.floor(k.x) === x && Math.floor(k.y) === y);
        const cx = (x + 0.5) * ts, cy = (y + 0.5) * ts;
        if (!solved) { // warmer Schimmer um die Platte, damit man sie nach dem Finden sofort sieht
          const pulse = 0.55 + 0.25 * Math.sin(t * 2.6 + i);
          const glow = c.createRadialGradient(cx, cy, ts * 0.2, cx, cy, ts * 0.95);
          glow.addColorStop(0, 'rgba(255,214,77,' + (0.8 * pulse).toFixed(3) + ')'); glow.addColorStop(1, 'rgba(255,214,77,0)');
          c.fillStyle = glow; c.fillRect(cx - ts, cy - ts, ts * 2, ts * 2);
          this.frameLight(x + 0.5, y + 0.5, 1.5 + 0.2 * Math.sin(t * 2.6 + i), '#ffd34d', 0.85, 1.3); // in dunklen Räumen leuchtet die Platte selbst
        }
        c.fillStyle = '#3a3d46'; rrect(c, x * ts + ts * 0.06, y * ts + ts * 0.06, ts * 0.88, ts * 0.88, ts * 0.12); c.fill();
        const g = c.createRadialGradient((x + 0.5) * ts, (y + 0.5) * ts, ts * 0.05, (x + 0.5) * ts, (y + 0.5) * ts, ts * 0.45);
        const col = solved ? '#7ee0a0' : on ? '#fff07a' : '#e6b632'; // gelb, damit „die gelben Platten“ auch gelb sind
        g.addColorStop(0, shade(col, 0.4)); g.addColorStop(1, shade(col, -0.3));
        c.fillStyle = g; rrect(c, x * ts + ts * 0.14, y * ts + ts * (on ? 0.17 : 0.12), ts * 0.72, ts * 0.72, ts * 0.1); c.fill();
        if (!on && !solved) { c.globalAlpha = 0.4 + 0.3 * Math.sin(t * 3); c.strokeStyle = '#ffd34d'; c.lineWidth = ts * 0.04; rrect(c, x * ts + ts * 0.1, y * ts + ts * 0.1, ts * 0.8, ts * 0.8, ts * 0.12); c.stroke(); c.globalAlpha = 1; }
        if (!solved) { // Lichtstreifen, der schräg über die Platte wandert
          const k = ((t * 0.45 + i * 0.37) % 1.6) - 0.3;
          if (k > -0.2 && k < 1.2) {
            c.save(); rrect(c, x * ts + ts * 0.14, y * ts + ts * 0.12, ts * 0.72, ts * 0.77, ts * 0.1); c.clip();
            const sx = x * ts + k * ts, sh = c.createLinearGradient(sx - ts * 0.25, 0, sx + ts * 0.25, 0);
            sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(0.5, 'rgba(255,255,240,.55)'); sh.addColorStop(1, 'rgba(255,255,255,0)');
            c.fillStyle = sh; c.beginPath(); c.moveTo(sx - ts * 0.25, y * ts); c.lineTo(sx + ts * 0.05, y * ts); c.lineTo(sx + ts * 0.25 - ts * 0.3, (y + 1) * ts); c.lineTo(sx - ts * 0.55, (y + 1) * ts); c.closePath(); c.fill();
            c.restore();
          }
        }
      }
      if (G.doorsOpen) for (const i of G.doors) { // offene Tür: Durchgang mit leuchtenden Pfeilen nach außen
        const x = i % W, y = (i / W) | 0, dx = x === 0 ? -1 : x === W - 1 ? 1 : 0, dy = y === 0 ? -1 : y === H - 1 ? 1 : 0;
        const g = c.createLinearGradient((x + 0.5 - dx * 0.5) * ts, (y + 0.5 - dy * 0.5) * ts, (x + 0.5 + dx * 0.5) * ts, (y + 0.5 + dy * 0.5) * ts);
        g.addColorStop(0, 'rgba(255,230,150,.15)'); g.addColorStop(1, 'rgba(255,230,150,.6)'); c.fillStyle = g; c.fillRect(x * ts, y * ts, ts, ts);
        const k = (t * 1.5) % 1;
        c.save(); c.translate((x + 0.5) * ts, (y + 0.5) * ts); c.rotate(Math.atan2(dy, dx || (dy ? 0 : 1)));
        c.strokeStyle = 'rgba(255,255,255,' + (0.9 - k * 0.6) + ')'; c.lineWidth = ts * 0.09; c.lineCap = 'round'; c.lineJoin = 'round';
        const ox = (k - 0.5) * ts * 0.4; c.beginPath(); c.moveTo(ox - ts * 0.12, -ts * 0.2); c.lineTo(ox + ts * 0.1, 0); c.lineTo(ox - ts * 0.12, ts * 0.2); c.stroke();
        c.restore();
      }
      if (G.goal && G.goal.size) { // Flagge am ersten Zielfeld
        const i = [...G.goal][0], x = (i % W + 0.5) * ts, y = (((i / W) | 0) + 0.5) * ts;
        c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(x + ts * 0.1, y + ts * 0.1, ts * 0.12, ts * 0.05, 0, 0, TAU); c.fill();
        c.fillStyle = '#d8d8d8'; c.fillRect(x - ts * 0.025, y - ts * 0.9, ts * 0.05, ts * 0.95);
        c.fillStyle = '#e5484d'; c.beginPath(); c.moveTo(x + ts * 0.025, y - ts * 0.9);
        for (let k = 0; k <= 6; k++) c.lineTo(x + ts * (0.03 + k * 0.08), y - ts * (0.9 - 0.04 * Math.sin(t * 6 - k)));
        for (let k = 6; k >= 0; k--) c.lineTo(x + ts * (0.03 + k * 0.08), y - ts * (0.6 - 0.04 * Math.sin(t * 6 - k)));
        c.closePath(); c.fill();
      }
    }
    // leuchtende Klangsteine / aktive Schalter, Feuerwand, Flieger, Bomben, der Baron auf der Flucht
    drawTopFx(c, dt) {
      const ts = this.ts, G = this.game, t = this.time;
      const h = ts * 0.22;
      for (const f of G.toneFx || []) {
        const x = f.i % W, y = (f.i / W) | 0, k = Math.max(0, f.t / 0.55);
        this.drawToneStone(c, x, y, x * ts, y * ts - h, h, true);
        c.save(); c.globalCompositeOperation = 'lighter'; const col = f.ok ? TONE_COLS[(G.tones.get(f.i) - 3) % TONE_COLS.length] : '#ff3030';
        const g = c.createRadialGradient((x + 0.5) * ts, (y + 0.4) * ts, 0, (x + 0.5) * ts, (y + 0.4) * ts, ts * 1.4); g.addColorStop(0, hexA(col, 0.6 * k)); g.addColorStop(1, hexA(col, 0));
        c.fillStyle = g; c.beginPath(); c.arc((x + 0.5) * ts, (y + 0.4) * ts, ts * 1.4, 0, TAU); c.fill(); c.restore();
      }
      for (const sw of G.switches || []) if (sw.on > 0 || G.solvedAll) {
        const x = sw.i % W, y = (sw.i / W) | 0; this.drawSwitch(c, x, y, x * ts, y * ts - h, h, true);
        c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(sw.x * ts, sw.y * ts, 0, sw.x * ts, sw.y * ts, ts * 1.2); g.addColorStop(0, 'rgba(90,200,255,.5)'); g.addColorStop(1, 'rgba(90,200,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(sw.x * ts, sw.y * ts, ts * 1.2, 0, TAU); c.fill(); c.restore();
      }
      if (G.blaze && G.blaze.on) { // Waldbrand
        const fx = G.blaze.x * ts;
        c.save();
        const ash = c.createLinearGradient(fx - ts * 3, 0, fx, 0); ash.addColorStop(0, 'rgba(25,18,12,.82)'); ash.addColorStop(1, 'rgba(60,25,10,.5)');
        c.fillStyle = 'rgba(25,18,12,.82)'; c.fillRect(0, 0, Math.max(0, fx - ts * 3), H * ts); c.fillStyle = ash; c.fillRect(Math.max(0, fx - ts * 3), 0, Math.min(fx, ts * 3), H * ts);
        c.globalCompositeOperation = 'lighter';
        for (let y = 0; y < H * 3; y++) {
          const yy = (y + 0.5) * ts / 3, fl = Math.sin(t * 9 + y * 1.7) * 0.5 + Math.sin(t * 5.3 + y) * 0.5, len = ts * (0.7 + 0.35 * fl);
          const g = c.createRadialGradient(fx, yy, 0, fx, yy, len); g.addColorStop(0, 'rgba(255,240,170,.75)'); g.addColorStop(0.4, 'rgba(255,140,40,.5)'); g.addColorStop(1, 'rgba(255,60,10,0)');
          c.fillStyle = g; c.beginPath(); c.arc(fx - ts * 0.2, yy, len, 0, TAU); c.fill();
        }
        c.restore();
        for (let k = 0; k < 3; k++) if (this.chance(1)) this.parts.push({ x: G.blaze.x - Math.random() * 0.6, y: Math.random() * H, vx: 0.3 + Math.random(), vy: -0.4 - Math.random() * 0.6, life: 0.8, t: 0, size: 0.04, color: '#ffb347', drag: 0.5, grow: 0, kind: 'dot' });
        if (this.chance(0.6)) this.parts.push({ x: G.blaze.x - 0.5 - Math.random(), y: Math.random() * H, vx: 0.2, vy: -0.6, life: 2, t: 0, size: 0.25, color: 'rgba(60,55,50,.35)', drag: 0.3, grow: 1, kind: 'dot' });
        this.frameLight(G.blaze.x, H / 2, H * 0.7, '#ff8a3d', 0.9, 1.5);
      }
      if (G.doom && G.doom.on) { // zweite Feuerwand von rechts
        const fx = G.doom.x2 * ts;
        c.save();
        c.fillStyle = 'rgba(25,18,12,.82)'; c.fillRect(fx + ts * 2, 0, Math.max(0, W * ts - fx), H * ts);
        const ash = c.createLinearGradient(fx, 0, fx + ts * 2, 0); ash.addColorStop(0, 'rgba(60,25,10,.5)'); ash.addColorStop(1, 'rgba(25,18,12,.82)'); c.fillStyle = ash; c.fillRect(fx, 0, ts * 2, H * ts);
        c.globalCompositeOperation = 'lighter';
        for (let y = 0; y < H * 3; y++) {
          const yy = (y + 0.5) * ts / 3, fl = Math.sin(t * 8.4 + y * 1.3) * 0.5 + Math.sin(t * 6.1 + y) * 0.5, len = ts * (0.7 + 0.35 * fl);
          const g = c.createRadialGradient(fx, yy, 0, fx, yy, len); g.addColorStop(0, 'rgba(255,240,170,.75)'); g.addColorStop(0.4, 'rgba(255,140,40,.5)'); g.addColorStop(1, 'rgba(255,60,10,0)');
          c.fillStyle = g; c.beginPath(); c.arc(fx + ts * 0.2, yy, len, 0, TAU); c.fill();
        }
        c.restore();
        for (let k = 0; k < 3; k++) if (this.chance(1)) this.parts.push({ x: G.doom.x2 + Math.random() * 0.6, y: Math.random() * H, vx: -0.3 - Math.random(), vy: -0.4 - Math.random() * 0.6, life: 0.8, t: 0, size: 0.04, color: '#ffb347', drag: 0.5, grow: 0, kind: 'dot' });
        this.frameLight(G.doom.x2, H / 2, H * 0.7, '#ff8a3d', 0.9, 1.5);
      }
      if (G.doomAfter) { this.drawDoomAsh(c, G); this.drawDoomActors(c, G); }
      for (const tk of G.tanks) if (tk.alive && tk.T && tk.T.fly) this.drawPlane(c, tk);
      for (const sh of G.shells || []) this.drawShell(c, sh);
      const cm = this.cameo;
      if (cm && cm.t < cm.dur) { // Baron: wartet mit laufendem Motor, lacht und braust davon – schwarzer Qualm, Schüsse prallen ab
        // Sitzt hier ein Tier im Käfig, auf das er es abgesehen hat (hurt), schießt er erst mit dem Gewehr darauf und fährt dann lachend davon
        if (cm.go && cm.aim === undefined) cm.aim = G.cage && !G.cage.gone && G.cage.hurt ? 0 : -1;
        const aiming = cm.go && cm.aim >= 0 && cm.aim < 1.9, cg = cm.aim >= 0 && G.cage ? G.cage : null;
        if (aiming) cm.aim += dt; else if (cm.go) cm.t += dt; else cm.idle += dt;
        const k = Math.min(1, Math.max(0, (cm.t - 0.9) / (cm.dur - 1.1))), ee = k * k * (0.6 + 0.4 * k), dir = Math.atan2(cm.y1 - cm.y0, cm.x1 - cm.x0);
        const pl = G.players.map((q) => q.tank).filter((q) => q && q.alive), px = pl.length ? pl.reduce((a, q) => a + q.x, 0) / pl.length : cm.x0 - 5, py = pl.length ? pl.reduce((a, q) => a + q.y, 0) / pl.length : cm.y0;
        const shake = cm.go && k <= 0 ? Math.sin(t * 40) * 0.012 : Math.sin(t * 22) * 0.004;
        const fake = { x: cm.x0 + (cm.x1 - cm.x0) * ee + shake, y: cm.y0 + (cm.y1 - cm.y0) * ee, a: dir, ta: Math.atan2(py - cm.y0 - (cm.y1 - cm.y0) * ee, px - cm.x0 - (cm.x1 - cm.x0) * ee) + Math.sin(t * 3) * (cm.go ? 0.3 : 0.08), color: E.TYPES.baron.color, T: E.TYPES.baron, r: E.TYPES.baron.r, odo: ee * Math.hypot(cm.x1 - cm.x0, cm.y1 - cm.y0), laughT: cm.go ? 1 : 0, alive: true, moving: k > 0 && k < 1 ? 3 : 0 };
        if (cg && cm.go && (aiming || cm.t < 0.5)) { // Turm schwenkt auf den Käfig, dann der Schuss
          const want = Math.atan2(cg.y - fake.y, cg.x - fake.x), kk = Math.min(1, cm.aim / 0.55); let d = want - fake.ta; d = Math.atan2(Math.sin(d), Math.cos(d)); fake.ta += d * kk; fake.laughT = aiming ? 0 : 1;
          if (!cm.fired && cm.aim >= 0.95) {
            cm.fired = 1; cm.tracer = 0.14; cg.shot = true; this.cameoShot = true;
            const mx = fake.x + Math.cos(want) * 0.95, my = fake.y + Math.sin(want) * 0.95;
            this.burst(mx, my, 10, { colors: ['#fff6c8', '#ffd34d', '#ffffff'], speed: 4, life: 0.25, size: 0.07 });
            this.burst(mx, my, 6, { colors: ['rgba(90,90,90,.6)', 'rgba(150,150,150,.5)'], speed: 1.2, life: 0.9, size: 0.2, grow: 1, drag: 1.5 });
            if (!cg.gone) { this.burst(cg.x, cg.y, 14, { colors: ['#e8d9a0', '#d9c27a', '#ffffff'], speed: 2.6, life: 0.8, size: 0.06 }); this.cageShake = 0.6;
              this.parts.push({ x: cg.x, y: cg.y - 0.75, vx: 0, vy: -0.3, life: 1.6, t: 0, size: 0.42, kind: 'text', txt: 'Aua!', color: '#ffd0d0', drag: 0.6, grow: 0 }); }
            this.shake = Math.max(this.shake, 0.3); this.addLight(mx, my, 3, '#ffe9a8', 0.25);
          }
          if (cm.fired === 1 && cm.aim >= 1.35) { cm.fired = 2; pl.forEach((q, i) => this.parts.push({ x: q.x, y: q.y - 0.75, vx: 0, vy: -0.35, life: 2, t: 0, size: 0.4, kind: 'text', txt: i ? 'Du Fiesling!' : 'Er schießt auf den Igel!', color: '#fff6c8', drag: 0.6, grow: 0 })); }
        }
        const al = Math.min(1, (cm.dur - cm.t) * 2.5);
        // Qualm aus dem Heck: im Stand kleine Wölkchen, beim Losfahren eine dicke schwarze Fahne
        cm.puff = (cm.puff || 0) - dt;
        if (cm.puff <= 0 && dt > 0) { const drv = k > 0 && k < 1; cm.puff = drv ? 0.045 : cm.go ? 0.07 : 0.28;
          const bx = fake.x - Math.cos(dir) * 0.85, by = fake.y - Math.sin(dir) * 0.85;
          for (const sd of [-0.3, 0.3]) this.parts.push({ x: bx - Math.sin(dir) * sd, y: by + Math.cos(dir) * sd, vx: -Math.cos(dir) * (drv ? 1.3 : 0.4) + (Math.random() - 0.5) * 0.5, vy: -Math.sin(dir) * (drv ? 1.3 : 0.4) - 0.35 + (Math.random() - 0.5) * 0.4, life: drv ? 1.7 : 1.1, t: 0, size: drv ? 0.17 : 0.1, color: ['#141217', '#1f1c24', '#2b2731'][Math.floor(Math.random() * 3)], drag: 1.1, grow: drv ? 1.1 : 0.8, kind: 'dot' }); }
        c.save(); c.beginPath(); c.rect(0, 0, W * ts, H * ts); c.clip(); this.drawTank(c, fake, al); c.restore(); // am Rand verschwindet er hinter der Hecke
        if (cg && cm.tracer > 0) { cm.tracer -= dt; const wa = Math.atan2(cg.y - fake.y, cg.x - fake.x); c.save(); c.globalAlpha = Math.max(0, cm.tracer / 0.14); c.strokeStyle = '#fff6c8'; c.lineWidth = Math.max(1.5, ts * 0.05); c.lineCap = 'round'; c.beginPath(); c.moveTo((fake.x + Math.cos(wa) * 0.95) * ts, (fake.y + Math.sin(wa) * 0.95) * ts); c.lineTo(cg.x * ts, cg.y * ts); c.stroke(); c.restore(); }
        if (aiming && cm.aim < 0.95) { c.save(); c.globalAlpha = Math.min(1, cm.aim * 5); c.font = '900 ' + Math.round(ts * 0.46) + 'px system-ui, sans-serif'; c.textAlign = 'center'; c.lineWidth = ts * 0.11; c.strokeStyle = '#2a1030'; c.fillStyle = '#fff2a0'; c.strokeText('Zielübung!', fake.x * ts, (fake.y - 1.35) * ts); c.fillText('Zielübung!', fake.x * ts, (fake.y - 1.35) * ts); c.restore(); }
        // Schüsse prallen an seiner Panzerung ab
        for (const bl of G.bullets || []) if (!bl.dead && bl.team !== 'e' && Math.hypot(bl.x - fake.x, bl.y - fake.y) < fake.r + 0.1) { bl.dead = true; this.cameoClang = true; this.burst(bl.x, bl.y, 8, { colors: ['#fff6c8', '#ffd34d', '#ffffff'], speed: 3, life: 0.35, size: 0.05 }); }
        if (cm.go && cm.t < 2.4) { c.save(); c.globalAlpha = Math.min(1, cm.t * 4, (2.4 - cm.t) * 3); c.font = '900 ' + Math.round(ts * 0.55) + 'px system-ui, sans-serif'; c.textAlign = 'center'; c.lineWidth = ts * 0.12; c.strokeStyle = '#2a1030'; c.fillStyle = '#fff2a0';
          const tx = fake.x * ts, ty = (fake.y - 1.4) * ts + Math.sin(t * 10) * ts * 0.05; c.strokeText('HAHAHA!', tx, ty); c.fillText('HAHAHA!', tx, ty); c.restore(); }
        if (cm.go && !cm.said && cm.t > 0.35) { cm.said = 1; pl.forEach((q, i) => this.parts.push({ x: q.x, y: q.y - 0.75, vx: 0, vy: -0.35, life: 1.9, t: 0, size: 0.4, kind: 'text', txt: i ? 'Hinterher!' : cm.aim >= 0 ? 'Na warte, Baron!' : 'Da ist er!', color: '#fff6c8', drag: 0.6, grow: 0 })); }
        if (cm.said === 1 && cm.t > cm.dur - 0.25) { cm.said = 2; if (pl[0]) this.parts.push({ x: pl[0].x, y: pl[0].y - 0.75, vx: 0, vy: -0.35, life: 1.9, t: 0, size: 0.4, kind: 'text', txt: 'Mist, entwischt!', color: '#fff6c8', drag: 0.6, grow: 0 }); }
      }
    }
    // (alt) Wasserkachel – nicht mehr benutzt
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
      // Kontaktschatten unter allem Zerstörbaren (Kisten, Zäune, Fässer, Felsen, Sandsäcke): verschwindet mit dem Klotz
      c.save(); c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = ts * 0.45; c.fillStyle = 'rgba(0,0,0,.5)';
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ('bwxRz'.includes(G.cell(x, y))) c.fillRect(x * ts + ts * 0.08, y * ts + ts * 0.08, ts * 0.84, ts * 0.84);
      c.restore();
      // weiche Schatten zuerst (werden von den Klötzen verdeckt, nur der Rand bleibt sichtbar)
      c.save();
      c.shadowColor = 'rgba(20,12,4,.5)'; c.shadowBlur = ts * 0.55; c.shadowOffsetX = ts * 0.32; c.shadowOffsetY = ts * 0.4; // Sonne von links oben
      c.fillStyle = 'rgba(0,0,0,.25)';
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const k = G.cell(x, y); if (!'#bwxETYVRz&tj'.includes(k)) continue;
        if (k === 't') { c.beginPath(); c.arc((x + 0.5) * ts, (y + 0.5) * ts - h * 0.5, ts * 0.3, 0, TAU); c.fill(); continue; }
        if (k === 'x' || k === '&' || k === 'T' || k === 'Y' || k === 'R' || (k === '#' && th.blockStyle === 'tree')) { c.beginPath(); c.arc((x + 0.5) * ts, (y + 0.5) * ts - h, ts * 0.42, 0, TAU); c.fill(); continue; }
        c.fillRect(x * ts, y * ts - h, ts, ts + h);
      }
      c.restore();
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const k = G.cell(x, y);
        const px = x * ts, py = y * ts - h + h; // Oberseite um h nach oben versetzt (über offset im Canvas)
        if (k === '#') this.drawBlock(c, x, y, px, py, h);
        else if (k === 'x') this.drawBarrel(c, px, py - h, h);
        else if (k === '&') this.drawHive(c, px, py - h, h);
        else if (k === 'E' || k === 'V') this.drawGate(c, x, y, px, py - h, h, k);
        else if (k === 'T') this.drawToneStone(c, x, y, px, py - h, h, false);
        else if (k === 'Y') this.drawSwitch(c, x, y, px, py - h, h, false);
        else if (k === 'R') this.drawRock(c, x, y, px, py - h, h);
        else if (k === 'z') this.drawSandbags(c, x, y, px, py - h, h);
        else if (k === 'w') this.drawFence(c, x, y, px, py, h);
        else if (k === 't') this.drawSapling(c, x, y, px, py - h, h);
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
    // Goldenes Bienennest auf einem Baumstumpf: glänzt und lockt (das Glitzern und die Bienen malt drawBees jedes Bild neu)
    drawHive(c, px, top, h) {
      const ts = this.ts, cx = px + ts / 2, cy = top + ts / 2, r = ts * 0.4;
      c.fillStyle = '#5a3d22'; c.fillRect(cx - r, cy, r * 2, h + 1); c.beginPath(); c.ellipse(cx, cy + h, r, r * 0.35, 0, 0, Math.PI); c.fill();
      c.fillStyle = '#8a6238'; c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(60,38,18,.55)'; c.lineWidth = ts * 0.018; for (const q of [0.82, 0.6]) { c.beginPath(); c.arc(cx, cy, r * q, 0, TAU); c.stroke(); }
      const gl = c.createRadialGradient(cx, cy - ts * 0.06, r * 0.2, cx, cy - ts * 0.06, r * 1.5); gl.addColorStop(0, 'rgba(255,220,110,.5)'); gl.addColorStop(1, 'rgba(255,220,110,0)');
      c.fillStyle = gl; c.beginPath(); c.arc(cx, cy - ts * 0.06, r * 1.5, 0, TAU); c.fill();
      // der Korb: Wülste von unten nach oben, jede etwas kleiner und heller
      const n = 6;
      for (let i = 0; i < n; i++) {
        const k = i / (n - 1), rr = r * (0.9 - k * 0.62), yy = cy - ts * 0.04 - k * ts * 0.2;
        const g = c.createLinearGradient(cx - rr, yy, cx + rr, yy); g.addColorStop(0, '#ffe58a'); g.addColorStop(0.45, '#f6b91f'); g.addColorStop(1, '#b97a0a');
        c.fillStyle = g; c.beginPath(); c.ellipse(cx, yy, rr, rr * 0.62, 0, 0, TAU); c.fill();
        c.strokeStyle = 'rgba(120,70,5,.6)'; c.lineWidth = ts * 0.016; c.stroke();
      }
      c.fillStyle = '#3a2206'; c.beginPath(); c.ellipse(cx + r * 0.05, cy + r * 0.22, r * 0.2, r * 0.14, 0, 0, TAU); c.fill(); // Flugloch
      c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(cx - r * 0.28, cy - ts * 0.17, r * 0.2, r * 0.08, -0.5, 0, TAU); c.fill();
    }
    drawBee(c, x, y, a, s, al) {
      c.save(); c.translate(x, y); c.rotate(a); c.globalAlpha = al;
      c.fillStyle = 'rgba(255,255,255,.75)'; const f = Math.sin((this.time || 0) * 90 + x) * 0.3;
      c.beginPath(); c.ellipse(-s * 0.1, -s * 0.75, s * 0.55, s * (0.32 + f * 0.2), -0.5, 0, TAU); c.ellipse(-s * 0.1, s * 0.75, s * 0.55, s * (0.32 - f * 0.2), 0.5, 0, TAU); c.fill();
      c.fillStyle = '#ffcf2a'; c.beginPath(); c.ellipse(0, 0, s, s * 0.6, 0, 0, TAU); c.fill();
      c.fillStyle = '#2a1c08'; c.fillRect(-s * 0.35, -s * 0.6, s * 0.3, s * 1.2); c.fillRect(s * 0.2, -s * 0.5, s * 0.25, s); c.beginPath(); c.arc(s * 0.95, 0, s * 0.36, 0, TAU); c.fill();
      c.restore();
    }
    // Bienen: Glitzern und ein paar Wächterinnen am Nest; nach einem Treffer fliegt je ein Schwarm zu jedem Opfer und umschwirrt es
    drawBees(c, G, dt) {
      const ts = this.ts, tm = this.time || 0, hv = G.hives || [];
      if (!hv.length && !(this.swarms && this.swarms.length)) return;
      const h = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
      for (const q of hv) {
        if (q.gone) continue;
        const cx = q.x * ts, cy = q.y * ts - ts * 0.3;
        for (let i = 0; i < 4; i++) { // Glitzern: vierzackige Sterne, die aufblitzen
          const ph = (tm * 0.55 + i * 0.27 + h(q.i + i)) % 1, k = Math.sin(ph * Math.PI); if (ph > 0.55) continue;
          const sx = cx + (h(q.i * 3 + i + Math.floor(tm * 0.55 + i * 0.27)) - 0.5) * ts * 0.6, sy = cy + (h(q.i * 7 + i * 5 + Math.floor(tm * 0.55 + i * 0.27)) - 0.6) * ts * 0.5, r = ts * 0.13 * Math.sin(ph / 0.55 * Math.PI);
          c.fillStyle = 'rgba(255,250,210,' + (0.95 * k).toFixed(2) + ')'; c.beginPath();
          for (let j = 0; j < 8; j++) { const a = j * Math.PI / 4, rr = j % 2 ? r * 0.22 : r; c.lineTo(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr); }
          c.closePath(); c.fill();
        }
        for (let i = 0; i < 3; i++) { const a = tm * (1.6 + i * 0.5) + i * 2.1, rr = ts * (0.5 + 0.12 * Math.sin(tm * 2 + i)); this.drawBee(c, cx + Math.cos(a) * rr, cy + ts * 0.12 + Math.sin(a) * rr * 0.7, a + Math.PI / 2, ts * 0.05, 1); }
      }
      if (!this.swarms) return;
      for (const sw of this.swarms) {
        const t = G.tanks.find((o) => o.id === sw.id), on = t && t.alive && t.beeT > 0;
        if (on) { const dx = t.x - sw.x, dy = t.y - sw.y, d = Math.hypot(dx, dy), st = Math.min(d, 11 * dt); if (d > 0.01) { sw.x += dx / d * st; sw.y += dy / d * st; } sw.near = d < 0.6; }
        else sw.out = (sw.out || 0) + dt;
        const fade = sw.out ? Math.max(0, 1 - sw.out / 0.9) : 1, spread = 0.42 + (sw.out || 0) * 2.2;
        for (let i = 0; i < 11; i++) {
          const a = tm * (5 + h(i + sw.id) * 4) * (i % 2 ? 1 : -1) + i * 1.7, rr = spread * (0.5 + 0.6 * h(i * 3 + sw.id)) * (1 + 0.25 * Math.sin(tm * 7 + i));
          this.drawBee(c, (sw.x + Math.cos(a) * rr) * ts, (sw.y + Math.sin(a) * rr * 0.8) * ts - ts * 0.25, a + (i % 2 ? 1 : -1) * Math.PI / 2, ts * 0.05, fade);
        }
      }
      this.swarms = this.swarms.filter((sw) => !(sw.out > 0.9));
    }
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
    // Tür (E, zu) und Gitter (V): Holztor mit Eisenbeschlägen bzw. blaue Gitterstäbe
    drawGate(c, x, y, px, top, h, k) {
      const ts = this.ts;
      if (k === 'E') {
        c.fillStyle = '#4a2c16'; c.fillRect(px, top + ts, ts, h);
        const g = c.createLinearGradient(px, top, px + ts, top); g.addColorStop(0, '#7a4a25'); g.addColorStop(0.5, '#9a6232'); g.addColorStop(1, '#6a3e1d');
        c.fillStyle = g; c.fillRect(px, top, ts, ts);
        c.strokeStyle = 'rgba(40,20,5,.6)'; c.lineWidth = Math.max(1, ts * 0.025);
        for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(px + ts * i / 4, top); c.lineTo(px + ts * i / 4, top + ts); c.stroke(); }
        c.fillStyle = '#3a3a40'; c.fillRect(px, top + ts * 0.18, ts, ts * 0.1); c.fillRect(px, top + ts * 0.72, ts, ts * 0.1);
        c.fillStyle = '#c9a23a'; c.beginPath(); c.arc(px + ts * 0.5, top + ts * 0.5, ts * 0.12, 0, TAU); c.fill();
        c.fillStyle = '#2a1a0a'; c.fillRect(px + ts * 0.47, top + ts * 0.47, ts * 0.06, ts * 0.12);
        return;
      }
      c.fillStyle = 'rgba(20,40,70,.6)'; c.fillRect(px, top + ts, ts, h);
      for (let i = 0; i < 4; i++) {
        const bx = px + ts * (0.12 + i * 0.25), g = c.createLinearGradient(bx - ts * 0.06, 0, bx + ts * 0.06, 0);
        g.addColorStop(0, '#5a7fa8'); g.addColorStop(0.5, '#dfefff'); g.addColorStop(1, '#3d5a80');
        c.fillStyle = g; c.fillRect(bx - ts * 0.05, top, ts * 0.1, ts);
      }
      c.fillStyle = '#3d5a80'; c.fillRect(px, top + ts * 0.1, ts, ts * 0.1); c.fillRect(px, top + ts * 0.8, ts, ts * 0.1);
    }
    // Klangstein: Kristall in der Farbe seines Tons
    drawToneStone(c, x, y, px, top, h, lit) {
      const ts = this.ts, n = this.game.tones.get(y * W + x), col = TONE_COLS[(n - 3) % TONE_COLS.length], cx = px + ts / 2, cy = top + ts / 2;
      c.fillStyle = '#4a4650'; c.beginPath(); c.ellipse(cx, cy + ts * 0.32, ts * 0.42, ts * 0.16, 0, 0, TAU); c.fill();
      c.fillStyle = shade(col, -0.45); c.beginPath(); c.moveTo(cx - ts * 0.32, cy + ts * 0.25); c.lineTo(cx, cy + ts * 0.42); c.lineTo(cx + ts * 0.32, cy + ts * 0.25); c.lineTo(cx + ts * 0.3, cy - ts * 0.05); c.lineTo(cx - ts * 0.3, cy - ts * 0.05); c.fill();
      const g = c.createLinearGradient(cx - ts * 0.3, cy - ts * 0.4, cx + ts * 0.3, cy + ts * 0.2);
      g.addColorStop(0, lit ? '#ffffff' : shade(col, 0.45)); g.addColorStop(0.5, lit ? shade(col, 0.5) : col); g.addColorStop(1, shade(col, -0.3));
      c.fillStyle = g; c.beginPath(); c.moveTo(cx, cy - ts * 0.44); c.lineTo(cx + ts * 0.3, cy - ts * 0.08); c.lineTo(cx + ts * 0.2, cy + ts * 0.22); c.lineTo(cx - ts * 0.2, cy + ts * 0.22); c.lineTo(cx - ts * 0.3, cy - ts * 0.08); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = Math.max(1, ts * 0.02); c.beginPath(); c.moveTo(cx, cy - ts * 0.44); c.lineTo(cx - ts * 0.06, cy + ts * 0.22); c.stroke();
      // Note als Zeichen
      c.fillStyle = 'rgba(20,10,30,.55)'; c.font = '900 ' + Math.round(ts * 0.3) + 'px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('♪', cx + ts * 0.02, cy - ts * 0.02); c.textBaseline = 'alphabetic';
    }
    drawSwitch(c, x, y, px, top, h, on) {
      const ts = this.ts, cx = px + ts / 2, cy = top + ts / 2;
      c.fillStyle = '#2a2d36'; rrect(c, px + ts * 0.12, top + ts * 0.12, ts * 0.76, ts * 0.76 + h, ts * 0.12); c.fill();
      const g = c.createRadialGradient(cx - ts * 0.1, cy - ts * 0.1, ts * 0.05, cx, cy, ts * 0.38);
      g.addColorStop(0, on ? '#eaffff' : '#8a93a6'); g.addColorStop(1, on ? '#2fb8ff' : '#454b5a');
      c.fillStyle = g; c.beginPath(); c.arc(cx, cy, ts * 0.3, 0, TAU); c.fill();
      c.fillStyle = on ? '#ffffff' : '#ffd34d'; c.beginPath(); c.moveTo(cx + ts * 0.04, cy - ts * 0.2); c.lineTo(cx - ts * 0.1, cy + ts * 0.03); c.lineTo(cx, cy + ts * 0.03); c.lineTo(cx - ts * 0.04, cy + ts * 0.2); c.lineTo(cx + ts * 0.1, cy - ts * 0.03); c.lineTo(cx, cy - ts * 0.03); c.closePath(); c.fill();
    }
    // Schützengraben-Wall aus Sandsäcken
    drawSandbags(c, x, y, px, top, h) {
      const ts = this.ts;
      c.fillStyle = '#6e5a3a'; c.fillRect(px, top + ts, ts, h);
      for (let r = 0; r < 3; r++) for (let q = -1; q < 2; q++) {
        const off = r % 2 ? 0.25 : 0, bx = px + ts * (q * 0.5 + off + 0.25), by = top + ts * (r * 0.33 + 0.17);
        if (bx < px - ts * 0.2 || bx > px + ts * 1.2) continue;
        const g = c.createRadialGradient(bx - ts * 0.08, by - ts * 0.07, ts * 0.02, bx, by, ts * 0.3);
        g.addColorStop(0, '#e3d2a4'); g.addColorStop(0.7, '#c2aa74'); g.addColorStop(1, '#8a7448');
        c.fillStyle = g; rrect(c, bx - ts * 0.26, by - ts * 0.15, ts * 0.52, ts * 0.3, ts * 0.13); c.fill();
        c.strokeStyle = 'rgba(80,60,30,.5)'; c.lineWidth = Math.max(1, ts * 0.015); c.beginPath(); c.moveTo(bx - ts * 0.18, by); c.lineTo(bx + ts * 0.18, by); c.stroke();
      }
    }
    drawRock(c, x, y, px, top, h) {
      const ts = this.ts, cx = px + ts / 2, cy = top + ts / 2;
      c.fillStyle = '#4b4640'; c.beginPath(); c.ellipse(cx, cy + h * 0.8, ts * 0.48, ts * 0.38, 0, 0, TAU); c.fill();
      const g = c.createRadialGradient(cx - ts * 0.15, cy - ts * 0.18, ts * 0.05, cx, cy, ts * 0.55);
      g.addColorStop(0, '#c2b8a8'); g.addColorStop(0.6, '#8d8478'); g.addColorStop(1, '#5e574f');
      c.fillStyle = g; c.beginPath(); c.moveTo(cx - ts * 0.46, cy + ts * 0.1); c.quadraticCurveTo(cx - ts * 0.5, cy - ts * 0.35, cx - ts * 0.1, cy - ts * 0.46); c.quadraticCurveTo(cx + ts * 0.38, cy - ts * 0.5, cx + ts * 0.47, cy - ts * 0.05); c.quadraticCurveTo(cx + ts * 0.45, cy + ts * 0.42, cx, cy + ts * 0.44); c.quadraticCurveTo(cx - ts * 0.42, cy + ts * 0.42, cx - ts * 0.46, cy + ts * 0.1); c.fill();
      c.strokeStyle = 'rgba(40,30,20,.55)'; c.lineWidth = Math.max(1, ts * 0.03);
      c.beginPath(); c.moveTo(cx - ts * 0.2, cy - ts * 0.3); c.lineTo(cx - ts * 0.05, cy - ts * 0.05); c.lineTo(cx - ts * 0.18, cy + ts * 0.2); c.moveTo(cx - ts * 0.05, cy - ts * 0.05); c.lineTo(cx + ts * 0.25, cy + ts * 0.05); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.2)'; c.beginPath(); c.ellipse(cx - ts * 0.15, cy - ts * 0.28, ts * 0.18, ts * 0.07, -0.4, 0, TAU); c.fill();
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
      if (st === 'tree') { // Baumkrone von oben: Blätterbüschel mit Licht von oben links
        const cx = px + ts / 2, cy = top + ts / 2 + h * 0.5, R = ts * 0.6;
        c.fillStyle = shade(col, -0.5); c.beginPath(); c.arc(cx + ts * 0.06, cy + ts * 0.08, R, 0, TAU); c.fill();
        for (let i = 0; i < 7; i++) {
          const a = i * 0.9 + hash(x, y) * 6, d = R * (i ? 0.42 : 0), r = R * (i ? 0.52 : 0.7);
          const bx = cx + Math.cos(a) * d, by = cy + Math.sin(a) * d;
          const g = c.createRadialGradient(bx - r * 0.35, by - r * 0.4, r * 0.1, bx, by, r);
          g.addColorStop(0, shade(col, 0.32)); g.addColorStop(0.65, col); g.addColorStop(1, shade(col, -0.35));
          c.fillStyle = g; c.beginPath(); c.arc(bx, by, r, 0, TAU); c.fill();
        }
        c.fillStyle = 'rgba(255,255,220,.13)';
        for (let i = 0; i < 6; i++) { const hx = hash(x * 3 + i, y), hy = hash(y * 5 + i, x); c.beginPath(); c.ellipse(cx - R * 0.5 + hx * R * 0.8, cy - R * 0.55 + hy * R * 0.7, ts * 0.06, ts * 0.035, -0.6, 0, TAU); c.fill(); }
        if (hash(x * 9, y * 4) < 0.22) { c.fillStyle = '#d93a2f'; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(cx + (hash(i, x) - 0.5) * R, cy + (hash(y, i) - 0.5) * R, ts * 0.045, 0, TAU); c.fill(); } }
        return;
      }
      if (st === 'stone') { // Burgmauer mit Zinnen
        c.fillStyle = shade(col, -0.45); c.fillRect(px, py + ts - h, ts, h + 1);
        c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 1; c.beginPath(); c.moveTo(px + ts * 0.5, py + ts - h); c.lineTo(px + ts * 0.5, py + ts); c.stroke();
        const g = c.createLinearGradient(px, top, px + ts, top + ts); g.addColorStop(0, shade(col, 0.2)); g.addColorStop(1, shade(col, -0.15));
        c.fillStyle = g; c.fillRect(px, top, ts, ts);
        c.strokeStyle = 'rgba(40,35,30,.45)'; c.lineWidth = Math.max(1, ts * 0.025);
        for (let r = 0; r < 3; r++) { const yy = top + ts * r / 3; c.beginPath(); c.moveTo(px, yy); c.lineTo(px + ts, yy); c.stroke(); const off = r % 2 ? 0.5 : 0; for (let q = 0; q < 2; q++) { c.beginPath(); c.moveTo(px + ts * (off + q * 0.5), yy); c.lineTo(px + ts * (off + q * 0.5), yy + ts / 3); c.stroke(); } }
        c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(px, top, ts, ts * 0.05);
        if (hash(x, y) < 0.3) { c.fillStyle = 'rgba(70,110,50,.45)'; c.beginPath(); c.arc(px + ts * hash(y, x), top + ts * 0.8, ts * 0.12, 0, TAU); c.fill(); }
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
    // Junger Baum (Karte 't'): schmaler Stamm, kleine helle Krone. Fällt bei Explosionen um.
    drawSapling(c, x, y, px, py, h) {
      const ts = this.ts, th = this.theme, tree = th.blockStyle === 'tree', base = tree ? th.blocks[Math.floor(hash(x * 5 + 1, y * 3 + 2) * th.blocks.length)] : '#4f9a45';
      const col = shade(base, 0.16), cx = px + ts / 2 + (hash(x, y * 7) - 0.5) * ts * 0.12, cy = py + ts / 2 + h * 0.6 + (hash(y, x * 3) - 0.5) * ts * 0.1, R = ts * 0.36;
      c.fillStyle = 'rgba(40,28,14,.35)'; c.beginPath(); c.ellipse(cx + ts * 0.05, cy + ts * 0.2, ts * 0.2, ts * 0.1, 0, 0, TAU); c.fill(); // Wurzelteller
      c.fillStyle = '#6b4a2a'; c.fillRect(cx - ts * 0.05, cy - ts * 0.02, ts * 0.1, ts * 0.26); c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(cx - ts * 0.05, cy - ts * 0.02, ts * 0.03, ts * 0.26);
      c.fillStyle = shade(col, -0.45); c.beginPath(); c.arc(cx + ts * 0.04, cy - ts * 0.04, R, 0, TAU); c.fill();
      for (let i = 0; i < 5; i++) {
        const a = i * 1.26 + hash(x, y) * 6, d = R * (i ? 0.46 : 0), r = R * (i ? 0.5 : 0.66), bx = cx + Math.cos(a) * d, by = cy - ts * 0.1 + Math.sin(a) * d;
        const g = c.createRadialGradient(bx - r * 0.35, by - r * 0.4, r * 0.1, bx, by, r);
        g.addColorStop(0, shade(col, 0.38)); g.addColorStop(0.65, col); g.addColorStop(1, shade(col, -0.3));
        c.fillStyle = g; c.beginPath(); c.arc(bx, by, r, 0, TAU); c.fill();
      }
      if (th.snowCap) { c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(cx - R * 0.15, cy - ts * 0.16, R * 0.55, 0, TAU); c.fill(); }
      else if (th.meadow && hash(x * 2, y * 9) < 0.5) { c.fillStyle = hash(x, y) < 0.5 ? '#fff1f6' : '#ffe9a8'; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(cx + (hash(i * 3, x) - 0.5) * R * 1.3, cy - ts * 0.1 + (hash(y, i * 5) - 0.5) * R * 1.3, ts * 0.035, 0, TAU); c.fill(); } }
    }
    // Umgestürzter junger Baum: Stumpf und liegender Stamm mit Krone bleiben als Bodenbild liegen (befahrbar)
    stampTrunk(x, y, dx, dy, burn) {
      const c = this.decal.getContext('2d'), ts = this.ts, th = this.theme, a = Math.atan2(dy, dx);
      c.save(); c.translate(x * ts, y * ts);
      c.fillStyle = 'rgba(30,20,10,.3)'; c.beginPath(); c.ellipse(0, ts * 0.04, ts * 0.2, ts * 0.13, 0, 0, TAU); c.fill();
      c.fillStyle = burn ? '#2b2420' : '#7a5632'; c.beginPath(); c.arc(0, 0, ts * 0.12, 0, TAU); c.fill();
      c.fillStyle = burn ? '#3a312b' : '#d9b98a'; c.beginPath(); c.arc(0, 0, ts * 0.085, 0, TAU); c.fill();
      c.strokeStyle = burn ? '#1c1714' : '#a8824f'; c.lineWidth = Math.max(1, ts * 0.015); c.beginPath(); c.arc(0, 0, ts * 0.045, 0, TAU); c.stroke();
      c.rotate(a);
      c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(ts * 0.16, -ts * 0.02, ts * 0.62, ts * 0.13);
      c.fillStyle = burn ? '#2b2420' : '#6b4a2a'; c.fillRect(ts * 0.16, -ts * 0.055, ts * 0.6, ts * 0.11);
      c.fillStyle = burn ? 'rgba(255,255,255,.05)' : 'rgba(255,255,255,.2)'; c.fillRect(ts * 0.16, -ts * 0.055, ts * 0.6, ts * 0.03);
      const base = th.blockStyle === 'tree' ? th.blocks[0] : '#4f9a45', col = burn ? '#3b352f' : shade(base, 0.05);
      for (let i = 0; i < 5; i++) { const px = ts * (0.72 + (i % 3) * 0.12), py = ts * ((i % 2 ? 0.1 : -0.1) + (Math.random() - 0.5) * 0.06), r = ts * (0.17 - i * 0.012); c.fillStyle = shade(col, -0.25 + i * 0.07); c.beginPath(); c.arc(px, py, r, 0, TAU); c.fill(); }
      c.restore();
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
    // Farben der Splitter, die ein Schuss aus den Hindernissen dieses Raums schlägt (Rinde und Laub, Stein, Holz)
    chipCols() {
      const th = this.theme, st = th.blockStyle || 'wood';
      if (st === 'tree') return ['#6b4a2a', '#8a6238', '#5fae4d', '#3f8a3a'];
      if (st === 'rock' || st === 'stone') return [th.blocks[0], th.blocks[1], '#d6d2cc', '#5a5550'];
      return [th.blocks[0], th.blocks[1 % th.blocks.length], '#e2bf86'];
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
    // Dauerlicht, das in jedem Bild neu gesetzt wird: gilt genau für dieses Bild. So ist es bei 60 und 144 Hz gleich hell
    // (früher sammelten sich solche Lichter an: je mehr Bilder pro Sekunde, desto greller). g = Stärke des farbigen Scheins
    frameLight(x, y, r, col, a, g) { if (this.theme && this.theme.dark) (this.flights || (this.flights = [])).push({ x, y, r, col, a: a || 0.95, g: g || 1 }); }
    // „pro Bild mit Wahrscheinlichkeit p“ unabhängig von der Bildrate (p gilt für 60 Bilder je Sekunde)
    chance(p) { return Math.random() < p * (this.fw || 0); }
    addLight(x, y, r, col, life, a) { if (this.theme && this.theme.dark) this.lights.push({ x, y, r, col, life: life || 0.5, a: a || 0.95, t: 0 }); }
    onEvents(evs) {
      for (const ev of evs) {
        const LT = { shot: [1.8, 0.14], boom: [4, 0.5], blast: [3.6, 0.45], mboom: [6, 0.8], mega: [10, 1.2], revive: [2.5, 0.6], guard: [2.2, 0.5] }[ev.e];
        if (LT && ev.x !== undefined) this.addLight(ev.x, ev.y, LT[0], '#ffd9a0', LT[1]);
        switch (ev.e) {
          case 'shot':
            this.burst(ev.x, ev.y, ev.rocket ? 8 : 5, { color: 'rgba(240,240,240,.8)', speed: 1.2, life: 0.35, size: 0.1, grow: 0.4 });
            break;
          case 'mg': { // Mündungsblitz + Hülse fliegt seitlich heraus
            this.burst(ev.x, ev.y, 3, { colors: ['#fff2b0', '#ffc861'], speed: 2.2, life: 0.12, size: 0.07 });
            const side = ev.a + Math.PI / 2 * (Math.random() < 0.5 ? 1 : -1), sp = 1 + Math.random() * 0.8;
            this.parts.push({ x: ev.hx, y: ev.hy, vx: Math.cos(side) * sp, vy: Math.sin(side) * sp, z: 0.42, vz: 0.6 + Math.random() * 0.8, life: 3.2, t: 0, size: 0.05, kind: 'casing', spin: (Math.random() - 0.5) * 30, a: Math.random() * 6, drag: 1.2, grow: 0, color: '#d9a93a' });
            break; }
          case 'mghit': this.burst(ev.x, ev.y, 4, { colors: ['#fff6c2', '#ffd36b', '#ffffff'], speed: 2.6, life: 0.18, size: 0.05 }); break;
          case 'bounce':
            this.burst(ev.x, ev.y, 6, { colors: ['#fff6c2', '#ffd36b'], speed: 3, life: 0.25, size: 0.06 });
            this.burst(ev.x, ev.y, 4, { colors: this.chipCols(), speed: 2.6, life: 0.55, size: 0.055, kind: 'chunk' }); // Splitter aus dem getroffenen Hindernis
            break;
          case 'fizzle': case 'clash':
            this.burst(ev.x, ev.y, 10, { colors: ['#ffffff', '#ffd36b', '#bbbbbb'], speed: 2.4, life: 0.35, size: 0.08 });
            if (ev.wall) this.burst(ev.x, ev.y, 7, { colors: this.chipCols(), speed: 3, life: 0.65, size: 0.06, kind: 'chunk' });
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
          case 'snowpuff':
            this.burst(ev.x, ev.y, 18, { colors: ['#ffffff', '#e6eef8', '#c9d8ea'], speed: 3, life: 0.7, size: 0.1 });
            this.parts.push({ x: ev.x, y: ev.y, vx: 0, vy: 0, life: 0.5, t: 0, size: 1, kind: 'ring', color: '#ffffff', drag: 0, grow: 0 });
            break;
          case 'bonk':
            this.burst(ev.x, ev.y, 16, { colors: ['#ffd34d', '#ffffff'], speed: 4, life: 0.5, size: 0.09 }); this.shake = Math.max(this.shake, 0.5);
            break;
          case 'dash': this.shake = Math.max(this.shake, 0.15); break;
          case 'splash':
            this.burst(ev.x, ev.y, ev.up ? 14 : 9, { colors: ['#d8f2ff', '#9fd0c0', '#ffffff'], speed: 2.4, life: 0.5, size: 0.06 });
            this.parts.push({ x: ev.x, y: ev.y, vx: 0, vy: 0, life: 0.6, t: 0, size: 0.9, kind: 'ring', color: 'rgba(220,245,255,.8)', drag: 0, grow: 0 });
            break;
          case 'pumpsdown':
            this.burst(ev.x, ev.y, 30, { colors: ['#6fe09a', '#ffffff', '#ffd34d'], speed: 5, life: 0.8, size: 0.08 });
            this.parts.push({ x: ev.x, y: ev.y, vx: 0, vy: 0, life: 0.7, t: 0, size: 2.2, kind: 'ring', color: '#6fe09a', drag: 0, grow: 0 });
            this.parts.push({ x: ev.x, y: ev.y - 1, vx: 0, vy: -0.6, life: 1.8, t: 0, size: 0.5, kind: 'text', txt: 'Kuppel offen!', color: '#fff27a', drag: 0.4, grow: 0 });
            this.shake = Math.max(this.shake, 0.45);
            break;
          case 'lantern':
            this.burst(ev.x, ev.y - 0.2, 18, { colors: ['#ffcf6b', '#fff6d8', '#ff9a4d'], speed: 2.8, life: 0.7, size: 0.06 });
            this.parts.push({ x: ev.x, y: ev.y, vx: 0, vy: 0, life: 0.7, t: 0, size: 2.6, kind: 'ring', color: 'rgba(255,210,120,.8)', drag: 0, grow: 0 });
            break;
          case 'owlland':
            this.burst(ev.x, ev.y, 26, { colors: ['#8a7a64', '#c8b494', '#ffffff'], speed: 4, life: 0.8, size: 0.09 });
            this.parts.push({ x: ev.x, y: ev.y, vx: 0, vy: 0, life: 0.6, t: 0, size: 2, kind: 'ring', color: '#ffd34d', drag: 0, grow: 0 });
            this.shake = Math.max(this.shake, 0.6);
            break;
          case 'shadegrab':
            this.burst(ev.x, ev.y, 16, { colors: ['#2b2142', '#9a6cff', '#f4eaff'], speed: 3, life: 0.6, size: 0.08 });
            break;
          case 'ultimate': this.flash = 0.3; break;
          case 'ultgo': this.shake = Math.max(this.shake, 0.25); break;
          case 'poof':
            this.burst(ev.x, ev.y, 20, { colors: ['#ffd6ea', '#fff6c8', '#c9f0ff', '#ffffff'], speed: 3, life: 0.9, size: 0.1 });
            this.parts.push({ x: ev.x, y: ev.y - 0.3, vx: 0, vy: -0.7, life: 1.1, t: 0, size: 0.38, kind: 'text', txt: 'puff!', color: '#ffd6ea', drag: 0.5, grow: 0 });
            break;
          case 'secret':
            this.burst(ev.x, ev.y, 30, { colors: ['#c77dff', '#ffd34d', '#fff6c8', '#ff8fb5'], speed: 3.6, life: 1, size: 0.09 });
            this.parts.push({ x: ev.x, y: ev.y, vx: 0, vy: 0, life: 0.7, t: 0, size: 2.2, kind: 'ring', color: '#ffd34d', drag: 0, grow: 0 });
            break;
          case 'netted':
            this.burst(ev.x, ev.y, 14, { colors: ['#c9a868', '#8a6a3a', '#ffffff'], speed: 2.4, life: 0.6, size: 0.07 });
            this.parts.push({ x: ev.x, y: ev.y - 0.6, vx: 0, vy: -0.6, life: 1.2, t: 0, size: 0.34, kind: 'text', txt: 'Hilfe!', color: '#ffe0a8', drag: 0.5, grow: 0 });
            break;
          case 'nethit': this.burst(ev.x, ev.y, 8, { colors: ['#c9a868', '#6a4a2a'], speed: 2.2, life: 0.45, size: 0.06 }); break;
          case 'netfree':
            this.burst(ev.x, ev.y, 22, { colors: ['#c9a868', '#ffe9a8', '#ffffff'], speed: 3.4, life: 0.8, size: 0.08 });
            this.parts.push({ x: ev.x, y: ev.y - 0.6, vx: 0, vy: -0.6, life: 1.2, t: 0, size: 0.34, kind: 'text', txt: 'Danke!', color: '#bff5c8', drag: 0.5, grow: 0 });
            break;
          case 'deerram':
            this.burst(ev.x, ev.y, 28, { colors: ['#c58a52', '#ffd34d', '#ffffff'], speed: 4.2, life: 0.8, size: 0.1 });
            this.parts.push({ x: ev.x, y: ev.y, vx: 0, vy: 0, life: 0.6, t: 0, size: 2, kind: 'ring', color: '#ffd34d', drag: 0, grow: 0 });
            this.parts.push({ x: ev.x, y: ev.y - 0.9, vx: 0, vy: -0.5, life: 1.2, t: 0, size: 0.42, kind: 'text', txt: 'RUMMS!', color: '#ffd34d', drag: 0.5, grow: 0 });
            this.shake = Math.max(this.shake, 0.6);
            break;
          case 'buoydrop':
            this.parts.push({ x: ev.x, y: ev.y, vx: 0, vy: 0, life: 0.5, t: 0, size: 0.7, kind: 'ring', color: 'rgba(220,245,255,.8)', drag: 0, grow: 0 });
            break;
          case 'pumpsup':
            this.parts.push({ x: ev.x, y: ev.y, vx: 0, vy: 0, life: 0.8, t: 0, size: 2, kind: 'ring', color: '#6fe09a', drag: 0, grow: 0 });
            break;
          case 'eject':
            this.parts.push({ x: ev.x, y: ev.y, vx: 0.4, vy: -1.1, life: 4.5, t: 0, size: 1, kind: 'para', pilot: ev.pilot, color: '#fff', drag: 0, grow: 0 });
            break;
          case 'cheese':
            this.burst(ev.x, ev.y, ev.big ? 22 : 4, { colors: ['#ffe27a', '#fff6c8', '#ffb72e'], speed: ev.big ? 3.5 : 1.6, life: ev.big ? 0.8 : 0.35, size: ev.big ? 0.07 : 0.045 });
            if (ev.big) { this.parts.push({ x: ev.x, y: ev.y - 0.4, vx: 0, vy: -0.8, life: 1.4, t: 0, size: 0.42, kind: 'text', txt: '+' + ev.v + ' 🧀', color: '#ffe27a', drag: 0.5, grow: 0 }); this.parts.push({ x: ev.x, y: ev.y, vx: 0, vy: 0, life: 0.6, t: 0, size: 1.2, kind: 'ring', color: '#ffe27a', drag: 0, grow: 0 }); }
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
            this.burst(ev.x, ev.y, ev.boss ? 12 : 7, { colors: ['#8d949c', '#5d646c', '#c3c9cf', '#3a3f45'], speed: 4.2, life: 0.8, size: 0.07, kind: 'chunk' }); // Blechsplitter
            this.shake = Math.max(this.shake, ev.boss ? 0.12 : 0.06);
            break;
          case 'bees': { // das Nest platzt: Honig spritzt, die Schwärme fliegen los
            this.burst(ev.x, ev.y, 26, { colors: ['#ffd75a', '#f6b91f', '#fff1b0', '#b97a0a'], speed: 3.2, life: 0.9, size: 0.11, kind: 'chunk' });
            this.burst(ev.x, ev.y, 14, { colors: ['#ffe58a', '#ffcf2a'], speed: 1.6, life: 0.7, size: 0.07 });
            this.parts.push({ x: ev.x, y: ev.y, vx: 0, vy: 0, life: 0.45, t: 0, size: 1.5, kind: 'ring', color: '#ffe58a', drag: 0, grow: 0 });
            const dc = this.decal.getContext('2d'), ts = this.ts; dc.fillStyle = 'rgba(246,185,31,.6)';
            for (let i = 0; i < 9; i++) { const a = i * 2.4, d = (0.1 + (i % 4) * 0.13) * ts; dc.beginPath(); dc.ellipse(ev.x * ts + Math.cos(a) * d, ev.y * ts + Math.sin(a) * d, ts * (0.16 - i * 0.012), ts * (0.11 - i * 0.008), a, 0, TAU); dc.fill(); }
            this.swarms = (this.swarms || []).concat((ev.ids || []).map((id) => ({ id, x: ev.x, y: ev.y })));
            this.buildBlocks();
            break; }
          case 'burnt': this.buildBlocks(); break;
          case 'sapfall':
            this.burst(ev.x, ev.y, 16, { colors: ev.burn ? ['#3b352f', '#57493c', '#ff8a3d'] : ['#5fae4d', '#7cc45f', '#3f8a3a', '#a8d977'], speed: 3.2, life: 0.9, size: 0.09, kind: 'chunk' });
            this.burst(ev.x + ev.dx * 0.5, ev.y + ev.dy * 0.5, 9, { colors: ['#c9a26a', '#8a6238', '#e2bf86'], speed: 2.4, life: 0.7, size: 0.07, kind: 'chunk' });
            this.burst(ev.x + ev.dx * 0.7, ev.y + ev.dy * 0.7, 6, { colors: ['rgba(150,135,110,.45)'], speed: 0.8, life: 0.9, size: 0.25, grow: 0.8, drag: 1.5 });
            this.stampTrunk(ev.x, ev.y, ev.dx, ev.dy, ev.burn);
            this.buildBlocks();
            break;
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
          case 'cagehit': // Käfig: Gitter klirrt, Späne fliegen
            this.cageShake = 0.35;
            this.burst(ev.x, ev.y, 9, { colors: ['#b9bcc4', '#e8eaee', '#8a6a44'], speed: 3, life: 0.6, size: 0.07, kind: 'chunk' });
            this.burst(ev.x, ev.y, 6, { colors: ['#fff6c8', '#ffd34d'], speed: 3.5, life: 0.3, size: 0.05 });
            break;
          case 'freed': // Käfig bricht auf, das Tier hüpft heraus
            this.burst(ev.x, ev.y, 24, { colors: ['#b9bcc4', '#8d9099', '#8a6a44', '#6b4a2b'], speed: 5, life: 1, size: 0.11, kind: 'chunk' });
            this.burst(ev.x, ev.y, 14, { colors: ['#e8d9a0', '#d9c27a'], speed: 2.2, life: 0.9, size: 0.06 });
            this.parts.push({ x: ev.x, y: ev.y, vx: 0, vy: 0, life: 0.5, t: 0, size: 1.5, kind: 'ring', color: '#fff2a0', drag: 0, grow: 0 });
            this.parts.push({ x: ev.x, y: ev.y - 0.8, vx: 0, vy: -0.4, life: 1.8, t: 0, size: 0.48, kind: 'text', txt: 'Frei!', color: '#fff27a', drag: 0.5, grow: 0 });
            this.freed.push({ kind: ev.kind, x: ev.x, y: ev.y, t: 0, hurt: !!ev.hurt, heart: 0 });
            this.shake = Math.max(this.shake, 0.25);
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
          case 'lob': case 'empthrow':
            this.burst(ev.x, ev.y, 8, { colors: ev.e === 'emp' ? ['#bfe6ff'] : ['rgba(230,230,230,.8)', '#ffd36b'], speed: 1.5, life: 0.4, size: 0.1, grow: 0.5 });
            break;
          case 'shellboom':
            if (ev.big) { this.burst(ev.x, ev.y, 46, { colors: ['#fff7cf', '#ffd36b', '#ff8f3d', '#ff5a2e'], speed: 7.5, life: 0.75, size: 0.3, grow: 1 }); this.burst(ev.x, ev.y, 22, { colors: ['rgba(60,55,50,.6)', 'rgba(110,100,90,.5)'], speed: 2.4, life: 2, size: 0.5, grow: 1.2, drag: 1.2 }); this.burst(ev.x, ev.y, 18, { colors: ['#5a4a38', '#7a6648', '#3c3228'], speed: 6, life: 0.9, size: 0.09, grow: 0, drag: 2.2 }); this.parts.push({ x: ev.x, y: ev.y, vx: 0, vy: 0, life: 0.5, t: 0, size: ev.r * 1.5, kind: 'ring', color: '#fff0c8', drag: 0, grow: 0 }); this.shake = Math.max(this.shake, 0.42); this.flash = Math.max(this.flash, 0.22); this.addLight(ev.x, ev.y, 6, '#ffc36b', 0.8); }
            this.burst(ev.x, ev.y, 34, { colors: ['#fff3b0', '#ffc04d', '#ff7a33', '#ff4d2e'], speed: 4.5, life: 0.55, size: 0.22, grow: 0.8 });
            this.burst(ev.x, ev.y, 16, { colors: ['rgba(70,65,60,.55)', 'rgba(120,110,100,.45)'], speed: 1.6, life: 1.4, size: 0.35, grow: 1, drag: 1.4 });
            this.parts.push({ x: ev.x, y: ev.y, vx: 0, vy: 0, life: 0.35, t: 0, size: ev.r * 1.1, kind: 'ring', color: '#ffd9a0', drag: 0, grow: 0 });
            this.stampScorch(ev.x, ev.y, ev.r * 0.8); this.addLight(ev.x, ev.y, 3.5, '#ffb347', 0.5);
            this.shake = Math.max(this.shake, 0.25);
            break;
          case 'emp':
            this.burst(ev.x, ev.y, 50, { colors: ['#ffffff', '#bfe6ff', '#6fd6ff', '#2f9bff'], speed: 5, life: 0.6, size: 0.07 });
            [[0.4, '#ffffff', 1], [0.7, '#6fd6ff', 1.3]].forEach(([l, col, k]) => this.parts.push({ x: ev.x, y: ev.y, vx: 0, vy: 0, life: l, t: 0, size: ev.r * k, kind: 'ring', color: col, drag: 0, grow: 0 }));
            this.addLight(ev.x, ev.y, 4, '#6fd6ff', 0.6); this.flash = Math.max(this.flash, 0.2);
            break;
          case 'stun': case 'zap': case 'switch':
            this.burst(ev.x, ev.y, 12, { colors: ['#ffffff', '#9fe8ff'], speed: 3, life: 0.3, size: 0.05 });
            break;
          case 'split': case 'summon':
            this.burst(ev.x, ev.y, 24, { colors: ev.color ? [ev.color, '#f6d36b', '#ffffff'] : ['rgba(80,70,90,.6)', 'rgba(150,140,160,.5)'], speed: 3, life: 0.8, size: ev.color ? 0.1 : 0.3, grow: ev.color ? 0 : 1, kind: ev.color ? 'chunk' : 'dot' });
            break;
          case 'repair': {
            const n = 10; for (let k = 0; k < n; k++) { const q = k / n; this.parts.push({ x: ev.x + (ev.tx - ev.x) * q, y: ev.y + (ev.ty - ev.y) * q, vx: 0, vy: -0.3, life: 0.5 + q * 0.3, t: 0, size: 0.06, color: '#ffd34d', drag: 0, grow: 0.5, kind: 'dot' }); }
            this.parts.push({ x: ev.tx, y: ev.ty, vx: 0, vy: 0, life: 0.5, t: 0, size: 1, kind: 'ring', color: '#9ee8ff', drag: 0, grow: 0 });
            break;
          }
          case 'clang': case 'drillhit':
            this.burst(ev.x, ev.y, 12, { colors: ['#ffffff', '#fff2a0', '#ffd36b'], speed: 4, life: 0.25, size: 0.05 });
            break;
          case 'tone':
            this.parts.push({ x: ev.x, y: ev.y - 0.2, vx: 0, vy: 0, life: 0.6, t: 0, size: 1.3, kind: 'ring', color: TONE_COLS[(ev.note - 3) % TONE_COLS.length], drag: 0, grow: 0 });
            this.addLight(ev.x, ev.y, 2.5, TONE_COLS[(ev.note - 3) % TONE_COLS.length], 0.6);
            break;
          case 'wrong':
            this.burst(ev.x, ev.y, 16, { colors: ['#ff3030', '#ff8080'], speed: 3, life: 0.5, size: 0.08 });
            break;
          case 'uncover':
            if (ev.kind === 'gras') this.burst(ev.x, ev.y, 12, { colors: ['#58a845', '#3f8f3a', '#8fd063', '#6f5334'], speed: 2.2, life: 0.6, size: 0.07, kind: 'chunk' });
            else this.burst(ev.x, ev.y, 12, { colors: ['#e8862a', '#d8322b', '#4fa63f', '#5f3f25'], speed: 2.4, life: 0.65, size: 0.07, kind: 'chunk' });
            if (ev.plate) { this.burst(ev.x, ev.y, 26, { colors: ['#ffffff', '#fff2a0', '#ffd34d'], speed: 3.2, life: 0.9, size: 0.06 }); this.parts.push({ x: ev.x, y: ev.y, vx: 0, vy: 0, life: 0.5, t: 0, size: 1.1, kind: 'ring', color: '#ffd34d', drag: 0, grow: 0 }); }
            break;
          case 'coverhint': // es blitzt gelb unter dem Grün
            for (let i = 0; i < 7; i++) this.parts.push({ x: ev.x + (Math.random() - 0.5) * 0.5, y: ev.y + (Math.random() - 0.5) * 0.5, vx: 0, vy: -0.5 - Math.random() * 0.5, life: 0.9 + Math.random() * 0.5, t: 0, size: 0.045, color: i % 2 ? '#fff2a0' : '#ffd34d', drag: 0.5, grow: 0, kind: 'dot' });
            this.parts.push({ x: ev.x, y: ev.y, vx: 0, vy: 0, life: 0.6, t: 0, size: 0.6, kind: 'ring', color: '#ffe27a', drag: 0, grow: 0 });
            break;
          case 'solved':
            this.burst(ev.x, ev.y, 60, { colors: ['#ffffff', '#fff2a0', '#7ee0a0', '#9fe8ff'], speed: 5, life: 1.1, size: 0.08 });
            break;
          case 'gate': case 'door':
            this.buildBlocks();
            this.burst(ev.x, ev.y, 20, { colors: ['rgba(200,190,170,.6)', 'rgba(150,140,120,.5)'], speed: 2, life: 1, size: 0.25, grow: 0.8 });
            break;
          case 'rockbreak':
            this.burst(ev.x, ev.y, 22, { colors: ['#8d8478', '#c2b8a8', '#5e574f'], speed: 3.5, life: 0.9, size: 0.13, kind: 'chunk' });
            if (this.bbAt !== this.time) { this.bbAt = this.time; this.buildBlocks(); } // mehrere Felsen im selben Bild: nur einmal neu aufbauen
            break;
          case 'oilfire':
            this.burst(ev.x, ev.y, 10, { colors: ['#17131a', '#2a2330', '#3a3140'], speed: 4, life: 0.5, size: 0.1, drag: 3 });
            this.addLight(ev.x, ev.y, 3, '#ff9a3c', 0.6);
            break;
          case 'helper':
            this.helpAn.push({ kind: ev.kind, x: ev.x, y: ev.y, T: ev.T, t: 0 });
            break;
          case 'bossphase':
            this.parts.push({ x: ev.x, y: ev.y, vx: 0, vy: 0, life: 0.7, t: 0, size: ev.n >= 3 ? 5 : 3.2, kind: 'ring', color: ev.n >= 3 ? '#ff5a4d' : '#c9a6ff', drag: 0, grow: 0 });
            this.burst(ev.x, ev.y, ev.n >= 3 ? 40 : 24, { colors: ev.n >= 3 ? ['#ff5a4d', '#ffb347', '#fff2a0'] : ['#3a3140', '#6b4fa0', '#17131a'], speed: 6, life: 0.8, size: 0.16, drag: 2 });
            this.parts.push({ x: ev.x, y: ev.y - 1.5, vx: 0, vy: -0.25, life: 2.6, t: 0, size: 0.5, kind: 'text', txt: ev.n >= 3 ? 'ICH MACH EUCH PLATT!' : 'Jetzt wird’s dreckig!', color: ev.n >= 3 ? '#ff8f7a' : '#e2d0ff', drag: 0.5, grow: 0 });
            this.shake = Math.max(this.shake, ev.n >= 3 ? 0.6 : 0.35); if (ev.n >= 3) this.bolt = 1;
            break;
          case 'shield':
            this.burst(ev.x, ev.y, 18, { colors: ['#bff4ff', '#6fd6ff', '#ffffff'], speed: 3, life: 0.5, size: 0.08 });
            this.parts.push({ x: ev.x, y: ev.y, vx: 0, vy: 0, life: 0.4, t: 0, size: 1.0, kind: 'ring', color: '#9ee8ff', drag: 0, grow: 0 });
            break;
        }
      }
    }
    // ---------- Panzer ----------
    // Maus schaut oben aus der Luke (Draufsicht) – Fell je Spieler, Schal in Panzerfarbe
    drawMouse(c, t, alpha, sc) {
      const ts = this.ts, fur = t.pIdx === 1 ? '#dcb48e' : '#cfc7cc', furD = t.pIdx === 1 ? '#b98f68' : '#a59ea6', pink = '#f4a6b8';
      const tm = this.time || 0, bob = Math.sin(tm * 3 + (t.pIdx || 0)) * 0.006 * ts;
      c.save(); c.globalAlpha = alpha; c.translate(t.x * ts, t.y * ts); c.scale(sc, sc); c.rotate(t.ta); c.translate(-ts * 0.07 + bob, 0); c.scale(1.45, 1.45);
      c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.arc(0, 0, ts * 0.085, 0, TAU); c.fill(); // Lukenrand
      c.fillStyle = shade(t.color, -0.15); c.beginPath(); c.arc(-ts * 0.012, 0, ts * 0.075, 0, TAU); c.fill(); // Schal
      for (const k of [-1, 1]) { // große runde Ohren
        const wig = Math.sin(tm * 2.3 + k) * 0.04;
        c.save(); c.translate(-ts * 0.035, k * ts * 0.07); c.rotate(wig);
        c.fillStyle = furD; c.beginPath(); c.arc(0, 0, ts * 0.058, 0, TAU); c.fill();
        c.fillStyle = fur; c.beginPath(); c.arc(0, 0, ts * 0.052, 0, TAU); c.fill();
        c.fillStyle = pink; c.beginPath(); c.arc(ts * 0.006, k * ts * 0.004, ts * 0.034, 0, TAU); c.fill();
        c.restore();
      }
      const hg = c.createRadialGradient(-ts * 0.02, -ts * 0.02, ts * 0.01, 0, 0, ts * 0.07);
      hg.addColorStop(0, shade(fur, 0.25)); hg.addColorStop(1, furD);
      c.fillStyle = hg; c.beginPath(); c.ellipse(ts * 0.01, 0, ts * 0.062, ts * 0.056, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(40,25,30,.55)'; c.lineWidth = Math.max(0.6, ts * 0.008); c.stroke(); // Kopf
      c.fillStyle = fur; c.beginPath(); c.ellipse(ts * 0.06, 0, ts * 0.03, ts * 0.026, 0, 0, TAU); c.fill(); // Schnäuzchen
      c.fillStyle = pink; c.beginPath(); c.arc(ts * 0.088, 0, ts * 0.011, 0, TAU); c.fill(); // Nase
      const blink = (tm + (t.pIdx || 0) * 1.3) % 3.4 < 0.12;
      for (const k of [-1, 1]) {
        c.fillStyle = '#140d14'; c.beginPath(); c.ellipse(ts * 0.035, k * ts * 0.026, ts * 0.013, blink ? ts * 0.003 : ts * 0.012, 0, 0, TAU); c.fill();
        if (!blink) { c.fillStyle = '#fff'; c.beginPath(); c.arc(ts * 0.039, k * ts * 0.026 - ts * 0.004, ts * 0.0045, 0, TAU); c.fill(); }
        c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = Math.max(0.5, ts * 0.005);
        for (const w of [-0.3, 0.3]) { c.beginPath(); c.moveTo(ts * 0.075, k * ts * 0.012); c.lineTo(ts * 0.12, k * ts * (0.04 + w * 0.04)); c.stroke(); }
      }
      if (t.hat) this.drawHat(c, t.hat, ts, tm);
      if (t.noDome) { c.restore(); return; }
      // Glaskuppel über der Maus: leicht getönt, Spiegelung oben links, Metallring
      const R = ts * 0.118;
      const gg = c.createRadialGradient(-R * 0.35, -R * 0.35, R * 0.1, 0, 0, R);
      gg.addColorStop(0, 'rgba(255,255,255,.10)'); gg.addColorStop(0.75, 'rgba(170,220,255,.10)'); gg.addColorStop(1, 'rgba(120,190,255,.34)');
      c.fillStyle = gg; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill();
      c.strokeStyle = shade(t.color, -0.5); c.lineWidth = Math.max(1, ts * 0.018); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = Math.max(0.8, ts * 0.007); c.beginPath(); c.arc(0, 0, R - ts * 0.008, 0, TAU); c.stroke();
      c.rotate(-t.ta); // Lichtreflex bleibt immer oben links
      c.fillStyle = 'rgba(255,255,255,.62)'; c.beginPath(); c.ellipse(-R * 0.42, -R * 0.45, R * 0.34, R * 0.13, -0.75, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.arc(R * 0.45, R * 0.42, R * 0.07, 0, TAU); c.fill();
      c.restore();
    }
    // Lackierungen für Spielerpanzer (auf die Wanne, innerhalb ihrer Form)
    drawPaint(c, paint, L, Wd, ts, clip) {
      c.save(); clip(); c.clip();
      if (paint === 'gold') { const g = c.createLinearGradient(-L * 0.5, -Wd * 0.4, L * 0.5, Wd * 0.4); g.addColorStop(0, '#fff2b0'); g.addColorStop(0.35, '#f2c14e'); g.addColorStop(0.65, '#b8862a'); g.addColorStop(1, '#ffe38a'); c.globalAlpha = 0.55; c.fillStyle = g; c.fillRect(-L, -Wd, L * 2, Wd * 2); c.globalAlpha = 1; c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = ts * 0.03; c.beginPath(); c.moveTo(-L * 0.3, -Wd * 0.4); c.lineTo(L * 0.1, Wd * 0.4); c.stroke(); }
      if (paint === 'streifen') { c.fillStyle = 'rgba(255,255,255,.85)'; for (const k of [-1, 1]) c.fillRect(-L, k * Wd * 0.1 - Wd * 0.05, L * 2, Wd * 0.1); }
      if (paint === 'punkte') { c.fillStyle = 'rgba(255,255,255,.92)'; for (let i = -3; i <= 3; i++) for (let j = -1; j <= 1; j++) { c.beginPath(); c.arc(i * L * 0.16 + (j % 2 ? L * 0.08 : 0), j * Wd * 0.26, ts * 0.055, 0, TAU); c.fill(); } }
      if (paint === 'tarn') { const cs = ['rgba(52,78,40,.92)', 'rgba(120,100,60,.9)', 'rgba(30,40,24,.9)']; for (let i = 0; i < 9; i++) { c.fillStyle = cs[i % 3]; c.beginPath(); c.ellipse(-L * 0.4 + (i * 0.37 % 1) * L * 0.8, -Wd * 0.3 + (i * 0.61 % 1) * Wd * 0.6, ts * 0.12, ts * 0.07, i, 0, TAU); c.fill(); } }
      if (paint === 'flammen') { for (const k of [-1, 1]) { c.fillStyle = 'rgba(255,120,30,.9)'; c.beginPath(); c.moveTo(-L * 0.46, k * Wd * 0.36); for (let i = 0; i <= 6; i++) c.lineTo(-L * 0.46 + i * L * 0.12, k * Wd * (0.36 - (i % 2 ? 0.14 : 0.36) * (1 - i / 7))); c.lineTo(L * 0.3, k * Wd * 0.36); c.closePath(); c.fill(); c.fillStyle = 'rgba(255,220,80,.9)'; c.beginPath(); c.moveTo(-L * 0.46, k * Wd * 0.36); for (let i = 0; i <= 5; i++) c.lineTo(-L * 0.46 + i * L * 0.1, k * Wd * (0.36 - (i % 2 ? 0.07 : 0.22) * (1 - i / 6))); c.lineTo(L * 0.1, k * Wd * 0.36); c.closePath(); c.fill(); } }
      c.restore();
    }
    // Mützen für die Mäuse (Draufsicht, Maus schaut nach +x)
    drawHat(c, hat, ts, tm) {
      const u = ts * 0.06; c.save(); c.translate(-u * 0.1, 0);
      if (hat === 'zipfel') { c.fillStyle = '#e5484d'; c.beginPath(); c.moveTo(u * 0.55, -u * 0.75); c.quadraticCurveTo(-u * 1.6, -u * 0.2 + Math.sin(tm * 3) * u * 0.2, -u * 2.0, u * 0.2); c.quadraticCurveTo(-u * 1.2, u * 0.5, u * 0.55, u * 0.75); c.closePath(); c.fill(); c.fillStyle = '#fff'; c.fillRect(u * 0.35, -u * 0.8, u * 0.32, u * 1.6); c.beginPath(); c.arc(-u * 2.0, u * 0.2, u * 0.32, 0, TAU); c.fill(); }
      if (hat === 'muetze') { c.fillStyle = '#3b82f6'; c.beginPath(); c.arc(-u * 0.1, 0, u * 0.82, 0, TAU); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = u * 0.18; c.beginPath(); c.arc(-u * 0.1, 0, u * 0.55, 0, TAU); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.arc(-u * 0.1, 0, u * 0.32, 0, TAU); c.fill(); }
      if (hat === 'krone') { c.fillStyle = '#f2c14e'; c.strokeStyle = '#8a6a1c'; c.lineWidth = u * 0.1; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * TAU / 10, r = i % 2 ? u * 0.5 : u * 0.85; c.lineTo(-u * 0.1 + Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#e5484d'; c.beginPath(); c.arc(-u * 0.1, 0, u * 0.22, 0, TAU); c.fill(); }
      if (hat === 'pirat') { c.fillStyle = '#1d1a22'; c.beginPath(); c.ellipse(-u * 0.1, 0, u * 0.75, u * 1.15, 0, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(-u * 0.05, 0, u * 0.25, 0, TAU); c.fill(); c.fillStyle = '#1d1a22'; c.fillRect(-u * 0.12, -u * 0.12, u * 0.08, u * 0.08); c.fillRect(-u * 0.12, u * 0.04, u * 0.08, u * 0.08); c.strokeStyle = '#f2c14e'; c.lineWidth = u * 0.1; c.beginPath(); c.ellipse(-u * 0.1, 0, u * 0.75, u * 1.15, 0, 0, TAU); c.stroke(); }
      if (hat === 'blumen') { const cols = ['#ff8fb5', '#ffd34d', '#ffffff', '#b38cff']; for (let i = 0; i < 8; i++) { const a = i * TAU / 8; c.fillStyle = cols[i % 4]; c.beginPath(); c.arc(-u * 0.15 + Math.cos(a) * u * 0.78, Math.sin(a) * u * 0.78, u * 0.24, 0, TAU); c.fill(); c.fillStyle = '#ffb347'; c.beginPath(); c.arc(-u * 0.15 + Math.cos(a) * u * 0.78, Math.sin(a) * u * 0.78, u * 0.08, 0, TAU); c.fill(); } }
      c.restore();
    }
    // Käse: kleine Stücke aus Gegnern/Kisten und versteckte Käselaibe
    drawCheese(c, G) {
      const ts = this.ts, tm = this.time || 0;
      for (const k of G.cheeses || []) {
        const x = k.x * ts, y = k.y * ts, big = k.big, s = ts * (big ? 0.26 : 0.11);
        const bob = Math.sin(tm * 4 + k.id) * ts * (big ? 0.04 : 0.02), fade = k.life < 1e8 && k.life - k.t < 3 && Math.sin(tm * 20) < 0;
        if (fade) continue;
        c.save(); c.translate(x, y + bob);
        if (big) { const gl = c.createRadialGradient(0, 0, 0, 0, 0, ts * 0.7); gl.addColorStop(0, 'rgba(255,220,90,.55)'); gl.addColorStop(1, 'rgba(255,220,90,0)'); c.fillStyle = gl; c.beginPath(); c.arc(0, 0, ts * 0.7, 0, TAU); c.fill(); }
        c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(s * 0.2, s * 0.9 - bob, s, s * 0.4, 0, 0, TAU); c.fill();
        c.rotate(big ? Math.sin(tm * 1.5) * 0.15 : (k.id % 7) * 0.9);
        // Keil: Oberseite gelb, Seite dunkler, Löcher
        c.fillStyle = '#e2a72a'; c.beginPath(); c.moveTo(-s, s * 0.55); c.lineTo(s, s * 0.55); c.lineTo(s, s * 0.15); c.lineTo(-s, -s * 0.05); c.closePath(); c.fill();
        c.fillStyle = '#ffd34d'; c.beginPath(); c.moveTo(-s, -s * 0.05); c.lineTo(s, s * 0.15); c.lineTo(s * 0.7, -s * 0.75); c.closePath(); c.fill();
        c.strokeStyle = '#9c6b12'; c.lineWidth = Math.max(1, ts * 0.015); c.beginPath(); c.moveTo(-s, s * 0.55); c.lineTo(s, s * 0.55); c.lineTo(s, s * 0.15); c.lineTo(s * 0.7, -s * 0.75); c.lineTo(-s, -s * 0.05); c.closePath(); c.stroke();
        c.fillStyle = '#d18f1c';
        for (const [hx, hy, hr] of [[-0.35, 0.3, 0.14], [0.4, 0.35, 0.1], [0.4, -0.15, 0.12], [0.05, 0.05, 0.08]]) { c.beginPath(); c.arc(hx * s, hy * s, hr * s, 0, TAU); c.fill(); }
        if (big) { c.fillStyle = 'rgba(255,255,255,.8)'; const tw = (tm * 1.3 + k.id) % 2; if (tw < 0.4) { c.beginPath(); c.arc(s * 0.6, -s * 0.5, s * 0.12 * Math.sin(tw / 0.4 * Math.PI), 0, TAU); c.fill(); } }
        c.restore();
      }
    }
    // Pilot unter der Glaskuppel (Bosse): Fuchs, später weitere Figuren. Betäubt = Kuppel klappt auf, Sterne kreisen
    drawPilot(c, t, alpha, sc) {
      const ts = this.ts, tm = this.time || 0, open = t.stunT > 0, R = ts * (t.T.pilot === 'hochnase' ? 0.36 : 0.3);
      c.save(); c.globalAlpha = alpha; c.translate(t.x * ts, t.y * ts); c.scale(sc, sc);
      c.fillStyle = 'rgba(10,14,22,.55)'; c.beginPath(); c.arc(0, 0, R * 1.02, 0, TAU); c.fill();
      if (t.T.pilot === 'fuchs') {
        const f = '#e07a2e';
        c.save(); c.rotate(t.ta - Math.PI / 2 + Math.PI);
        for (const k of [-1, 1]) { c.fillStyle = f; c.beginPath(); c.moveTo(k * R * 0.25, -R * 0.35); c.lineTo(k * R * 0.62, -R * 0.95); c.lineTo(k * R * 0.65, -R * 0.2); c.closePath(); c.fill(); c.fillStyle = '#2a2024'; c.beginPath(); c.moveTo(k * R * 0.38, -R * 0.42); c.lineTo(k * R * 0.6, -R * 0.82); c.lineTo(k * R * 0.6, -R * 0.35); c.closePath(); c.fill(); }
        c.fillStyle = f; c.beginPath(); c.ellipse(0, -R * 0.05, R * 0.62, R * 0.55, 0, 0, TAU); c.fill();
        c.fillStyle = '#fff1dc'; c.beginPath(); c.moveTo(-R * 0.45, R * 0.05); c.quadraticCurveTo(0, R * 0.75, R * 0.45, R * 0.05); c.quadraticCurveTo(0, R * 0.25, -R * 0.45, R * 0.05); c.fill();
        c.fillStyle = '#1d1620'; c.beginPath(); c.arc(0, R * 0.42, R * 0.09, 0, TAU); c.fill();
        if (open) { c.strokeStyle = '#1d1620'; c.lineWidth = R * 0.07; for (const k of [-1, 1]) { c.beginPath(); c.arc(k * R * 0.26, -R * 0.12, R * 0.1, tm * 8, tm * 8 + 5); c.stroke(); } }
        else { c.fillStyle = '#1d1620'; for (const k of [-1, 1]) { c.beginPath(); c.ellipse(k * R * 0.26, -R * 0.1, R * 0.1, R * 0.06, k * 0.4, 0, TAU); c.fill(); } c.strokeStyle = '#7a3a18'; c.lineWidth = R * 0.07; for (const k of [-1, 1]) { c.beginPath(); c.moveTo(k * R * 0.12, -R * 0.26); c.lineTo(k * R * 0.42, -R * 0.2); c.stroke(); } }
        c.restore();
      }
      if (t.T.pilot === 'jaeger') { // erfundener Jäger: grüner Hut mit Feder, buschiger Schnurrbart, rote Knollennase
        c.save(); c.rotate(t.ta - Math.PI / 2 + Math.PI);
        c.fillStyle = '#4a5a32'; c.beginPath(); c.ellipse(0, R * 0.8, R * 0.82, R * 0.3, 0, Math.PI, TAU); c.fill(); // Lodenjacke
        c.fillStyle = '#f0c3a0'; c.beginPath(); c.ellipse(0, R * 0.02, R * 0.42, R * 0.46, 0, 0, TAU); c.fill();
        c.fillStyle = '#3e5a2c'; c.beginPath(); c.ellipse(0, -R * 0.3, R * 0.62, R * 0.2, 0, 0, TAU); c.fill(); // Hutkrempe
        c.fillStyle = '#56723a'; c.beginPath(); c.ellipse(0, -R * 0.42, R * 0.36, R * 0.2, 0, 0, TAU); c.fill(); // Hut
        c.fillStyle = '#7a3a2a'; c.fillRect(-R * 0.36, -R * 0.38, R * 0.72, R * 0.06);
        c.strokeStyle = '#e8e0c8'; c.lineWidth = R * 0.07; c.beginPath(); c.moveTo(R * 0.28, -R * 0.42); c.quadraticCurveTo(R * 0.6, -R * 0.75, R * 0.5, -R * 1.0); c.stroke(); // Feder
        if (open) { c.strokeStyle = '#1d1620'; c.lineWidth = R * 0.05; for (const k of [-1, 1]) { c.beginPath(); c.arc(k * R * 0.16, -R * 0.04, R * 0.07, tm * 8, tm * 8 + 5); c.stroke(); } }
        else { c.fillStyle = '#1d1620'; for (const k of [-1, 1]) { c.beginPath(); c.ellipse(k * R * 0.16, -R * 0.04, R * 0.055, R * 0.04, 0, 0, TAU); c.fill(); } c.strokeStyle = '#5a3a24'; c.lineWidth = R * 0.07; for (const k of [-1, 1]) { c.beginPath(); c.moveTo(k * R * 0.05, -R * 0.14); c.lineTo(k * R * 0.28, -R * 0.1); c.stroke(); } }
        c.fillStyle = '#d9776a'; c.beginPath(); c.arc(0, R * 0.1, R * 0.1, 0, TAU); c.fill(); // Knollennase
        c.fillStyle = '#6a4a30'; for (const k of [-1, 1]) { c.beginPath(); c.ellipse(k * R * 0.16, R * 0.24, R * 0.18, R * 0.08, k * -0.35, 0, TAU); c.fill(); } // buschiger Schnurrbart
        c.restore();
      }
      if (t.T.pilot === 'frostig') { // erfundene Kapitänin: blonde, streng zurückgekämmte Haare mit Knoten, schmales Gesicht, dunkler Blazer
        c.save(); c.rotate(t.ta - Math.PI / 2 + Math.PI);
        c.fillStyle = '#26324f'; c.beginPath(); c.ellipse(0, R * 0.8, R * 0.8, R * 0.3, 0, Math.PI, TAU); c.fill();
        c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(-R * 0.22, R * 0.52); c.lineTo(0, R * 0.68); c.lineTo(R * 0.22, R * 0.52); c.fill();
        c.fillStyle = '#e8c08a'; c.beginPath(); c.arc(0, -R * 0.62, R * 0.2, 0, TAU); c.fill(); // Haarknoten
        c.fillStyle = '#f3cfae'; c.beginPath(); c.ellipse(0, -R * 0.02, R * 0.34, R * 0.5, 0, 0, TAU); c.fill();
        c.fillStyle = '#e8c08a'; c.beginPath(); c.ellipse(0, -R * 0.32, R * 0.38, R * 0.28, 0, Math.PI, TAU); c.fill(); // straff zurück
        c.strokeStyle = 'rgba(160,120,60,.6)'; c.lineWidth = R * 0.03; for (const k of [-0.15, 0, 0.15]) { c.beginPath(); c.moveTo(k * R, -R * 0.58); c.lineTo(k * R * 1.4, -R * 0.36); c.stroke(); }
        if (open) { c.strokeStyle = '#1d1620'; c.lineWidth = R * 0.05; for (const k of [-1, 1]) { c.beginPath(); c.arc(k * R * 0.14, -R * 0.06, R * 0.06, tm * 8, tm * 8 + 5); c.stroke(); } }
        else {
          c.fillStyle = '#1d1620'; for (const k of [-1, 1]) { c.beginPath(); c.ellipse(k * R * 0.14, -R * 0.06, R * 0.05, R * 0.03, 0, 0, TAU); c.fill(); }
          c.strokeStyle = '#8a6a3a'; c.lineWidth = R * 0.045; for (const k of [-1, 1]) { c.beginPath(); c.moveTo(k * R * 0.05, -R * 0.13); c.lineTo(k * R * 0.24, -R * 0.16); c.stroke(); }
          c.strokeStyle = '#a0404a'; c.lineWidth = R * 0.035; c.beginPath(); c.moveTo(-R * 0.1, R * 0.26); c.lineTo(R * 0.1, R * 0.26); c.stroke();
        }
        c.fillStyle = '#e0b090'; c.beginPath(); c.moveTo(-R * 0.03, -R * 0.02); c.lineTo(0, R * 0.13); c.lineTo(R * 0.05, R * 0.12); c.closePath(); c.fill();
        c.restore();
      }
      if (t.T.pilot === 'eule') { // Eule: Federohren, riesige gelbe Augen, Hakenschnabel
        c.save(); c.rotate(t.ta - Math.PI / 2 + Math.PI);
        const f = '#7a6248';
        for (const k of [-1, 1]) { c.fillStyle = f; c.beginPath(); c.moveTo(k * R * 0.2, -R * 0.45); c.lineTo(k * R * 0.55, -R * 0.95); c.lineTo(k * R * 0.6, -R * 0.35); c.closePath(); c.fill(); }
        c.fillStyle = f; c.beginPath(); c.ellipse(0, 0, R * 0.68, R * 0.62, 0, 0, TAU); c.fill();
        c.fillStyle = '#c8b494'; for (const k of [-1, 1]) { c.beginPath(); c.arc(k * R * 0.27, -R * 0.08, R * 0.3, 0, TAU); c.fill(); }
        if (open) { c.strokeStyle = '#1d1620'; c.lineWidth = R * 0.07; for (const k of [-1, 1]) { c.beginPath(); c.arc(k * R * 0.27, -R * 0.08, R * 0.13, tm * 8, tm * 8 + 5); c.stroke(); } }
        else { for (const k of [-1, 1]) { c.fillStyle = '#ffd34d'; c.beginPath(); c.arc(k * R * 0.27, -R * 0.08, R * 0.2, 0, TAU); c.fill(); c.fillStyle = '#1d1620'; c.beginPath(); c.arc(k * R * 0.27, -R * 0.06, R * 0.11, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(k * R * 0.23, -R * 0.12, R * 0.04, 0, TAU); c.fill(); } c.strokeStyle = '#3a2a1a'; c.lineWidth = R * 0.07; for (const k of [-1, 1]) { c.beginPath(); c.moveTo(k * R * 0.08, -R * 0.33); c.lineTo(k * R * 0.48, -R * 0.24); c.stroke(); } }
        c.fillStyle = '#e8a23a'; c.beginPath(); c.moveTo(-R * 0.09, R * 0.12); c.lineTo(R * 0.09, R * 0.12); c.lineTo(0, R * 0.38); c.closePath(); c.fill();
        c.restore();
      }
      if (t.T.pilot === 'hochnase') { // erfundener Minister: langes Gesicht, hohe Stirn, graue Haarkränze, strenger Blick
        c.save(); c.rotate(t.ta - Math.PI / 2 + Math.PI);
        c.fillStyle = '#26324f'; c.beginPath(); c.ellipse(0, R * 0.78, R * 0.85, R * 0.32, 0, Math.PI, TAU); c.fill(); // Anzug
        c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(-R * 0.18, R * 0.5); c.lineTo(0, R * 0.72); c.lineTo(R * 0.18, R * 0.5); c.fill();
        c.fillStyle = '#3b6fd1'; c.beginPath(); c.moveTo(-R * 0.06, R * 0.55); c.lineTo(R * 0.06, R * 0.55); c.lineTo(R * 0.04, R * 0.8); c.lineTo(-R * 0.04, R * 0.8); c.fill();
        c.fillStyle = '#efc6a2'; c.beginPath(); c.ellipse(0, -R * 0.08, R * 0.4, R * 0.58, 0, 0, TAU); c.fill(); // langes Gesicht
        c.fillStyle = '#b9bdc6'; for (const k of [-1, 1]) { c.beginPath(); c.ellipse(k * R * 0.36, -R * 0.12, R * 0.1, R * 0.3, k * 0.15, 0, TAU); c.fill(); } // graue Seitenhaare
        c.beginPath(); c.ellipse(0, -R * 0.56, R * 0.2, R * 0.06, 0, 0, TAU); c.fill(); // dünner Rest oben
        c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.ellipse(-R * 0.1, -R * 0.46, R * 0.13, R * 0.06, -0.3, 0, TAU); c.fill(); // glänzende Stirn
        c.strokeStyle = 'rgba(150,100,80,.45)'; c.lineWidth = R * 0.03; for (const fy of [-0.36, -0.3]) { c.beginPath(); c.moveTo(-R * 0.16, R * fy); c.lineTo(R * 0.16, R * fy); c.stroke(); }
        if (open) { c.strokeStyle = '#1d1620'; c.lineWidth = R * 0.05; for (const k of [-1, 1]) { c.beginPath(); c.arc(k * R * 0.15, -R * 0.12, R * 0.07, tm * 8, tm * 8 + 5); c.stroke(); } c.fillStyle = '#5a2a2a'; c.beginPath(); c.ellipse(0, R * 0.3, R * 0.07, R * 0.09, 0, 0, TAU); c.fill(); }
        else {
          c.fillStyle = '#1d1620'; for (const k of [-1, 1]) { c.beginPath(); c.ellipse(k * R * 0.15, -R * 0.12, R * 0.055, R * 0.035, 0, 0, TAU); c.fill(); }
          c.strokeStyle = '#5c5f68'; c.lineWidth = R * 0.06; for (const k of [-1, 1]) { c.beginPath(); c.moveTo(k * R * 0.05, -R * 0.2); c.lineTo(k * R * 0.26, -R * 0.24); c.stroke(); }
          c.strokeStyle = '#7a3a2a'; c.lineWidth = R * 0.035; c.beginPath(); c.moveTo(-R * 0.13, R * 0.31); c.quadraticCurveTo(0, R * 0.27, R * 0.13, R * 0.31); c.stroke();
        }
        c.fillStyle = '#d9a47e'; c.beginPath(); c.moveTo(-R * 0.04, -R * 0.08); c.lineTo(0, R * 0.17); c.lineTo(R * 0.07, R * 0.15); c.closePath(); c.fill(); // lange Nase
        c.restore();
      }
      // Glaskuppel: zu = glänzend, offen = nach hinten geklappt
      if (!open) {
        const g = c.createRadialGradient(-R * 0.35, -R * 0.35, R * 0.1, 0, 0, R);
        g.addColorStop(0, 'rgba(255,255,255,.18)'); g.addColorStop(0.75, 'rgba(160,215,255,.14)'); g.addColorStop(1, 'rgba(110,180,255,.45)');
        c.fillStyle = g; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill();
        c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.ellipse(-R * 0.42, -R * 0.45, R * 0.36, R * 0.13, -0.75, 0, TAU); c.fill();
      } else {
        c.save(); c.rotate(t.ta + Math.PI); c.translate(R * 0.9, 0); c.scale(0.35, 1);
        c.fillStyle = 'rgba(160,215,255,.35)'; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill(); c.restore();
        for (let k = 0; k < 4; k++) { const a = tm * 4 + k * TAU / 4; c.fillStyle = '#ffd34d'; c.font = Math.round(R * 0.5) + 'px sans-serif'; c.textAlign = 'center'; c.fillText('★', Math.cos(a) * R * 1.2, -R * 1.1 + Math.sin(a) * R * 0.35); }
      }
      c.strokeStyle = '#3a3d46'; c.lineWidth = Math.max(1.5, ts * 0.035); c.beginPath(); c.arc(0, 0, R, 0, TAU); c.stroke();
      c.restore();
      if (t.ai && t.ai.warnT > 0) { // rote Ziellinie vor dem Rammen
        c.save(); c.globalAlpha = 0.45 + 0.4 * Math.sin(tm * 30); c.strokeStyle = '#ff4d3d'; c.lineWidth = ts * 0.12; c.setLineDash([ts * 0.3, ts * 0.2]);
        c.beginPath(); c.moveTo(t.x * ts, t.y * ts); c.lineTo((t.x + Math.cos(t.ai.dashA) * 9) * ts, (t.y + Math.sin(t.ai.dashA) * 9) * ts); c.stroke(); c.restore();
      }
    }
    // Lawinen: Warnung oben, rollende Schneekugeln
    drawBalls(c, G) {
      const ts = this.ts, tm = this.time || 0;
      for (const s of G.avalSrc || []) { // Schneewechte: dunkler Fels mit Schneehaube, Pfeil nach unten
        const x = s.x * ts, y = (s.y - 0.15) * ts;
        c.save(); c.fillStyle = 'rgba(40,55,80,.35)'; c.beginPath(); c.ellipse(x + ts * 0.05, y + ts * 0.3, ts * 0.48, ts * 0.16, 0, 0, TAU); c.fill();
        c.fillStyle = '#5d6676'; c.beginPath(); c.ellipse(x, y + ts * 0.08, ts * 0.46, ts * 0.3, 0, 0, TAU); c.fill();
        c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(x, y - ts * 0.04, ts * 0.42, ts * 0.2, 0, 0, TAU); c.fill();
        c.fillStyle = 'rgba(200,60,50,.75)'; c.beginPath(); c.moveTo(x, y + ts * 0.62); c.lineTo(x - ts * 0.14, y + ts * 0.44); c.lineTo(x + ts * 0.14, y + ts * 0.44); c.fill();
        c.restore();
      }
      for (const b of G.balls || []) {
        const x = b.x * ts, y = b.y * ts, r = b.r * ts;
        if (b.warn > 0) { // Warnung: rote Spur nach unten
          c.save(); c.globalAlpha = 0.3 + 0.25 * Math.sin(tm * 18); c.fillStyle = '#ff5a4a';
          c.fillRect(x - ts * 0.3, y, ts * 0.6, Math.max(0, G.H - 1 - b.y) * ts); c.restore(); continue;
        }
        c.save(); c.fillStyle = 'rgba(40,60,90,.25)'; c.beginPath(); c.ellipse(x + r * 0.2, y + r * 0.6, r, r * 0.45, 0, 0, TAU); c.fill();
        const g = c.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#c9d8ea');
        c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.strokeStyle = '#7d93b2'; c.lineWidth = Math.max(1.5, ts * 0.04); c.stroke();
        c.translate(x, y); c.rotate(b.rot); c.fillStyle = 'rgba(150,170,200,.5)'; for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(Math.cos(k * 1.7) * r * 0.5, Math.sin(k * 1.7) * r * 0.5, r * 0.12, 0, TAU); c.fill(); }
        c.restore();
      }
    }
    // Seilbahn: Seil quer über die Schlucht, Holzgondel mit Geländer
    drawGondolas(c, G) {
      const ts = this.ts;
      for (const g of G.gondolas || []) {
        const cy = (g.y + g.h / 2) * ts;
        c.save(); c.strokeStyle = '#2a2c33'; c.lineWidth = ts * 0.05;
        c.beginPath(); c.moveTo((g.x0 - 0.6) * ts, cy); c.lineTo((g.x1 + g.w + 0.6) * ts, cy); c.stroke();
        for (const px of [g.x0 - 0.6, g.x1 + g.w + 0.6]) { c.fillStyle = '#6b4a2a'; c.fillRect(px * ts - ts * 0.18, cy - ts * 0.5, ts * 0.36, ts * 1); c.fillStyle = '#3a3d46'; c.beginPath(); c.arc(px * ts, cy, ts * 0.16, 0, TAU); c.fill(); }
        const x = g.x * ts, y = g.y * ts, w = g.w * ts, h = g.h * ts;
        c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x + ts * 0.15, y + ts * 0.2, w, h);
        c.fillStyle = '#8a6238'; c.fillRect(x, y, w, h);
        c.strokeStyle = '#5e3f22'; c.lineWidth = ts * 0.03; for (let k = 1; k < g.w * 3; k++) { c.beginPath(); c.moveTo(x + k * ts / 3, y); c.lineTo(x + k * ts / 3, y + h); c.stroke(); }
        c.strokeStyle = '#c9a23a'; c.lineWidth = ts * 0.07; c.strokeRect(x + ts * 0.04, y + ts * 0.04, w - ts * 0.08, h - ts * 0.08);
        c.fillStyle = '#3a3d46'; c.beginPath(); c.arc(x + w / 2, cy, ts * 0.12, 0, TAU); c.fill();
        if (g.wait > 0 && g.wait < 1.2) { c.globalAlpha = 0.5 + 0.5 * Math.sin(this.time * 14); c.fillStyle = '#ffd34d'; c.font = '900 ' + Math.round(ts * 0.35) + 'px system-ui'; c.textAlign = 'center'; c.fillText('⇄', x + w / 2, y - ts * 0.15); }
        c.restore();
      }
    }
    // ---------- Schleich-Level ----------
    // Maus zu Fuß (Draufsicht): Körper, Schal in Spielerfarbe, Ohren, Schwanz, trippelnde Füße
    drawMouseBody(c, t, alpha, lift) {
      const ts = this.ts, tm = this.time || 0, i = t.pIdx || 0, fur = i === 1 ? '#dcb48e' : '#cfc7cc', furD = i === 1 ? '#b98f68' : '#a59ea6', pink = '#f4a6b8';
      const run = Math.min(1, (t.moving || 0) / 2), ph = (t.odo || 0) * 9, sc = 1.7 * (t.big || 1) * (1 + (lift || 0) * 0.5);
      c.save(); c.globalAlpha = alpha;
      c.fillStyle = 'rgba(0,0,0,' + (0.28 / (1 + (lift || 0) * 2)) + ')'; c.beginPath(); c.ellipse(t.x * ts + ts * 0.04, t.y * ts + ts * 0.08 + (lift || 0) * ts * 0.6, ts * 0.24, ts * 0.15, 0, 0, TAU); c.fill();
      c.translate(t.x * ts, t.y * ts - (lift || 0) * ts * 0.6); c.rotate(t.a); c.scale(sc, sc);
      // Schwanz
      c.strokeStyle = pink; c.lineWidth = ts * 0.022; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-ts * 0.15, 0); c.quadraticCurveTo(-ts * 0.3, Math.sin(tm * 6 + ph) * ts * 0.1, -ts * 0.38, Math.sin(tm * 6 + ph + 1.5) * ts * 0.06); c.stroke();
      // Füße
      c.fillStyle = pink;
      for (const [fx, fy, o] of [[0.08, 0.08, 0], [0.08, -0.08, Math.PI], [-0.09, 0.08, Math.PI], [-0.09, -0.08, 0]]) { const st = Math.sin(ph + o) * run * ts * 0.04; c.beginPath(); c.ellipse(fx * ts + st, fy * ts, ts * 0.03, ts * 0.022, 0, 0, TAU); c.fill(); }
      // Körper
      const bg = c.createRadialGradient(-ts * 0.03, -ts * 0.04, ts * 0.01, 0, 0, ts * 0.16); bg.addColorStop(0, shade(fur, 0.2)); bg.addColorStop(1, furD);
      c.fillStyle = bg; c.beginPath(); c.ellipse(-ts * 0.03, 0, ts * 0.15, ts * 0.1, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(40,25,30,.5)'; c.lineWidth = Math.max(0.6, ts * 0.008); c.stroke();
      // Schal
      c.fillStyle = t.color; c.beginPath(); c.ellipse(ts * 0.07, 0, ts * 0.035, ts * 0.085, 0, 0, TAU); c.fill();
      c.fillStyle = shade(t.color, -0.2); c.beginPath(); c.moveTo(ts * 0.06, ts * 0.06); c.lineTo(-ts * 0.02, ts * 0.12 + Math.sin(tm * 8) * ts * 0.015); c.lineTo(ts * 0.03, ts * 0.05); c.fill();
      c.restore();
      this.drawMouse(c, Object.assign({}, t, { ta: t.a, x: t.x + Math.cos(t.a) * 0.16, y: t.y + Math.sin(t.a) * 0.16 - (lift || 0) * 0.6, noDome: true }), alpha, sc * 0.6);
    }
    // Fuchs-Wächter: Roboter mit Fuchskopf, Scheinwerfer-Auge
    // Schnappkröte: abgetaucht nur Blubberblasen und zwei Glubschaugen, aufgetaucht mit Mini-Kanone auf dem Rücken
    drawToad(c, t, alpha) {
      const ts = this.ts, tm = this.time || 0, x = t.x * ts, y = t.y * ts, R = ts * 0.36;
      c.save(); c.translate(x, y);
      if (t.sub) {
        c.globalAlpha = 0.55 * alpha;
        c.strokeStyle = 'rgba(210,240,220,.7)'; c.lineWidth = ts * 0.025;
        for (let k = 0; k < 2; k++) { const ph = (tm * 0.7 + k * 0.5 + t.id * 0.13) % 1; c.globalAlpha = 0.5 * (1 - ph) * alpha; c.beginPath(); c.ellipse(0, 0, R * (0.4 + ph * 1.2), R * (0.25 + ph * 0.8), 0, 0, TAU); c.stroke(); }
        c.globalAlpha = 0.7 * alpha;
        for (let k = 0; k < 3; k++) { const ph = (tm * 1.3 + k / 3 + t.id * 0.29) % 1; c.fillStyle = 'rgba(230,250,240,.8)'; c.beginPath(); c.arc(Math.sin(k * 2.1 + t.id) * R * 0.5, -ph * R * 0.6, ts * 0.035 * (1 - ph * 0.5), 0, TAU); c.fill(); }
        c.globalAlpha = 0.6 * alpha; c.rotate(t.ta); // Augen knapp über der Wasserlinie
        for (const k of [-1, 1]) { c.fillStyle = '#5f8f3a'; c.beginPath(); c.arc(R * 0.1, k * R * 0.22, R * 0.17, 0, TAU); c.fill(); c.fillStyle = '#ffe680'; c.beginPath(); c.arc(R * 0.14, k * R * 0.22, R * 0.11, 0, TAU); c.fill(); c.fillStyle = '#1d1620'; c.fillRect(R * 0.1, k * R * 0.22 - R * 0.02, R * 0.1, R * 0.04); }
        c.restore(); return;
      }
      c.globalAlpha = alpha;
      c.strokeStyle = 'rgba(220,245,230,.55)'; c.lineWidth = ts * 0.03; c.beginPath(); c.ellipse(0, ts * 0.05, R * 1.25, R * 1.0, 0, 0, TAU); c.stroke(); // Wellenring
      c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(ts * 0.05, ts * 0.08, R * 1.05, R * 0.9, 0, 0, TAU); c.fill();
      c.rotate(t.ta);
      c.fillStyle = '#4f7a2e'; for (const k of [-1, 1]) for (const f of [-0.55, 0.5]) { c.beginPath(); c.ellipse(R * f, k * R * 0.85, R * 0.32, R * 0.18, k * (f > 0 ? 0.6 : -0.6), 0, TAU); c.fill(); } // Beine
      const g = c.createRadialGradient(-R * 0.2, -R * 0.25, R * 0.1, 0, 0, R);
      g.addColorStop(0, '#8cc25a'); g.addColorStop(1, '#4f7a2e');
      c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, R, R * 0.82, 0, 0, TAU); c.fill();
      c.fillStyle = 'rgba(60,90,30,.75)'; for (const [wx2, wy] of [[-0.45, -0.3], [-0.2, 0.4], [-0.6, 0.15], [0.05, -0.45], [0.1, 0.25]]) { c.beginPath(); c.arc(R * wx2, R * wy, R * 0.09, 0, TAU); c.fill(); }
      c.fillStyle = '#e8d36b'; c.beginPath(); c.ellipse(R * 0.55, 0, R * 0.32, R * 0.5, 0, -1.2, 1.2); c.fill(); // heller Kehlsack
      // Kanone auf dem Rücken
      c.fillStyle = '#8a6a3a'; c.beginPath(); c.arc(-R * 0.15, 0, R * 0.3, 0, TAU); c.fill();
      c.fillStyle = '#c9a24a'; c.fillRect(-R * 0.1 - (t.recoil || 0) * R * 0.15, -R * 0.08, R * 0.75, R * 0.16);
      for (const k of [-1, 1]) { c.fillStyle = '#5f8f3a'; c.beginPath(); c.arc(R * 0.6, k * R * 0.36, R * 0.22, 0, TAU); c.fill(); c.fillStyle = '#ffe680'; c.beginPath(); c.arc(R * 0.66, k * R * 0.36, R * 0.15, 0, TAU); c.fill(); c.fillStyle = '#1d1620'; c.fillRect(R * 0.6, k * R * 0.36 - R * 0.03, R * 0.14, R * 0.06); }
      c.restore();
      if (t.stunT > 0) { c.save(); c.translate(x, y - R * 0.6); for (let k = 0; k < 3; k++) { const a = tm * 4 + k * TAU / 3; c.fillStyle = k === 1 ? '#9fe8ff' : '#fff27a'; star(c, Math.cos(a) * R, Math.sin(a) * R * 0.4 - R * 0.5, ts * 0.09, ts * 0.04); } c.restore(); }
    }
    // ---------- Mausfreunde: ein dichter Zug Mäuse stürmt durch die Bahn ----------
    // Vorgezeichnete Figuren (Draufsicht, Blick nach rechts): zwölf Typen × sechs Laufbilder
    friendSprites() {
      const ts = this.ts;
      if (this._fs && this._fs.ts === ts) return this._fs;
      const P = Math.max(28, Math.ceil(ts * 0.96)), FR = 6, u = P;
      const FUR = [['#cfc7cc', '#a59ea6'], ['#dcb48e', '#b98f68'], ['#b9a89a', '#8f7d70'], ['#f2e6da', '#cdbba8'], ['#8d8791', '#6a6470'], ['#e0c3a0', '#b7936a'], ['#7f6a5b', '#5b4a40'], ['#ede9e4', '#c4bcb4']];
      const KINDS = ['scarf', 'acorn', 'flag', 'lance', 'cap', 'leaf', 'kid', 'thimble', 'bandana', 'scarf', 'kid', 'pan'];
      const ACC = ['#e0503a', '#4a8fe8', '#f2c14e', '#57b86a', '#c77dff', '#ff8fb5'];
      const circ = (g, x, y, r) => { g.beginPath(); g.arc(x * u, y * u, r * u, 0, TAU); };
      const one = (kind, v, f) => {
        const cv = document.createElement('canvas'); cv.width = cv.height = P;
        const g = cv.getContext('2d'), [fur, furD] = FUR[v % FUR.length], pink = '#f4a6b8', col = ACC[v % ACC.length];
        const kid = kind === 'kid', k = kid ? 0.74 : 0.9 + (v % 3) * 0.05, sw = Math.sin(f * TAU), cw = Math.cos(f * TAU), line = Math.max(0.6, u * 0.012);
        g.translate(P / 2 + u * 0.05, P / 2); g.scale(k, k); g.lineCap = 'round'; g.lineJoin = 'round';
        // Schwanz
        g.strokeStyle = '#e394aa'; g.lineWidth = u * 0.026;
        g.beginPath(); g.moveTo(-u * 0.2, 0); g.bezierCurveTo(-u * 0.3, sw * u * 0.1, -u * 0.38, -sw * u * 0.09, -u * 0.48, cw * u * 0.05); g.stroke();
        // Pfoten (über Kreuz)
        g.fillStyle = pink;
        for (const [x, y, o] of [[0.09, 0.1, 0], [0.09, -0.1, 0.5], [-0.13, 0.097, 0.5], [-0.13, -0.097, 0]]) { const st = Math.sin((f + o) * TAU) * u * 0.055; g.beginPath(); g.ellipse(x * u + st, y * u, u * 0.036, u * 0.022, 0, 0, TAU); g.fill(); }
        // Lanze liegt unter dem Körper an der Seite
        if (kind === 'lance') {
          g.strokeStyle = '#e8cf9a'; g.lineWidth = u * 0.02; g.beginPath(); g.moveTo(-u * 0.16, u * 0.125); g.lineTo(u * 0.37, u * 0.105); g.stroke();
          g.fillStyle = '#ffd34d'; g.strokeStyle = '#b98a1c'; g.lineWidth = line; g.beginPath(); g.rect(u * 0.3, u * 0.075, u * 0.06, u * 0.06); g.fill(); g.stroke();
          g.fillStyle = '#d9a520'; circ(g, 0.318, 0.095, 0.009); g.fill(); circ(g, 0.342, 0.118, 0.007); g.fill();
        }
        // Körper
        const sq = 1 + sw * 0.05;
        let gr = g.createRadialGradient(-u * 0.02, -u * 0.035, u * 0.01, -u * 0.05, 0, u * 0.19); gr.addColorStop(0, shade(fur, 0.22)); gr.addColorStop(0.65, fur); gr.addColorStop(1, furD);
        g.fillStyle = gr; g.beginPath(); g.ellipse(-u * 0.05, 0, u * 0.17 * sq, u * 0.108 / sq, 0, 0, TAU); g.fill();
        g.strokeStyle = 'rgba(40,25,30,.55)'; g.lineWidth = line; g.stroke();
        // Fell: kurze Striche
        g.strokeStyle = shade(furD, -0.15); g.globalAlpha = 0.5; g.lineWidth = Math.max(0.5, u * 0.008);
        for (let q = 0; q < 10; q++) { const x = (-0.18 + ((q * 0.37) % 1) * 0.2) * u, y = (((q * 0.61) % 1) - 0.5) * 0.15 * u; g.beginPath(); g.moveTo(x, y); g.lineTo(x - u * 0.032, y + (y > 0 ? 1 : -1) * u * 0.006); g.stroke(); }
        g.globalAlpha = 1;
        // Sachen auf dem Rücken
        if (kind === 'scarf') {
          g.fillStyle = shade(col, -0.2); g.beginPath(); g.moveTo(u * 0.035, u * 0.06); g.lineTo(-u * 0.1, u * 0.125 + sw * u * 0.025); g.lineTo(-u * 0.085, u * 0.07 + sw * u * 0.02); g.lineTo(u * 0.02, u * 0.03); g.fill();
          g.fillStyle = col; g.beginPath(); g.ellipse(u * 0.045, 0, u * 0.03, u * 0.09, 0, 0, TAU); g.fill();
          g.strokeStyle = shade(col, 0.3); g.lineWidth = line; for (const y of [-0.045, 0, 0.045]) { g.beginPath(); g.moveTo(u * 0.025, y * u); g.lineTo(u * 0.065, y * u); g.stroke(); }
        } else if (kind === 'cap') { // Kronkorken als Schild
          gr = g.createRadialGradient(-u * 0.1, -u * 0.025, u * 0.005, -u * 0.08, 0, u * 0.09); gr.addColorStop(0, '#fff2b8'); gr.addColorStop(0.6, '#e2b23a'); gr.addColorStop(1, '#9a6f16');
          g.fillStyle = gr; g.beginPath(); for (let q = 0; q <= 32; q++) { const a = q / 32 * TAU, r = u * (0.086 + (q % 2 ? 0.008 : 0)); g.lineTo(-u * 0.08 + Math.cos(a) * r, Math.sin(a) * r); } g.fill();
          g.strokeStyle = 'rgba(70,45,10,.7)'; g.lineWidth = line; g.stroke();
          g.fillStyle = '#d4483b'; circ(g, -0.08, 0, 0.045); g.fill(); g.fillStyle = 'rgba(255,255,255,.75)'; circ(g, -0.094, -0.014, 0.012); g.fill();
        } else if (kind === 'leaf') {
          gr = g.createLinearGradient(-u * 0.22, 0, u * 0.03, 0); gr.addColorStop(0, '#3f8f3a'); gr.addColorStop(1, '#8ed05a');
          g.fillStyle = gr; g.beginPath(); g.moveTo(u * 0.04, 0); g.quadraticCurveTo(-u * 0.06, -u * 0.13, -u * 0.25, sw * u * 0.02); g.quadraticCurveTo(-u * 0.06, u * 0.13, u * 0.04, 0); g.fill();
          g.strokeStyle = '#2f6e2c'; g.lineWidth = line; g.stroke();
          g.beginPath(); g.moveTo(u * 0.03, 0); g.lineTo(-u * 0.23, sw * u * 0.02); for (const x of [-0.03, -0.09, -0.15]) { g.moveTo(x * u, 0); g.lineTo((x - 0.035) * u, -u * 0.05); g.moveTo(x * u, 0); g.lineTo((x - 0.035) * u, u * 0.05); } g.stroke();
        }
        // Ohren
        const er = kid ? 0.072 : 0.063;
        for (const s of [-1, 1]) { g.fillStyle = furD; circ(g, 0.07, s * 0.094, er); g.fill(); g.strokeStyle = 'rgba(40,25,30,.55)'; g.lineWidth = line; g.stroke(); g.fillStyle = '#f7b9c8'; circ(g, 0.076, s * 0.094, er * 0.62); g.fill(); }
        // Kopf: Tropfen mit spitzer Schnauze
        gr = g.createRadialGradient(u * 0.11, -u * 0.02, u * 0.01, u * 0.12, 0, u * 0.13); gr.addColorStop(0, shade(fur, 0.28)); gr.addColorStop(0.7, fur); gr.addColorStop(1, furD);
        g.fillStyle = gr; g.beginPath(); g.moveTo(u * 0.27, 0); g.quadraticCurveTo(u * 0.2, -u * 0.088, u * 0.11, -u * 0.076); g.quadraticCurveTo(u * 0.03, -u * 0.06, u * 0.03, 0); g.quadraticCurveTo(u * 0.03, u * 0.06, u * 0.11, u * 0.076); g.quadraticCurveTo(u * 0.2, u * 0.088, u * 0.27, 0); g.fill();
        g.strokeStyle = 'rgba(40,25,30,.55)'; g.lineWidth = line; g.stroke();
        // Schnurrhaare, Nase, Augen
        g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = Math.max(0.5, u * 0.007);
        for (const s of [-1, 1]) for (const q of [0, 1, 2]) { g.beginPath(); g.moveTo(u * 0.232, s * u * 0.02); g.lineTo(u * (0.2 + q * 0.04), s * u * (0.095 + q * 0.012)); g.stroke(); }
        g.fillStyle = '#e8718f'; circ(g, 0.262, 0, 0.016); g.fill();
        for (const s of [-1, 1]) { g.fillStyle = '#1d1620'; circ(g, 0.185, s * 0.042, kid ? 0.018 : 0.015); g.fill(); g.fillStyle = '#fff'; circ(g, 0.19, s * 0.042 - 0.005, 0.005); g.fill(); }
        // Sachen auf dem Kopf
        if (kind === 'acorn') {
          gr = g.createRadialGradient(u * 0.08, -u * 0.02, u * 0.005, u * 0.095, 0, u * 0.062); gr.addColorStop(0, '#b98350'); gr.addColorStop(1, '#6b4420');
          g.fillStyle = gr; circ(g, 0.095, 0, 0.06); g.fill(); g.strokeStyle = 'rgba(50,28,10,.7)'; g.lineWidth = line; g.stroke();
          g.save(); circ(g, 0.095, 0, 0.058); g.clip(); g.strokeStyle = 'rgba(50,28,10,.45)'; g.lineWidth = Math.max(0.5, u * 0.007);
          for (let q = -4; q <= 4; q++) { g.beginPath(); g.moveTo((0.095 + q * 0.022 - 0.06) * u, -u * 0.06); g.lineTo((0.095 + q * 0.022 + 0.06) * u, u * 0.06); g.moveTo((0.095 + q * 0.022 + 0.06) * u, -u * 0.06); g.lineTo((0.095 + q * 0.022 - 0.06) * u, u * 0.06); g.stroke(); }
          g.restore(); g.fillStyle = '#4b2f14'; circ(g, 0.095, 0, 0.013); g.fill();
        } else if (kind === 'thimble') {
          gr = g.createRadialGradient(u * 0.08, -u * 0.02, u * 0.004, u * 0.095, 0, u * 0.06); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.5, '#c9d2e0'); gr.addColorStop(1, '#7c8799');
          g.fillStyle = gr; circ(g, 0.095, 0, 0.058); g.fill(); g.strokeStyle = 'rgba(40,45,60,.7)'; g.lineWidth = line; g.stroke();
          g.fillStyle = 'rgba(60,70,90,.55)'; for (let q = 0; q < 8; q++) { const a = q / 8 * TAU; circ(g, 0.095 + Math.cos(a) * 0.036, Math.sin(a) * 0.036, 0.006); g.fill(); } circ(g, 0.095, 0, 0.007); g.fill();
        } else if (kind === 'bandana') {
          g.fillStyle = col; g.beginPath(); g.moveTo(u * 0.15, -u * 0.07); g.quadraticCurveTo(u * 0.02, -u * 0.085, u * 0.028, 0); g.quadraticCurveTo(u * 0.02, u * 0.085, u * 0.15, u * 0.07); g.quadraticCurveTo(u * 0.12, 0, u * 0.15, -u * 0.07); g.fill();
          g.strokeStyle = shade(col, -0.3); g.lineWidth = line; g.stroke();
          g.fillStyle = '#fff'; for (const [x, y] of [[0.07, -0.035], [0.1, 0.02], [0.06, 0.04], [0.115, -0.045]]) { circ(g, x, y, 0.008); g.fill(); }
          g.fillStyle = shade(col, -0.15); g.beginPath(); g.moveTo(u * 0.03, 0); g.lineTo(-u * 0.05, -u * 0.03 + sw * u * 0.02); g.lineTo(-u * 0.04, u * 0.012); g.lineTo(-u * 0.06, u * 0.04 + sw * u * 0.02); g.fill();
        } else if (kind === 'pan') {
          g.strokeStyle = '#3a3f4a'; g.lineWidth = u * 0.026; g.beginPath(); g.moveTo(u * 0.06, u * 0.04); g.lineTo(-u * 0.07, u * 0.12); g.stroke();
          gr = g.createRadialGradient(u * 0.08, -u * 0.02, u * 0.004, u * 0.095, 0, u * 0.06); gr.addColorStop(0, '#8a93a3'); gr.addColorStop(1, '#3a3f4a');
          g.fillStyle = gr; circ(g, 0.095, 0, 0.06); g.fill(); g.strokeStyle = '#1d2027'; g.lineWidth = line; g.stroke(); g.strokeStyle = 'rgba(255,255,255,.35)'; circ(g, 0.095, 0, 0.044); g.stroke();
        } else if (kind === 'flag') { // Käse-Wimpel am Zahnstocher
          const wv = sw * 0.035;
          g.fillStyle = '#ffd34d'; g.beginPath(); g.moveTo(-u * 0.02, -u * 0.06); g.quadraticCurveTo(-u * 0.14, -u * 0.05 + wv * u, -u * 0.3, wv * u * 1.6); g.quadraticCurveTo(-u * 0.14, u * 0.05 + wv * u, -u * 0.02, u * 0.06); g.fill();
          g.strokeStyle = '#b98a1c'; g.lineWidth = line; g.stroke();
          g.fillStyle = '#e0a82a'; circ(g, -0.07, -0.015 + wv * 0.4, 0.014); g.fill(); circ(g, -0.13, 0.012 + wv * 0.8, 0.011); g.fill(); circ(g, -0.19, -0.004 + wv * 1.2, 0.008); g.fill();
          g.fillStyle = '#8a5a2b'; circ(g, -0.02, 0, 0.018); g.fill(); g.fillStyle = '#e8cf9a'; circ(g, -0.02, 0, 0.009); g.fill();
        } else if (kind === 'kid') { // Schleifchen
          g.fillStyle = col; g.beginPath(); g.moveTo(u * 0.06, 0); g.lineTo(u * 0.035, -u * 0.035); g.lineTo(u * 0.035, u * 0.035); g.fill(); g.beginPath(); g.moveTo(u * 0.06, 0); g.lineTo(u * 0.085, -u * 0.03); g.lineTo(u * 0.085, u * 0.03); g.fill();
        }
        return cv;
      };
      const list = KINDS.map((kind, v) => Array.from({ length: FR }, (_, q) => one(kind, v, q / FR)));
      return (this._fs = { ts, P, FR, list, flag: 2, lance: 3 });
    }
    drawFriends(c, G, dt) {
      const u = G.ultRun, ts = this.ts, tm = this.time || 0, F = this.friendSprites();
      const h = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
      if (!this.fr || this.fr.u !== u) {
        const cols = Math.max(4, Math.round(2 * u.half / 0.46)), rows = Math.round(u.depth / 0.5), slots = [];
        for (let r = 0, j = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
          j++; if (r > 0 && h(j) < 0.13) continue;
          const lat = (-1 + (q + 0.5) * 2 / cols) * (u.half - 0.12) + (r ? (h(j + 0.3) - 0.5) * 0.2 + (r % 2 ? 0.1 : -0.1) : 0);
          slots.push({ lat, d: r * 0.5 + (r ? (h(j + 0.7) - 0.5) * 0.2 : 0) + Math.abs(lat) * 0.22, v: r === 0 ? (q % 2 ? F.lance : F.flag) : Math.floor(h(j + 0.9) * F.list.length), ph: h(j + 1.3), sp: 0.85 + h(j + 1.7) * 0.4 });
        }
        this.fr = { u, t: 0, go: 0, slots };
      }
      const R = this.fr; R.t += dt;
      const hold = u.hold > 0; if (!hold) R.go += dt;
      const kIn = Math.min(1, R.t / 0.28), ease = 1 - Math.pow(1 - kIn, 3);
      const dim = hold ? 0.42 * ease : 0.42 * Math.max(0, 1 - R.go / 0.6);
      const tail = u.s - u.depth - 0.6, out = Math.max(0, Math.min(1, (u.len + 1.5 - tail) / 2.5));
      const holes = [-0.62, 0, 0.62].map((q) => q * u.half), holeK = hold ? ease : Math.max(0, Math.min(1, (-u.back + 1.2 - tail) / 0.8));
      c.save(); c.beginPath(); c.rect(0, 0, G.W * ts, G.H * ts); c.clip(); // nichts ragt über den Spielfeldrand
      if (dim > 0.01) { c.fillStyle = 'rgba(14,8,26,' + dim + ')'; c.fillRect(0, 0, G.W * ts, G.H * ts); }
      c.translate(u.x * ts, u.y * ts); c.rotate(u.a);
      // Bahn: warmer Streifen, laufende Randlinien, Pfeile in Laufrichtung
      const la = (hold ? ease : 0.5 + 0.5 * Math.max(0, 1 - R.go / 0.8)) * out, L = u.len * ts, Hh = u.half * ts;
      if (la > 0.01) {
        const g = c.createLinearGradient(-0.5 * ts, 0, L, 0); g.addColorStop(0, 'rgba(255,214,120,' + 0.34 * la + ')'); g.addColorStop(1, 'rgba(255,150,190,' + 0.14 * la + ')');
        c.fillStyle = g; c.fillRect(-0.5 * ts, -Hh, L + 0.5 * ts, Hh * 2);
        c.strokeStyle = 'rgba(255,244,210,' + 0.9 * la + ')'; c.lineWidth = Math.max(1.5, ts * 0.05); c.setLineDash([ts * 0.3, ts * 0.2]); c.lineDashOffset = -tm * ts * 1.8;
        c.beginPath(); c.moveTo(-0.5 * ts, -Hh); c.lineTo(L, -Hh); c.moveTo(-0.5 * ts, Hh); c.lineTo(L, Hh); c.stroke(); c.setLineDash([]);
        if (hold) {
          c.strokeStyle = 'rgba(255,255,255,' + 0.4 * la + ')'; c.lineWidth = ts * 0.12; c.lineCap = 'round'; c.lineJoin = 'round';
          for (let x = (tm * 2.4) % 1.5 + 0.6; x < u.len - 0.3; x += 1.5) { c.globalAlpha = Math.min(1, (u.len - x) / 2); c.beginPath(); c.moveTo((x - 0.35) * ts, -Hh * 0.5); c.lineTo(x * ts, 0); c.lineTo((x - 0.35) * ts, Hh * 0.5); c.stroke(); }
          c.globalAlpha = 1;
        }
      }
      // Mauselöcher hinter dem Panzer
      if (holeK > 0.01) for (const hy of holes) {
        c.save(); c.translate(-u.back * ts, hy * ts); c.scale(holeK, holeK);
        const g = c.createRadialGradient(0, 0, ts * 0.1, 0, 0, ts * 0.5); g.addColorStop(0, '#0d0710'); g.addColorStop(0.62, '#1c1015'); g.addColorStop(0.7, '#6b4a2e'); g.addColorStop(0.86, '#8a6540'); g.addColorStop(1, 'rgba(90,60,35,0)');
        c.fillStyle = g; c.beginPath(); c.arc(0, 0, ts * 0.5, 0, TAU); c.fill();
        c.fillStyle = '#7a5836'; for (let q = 0; q < 7; q++) { const a = q * 0.9 + hy; c.beginPath(); c.arc(Math.cos(a) * ts * 0.47, Math.sin(a) * ts * 0.47, ts * (0.03 + (q % 3) * 0.012), 0, TAU); c.fill(); }
        c.restore();
      }
      // Mäuse: erst alle Schatten, dann die Figuren
      const P = F.P, vis = [];
      const near = (lat) => holes.reduce((a, b) => Math.abs(b - lat) < Math.abs(a - lat) ? b : a);
      if (hold) { // schauen schon aus den Löchern
        holes.forEach((hy, q) => vis.push({ al: -u.back + 0.1 + Math.max(0, Math.sin(tm * 7 + q * 2)) * 0.06, lat: hy, a: Math.sin(tm * 5 + q) * 0.25, sc: 0.8 * ease, al0: 1, lift: 0, fr: F.list[[F.flag, 0, F.lance][q]][0] }));
      } else for (let j = 0; j < R.slots.length; j++) {
        const s = R.slots[j], al = u.s - s.d + Math.sin(tm * 4 * s.sp + j) * 0.09;
        if (al < -u.back - 0.05 || al > u.len + 1.3) continue;
        const e = Math.min(1, (al + u.back + 0.05) / 0.7), m = Math.min(1, (al + u.back) / 1.9), mm = m * m * (3 - 2 * m);
        const hy = near(s.lat), lat = hy + (s.lat - hy) * mm + Math.sin(tm * 3 * s.sp + j * 1.7) * 0.06;
        vis.push({ al, lat, a: Math.cos(tm * 3 * s.sp + j * 1.7) * 0.1 + (1 - mm) * Math.atan2(s.lat - hy, 1.9) * 1.2, sc: 0.4 + 0.6 * e, al0: e * Math.min(1, (u.len + 1.3 - al) / 0.7), lift: Math.max(0, Math.sin(tm * 11 * s.sp + s.ph * TAU)) * 0.05, fr: F.list[s.v][Math.floor(((tm * 2.7 * s.sp + s.ph) % 1) * F.FR)] });
        if (this.chance(0.012)) { const wx = u.x + Math.cos(u.a) * (al - 0.3) - Math.sin(u.a) * lat, wy = u.y + Math.sin(u.a) * (al - 0.3) + Math.cos(u.a) * lat; this.parts.push({ x: wx, y: wy, vx: -Math.cos(u.a) * 0.5, vy: -Math.sin(u.a) * 0.5 - 0.3, life: 0.7, t: 0, size: 0.07, color: ['#efe6d4', '#ffd34d', '#ff9ac2', '#efe6d4'][j % 4], drag: 0.5, grow: 0, kind: 'dot' }); }
      }
      c.fillStyle = 'rgba(0,0,0,.26)';
      for (const m of vis) { c.globalAlpha = m.al0; c.beginPath(); c.ellipse(m.al * ts, m.lat * ts, ts * 0.2 * m.sc, ts * 0.12 * m.sc, 0, 0, TAU); c.fill(); }
      // der Schatten liegt schräg unter der Figur (Licht von oben links, Bahn ist gedreht)
      const vx = -0.012, vy = -0.03, lx = vx * Math.cos(u.a) + vy * Math.sin(u.a), ly = -vx * Math.sin(u.a) + vy * Math.cos(u.a);
      for (const m of vis) {
        c.globalAlpha = m.al0;
        c.save(); c.translate((m.al + lx * (1 + m.lift * 30)) * ts, (m.lat + ly * (1 + m.lift * 30)) * ts); c.rotate(m.a); const sc = m.sc * (1 + m.lift * 1.2); c.scale(sc, sc);
        c.drawImage(m.fr, -P / 2, -P / 2); c.restore();
      }
      c.globalAlpha = 1;
      c.restore();
    }
    // Sammelsache: kleines Geschenk mit Schleife, schwebt, glitzert (auch im Dunkeln sichtbar)
    drawSecret(c, k) {
      const ts = this.ts, tm = this.time || 0, x = k.x * ts, y = (k.y + Math.sin(tm * 2.4) * 0.06) * ts, R = ts * 0.24;
      c.save();
      const gl = c.createRadialGradient(x, y, 0, x, y, ts * 0.75); gl.addColorStop(0, 'rgba(255,230,140,.55)'); gl.addColorStop(1, 'rgba(255,230,140,0)');
      c.fillStyle = gl; c.beginPath(); c.arc(x, y, ts * 0.75, 0, TAU); c.fill();
      c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(k.x * ts, k.y * ts + R * 1.1, R * 0.9, R * 0.3, 0, 0, TAU); c.fill();
      c.translate(x, y); c.rotate(Math.sin(tm * 1.7) * 0.12);
      const g = c.createLinearGradient(0, -R, 0, R); g.addColorStop(0, '#c77dff'); g.addColorStop(1, '#7b3fc4');
      c.fillStyle = g; c.fillRect(-R, -R * 0.75, R * 2, R * 1.75); c.fillStyle = '#d89cff'; c.fillRect(-R * 1.1, -R * 0.95, R * 2.2, R * 0.4); // Deckel
      c.fillStyle = '#ffd34d'; c.fillRect(-R * 0.16, -R * 0.95, R * 0.32, R * 1.95); c.fillRect(-R, -R * 0.18, R * 2, R * 0.3); // Band
      for (const kk of [-1, 1]) { c.beginPath(); c.ellipse(kk * R * 0.35, -R * 1.08, R * 0.34, R * 0.2, kk * 0.5, 0, TAU); c.fill(); } // Schleife
      c.strokeStyle = 'rgba(60,20,90,.7)'; c.lineWidth = Math.max(1, ts * 0.02); c.strokeRect(-R, -R * 0.75, R * 2, R * 1.75);
      c.restore();
      for (let i = 0; i < 4; i++) { const a = tm * 1.4 + i * TAU / 4, r = ts * (0.42 + 0.06 * Math.sin(tm * 3 + i)), sx = x + Math.cos(a) * r, sy = y + Math.sin(a) * r * 0.7, sz = ts * 0.06 * (0.6 + 0.4 * Math.sin(tm * 6 + i * 2));
        c.fillStyle = '#fff6c8'; c.beginPath(); c.moveTo(sx, sy - sz); c.lineTo(sx + sz * 0.3, sy - sz * 0.3); c.lineTo(sx + sz, sy); c.lineTo(sx + sz * 0.3, sy + sz * 0.3); c.lineTo(sx, sy + sz); c.lineTo(sx - sz * 0.3, sy + sz * 0.3); c.lineTo(sx - sz, sy); c.lineTo(sx - sz * 0.3, sy - sz * 0.3); c.closePath(); c.fill(); }
    }
    // Mama Reh von oben: brauner Körper, heller Bauch, Kopf mit großen Ohren; im Netz zappelt sie, beim Rammen staubt es
    drawDeer(c, d, dt) {
      const ts = this.ts, tm = this.time || 0, run = d.st === 'charge' || d.st === 'back', netd = d.st === 'net', happy = d.st === 'happy';
      const hop = happy ? Math.abs(Math.sin(tm * 6)) * 0.25 : 0, wig = netd ? Math.sin(tm * 22) * 0.06 : 0;
      if (run && this.chance(0.6)) this.parts.push({ x: d.x - Math.cos(d.a) * 0.5, y: d.y - Math.sin(d.a) * 0.5, vx: -Math.cos(d.a) * 0.6, vy: -Math.sin(d.a) * 0.6, life: 0.6, t: 0, size: 0.09, color: 'rgba(190,160,120,.7)', drag: 1, grow: 0.3, kind: 'dot' });
      // Seitenansicht (wie ein Aufsteller), schaut in Laufrichtung – so erkennt man sie sofort als Reh
      const dir = Math.cos(d.a) < 0 ? -1 : 1, S = ts * 1.25, leg = run ? Math.sin(tm * 26) : Math.sin(tm * 2) * 0.05;
      c.save(); c.translate(d.x * ts, d.y * ts);
      c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(0, S * 0.3, S * 0.42, S * 0.1, 0, 0, TAU); c.fill();
      c.translate(0, -hop * ts); c.rotate(wig); c.scale(dir, 1);
      const legs = [[0.22, 1], [0.13, -1], [-0.2, -1], [-0.28, 1]];
      for (const [lx, ph] of legs) { // dünne Beine mit dunklen Hufen
        const sw = leg * ph * 0.12, x0 = S * lx, y0 = S * 0.02, x1 = S * (lx + sw), y1 = S * 0.3;
        c.strokeStyle = ph > 0 ? '#9a6236' : '#84522c'; c.lineWidth = S * 0.055; c.lineCap = 'round'; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
        c.fillStyle = '#2a1a14'; c.beginPath(); c.ellipse(x1, y1, S * 0.03, S * 0.02, 0, 0, TAU); c.fill();
      }
      c.fillStyle = '#b77a46'; c.beginPath(); c.ellipse(0, -S * 0.05, S * 0.34, S * 0.15, 0, 0, TAU); c.fill(); // Rumpf
      c.fillStyle = '#ecd3b2'; c.beginPath(); c.ellipse(0, S * 0.04, S * 0.26, S * 0.06, 0, 0, TAU); c.fill(); // heller Bauch
      c.fillStyle = '#f6ead8'; c.beginPath(); c.ellipse(-S * 0.34, -S * 0.1, S * 0.05, S * 0.07, 0.3, 0, TAU); c.fill(); // weißes Schwänzchen
      c.fillStyle = '#b77a46'; c.beginPath(); c.moveTo(S * 0.18, -S * 0.12); c.quadraticCurveTo(S * 0.28, -S * 0.36, S * 0.34, -S * 0.42); c.lineTo(S * 0.42, -S * 0.36); c.quadraticCurveTo(S * 0.36, -S * 0.12, S * 0.3, 0); c.closePath(); c.fill(); // Hals
      c.save(); c.translate(S * 0.4, -S * 0.46);
      for (const [ex, er] of [[-0.06, -0.5], [0.02, -0.25]]) { c.fillStyle = '#a56c3c'; c.beginPath(); c.ellipse(S * ex, -S * 0.1, S * 0.11, S * 0.05, er, 0, TAU); c.fill(); c.fillStyle = '#f0c9a8'; c.beginPath(); c.ellipse(S * ex, -S * 0.1, S * 0.07, S * 0.026, er, 0, TAU); c.fill(); } // große Ohren
      c.fillStyle = '#c08550'; c.beginPath(); c.ellipse(0, 0, S * 0.11, S * 0.09, 0.25, 0, TAU); c.fill();
      c.beginPath(); c.ellipse(S * 0.1, S * 0.04, S * 0.08, S * 0.05, 0.3, 0, TAU); c.fill(); // Schnauze
      c.fillStyle = '#2a1a14'; c.beginPath(); c.arc(S * 0.17, S * 0.05, S * 0.025, 0, TAU); c.fill(); // Nase
      c.beginPath(); c.ellipse(S * 0.02, -S * 0.015, S * 0.03, S * 0.036, 0, 0, TAU); c.fill(); // Auge
      c.fillStyle = '#fff'; c.beginPath(); c.arc(S * 0.03, -S * 0.03, S * 0.011, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,140,150,.45)'; c.beginPath(); c.arc(S * 0.06, S * 0.045, S * 0.022, 0, TAU); c.fill(); // Bäckchen
      c.restore();
      c.restore();
      if (netd) { // Netz über ihr, mit Lebensbalken des Netzes
        const R = ts * 0.72; c.save(); c.translate(d.x * ts, d.y * ts);
        c.strokeStyle = 'rgba(201,168,104,.95)'; c.lineWidth = Math.max(1.2, ts * 0.03);
        c.save(); c.beginPath(); c.arc(0, 0, R, 0, TAU); c.clip(); c.rotate(0.4);
        for (let q = -4; q <= 4; q++) { c.beginPath(); c.moveTo(q * R * 0.25, -R); c.lineTo(q * R * 0.25 + Math.sin(tm * 9 + q) * 2, R); c.moveTo(-R, q * R * 0.25); c.lineTo(R, q * R * 0.25); c.stroke(); }
        c.restore();
        c.strokeStyle = '#6a4a2a'; c.lineWidth = ts * 0.05; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.stroke();
        for (let q = 0; q < 6; q++) { const a = q * TAU / 6; c.fillStyle = '#5a5a60'; c.beginPath(); c.arc(Math.cos(a) * R, Math.sin(a) * R, ts * 0.06, 0, TAU); c.fill(); }
        for (let q = 0; q < 3; q++) { c.fillStyle = q < d.net ? '#ffd34d' : 'rgba(255,255,255,.25)'; c.beginPath(); c.arc((q - 1) * ts * 0.26, -R - ts * 0.22, ts * 0.09, 0, TAU); c.fill(); c.strokeStyle = 'rgba(40,24,0,.8)'; c.lineWidth = ts * 0.025; c.stroke(); }
        const pulse = 0.5 + 0.5 * Math.sin(tm * 6); c.strokeStyle = 'rgba(255,211,77,' + (0.35 + 0.45 * pulse) + ')'; c.lineWidth = ts * 0.05; c.beginPath(); c.arc(0, 0, R + ts * 0.12 + pulse * ts * 0.06, 0, TAU); c.stroke();
        c.restore();
      }
      if (happy && this.chance(0.05)) this.parts.push({ x: d.x + (Math.random() - 0.5) * 0.6, y: d.y - 0.6, vx: 0, vy: -0.7, life: 1.2, t: 0, size: 0.3, kind: 'text', txt: '♥', color: '#ff8fb5', drag: 0.4, grow: 0 });
    }
    // Treibminen: rot-weiße Kugel mit Stacheln, blinkt kurz vor Ablauf
    drawBuoys(c, G) {
      const ts = this.ts, tm = this.time || 0;
      for (const m of G.buoys) {
        const x = m.x * ts, y = m.y * ts, R = ts * 0.26, bob = Math.sin(tm * 3 + m.id) * ts * 0.03;
        c.save(); c.translate(x, y + bob);
        c.strokeStyle = 'rgba(230,245,255,.5)'; c.lineWidth = ts * 0.03; c.beginPath(); c.ellipse(0, ts * 0.06, R * 1.4, R * 0.9, 0, 0, TAU); c.stroke();
        c.fillStyle = '#3a3d46'; for (let k = 0; k < 8; k++) { const a = k * TAU / 8 + m.id; c.beginPath(); c.arc(Math.cos(a) * R * 1.05, Math.sin(a) * R * 1.05, R * 0.16, 0, TAU); c.fill(); }
        c.fillStyle = '#e5484d'; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill();
        c.fillStyle = '#ffffff'; c.beginPath(); c.arc(0, 0, R, -0.5, 0.5); c.lineTo(0, 0); c.fill(); c.beginPath(); c.arc(0, 0, R, Math.PI - 0.5, Math.PI + 0.5); c.lineTo(0, 0); c.fill();
        const blink = m.life - m.t < 3 ? Math.sin(tm * 20) > 0 : Math.sin(tm * 4 + m.id) > 0.6;
        c.fillStyle = blink ? '#fff27a' : '#7a2a2a'; c.beginPath(); c.arc(0, 0, R * 0.28, 0, TAU); c.fill();
        c.restore();
      }
    }
    // Floß unter dem Panzer: vier Baumstämme mit Seilen, dazu Bugwelle
    drawRaft(c, t) {
      const ts = this.ts, tm = this.time || 0, sc = (t.r || 0.36) / 0.36, bob = Math.sin(tm * 3 + t.id) * 0.04;
      c.save(); c.translate(t.x * ts, t.y * ts); c.rotate(t.a + bob); c.scale(sc, sc);
      c.strokeStyle = 'rgba(230,245,255,.5)'; c.lineWidth = ts * 0.04;
      for (let k = 0; k < 2; k++) { const ph = (tm * 1.2 + k * 0.5) % 1; c.globalAlpha = 0.6 * (1 - ph); c.beginPath(); c.ellipse(-ts * 0.1 * ph, 0, ts * (0.6 + ph * 0.5), ts * (0.5 + ph * 0.4), 0, 0, TAU); c.stroke(); }
      c.globalAlpha = 1;
      for (let k = 0; k < 4; k++) {
        const y = (-0.39 + k * 0.26) * ts;
        c.fillStyle = k % 2 ? '#8a5a30' : '#9d6a3a'; rrect(c, -ts * 0.52, y - ts * 0.12, ts * 1.04, ts * 0.24, ts * 0.12); c.fill();
        c.fillStyle = '#c99a5f'; c.beginPath(); c.ellipse(ts * 0.52, y, ts * 0.05, ts * 0.11, 0, 0, TAU); c.fill();
      }
      c.strokeStyle = '#e8d6a0'; c.lineWidth = ts * 0.035; for (const x of [-0.35, 0.35]) { c.beginPath(); c.moveTo(x * ts, -ts * 0.5); c.lineTo(x * ts, ts * 0.5); c.stroke(); }
      c.restore();
    }
    // Robo-Raddampfer der Kapitänin: Rumpf, zwei Schaufelräder, Schornstein mit Dampf, Kanone und Glaskuppel
    drawSteamer(c, t, alpha) {
      const ts = this.ts, tm = this.time || 0, L = ts * 1.05, Wd = ts * 0.58;
      c.save(); c.globalAlpha = alpha; c.translate(t.x * ts, t.y * ts);
      c.save(); c.rotate(t.a);
      c.strokeStyle = 'rgba(230,245,255,.55)'; c.lineWidth = ts * 0.05; c.beginPath(); c.moveTo(L * 0.9, 0); c.lineTo(L * 0.4, -Wd * 1.2); c.moveTo(L * 0.9, 0); c.lineTo(L * 0.4, Wd * 1.2); c.stroke();
      c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(ts * 0.08, ts * 0.1, L * 0.95, Wd * 1.05, 0, 0, TAU); c.fill();
      for (const k of [-1, 1]) { // Schaufelräder
        c.save(); c.translate(-L * 0.05, k * Wd * 0.95);
        c.fillStyle = '#6a3a24'; rrect(c, -ts * 0.32, -ts * 0.14, ts * 0.64, ts * 0.28, ts * 0.08); c.fill();
        c.fillStyle = '#d8c690'; for (let q = 0; q < 5; q++) { const ph = ((tm * 3 * (t.ai && t.ai.dir || 1) + q / 5) % 1 + 1) % 1; c.fillRect(-ts * 0.3 + ph * ts * 0.6 - ts * 0.03, -ts * 0.12, ts * 0.06, ts * 0.24); }
        c.restore();
      }
      c.fillStyle = '#2a3550'; c.beginPath(); c.moveTo(L, 0); c.quadraticCurveTo(L * 0.7, -Wd, 0, -Wd); c.lineTo(-L * 0.85, -Wd * 0.9); c.lineTo(-L * 0.85, Wd * 0.9); c.lineTo(0, Wd); c.quadraticCurveTo(L * 0.7, Wd, L, 0); c.fill();
      c.strokeStyle = '#e8d36b'; c.lineWidth = ts * 0.04; c.stroke();
      c.fillStyle = '#f2efe6'; rrect(c, -L * 0.7, -Wd * 0.6, L * 1.1, Wd * 1.2, ts * 0.1); c.fill();
      c.fillStyle = '#c33b3b'; c.beginPath(); c.arc(-L * 0.55, 0, ts * 0.16, 0, TAU); c.fill(); c.fillStyle = '#1d1620'; c.beginPath(); c.arc(-L * 0.55, 0, ts * 0.09, 0, TAU); c.fill(); // Schornstein
      c.restore();
      if (this.chance(0.25)) this.parts.push({ x: t.x - Math.cos(t.a) * 0.58, y: t.y - Math.sin(t.a) * 0.58, vx: -Math.cos(t.a) * 0.3, vy: -0.4, life: 1.4, t: 0, size: 0.12, color: 'rgba(220,220,220,.6)', drag: 0.5, grow: 1.2, kind: 'dot' });
      c.save(); c.rotate(t.ta); c.fillStyle = '#4a4f5c'; c.fillRect(ts * 0.15, -ts * 0.08, ts * 0.62 - (t.recoil || 0) * ts * 0.12, ts * 0.16); c.restore();
      c.restore();
      this.drawPilot(c, t, alpha, 1.25);
    }
    // Uhu Unhold: große Blechflügel; in der Luft mit Schatten weit unten
    drawOwlWings(c, t, alpha) {
      const ts = this.ts, tm = this.time || 0, x = t.x * ts, y = t.y * ts, air = t.air && !(t.stunT > 0), flap = air ? Math.sin(tm * 9) : -0.2;
      c.save(); c.globalAlpha = alpha;
      if (air) { c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(x + ts * 0.6, y + ts * 0.8, ts * 1.1, ts * 0.45, 0, 0, TAU); c.fill(); }
      c.translate(x, y); c.rotate(t.a);
      for (const k of [-1, 1]) {
        c.save(); c.scale(1, k); c.rotate(-0.25 - flap * 0.3);
        c.fillStyle = '#4a3c2e'; c.beginPath(); c.moveTo(-ts * 0.1, ts * 0.3); c.quadraticCurveTo(-ts * 0.2, ts * 1.2, -ts * 0.75, ts * 1.35); c.lineTo(-ts * 0.55, ts * 1.0); c.lineTo(-ts * 0.85, ts * 1.05); c.lineTo(-ts * 0.55, ts * 0.7); c.lineTo(-ts * 0.7, ts * 0.6); c.quadraticCurveTo(-ts * 0.35, ts * 0.45, -ts * 0.3, ts * 0.3); c.closePath(); c.fill();
        c.strokeStyle = '#c9a24a'; c.lineWidth = ts * 0.035; c.beginPath(); c.moveTo(-ts * 0.12, ts * 0.32); c.quadraticCurveTo(-ts * 0.22, ts * 1.1, -ts * 0.72, ts * 1.3); c.stroke();
        c.fillStyle = '#8a7a64'; for (let q = 0; q < 3; q++) { c.beginPath(); c.arc(-ts * (0.25 + q * 0.13), ts * (0.55 + q * 0.18), ts * 0.04, 0, TAU); c.fill(); }
        c.restore();
      }
      c.restore();
    }
    // Schattenschleicher: wabernder Nebelkörper mit großen Augen; im Licht erstarrt er (Raureif-Glitzer)
    drawShade(c, t, alpha) {
      const ts = this.ts, tm = this.time || 0, x = t.x * ts, y = t.y * ts, R = ts * 0.36, lit = t.lit;
      c.save(); c.globalAlpha = alpha; c.translate(x, y);
      c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(ts * 0.05, ts * 0.12, R * 0.9, R * 0.45, 0, 0, TAU); c.fill();
      const wob = lit ? 0 : tm * 6;
      c.fillStyle = lit ? '#5d5480' : '#2b2142';
      c.beginPath(); for (let k = 0; k <= 16; k++) { const a = k * TAU / 16, rr = R * (0.85 + 0.15 * Math.sin(a * 3 + wob + t.id)); c[k ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); c.fill();
      c.fillStyle = lit ? 'rgba(200,220,255,.25)' : 'rgba(150,110,220,.25)'; c.beginPath(); c.arc(-R * 0.25, -R * 0.3, R * 0.35, 0, TAU); c.fill();
      c.rotate(t.a);
      for (const k of [-1, 1]) { c.fillStyle = '#f4eaff'; c.beginPath(); c.ellipse(R * 0.33, k * R * 0.33, R * 0.22, R * 0.26, 0, 0, TAU); c.fill(); c.fillStyle = '#2a1a40'; c.beginPath(); c.arc(R * 0.4, k * R * 0.3, R * (lit ? 0.07 : 0.12), 0, TAU); c.fill(); }
      c.restore();
      if (lit) { c.save(); c.fillStyle = 'rgba(220,240,255,.9)'; for (let k = 0; k < 3; k++) { const a = tm * 2 + k * 2.1 + t.id; star(c, x + Math.cos(a) * R * 1.1, y + Math.sin(a) * R * 1.1, ts * 0.06, ts * 0.025); } c.restore(); }
    }
    // Laterne: Steinsockel, Pfahl und Glaskasten; brennt, sobald man sie anschießt
    drawLanterns(c, G) {
      const ts = this.ts, tm = this.time || 0;
      for (const ln of G.lanterns || []) {
        const x = ln.x * ts, y = ln.y * ts;
        c.save();
        c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(x + ts * 0.12, y + ts * 0.18, ts * 0.34, ts * 0.16, 0, 0, TAU); c.fill();
        c.fillStyle = '#6d6a66'; c.beginPath(); c.arc(x, y + ts * 0.08, ts * 0.3, 0, TAU); c.fill();
        c.fillStyle = '#8a8680'; c.beginPath(); c.arc(x, y + ts * 0.04, ts * 0.24, 0, TAU); c.fill();
        c.fillStyle = '#2a2826'; c.fillRect(x - ts * 0.05, y - ts * 0.3, ts * 0.1, ts * 0.34);
        c.fillStyle = '#2a2826'; rrect(c, x - ts * 0.17, y - ts * 0.5, ts * 0.34, ts * 0.34, ts * 0.05); c.fill();
        c.fillStyle = ln.lit ? '#ffcf6b' : 'rgba(120,140,170,.55)'; rrect(c, x - ts * 0.12, y - ts * 0.45, ts * 0.24, ts * 0.24, ts * 0.04); c.fill();
        if (ln.lit) { const f = 0.8 + 0.2 * Math.sin(tm * 14 + ln.i); c.fillStyle = '#fff6d8'; c.beginPath(); c.ellipse(x, y - ts * 0.33, ts * 0.05 * f, ts * 0.09 * f, 0, 0, TAU); c.fill(); }
        c.fillStyle = '#2a2826'; c.beginPath(); c.moveTo(x - ts * 0.22, y - ts * 0.5); c.lineTo(x, y - ts * 0.64); c.lineTo(x + ts * 0.22, y - ts * 0.5); c.fill();
        c.restore();
      }
    }
    // Sumpfpumpe: Stampfkolben, Schwungrad und grüner Kraftfeld-Strahl zum Minister
    drawPump(c, t, alpha) {
      const ts = this.ts, tm = this.time || 0, x = t.x * ts, y = t.y * ts, R = ts * 0.4;
      const boss = this.game && this.game.tanks.find((o) => o.alive && o.T && o.T.pumps);
      if (boss && !(boss.stunT > 0)) {
        c.save(); c.globalCompositeOperation = 'lighter';
        const fl = 0.55 + 0.25 * Math.sin(tm * 12 + t.id);
        const d = Math.hypot(boss.x - t.x, boss.y - t.y) || 1, k = Math.max(0, d - boss.r * 1.45) / d, ex = x + (boss.x * ts - x) * k, ey = y + (boss.y * ts - y) * k;
        c.strokeStyle = 'rgba(120,255,170,' + 0.35 * fl + ')'; c.lineWidth = ts * 0.22; c.beginPath(); c.moveTo(x, y); c.lineTo(ex, ey); c.stroke();
        c.strokeStyle = 'rgba(220,255,230,' + 0.8 * fl + ')'; c.lineWidth = ts * 0.05; c.setLineDash([ts * 0.25, ts * 0.15]); c.lineDashOffset = -tm * ts * 3; c.beginPath(); c.moveTo(x, y); c.lineTo(ex, ey); c.stroke();
        c.restore();
      }
      c.save(); c.globalAlpha = alpha; c.translate(x, y);
      c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(-R + ts * 0.06, -R + ts * 0.08, R * 2, R * 2);
      c.fillStyle = '#4a5240'; rrect(c, -R, -R, R * 2, R * 2, R * 0.2); c.fill();
      c.strokeStyle = '#2a2f24'; c.lineWidth = ts * 0.03; c.stroke();
      c.fillStyle = '#c9d2e0'; for (const [bx, by] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) { c.beginPath(); c.arc(bx * R, by * R, R * 0.08, 0, TAU); c.fill(); }
      c.save(); c.rotate(tm * 4); c.strokeStyle = '#a8b0a0'; c.lineWidth = ts * 0.05; c.beginPath(); c.arc(0, 0, R * 0.6, 0, TAU); c.stroke();
      for (let k = 0; k < 4; k++) { c.rotate(TAU / 4); c.beginPath(); c.moveTo(0, 0); c.lineTo(R * 0.6, 0); c.stroke(); } c.restore();
      const pump = Math.sin(tm * 6 + t.id) * 0.5 + 0.5;
      c.fillStyle = '#6fe09a'; c.beginPath(); c.arc(0, 0, R * (0.22 + pump * 0.1), 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.arc(-R * 0.07, -R * 0.07, R * 0.08, 0, TAU); c.fill();
      c.restore();
      if (t.hp < t.maxHp) { c.save(); c.globalAlpha = 0.7; c.fillStyle = '#ffb347'; for (let k = 0; k < 2; k++) { const ph = (tm * 2 + k * 0.5) % 1; c.beginPath(); c.arc(x + (k - 0.5) * R, y - R - ph * ts * 0.5, ts * 0.05 * (1 - ph), 0, TAU); c.fill(); } c.restore(); }
    }
    drawFoxBot(c, t, alpha) {
      const ts = this.ts, col = t.T.color, ph = (t.odo || 0) * 6, tm = this.time || 0;
      c.save(); c.globalAlpha = alpha; c.translate(t.x * ts, t.y * ts); c.scale(1.35, 1.35);
      c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(ts * 0.06, ts * 0.1, ts * 0.42, ts * 0.32, 0, 0, TAU); c.fill();
      c.rotate(t.a);
      for (const k of [-1, 1]) { const st = Math.sin(ph + (k > 0 ? Math.PI : 0)) * ts * 0.12; c.fillStyle = '#3a3d46'; rrect(c, -ts * 0.1 + st, k * ts * 0.27 - ts * 0.06, ts * 0.22, ts * 0.12, ts * 0.05); c.fill(); }
      // Buschschwanz
      c.save(); c.rotate(Math.sin(tm * 3 + t.id) * 0.25);
      c.fillStyle = col; c.beginPath(); c.ellipse(-ts * 0.42, 0, ts * 0.2, ts * 0.1, 0, 0, TAU); c.fill();
      c.fillStyle = '#fff1dc'; c.beginPath(); c.ellipse(-ts * 0.56, 0, ts * 0.08, ts * 0.065, 0, 0, TAU); c.fill(); c.restore();
      const g = c.createLinearGradient(0, -ts * 0.25, 0, ts * 0.25); g.addColorStop(0, shade(col, 0.25)); g.addColorStop(1, shade(col, -0.3));
      c.fillStyle = g; rrect(c, -ts * 0.28, -ts * 0.23, ts * 0.5, ts * 0.46, ts * 0.12); c.fill(); c.strokeStyle = shade(col, -0.5); c.lineWidth = Math.max(1, ts * 0.025); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(-ts * 0.2, -ts * 0.17, ts * 0.34, ts * 0.04);
      c.restore();
      // Kopf dreht mit dem Blick
      c.save(); c.globalAlpha = alpha; c.translate(t.x * ts, t.y * ts); c.scale(1.35, 1.35); c.rotate(t.ta);
      c.fillStyle = col; c.beginPath(); c.moveTo(ts * 0.42, 0); c.lineTo(ts * 0.08, -ts * 0.17); c.lineTo(-ts * 0.04, 0); c.lineTo(ts * 0.08, ts * 0.17); c.closePath(); c.fill();
      c.strokeStyle = shade(col, -0.5); c.lineWidth = Math.max(1, ts * 0.02); c.stroke();
      for (const k of [-1, 1]) { c.fillStyle = shade(col, -0.15); c.beginPath(); c.moveTo(ts * 0.02, k * ts * 0.1); c.lineTo(-ts * 0.06, k * ts * 0.27); c.lineTo(ts * 0.12, k * ts * 0.14); c.closePath(); c.fill(); c.fillStyle = '#2a2024'; c.beginPath(); c.moveTo(ts * 0.03, k * ts * 0.13); c.lineTo(-ts * 0.03, k * ts * 0.23); c.lineTo(ts * 0.09, k * ts * 0.15); c.closePath(); c.fill(); }
      c.fillStyle = '#fff1dc'; c.beginPath(); c.moveTo(ts * 0.42, 0); c.lineTo(ts * 0.22, -ts * 0.07); c.lineTo(ts * 0.22, ts * 0.07); c.closePath(); c.fill();
      c.fillStyle = '#1d1620'; c.beginPath(); c.arc(ts * 0.42, 0, ts * 0.035, 0, TAU); c.fill();
      const al = t.alarm || 0; c.fillStyle = al > 0.5 ? '#ff4d3d' : '#ffe27a'; c.shadowColor = c.fillStyle; c.shadowBlur = ts * 0.2;
      c.fillRect(ts * 0.12, -ts * 0.1, ts * 0.05, ts * 0.2);
      c.restore();
    }
    drawGuardCones(c, G) {
      const ts = this.ts;
      for (const t of G.tanks) {
        if (!t.alive || !t.T || !t.T.guard) continue;
        const T = t.T, al = t.alarm || 0, R = T.view * ts;
        c.save(); c.translate(t.x * ts, t.y * ts);
        const g = c.createRadialGradient(0, 0, ts * 0.3, 0, 0, R);
        const col = al > 0.05 ? `rgba(255,${Math.round(220 - al * 170)},${Math.round(90 - al * 60)},` : 'rgba(255,236,150,';
        g.addColorStop(0, col + (0.45 + al * 0.25) + ')'); g.addColorStop(1, col + '0)');
        c.fillStyle = g; c.beginPath(); c.moveTo(0, 0);
        // Kegel an Wänden abschneiden
        const n = 24;
        for (let k = 0; k <= n; k++) {
          const a = t.ta - T.fov + (2 * T.fov * k) / n; let d = 0.3;
          while (d < T.view && !G.solidB(Math.floor(t.x + Math.cos(a) * d), Math.floor(t.y + Math.sin(a) * d))) d += 0.12;
          c.lineTo(Math.cos(a) * d * ts, Math.sin(a) * d * ts);
        }
        c.closePath(); c.fill(); c.restore();
        this.frameLight(t.x + Math.cos(t.ta) * 1.5, t.y + Math.sin(t.ta) * 1.5, 2.6, al > 0.5 ? '#ff7a5c' : '#ffe9a8', 0.7, 1.4);
      }
    }
    drawSurprise(c, t) { // Lauerer wurde in seiner Deckung überrascht
      const ts = this.ts, k = Math.min(1, (1.2 - t.surprise) * 6), x = t.x * ts, y = (t.y - 0.8 - 0.1 * k) * ts, r = ts * 0.2 * (0.6 + 0.4 * k);
      c.save(); c.globalAlpha = Math.min(1, t.surprise * 3);
      c.fillStyle = '#fff6d8'; c.strokeStyle = '#3a2a14'; c.lineWidth = ts * 0.035; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.stroke();
      c.fillStyle = '#d8452f'; c.font = '900 ' + Math.round(r * 1.5) + 'px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('!', x, y + r * 0.06);
      c.restore();
    }
    drawGuardMark(c, t) {
      const al = t.alarm || 0; if (al < 0.03) return;
      const ts = this.ts, x = t.x * ts, y = (t.y - 0.85) * ts, r = ts * 0.22;
      c.save();
      c.fillStyle = 'rgba(20,12,10,.8)'; c.beginPath(); c.arc(x, y, r * 1.15, 0, TAU); c.fill();
      c.strokeStyle = al > 0.7 ? '#ff4d3d' : '#ffd34d'; c.lineWidth = ts * 0.06; c.beginPath(); c.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + TAU * al); c.stroke();
      c.fillStyle = c.strokeStyle; c.font = '900 ' + Math.round(ts * 0.3) + 'px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(al > 0.6 ? '!' : '?', x, y + ts * 0.01);
      c.restore();
    }
    drawGrass(c, G) {
      const ts = this.ts, W = G.W, tm = this.time || 0, reeds = this.themeName === 'swamp';
      for (const i of G.grass) {
        const x = i % W, y = (i / W) | 0;
        const hidden = G.players.some((p) => p.tank && p.tank.alive && (p.tank.mouse || p.tank.camo) && Math.floor(p.tank.x) === x && Math.floor(p.tank.y) === y);
        c.save(); c.globalAlpha = hidden ? 0.78 : 1;
        for (let k = 0; k < 7; k++) {
          const sx = (x + ((k * 37 + i * 13) % 100) / 100) * ts, sy = (y + ((k * 61 + i * 7) % 100) / 100) * ts, sw = Math.sin(tm * 1.6 + sx * 0.05) * ts * 0.05;
          c.fillStyle = k % 2 ? '#3f7a2e' : '#5a9a38';
          c.beginPath(); c.moveTo(sx - ts * 0.08, sy + ts * 0.1); c.quadraticCurveTo(sx + sw * 0.5, sy - ts * 0.2, sx + sw, sy - ts * 0.38); c.quadraticCurveTo(sx + sw * 0.5 + ts * 0.02, sy - ts * 0.18, sx + ts * 0.08, sy + ts * 0.1); c.fill();
          if (reeds && k % 3 === 0) { c.fillStyle = '#6b4424'; c.beginPath(); c.ellipse(sx + sw, sy - ts * 0.42, ts * 0.035, ts * 0.09, 0, 0, TAU); c.fill(); } // Rohrkolben
        }
        c.restore();
      }
      // Getarnte Panzer: kleines Blatt-Symbol, damit man selbst weiß, dass man unsichtbar ist
      for (const p of G.players) {
        const t = p.tank; if (!t || !t.alive || !t.camo) continue;
        const x = t.x * ts, y = (t.y - 0.78) * ts + Math.sin(tm * 3) * ts * 0.03;
        c.save(); c.fillStyle = 'rgba(20,40,15,.75)'; c.beginPath(); c.arc(x, y, ts * 0.17, 0, TAU); c.fill();
        c.fillStyle = '#8fd65a'; c.beginPath(); c.ellipse(x, y, ts * 0.11, ts * 0.06, -0.7, 0, TAU); c.fill();
        c.strokeStyle = '#2f5a1e'; c.lineWidth = ts * 0.015; c.beginPath(); c.moveTo(x - ts * 0.08, y + ts * 0.07); c.lineTo(x + ts * 0.08, y - ts * 0.07); c.stroke();
        c.restore();
      }
    }
    // ---------- Waldbrand-Ende: Die Mäuse retten sich ins Mauseloch, die Panzer brennen aus, Füchse holen die Wracks ----------
    // Punkt auf einem Linienzug nach s Feldern Weg
    pathAt(P, s) {
      let x = P[0][0], y = P[0][1];
      for (let i = 1; i < P.length; i++) {
        const dx = P[i][0] - P[i - 1][0], dy = P[i][1] - P[i - 1][1], L = Math.hypot(dx, dy); if (L < 1e-6) continue;
        if (s <= L) return { x: P[i - 1][0] + dx * Math.max(0, s) / L, y: P[i - 1][1] + dy * Math.max(0, s) / L };
        s -= L; x = P[i][0]; y = P[i][1];
      }
      return { x, y };
    }
    pathLen(P) { let L = 0; for (let i = 1; i < P.length; i++) L += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return L; }
    // Ecken abrunden, damit niemand im rechten Winkel abbiegt
    smoothPath(P) { let Q = P; for (let n = 0; n < 2; n++) { const R = [Q[0]]; for (let i = 0; i < Q.length - 1; i++) { const a = Q[i], b = Q[i + 1]; R.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } R.push(Q[Q.length - 1]); Q = R; } return Q; }
    drawDoom(c, G) { if (!G.doomAfter) this.drawDoomActors(c, G); }
    drawDoomActors(c, G) {
      const ts = this.ts, D = E.DOOM, d = this.doomT || 0, list = G.doomTanks || [], hole = G.doomHole, after = !!G.doomAfter, tm = this.time || 0;
      const line = this.doomLine === undefined ? -1 : this.doomLine, dragT = line >= 2 ? (this.doomDragT || 0) : 0, clamp01 = (v) => Math.max(0, Math.min(1, v));
      // Mauseloch mit kleinem Erdwall
      if (hole) {
        c.save(); c.globalAlpha = clamp01(d / 0.35); c.translate(hole.x * ts, hole.y * ts);
        c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(ts * 0.03, ts * 0.05, ts * 0.4, ts * 0.3, 0, 0, TAU); c.fill();
        c.fillStyle = '#6b4a2e'; c.beginPath(); c.ellipse(0, 0, ts * 0.38, ts * 0.28, 0, 0, TAU); c.fill();
        for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.3, r = 0.3 + (i % 3) * 0.03; c.fillStyle = i % 2 ? '#8a6640' : '#5a3d25'; c.beginPath(); c.ellipse(Math.cos(a) * ts * r, Math.sin(a) * ts * r * 0.74, ts * 0.07, ts * 0.05, a, 0, TAU); c.fill(); }
        const g = c.createRadialGradient(0, ts * 0.03, ts * 0.02, 0, 0, ts * 0.25); g.addColorStop(0, '#090604'); g.addColorStop(1, '#2c1b10');
        c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, ts * 0.25, ts * 0.18, 0, 0, TAU); c.fill();
        c.restore();
      }
      let foxMove = 0, ready = list.length > 0; const foxes = [];
      list.forEach((q, j) => {
        const dj = j * 0.18, boom = q.wreck ? -1 : D.boom + j * 0.28;
        // ----- Panzer oder Wrack -----
        let wx = q.x, wy = q.y, wa = q.a, gone = false;
        if (after && q.drag && dragT > 0) {
          const P = q.dragS || (q.dragS = this.smoothPath(q.drag)), L = this.pathLen(P), gap = 1.15, sStop = Math.max(0.2, L - gap);
          const vIn = Math.max(4, sStop / 2.2), tIn = sStop / vIn, u = dragT - j * 0.7, tHook = 0.5;
          let s, back = 0, hook = false;
          if (u <= tIn) s = Math.max(0, u) * vIn;
          else if (u <= tIn + tHook) { s = sStop; back = (u - tIn) / tHook; hook = back > 0.6; }
          else { const v = u - tIn - tHook; s = sStop - Math.min(v, 0.8) * v * 1.25 - Math.max(0, v - 0.8) * 2; back = 1; hook = true; if (v > 0.02 && !q.hooked) { q.hooked = true; this.doomHook = true; } }
          if (!(u > tIn + tHook + 1.6) && s > -1) ready = false;
          if (u > 0 && s > -1.2) {
            const f = this.pathAt(P, Math.max(0, s)), f2 = this.pathAt(P, Math.max(0, s) + 0.25), dirIn = Math.atan2(f2.y - f.y, f2.x - f.x) || Math.PI;
            const fx = s < 0 ? f.x - s : f.x, fa = dirIn + Math.PI * (back < 1 ? back * back * (3 - 2 * back) : 1);
            if (hook) { const w = this.pathAt(P, Math.max(0, s) + gap), w2 = this.pathAt(P, Math.max(0, s) + gap + 0.2); wx = s < 0 ? w.x - s : w.x; wy = w.y; if (L - (s + gap) > 0.3) wa = Math.atan2(w2.y - w.y, w2.x - w.x) + Math.PI; q.wx = wx; q.wy = wy; q.wa = wa; }
            const mv = u <= tIn || back >= 1; if (mv) foxMove = Math.max(foxMove, u <= tIn ? 1 : 0.7);
            foxes.push({ f: { x: fx, y: f.y, a: fa, ta: hook && back >= 1 ? fa : fa + Math.sin(tm * 3 + j) * 0.25, odo: mv ? tm * (u <= tIn ? 2.2 : 1.1) : 0, id: 90 + j, alarm: 0, T: { color: '#e07a2e' } }, hook, wx, wy });
            if (hook && back >= 1 && this.chance(0.5)) this.parts.push({ x: wx + (Math.random() - 0.5) * 0.5, y: wy + (Math.random() - 0.5) * 0.5, vx: 0, vy: -0.15, life: 0.9, t: 0, size: 0.07, color: 'rgba(40,30,24,.5)', drag: 0.5, grow: 0.8, kind: 'dot' });
          } else if (u > 0) gone = true;
        } else if (!q.ghost) ready = false;
        if (q.wx !== undefined && !gone) { wx = q.wx; wy = q.wy; wa = q.wa; }
        if (q.ghost) gone = true;
        if (!gone) {
          if (d < boom) {
            const sh = d > 0.15 ? Math.sin(d * 70 + j) * 0.012 * (1 + d) : 0;
            this.drawTank(c, { x: wx + sh, y: wy, a: wa, ta: q.ta, color: q.color, team: 'x', r: 0.3, odo: 0 }, 1);
            // Warnlampe blinkt, der Motor qualmt
            c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.35 + 0.35 * Math.sin(d * 22); c.fillStyle = '#ff3b2b';
            c.beginPath(); c.arc(wx * ts, wy * ts, ts * 0.42, 0, TAU); c.fill(); c.restore();
            if (this.chance(0.5 + d * 0.2)) this.parts.push({ x: wx - Math.cos(wa) * 0.3 + (Math.random() - 0.5) * 0.2, y: wy - Math.sin(wa) * 0.3, vx: (Math.random() - 0.5) * 0.4, vy: -0.7, life: 1.0, t: 0, size: 0.07, color: 'rgba(50,46,44,.4)', drag: 0.4, grow: 1, kind: 'dot' });
            // Luke springt auf, der Deckel fliegt weg
            if (d > D.hatch + dj) {
              const k = clamp01((d - D.hatch - dj) / 0.35), lx = wx + (j ? 0.5 : -0.5) * k, ly = wy - 0.42 * k - Math.sin(k * Math.PI) * 0.35;
              c.fillStyle = '#17110f'; c.beginPath(); c.arc(wx * ts, wy * ts, ts * 0.12, 0, TAU); c.fill();
              c.save(); c.translate(lx * ts, ly * ts); c.rotate(k * 5); c.scale(1, 0.45 + 0.55 * Math.abs(Math.cos(k * 7)));
              c.fillStyle = shade(q.color, -0.25); c.beginPath(); c.arc(0, 0, ts * 0.12, 0, TAU); c.fill(); c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = ts * 0.02; c.stroke();
              c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-ts * 0.07, -ts * 0.015, ts * 0.14, ts * 0.03); c.restore();
            }
          } else {
            this.drawTank(c, { x: wx, y: wy, a: wa, ta: q.ta + 0.6, color: '#2b2724', r: 0.3, odo: 0 }, 1);
            c.fillStyle = '#0d0908'; c.beginPath(); c.arc(wx * ts, wy * ts, ts * 0.11, 0, TAU); c.fill();
            const hot = after ? 0.35 : 1; // erst lodern die Flammen, später glimmt es nur noch
            c.save(); c.globalCompositeOperation = 'lighter';
            for (let i = 0; i < 4; i++) {
              const fx = wx + Math.cos(i * 1.9 + j) * 0.2, fy = wy + Math.sin(i * 2.3 + j) * 0.16, fl = 0.6 + 0.4 * Math.sin(tm * (9 + i * 2) + i * 1.3), R = ts * (after ? 0.1 : 0.3) * fl;
              const g = c.createRadialGradient(fx * ts, fy * ts, 0, fx * ts, fy * ts, R); g.addColorStop(0, 'rgba(255,235,160,' + 0.8 * hot + ')'); g.addColorStop(0.45, 'rgba(255,130,40,' + 0.5 * hot + ')'); g.addColorStop(1, 'rgba(255,60,10,0)');
              c.fillStyle = g; c.beginPath(); c.arc(fx * ts, fy * ts - (after ? 0 : ts * 0.08 * fl), R, 0, TAU); c.fill();
            }
            c.restore();
            if (this.chance(after ? 0.25 : 0.8)) this.parts.push({ x: wx + (Math.random() - 0.5) * 0.4, y: wy + (Math.random() - 0.5) * 0.3, vx: 0.12, vy: -0.55, life: 1.8, t: 0, size: after ? 0.07 : 0.15, color: Math.random() < 0.6 ? 'rgba(40,36,34,.5)' : 'rgba(120,115,112,.35)', drag: 0.35, grow: 1, kind: 'dot' });
            this.frameLight(wx, wy, after ? 1.9 : 2.4, '#ff8a3d', after ? 0.75 : 0.9, after ? 0.9 : 1.3);
          }
        }
        // ----- Maus -----
        if (!hole || (!q.path && !q.ghost)) return;
        const P = q.ghost ? [[hole.x, hole.y], [hole.x, hole.y]] : q.pathS || (q.pathS = this.smoothPath(q.path)), L = this.pathLen(P), s1 = Math.min(0.8, L * 0.4), h0 = D.hop + dj, r0 = D.run + dj, v0 = D.dive + dj;
        const m = { color: q.color, pIdx: q.p, moving: 0, odo: 0, big: 1.3 };
        const head = (hx, hy, ta, sc) => this.drawMouse(c, { x: hx, y: hy, ta, pIdx: q.p, color: q.color, noDome: true }, 1, sc);
        // Standplatz neben dem Loch: frei, dem eigenen Wrack zugewandt und nicht auf dem Platz der anderen Maus
        if (!hole.stand) {
          const free = []; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, x = hole.x + Math.cos(a) * 0.72, y = hole.y + Math.sin(a) * 0.6; if (!G.solidB(Math.floor(hole.x + Math.cos(a) * 1.05), Math.floor(hole.y + Math.sin(a) * 1.05))) free.push({ a, x, y }); }
          const dA = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))), taken = [];
          hole.stand = list.map((t) => { const want = Math.atan2(t.y - hole.y, t.x - hole.x); let best = null; for (const f of free) { if (taken.some((u) => dA(u.a, f.a) < 1.5)) continue; const sc = dA(f.a, want); if (!best || sc < best.sc) best = { sc, a: f.a, x: f.x, y: f.y }; } best = best || { a: want, x: hole.x + Math.cos(want) * 0.7, y: hole.y + Math.sin(want) * 0.6 }; taken.push(best); return best; });
        }
        const sgn = j ? 1 : -1, stand = hole.stand[j], peekX = hole.x + sgn * 0.11, lookA = Math.atan2(q.y - hole.y, q.x - hole.x);
        if (d < h0 || (q.ghost && !after)) return;
        if (d < r0) { // Sprung aus der Luke
          const k = (d - h0) / (r0 - h0), e = this.pathAt(P, s1), lift = Math.sin(k * Math.PI) * 1.1;
          this.drawMouseBody(c, Object.assign(m, { x: q.x + (e.x - q.x) * k, y: q.y + (e.y - q.y) * k, a: Math.atan2(e.y - q.y, e.x - q.x), moving: 2, odo: d * 2, big: 0.7 + 0.6 * Math.min(1, k * 2.5) }), 1, lift);
        } else if (d < v0) { // Rennen zum Loch
          const k = (d - r0) / (v0 - r0), s = s1 + (L - s1) * (k * (2 - k) * 0.35 + k * 0.65), e = this.pathAt(P, s), e2 = this.pathAt(P, Math.min(L, s + 0.15));
          this.drawMouseBody(c, Object.assign(m, { x: e.x, y: e.y, a: s + 0.15 < L ? Math.atan2(e2.y - e.y, e2.x - e.x) : Math.atan2(hole.y - e.y, hole.x - e.x) || 0, moving: 2, odo: d * 2.6 }), 1, 0);
          if (this.chance(0.4)) this.parts.push({ x: e.x, y: e.y + 0.08, vx: 0, vy: -0.1, life: 0.4, t: 0, size: 0.04, color: 'rgba(170,150,120,.5)', drag: 0.5, grow: 1, kind: 'dot' });
        } else if (d < v0 + 0.3) { // Kopfüber hinein
          const k = (d - v0) / 0.3;
          if (!q.puff) { q.puff = true; this.burst(hole.x, hole.y, 7, { colors: ['#8a6640', '#6b4a2e', '#b89a72'], speed: 1.3, life: 0.5, size: 0.06, kind: 'chunk' }); }
          this.drawMouseBody(c, Object.assign(m, { x: hole.x, y: hole.y, a: Math.PI / 2, moving: 2, odo: d * 3, big: 1.3 * (1 - k * 0.8) }), 1 - k, 0);
        } else if (after && d >= D.peek + j * 0.3) {
          const hide = dragT > 0.2 + j * 0.15;
          if (hide) { // die Füchse kommen: nur noch die Nasenspitzen schauen heraus
            const k = clamp01((dragT - 0.2 - j * 0.15) / 0.3), fx = foxes.length ? foxes[0].f : null, ta = fx ? Math.atan2(fx.y - hole.y, fx.x - hole.x) : lookA;
            if (k < 1) this.drawMouseBody(c, Object.assign(m, { x: stand.x + (hole.x - stand.x) * k, y: stand.y + (hole.y - stand.y) * k, a: Math.atan2(hole.y - stand.y, hole.x - stand.x), moving: 2, odo: tm * 3, big: 1.3 * (1 - k * 0.7) }), 1, Math.sin(k * Math.PI) * 0.4);
            else head(peekX, hole.y - 0.02, ta, 0.55);
          } else if (d < D.out + j * 0.2) { // vorsichtig herausschauen
            const k = clamp01((d - D.peek - j * 0.3) / 0.3);
            head(peekX, hole.y - 0.02 - 0.03 * k, lookA + Math.sin(tm * 2.5 + j * 2) * 0.5, 0.62 * k);
          } else if (d < D.out + j * 0.2 + 0.45) { // herausklettern
            const k = (d - D.out - j * 0.2) / 0.45;
            this.drawMouseBody(c, Object.assign(m, { x: hole.x + (stand.x - hole.x) * k, y: hole.y + (stand.y - hole.y) * k, a: Math.atan2(stand.y - hole.y, stand.x - hole.x), moving: 2, odo: d * 2, big: 0.6 + 0.7 * k }), 1, Math.sin(k * Math.PI) * 0.5);
          } else this.drawMouseBody(c, Object.assign(m, { x: stand.x, y: stand.y, a: Math.atan2((q.wy === undefined ? q.y : q.wy) - stand.y, (q.wx === undefined ? q.x : q.wx) - stand.x) }), 1, 0);
        }
      });
      if (after && hole) this.frameLight(hole.x, hole.y, 2.6, '#ffd9a0', 0.85);
      // Füchse mit Abschleppkette
      for (const o of foxes) {
        this.frameLight(o.f.x + Math.cos(o.f.a) * 0.8, o.f.y + Math.sin(o.f.a) * 0.8, 2.4, '#ffe9a8', 0.8, 1.2);
        if (o.hook) { const rx = o.f.x - Math.cos(o.f.a) * 0.35, ry = o.f.y - Math.sin(o.f.a) * 0.35; c.save(); c.strokeStyle = '#1b1a1e'; c.lineWidth = Math.max(1.5, ts * 0.05); c.setLineDash([ts * 0.07, ts * 0.05]); c.beginPath(); c.moveTo(rx * ts, ry * ts); c.lineTo(o.wx * ts, o.wy * ts); c.stroke(); c.restore(); }
        this.drawFoxBot(c, o.f, 1);
      }
      this.doomFox = foxMove; this.doomReady = after && line >= 2 && ready;
    }
    // Nach dem Brand: alles verkohlt, Glutnester glimmen, Rauch zieht ab
    drawDoomAsh(c, G) {
      const ts = this.ts, W = G.W, H = G.H, tm = this.time || 0;
      c.save(); c.globalCompositeOperation = 'saturation'; c.fillStyle = 'rgba(60,50,45,.75)'; c.fillRect(0, 0, W * ts, H * ts); // Grün raus: alles ist grau und braun
      c.globalCompositeOperation = 'source-over'; c.fillStyle = 'rgba(38,26,18,.55)'; c.fillRect(0, 0, W * ts, H * ts);
      c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 54; i++) {
        const x = ((i * 7919) % 997) / 997 * (W - 2) + 1, y = ((i * 6101) % 991) / 991 * (H - 2) + 1, fl = 0.45 + 0.55 * Math.sin(tm * (1.5 + (i % 5) * 0.6) + i), R = ts * (0.1 + (i % 4) * 0.045);
        const g = c.createRadialGradient(x * ts, y * ts, 0, x * ts, y * ts, R); g.addColorStop(0, 'rgba(255,170,70,' + 0.55 * fl + ')'); g.addColorStop(1, 'rgba(255,80,20,0)');
        c.fillStyle = g; c.beginPath(); c.arc(x * ts, y * ts, R, 0, TAU); c.fill();
      }
      c.restore();
      if (this.chance(0.5)) this.parts.push({ x: 1 + Math.random() * (W - 2), y: 1 + Math.random() * (H - 2), vx: 0.25, vy: -0.4, life: 2.6, t: 0, size: 0.2, color: 'rgba(70,66,62,.22)', drag: 0.2, grow: 1.2, kind: 'dot' });
    }
    // Über allem: Feuersturm, dichter Rauch, dann lichtet es sich
    drawDoomOver(c, G, fr) {
      const ts = this.ts, W = G.W, H = G.H, D = E.DOOM, d = this.doomT || 0, clamp01 = (v) => Math.max(0, Math.min(1, v));
      if (d < D.close || d > D.after + 1.6) return;
      const fire = clamp01((d - D.close) / (D.dark - D.close)), black = d < D.after + 0.3 ? clamp01((d - (D.dark - 0.35)) / 0.6) : 1 - clamp01((d - D.after - 0.3) / 1.2);
      c.save();
      if (fire > 0 && d < D.dark + 0.3) {
        const g = c.createRadialGradient(W * ts / 2, H * ts / 2, 0, W * ts / 2, H * ts / 2, W * ts * 0.7); g.addColorStop(0, 'rgba(255,225,150,' + 0.85 * fire * fire + ')'); g.addColorStop(1, 'rgba(255,110,30,' + 0.9 * fire + ')');
        c.fillStyle = g; c.fillRect(-fr, -fr, W * ts + fr * 2, H * ts + fr * 2);
      }
      if (black > 0) { c.fillStyle = 'rgba(14,11,10,' + black + ')'; c.fillRect(-fr, -fr, W * ts + fr * 2, H * ts + fr * 2); }
      const cap = Math.min(clamp01((d - D.dark - 0.25) / 0.35), clamp01((D.after + 1.0 - d) / 0.45));
      if (cap > 0) { c.globalAlpha = cap; c.fillStyle = '#f3e7d2'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '800 ' + Math.round(ts * 0.5) + 'px system-ui, -apple-system, sans-serif'; c.fillText('Als sich der Rauch verzieht …', W * ts / 2, H * ts / 2); }
      c.restore();
    }
    // Kampfroboter: zwei stampfende Beine statt Ketten
    drawRoboLegs(c, t, L, Wd) {
      const ts = this.ts, ph = (t.odo || 0) * 5;
      for (const k of [-1, 1]) {
        const step = Math.sin(ph + (k > 0 ? Math.PI : 0)) * L * 0.22, lift = Math.max(0, Math.cos(ph + (k > 0 ? Math.PI : 0)));
        const hy = k * Wd * 0.3, fx = step, fy = k * Wd * 0.66;
        c.strokeStyle = '#3a3d46'; c.lineWidth = ts * 0.12; c.lineCap = 'round';
        c.beginPath(); c.moveTo(0, hy); c.lineTo(fx * 0.5, (hy + fy) / 2 + k * ts * 0.04); c.lineTo(fx, fy); c.stroke();
        c.fillStyle = '#5b5f6b'; c.beginPath(); c.arc(fx * 0.5, (hy + fy) / 2 + k * ts * 0.04, ts * 0.06, 0, TAU); c.fill(); // Knie
        c.save(); c.translate(fx, fy); c.scale(1 + lift * 0.12, 1 + lift * 0.12);
        c.fillStyle = 'rgba(0,0,0,.3)'; rrect(c, -ts * 0.16 + ts * 0.03, -ts * 0.1 + ts * 0.05 * (1 + lift), ts * 0.34, ts * 0.2, ts * 0.06); c.fill();
        c.fillStyle = '#2f3138'; rrect(c, -ts * 0.16, -ts * 0.1, ts * 0.34, ts * 0.2, ts * 0.06); c.fill();
        c.fillStyle = '#6b707d'; rrect(c, -ts * 0.12, -ts * 0.06, ts * 0.24, ts * 0.07, ts * 0.03); c.fill();
        c.fillStyle = '#ffd34d'; c.fillRect(ts * 0.12, -ts * 0.07, ts * 0.04, ts * 0.14);
        c.restore();
      }
    }
    drawTank(c, t, alpha) {
      if (t.mouse) return this.drawMouseBody(c, t, alpha);
      if (t.T && t.T.guard) return this.drawFoxBot(c, t, alpha);
      if (t.T && t.T.swim) return this.drawToad(c, t, alpha);
      if (t.T && t.T.pumpe) return this.drawPump(c, t, alpha);
      if (t.T && t.T.shade) return this.drawShade(c, t, alpha);
      if (t.T && t.T.boat) return this.drawSteamer(c, t, alpha);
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
      const robo = t.robo || (t.T && t.T.dome && !t.T.boat);
      if (robo) this.drawRoboLegs(c, t, L, Wd);
      // Ketten
      const tread = '#2a2a2e';
      c.fillStyle = tread;
      if (!robo) {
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
      }
      // Wanne
      const col = t.paint === 'gold' ? '#d9a93a' : t.color;
      const g = c.createLinearGradient(0, -Wd * 0.4, 0, Wd * 0.4);
      g.addColorStop(0, shade(col, 0.28)); g.addColorStop(0.5, col); g.addColorStop(1, shade(col, -0.25));
      c.fillStyle = g;
      rrect(c, -L * 0.46, -Wd * 0.36, L * 0.92, Wd * 0.72, ts * 0.1); c.fill();
      if (t.paint) this.drawPaint(c, t.paint, L, Wd, ts, () => rrect(c, -L * 0.46, -Wd * 0.36, L * 0.92, Wd * 0.72, ts * 0.1));
      c.strokeStyle = shade(col, -0.45); c.lineWidth = Math.max(1, ts * 0.03); rrect(c, -L * 0.46, -Wd * 0.36, L * 0.92, Wd * 0.72, ts * 0.1); c.stroke();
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
      if ((t.T && t.T.hp > 1) || (t.team === 'p' && t.maxHp > 1)) {
        // Panzerplatten
        c.fillStyle = shade(col, -0.3); c.strokeStyle = shade(col, 0.25); c.lineWidth = Math.max(1, ts * 0.02);
        for (const sy of [-1, 1]) { rrect(c, -L * 0.42, sy * Wd * 0.3 - Wd * 0.07, L * 0.84, Wd * 0.14, ts * 0.03); c.fill(); c.stroke(); }
      }
      c.restore();
      // Turm
      c.save(); c.globalAlpha = alpha;
      c.translate(t.x * ts, t.y * ts); c.scale(sc, sc); c.rotate(t.ta);
      const rec = (t.recoil || 0) * ts * 0.08;
      if (t.robo || (t.T && t.T.dome)) { // zwei Kanonen-Arme
        for (const k of [-1, 1]) {
          c.fillStyle = shade(col, -0.35); c.beginPath(); c.arc(0, k * ts * 0.27, ts * 0.1, 0, TAU); c.fill(); c.strokeStyle = shade(col, -0.6); c.lineWidth = Math.max(1, ts * 0.02); c.stroke(); // Schulter
          c.fillStyle = '#4a4d57'; rrect(c, ts * 0.02 - rec * 0.6, k * ts * 0.27 - ts * 0.05, ts * 0.42, ts * 0.1, ts * 0.03); c.fill();
          c.fillStyle = '#2a2c33'; c.fillRect(ts * 0.4 - rec * 0.6, k * ts * 0.27 - ts * 0.062, ts * 0.07, ts * 0.124);
          c.fillStyle = shade(col, 0.3); c.beginPath(); c.arc(0, k * ts * 0.27, ts * 0.05, 0, TAU); c.fill();
          c.fillStyle = '#ffd34d'; c.beginPath(); c.arc(-ts * 0.01, k * ts * 0.27, ts * 0.018, 0, TAU); c.fill();
        }
      }
      const bg = c.createLinearGradient(0, -ts * 0.06, 0, ts * 0.06);
      bg.addColorStop(0, shade(col, -0.1)); bg.addColorStop(0.35, shade(col, 0.25)); bg.addColorStop(1, shade(col, -0.5));
      c.fillStyle = bg;
      rrect(c, ts * 0.05 - rec, -ts * 0.06, ts * 0.52, ts * 0.12, ts * 0.03); c.fill();
      c.fillStyle = shade(col, -0.3); c.fillRect(ts * 0.47 - rec, -ts * 0.078, ts * 0.1, ts * 0.156);
      c.fillStyle = 'rgba(0,0,0,.6)'; c.beginPath(); c.arc(ts * 0.57 - rec, 0, ts * 0.035, 0, TAU); c.fill();
      const g2 = c.createRadialGradient(-ts * 0.05, -ts * 0.06, ts * 0.02, 0, 0, ts * 0.24);
      g2.addColorStop(0, shade(col, 0.4)); g2.addColorStop(1, shade(col, -0.15));
      c.fillStyle = g2; c.beginPath(); c.arc(0, 0, ts * 0.22, 0, TAU); c.fill();
      if (t.paint) this.drawPaint(c, t.paint, ts * 0.5, ts * 0.5, ts, () => { c.beginPath(); c.arc(0, 0, ts * 0.22, 0, TAU); });
      c.strokeStyle = shade(col, -0.45); c.lineWidth = Math.max(1, ts * 0.025); c.beginPath(); c.arc(0, 0, ts * 0.22, 0, TAU); c.stroke();
      c.fillStyle = shade(col, -0.25); c.beginPath(); c.arc(-ts * 0.05, 0, ts * 0.08, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.ellipse(-ts * 0.07, -ts * 0.1, ts * 0.08, ts * 0.04, -0.5, 0, TAU); c.fill();
      if (t.T && t.T.accent) { c.fillStyle = t.T.accent; c.beginPath(); c.arc(-ts * 0.05, 0, ts * 0.045, 0, TAU); c.fill(); }
      c.restore();
      if (t.team === 'p' && t.color !== '#2b2724') this.drawMouse(c, t, alpha, sc);
      if (t.T && t.T.pilot) this.drawPilot(c, t, alpha, sc);
      this.drawTankExtras(c, t, alpha, sc);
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
    // Besonderheiten je Panzertyp (Schild, Mörser, Puppengesicht, Schraubenschlüssel, Baron, Spieler-Werkzeuge)
    drawTankExtras(c, t, alpha, sc) {
      const ts = this.ts, T = t.T, x = t.x * ts, y = t.y * ts;
      c.save(); c.globalAlpha = alpha; c.translate(x, y); c.scale(sc, sc);
      if (T && T.front) { // Ritterschild vor dem Turm
        c.save(); c.rotate(t.ta);
        const g = c.createLinearGradient(0, -ts * 0.5, 0, ts * 0.5); g.addColorStop(0, '#f4f6fa'); g.addColorStop(0.5, '#9aa4b4'); g.addColorStop(1, '#5a6272');
        c.strokeStyle = '#3a3f4a'; c.lineWidth = ts * 0.15; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, ts * 0.5, -1.0, 1.0); c.stroke();
        c.strokeStyle = g; c.lineWidth = ts * 0.11; c.beginPath(); c.arc(0, 0, ts * 0.5, -1.0, 1.0); c.stroke();
        c.strokeStyle = '#e8c252'; c.lineWidth = ts * 0.025; c.beginPath(); c.arc(0, 0, ts * 0.56, -0.95, 0.95); c.stroke();
        c.fillStyle = '#c0392b'; c.fillRect(ts * 0.47, -ts * 0.12, ts * 0.06, ts * 0.24); c.fillRect(ts * 0.44, -ts * 0.03, ts * 0.12, ts * 0.06);
        c.restore();
      }
      if (T && T.lob) { // dicker Mörser
        c.rotate(t.ta);
        const rec = (t.recoil || 0) * ts * 0.06;
        c.fillStyle = '#2a2a2e'; c.beginPath(); c.ellipse(ts * 0.12 - rec, 0, ts * 0.2, ts * 0.17, 0, 0, TAU); c.fill();
        const g = c.createRadialGradient(ts * 0.1 - rec, -ts * 0.05, ts * 0.02, ts * 0.12 - rec, 0, ts * 0.17); g.addColorStop(0, '#6a6a70'); g.addColorStop(1, '#1a1a1e');
        c.fillStyle = g; c.beginPath(); c.arc(ts * 0.14 - rec, 0, ts * 0.13, 0, TAU); c.fill();
        c.fillStyle = '#050505'; c.beginPath(); c.arc(ts * 0.15 - rec, 0, ts * 0.08, 0, TAU); c.fill();
      }
      if (T && T.split) { // Matrjoschka-Gesicht auf dem Turm
        const r = ts * 0.13;
        c.fillStyle = '#ffe3c8'; c.beginPath(); c.arc(-ts * 0.03, 0, r, 0, TAU); c.fill();
        c.fillStyle = '#2a1a10'; c.beginPath(); c.arc(-ts * 0.07, -r * 0.15, r * 0.12, 0, TAU); c.arc(ts * 0.01, -r * 0.15, r * 0.12, 0, TAU); c.fill();
        c.fillStyle = 'rgba(240,90,110,.75)'; c.beginPath(); c.arc(-ts * 0.1, r * 0.3, r * 0.2, 0, TAU); c.arc(ts * 0.04, r * 0.3, r * 0.2, 0, TAU); c.fill();
        c.strokeStyle = '#c0392b'; c.lineWidth = Math.max(1, ts * 0.015); c.beginPath(); c.arc(-ts * 0.03, r * 0.35, r * 0.25, 0.3, Math.PI - 0.3); c.stroke();
        c.strokeStyle = '#f6d36b'; c.lineWidth = ts * 0.03; c.beginPath(); c.arc(-ts * 0.03, 0, r * 1.25, 0, TAU); c.stroke();
      }
      if (T && T.cover) { // Tarnnetz mit Blättern über dem Rumpf
        c.save(); c.rotate(t.a || 0);
        const lv = ['#4f6b2c', '#6f8f3a', '#3c5622', '#8aa64a'];
        for (let k = 0; k < 9; k++) { const a = k * 2.399, rr = ts * (0.18 + (k % 3) * 0.08); c.fillStyle = lv[k % 4]; c.beginPath(); c.ellipse(Math.cos(a) * rr, Math.sin(a) * rr * 0.75, ts * 0.11, ts * 0.06, a, 0, TAU); c.fill(); }
        c.restore();
      }
      if (T && T.wander === 'flank') { // buschiger Wieselschwanz, wedelt
        c.save(); c.rotate((t.a || 0) + Math.PI + Math.sin((this.time || 0) * 7 + t.id) * 0.35);
        const g = c.createLinearGradient(ts * 0.3, 0, ts * 0.85, 0); g.addColorStop(0, '#b9824a'); g.addColorStop(0.7, '#d9a86a'); g.addColorStop(1, '#3a2614');
        c.fillStyle = g; c.beginPath(); c.ellipse(ts * 0.58, 0, ts * 0.27, ts * 0.1, 0, 0, TAU); c.fill();
        c.restore();
      }
      if (T && T.repair) { // Schraubenschlüssel-Kran
        c.rotate(t.ta + 2.4);
        c.fillStyle = '#d8dde6'; c.fillRect(0, -ts * 0.035, ts * 0.42, ts * 0.07);
        c.beginPath(); c.arc(ts * 0.44, 0, ts * 0.1, 0.6, TAU - 0.6); c.lineTo(ts * 0.44, 0); c.fill();
        c.fillStyle = '#3f7fbf'; c.beginPath(); c.arc(0, 0, ts * 0.07, 0, TAU); c.fill();
      }
      c.restore();
      if (T && T.baron) this.drawBaron(c, t, alpha, sc);
      if (t.team === 'p') { // Spieler-Werkzeuge im Story-Modus
        const p = this.game.players[t.pIdx];
        if (p && p.abilities && p.abilities.includes('drill')) {
          c.save(); c.translate(x, y); c.scale(sc, sc); c.rotate(t.a);
          const on = p.drill, ext = on ? ts * 0.12 : 0, L0 = ts * 0.4 + ext;
          c.fillStyle = '#5a5f6a'; c.fillRect(ts * 0.3, -ts * 0.09, ts * 0.12 + ext, ts * 0.18);
          const g = c.createLinearGradient(0, -ts * 0.12, 0, ts * 0.12); g.addColorStop(0, '#f0f2f6'); g.addColorStop(0.5, '#aab2c0'); g.addColorStop(1, '#5a6272');
          c.fillStyle = g; c.beginPath(); c.moveTo(L0, -ts * 0.12); c.lineTo(L0 + ts * 0.3, 0); c.lineTo(L0, ts * 0.12); c.closePath(); c.fill();
          c.strokeStyle = 'rgba(40,45,55,.75)'; c.lineWidth = Math.max(1, ts * 0.02);
          const sp = ((t.drillSpin || 0) % 1) * ts * 0.1;
          for (let k = 0; k < 4; k++) { const dx = L0 + ((k * ts * 0.1 + sp) % (ts * 0.3)); const hh = ts * 0.12 * (1 - (dx - L0) / (ts * 0.3)); c.beginPath(); c.moveTo(dx, -hh); c.lineTo(dx + ts * 0.04, hh); c.stroke(); }
          c.restore();
          if (on && this.chance(0.6)) this.parts.push({ x: t.x + Math.cos(t.a) * (t.r + 0.45), y: t.y + Math.sin(t.a) * (t.r + 0.45), vx: (Math.random() - 0.5) * 3, vy: (Math.random() - 0.5) * 3, life: 0.25, t: 0, size: 0.04, color: '#ffd36b', drag: 2, grow: 0, kind: 'dot' });
        }
        if (p && p.abilities && p.abilities.includes('emp')) {
          c.save(); c.translate(x, y); c.scale(sc, sc); c.rotate(t.ta);
          const ready = !(p.empCd > 0);
          c.fillStyle = '#2a2d36'; c.fillRect(-ts * 0.2, -ts * 0.24, ts * 0.16, ts * 0.1);
          c.fillStyle = ready ? '#6fd6ff' : '#4a5a6a'; c.beginPath(); c.arc(-ts * 0.12, -ts * 0.19, ts * 0.07, 0, TAU); c.fill();
          if (ready) { c.globalAlpha = 0.5 + 0.5 * Math.sin(this.time * 6); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(-ts * 0.12, -ts * 0.19, ts * 0.035, 0, TAU); c.fill(); }
          c.restore();
        }
      }
      if (t.stunT > 0) { // betäubt: Sternchen und blaue Funken
        c.save(); c.translate(x, y - t.r * ts * 0.4);
        for (let k = 0; k < 3; k++) {
          const a = this.time * 4 + k * TAU / 3, sx = Math.cos(a) * ts * 0.4 * sc, sy = Math.sin(a) * ts * 0.16 * sc - ts * 0.3 * sc;
          c.fillStyle = k === 1 ? '#9fe8ff' : '#fff27a'; star(c, sx, sy, ts * 0.09, ts * 0.04);
        }
        c.restore();
        if (this.chance(0.4)) this.parts.push({ x: t.x + (Math.random() - 0.5) * t.r * 2, y: t.y + (Math.random() - 0.5) * t.r * 2, vx: 0, vy: 0, life: 0.18, t: 0, size: 0.05, color: '#9fe8ff', drag: 0, grow: 0, kind: 'dot' });
      }
    }
    // Baron Krawall schaut mit Pickelhaube und Schnauzbart aus der Luke
    drawBaron(c, t, alpha, sc) {
      const ts = this.ts, r = ts * 0.2 * sc;
      c.save(); c.globalAlpha = alpha; c.translate(t.x * ts - Math.cos(t.ta) * ts * 0.1 * sc, t.y * ts - Math.sin(t.ta) * ts * 0.1 * sc - ts * 0.06 * sc);
      // Rückenklappe (offen, wenn betäubt)
      c.save(); c.rotate(t.ta + Math.PI);
      c.fillStyle = t.stunT > 0 ? '#ffd34d' : '#2a2238'; c.fillRect(ts * 0.38 * sc, -ts * 0.16 * sc, ts * 0.12 * sc, ts * 0.32 * sc);
      if (t.stunT > 0) { c.globalAlpha = alpha * (0.5 + 0.5 * Math.sin(this.time * 10)); c.strokeStyle = '#fff6b0'; c.lineWidth = ts * 0.04; c.strokeRect(ts * 0.36 * sc, -ts * 0.18 * sc, ts * 0.16 * sc, ts * 0.36 * sc); }
      c.restore();
      c.fillStyle = '#2a2238'; c.beginPath(); c.arc(0, r * 0.4, r * 1.25, 0, TAU); c.fill(); // Lukenrand
      const g = c.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r); g.addColorStop(0, '#ffe0c2'); g.addColorStop(1, '#d9a27a');
      c.fillStyle = g; c.beginPath(); c.arc(0, r * 0.15, r * 0.85, 0, TAU); c.fill();
      // Pickelhaube
      c.fillStyle = '#3a2f55'; c.beginPath(); c.arc(0, -r * 0.05, r * 0.9, Math.PI, 0); c.fill();
      c.fillStyle = '#e8c252'; c.beginPath(); c.moveTo(-r * 0.14, -r * 0.85); c.lineTo(0, -r * 1.5); c.lineTo(r * 0.14, -r * 0.85); c.fill();
      c.fillRect(-r * 0.92, -r * 0.1, r * 1.84, r * 0.14);
      // Augenbrauen, Augen, Monokel
      const dizzy = t.stunT > 0;
      c.strokeStyle = '#1a1010'; c.lineWidth = r * 0.14; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-r * 0.55, r * 0.08); c.lineTo(-r * 0.15, r * 0.22); c.moveTo(r * 0.55, r * 0.08); c.lineTo(r * 0.15, r * 0.22); c.stroke();
      if (dizzy) { c.lineWidth = r * 0.07; for (const ex of [-0.32, 0.32]) { c.beginPath(); c.arc(ex * r, r * 0.38, r * 0.1, 0, TAU * 0.8); c.stroke(); } }
      else { c.fillStyle = '#1a1010'; c.beginPath(); c.arc(-r * 0.32, r * 0.38, r * 0.08, 0, TAU); c.arc(r * 0.32, r * 0.38, r * 0.08, 0, TAU); c.fill(); }
      c.strokeStyle = '#e8c252'; c.lineWidth = r * 0.06; c.beginPath(); c.arc(r * 0.32, r * 0.38, r * 0.18, 0, TAU); c.stroke();
      // Schnauzbart
      c.fillStyle = '#1a1010'; c.beginPath(); c.moveTo(0, r * 0.55);
      c.quadraticCurveTo(-r * 0.5, r * 0.4, -r * 0.95, r * 0.6); c.quadraticCurveTo(-r * 1.05, r * 0.4, -r * 0.85, r * 0.35); c.quadraticCurveTo(-r * 0.55, r * 0.62, 0, r * 0.66);
      c.quadraticCurveTo(r * 0.55, r * 0.62, r * 0.85, r * 0.35); c.quadraticCurveTo(r * 1.05, r * 0.4, r * 0.95, r * 0.6); c.quadraticCurveTo(r * 0.5, r * 0.4, 0, r * 0.55); c.fill();
      if (t.laughT > 0) { c.fillStyle = '#5a1010'; c.beginPath(); c.ellipse(0, r * 0.82, r * 0.22, r * 0.14 * (0.6 + 0.4 * Math.abs(Math.sin(this.time * 18))), 0, 0, TAU); c.fill(); }
      c.restore();
    }
    // Spielzeugflugzeug (fliegt über allem, Schatten am Boden)
    // Spieler-Helikopter: schwebt über allem, Schatten am Boden, Rotor mit Bewegungsunschärfe, Maus unter der Glaskuppel
    drawHeli(c, t) {
      const ts = this.ts * 1.3, tm = this.time || 0, col = t.paint === 'gold' ? '#d9a93a' : t.color;
      const bob = Math.sin(tm * 2.2 + (t.pIdx || 0)) * 0.035, lift = 0.46 + bob, x = t.x * this.ts, y = (t.y - lift) * this.ts;
      const tilt = Math.min(1, (t.moving || 0) / (t.speed || 2)); // beim Fliegen leicht nach vorn geneigt
      const rotA = tm * 31 + (t.pIdx || 0);
      // Schatten am Boden (wandert mit der Flughöhe)
      c.save(); c.translate(x + ts * 0.2, (t.y + 0.1) * this.ts + ts * 0.18); c.rotate(t.a); c.fillStyle = 'rgba(0,0,0,.3)';
      c.beginPath(); c.ellipse(0, 0, ts * 0.38, ts * 0.22, 0, 0, TAU); c.fill(); c.fillRect(-ts * 0.95, -ts * 0.05, ts * 0.65, ts * 0.1);
      c.fillStyle = 'rgba(0,0,0,.05)'; c.beginPath(); c.arc(0, 0, ts * 0.95, 0, TAU); c.fill();
      c.globalAlpha = 0.12; c.fillStyle = '#000'; for (let k = 0; k < 2; k++) { c.save(); c.rotate(rotA + k * Math.PI); c.fillRect(0, -ts * 0.035, ts * 0.95, ts * 0.07); c.restore(); }
      c.restore();
      c.save(); c.translate(x, y); c.rotate(t.a); c.scale(1 + tilt * 0.03, 1);
      // Kufen
      c.strokeStyle = '#2c2f36'; c.lineWidth = ts * 0.045; c.lineCap = 'round';
      for (const k of [-1, 1]) { c.beginPath(); c.moveTo(-ts * 0.34, k * ts * 0.25); c.lineTo(ts * 0.34, k * ts * 0.25); c.quadraticCurveTo(ts * 0.42, k * ts * 0.25, ts * 0.44, k * ts * 0.21); c.stroke();
        c.lineWidth = ts * 0.03; for (const sx of [-0.17, 0.17]) { c.beginPath(); c.moveTo(sx * ts, k * ts * 0.25); c.lineTo(sx * ts, k * ts * 0.14); c.stroke(); } c.lineWidth = ts * 0.045; }
      c.restore();
      // MG unter der Nase, folgt dem Zielen
      c.save(); c.translate(x + Math.cos(t.a) * ts * 0.36, y + Math.sin(t.a) * ts * 0.36 + ts * 0.05); c.rotate(t.ta);
      const rec = (t.recoil || 0) * ts * 0.05;
      c.fillStyle = '#3a3d45'; c.beginPath(); c.arc(0, 0, ts * 0.07, 0, TAU); c.fill();
      c.fillStyle = '#23252b'; for (const k of [-1, 1]) c.fillRect(ts * 0.02 - rec, k * ts * 0.03 - ts * 0.014, ts * 0.36, ts * 0.03);
      if ((t.recoil || 0) > 0.3) { c.fillStyle = 'rgba(255,220,120,.9)'; c.beginPath(); c.moveTo(ts * 0.38, 0); c.lineTo(ts * 0.56, -ts * 0.07); c.lineTo(ts * 0.5, 0); c.lineTo(ts * 0.56, ts * 0.07); c.closePath(); c.fill(); }
      c.restore();
      c.save(); c.translate(x, y); c.rotate(t.a); c.scale(1 + tilt * 0.03, 1);
      // Heckausleger mit Leitwerk und Heckrotor
      const bg = c.createLinearGradient(0, -ts * 0.07, 0, ts * 0.07); bg.addColorStop(0, shade(col, 0.25)); bg.addColorStop(1, shade(col, -0.35));
      c.fillStyle = bg; c.beginPath(); c.moveTo(-ts * 0.2, -ts * 0.08); c.lineTo(-ts * 0.9, -ts * 0.035); c.lineTo(-ts * 0.9, ts * 0.035); c.lineTo(-ts * 0.2, ts * 0.08); c.closePath(); c.fill();
      c.fillStyle = shade(col, -0.3); rrect(c, -ts * 0.96, -ts * 0.16, ts * 0.12, ts * 0.32, ts * 0.04); c.fill();
      c.fillStyle = '#ffd34d'; c.fillRect(-ts * 0.94, -ts * 0.16, ts * 0.08, ts * 0.04);
      c.save(); c.translate(-ts * 0.9, ts * 0.19); c.scale(Math.sin(tm * 70), 1); c.fillStyle = 'rgba(40,40,46,.75)'; c.fillRect(-ts * 0.13, -ts * 0.02, ts * 0.26, ts * 0.04); c.restore();
      c.fillStyle = 'rgba(80,80,90,.25)'; c.beginPath(); c.arc(-ts * 0.9, ts * 0.19, ts * 0.13, 0, TAU); c.fill();
      // Rumpf (Tropfenform)
      const g = c.createRadialGradient(-ts * 0.06, -ts * 0.1, ts * 0.04, 0, 0, ts * 0.42); g.addColorStop(0, shade(col, 0.45)); g.addColorStop(0.55, col); g.addColorStop(1, shade(col, -0.45));
      c.fillStyle = g; c.beginPath(); c.moveTo(ts * 0.44, 0); c.bezierCurveTo(ts * 0.44, -ts * 0.3, -ts * 0.06, -ts * 0.32, -ts * 0.32, -ts * 0.13); c.lineTo(-ts * 0.32, ts * 0.13); c.bezierCurveTo(-ts * 0.06, ts * 0.32, ts * 0.44, ts * 0.3, ts * 0.44, 0); c.fill();
      if (t.paint && t.paint !== 'gold') this.drawPaint(c, t.paint, ts * 0.66, ts * 0.5, ts, () => { c.beginPath(); c.ellipse(-ts * 0.02, 0, ts * 0.3, ts * 0.2, 0, 0, TAU); });
      c.strokeStyle = shade(col, -0.55); c.lineWidth = Math.max(1, ts * 0.022); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(-ts * 0.24, -ts * 0.2, ts * 0.05, ts * 0.4); // Zierstreifen
      c.fillStyle = shade(col, -0.35); for (const k of [-1, 1]) { rrect(c, -ts * 0.2, k * ts * 0.19 - ts * 0.04, ts * 0.2, ts * 0.08, ts * 0.03); c.fill(); } // Triebwerke
      c.restore();
      // Maus im Cockpit (vorn unter der Kuppel)
      const mx = t.x + Math.cos(t.a) * 0.24, my = t.y - lift + Math.sin(t.a) * 0.24;
      this.drawMouse(c, { x: mx, y: my, ta: t.a, color: col, pIdx: t.pIdx, hat: t.hat }, 1, 1.25);
      c.save(); c.translate(x, y); c.rotate(t.a);
      // Glaskuppel
      const gg = c.createRadialGradient(ts * 0.17, -ts * 0.07, ts * 0.01, ts * 0.22, 0, ts * 0.22); gg.addColorStop(0, 'rgba(255,255,255,.55)'); gg.addColorStop(0.5, 'rgba(160,215,255,.22)'); gg.addColorStop(1, 'rgba(90,150,210,.38)');
      c.fillStyle = gg; c.beginPath(); c.ellipse(ts * 0.22, 0, ts * 0.21, ts * 0.2, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(30,50,70,.55)'; c.lineWidth = Math.max(1, ts * 0.016); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.ellipse(ts * 0.27, -ts * 0.1, ts * 0.08, ts * 0.028, -0.4, 0, TAU); c.fill();
      c.restore();
      // Hauptrotor: Unschärfescheibe, zwei Blätter mit Nachzieh-Schatten, Nabe
      c.save(); c.translate(x - Math.cos(t.a) * ts * 0.1, y - Math.sin(t.a) * ts * 0.1 - ts * 0.04); // Rotormast hinter dem Cockpit
      const rg = c.createRadialGradient(0, 0, ts * 0.1, 0, 0, ts * 0.98); rg.addColorStop(0, 'rgba(220,225,235,.06)'); rg.addColorStop(0.75, 'rgba(220,225,235,.16)'); rg.addColorStop(0.92, 'rgba(60,64,74,.22)'); rg.addColorStop(1, 'rgba(40,40,50,0)');
      c.fillStyle = rg; c.beginPath(); c.arc(0, 0, ts * 0.98, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = ts * 0.02; c.beginPath(); c.arc(0, 0, ts * 0.92, 0, TAU); c.stroke();
      for (let gh = 3; gh >= 0; gh--) {
        c.globalAlpha = gh ? 0.1 : 0.72;
        for (let k = 0; k < 2; k++) {
          c.save(); c.rotate(rotA + k * Math.PI - gh * 0.16);
          c.fillStyle = '#3d414b'; rrect(c, ts * 0.05, -ts * 0.04, ts * 0.9, ts * 0.08, ts * 0.03); c.fill(); if (!gh) { c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(ts * 0.08, -ts * 0.04, ts * 0.8, ts * 0.02); }
          if (!gh) { c.fillStyle = '#ffd34d'; c.fillRect(ts * 0.84, -ts * 0.035, ts * 0.1, ts * 0.07); }
          c.restore();
        }
      }
      c.globalAlpha = 1; c.fillStyle = '#4a4d57'; c.beginPath(); c.arc(0, 0, ts * 0.07, 0, TAU); c.fill(); c.fillStyle = '#c9ccd4'; c.beginPath(); c.arc(-ts * 0.015, -ts * 0.015, ts * 0.025, 0, TAU); c.fill();
      c.restore();
      if (t.hurt > 0) { c.save(); c.globalAlpha = t.hurt * 0.6; c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, ts * 0.45, 0, TAU); c.fill(); c.restore(); }
      if (t.guardT > 0) { c.save(); c.strokeStyle = 'rgba(200,240,255,.85)'; c.lineWidth = ts * 0.05; c.beginPath(); c.arc(x, y, ts * 0.7, 0, TAU); c.stroke(); c.restore(); }
      if (t.maxHp > 1) { const w = ts * 0.7, x0 = x - w / 2, y0 = y - ts * 0.62; c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(x0, y0, w, ts * 0.08); c.fillStyle = '#f2c14e'; c.fillRect(x0, y0, w * t.hp / t.maxHp, ts * 0.08); }
      if (t.shield) { c.save(); c.strokeStyle = 'rgba(160,220,255,.7)'; c.lineWidth = ts * 0.05; c.beginPath(); c.arc(x, y, ts * 0.55, 0, TAU); c.stroke(); c.restore(); }
      c.fillStyle = t.color; c.font = '800 ' + Math.round(ts * 0.3) + 'px -apple-system, system-ui, sans-serif'; c.textAlign = 'center';
      c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = ts * 0.08; c.lineJoin = 'round'; const lbl = 'P' + (t.pIdx + 1);
      c.strokeText(lbl, x, y - ts * 0.72); c.fillText(lbl, x, y - ts * 0.72);
    }
    drawPlane(c, t) {
      const ts = this.ts, x = t.x * ts, y = t.y * ts, lift = ts * 0.55;
      c.save(); c.fillStyle = 'rgba(0,0,0,.25)'; c.translate(x + ts * 0.3, y + ts * 0.35); c.rotate(t.a); c.scale(0.9, 0.9);
      c.fillRect(-ts * 0.38, -ts * 0.07, ts * 0.76, ts * 0.14); c.fillRect(-ts * 0.08, -ts * 0.45, ts * 0.2, ts * 0.9); c.restore();
      c.save(); c.translate(x, y - lift * 0.15); c.rotate(t.a);
      const col = t.color, acc = t.T.accent;
      c.fillStyle = shade(acc, -0.1); rrect(c, -ts * 0.1, -ts * 0.48, ts * 0.24, ts * 0.96, ts * 0.06); c.fill(); // Flügel
      c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-ts * 0.08, -ts * 0.46, ts * 0.05, ts * 0.92);
      c.fillStyle = acc; c.beginPath(); c.arc(0.02 * ts, -ts * 0.36, ts * 0.05, 0, TAU); c.arc(0.02 * ts, ts * 0.36, ts * 0.05, 0, TAU); c.fill();
      const g = c.createLinearGradient(0, -ts * 0.1, 0, ts * 0.1); g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, col); g.addColorStop(1, shade(col, -0.35));
      c.fillStyle = g; rrect(c, -ts * 0.42, -ts * 0.09, ts * 0.78, ts * 0.18, ts * 0.09); c.fill(); // Rumpf
      c.fillStyle = shade(acc, -0.1); c.beginPath(); c.moveTo(-ts * 0.42, 0); c.lineTo(-ts * 0.32, -ts * 0.2); c.lineTo(-ts * 0.26, -ts * 0.2); c.lineTo(-ts * 0.3, 0); c.lineTo(-ts * 0.26, ts * 0.2); c.lineTo(-ts * 0.32, ts * 0.2); c.closePath(); c.fill();
      c.fillStyle = '#5fb8ff'; c.beginPath(); c.ellipse(ts * 0.12, 0, ts * 0.08, ts * 0.06, 0, 0, TAU); c.fill();
      c.fillStyle = '#3a3a3a'; c.beginPath(); c.arc(ts * 0.37, 0, ts * 0.04, 0, TAU); c.fill();
      c.save(); c.translate(ts * 0.39, 0); c.scale(1, Math.sin(this.time * 60)); c.fillStyle = 'rgba(60,60,60,.6)'; c.fillRect(-ts * 0.015, -ts * 0.2, ts * 0.03, ts * 0.4); c.restore();
      c.restore();
      if (t.hurt > 0 || t.stunT > 0) { c.save(); c.globalAlpha = 0.5; c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, ts * 0.4, 0, TAU); c.fill(); c.restore(); }
    }
    // Bombe im Bogenflug: Schatten wandert, Landeplatz pulsiert rot (EMP blau)
    // Mörsergranate des Spielers: Zielkreis am Boden, Schatten, dicke Granate mit Leitwerk, Rauchfahne
    drawMortarShell(c, s, k, gx, gy, hgt) {
      const ts = this.ts, R = s.r * ts, x1 = s.x * ts, y1 = s.y * ts, pulse = 0.5 + 0.5 * Math.sin(this.time * (10 + 18 * k));
      c.save();
      c.fillStyle = 'rgba(255,150,40,' + (0.08 + 0.2 * k) + ')'; c.beginPath(); c.arc(x1, y1, R, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(255,200,90,' + (0.5 + 0.45 * pulse) + ')'; c.lineWidth = ts * 0.07; c.setLineDash([ts * 0.42, ts * 0.2]); c.lineDashOffset = this.time * ts * 1.5;
      c.beginPath(); c.arc(x1, y1, R * 0.94, 0, TAU); c.stroke(); c.setLineDash([]);
      c.lineWidth = ts * 0.05; c.beginPath(); c.arc(x1, y1, R * (1 - k), 0, TAU); c.stroke();
      const sh = 1 - Math.min(1, hgt / 6);
      c.fillStyle = 'rgba(0,0,0,' + (0.16 + 0.2 * sh) + ')'; c.beginPath(); c.ellipse(gx * ts, gy * ts, ts * (0.16 + 0.16 * sh), ts * (0.09 + 0.08 * sh), 0, 0, TAU); c.fill();
      // Flugrichtung auf dem Bild: Ableitung der Bahn (inkl. Höhe)
      const dk = 0.02, k2 = Math.min(1, k + dk), d = Math.hypot(s.x - s.x0, s.y - s.y0), h2 = 4 * k2 * (1 - k2) * (0.9 + d * 0.3);
      const bx = gx * ts, by = (gy - hgt) * ts, nx = (s.x0 + (s.x - s.x0) * k2) * ts, ny = (s.y0 + (s.y - s.y0) * k2 - h2) * ts;
      const ang = k >= 1 ? Math.PI / 2 : Math.atan2(ny - by, nx - bx), sc = ts * (0.2 + Math.min(0.14, hgt * 0.03));
      if (this.chance(0.8)) this.parts.push({ x: gx, y: gy - hgt, vx: (Math.random() - 0.5) * 0.3, vy: (Math.random() - 0.5) * 0.3, life: 0.55, t: 0, size: 0.1, color: 'rgba(225,220,210,.5)', drag: 1, grow: 0.5, kind: 'dot' });
      c.translate(bx, by); c.rotate(ang);
      c.fillStyle = 'rgba(255,190,90,.9)'; c.beginPath(); c.moveTo(-sc * 1.3, 0); c.lineTo(-sc * (2 + 0.5 * pulse), -sc * 0.28); c.lineTo(-sc * (2.5 + 0.7 * pulse), 0); c.lineTo(-sc * (2 + 0.5 * pulse), sc * 0.28); c.closePath(); c.fill(); // Treibflamme
      c.fillStyle = '#3b4148'; for (const q of [-1, 1]) { c.beginPath(); c.moveTo(-sc * 0.7, 0); c.lineTo(-sc * 1.5, q * sc * 0.75); c.lineTo(-sc * 1.25, 0); c.closePath(); c.fill(); } // Leitwerk
      const bg = c.createLinearGradient(0, -sc * 0.55, 0, sc * 0.55); bg.addColorStop(0, '#9aa3ad'); bg.addColorStop(0.45, '#5d6670'); bg.addColorStop(1, '#2c3238');
      c.fillStyle = bg; c.beginPath(); c.moveTo(-sc * 1.25, -sc * 0.22); c.quadraticCurveTo(-sc * 0.4, -sc * 0.62, sc * 0.5, -sc * 0.5); c.quadraticCurveTo(sc * 1.35, -sc * 0.3, sc * 1.5, 0); c.quadraticCurveTo(sc * 1.35, sc * 0.3, sc * 0.5, sc * 0.5); c.quadraticCurveTo(-sc * 0.4, sc * 0.62, -sc * 1.25, sc * 0.22); c.closePath(); c.fill();
      c.fillStyle = '#ffc857'; c.fillRect(sc * 0.25, -sc * 0.52, sc * 0.2, sc * 1.04); // Farbring
      c.fillStyle = '#d94a2e'; c.beginPath(); c.moveTo(sc * 1.05, -sc * 0.3); c.quadraticCurveTo(sc * 1.45, -sc * 0.2, sc * 1.5, 0); c.quadraticCurveTo(sc * 1.45, sc * 0.2, sc * 1.05, sc * 0.3); c.closePath(); c.fill(); // Zünderkappe
      c.restore();
      this.frameLight(gx, gy - hgt, 1.2, '#ffb45a', 0.3);
    }
    drawShell(c, s) {
      const ts = this.ts, k = Math.min(1, s.t / s.T), emp = s.kind === 'emp', net = s.kind === 'net', mort = s.kind === 'mortar';
      const gx = s.x0 + (s.x - s.x0) * k, gy = s.y0 + (s.y - s.y0) * k, d = Math.hypot(s.x - s.x0, s.y - s.y0), hgt = 4 * k * (1 - k) * (mort ? 0.9 + d * 0.3 : 0.6 + d * 0.18);
      const col = emp ? '80,200,255' : net ? '235,200,110' : mort ? '255,170,50' : '255,60,48', R = s.r * ts;
      if (mort) { this.drawMortarShell(c, s, k, gx, gy, hgt); return; }
      c.save();
      c.fillStyle = 'rgba(' + col + ',' + (0.1 + 0.22 * k) + ')'; c.beginPath(); c.arc(s.x * ts, s.y * ts, R, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(' + col + ',' + (0.55 + 0.4 * Math.sin(this.time * 14)) + ')'; c.lineWidth = ts * 0.06;
      c.beginPath(); c.arc(s.x * ts, s.y * ts, R, 0, TAU); c.stroke();
      c.lineWidth = ts * 0.04; c.beginPath(); c.arc(s.x * ts, s.y * ts, R * (1 - k), 0, TAU); c.stroke();
      c.beginPath(); c.moveTo(s.x * ts - R * 0.35, s.y * ts); c.lineTo(s.x * ts + R * 0.35, s.y * ts); c.moveTo(s.x * ts, s.y * ts - R * 0.35); c.lineTo(s.x * ts, s.y * ts + R * 0.35); c.stroke();
      c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(gx * ts, gy * ts, ts * 0.14, ts * 0.08, 0, 0, TAU); c.fill();
      const bx = gx * ts, by = (gy - hgt) * ts, r = ts * (emp ? 0.14 : 0.16) * (1 + hgt * 0.12);
      if (net) { // zusammengeknülltes Netz, entfaltet sich im Flug
        const nr = r * (1.2 + k * 1.6); c.translate(bx, by); c.rotate(this.time * 6);
        c.fillStyle = 'rgba(120,90,50,.25)'; c.beginPath(); c.arc(0, 0, nr, 0, TAU); c.fill();
        c.strokeStyle = '#c9a868'; c.lineWidth = Math.max(1, ts * 0.025);
        for (let q = -2; q <= 2; q++) { c.beginPath(); c.moveTo(q * nr * 0.38, -nr); c.lineTo(q * nr * 0.38, nr); c.moveTo(-nr, q * nr * 0.38); c.lineTo(nr, q * nr * 0.38); c.stroke(); }
        c.strokeStyle = '#6a4a2a'; c.lineWidth = ts * 0.04; c.beginPath(); c.arc(0, 0, nr, 0, TAU); c.stroke();
        for (let q = 0; q < 4; q++) { const a = q * TAU / 4; c.fillStyle = '#5a5a60'; c.beginPath(); c.arc(Math.cos(a) * nr, Math.sin(a) * nr, ts * 0.05, 0, TAU); c.fill(); }
        c.restore(); return;
      }
      const g = c.createRadialGradient(bx - r * 0.35, by - r * 0.35, r * 0.1, bx, by, r);
      if (emp) { g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#6fd6ff'); g.addColorStop(1, '#1a6fa8'); } else { g.addColorStop(0, '#77777c'); g.addColorStop(1, '#151518'); }
      c.fillStyle = g; c.beginPath(); c.arc(bx, by, r, 0, TAU); c.fill();
      if (!emp) { c.fillStyle = Math.sin(this.time * 30) > 0 ? '#ffd34d' : '#ff6b3d'; c.beginPath(); c.arc(bx + r * 0.6, by - r * 0.7, r * 0.25, 0, TAU); c.fill(); }
      c.restore();
    }
    drawMine(c, m, time) {
      const ts = this.ts;
      if (m.bomb) { // fallende Bombe: Schatten wächst, Zielkreis blinkt
        const k = Math.max(0, Math.min(1, 1 - m.trig / 0.75)), x = m.x * ts, y = m.y * ts, hgt = (1 - k) * (1 - k) * 0.46 * ts;
        c.strokeStyle = 'rgba(255,60,48,' + (0.4 + 0.4 * Math.sin(time * 30)) + ')'; c.lineWidth = ts * 0.04; c.beginPath(); c.arc(x, y, ts * 1.6 * (0.4 + 0.6 * k), 0, TAU); c.stroke();
        c.fillStyle = 'rgba(0,0,0,' + (0.15 + 0.25 * k) + ')'; c.beginPath(); c.ellipse(x, y, ts * 0.16 * (0.5 + 0.5 * k), ts * 0.09 * (0.5 + 0.5 * k), 0, 0, TAU); c.fill();
        c.save(); c.translate(x, y - hgt); c.scale(0.75 + 0.25 * k, 0.75 + 0.25 * k);
        c.fillStyle = '#2c2f36'; c.beginPath(); c.ellipse(0, 0, ts * 0.11, ts * 0.15, 0, 0, TAU); c.fill(); c.fillStyle = '#e5484d'; c.fillRect(-ts * 0.11, -ts * 0.19, ts * 0.22, ts * 0.06);
        c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(-ts * 0.04, -ts * 0.05, ts * 0.03, ts * 0.06, 0, 0, TAU); c.fill(); c.restore();
        return;
      }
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
      if (b.mg) { // Leuchtspur-Kugel
        c.strokeStyle = 'rgba(255,230,150,.45)'; c.lineWidth = ts * 0.06; c.lineCap = 'round'; c.beginPath(); c.moveTo(-ts * 0.32, 0); c.lineTo(0, 0); c.stroke();
        c.fillStyle = '#16120e'; rrect(c, -ts * 0.09, -ts * 0.04, ts * 0.18, ts * 0.08, ts * 0.04); c.fill();
        c.fillStyle = '#ffe9a8'; rrect(c, -ts * 0.07, -ts * 0.024, ts * 0.14, ts * 0.048, ts * 0.024); c.fill();
        c.restore(); return;
      }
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
    // Mörser-Zielhilfe: hoher Bogen vom Panzer zum Zielkreis, der Kreis zeigt die Wucht der Granate
    drawMortarAim(c, al) {
      const ts = this.ts, x0 = al.x * ts, y0 = al.y * ts, x1 = al.tx * ts, y1 = al.ty * ts, R = al.r * ts, d = Math.hypot(al.tx - al.x, al.ty - al.y);
      const lift = (0.9 + d * 0.3) * ts, pulse = 0.5 + 0.5 * Math.sin(this.time * 9);
      c.save();
      c.lineCap = 'round'; c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = ts * 0.12; c.setLineDash([ts * 0.16, ts * 0.2]); c.lineDashOffset = -this.time * ts * 2.4;
      c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 - lift, x1, y1); c.stroke();
      c.strokeStyle = '#ffd36b'; c.lineWidth = ts * 0.07; c.globalAlpha = 0.9;
      c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 - lift, x1, y1); c.stroke();
      c.setLineDash([]); c.globalAlpha = 1;
      const g = c.createRadialGradient(x1, y1, R * 0.15, x1, y1, R);
      g.addColorStop(0, 'rgba(255,190,70,' + (0.1 + 0.08 * pulse) + ')'); g.addColorStop(0.8, 'rgba(255,120,40,' + (0.2 + 0.1 * pulse) + ')'); g.addColorStop(1, 'rgba(255,90,30,0)');
      c.fillStyle = g; c.beginPath(); c.arc(x1, y1, R, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = ts * 0.13; c.beginPath(); c.arc(x1, y1, R * 0.94, 0, TAU); c.stroke();
      c.strokeStyle = al.color || '#ffd36b'; c.lineWidth = ts * 0.07; c.setLineDash([ts * 0.42, ts * 0.2]); c.lineDashOffset = this.time * ts * 1.5;
      c.beginPath(); c.arc(x1, y1, R * 0.94, 0, TAU); c.stroke(); c.setLineDash([]);
      c.strokeStyle = '#fff3c4'; c.lineWidth = ts * 0.05;
      for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + this.time * 0.8; c.beginPath(); c.moveTo(x1 + Math.cos(a) * R * 0.2, y1 + Math.sin(a) * R * 0.2); c.lineTo(x1 + Math.cos(a) * R * 0.5, y1 + Math.sin(a) * R * 0.5); c.stroke(); }
      c.fillStyle = '#fff3c4'; c.beginPath(); c.arc(x1, y1, ts * 0.06, 0, TAU); c.fill();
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
      W = G.W || W; H = G.H || H;
      this.time = (this.time || 0) + dt;
      this.fw = Math.min(2.5, dt * 60);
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
      for (const b of G.bullets) if (this.chance(b.rocket ? 0.9 : 0.35)) this.parts.push({ x: b.x - b.vx * 0.02, y: b.y - b.vy * 0.02, vx: 0, vy: 0, life: b.rocket ? 0.6 : 0.4, t: 0, size: b.rocket ? 0.08 : 0.05, color: b.rocket ? 'rgba(230,230,230,.6)' : 'rgba(255,255,255,.45)', drag: 0, grow: 0.25, kind: 'dot' });

      c.setTransform(1, 0, 0, 1, 0, 0);
      if (this.back && this.back.width === this.cv.width && this.back.height === this.cv.height) c.drawImage(this.back, 0, 0); else c.clearRect(0, 0, this.cv.width, this.cv.height);
      let sx = 0, sy = 0;
      if (this.shake > 0) { this.shake -= dt; const m = this.shake * ts * 0.35; sx = (Math.random() - 0.5) * m; sy = (Math.random() - 0.5) * m; }
      c.translate(this.ox + sx, this.oy + sy);
      // Rahmen
      const fr = ts * 0.3;
      c.fillStyle = 'rgba(0,0,0,.35)'; rrect(c, -fr + ts * 0.1, -fr + ts * 0.13, W * ts + fr * 2, H * ts + fr * 2, ts * 0.2); c.fill();
      const fg = c.createLinearGradient(0, -fr, 0, H * ts + fr);
      fg.addColorStop(0, th.frameLight); fg.addColorStop(1, th.frameDark);
      c.fillStyle = fg; rrect(c, -fr, -fr, W * ts + fr * 2, H * ts + fr * 2, ts * 0.2); c.fill();
      c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = Math.max(1, ts * 0.02);
      for (let i = 1; i < 3; i++) { c.strokeRect(-fr * i / 3, -fr * i / 3, W * ts + fr * 2 * i / 3, H * ts + fr * 2 * i / 3); }
      if (G.doorsOpen) for (const i of G.doors) { // offene Tür: Der Rahmen hat dort eine Lücke, ein heller Weg führt nach draußen
        const x = i % W, y = (i / W) | 0, dx = x === 0 ? -1 : x === W - 1 ? 1 : 0, dy = dx ? 0 : y === 0 ? -1 : y === H - 1 ? 1 : 0; if (!dx && !dy) continue;
        const far = Math.max(this.cv.width, this.cv.height), px = dx < 0 ? -far : dx > 0 ? W * ts : x * ts, py = dy < 0 ? -far : dy > 0 ? H * ts : y * ts, pw = dx ? far : ts, ph = dy ? far : ts;
        const g = dx ? c.createLinearGradient(dx < 0 ? 0 : W * ts, 0, dx < 0 ? -ts * 2.4 : W * ts + ts * 2.4, 0) : c.createLinearGradient(0, dy < 0 ? 0 : H * ts, 0, dy < 0 ? -ts * 2.4 : H * ts + ts * 2.4);
        g.addColorStop(0, th.floor); g.addColorStop(1, shade(th.floor, -0.42)); c.fillStyle = g; c.fillRect(px, py, pw, ph);
        
        const nb = (k) => G.doors.includes ? G.doors.includes(k) : G.doors.has(k); c.fillStyle = th.frameDark;
        if (dx) { const fx = dx < 0 ? -fr : W * ts; if (!nb(i - W)) { rrect(c, fx, y * ts - ts * 0.1, fr, ts * 0.1, ts * 0.04); c.fill(); } if (!nb(i + W)) { rrect(c, fx, (y + 1) * ts, fr, ts * 0.1, ts * 0.04); c.fill(); } }
        else { const fy = dy < 0 ? -fr : H * ts; if (!nb(i - 1)) { rrect(c, x * ts - ts * 0.1, fy, ts * 0.1, fr, ts * 0.04); c.fill(); } if (!nb(i + 1)) { rrect(c, (x + 1) * ts, fy, ts * 0.1, fr, ts * 0.04); c.fill(); } }
      }
      c.drawImage(this.floor, 0, 0);
      c.drawImage(this.decal, 0, 0);
      // Innenschatten am Rahmen
      c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(0, 0, W * ts, ts * 0.12); c.fillRect(0, 0, ts * 0.1, H * ts);
      // Ziellinien der Spieler
      // Wasser glitzert
      this.drawWaterFx(c);
      this.drawFloorFx(c);
      if (aims) for (const al of aims) {
        if (al && al.missile) { this.drawMissileAim(c, al); continue; }
        if (al && al.mortar) { this.drawMortarAim(c, al); continue; }
        if (!al || al.pts.length < 2) continue;
        // Punkte mit dunklem Rand: so bleibt die Linie auch auf Schnee oder hellem Boden (und bei weißen Panzern) gut sichtbar
        c.save(); c.lineCap = 'round';
        const path = () => { c.beginPath(); c.moveTo(al.pts[0][0] * ts, al.pts[0][1] * ts); for (let i = 1; i < al.pts.length; i++) c.lineTo(al.pts[i][0] * ts, al.pts[i][1] * ts); };
        const a0 = al.strong ? 1 : 0.8;
        c.setLineDash([ts * 0.02, ts * 0.22]); c.lineDashOffset = -this.time * ts * 1.2;
        c.globalAlpha = 0.8 * a0; c.strokeStyle = 'rgba(15,20,30,.85)'; c.lineWidth = ts * 0.16; path(); c.stroke();
        c.globalAlpha = a0; c.strokeStyle = al.color; c.lineWidth = ts * 0.09; path(); c.stroke();
        const e = al.pts[al.pts.length - 1];
        c.setLineDash([]);
        c.globalAlpha = 0.8 * a0; c.strokeStyle = 'rgba(15,20,30,.85)'; c.lineWidth = ts * 0.1;
        c.beginPath(); c.arc(e[0] * ts, e[1] * ts, ts * 0.15, 0, TAU); c.stroke();
        c.globalAlpha = 0.9 * a0; c.strokeStyle = al.color; c.lineWidth = ts * 0.05;
        c.beginPath(); c.arc(e[0] * ts, e[1] * ts, ts * 0.15, 0, TAU); c.stroke();
        c.restore();
      }
      this.drawPools(c, G, dt);
      for (const m of G.mines) this.drawMine(c, m, this.time);
      // Wracks, die wiederbelebt werden können
      for (const p of G.players) {
        if (!p.down || (p.tank && p.tank.alive)) continue;
        const x = p.down.x * ts, y = p.down.y * ts, pulse = 0.5 + 0.5 * Math.sin(this.time * 5);
        // verkohltes Wrack, das dampft
        this.drawTank(c, { x: p.down.x, y: p.down.y, a: p.down.a, ta: p.down.a + 0.5, color: '#2b2724', r: TANK_R, odo: 0 }, 1);
        c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.25 + 0.2 * Math.sin(this.time * 7); c.fillStyle = '#ff6a2b';
        c.beginPath(); c.arc(x - ts * 0.08, y + ts * 0.05, ts * 0.07, 0, TAU); c.arc(x + ts * 0.15, y - ts * 0.1, ts * 0.05, 0, TAU); c.fill(); c.restore();
        if (this.chance(0.35)) this.parts.push({ x: p.down.x + (Math.random() - 0.5) * 0.4, y: p.down.y + (Math.random() - 0.5) * 0.3, vx: 0.15, vy: -0.5, life: 1.6, t: 0, size: 0.14, color: Math.random() < 0.5 ? 'rgba(90,90,95,.45)' : 'rgba(210,210,215,.35)', drag: 0.4, grow: 0.9, kind: 'dot' });
        // Werkzeugarm des Helfers mit Funken
        const hp = p.reviveP > 0 && G.players[p.reviver], ht = hp && hp.tank;
        if (ht && ht.alive && Math.hypot(ht.x - p.down.x, ht.y - p.down.y) < E.REVIVE_R + 0.2) {
          const ax = ht.x * ts, ay = ht.y * ts, dx = x - ax, dy = y - ay, dd = Math.hypot(dx, dy), ux = dx / dd, uy = dy / dd;
          const jx = ax + dx * 0.5 - uy * ts * 0.25 * Math.sin(this.time * 4), jy = ay + dy * 0.5 + ux * ts * 0.25 * Math.sin(this.time * 4);
          const tx = x - ux * ts * 0.18, ty = y - uy * ts * 0.18;
          c.save(); c.lineCap = 'round';
          c.strokeStyle = '#3a3d46'; c.lineWidth = ts * 0.14; c.beginPath(); c.moveTo(ax, ay); c.lineTo(jx, jy); c.lineTo(tx, ty); c.stroke();
          c.strokeStyle = '#c9ced8'; c.lineWidth = ts * 0.08; c.beginPath(); c.moveTo(ax, ay); c.lineTo(jx, jy); c.lineTo(tx, ty); c.stroke();
          c.fillStyle = '#f2c14e'; c.beginPath(); c.arc(jx, jy, ts * 0.07, 0, TAU); c.fill();
          c.fillStyle = '#e5484d'; c.beginPath(); c.arc(tx, ty, ts * 0.06, 0, TAU); c.fill();
          c.restore();
          for (let k = 0; k < 2; k++) if (this.chance(1)) this.parts.push({ x: tx / ts, y: ty / ts, vx: (Math.random() - 0.5) * 4, vy: (Math.random() - 0.5) * 4 - 1, life: 0.35, t: 0, size: 0.035, color: Math.random() < 0.5 ? '#fff6b0' : '#ffb347', drag: 1, grow: 0, kind: 'dot' });
          this.frameLight(tx / ts, ty / ts, 1.2, '#ffd9a0', 0.8);
        }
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
      this.drawGondolas(c, G);
      if (G.lanterns && G.lanterns.length) this.drawLanterns(c, G);
      this.drawCheese(c, G);
      this.drawGuardCones(c, G);
      // Panzer (von oben nach unten sortiert)
      const tanks = G.tanks.filter((t) => t.alive && !(t.T && t.T.fly) && !t.heli).sort((a, b) => a.y - b.y);
      for (const t of tanks) {
        let alpha = 1;
        if (t.T && t.T.invisible) {
          const start = Math.max(0, 1 - Math.max(0, G.time - 1.5) / 1.2);
          alpha = Math.max(start, G.opts.difficulty === 'leicht' ? 0.16 : 0.05);
        }
        if (t.team === 'p') {
          const p = G.players[t.pIdx], bf = p && p.buffs;
          const auraCol = bf && (bf.rapid > 0 ? '#ffd34d' : bf.rubber > 0 ? '#5fdc7a' : bf.turbo > 0 ? '#6fd6ff' : null);
          if (auraCol) { c.save(); c.globalAlpha = 0.35 + 0.15 * Math.sin(this.time * 8); c.fillStyle = auraCol; c.beginPath(); c.arc(t.x * ts, t.y * ts, ts * 0.58, 0, TAU); c.fill(); c.restore(); if (bf.turbo > 0 && t.moving > 0.5 && this.chance(0.5)) this.parts.push({ x: t.x - Math.cos(t.a) * 0.4, y: t.y - Math.sin(t.a) * 0.4, vx: 0, vy: 0, life: 0.4, t: 0, size: 0.07, color: 'rgba(160,230,255,.8)', drag: 0, grow: 0.3, kind: 'dot' }); }
        }
        if (t.team === 'p' && G.players[t.pIdx] && G.players[t.pIdx].boostT > 0) { // Boost: Nachbrenner am Heck, Funken, Fahrtstreifen
          const k = Math.min(1, G.players[t.pIdx].boostT / 0.4), bx = t.x - Math.cos(t.a) * 0.42, by = t.y - Math.sin(t.a) * 0.42, fl = (0.55 + 0.25 * Math.sin(this.time * 47) + 0.12 * Math.sin(this.time * 91)) * k;
          c.save(); c.translate(bx * ts, by * ts); c.rotate(t.a + Math.PI); c.globalCompositeOperation = 'lighter';
          if (t.moving > 0.5) for (const sy of [-0.36, 0.36]) { const lg = c.createLinearGradient(0, 0, 2.1 * ts, 0); lg.addColorStop(0, 'rgba(255,240,210,' + 0.5 * k + ')'); lg.addColorStop(1, 'rgba(255,240,210,0)'); c.fillStyle = lg; c.fillRect(-0.3 * ts, (sy - 0.035) * ts, 2.4 * ts, 0.07 * ts); } // Fahrtstreifen
          for (const [w, l, col] of [[0.3, 1.7, 'rgba(255,120,30,.7)'], [0.2, 1.25, 'rgba(255,215,110,.85)'], [0.1, 0.8, 'rgba(200,238,255,.95)']]) { c.fillStyle = col; c.beginPath(); c.moveTo(0, -w * ts); c.quadraticCurveTo(l * fl * ts * 0.6, -w * ts * 0.6, l * fl * ts, 0); c.quadraticCurveTo(l * fl * ts * 0.6, w * ts * 0.6, 0, w * ts); c.closePath(); c.fill(); }
          c.restore();
          this.frameLight(bx, by, 2.2, '#ffb45a', 0.6 * k);
          if (t.moving > 0.5) { if (this.chance(0.7)) this.parts.push({ x: bx + (Math.random() - 0.5) * 0.2, y: by + (Math.random() - 0.5) * 0.2, vx: -Math.cos(t.a) * 2.5 + (Math.random() - 0.5), vy: -Math.sin(t.a) * 2.5 + (Math.random() - 0.5), life: 0.35, t: 0, size: 0.06, color: Math.random() < 0.5 ? '#ffd27a' : '#ff8a3d', drag: 2, grow: 0, kind: 'dot' });
            if (this.chance(0.35)) this.parts.push({ x: bx, y: by, vx: 0, vy: 0, life: 0.5, t: 0, size: 0.16, color: 'rgba(120,120,120,.35)', drag: 0, grow: 0.7, kind: 'dot' }); }
        }
        if (t.T && t.T.owl) this.drawOwlWings(c, t, alpha);
        if (t.onWater) this.drawRaft(c, t);
        this.drawTank(c, t, alpha);
        if (t.mort && t.team === 'p' && !t.mouse) { // angebauter Mörser: kurzes Rohr auf der Heckplatte, glüht beim Zielen
          const pl = G.players[t.pIdx], on = pl && pl.mortOn, off = t.heli ? 0 : -0.24 * (t.r / TANK_R), mx = (t.x + Math.cos(t.a) * off) * ts, my = (t.y + Math.sin(t.a) * off) * ts, u = ts * 0.1 * (t.r / TANK_R);
          c.save(); c.globalAlpha = alpha; c.translate(mx, my); c.rotate(t.ta);
          c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.arc(u * 0.2, u * 0.3, u * 1.55, 0, TAU); c.fill();
          c.fillStyle = '#3a4047'; c.beginPath(); c.arc(0, 0, u * 1.5, 0, TAU); c.fill();
          c.strokeStyle = '#1e2226'; c.lineWidth = u * 0.3; c.stroke();
          const tg = c.createLinearGradient(0, -u, 0, u); tg.addColorStop(0, '#aab3bd'); tg.addColorStop(0.5, '#6d7680'); tg.addColorStop(1, '#3d444b');
          c.fillStyle = tg; c.beginPath(); c.moveTo(-u * 0.9, -u * 0.8); c.lineTo(u * 1.5, -u * 0.95); c.lineTo(u * 1.5, u * 0.95); c.lineTo(-u * 0.9, u * 0.8); c.closePath(); c.fill();
          c.fillStyle = '#14171a'; c.beginPath(); c.ellipse(u * 1.5, 0, u * 0.42, u * 0.95, 0, 0, TAU); c.fill();
          c.fillStyle = '#ffc857'; c.fillRect(-u * 0.35, -u * 0.86, u * 0.3, u * 1.72);
          if (on) { c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(255,170,60,' + (0.45 + 0.3 * Math.sin(this.time * 12)) + ')'; c.beginPath(); c.ellipse(u * 1.5, 0, u * 0.5, u * 1.05, 0, 0, TAU); c.fill(); }
          c.restore();
        }
        if (t.T && t.T.pumps && !(t.stunT > 0) && G.tanks.some((o) => o.alive && o.T && o.T.pumpe)) { // Kraftfeld der Pumpen
          c.save(); const x = t.x * ts, y = t.y * ts, Rr = t.r * ts * 1.45;
          const g = c.createRadialGradient(x, y, Rr * 0.6, x, y, Rr);
          g.addColorStop(0, 'rgba(120,255,170,0)'); g.addColorStop(1, 'rgba(120,255,170,' + (0.32 + 0.12 * Math.sin(this.time * 6)) + ')');
          c.fillStyle = g; c.beginPath(); c.arc(x, y, Rr, 0, TAU); c.fill();
          c.strokeStyle = 'rgba(200,255,220,.7)'; c.lineWidth = ts * 0.03;
          c.beginPath(); for (let k = 0; k <= 6; k++) { const a = this.time * 0.6 + k * TAU / 6; c[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * Rr, y + Math.sin(a) * Rr); } c.stroke();
          c.restore();
        }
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
        if (this.chance(0.9)) this.parts.push({ x: m.x - Math.cos(m.a) * 0.35, y: m.y - Math.sin(m.a) * 0.35, vx: (Math.random() - 0.5) * 0.4, vy: (Math.random() - 0.5) * 0.4, life: 0.9, t: 0, size: 0.12, color: 'rgba(225,225,225,.55)', drag: 0.5, grow: 0.5, kind: 'dot', top: true });
      }
      // Klötze über den Panzern
      c.drawImage(this.blocks, 0, -ts);
      this.drawTopFx(c, dt);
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
        if (this.chance(0.5 * k)) this.parts.push({ x: o.x + (Math.random() - 0.5) * o.r * 1.4, y: o.y + (Math.random() - 0.5) * o.r * 1.4, vx: 0, vy: -0.6, life: 0.6, t: 0, size: 0.06, color: 'rgba(255,190,80,.9)', drag: 0, grow: 0.2, kind: 'dot' });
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
      this.drawBees(c, G, dt);
      this.drawCage(c, G, dt);
      this.drawHelpers(c, G, dt);
      this.drawAmbient(c);
      this.drawWeather(c, dt);
      if (th.dark) this.drawDark(c, dt);
      if (G.secret) this.drawSecret(c, G.secret);
      if (G.ultRun) this.drawFriends(c, G, dt); else this.fr = null;
      // Licht: warmer Schein oben links, dunklere Ecken
      if (!this.light || this.light.width !== Math.round(W * ts) || this.light.height !== Math.round(H * ts)) {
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
      if (G.balls && (G.balls.length || (G.avalSrc && G.avalSrc.length))) this.drawBalls(c, G);
      if (G.buoys && G.buoys.length) this.drawBuoys(c, G);
      if (G.deer) this.drawDeer(c, G.deer, dt);
      if (G.grass && G.grass.size) this.drawGrass(c, G);
      if (G.state === 'doom' || this.doomT !== undefined) this.drawDoom(c, G);
      for (const tk of G.tanks) if (tk.alive && tk.T && tk.T.guard) this.drawGuardMark(c, tk);
      for (const tk of G.tanks) if (tk.alive && tk.surprise > 0) this.drawSurprise(c, tk);
      // Wer gerade spricht: kleine Sprechblase über dem Panzer
      if (this.talker !== undefined && G.players[this.talker] && G.players[this.talker].tank && G.players[this.talker].tank.alive) {
        const t = G.players[this.talker].tank, x = t.x * ts, y = (t.y - 0.95) * ts + Math.sin(this.time * 4) * ts * 0.04, w = ts * 0.62, h = ts * 0.4;
        c.save(); c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = ts * 0.15; c.fillStyle = '#fff';
        rrect(c, x - w / 2, y - h / 2, w, h, h / 2); c.fill();
        c.beginPath(); c.moveTo(x - ts * 0.08, y + h / 2 - 1); c.lineTo(x, y + h / 2 + ts * 0.14); c.lineTo(x + ts * 0.1, y + h / 2 - 1); c.fill();
        c.shadowBlur = 0; c.fillStyle = t.color;
        for (let k = 0; k < 3; k++) { const ph = Math.max(0, Math.sin(this.time * 7 - k * 0.9)); c.beginPath(); c.arc(x + (k - 1) * ts * 0.16, y - ph * ts * 0.04, ts * 0.055, 0, TAU); c.fill(); }
        c.restore();
      }
      for (const tk of G.tanks) if (tk.alive && tk.heli) this.drawHeli(c, tk); // Helikopter fliegen über allem
      // Partikel
      const keep = [];
      for (const p of this.parts) {
        p.t += dt; if (p.t >= p.life) continue; keep.push(p);
        const k = p.t / p.life;
        p.x += p.vx * dt; p.y += p.vy * dt; const dr = Math.max(0, 1 - p.drag * dt); p.vx *= dr; p.vy *= dr;
        c.globalAlpha = 1 - k;
        if (p.kind === 'ring') {
          c.strokeStyle = p.color; c.lineWidth = ts * (p.lw || 0.15) * (1 - k);
          c.beginPath(); c.arc(p.x * ts, p.y * ts, p.size * ts * (0.3 + k * 0.8), 0, TAU); c.stroke();
        } else if (p.kind === 'para') { // Pilot schwebt am Fallschirm davon und schimpft
          c.globalAlpha = k < 0.8 ? 1 : (1 - k) / 0.2;
          const px = (p.x + Math.sin(p.t * 2) * 0.3) * ts, py = p.y * ts, R = ts * 0.55;
          c.save(); c.translate(px, py); c.rotate(Math.sin(p.t * 2) * 0.15);
          c.strokeStyle = 'rgba(40,30,30,.8)'; c.lineWidth = ts * 0.02; for (const k2 of [-1, -0.4, 0.4, 1]) { c.beginPath(); c.moveTo(k2 * R, -R * 0.7); c.lineTo(0, R * 0.35); c.stroke(); }
          const cols = ['#e5484d', '#ffffff']; for (let q = 0; q < 6; q++) { c.fillStyle = cols[q % 2]; c.beginPath(); c.moveTo(0, -R * 0.75); c.arc(0, -R * 0.75, R, Math.PI + q * Math.PI / 6, Math.PI + (q + 1) * Math.PI / 6); c.closePath(); c.fill(); }
          c.fillStyle = p.pilot === 'fuchs' ? '#e07a2e' : p.pilot === 'eule' ? '#7a6248' : '#f0c3a0';
          if (p.pilot === 'frostig') { c.save(); c.fillStyle = '#e8c08a'; c.beginPath(); c.arc(0, R * 0.38, ts * 0.12, 0, TAU); c.fill(); c.restore(); } c.beginPath(); c.arc(0, R * 0.5, ts * 0.17, 0, TAU); c.fill();
          if (p.pilot === 'hochnase') { c.fillStyle = '#b9bdc6'; for (const k2 of [-1, 1]) { c.beginPath(); c.ellipse(k2 * ts * 0.15, R * 0.48, ts * 0.04, ts * 0.09, 0, 0, TAU); c.fill(); } c.fillStyle = '#26324f'; c.fillRect(-ts * 0.15, R * 0.5 + ts * 0.15, ts * 0.3, ts * 0.16); }
          if (p.pilot === 'jaeger') { c.fillStyle = '#3e5a2c'; c.beginPath(); c.ellipse(0, R * 0.36, ts * 0.22, ts * 0.07, 0, 0, TAU); c.fill(); c.fillStyle = '#6a4a30'; c.beginPath(); c.ellipse(0, R * 0.56, ts * 0.12, ts * 0.04, 0, 0, TAU); c.fill(); }
          if (p.pilot === 'fuchs') { c.fillStyle = '#e07a2e'; for (const k2 of [-1, 1]) { c.beginPath(); c.moveTo(k2 * ts * 0.05, R * 0.4); c.lineTo(k2 * ts * 0.16, R * 0.2); c.lineTo(k2 * ts * 0.17, R * 0.45); c.fill(); } }
          c.fillStyle = '#1d1620'; c.font = '900 ' + Math.round(ts * 0.28) + 'px system-ui'; c.textAlign = 'center'; c.fillText(['#@!', 'Grrr!', '%&!'][Math.floor(p.t * 1.5) % 3], ts * 0.55, R * 0.1);
          c.restore();
        } else if (p.kind === 'text') {
          c.globalAlpha = k < 0.7 ? 1 : (1 - k) / 0.3; c.font = '900 ' + Math.round(ts * p.size) + 'px system-ui, -apple-system, sans-serif'; c.textAlign = 'center';
          c.lineWidth = ts * 0.06; c.strokeStyle = 'rgba(40,24,0,.85)'; c.strokeText(p.txt, p.x * ts, p.y * ts); c.fillStyle = p.color; c.fillText(p.txt, p.x * ts, p.y * ts);
        } else if (p.kind === 'casing') { // Patronenhülse fällt aus der Luft, springt einmal auf und bleibt liegen
          p.vz -= 9 * dt; p.z += p.vz * dt; if (p.z < 0) { p.z = 0; p.vz = Math.abs(p.vz) > 0.6 ? -p.vz * 0.35 : 0; p.vx *= 0.4; p.vy *= 0.4; }
          c.globalAlpha = k < 0.75 ? 1 : (1 - k) / 0.25; c.save(); c.translate(p.x * ts, (p.y - p.z) * ts); c.rotate(p.spin * p.t + (p.a || 0));
          c.fillStyle = '#d9a93a'; c.fillRect(-ts * 0.045, -ts * 0.017, ts * 0.09, ts * 0.034); c.fillStyle = '#fff0b0'; c.fillRect(-ts * 0.045, -ts * 0.017, ts * 0.09, ts * 0.01); c.restore();
        } else if (p.kind === 'chunk') {
          c.fillStyle = p.color; c.save(); c.translate(p.x * ts, p.y * ts); c.rotate(p.t * 8); c.fillRect(-p.size * ts / 2, -p.size * ts / 3, p.size * ts, p.size * ts * 0.66); c.restore();
        } else {
          c.fillStyle = p.color; c.beginPath(); c.arc(p.x * ts, p.y * ts, Math.max(0.5, (p.size + p.grow * k * p.size * 3) * ts), 0, TAU); c.fill();
        }
      }
      c.globalAlpha = 1;
      this.parts = keep.length > 900 ? keep.slice(-900) : keep;
      if (this.flash > 0) { this.flash -= dt; c.fillStyle = 'rgba(255,240,200,' + Math.max(0, this.flash) * 0.5 + ')'; c.fillRect(-fr, -fr, W * ts + fr * 2, H * ts + fr * 2); }
      if (this.doomT !== undefined && G.state === 'doom') this.drawDoomOver(c, G, fr);
      this.bloom();
    }
    // Leuchten: helle Stellen weich überstrahlen (verkleinern, Kontrast hoch, vergrößert addieren)
    bloom() {
      if (this.noBloom) return;
      const cv = this.cv, w = Math.max(1, Math.round(cv.width / 8)), h = Math.max(1, Math.round(cv.height / 8));
      if (!this.bl1) { this.bl1 = document.createElement('canvas'); this.bl2 = document.createElement('canvas'); }
      const a = this.bl1, b = this.bl2;
      if (a.width !== w * 2) { a.width = w * 2; a.height = h * 2; b.width = w; b.height = h; }
      const ac = a.getContext('2d'), bc = b.getContext('2d');
      ac.globalCompositeOperation = 'copy'; ac.drawImage(cv, 0, 0, a.width, a.height);
      ac.globalCompositeOperation = 'multiply'; ac.drawImage(a, 0, 0); ac.drawImage(a, 0, 0); // nur Helles bleibt übrig
      bc.globalCompositeOperation = 'copy'; bc.drawImage(a, 0, 0, w, h);
      const c = this.ctx; c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.32; c.imageSmoothingEnabled = true;
      c.drawImage(b, 0, 0, cv.width, cv.height); c.globalAlpha = 0.18; c.drawImage(a, 0, 0, cv.width, cv.height);
      c.restore();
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
    } else if (th.light === 'sun') { // Sonnenflecken durchs Blätterdach
      c.save(); c.globalCompositeOperation = 'soft-light';
      for (let k = 0; k < 14; k++) {
        const x = (hash(k, 3) * W + Math.sin(t * 0.13 + k) * 0.8) * ts, y = (hash(k, 7) * H + Math.cos(t * 0.11 + k) * 0.6) * ts, r = (1.2 + hash(k, 11) * 2.2) * ts;
        const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,250,210,.55)'); g.addColorStop(1, 'rgba(255,250,210,0)');
        c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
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
  // Wetter des Raums: Der Raum kann das Wetter seines Themas überschreiben und mehrere Schichten mischen ('mist+drizzle')
  Renderer.prototype.drawWeather = function (c, dt) {
    const types = this.wxTypes || (this.theme.weather ? [this.theme.weather] : []);
    this.wxT += dt;
    for (const type of types) this.drawWeatherOne(c, dt, type, this.wxPools[type] || (this.wxPools[type] = []));
  };
  // Welche Geräuschkulisse zum Wetter gehört (der Host schaltet sie ein und aus)
  Renderer.prototype.wxSound = function () {
    const t = this.wxTypes || [];
    return t.includes('storm') ? 'storm' : t.includes('blizzard') ? 'blizzard' : t.includes('rain') ? 'rain' : t.includes('drizzle') ? 'drizzle' : t.includes('snow') ? 'wind' : null;
  };
  // Käfig mit gefangenem Tier (Nebenmission) und die Tiere, die gerade freigekommen sind
  Renderer.prototype.drawCage = function (c, G, dt) {
    const AN = window.TANK_ANIMALS, ts = this.ts, tm = this.time || 0, k = G.cage; if (!AN) return;
    this.cageShake = Math.max(0, (this.cageShake || 0) - dt);
    const pl = G.players.map((q) => q.tank).filter((q) => q && q.alive);
    const near = (x, y) => pl.slice().sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
    if (k && !k.gone) {
      const h = ts * 0.22, s = ts, sh = this.cageShake > 0 ? Math.sin(tm * 70) * ts * 0.04 * Math.min(1, this.cageShake / 0.35) : 0;
      const x0 = (k.x - 0.5) * ts + sh, y0 = (k.y - 0.5) * ts - h, cx = x0 + s / 2, cy = y0 + s / 2, dmg = 3 - k.hp;
      this.frameLight(k.x, k.y, 1.3, '#ffd9a0', 0.55); // in dunklen Räumen glimmt eine kleine Lampe am Käfig
      // Seitenfläche mit Stäben, Boden mit Stroh
      c.fillStyle = '#3a2a1c'; c.fillRect(x0 + s * 0.03, y0 + s - 1, s * 0.94, h + 1);
      c.strokeStyle = '#7d828c'; c.lineWidth = Math.max(1, s * 0.035); for (let i = 0; i < 6; i++) { const bx = x0 + s * (0.1 + i * 0.16); c.beginPath(); c.moveTo(bx, y0 + s); c.lineTo(bx, y0 + s + h * 0.8); c.stroke(); }
      c.fillStyle = '#5a4026'; c.fillRect(x0 + s * 0.03, y0 + s + h * 0.72, s * 0.94, h * 0.28);
      c.fillStyle = '#c9a85c'; c.fillRect(x0 + s * 0.05, y0 + s * 0.05, s * 0.9, s * 0.9);
      c.strokeStyle = 'rgba(120,90,30,.55)'; c.lineWidth = Math.max(1, s * 0.02);
      for (let i = 0; i < 14; i++) { const hx = x0 + s * (0.1 + ((i * 37) % 80) / 100), hy = y0 + s * (0.1 + ((i * 53) % 80) / 100), ha = i * 1.9; c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx + Math.cos(ha) * s * 0.11, hy + Math.sin(ha) * s * 0.11); c.stroke(); }
      // das Tier: schaut zum nächsten Spieler und wippt; nach dem Schuss des Barons kauert es zitternd
      const q = near(k.x, k.y), look = k.shot ? 2.4 : q ? Math.atan2(q.y - k.y, q.x - k.x) + Math.sin(tm * 1.6) * 0.2 : Math.sin(tm) * 0.5;
      AN.draw(c, k.kind, cx, cy, s * 0.7, look, tm, { shut: k.shot, tremble: k.shot, hop: k.shot ? 0 : Math.max(0, Math.sin(tm * 3.2)) ** 6 * 0.25 });
      // Gitter von oben: mit jedem Treffer verbiegt und bricht ein Stab
      c.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const bx = x0 + s * (0.2 + i * 0.2), bent = (dmg >= 1 && i === 1) || (dmg >= 2 && (i === 0 || i === 2));
        for (const [col, lw, off] of [['#4f545e', 0.05, 0], ['#b4b9c3', 0.03, 0], ['#f2f4f8', 0.01, -0.008]]) {
          c.strokeStyle = col; c.lineWidth = Math.max(1, s * lw); c.beginPath();
          if (bent && dmg >= 2 && i !== 1) { c.moveTo(bx + s * off, y0 + s * 0.06); c.lineTo(bx + s * (off + (i < 1 ? -0.07 : 0.07)), y0 + s * 0.32); c.moveTo(bx + s * off, y0 + s * 0.94); c.lineTo(bx + s * (off + (i < 1 ? 0.06 : -0.06)), y0 + s * 0.72); }
          else if (bent) { c.moveTo(bx + s * off, y0 + s * 0.06); c.quadraticCurveTo(bx + s * (off + 0.13), y0 + s * 0.5, bx + s * off, y0 + s * 0.94); }
          else { c.moveTo(bx + s * off, y0 + s * 0.06); c.lineTo(bx + s * off, y0 + s * 0.94); }
          c.stroke();
        }
      }
      // Holzrahmen mit Eisenecken und Vorhängeschloss
      c.strokeStyle = '#4a321d'; c.lineWidth = s * 0.1; c.lineJoin = 'miter'; c.strokeRect(x0 + s * 0.05, y0 + s * 0.05, s * 0.9, s * 0.9);
      c.strokeStyle = '#7a5631'; c.lineWidth = s * 0.045; c.strokeRect(x0 + s * 0.04, y0 + s * 0.04, s * 0.92, s * 0.92);
      c.fillStyle = '#6b7079'; for (const [ex, ey] of [[0, 0], [1, 0], [0, 1], [1, 1]]) c.fillRect(x0 + ex * s * 0.86, y0 + ey * s * 0.86, s * 0.14, s * 0.14);
      c.fillStyle = '#d7dae0'; for (const [ex, ey] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { c.beginPath(); c.arc(x0 + s * 0.07 + ex * s * 0.86, y0 + s * 0.07 + ey * s * 0.86, s * 0.028, 0, TAU); c.fill(); }
      const lx = cx, ly = y0 + s * 1.0 + h * 0.3; c.strokeStyle = '#8d9099'; c.lineWidth = s * 0.035; c.beginPath(); c.arc(lx, ly - s * 0.05, s * 0.055, Math.PI, 0); c.stroke();
      c.fillStyle = '#e0b23a'; c.fillRect(lx - s * 0.085, ly - s * 0.05, s * 0.17, s * 0.14); c.fillStyle = '#7a5a10'; c.beginPath(); c.arc(lx, ly + s * 0.015, s * 0.025, 0, TAU); c.fill();
      // ab und zu ein Hilferuf
      if (dt > 0 && G.state === 'play') { this.cageCall -= dt; if (this.cageCall <= 0) { this.cageCall = 7 + Math.random() * 5; this.parts.push({ x: k.x, y: k.y - 0.85, vx: 0, vy: -0.25, life: 2, t: 0, size: 0.36, kind: 'text', txt: k.shot ? 'Auuu …' : 'Hilfe!', color: '#ffffff', drag: 0.5, grow: 0 }); } }
    }
    if (!this.freed || !this.freed.length) return;
    c.save(); c.beginPath(); c.rect(0, 0, W * ts, H * ts); c.clip();
    for (const f of this.freed) {
      f.t += dt;
      const q = near(f.x, f.y), dance = f.hurt ? 1.9 : 1.5; let x = f.x, y = f.y, a, hop, al = 1;
      if (f.t < dance) { // Freudensprünge (verletzt: nur kleine, vorsichtige Hüpfer), Herzchen steigen auf
        a = q ? Math.atan2(q.y - f.y, q.x - f.x) : 0; hop = Math.abs(Math.sin(f.t * Math.PI / 0.5)) * (f.hurt ? 0.3 : 1);
        f.heart -= dt; if (f.heart <= 0 && dt > 0) { f.heart = 0.28; this.parts.push({ x: f.x + (Math.random() - 0.5) * 0.5, y: f.y - 0.4, vx: (Math.random() - 0.5) * 0.4, vy: -0.9, life: 1.1, t: 0, size: 0.34, kind: 'text', txt: '♥', color: '#ff8fb0', drag: 0.4, grow: 0 }); }
        if (!f.said && f.t > 0.5) { f.said = 1; this.parts.push({ x: f.x, y: f.y - 1.05, vx: 0, vy: -0.3, life: 1.8, t: 0, size: 0.4, kind: 'text', txt: f.hurt ? 'D-danke …' : 'Danke!', color: '#ffffff', drag: 0.5, grow: 0 }); }
      } else { // ab ins Tierlager: in Sprüngen zum linken Rand hinaus
        const v = f.hurt ? 4 : 7.5, d = (f.t - dance) * v; x = f.x - d; y = f.y + Math.sin(d * 0.7) * 0.25; a = Math.PI + Math.cos(d * 0.7) * 0.2; hop = Math.abs(Math.sin(d * (f.hurt ? 1.6 : 1.2))) * (f.hurt ? 0.45 : 0.9);
        al = Math.min(1, Math.max(0, (x + 0.6) / 1.2)); if (x < -0.8) f.done = true;
      }
      AN.draw(c, f.kind, x * ts, y * ts, ts * 0.74, a, tm, { hop, tremble: f.hurt && f.t < dance, alpha: al });
    }
    c.restore();
    this.freed = this.freed.filter((f) => !f.done && f.t < 9);
  };
  // Ölbrand des Barons (Endkampf ab Runde 2): dunkle Lache, erst ein Warnring, dann Flammen
  Renderer.prototype.drawPools = function (c, G, dt) {
    const ps = G.pools; if (!ps || !ps.length) return;
    const ts = this.ts, tm = this.time || 0;
    for (const q of ps) {
      const x = q.x * ts, y = q.y * ts, R = q.r * ts, k = Math.min(1, Math.max(0, (q.t - 0.25) / 0.4)), out = Math.min(1, (q.life - q.t) / 0.8), seed = q.id * 7.13;
      c.save(); c.globalAlpha = 0.88 * Math.min(1, q.t / 0.25) * (0.3 + 0.7 * out);
      c.fillStyle = '#17131a'; c.beginPath();
      for (let i = 0; i <= 16; i++) { const a = i / 16 * TAU, rr = R * (0.84 + 0.14 * Math.sin(seed + i * 2.4) + 0.06 * Math.sin(seed * 2 + i * 5.1)), px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr * 0.92; if (i) c.lineTo(px, py); else c.moveTo(px, py); }
      c.closePath(); c.fill();
      c.globalAlpha *= 0.45; c.strokeStyle = '#7d63b5'; c.lineWidth = ts * 0.03; c.beginPath(); c.ellipse(x - R * 0.2, y - R * 0.15, R * 0.4, R * 0.2, 0.4, 0, TAU); c.stroke();
      c.restore();
      if (k <= 0) { // Zündmoment: Warnring, noch ungefährlich
        c.save(); c.globalAlpha = 0.85; c.strokeStyle = '#ffb347'; c.lineWidth = ts * 0.05; c.setLineDash([ts * 0.18, ts * 0.12]); c.lineDashOffset = -tm * ts; c.beginPath(); c.arc(x, y, R * 0.85, 0, TAU); c.stroke(); c.restore();
        continue;
      }
      c.save(); c.globalCompositeOperation = 'lighter';
      const n = 10, pw = k * out;
      for (let i = 0; i < n; i++) {
        const a = seed + i * 2.399, d = R * 0.66 * Math.sqrt((i + 0.5) / n), fx = x + Math.cos(a) * d, fy = y + Math.sin(a) * d * 0.9;
        const fl = 0.72 + 0.28 * Math.sin(tm * (9 + (i % 3) * 2) + i * 1.7), h = ts * (0.5 + 0.14 * (i % 3)) * fl * pw, w = ts * 0.17 * (0.8 + 0.2 * fl);
        const g = c.createLinearGradient(fx, fy, fx, fy - h);
        g.addColorStop(0, 'rgba(255,214,100,.9)'); g.addColorStop(0.45, 'rgba(255,122,40,.62)'); g.addColorStop(1, 'rgba(255,60,20,0)');
        const tip = fx + Math.sin(tm * 7 + i) * w * 0.6;
        c.fillStyle = g; c.beginPath(); c.moveTo(fx - w * 0.55, fy); c.bezierCurveTo(fx - w * 1.5, fy - h * 0.35, fx - w * 0.3, fy - h * 0.6, tip, fy - h); c.bezierCurveTo(fx + w * 0.3, fy - h * 0.6, fx + w * 1.5, fy - h * 0.35, fx + w * 0.55, fy); c.closePath(); c.fill();
        c.fillStyle = 'rgba(255,244,190,' + (0.55 * pw).toFixed(3) + ')'; c.beginPath(); c.ellipse(fx, fy - h * 0.2, w * 0.42, h * 0.24, 0, 0, TAU); c.fill();
      }
      const gg = c.createRadialGradient(x, y, 0, x, y, R * 1.3); gg.addColorStop(0, 'rgba(255,150,50,' + (0.24 * pw).toFixed(3) + ')'); gg.addColorStop(1, 'rgba(255,90,30,0)');
      c.fillStyle = gg; c.beginPath(); c.arc(x, y, R * 1.3, 0, TAU); c.fill();
      c.restore();
      this.frameLight(q.x, q.y, q.r * 2.4, '#ff9a3c', 0.7 * pw);
      const sm = (this.poolSm.get(q.id) || 0) - dt;
      if (sm <= 0 && dt > 0) { this.poolSm.set(q.id, 0.3); this.parts.push({ x: q.x + (Math.random() - 0.5) * q.r, y: q.y + (Math.random() - 0.5) * q.r * 0.6 - 0.5, vx: (Math.random() - 0.5) * 0.4, vy: -1.6, life: 1.1, t: 0, size: 0.16, kind: 'dot', color: 'rgba(60,54,66,.2)', drag: 0.3, grow: 0.5, z: 0 }); }
      else this.poolSm.set(q.id, sm);
    }
  };
  // Befreite Tiere bringen im Endkampf ein Päckchen: hüpfen vom linken Rand herein, legen es ab, winken und hüpfen wieder hinaus
  Renderer.prototype.drawHelpers = function (c, G, dt) {
    const AN = window.TANK_ANIMALS; if (!AN || !this.helpAn || !this.helpAn.length) return;
    const ts = this.ts, tm = this.time || 0, sx = -0.8, stay = 1.2;
    c.save(); c.beginPath(); c.rect(0, 0, W * ts, H * ts); c.clip();
    for (const h of this.helpAn) {
      h.t += dt;
      const tx = h.x - 0.6; let x, a = 0, hop, carry = false;
      if (h.t < h.T) { const k = h.t / h.T, e = k * k * (3 - 2 * k); x = sx + (tx - sx) * e; hop = Math.abs(Math.sin(h.t * 7.5)) * 0.9; carry = true; }
      else if (h.t < h.T + stay) {
        x = tx; hop = Math.abs(Math.sin((h.t - h.T) * Math.PI / 0.4)) * 0.6;
        if (!h.said) { h.said = 1; this.parts.push({ x: tx, y: h.y - 1.0, vx: 0, vy: -0.3, life: 1.7, t: 0, size: 0.4, kind: 'text', txt: 'Für euch!', color: '#ffffff', drag: 0.5, grow: 0 }); this.parts.push({ x: tx, y: h.y - 0.45, vx: 0.15, vy: -0.9, life: 1.1, t: 0, size: 0.34, kind: 'text', txt: '♥', color: '#ff8fb0', drag: 0.4, grow: 0 }); }
      } else { const d = (h.t - h.T - stay) * 8; x = tx - d; a = Math.PI; hop = Math.abs(Math.sin(d * 1.2)) * 0.9; if (x < -0.9) h.done = true; }
      const al = Math.min(1, Math.max(0, (x + 0.8) / 1.0));
      AN.draw(c, h.kind, x * ts, h.y * ts, ts * 0.74, a, tm, { hop, alpha: al });
      if (carry) { // das Päckchen vor der Nase
        const px = (x + 0.5) * ts, py = (h.y - 0.12 - hop * 0.14) * ts, s = ts * 0.24;
        c.save(); c.globalAlpha = al; c.fillStyle = '#b5894e'; c.fillRect(px - s / 2, py - s / 2, s, s); c.fillStyle = '#e5484d'; c.fillRect(px - s * 0.09, py - s / 2, s * 0.18, s); c.fillRect(px - s / 2, py - s * 0.09, s, s * 0.18); c.restore();
      }
    }
    c.restore();
    this.helpAn = this.helpAn.filter((h) => !h.done && h.t < 14);
  };
  Renderer.prototype.drawBolt = function (c, dt, lo, hi) {
    const ts = this.ts;
    this.boltT -= dt;
    if (this.boltT <= 0) { this.bolt = 1; this.thunder = true; this.boltT = lo + Math.random() * (hi - lo); }
    if (this.bolt > 0) {
      this.bolt = Math.max(0, this.bolt - dt * 2.2);
      const fl = this.bolt > 0.75 || (this.bolt > 0.4 && this.bolt < 0.55) ? 1 : 0.35;
      c.globalAlpha = this.bolt * 0.45 * fl; c.fillStyle = '#eef4ff'; c.fillRect(-ts, -ts, (W + 2) * ts, (H + 2) * ts);
    }
  };
  Renderer.prototype.drawWeatherOne = function (c, dt, type, wx) {
    const th = this.theme, ts = this.ts; if (!type) return;
    const R = Math.random;
    c.save(); c.beginPath(); c.rect(0, 0, W * ts, H * ts); c.clip();
    const want = { dust: 45, motes: 34, chalk: 26, drizzle: 70, rain: 150, storm: 230, snow: 150, blizzard: 280, ash: 70, mine: 40, fireworks: 0, leaves: 26, fireflies: 34, embers: 40, mist: 34 }[type] || 0;
    while (wx.length < want) {
      const p = { x: R() * (W + 2) - 1, y: R() * (H + 2) - 1, s: R(), ph: R() * TAU, t: R() * 0.5 };
      wx.push(p);
    }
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
    } else if (type === 'blizzard') { // Schneesturm: Flocken jagen in Böen quer durchs Bild, dazu weißer Schleier
      const gust = 0.5 + 0.5 * Math.sin(this.time * 0.45) * Math.sin(this.time * 0.17 + 1), vx = 3.2 + 4.2 * gust, vy = 1.5 + 0.6 * gust;
      c.strokeStyle = '#ffffff'; c.lineCap = 'round';
      for (const p of wx) {
        const sp = 0.6 + p.s * 0.8;
        p.x += dt * vx * sp; p.y += dt * (vy * sp + Math.sin(this.time * 1.3 + p.ph) * 0.5);
        if (p.x > W + 1) { p.x = -1 - R(); p.y = R() * (H + 2) - 1; } if (p.y > H + 1) p.y = -1;
        c.lineWidth = (0.03 + p.s * 0.05) * ts;
        c.globalAlpha = 0.16 + p.s * 0.14; c.strokeStyle = '#5f7694'; c.beginPath(); c.moveTo(p.x * ts + ts * 0.05, p.y * ts + ts * 0.09); c.lineTo((p.x - vx * 0.035 * sp) * ts + ts * 0.05, (p.y - vy * 0.035 * sp) * ts + ts * 0.09); c.stroke(); // Schatten, damit man die Flocken auch auf Schnee sieht
        c.globalAlpha = 0.45 + p.s * 0.5; c.strokeStyle = '#ffffff'; c.beginPath(); c.moveTo(p.x * ts, p.y * ts); c.lineTo((p.x - vx * 0.035 * sp) * ts, (p.y - vy * 0.035 * sp) * ts); c.stroke();
      }
      c.globalAlpha = 0.1 + 0.08 * gust; c.fillStyle = '#7f93ad'; c.fillRect(0, 0, W * ts, H * ts); // grauer Sturmschleier
    } else if (type === 'ash') { // Ascheflocken eines Brandes: grau, taumelnd, langsam
      for (const p of wx) {
        p.y += dt * (0.35 + p.s * 0.5); p.x += dt * (0.5 + Math.sin(this.time * 0.9 + p.ph) * 0.6);
        if (p.y > H + 1) { p.y = -1; p.x = R() * (W + 2) - 1; } if (p.x > W + 1) p.x = -1;
        c.save(); c.translate(p.x * ts, p.y * ts); c.rotate(this.time * (0.6 + p.s) + p.ph);
        c.globalAlpha = 0.3 + p.s * 0.4; c.fillStyle = p.s > 0.7 ? '#d8d2cc' : p.s > 0.3 ? '#8c8680' : '#4a4642';
        c.fillRect(-ts * 0.03, -ts * 0.018, ts * (0.04 + p.s * 0.04), ts * (0.02 + p.s * 0.025)); c.restore();
      }
    } else if (type === 'snow') {
      for (const p of wx) {
        p.y += dt * (0.5 + p.s * 0.8); p.x += dt * (0.25 + Math.sin(this.time * 0.8 + p.ph) * 0.35);
        if (p.y > H + 1) { p.y = -1; p.x = R() * (W + 2) - 1; } if (p.x > W + 1) p.x = -1;
        c.globalAlpha = 0.55 + p.s * 0.4; c.fillStyle = '#ffffff';
        c.beginPath(); c.arc(p.x * ts, p.y * ts, (0.025 + p.s * 0.05) * ts, 0, TAU); c.fill();
      }
    } else if (type === 'flash') { // trockenes Gewitter: nur Wetterleuchten
      this.drawBolt(c, dt, 6, 14);
    } else if (type === 'drizzle' || type === 'rain' || type === 'storm') {
      const storm = type === 'storm', vx = storm ? 4.5 + Math.sin(this.time * 0.4) * 1.5 : type === 'rain' ? 2 : 1, vy = storm ? 13 : type === 'rain' ? 11 : 9, len = storm ? 0.055 : type === 'rain' ? 0.045 : 0.035;
      c.fillStyle = 'rgba(24,36,62,' + (storm ? 0.24 : type === 'rain' ? 0.15 : 0.07) + ')'; c.fillRect(0, 0, W * ts, H * ts); // verhangener Himmel: das Bild wird dunkler und kühler
      c.strokeStyle = storm ? 'rgba(210,225,240,.5)' : 'rgba(220,235,255,.38)'; c.lineWidth = Math.max(1, ts * 0.025); c.lineCap = 'round';
      c.beginPath();
      for (const p of wx) {
        p.t += dt;
        const life = 0.25 + p.s * 0.35;
        if (p.t >= life) { // Tropfen landet: kleiner Spritzring
          if (R() < (storm ? 0.35 : 0.5)) this.parts.push({ x: p.x, y: p.y, vx: 0, vy: 0, life: 0.3, t: 0, size: 0.2, lw: 0.04, kind: 'ring', color: 'rgba(230,240,255,.45)', drag: 0, grow: 0 });
          p.x = R() * (W + 4) - (storm ? 3 : 1); p.y = R() * (H + 1) - 0.5; p.t = 0;
        }
        const k = p.t / life, x = p.x - vx * (life - p.t) * 0.12, y = p.y - vy * (life - p.t) * 0.12;
        if (k < 0.05) continue;
        c.moveTo(x * ts, y * ts); c.lineTo((x - vx * len) * ts, (y - vy * len) * ts);
      }
      c.stroke();
      if (storm) this.drawBolt(c, dt, 7, 16); // Blitze
    } else if (type === 'leaves') { // Blätter segeln durchs Bild
      for (const p of wx) {
        p.x += dt * (0.35 + p.s * 0.4 + Math.sin(this.time * 0.6 + p.ph) * 0.3); p.y += dt * (0.3 + p.s * 0.3);
        if (p.y > H + 1 || p.x > W + 1) { p.y = -1 + R() * 2; p.x = R() * W - 2; }
        c.save(); c.translate(p.x * ts, p.y * ts); c.rotate(this.time * (0.8 + p.s) + p.ph); c.scale(1, 0.35 + 0.65 * Math.abs(Math.sin(this.time * 2 + p.ph)));
        c.globalAlpha = 0.85; c.fillStyle = ['#c9a13a', '#9fbf4a', '#d9782f', '#7aa84a'][Math.floor(p.s * 4)];
        c.beginPath(); c.ellipse(0, 0, ts * 0.09, ts * 0.05, 0, 0, TAU); c.fill();
        c.strokeStyle = 'rgba(60,40,10,.5)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-ts * 0.09, 0); c.lineTo(ts * 0.09, 0); c.stroke();
        c.restore();
      }
    } else if (type === 'fireflies' || type === 'embers') { // Glühwürmchen / Funken (leuchten)
      c.globalCompositeOperation = 'lighter';
      const ember = type === 'embers';
      for (const p of wx) {
        if (ember) { p.y -= dt * (0.4 + p.s * 0.6); p.x += dt * Math.sin(this.time + p.ph) * 0.3; if (p.y < -1) { p.y = H + 1; p.x = R() * W; } }
        else { p.x += dt * Math.sin(this.time * 0.5 + p.ph) * 0.4; p.y += dt * Math.cos(this.time * 0.43 + p.ph * 2) * 0.35; if (p.x > W + 1) p.x = -1; if (p.x < -1) p.x = W + 1; if (p.y > H + 1) p.y = -1; if (p.y < -1) p.y = H + 1; }
        const fl = ember ? 0.6 + 0.4 * Math.sin(this.time * 9 + p.ph) : Math.max(0, Math.sin(this.time * 1.7 + p.ph * 3)) ** 2;
        const col = ember ? '255,150,60' : '200,255,140', x = p.x * ts, y = p.y * ts, r = ts * (ember ? 0.12 : 0.22);
        const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(' + col + ',' + 0.85 * fl + ')'); g.addColorStop(1, 'rgba(' + col + ',0)');
        c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
      }
    } else if (type === 'mist') { // Sumpf: Nebelschwaden und ein paar Irrlichter
      wx.forEach((p, i) => {
        if (i % 4 === 0) {
          c.globalCompositeOperation = 'lighter';
          p.x += dt * Math.sin(this.time * 0.5 + p.ph) * 0.35; p.y += dt * Math.cos(this.time * 0.4 + p.ph * 2) * 0.3;
          if (p.x > W + 1) p.x = -1; if (p.x < -1) p.x = W + 1; if (p.y > H + 1) p.y = -1; if (p.y < -1) p.y = H + 1;
          const fl = Math.max(0, Math.sin(this.time * 1.3 + p.ph * 3)) ** 2, x = p.x * ts, y = p.y * ts, r = ts * 0.2;
          const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(215,255,150,' + 0.8 * fl + ')'); g.addColorStop(1, 'rgba(215,255,150,0)');
          c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
          c.globalCompositeOperation = 'source-over';
        } else if (i % 4 === 1) {
          p.x += dt * (0.18 + p.s * 0.2); if (p.x > W + 3) { p.x = -3; p.y = R() * H; }
          const x = p.x * ts, y = p.y * ts, r = ts * (1.6 + p.s * 1.8);
          const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(225,235,215,' + (0.1 + p.s * 0.06) + ')'); g.addColorStop(1, 'rgba(225,235,215,0)');
          c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
        }
      });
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
  // Feuerwerk an einer Stelle des Feldes (Siegesfeier nach einem Boss): Funkenkranz, Licht, kleiner Nachbrenner
  Renderer.prototype.fireworkAt = function (x, y, col) {
    const R = Math.random; col = col || LAMP_COLS[Math.floor(R() * LAMP_COLS.length)];
    for (let i = 0; i < 54; i++) { const a = R() * TAU, sp = 2.2 + R() * 2.6; this.parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1 + R() * 0.7, t: 0, size: 0.055, color: i % 4 ? col : '#ffffff', drag: 1.6, grow: 0, kind: 'dot' }); }
    for (let i = 0; i < 14; i++) { const a = R() * TAU, sp = 0.6 + R() * 1.2; this.parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1.5 + R() * 0.5, t: 0, size: 0.04, color: '#fff3c0', drag: 0.8, grow: 0, kind: 'dot' }); }
    this.addLight(x, y, 5, col, 1.2, 0.8);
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
    for (const ln of G.lanterns || []) if (ln.lit) hole(ln.x, ln.y, E.LANTERN_R + 0.6, 0.95 * (0.9 + 0.1 * Math.sin(this.time * 8 + ln.i)));
    for (const t of G.tanks) {
      if (!t.alive || (t.T && t.T.invisible)) continue;
      if (t.team === 'p') { if (t.mouse) { hole(t.x, t.y, 1.4, 0.7); continue; } hole(t.x, t.y, th.blackout ? E.GLOW_R : 1.8, 0.9); cone(t.x, t.y, t.ta, th.blackout ? E.BEAM_LEN + 0.6 : 6, th.blackout ? E.BEAM_ARC + 0.04 : 0.42, th.blackout ? 0.97 : 0.85); }
      else if (!th.blackout) { hole(t.x, t.y, 1.1, 0.55); cone(t.x, t.y, t.ta, 2.6, 0.3, 0.45); }
      else if (t.recoil > 0.4) hole(t.x, t.y, 1.2, 0.6 * t.recoil); // Mündungsfeuer verrät Gegner kurz
      if (th.blackout && t.T && t.T.owl) hole(t.x, t.y, t.stunT > 0 ? 2 : 1.4, t.stunT > 0 ? 0.75 : 0.45); // Uhu: Umriss erkennbar
    }
    for (const b of G.bullets) hole(b.x, b.y, 0.8, 0.7);
    for (const m of G.missiles || []) hole(m.x, m.y, 2.2, 0.9);
    for (const k of G.pickups || []) hole(k.x, k.y, 1.1, 0.75);
    for (const o of G.blasts || []) hole(o.x, o.y, o.r * 1.1, 0.6 * (1 - o.t / o.life));
    const keep = [];
    for (const L of this.lights) { L.t += dt; if (L.t >= L.life) continue; keep.push(L); const k = L.t / L.life; hole(L.x, L.y, L.r * (0.7 + 0.3 * k), L.a * (1 - k)); }
    for (const L of this.flights || []) hole(L.x, L.y, L.r, L.a);
    this.lights = keep;
    c.drawImage(cv, 0, 0);
    this.drawGlow(c, G);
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
    for (const L of this.flights || []) if (L.col !== '#ffd9a0') { const x = L.x * ts, y = L.y * ts, r = L.r * ts, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, hexA(L.col, Math.min(1, 0.3 * L.g))); g.addColorStop(1, hexA(L.col, 0)); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
    this.flights = [];
    c.restore();
  };
  // Was im Dunkeln leuchtet: Augen der Schattenschleicher und des Uhus, Flammen der Laternen
  Renderer.prototype.drawGlow = function (c, G) {
    const ts = this.ts, tm = this.time || 0;
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const ln of G.lanterns || []) {
      const x = ln.x * ts, y = (ln.y - 0.18) * ts;
      if (ln.lit) { const fl = 0.85 + 0.15 * Math.sin(tm * 9 + ln.i), g = c.createRadialGradient(x, y, 0, x, y, ts * 1.4); g.addColorStop(0, 'rgba(255,200,110,' + 0.5 * fl + ')'); g.addColorStop(1, 'rgba(255,170,80,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, ts * 1.4, 0, TAU); c.fill(); }
      else { c.fillStyle = 'rgba(150,170,210,' + (0.18 + 0.1 * Math.sin(tm * 2 + ln.i)) + ')'; c.beginPath(); c.arc(x, y, ts * 0.16, 0, TAU); c.fill(); }
    }
    for (const t of G.tanks) {
      if (!t.alive || !t.T) continue;
      if (t.T.shade) {
        const a = t.a, blink = Math.sin(tm * 1.3 + t.id * 2) > 0.97 ? 0.15 : 1;
        for (const k of [-1, 1]) { const ex = (t.x + Math.cos(a) * 0.12 + Math.cos(a + Math.PI / 2) * 0.12 * k) * ts, ey = (t.y + Math.sin(a) * 0.12 + Math.sin(a + Math.PI / 2) * 0.12 * k) * ts; const g = c.createRadialGradient(ex, ey, 0, ex, ey, ts * 0.22); g.addColorStop(0, 'rgba(220,180,255,' + 0.95 * blink + ')'); g.addColorStop(0.35, 'rgba(170,110,255,' + 0.5 * blink + ')'); g.addColorStop(1, 'rgba(120,60,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(ex, ey, ts * 0.22, 0, TAU); c.fill(); }
      }
      if (t.T.owl) {
        const a = t.ta;
        for (const k of [-1, 1]) { const ex = (t.x + Math.cos(a) * 0.2 + Math.cos(a + Math.PI / 2) * 0.17 * k) * ts, ey = (t.y + Math.sin(a) * 0.2 + Math.sin(a + Math.PI / 2) * 0.17 * k) * ts; const g = c.createRadialGradient(ex, ey, 0, ex, ey, ts * 0.32); g.addColorStop(0, 'rgba(255,240,150,.95)'); g.addColorStop(0.4, 'rgba(255,200,60,.45)'); g.addColorStop(1, 'rgba(255,160,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(ex, ey, ts * 0.32, 0, TAU); c.fill(); }
        if (t.ai && t.ai.mode === 'warn') { const x = t.ai.tx * ts, y = t.ai.ty * ts, k = 0.5 + 0.5 * Math.sin(tm * 18); c.strokeStyle = 'rgba(255,80,60,' + (0.5 + 0.4 * k) + ')'; c.lineWidth = ts * 0.08; c.beginPath(); c.arc(x, y, E.OWL_HIT * ts || ts, 0, TAU); c.stroke(); c.beginPath(); c.moveTo(x - ts * 0.4, y); c.lineTo(x + ts * 0.4, y); c.moveTo(x, y - ts * 0.4); c.lineTo(x, y + ts * 0.4); c.stroke(); }
      }
    }
    c.restore();
  };
  function star(c, x, y, R, r) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r : R; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill(); }
  function hexA(hex, a) { const n = parseInt(hex.slice(1), 16); return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + Math.max(0, a).toFixed(3) + ')'; }

  window.TankRenderer = Renderer;
  window.tankItemIcon = drawItemIcon;
  window.tankItemCrate = drawItemCrate;
  window.TANK_THEMES = THEMES;
  window.tankShade = shade;
})();
