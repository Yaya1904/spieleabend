// Blechpanzer – iPad/TV: Hauptmenü, Story- und Arcade-Modus, alles mit Controllern (PS5/Xbox über die Gamepad API)
(() => {
  const E = window.TankEngine, A = window.TankAudio, { esc } = BP;
  const LEVELS = window.TANK_LEVELS, WORLDS = window.TANK_WORLDS, ST = window.TANK_STORY;
  const $ = (id) => document.getElementById(id);
  const DEBUG = /[?&]debug/.test(location.search);

  // ---------- Zustand ----------
  const S = {
    screen: 'splash', phase: 'none', mode: 'arcade',
    diff: localStorage.getItem('bp_diff') || 'normal', ff: localStorage.getItem('bp_ff') !== '0', voice: localStorage.getItem('bp_voice') !== '0', rumble: +(localStorage.getItem('bp_rumble') || 2),
    players: [], // {pid:'padN', name, stats, perks, missiles, guards}
    level: 0, room: 0, lives: 3, paused: false, pauseWhy: '', phaseT: 0, count: 0, ready: false,
    campaign: null, storyT: 0,
  };
  let game = null;
  const online = new Map(); // pid -> {seen}
  const inputs = [{ aiming: false }, { aiming: false }];
  const COLORS = E.COLOR_CHOICES.map((c) => c[0]);
  let slotColors = (() => { try { const c = JSON.parse(localStorage.getItem('bp_colors') || 'null'); if (Array.isArray(c) && c.length === 2) return c; } catch (e) {} return E.PLAYER_COLORS.slice(); })();
  const pc = (i) => slotColors[i] || E.PLAYER_COLORS[i % 2];
  const colorName = (c) => (E.COLOR_CHOICES.find((x) => x[0] === c) || ['', ''])[1];
  function cycleColor(i, dir) {
    let k = COLORS.indexOf(pc(i));
    do { k = (k + dir + COLORS.length) % COLORS.length; } while (COLORS[k] === pc(1 - i));
    slotColors[i] = COLORS[k]; localStorage.setItem('bp_colors', JSON.stringify(slotColors));
  }
  const newStats = () => E.newStats();
  // Spielstände
  // Sammelsachen (bleiben über alle Spielstände erhalten): gefundene Dinge + was jede Maus trägt
  const COL = (() => { try { const c = JSON.parse(localStorage.getItem('bp_collect') || '{}'); return { found: c.found || [], equip: c.equip || [{}, {}] }; } catch (e) { return { found: [], equip: [{}, {}] }; } })();
  const saveCol = () => { try { localStorage.setItem('bp_collect', JSON.stringify(COL)); } catch (e) {} };
  const colItem = (id) => ST.COLLECT.find((c) => c.id === id);
  function cycleLook(i, kind) {
    const opts = [null, ...ST.COLLECT.filter((c) => c.kind === kind && COL.found.includes(c.id)).map((c) => c.id)];
    if (opts.length < 2) { A.play('nope'); return; }
    const eq = COL.equip[i] || (COL.equip[i] = {}), k = opts.indexOf(eq[kind] || null);
    eq[kind] = opts[(k + 1) % opts.length]; saveCol(); S.shopBought = true; A.play('select'); renderAll();
  }
  function lookHtml(i) {
    const eq = COL.equip[i] || {}, nm = (id, none) => id ? `${colItem(id).icon} ${esc(colItem(id).name)}` : none;
    const hats = ST.COLLECT.filter((c) => c.kind === 'hat' && COL.found.includes(c.id)).length, paints = ST.COLLECT.filter((c) => c.kind === 'paint' && COL.found.includes(c.id)).length;
    if (!hats && !paints) return '';
    return `<div class="sh-look">${hats ? `<span>${gk('tr')} Mütze: <b>${nm(eq.hat, 'keine')}</b></span>` : ''}${paints ? `<span>${gk('sq')} Lack: <b>${nm(eq.paint, 'normal')}</b></span>` : ''}</div>`;
  }
  function saveArcade() { localStorage.setItem('bp_save', JSON.stringify({ level: S.level, diff: S.diff, lives: S.lives, at: Date.now(), players: S.players.map((p) => ({ name: p.name, stats: p.stats, perks: p.perks, missiles: p.missiles || 0, guards: p.guards || 0, mWorld: p.mWorld })) })); }
  const loadArcade = () => { try { return JSON.parse(localStorage.getItem('bp_save') || 'null'); } catch (e) { return null; } };
  function saveStory() { if (S.test) return; localStorage.setItem('bp_story', JSON.stringify({ room: S.room, lives: S.lives, diff: S.diff, t: Math.round(S.storyT), at: Date.now(), stats: S.players.map((p) => p.stats), wallet: S.players.map((p) => p.wallet || 0), shop: S.players.map((p) => p.shop || {}), ult: S.ult || 0, cp: S.cp || null, animals: S.animals || [], camps: S.camps || [], campSeen: S.campSeen || [], healed: S.healed || 0, hurt: !!S.hurtRescue })); }
  // Rastplatz: der Stand beim ersten Erreichen eines Rastplatz-Raums. Bei Game Over gilt wieder genau dieser Stand –
  // Käse und Ausbauten, die danach dazukamen, sind weg.
  const cpSnap = (r) => ({ room: r, wallet: S.players.map((p) => p.wallet || 0), shop: S.players.map((p) => Object.assign({}, p.shop || {})), ult: S.ult || 0, camps: (S.camps || []).slice() });
  const shopCount = (sh) => Object.keys(sh || {}).reduce((a, k) => a + (sh[k] || 0), 0);
  const loadStory = () => { try { return JSON.parse(localStorage.getItem('bp_story') || 'null'); } catch (e) { return null; } };
  const worldOf = (lv) => Math.floor(lv / 5);
  const checkpointOf = (lv) => worldOf(lv) * 5;
  // Liegt ein Rastplatz in einem Bossraum, gilt nach dem Sieg der Raum danach als Rastplatz – sonst müsste man nach einem Game Over den Boss noch einmal schlagen
  const bossRoom = (r) => !!(ST.ROOMS[r] && (ST.ROOMS[r].boss || ST.ROOMS[r].midboss));
  const isCheckpoint = (r) => ST.CHECKPOINTS.includes(r) || (r > 0 && ST.CHECKPOINTS.includes(r - 1) && bossRoom(r - 1));
  const storyCheckpoint = (r) => { for (let c = r; c > 0; c--) if (isCheckpoint(c)) return c; return 0; };
  const maxLives = () => Math.max(5, E.DIFF[S.diff].lives);
  const storyLives = () => ({ leicht: 5, normal: 4, schwer: 3 })[S.diff] || 4;
  const hearts = (n, max) => '<span class="heart">' + '♥'.repeat(Math.max(0, n)) + '</span><span class="heart off">' + '♥'.repeat(Math.max(0, (max || maxLives()) - n)) + '</span>';
  const fmtTime = (s) => { s = Math.round(s || 0); const m = Math.floor(s / 60); return m + ':' + String(s % 60).padStart(2, '0') + ' Min'; };
  const fmtDate = (t) => { try { return new Date(t).toLocaleString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } };
  function addLife(why) {
    const max = S.mode === 'story' ? storyLives() + 2 : maxLives();
    if (S.lives >= max) { toast('♥ ' + why + ' – Leben sind schon voll!'); return; }
    S.lives++; toast('♥ <b>+1 Leben</b> – ' + why, 'perk'); A.play('extra');
  }

  // ---------- Hinweise ----------
  let bannerT = null;
  function banner(msg, kind = 'err', ms = 5000) {
    const b = $('banner'); b.textContent = msg; b.className = 'banner' + (kind === 'info' ? ' info' : '');
    clearTimeout(bannerT); bannerT = setTimeout(() => b.classList.add('hidden'), ms);
  }
  // Hinweise stehen neben dem Spielfeld (oder darunter) und bleiben lange genug zum Lesen
  function toast(html, cls) {
    const box = $('toasts'); if (!box) return;
    const el = document.createElement('div'); el.className = 'toast ' + (cls || ''); el.innerHTML = '<span class="tx">' + html + '</span>';
    box.prepend(el);
    const max = box.classList.contains('bottom') ? 2 : 5;
    while (box.children.length > max) box.lastElementChild.remove();
    const ms = cls === 'perk' ? 12000 : 9000;
    setTimeout(() => el.classList.add('out'), ms);
    setTimeout(() => el.remove(), ms + 600);
  }
  // Erzähler und Rufe: nur Brabbel-Stimme (keine Sprachausgabe), der Text steht im Bild
  function say(text, who) {
    if (!S.voice || !text) return;
    const txt = text.replace(/[„“]/g, ''), voice = who || 'erzaehler'; let k = 0;
    const iv = setInterval(() => { const ch = txt[k++]; if (!ch) return clearInterval(iv); if (/[a-zäöüß]/i.test(ch) && k % 2 === 0) A.blip(voice, ch, k); }, 34);
  }

  // ---------- Darstellung ----------
  const renderer = new TankRenderer($('cv'));
  function showScreen(id) {
    if (id !== 'game' && typeof bfReset === 'function') bfReset();
    if (id !== 'menu' && S.nameEd) [0, 1].forEach((i) => nameClose(i, true));
    S.screen = id;
    ['splash', 'menu', 'game'].forEach((s) => $(s).classList.toggle('hidden', s !== id));
    $('bg').classList.toggle('hidden', id === 'game'); document.body.classList.toggle('ingame', id === 'game');
    if (window.Bg3D && Bg3D.ok) Bg3D.pause(id === 'game');
  }
  function layout() {
    // Das Spielfeld nutzt die ganze Fläche; Anzeige und Hinweise liegen durchsichtig darüber.
    const arena = document.querySelector('.arena'), box = $('toasts');
    const r = arena.getBoundingClientRect();
    if (r.width < 10) return;
    const hud = document.querySelector('.hud').getBoundingClientRect();
    renderer.hudH = Math.max(0, hud.bottom);
    renderer.resize(Math.floor(r.width), Math.floor(r.height));
    const side = (renderer.ox - renderer.ts * 0.35) / (renderer.dpr || 1);
    if (side >= 220) { box.className = 'toasts side'; box.style.width = Math.min(340, side - 16) + 'px'; box.style.top = (hud.bottom + 12) + 'px'; }
    else { box.className = 'toasts bottom'; box.style.width = ''; box.style.top = ''; }
  }
  window.addEventListener('resize', () => { if (S.screen === 'game') layout(); });

  // ---------- Controller-Tasten (Symbole wie auf dem Controller) ----------
  const GL = { l3: ['L3', 'gst'], x: ['✕', 'gx'], o: ['○', 'go'], sq: ['□', 'gsq'], tr: ['△', 'gtr'], l1: ['L1', 'gsh'], r1: ['R1', 'gsh'], l2: ['L2', 'gsh'], r2: ['R2', 'gsh'], opt: ['☰', 'gsh'], ls: ['L', 'gst'], rs: ['R', 'gst'], ud: ['▲▼', 'gdp'], lr: ['◀▶', 'gdp'] };
  const gk = (k) => `<span class="glyph ${GL[k][1]}">${GL[k][0]}</span>`;
  // Texte mit Tastenhinweisen gibt es in zwei Fassungen: Wer allein spielt, hat beide Fähigkeiten (△ EMP, ○ Bohrer)
  const solo = (o, k) => (S.players.length === 1 && o[k + '1']) || o[k];
  const CONTROLS = [
    ['ls', 'Fahren', 'Linker Stick'], ['rs', 'Zielen', 'Rechter Stick – der Turm folgt weich, kleine Zielhilfe'],
    ['r2', 'Schießen', 'R2 (ohne Mörser auch R1) – gedrückt halten = Dauerfeuer'], ['l1', 'Rakete', 'L1 zwei Sekunden halten – fliegt durch Wände'], ['r1', 'Mörser', 'R1 halten: Der Zielkreis wandert in Turmrichtung hin und zurück. Loslassen wirft die Granate im hohen Bogen über alle Mauern'],
    ['l2', 'Mine legen', 'explodiert nach Zeit oder wenn ein Gegner nah kommt'], ['l3', 'Boost', 'Linken Stick drücken (L3): ein paar Sekunden viel schneller – eine Ladung pro Raum'], ['sq', 'Abwehrschild', '4 s unverwundbar, Schüsse prallen zurück'],
    ['tr', 'Spezialfähigkeit (Story)', 'Spieler 1: EMP-Granate werfen · Spieler 2: Bohrer (halten) · allein: △ EMP-Granate, ○ Bohrer'], ['ls', 'Mausfreunde (Story)', 'L3 + R3 (beide Sticks gleichzeitig drücken), wenn die 🐭-Leiste voll ist – dann zielen: Die Mäuse stürmen in einer breiten Bahn los, was dort steht, verpufft'], ['opt', 'Pause', 'Menü mit Steuerung und Optionen'],
    ['x', 'Bestätigen / Los', 'auch: Gegner-Vorschau beenden, Szenen überspringen'],
  ];
  const TIPS = [
    ['🟡', 'Schüsse prallen ab – die Punkte hinter einem Geschoss zeigen, wie oft noch.'],
    ['⛑️', 'Wiederbeleben: neben das Wrack des Partners fahren und stehen bleiben – der Werkzeugarm repariert.'],
    ['💥', 'Team-Combo: Rakete in die Glut der Partner-Rakete = Mega-Explosion.'],
    ['🔴', 'Rote Kreise am Boden: Dort schlägt gleich eine Bombe ein!'],
    ['🌊', 'Wasser: Panzer kommen nicht durch, Schüsse fliegen drüber.'],
    ['❓', 'Goldene ?-Kisten (2 Treffer) und Gegner lassen Extras fallen.'],
  ];
  const TYPE_ORDER = ['rost', 'kiesel', 'blitz', 'maulwurf', 'hornisse', 'quer', 'brummer', 'phantom', 'funke', 'ritter', 'plumps', 'matrjoschka', 'mini', 'schrauber', 'flieger', 'lauerer', 'wiesel', 'waechter', 'kommandant', 'sandbaron', 'kuschel', 'professor', 'titan', 'koenig', 'grube', 'krabbe', 'drache', 'kroete', 'pumpe', 'schatten', 'rotpelz', 'hochnase', 'uhu', 'frostig', 'grimm', 'baron'];
  function tankIcon(color, accent, size = 30) {
    return `<svg class="ticon" width="${size}" height="${size}" viewBox="0 0 30 30"><rect x="3" y="5" width="24" height="5" rx="2" fill="#2a2a2e"/><rect x="3" y="20" width="24" height="5" rx="2" fill="#2a2a2e"/><rect x="5" y="8" width="20" height="14" rx="3" fill="${color}" stroke="rgba(0,0,0,.35)"/><circle cx="14" cy="15" r="5" fill="${color}" stroke="rgba(0,0,0,.4)"/>${accent ? `<circle cx="14" cy="15" r="2" fill="${accent}"/>` : ''}<rect x="17" y="13.5" width="11" height="3" rx="1" fill="rgba(0,0,0,.45)"/></svg>`;
  }
  const foeIcon = (t, size) => tankIcon(E.TYPES[t].color, E.TYPES[t].accent, size);

  // ---------- Menüs (Hauptmenü und Pause teilen sich die Logik) ----------
  // Seite: {title, items:[{label, sub?, val?()->string, change?(dir), act?(), info?()->html, off?()}]}
  function Menu(listEl, infoEl, onRender) {
    this.stack = []; this.listEl = listEl; this.infoEl = infoEl; this.onRender = onRender;
  }
  Menu.prototype.open = function (page, keep) { if (!keep) this.stack = []; page.i = page.i || 0; this.stack.push(page); this.render(true); };
  Menu.prototype.page = function () { return this.stack[this.stack.length - 1]; };
  Menu.prototype.items = function () { return this.page().items().filter((it) => !(it.hide && it.hide())); };
  Menu.prototype.move = function (d) {
    const its = this.items(), p = this.page(); if (!its.length) return;
    let i = p.i; for (let k = 0; k < its.length; k++) { i = (i + d + its.length) % its.length; if (!(its[i].off && its[i].off())) break; }
    if (i !== p.i) { p.i = i; A.play('nav'); this.render(false); }
  };
  Menu.prototype.change = function (d) { const it = this.items()[this.page().i]; if (it && it.change) { it.change(d); A.play('nav'); this.render(false); } };
  Menu.prototype.ok = function () {
    const it = this.items()[this.page().i]; if (!it || (it.off && it.off())) return;
    if (it.change && !it.act) { it.change(1); A.play('nav'); this.render(false); return; }
    if (it.act) { A.play('select'); it.act(); }
  };
  Menu.prototype.back = function () { if (this.stack.length > 1) { this.stack.pop(); A.play('back'); this.render(true); return true; } return false; };
  Menu.prototype.render = function (fresh) {
    const p = this.page(); if (!p) return;
    const its = this.items(); if (p.i >= its.length) p.i = Math.max(0, its.length - 1);
    const h = (p.title ? `<div class="ml-title">${esc(p.title)}</div>` : '') + its.map((it, k) => {
      const v = it.val ? `<span class="ml-val">${it.change ? '<i>◀</i>' : ''}${it.val()}${it.change ? '<i>▶</i>' : ''}</span>` : '';
      return `<div class="ml-it ${k === p.i ? 'on' : ''} ${it.off && it.off() ? 'off' : ''} ${fresh ? 'in' : ''}" style="--d:${k * 45}ms"><span class="ml-lbl">${it.icon ? `<span class="ml-ic">${it.icon}</span>` : ''}${it.label}${it.sub ? `<small>${it.sub}</small>` : ''}</span>${v}</div>`;
    }).join('');
    this.listEl.innerHTML = h;
    const cur = its[p.i];
    if (this.infoEl) { const ih = cur && cur.info ? cur.info() : ''; if (this.infoEl.dataset.k !== ih) { this.infoEl.dataset.k = ih; this.infoEl.innerHTML = ih; this.infoEl.classList.remove('fade'); void this.infoEl.offsetWidth; this.infoEl.classList.add('fade'); } }
    if (this.onRender) this.onRender();
  };

  // ---------- Hauptmenü ----------
  const menu = new Menu($('mList'), $('mInfo'), () => renderChips());
  function storyInfo() {
    const sv = loadStory();
    const st = sv ? `<div class="save-card"><div class="sc-h">💾 Spielstand</div><div class="sc-r"><b>Raum ${sv.room + 1} / ${ST.ROOMS.length}</b> · ${esc(ST.ROOMS[Math.min(sv.room, ST.ROOMS.length - 1)].name)}</div><div class="sc-r">${hearts(sv.lives, storyLives())} · ${esc(BP.DIFF_NAMES[sv.diff] || '')}</div>${sv.wallet ? `<div class="sc-r">${sv.wallet.map((w, i) => `🧀 <b>${w}</b> ${esc((ST.MICE[i] || {}).name || '')}`).join(' · ')}</div>` : ''}<div class="sc-r muted">Spielzeit ${fmtTime(sv.t)} · gespeichert ${esc(fmtDate(sv.at))}</div><div class="sc-bar"><i style="width:${Math.round(100 * sv.room / ST.ROOMS.length)}%"></i></div></div>` : '<div class="save-card empty">Noch kein Spielstand – startet ein neues Abenteuer!</div>';
    return `<div class="inf-art story"><canvas id="infArt" width="1120" height="520"></canvas></div><h2>Die Jagd auf Baron Krawall</h2><p>Der fiese Baron Krawall hat das kleine Rehkitz Pünktchen verletzt. Zwei mutige Mäuse springen in ihre Blechpanzer und jagen ihn durch den Zauberwald bis zu seiner Burg – Raum für Raum, mit Rätseln und neuen Gegnern.</p><p>Krümel und Flocke sammeln unterwegs Käse und bauen damit in der <b>Käse-Werkstatt</b> ihre Panzer aus – vom kleinen Blechpanzer bis zum Kampfroboter.</p><p class="muted">${ST.ROOMS.length} Räume · ca. 20 Minuten · speichert nach jedem Raum</p>${st}`;
  }
  function arcadeInfo() {
    const sv = loadArcade();
    return `<div class="inf-art arcade">${WORLDS.map((w, i) => `<span class="wchip ${sv && worldOf(sv.level) >= i ? 'on' : ''}">${i + 1}</span>`).join('')}</div><h2>Arcade</h2><p>${LEVELS.length} Missionen in ${WORLDS.length} Welten – jede fünfte mit Endboss. Leben teilen, Abzeichen freischalten, so weit kommen wie möglich.</p>${sv && sv.level > 0 ? `<div class="save-card"><div class="sc-h">💾 Spielstand</div><div class="sc-r"><b>Mission ${sv.level + 1}</b> · ${esc(WORLDS[worldOf(sv.level)].name)}</div><div class="sc-r">${hearts(sv.lives)} · ${esc(BP.DIFF_NAMES[sv.diff] || '')}</div><div class="sc-r muted">gespeichert ${esc(fmtDate(sv.at))}</div><div class="sc-bar"><i style="width:${Math.round(100 * sv.level / LEVELS.length)}%"></i></div></div>` : '<div class="save-card empty">Noch kein Spielstand.</div>'}`;
  }
  const needPlayers = () => !S.players.length;
  const noPl = () => needPlayers() ? 'Erst ✕ drücken zum Mitspielen' : '';
  function mainPage() {
    return { title: '', items: () => [
      { icon: '📖', label: 'Story', sub: 'Die Jagd auf Baron Krawall', info: storyInfo, act: () => menu.open(storyPage(), true) },
      { icon: '🕹️', label: 'Arcade', sub: `${LEVELS.length} Missionen`, info: arcadeInfo, act: () => menu.open(arcadePage(), true) },
      { icon: '⚙️', label: 'Optionen', sub: 'Schwierigkeit, Ton, Farben', info: () => `<h2>Optionen</h2><p>Schwierigkeit, Eigenbeschuss, Musik, Effekte, Brabbel-Stimmen und Panzerfarben.</p><p class="muted">Mit ◀ ▶ ändern.</p>`, act: () => menu.open(optionsPage(), true) },
      { icon: '📘', label: 'Handbuch', sub: 'Steuerung, Gegner, Extras', info: () => `<h2>Handbuch</h2><p>Alles über Steuerung, Extras, Gegner und geheime Abzeichen.</p>`, act: () => menu.open(manualPage(), true) },
      { icon: '🎵', label: 'Soundtrack', sub: 'Musik & Geräusche anhören', info: () => '<h2>Soundtrack</h2><p>Alle Marschlieder und Geräusche zum Anhören.</p>', act: () => { location.href = 'musik.html'; } },
      { icon: '←', label: 'Zur Spieleauswahl', info: () => '<h2>Spieleabend</h2><p>Zurück zur Auswahl aller Spiele.</p>', act: () => toHub() },
    ] };
  }
  function storyPage() {
    return { title: 'Story', items: () => {
      const sv = loadStory();
      return [
        { icon: '▶', label: 'Fortsetzen', sub: sv ? `Raum ${sv.room + 1} · ${esc(ST.ROOMS[Math.min(sv.room, ST.ROOMS.length - 1)].name)}` : '', hide: () => !sv, off: needPlayers, info: storyInfo, act: () => launch(() => startStory(sv.room, sv), true) },
        { icon: '✨', label: 'Neues Abenteuer', sub: sv ? 'überschreibt den Spielstand' : 'mit Zwischensequenz', off: needPlayers, info: storyInfo, act: () => launch(() => startStory(0, null), true) },
        { icon: '🎓', label: 'Schwierigkeit', val: () => BP.DIFF_NAMES[S.diff], change: (d) => cycleDiff(d), info: storyInfo },
        { icon: '🛠️', label: 'Testmodus', val: () => `Raum ${(S.testRoom || 0) + 1} · ${esc(ST.ROOMS[S.testRoom || 0].name)}`, change: (d) => { const n = ST.ROOMS.length; S.testRoom = ((S.testRoom || 0) + d + n) % n; }, off: needPlayers, info: () => '<h2>Testmodus</h2><p>Zum Ausprobieren: Mit ◀ ▶ den Raum wählen, mit ✕ starten.</p><p>Ihr seid <b>unverwundbar</b>, habt <b>alle Waffen</b> und <b>9999 Käse</b>, die Türen stehen offen. In der Pause springt ihr zum nächsten oder vorigen Raum.</p><p class="muted">Der Testmodus ändert euren Spielstand nicht.</p>', act: () => launch(() => startTest(S.testRoom || 0), true) },
        { icon: '📖', label: 'So geht\'s', sub: 'Steuerung, Herzen, Rastplätze, Käse', info: () => '<h2>So geht\'s</h2><p>Sechs kurze Seiten: Steuerung, Wiederbeleben, Rastplätze, Käse und Werkstatt, Fähigkeiten und die Mausfreunde.</p>', act: () => openGuide() },
        { icon: '←', label: 'Zurück', act: () => menu.back() },
      ];
    } };
  }
  function arcadePage() {
    return { title: 'Arcade', items: () => {
      const sv = loadArcade();
      return [
        { icon: '▶', label: 'Weiterspielen', sub: sv && sv.level > 0 ? `ab Mission ${sv.level + 1}` : '', hide: () => !(sv && sv.level > 0), off: needPlayers, info: arcadeInfo, act: () => launch(() => continueArcade()) },
        { icon: '✨', label: 'Neues Spiel', sub: 'ab Mission 1', off: needPlayers, info: arcadeInfo, act: () => launch(() => startCampaign(0)) },
        { icon: '🎓', label: 'Schwierigkeit', val: () => BP.DIFF_NAMES[S.diff], change: (d) => cycleDiff(d), info: arcadeInfo },
        { icon: '←', label: 'Zurück', act: () => menu.back() },
      ];
    } };
  }
  function cycleDiff(d) { const ks = Object.keys(E.DIFF), k = ks.indexOf(S.diff); S.diff = ks[(k + d + ks.length) % ks.length]; localStorage.setItem('bp_diff', S.diff); }
  const onOff = (v) => v ? 'an' : 'aus';
  function optionItems(inGame) {
    return [
      { icon: '🎓', label: 'Schwierigkeit', hide: () => inGame, val: () => BP.DIFF_NAMES[S.diff], change: (d) => cycleDiff(d), info: () => '<h2>Schwierigkeit</h2><p><b>Leicht:</b> mehr Leben, Gegner langsamer, Wiedereinstieg nach Zeit.<br><b>Normal:</b> wie gedacht.<br><b>Schwer:</b> wenig Leben, schnelle Gegner.</p>' },
      { icon: '🎯', label: 'Eigenbeschuss', hide: () => inGame, val: () => onOff(S.ff), change: () => { S.ff = !S.ff; localStorage.setItem('bp_ff', S.ff ? '1' : '0'); }, info: () => '<h2>Eigenbeschuss</h2><p>Wenn an, können eigene Abpraller und der Partner euch treffen.</p>' },
      { icon: '🎵', label: 'Musik', val: () => onOff(A.musicOn), change: () => A.setMusic(!A.musicOn) },
      { icon: '💥', label: 'Effekte', val: () => onOff(A.sfxOn), change: () => A.setSfx(!A.sfxOn) },
      { icon: '🔊', label: 'Geräusche', val: () => A.recOn ? 'Gemischt' : 'Klassisch', change: () => { A.setRec(!A.recOn); setTimeout(() => A.play('clang'), 120); setTimeout(() => A.play('crate'), 520); }, info: () => '<h2>Geräusche</h2><p><b>Aufnahmen:</b> Schüsse, Einschläge, Explosionen und Menü-Klicks kommen aus aufgenommenen Geräuschen.<br><b>Klassisch:</b> die bisherigen, selbst erzeugten Klänge.</p><p class="muted">Beim Umschalten hört ihr zum Vergleich einen Schuss und eine Explosion.</p>' },
      { icon: '📳', label: 'Vibration', val: () => ['Aus', 'Sanft', 'Normal', 'Stark'][S.rumble], change: (d) => { S.rumble = (S.rumble + (d < 0 ? 3 : 1)) % 4; localStorage.setItem('bp_rumble', S.rumble); S.players.forEach((p, k) => rumble(k, 0.5, 0.8, 220)); }, info: () => '<h2>Vibration</h2><p>Der Controller rumpelt bei Schüssen, Treffern, Explosionen, beim Fahren und in besonderen Story-Momenten.</p><p class="muted">Klappt am PC und Mac in Chrome oder Edge. Das iPad kann im Browser leider nicht vibrieren.</p>' + rumbleInfo() + '<p class="muted">Mit ◀ ▶ umschalten: Dann rumpelt der Controller einmal zur Probe. Bleibt er trotz ✅ still, hilft oft das USB-Kabel statt Bluetooth, oder ein anderes Programm (z. B. Steam) hält den Controller fest.</p>' },
      { icon: '🗣️', label: 'Brabbel-Stimmen', val: () => onOff(S.voice), change: () => { S.voice = !S.voice; localStorage.setItem('bp_voice', S.voice ? '1' : '0'); }, info: () => '<h2>Brabbel-Stimmen</h2><p>Figuren und Erzähler brabbeln in ihrer eigenen Fantasiesprache, der Text steht dazu im Bild.</p>' },
      { icon: '🎨', label: 'Farbe Spieler 1', hide: () => inGame, val: () => `<i class="swd" style="background:${pc(0)}"></i>${esc(colorName(pc(0)))}`, change: (d) => cycleColor(0, d) },
      { icon: '🎨', label: 'Farbe Spieler 2', hide: () => inGame, val: () => `<i class="swd" style="background:${pc(1)}"></i>${esc(colorName(pc(1)))}`, change: (d) => cycleColor(1, d) },
      { icon: '🎮', label: 'Controller neu zuordnen', hide: () => inGame, info: () => '<h2>Controller neu zuordnen</h2><p>Alle Spieler verlassen die Runde. Danach drückt jeder wieder ✕.</p>', act: () => { S.players = []; online.clear(); A.play('back'); menu.render(false); } },
    ];
  }
  function optionsPage() { return { title: 'Optionen', items: () => optionItems(false).concat([{ icon: '←', label: 'Zurück', act: () => menu.back() }]) }; }
  function controlsHtml() {
    return `<div class="ctl-list">${CONTROLS.map(([k, a, b], i) => `<div class="ctl" style="--d:${i * 60}ms">${gk(k)}<div><b>${a}</b><small>${b}</small></div></div>`).join('')}</div>`;
  }
  function manualPage() {
    const got = new Set(); S.players.forEach((p) => (p.perks || []).forEach((k) => got.add(k)));
    return { title: 'Handbuch', items: () => [
      { icon: '🎮', label: 'Steuerung', info: () => `<h2>Steuerung</h2>${controlsHtml()}` },
      { icon: '💡', label: 'Tipps', info: () => `<h2>Tipps</h2><div class="ctl-list">${TIPS.map(([i, t], k) => `<div class="ctl" style="--d:${k * 60}ms"><span class="tipi">${i}</span><div><small>${t}</small></div></div>`).join('')}</div>` },
      { icon: '🎁', label: 'Extras', info: () => `<h2>Extras</h2><div class="items" id="itemList"></div>` },
      { icon: '🪖', label: 'Gegner', info: () => `<h2>Gegner</h2><div class="roster">${TYPE_ORDER.filter((t) => !E.TYPES[t].boss && t !== 'mini').map((t, k) => `<div class="rfoe" style="--d:${k * 30}ms">${foeIcon(t, 34)}<div><b>${esc(E.TYPES[t].name)}</b><span>${esc(E.TYPES[t].desc)}</span></div></div>`).join('')}</div>` },
      { icon: '🎁', label: 'Sammelalbum', sub: `${COL.found.length} von ${ST.COLLECT.length} gefunden`, info: () => `<h2>Sammelalbum</h2><p class="muted">In 15 Story-Räumen liegt ein Geschenk versteckt – meist in der hintersten Ecke. Mützen und Lacke tragt ihr ab der Käse-Werkstatt (△ / □).</p><div class="album">${ST.COLLECT.map((c, k) => COL.found.includes(c.id) ? `<div class="al on" style="--d:${k * 40}ms"><span>${c.icon}</span><div><b>${esc(c.name)}</b>${c.text ? `<small>${esc(c.text)}</small>` : `<small>${c.kind === 'hat' ? 'Mütze' : 'Lackierung'}</small>`}</div></div>` : `<div class="al" style="--d:${k * 40}ms"><span>❔</span><div><b>???</b><small>Versteckt in Raum ${c.room + 1}: ${esc(ST.ROOMS[c.room].name)}</small></div></div>`).join('')}</div>` },
      { icon: '🏅', label: 'Geheime Abzeichen', sub: 'nur Arcade', info: () => `<h2>Geheime Abzeichen</h2><div class="perks">${Object.entries(E.PERKS).map(([k, P]) => got.has(k) ? `<div class="pk on"><span>${P.icon}</span><div><b>${esc(P.name)}</b><small>${esc(P.desc)}</small></div></div>` : `<div class="pk"><span>🔒</span><div><b>???</b><small>${esc(P.hint)}</small></div></div>`).join('')}</div>` },
      { icon: '←', label: 'Zurück', act: () => menu.back() },
    ] };
  }
  // ---------- Spielernamen: Jede Maus tippt ihren Namen mit dem Controller (oder am PC mit der Tastatur) ----------
  const NAME_KEYS = ['ABCDEFGHIJ', 'KLMNOPQRST', 'UVWXYZÄÖÜ-'], NAME_ACT = [['del', '⌫ Löschen'], ['rnd', '🎲 Zufall'], ['ok', '✓ Fertig']], NAME_MAX = 10;
  const NAME_FUN = ['Käsekralle', 'Flitzer', 'Brösel', 'Pfeffer', 'Knuspi', 'Turbo', 'Wirbel', 'Pfötchen', 'Nusskeks', 'Schnurri', 'Funke', 'Bolzen', 'Krawumm', 'Zimt', 'Mohnkorn', 'Rakete', 'Krümelchen', 'Haselnuss'];
  const savedNames = () => { try { const a = JSON.parse(localStorage.getItem('bp_names') || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
  const cleanName = (t) => String(t || '').replace(/[^A-Za-zÄÖÜäöüß0-9 \-]/g, '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX);
  const nameEd = (i) => (S.nameEd && S.nameEd[i]) || null;
  function nameOpen(i) { const p = S.players[i]; if (!p || S.screen !== 'menu') return; S.nameEd = S.nameEd || []; S.nameEd[i] = { text: /^Spieler \d$/.test(p.name) ? '' : p.name, r: 0, c: 0 }; A.play('select'); renderChips(); }
  function nameClose(i, quiet) { // übernimmt, was dasteht; leer = „Spieler N“
    const ed = nameEd(i), p = S.players[i]; if (!ed) return;
    if (p) { p.name = cleanName(ed.text) || 'Spieler ' + (i + 1); const a = savedNames(); a[i] = p.name; try { localStorage.setItem('bp_names', JSON.stringify(a)); } catch (e) {} }
    S.nameEd[i] = null; if (!quiet) { A.play('solved'); renderChips(); }
  }
  function nameType(i, ch) { const ed = nameEd(i); if (!ed) return; if (ed.text.length >= NAME_MAX) { A.play('nope'); return; } const up = !ed.text.length || /[ \-]$/.test(ed.text); ed.text += up ? ch.toUpperCase() : ch.toLowerCase(); A.play('nav'); renderChips(); }
  function nameDel(i) { const ed = nameEd(i); if (!ed) return; if (!ed.text.length) { A.play('nope'); return; } ed.text = ed.text.slice(0, -1); A.play('back'); renderChips(); }
  function nameRnd(i) { const ed = nameEd(i); if (!ed) return; const other = (S.players[1 - i] || {}).name; let n; do { n = NAME_FUN[(Math.random() * NAME_FUN.length) | 0]; } while (n === ed.text || n === other); ed.text = n; A.play('select'); renderChips(); }
  function nameOk(i) { const ed = nameEd(i); if (!ed) return; if (ed.r < 3) nameType(i, NAME_KEYS[ed.r][ed.c]); else { const act = NAME_ACT[ed.c][0]; if (act === 'del') nameDel(i); else if (act === 'rnd') nameRnd(i); else nameClose(i); } }
  const nameCtl = (i) => ({
    move(d) { const ed = nameEd(i); if (!ed) return; const r = (ed.r + d + 4) % 4; if (r === 3 && ed.r < 3) ed.c = Math.min(2, Math.floor(ed.c / 10 * 3)); else if (r < 3 && ed.r === 3) ed.c = [1, 5, 8][ed.c]; ed.r = r; A.play('nav'); renderChips(); },
    change(d) { const ed = nameEd(i); if (!ed) return; const n = ed.r < 3 ? 10 : 3; ed.c = (ed.c + d + n) % n; A.play('nav'); renderChips(); },
  });
  addEventListener('keydown', (e) => { // am PC: einfach lostippen (gilt für das erste offene Namensfeld)
    if (S.screen !== 'menu' || !S.nameEd) return; const i = S.nameEd.findIndex((x) => x); if (i < 0) return;
    if (e.key === 'Enter') nameClose(i); else if (e.key === 'Backspace') nameDel(i); else if (e.key.length === 1 && /[A-Za-zÄÖÜäöüß\- ]/.test(e.key)) { const ed = nameEd(i); if (e.key === ' ') { if (ed.text.length && ed.text.length < NAME_MAX && !/ $/.test(ed.text)) { ed.text += ' '; renderChips(); } } else nameType(i, e.key); } else return;
    e.preventDefault();
  });
  function nameEdHtml(i) {
    const ed = nameEd(i), txt = ed.text;
    const rows = NAME_KEYS.map((row, r) => `<div class="ne-row">${[...row].map((ch, c) => `<span class="ne-k ${ed.r === r && ed.c === c ? 'on' : ''}">${ch}</span>`).join('')}</div>`).join('');
    const acts = `<div class="ne-row act">${NAME_ACT.map(([, lab], c) => `<span class="ne-k ${ed.r === 3 && ed.c === c ? 'on' : ''}">${lab}</span>`).join('')}</div>`;
    return `<div class="nameed" style="--pc:${pc(i)}"><div class="ne-h">Wie heißt du, Spieler ${i + 1}?</div><div class="ne-f">${esc(txt)}<i class="ne-cur"></i><small>${txt.length}/${NAME_MAX}</small></div>${rows}${acts}<div class="ne-help">${gk('x')} Buchstabe <span class="sep"></span>${gk('sq')} Löschen <span class="sep"></span>${gk('tr')} Zufall <span class="sep"></span>${gk('o')} Fertig</div></div>`;
  }
  function renderChips() {
    $('chips').innerHTML = [0, 1].map((i) => {
      const p = S.players[i], ed = nameEd(i);
      return `<div class="chip ${p ? 'on' : ''} ${ed ? 'edit' : ''}" style="--pc:${pc(i)}">${tankIcon(p ? pc(i) : '#555', null, 30)}<div><b>${p ? esc(ed ? cleanName(ed.text) || 'Spieler ' + (i + 1) : p.name) : 'Spieler ' + (i + 1)}</b><span>${p ? (ed ? '✏️ Name eingeben …' : '🎮 bereit · ' + gk('tr') + ' Name') : 'Controller: ✕ drücken'}</span></div></div>`;
    }).join('');
    $('nameLayer').innerHTML = [0, 1].map((i) => nameEd(i) ? nameEdHtml(i) : '').join('');
    $('mHelp').innerHTML = `${gk('ud')} Auswählen <span class="sep"></span>${gk('x')} Bestätigen <span class="sep"></span>${gk('o')} Zurück <span class="sep"></span>${gk('lr')} Ändern`;
    const il = $('itemList'); if (il && !il.dataset.done) renderItems(il);
    const art = $('infArt'); if (art && !art.dataset.done) { art.dataset.done = '1'; drawInfoArt(art); }
  }
  function drawInfoArt(cv) { // Standbild aus der Story: ein fertiges Bild. Früher wurde es hier live in 3D gerechnet – das hielt Menü und Musik sekundenlang an.
    const c = cv.getContext('2d');
    const alt = () => { try { ST.drawIntro(c, cv.width, cv.height, 31.2, [pc(0), pc(1)]); } catch (e) {} c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(0, cv.height * 0.78, cv.width, cv.height * 0.22); };
    if (!infoArt) { infoArt = new Image(); infoArt.src = 'tex/story-art.jpg?v=1'; }
    const draw = () => { if (cv.isConnected) c.drawImage(infoArt, 0, 0, cv.width, cv.height); };
    if (infoArt.complete && infoArt.naturalWidth) draw(); else { infoArt.addEventListener('load', draw, { once: true }); infoArt.addEventListener('error', alt, { once: true }); }
  }
  function renderItems(box) {
    box.dataset.done = '1';
    const mk = () => { const cv = document.createElement('canvas'); cv.width = cv.height = 88; return cv; };
    const crate = document.createElement('div'), cv0 = mk();
    window.tankItemCrate(cv0.getContext('2d'), 8, 6, 72, 10, false);
    crate.appendChild(cv0); crate.insertAdjacentHTML('beforeend', '<span><b>?-Kiste</b><small>2× treffen oder sprengen</small></span>');
    box.appendChild(crate);
    Object.entries(E.PICKUPS).forEach(([k, P]) => {
      const d = document.createElement('div'), cv = mk();
      window.tankItemIcon(cv.getContext('2d'), k, 44, 44, 38);
      d.appendChild(cv); d.insertAdjacentHTML('beforeend', `<span><b>${esc(P.name)}</b><small>${esc(P.desc)}</small></span>`);
      box.appendChild(d);
    });
  }
  // Weiche Übergänge: kurz schwarz abblenden, umschalten, wieder aufblenden (versteckt das Umbauen der Szene)
  let launching = false, infoArt = null;
  function fade(on, ms) { const f = $('fade'); f.style.transitionDuration = (ms || 500) + 'ms'; f.classList.toggle('on', !!on); }
  // need3d: Vor einer Story wird im Schwarz alles für die 3D-Szenen auf die Grafikkarte geladen (einmal je Sitzung).
  // Dauert das länger als einen Moment, zeigt das Schwarz ein kleines Ladezeichen.
  function launch(fn, need3d) {
    if (launching) return; launching = true;
    A.play('enter'); fade(true, 650);
    const f = $('fade'), go = () => { try { fn(); } finally { launching = false; f.classList.remove('busy'); settle(() => fade(false, 900)); } };
    setTimeout(() => {
      if (!need3d) return go();
      const sign = setTimeout(() => f.classList.add('busy'), 500);
      prep3d(true).then(() => { clearTimeout(sign); go(); });
    }, 700);
  }
  // Erst aufblenden, wenn das neue Bild wirklich läuft: Das erste Bild einer Szene oder eines Raums baut oft noch auf und dauert länger.
  // Gewartet wird im Schwarz, bis zwei Bilder hintereinander zügig kamen (höchstens 1,5 s) – so sieht man kein Stocken.
  function settle(done) {
    const t0 = performance.now(); let last = t0, ok = 0, fin = false;
    const go = () => { if (!fin) { fin = true; done(); } };
    const f = (t) => { ok = t - last < 50 ? ok + 1 : 0; last = t; if (ok >= 2 || t - t0 > 1500) go(); else requestAnimationFrame(f); };
    requestAnimationFrame(f); setTimeout(go, 1800); // Sicherung, falls der Browser gerade keine Bilder liefert (Fenster im Hintergrund)
  }
  function toHub() {
    if (launching) return; launching = true;
    // Das Menü zoomt nach hinten weg, der Hintergrund bleibt stehen; die Spieleauswahl zeigt dieselbe Welt im selben Bild weiter
    A.play('back'); document.body.classList.add('leaving');
    setTimeout(() => A.ambient(false), 120);
    setTimeout(() => { try { sessionStorage.setItem('sa_jump', String(Date.now())); } catch (e) {} if (window.Bg3D && Bg3D.ok && Bg3D.save) Bg3D.save(); location.href = '../'; }, 400);
  }
  function toMenu() {
    S.test = false; document.body.classList.remove('testmode');
    S.paused = false; game = null; S.phase = 'none'; pauseMenu.stack = [];
    $('overlay').innerHTML = ''; $('overlay').classList.add('hidden'); $('cut').classList.add('hidden');
    
    A.stopMusic(); A.engine(0, 0); A.missile(0, 0); A.rotor(0, 0); A.ambient(true);
    showScreen('menu'); menu.open(mainPage());
  }

  // ---------- Pausenmenü ----------
  const pauseMenu = new Menu(document.createElement('div'), null);
  function openPause() {
    if (game) game.players.forEach((gp, k) => { game.chargeMissile(k, false); game.setDrill(k, false); if (gp.mortOn) { gp.mortOn = false; gp.mortT = 0; } });
    S.paused = true; A.play('pauseon');
    pauseMenu.listEl = document.createElement('div');
    pauseMenu.open({ title: 'Pause', items: () => [
      { icon: '▶', label: 'Weiter', act: () => resume() },
      { icon: '↺', label: S.mode === 'story' ? 'Raum neu starten' : 'Mission neu starten', sub: 'kostet kein Leben', act: () => { S.paused = false; if (S.mode === 'story') startRoom(S.room); else startLevel(S.level); } },
      { icon: '⏭️', label: 'Nächster Raum', sub: 'Testmodus', hide: () => !(S.test && S.mode === 'story' && S.room < ST.ROOMS.length - 1), act: () => testJump(1) },
      { icon: '⏮️', label: 'Voriger Raum', sub: 'Testmodus', hide: () => !(S.test && S.mode === 'story' && S.room > 0), act: () => testJump(-1) },
      { icon: '📖', label: 'So geht\'s', sub: 'alles Wichtige auf sechs Seiten', hide: () => S.mode !== 'story', act: () => openGuide() },
      { icon: '🎮', label: 'Steuerung', act: () => pauseMenu.open({ title: 'Steuerung', items: () => [{ icon: '←', label: 'Zurück', act: () => pauseMenu.back() }], extra: controlsHtml }, true) },
      { icon: '⚙️', label: 'Optionen', act: () => pauseMenu.open({ title: 'Optionen', items: () => optionItems(true).concat([{ icon: '←', label: 'Zurück', act: () => pauseMenu.back() }]) }, true) },
      { icon: S.test ? '←' : '💾', label: S.test ? 'Zum Hauptmenü' : 'Speichern & Hauptmenü', sub: S.test ? 'der Testmodus ändert den Spielstand nicht' : S.mode === 'story' ? 'Spielstand: Beginn dieses Raums' : 'Spielstand: Beginn dieser Mission', act: () => { if (S.mode === 'story') saveStory(); else saveArcade(); toMenu(); } },
    ] });
    renderAll();
  }
  function resume() { S.paused = false; S.pauseWhy = ''; pauseMenu.stack = []; A.play('select'); renderAll(); }

  // ---------- Spielablauf: Arcade ----------
  function playerOpts(lo, abil) {
    const story = S.mode === 'story';
    return S.players.map((p, i) => {
      const plo = story ? ST.loadoutFor(S.room, p.shop, (S.players[1 - i] || {}).shop).lo : null;
      const eq = COL.equip[i] || {};
      return { name: p.name, hat: eq.hat || null, paint: eq.paint || null, stats: p.stats, perks: story ? [] : p.perks, color: pc(i), loadout: plo, missiles: story ? (plo.missiles || 0) : p.missiles || 0, guards: story ? (plo.guards || 0) : p.guards || 0, mortars: story ? (plo.mortars || 0) : 0,
        abilities: abil ? (S.players.length === 1 ? ['emp', 'drill'] : i === 0 ? ['emp'] : ['drill']) : [] };
    });
  }
  function startCampaign(from, keepStats, lives) {
    if (!S.players.length) return;
    S.mode = 'arcade';
    from = Math.max(0, Math.min(LEVELS.length - 1, from | 0));
    if (!keepStats) S.players.forEach((p) => { p.stats = newStats(); p.perks = []; p.missiles = 0; p.guards = 0; p.mWorld = -1; });
    S.campaign = keepStats && S.campaign ? S.campaign : { start: from, t0: Date.now(), lostLives: 0 };
    S.lives = lives > 0 ? lives : E.DIFF[S.diff].lives;
    A.ambient(false); showScreen('game');
    startLevel(from);
  }
  function continueArcade() {
    const sv = loadArcade() || {};
    (sv.players || []).forEach((sp, k) => { const p = S.players[k]; if (p && sp) { p.stats = Object.assign(newStats(), sp.stats || {}); p.perks = sp.perks || []; p.missiles = sp.missiles || 0; p.guards = sp.guards || 0; p.mWorld = sp.mWorld; } });
    if (sv.diff && E.DIFF[sv.diff]) S.diff = sv.diff;
    S.players.forEach((p) => { if (!p.stats) p.stats = newStats(); if (!p.perks) p.perks = []; });
    startCampaign(sv.level || 0, true, sv.lives);
  }
  function beginLevel(L, theme, stage, lo, abil, song, quiet) {
    bfReset();
    if (quiet) { // nur neu aufbauen (z. B. nach Einkauf in der Werkstatt), ohne Klang und Gespräche
      game = new E.Game({ stage, difficulty: S.diff, friendlyFire: S.ff, finale: true, loadout: lo, cheese: S.mode === 'story', ultimate: S.mode === 'story', ult: S.ult || 0, players: playerOpts(lo || {}, abil) });
      game.load(L); layout(); renderer.setGame(game, theme); renderAll(); return;
    }
    S.paused = false; S.talk = null; $('talk').classList.add('hidden'); renderer.talker = undefined;
    game = new E.Game({ stage, difficulty: S.diff, friendlyFire: S.ff, finale: true, loadout: lo, cheese: S.mode === 'story', ultimate: S.mode === 'story', ult: S.ult || 0, players: playerOpts(lo || {}, abil) });
    game.load(L);
    layout();
    renderer.setGame(game, theme);
    inputs.forEach((x) => { x.aiming = false; });
    S.phase = 'intro'; S.phaseT = 0; S.count = 4; S.ready = localStorage.getItem('bp_autogo') === '1';
    A.music(null); A.stopMusic(); A.play('start');
    [0, 780, 1560].forEach((d) => [0, 110, 220].forEach((e) => setTimeout(() => rumbleAll(0, 0.35, 50), d + e))); setTimeout(() => rumbleAll(0.6, 0.6, 320), 2360);
    const id = S.levelId = (S.levelId || 0) + 1;
    setTimeout(() => { if (S.levelId === id && S.phase === 'intro') A.music(song); }, 2900);
    renderAll();
  }
  function startLevel(lv) {
    S.mode = 'arcade'; S.level = lv;
    const L = LEVELS[lv];
    S.mGift = false;
    S.players.forEach((p) => { // jede Welt (alle 5 Missionen) gibt eine Rakete
      if (p.mWorld !== worldOf(lv)) { p.mWorld = worldOf(lv); if ((p.missiles || 0) < E.MISSILE_MAX) { p.missiles = (p.missiles || 0) + 1; S.mGift = true; } }
      p.mStart = p.missiles || 0; p.gStart = p.guards || 0;
    });
    beginLevel(L, WORLDS[worldOf(lv)].theme, lv, null, false, L.boss ? 'boss' : WORLDS[worldOf(lv)].theme);
    saveArcade();
    if (S.mGift) setTimeout(() => { if (S.level === lv && S.mode === 'arcade') toast('🚀 <b>Neue Rakete!</b> <b>L1</b> 2 Sekunden halten – fliegt durch Wände.', 'perk'); }, 2700);
  }
  // ---------- Spielablauf: Story ----------
  const SONG_FOR = { forest: 'rug', dusk: 'sand', night: 'mine', castle: 'hall', mountain: 'snow', swamp: 'beach', deepnight: 'mine', river: 'pitch' };
  // Testmodus: beliebiger Raum, unverwundbar, alle Waffen (Panzer-Ausbau und Helikopter kauft man mit dem Käse selbst), Türen offen, kein Speichern
  const testShop = () => Object.fromEntries(ST.SHOP.filter((it) => it.id !== 'hull' && it.id !== 'heli').map((it) => [it.id, it.cost.length]));
  function startTest(room) { startStory(room, { room, lives: storyLives(), wallet: [9999, 9999], shop: [testShop(), testShop()], diff: S.diff, test: true }); }
  function testJump(d) { S.paused = false; pauseMenu.stack = []; S.arrived = false; S.gain = null; startRoom(Math.max(0, Math.min(ST.ROOMS.length - 1, S.room + d))); }
  function startStory(room, sv, cut) { // cut: Vorschau aus dem Szenen-Studio ('intro', 'outro' oder 'cliff')
    S.test = !!(sv && sv.test); document.body.classList.toggle('testmode', S.test);
    if (!S.players.length) return;
    S.mode = 'story';
    S.players.forEach((p, i) => {
      p.stats = sv && sv.stats && sv.stats[i] ? Object.assign(newStats(), sv.stats[i]) : newStats();
      p.wallet = sv && sv.wallet ? sv.wallet[i] || 0 : 0; p.shop = sv && sv.shop && sv.shop[i] ? sv.shop[i] : {};
    });
    if (sv && sv.diff && E.DIFF[sv.diff]) S.diff = sv.diff;
    S.lives = sv && sv.lives > 0 ? sv.lives : storyLives();
    S.storyT = sv ? sv.t || 0 : 0; S.room = room; S.ult = sv ? sv.ult || 0 : 0;
    S.animals = sv && Array.isArray(sv.animals) ? sv.animals.slice() : []; S.camps = sv && Array.isArray(sv.camps) ? sv.camps.slice() : []; S.campSeen = sv && Array.isArray(sv.campSeen) ? sv.campSeen.slice() : []; S.healed = sv ? sv.healed || 0 : 0; S.hurtRescue = !!(sv && sv.hurt); S.camp = null;
    S.cp = sv ? (sv.cp && sv.cp.wallet ? sv.cp : cpSnap(storyCheckpoint(room))) : null; S.cpNew = false; S.cpLoss = null;
    const intro = (room === 0 && !sv) || cut === 'intro';
    if (!intro) A.ambient(false); showScreen('game');
    if (cut === 'outro') playCut('outro');
    else if (cut === 'cliff') { S.talked = {}; S.talked[room + 'x'] = 1; playCut('cliff', ST.ROOMS[room].cliff); }
    else if (intro) playCut('intro'); else startRoom(room);
  }
  function startRoom(r, quiet) {
    S.mode = 'story'; S.room = r;
    const R0 = ST.ROOMS[r], hide = {}, { lo, abil } = ST.loadoutFor(r);
    if (R0.secret && COL.found.includes(R0.secret)) hide.secret = null;
    if (R0.animal && (S.animals || []).includes(R0.animal.id)) hide.animal = null; // schon befreit: der Käfig ist weg
    if (R0.boss) hide.helpers = ST.ANIMALS.filter((a) => (S.animals || []).includes(a.id)).map((a) => a.kind); // Endkampf: befreite Tiere bringen Hilfe
    const R = Object.keys(hide).length ? Object.assign({}, R0, hide) : R0;
    beginLevel(R, R.theme, Math.round(r * 39 / (ST.ROOMS.length - 1)), lo, abil, R.boss || R.midboss ? 'boss' : SONG_FOR[R.theme] || 'rug', quiet);
    if (quiet) return;
    if (isCheckpoint(r) && (!S.cp || S.cp.room < r)) { S.cp = cpSnap(r); S.cpNew = r > 0; } else S.cpNew = false;
    S.camp = null; if (ST.CAMPS.includes(r) && !(S.camps || (S.camps = [])).includes(r)) openCamp(r);
    saveStory();
    if (S.camp) renderAll();
    // Reinfahren: die Panzer rollen von links ins Bild, während der Raum hereingleitet
    if (S.arrived && game) { S.driveIn = { t: 0, list: game.players.map((p) => p.tank).filter(Boolean).map((t) => { const d = Math.max(0, Math.min(1.1, t.x - 1.45)); return { t, x0: t.x, d }; }) }; S.driveIn.list.forEach((q) => { q.t.x -= q.d; }); }
    S.talked = S.talked || {};
    const tk = ST.TALK[R.name];
    const lead = (w0) => { // Kapitel-Titel und Gespräch zum Raumbeginn (nach dem Tierlager, falls eines ansteht)
      let wait = w0;
      if (R.chapter && !S.talked[r + 'c']) { S.talked[r + 'c'] = 1; showChapter(R.chapter, wait); wait += 3200; }
      if (tk && tk.start && !S.talked[r + 's'] && localStorage.getItem('bp_autogo') !== '1') { S.talked[r + 's'] = 1; setTimeout(() => { if (S.room === r && S.phase === 'intro' && !S.ready && !S.talk && !S.camp) talk(tk.start); }, wait); }
    };
    if (S.camp) S.camp.done = () => { if (S.room === r) lead(350); }; else lead(S.sliding ? 1400 : 500);
  }
  // ---------- Tierlager: Die befreiten Tiere sitzen am Lagerfeuer und schenken Käse ----------
  const AN = window.TANK_ANIMALS;
  function openCamp(r) {
    const have = S.animals || [], seen = S.campSeen || (S.campSeen = []);
    const hurtId = (ST.ANIMALS.find((a) => a.hurt) || {}).id, hurtHere = !!(hurtId && have.includes(hurtId) && S.hurtRescue);
    const band = hurtHere && !S.healed; // beim ersten Besuch nach der Rettung trägt der Igel noch seinen Verband
    const list = ST.ANIMALS.map((a) => ({ id: a.id, kind: a.kind, name: a.name, art: a.art, rescued: have.includes(a.id), fresh: have.includes(a.id) && !seen.includes(a.id), bandage: band && a.id === hurtId }));
    const n = list.filter((a) => a.rescued).length, gift = n * ST.CAMP_GIFT;
    S.camps.push(r); have.forEach((id) => { if (!seen.includes(id)) seen.push(id); });
    const healedNow = hurtHere && S.healed === 1; if (hurtHere) S.healed = Math.min(2, (S.healed || 0) + 1);
    S.players.forEach((p) => { p.wallet = (p.wallet || 0) + gift; });
    if (localStorage.getItem('bp_autogo') === '1' || !AN) return; // automatische Durchläufe: Geschenk ja, Karte nein
    S.camp = { r, list, n, gift, band, healedNow, at: performance.now(), last: r === ST.ROOMS.length - 1 };
    setTimeout(() => { if (S.camp) { A.play('upgrade'); if (gift) setTimeout(() => A.play('cheesebig'), 500); } }, S.sliding ? 1300 : 300);
  }
  function closeCamp() {
    const cm = S.camp; if (!cm || performance.now() - cm.at < 900) return;
    S.camp = null; A.play('select'); renderAll(); if (cm.done) cm.done();
  }
  function campHtml() {
    const cm = S.camp, got = cm.list.filter((a) => a.rescued), names = got.map((a) => a.name), nl = names.length > 1 ? names.slice(0, -1).join(', ') + ' und ' + names[names.length - 1] : names[0];
    const hurt = cm.list.find((a) => a.bandage), healedA = cm.healedNow ? ST.ANIMALS.find((a) => a.hurt) : null;
    let txt;
    if (!cm.n) txt = 'Hier ist noch niemand. Der Baron hat Waldtiere in <b>Käfige</b> gesperrt. Schießt einen Käfig mit <b>drei Treffern</b> auf, dann kommt das Tier hierher – und schenkt euch bei jedem Besuch Käse.';
    else txt = `${esc(nl)} ${cm.n > 1 ? 'haben' : 'hat'} den Menschen Käse stibitzt – für euch!` + (hurt ? ` <b>${esc(hurt.name)}</b> trägt noch einen Verband, aber es geht ihm schon viel besser.` : '') + (healedA ? ` <b>${esc(healedA.name)}</b> ist wieder ganz gesund!` : '') + (cm.last ? ' Alle drücken euch die Pfoten: <b>Zeigt es dem Baron!</b>' : cm.n < cm.list.length ? ' Je mehr Tiere ihr befreit, desto mehr Käse gibt es.' : ' Alle Tiere sind frei!');
    const gifts = cm.gift ? `<div class="camp-gifts">${S.players.map((p, i) => `<span class="gn" style="--pc:${pc(i)}">🧀 ${esc((ST.MICE[i] || {}).name || p.name)} +${cm.gift} <small>(${p.wallet || 0})</small></span>`).join('')}</div>` : '';
    return `<div class="card-ov camp"><div class="world">Tierlager · ${cm.n} von ${cm.list.length} Tieren befreit</div><h1>${cm.n ? 'Willkommen am Lagerfeuer!' : 'Das Tierlager ist noch leer'}</h1><canvas id="campCv" width="1280" height="500"></canvas><p class="camp-t">${txt}</p>${gifts}<div class="go-hint">Weiter mit ${gk('x')}</div></div>`;
  }
  // Mausfreunde: Band quer über die Bildmitte, solange das Spiel kurz anhält
  const MOUSE_SVG = (f, d) => `<svg viewBox="0 0 64 40" style="animation-delay:${d}s"><path d="M8 27c-6 1-8-5-4-8" fill="none" stroke="#e394aa" stroke-width="2.4" stroke-linecap="round"/><ellipse cx="27" cy="25" rx="19" ry="11" fill="${f}"/><path d="M40 17c9-1 17 5 21 11-5 4-15 5-22 3z" fill="${f}"/><circle cx="39" cy="12" r="8" fill="${f}"/><circle cx="39" cy="12" r="4.6" fill="#f7b9c8"/><circle cx="52" cy="23" r="1.9" fill="#1d1620"/><circle cx="61" cy="28" r="2" fill="#e8718f"/><path d="M56 29l6 4M56 30l4 6" stroke="#fff" stroke-width=".8" opacity=".8"/><ellipse class="pw a" cx="16" cy="36" rx="5" ry="2.4" fill="#f4a6b8"/><ellipse class="pw b" cx="36" cy="36" rx="5" ry="2.4" fill="#f4a6b8"/></svg>`;
  const CHEESE_SVG = '<svg viewBox="0 0 64 52"><path d="M4 34L44 6c10 3 16 12 16 24v16H4z" fill="#ffd34d" stroke="#9a6f16" stroke-width="2.5" stroke-linejoin="round"/><path d="M4 34h56" stroke="#9a6f16" stroke-width="2.5"/><path d="M4 34L44 6c10 3 16 12 16 24z" fill="#ffe680"/><circle cx="20" cy="41" r="3.6" fill="#e0a82a"/><circle cx="40" cy="42" r="2.6" fill="#e0a82a"/><circle cx="50" cy="38" r="1.8" fill="#e0a82a"/><ellipse cx="40" cy="22" rx="4.5" ry="3" fill="#f2c14e"/><ellipse cx="50" cy="28" rx="2.6" ry="1.8" fill="#f2c14e"/></svg>';
  function ultBand(i) {
    const el = $('ultBand');
    if (i < 0) { if (el.classList.contains('hidden') || el.classList.contains('out')) return; el.classList.add('out'); setTimeout(() => { if (el.classList.contains('out')) el.classList.add('hidden'); }, 260); return; }
    const furs = ['#cfc7cc', '#dcb48e', '#b9a89a', '#f2e6da', '#8d8791', '#e0c3a0'], M = ST.MICE[i] || ST.MICE[0];
    const row = (o) => `<div class="ub-row">${Array.from({ length: 44 }, (_, k) => MOUSE_SVG(furs[(k + o) % furs.length], -((k * 0.13) % 0.4))).join('')}</div>`;
    el.style.setProperty('--pc', pc(i));
    // Band in der Bildmitte – steht der Panzer selbst dort, rückt es nach oben oder unten, damit die Bahn frei bleibt
    const uy = game && game.ultRun ? game.ultRun.y / game.H : 0; el.style.top = uy > 0.3 && uy < 0.7 ? (uy < 0.5 ? '78%' : '24%') : '50%';
    el.innerHTML = `<div class="ub-rib"><div class="ub-speed"></div><div class="ub-shine"></div>${row(0)}<div class="ub-main"><span class="ub-ch">${CHEESE_SVG}</span><div class="ub-tx"><small>${esc(M.name)} pfeift – alle Freunde kommen!</small><b>${'MAUSFREUNDE!'.split('').map((ch, k) => `<span style="animation-delay:${(0.2 + k * 0.03).toFixed(2)}s">${ch}</span>`).join('')}</b><i>Zielt mit dem rechten Stick</i></div><span class="ub-ch r">${CHEESE_SVG}</span></div>${row(3)}</div>`;
    el.classList.remove('hidden', 'out', 'go'); void el.offsetWidth; el.classList.add('go');
  }
  // ---------- „So geht's“: Einführung in sechs Seiten (einmal beim ersten Abenteuer, sonst über Story-Menü und Pause) ----------
  const PAD_SVG = (() => {
    const chip = (x, y, t, col, r = 15) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#171a22" stroke="${col}" stroke-width="2.5"/><text x="${x}" y="${y + 5.5}" text-anchor="middle" font-size="16" font-weight="800" fill="${col}">${t}</text>`;
    const stick = (x, y, t) => `<circle cx="${x}" cy="${y}" r="31" fill="#0f1218"/><circle cx="${x}" cy="${y}" r="24" fill="url(#gdst)" stroke="#ffd34d" stroke-width="2.5"/><text x="${x}" y="${y + 7}" text-anchor="middle" font-size="19" font-weight="900" fill="#ffd34d">${t}</text>`;
    const sh = (x, y, w, t) => `<rect x="${x}" y="${y}" width="${w}" height="24" rx="9" fill="#2a2f3b" stroke="#ffd34d" stroke-width="2.5"/><text x="${x + w / 2}" y="${y + 17.5}" text-anchor="middle" font-size="15" font-weight="800" fill="#ffd34d">${t}</text>`;
    return `<svg class="gd-pad" viewBox="0 0 480 300"><defs><radialGradient id="gdst" cx="40%" cy="35%"><stop offset="0" stop-color="#5d6575"/><stop offset="1" stop-color="#1d2028"/></radialGradient><linearGradient id="gdbd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f1ea"/><stop offset="1" stop-color="#cfc9bd"/></linearGradient></defs>
      ${sh(62, 8, 74, 'L2')}${sh(70, 36, 66, 'L1')}${sh(344, 8, 74, 'R2')}${sh(344, 36, 66, 'R1')}
      <path d="M112 62h256c46 0 74 30 82 72l22 112c7 40-44 62-66 26l-34-58H118l-34 58c-22 36-73 14-66-26l22-112c8-42 36-72 72-72z" fill="url(#gdbd)" stroke="#8d877b" stroke-width="3"/>
      <rect x="186" y="74" width="108" height="56" rx="12" fill="#23262f" stroke="#555c6a" stroke-width="2"/>
      <rect x="304" y="78" width="26" height="11" rx="5.5" fill="#171a22" stroke="#ffd34d" stroke-width="2"/><text x="317" y="107" text-anchor="middle" font-size="13" font-weight="800" fill="#3b3f4a">☰</text>
      <path d="M96 108h20v-20h22v20h20v22h-20v20h-22v-20h-20z" fill="#23262f" stroke="#555c6a" stroke-width="2"/>
      ${chip(364, 86, '△', '#3fd6a6')}${chip(396, 119, '○', '#ff6b80')}${chip(364, 152, '✕', '#7aa8ff')}${chip(332, 119, '□', '#e083f0')}
      ${stick(176, 184, 'L')}${stick(304, 184, 'R')}</svg>`;
  })();
  const step = (n, t) => `<div class="gd-step"><b>${n}</b><span>${t}</span></div>`;
  const GUIDE = [
    { h: 'So steuert ihr euren Panzer', art: () => PAD_SVG, wide: true, text: () => `<div class="gd-keys">
        <div>${gk('ls')}<b>Fahren</b><small>linker Stick</small></div><div>${gk('rs')}<b>Zielen</b><small>rechter Stick, der Turm folgt</small></div>
        <div>${gk('r2')}<b>Schießen</b><small>halten = Dauerfeuer, Schüsse prallen einmal ab</small></div><div>${gk('opt')}<b>Pause</b><small>dort steht alles noch einmal</small></div>
        <div>${gk('l3')}<b>Boost</b><small>linken Stick drücken: kurz viel schneller, einmal pro Raum</small></div>
        <div>${gk('tr')}<b>Fähigkeit</b><small>${S.players.length === 1 ? '△ EMP-Granate, ○ Bohrer (ab Raum 3)' : 'EMP-Granate oder Bohrer (ab Raum 3)'}</small></div><div>${gk('ls')}${gk('rs')}<b>Mausfreunde</b><small>beide Sticks gleichzeitig drücken, wenn die 🐭-Leiste voll ist</small></div>
      </div><div class="gd-keys buy four"><div>${gk('l1')}<b>Rakete</b></div><div>${gk('l2')}<b>Mine</b></div><div>${gk('sq')}<b>Schild</b></div><div>${gk('r1')}<b>Mörser</b></div></div>
      <p class="gd-note">Untere Reihe: erst in der Werkstatt kaufen. Rakete: 2 Sekunden halten. Mörser: halten, zielen, loslassen.</p>` },
    { h: 'Ihr seid ein Team', art: () => `<div class="gd-team">${mouseFace(0, 108)}<div class="gd-hearts">${hearts(storyLives(), storyLives())}<small>eure gemeinsamen Herzen</small></div>${mouseFace(1, 108)}</div>`,
      text: () => `<div class="gd-steps">${step(1, 'Wird ein Panzer getroffen, bleibt er als <b>Wrack</b> liegen.')}${step(2, 'Der Partner fährt <b>daneben und bleibt stehen</b>: Der Werkzeugarm repariert.')}${step(3, 'Sind <b>beide</b> Panzer kaputt, kostet das <b>ein Herz</b> und der Raum beginnt von vorn.')}</div><p class="gd-note">${S.players.length === 1 ? 'Allein gibt es keinen Partner zum Reparieren: Jeder Treffer kostet ein Herz.' : 'Bleibt in der Nähe voneinander, dann seid ihr schnell beim Wrack.'}</p>` },
    { h: 'Rastplätze: Hier seid ihr sicher', art: () => `<div class="gd-track">${ST.ROOMS.map((r, k) => `<i class="${ST.CHECKPOINTS.includes(k) ? 'cp' : ''} ${k === 7 ? 'x' : ''}">${ST.CHECKPOINTS.includes(k) ? '🚩' : k === 7 ? '💥' : ''}</i>`).join('')}<svg class="gd-back" viewBox="0 0 100 30" preserveAspectRatio="none"><path d="M96 26C80 2 30 2 6 22" fill="none" stroke="#ff9c7a" stroke-width="2.4" stroke-dasharray="5 4"/><path d="M6 22l9-1-5-8z" fill="#ff9c7a"/></svg></div>`,
      text: () => `<div class="gd-steps">${step('🚩', 'Alle <b>fünf Räume</b> erreicht ihr einen Rastplatz: Raum ' + ST.CHECKPOINTS.slice(1).map((r) => r + 1).join(', ').replace(/, (\d+)$/, ' und $1') + '.')}${step('💥', 'Sind <b>alle Herzen</b> weg, ist Game Over: Ihr fallt auf den letzten Rastplatz zurück.')}${step('🧀', 'Dabei ist <b>euer Käse weg</b> und <b>jeder Ausbau</b>, den ihr seit dem Rastplatz gekauft habt.')}</div><p class="gd-note">Die Herzen sind danach wieder voll. Kurz vor einem Rastplatz lohnt es sich, vorsichtig zu fahren.</p>` },
    { h: 'Käse und Werkstatt', art: () => `<div class="gd-cheese"><span class="big">${CHEESE_SVG}</span><div class="gd-shop">${ST.SHOP.slice(0, 10).map((it) => `<i>${it.icon}</i>`).join('')}</div></div>`,
      text: () => `<div class="gd-steps">${step('🧀', 'Besiegte Gegner lassen <b>Käse</b> fallen: einsammeln! Für jeden geschafften Raum gibt es <b>10 Käse</b> dazu, für Bosse 30.')}${step(gk('tr'), 'Vor jedem Raum öffnet △ die <b>Käse-Werkstatt</b>. Dort baut ihr eure Panzer aus: mehr Schüsse, Motor, Minen, Raketen, Schild, größere Panzer.')}${step('🐭', 'Jede Maus hat <b>ihren eigenen Käse</b> und baut ihren eigenen Panzer.')}</div><p class="gd-note">🐾 In manchen Räumen sitzt ein <b>Tier im Käfig</b>: Drei Treffer befreien es, und im Tierlager schenkt es euch Käse. Der Käse reicht nicht für alles – denkt an die Rastplätze.</p>` },
    { h: 'Was die Mäuse können', art: () => `<div class="gd-abil"><div style="--pc:${pc(0)}">${mouseFace(0, 84)}<b>${esc(ST.MICE[0].name)}</b><span>⚡ EMP-Granate</span><small>${gk('tr')} werfen: betäubt Gegner und schaltet Strom-Schalter</small></div><div style="--pc:${pc(1)}">${mouseFace(1, 84)}<b>${esc(ST.MICE[1].name)}</b><span>🔩 Bohrer</span><small>${S.players.length === 1 ? gk('o') : gk('tr')} halten: bohrt Felsbrocken aus dem Weg</small></div></div>`,
      text: () => `<p class="gd-p">Beides bekommt ihr <b>nach Raum 2</b> geschenkt. ${S.players.length === 1 ? 'Wer allein spielt, hat beide Fähigkeiten: △ EMP-Granate, ○ Bohrer.' : 'Manche Räume schafft ihr nur zusammen: Einer schaltet den Strom, der andere bohrt den Weg frei.'}</p><p class="gd-note">Über jedem Raum steht ein Tipp, was dort zu tun ist. Neue Gegner werden vor dem Start kurz vorgestellt.</p>` },
    { h: 'Mausfreunde: Hilfe in der Not', art: () => `<div class="gd-ult"><div class="gd-bar"><span>🐭</span><i></i></div><div class="gd-lane">${Array.from({ length: 9 }, (_, k) => MOUSE_SVG(['#cfc7cc', '#dcb48e', '#f2e6da', '#8d8791'][k % 4], -(k * 0.07))).join('')}</div></div>`,
      text: () => `<div class="gd-steps">${step(1, 'Jeder Abschuss füllt die <b>🐭-Leiste</b> oben in der Mitte.')}${step(2, 'Ist sie voll: <b>beide Sticks gleichzeitig drücken</b>. Das Spiel hält kurz an, und ihr zielt die breite Bahn.')}${step(3, 'Dann stürmen eure Freunde los. Kleine Panzer in der Bahn <b>verpuffen</b>, Bosse verlieren <b>die Hälfte</b> ihrer Leben.')}</div><p class="gd-note">Das war alles. Nachlesen könnt ihr es jederzeit: ${gk('opt')} Pause, dann „So geht's“. Viel Glück – für Pünktchen!</p>` },
  ];
  function renderGuide() {
    const g = S.guide, el = $('guide'); if (!g) { el.classList.add('hidden'); return; }
    const P = GUIDE[g.i], last = g.i === GUIDE.length - 1;
    el.innerHTML = `<div class="gd-card ${P.wide ? 'wide' : ''} ${g.dir < 0 ? 'rev' : ''}"><div class="gd-top"><span class="gd-k">So geht's</span><span class="gd-dots">${GUIDE.map((_, k) => `<i class="${k === g.i ? 'on' : k < g.i ? 'done' : ''}"></i>`).join('')}</span><span class="gd-n">${g.i + 1} / ${GUIDE.length}</span></div>
      <h1>${P.h}</h1><div class="gd-body"><div class="gd-art">${P.art()}</div><div class="gd-text">${P.text()}</div></div>
      <div class="gd-foot"><span>${g.i ? gk('o') + ' Zurück' : g.done ? '' : gk('o') + ' Schließen'}</span><span class="next">${gk('x')} ${last ? 'Los geht\'s' : 'Weiter'}</span><span>${last ? '' : gk('opt') + ' Überspringen'}</span></div></div>`;
    el.classList.remove('hidden');
  }
  function openGuide(done) { S.guide = { i: 0, dir: 1, done }; A.play('upgrade'); renderGuide(); }
  function guideStep(d) { const g = S.guide; if (!g) return; const n = g.i + d; if (n < 0) { if (!g.done) closeGuide(); return; } if (n >= GUIDE.length) return closeGuide(); g.i = n; g.dir = d; A.play('nav'); renderGuide(); }
  function closeGuide() { const g = S.guide; if (!g) return; S.guide = null; localStorage.setItem('bp_guide', '1'); $('guide').classList.add('hidden'); A.play('select'); if (g.done) g.done(); }
  $('guide').addEventListener('click', (e) => guideStep(e.clientX < innerWidth * 0.3 ? -1 : 1)); // iPad: tippen blättert
  addEventListener('keydown', (e) => { if (!S.guide) return; if (e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ') guideStep(1); else if (e.key === 'ArrowLeft') guideStep(-1); else if (e.key === 'Escape') closeGuide(); });
  // Kapitel-Titel: groß, kinoartig, blendet von selbst aus
  function showChapter(txt, delay) {
    const [a, b] = txt.split(' · ');
    S.chapterUntil = performance.now() + delay + 3000;
    setTimeout(() => {
      const el = $('chap'); el.innerHTML = `<div class="ch-k">${esc(a)}</div><div class="ch-t">${esc(b || '')}</div>`;
      el.classList.remove('hidden', 'go'); void el.offsetWidth; el.classList.add('go'); A.play('upgrade');
      setTimeout(() => el.classList.add('hidden'), 3000); renderAll();
    }, delay);
  }
  function playCut(which, v) {
    S.phase = 'cut'; S.cutWhich = which; S.cutVar = v; S.cutT = 0; S.cutBeat = -1; S.paused = false; game = null;
    S.cut3d = !!(window.Cut3D && Cut3D.ok && Cut3D.init($('cut3d')));
    $(S.cut3d ? 'cut3d' : 'cut').classList.remove('hidden'); $('cutCap').classList.remove('hidden'); $('cutCap').innerHTML = '';
    A.ambient(false); A.scene(which === 'cliff' ? v : 'wald'); // keine Musik in den Szenen: Man hört den Ort (Wind, Wasser, Regen, Grillen, Vögel)
    renderAll();
  }
  function endCut() {
    ['cut', 'cut3d', 'cutCap'].forEach((id) => $(id).classList.add('hidden')); 
    A.ambient(false); A.scene(null); A.loopsOff(); A.scoreOff();
    if (S.cutWhich === 'intro') { // die Szene endet im Schwarz; beim ersten Abenteuer folgt die Einführung, dann blendet der erste Raum auf
      const go = () => { fade(true, 0); A.ambient(false); startRoom(0); settle(() => fade(false, 800)); };
      if (localStorage.getItem('bp_guide') === '1') go(); else { S.phase = 'none'; A.ambient(true); openGuide(go); }
    }
    else if (S.cutWhich === 'cliff') { fade(true, 0); goNext(S.room, true); settle(() => fade(false, 900)); }
    else { S.phase = 'victory'; A.play('victory'); if (!S.test) localStorage.removeItem('bp_story'); setTimeout(() => { if (S.phase === 'victory') A.ambient(true); }, 3500); renderAll(); }
  }
  function cutTick(dt) {
    S.cutT += dt;
    const cl = S.cutWhich === 'cliff', list = cl ? ST.CLIFF[S.cutVar] : S.cutWhich === 'intro' ? ST.INTRO : ST.OUTRO, len = cl ? ST.CLIFF_LEN : S.cutWhich === 'intro' ? ST.INTRO_LEN : ST.OUTRO_LEN;
    const k = list.findIndex((b) => b === ST.beatAt(list, S.cutT));
    if (k !== S.cutBeat) {
      S.cutBeat = k; const b = list[k];
      if (b.cap && b.cap !== 'ENDE' && S.voice) S.bab = { text: b.cap.replace(/[„“]/g, ''), voice: b.say || 'erzaehler', n: 0, t: 0 };
      if (S.cut3d) $('cutCap').innerHTML = b.cap === 'ENDE' ? '<div class="cc-end">Ende</div>' : b.cap ? `<div class="cc-tx ${b.say === 'baron' ? 'baron' : ''}">${esc(b.cap)}</div>` : '';
    }
    if (S.bab) { const B = S.bab; B.t += dt; const want = Math.min(B.text.length, Math.floor(B.t * 30)); while (B.n < want) { const ch = B.text[B.n++]; if (/[a-zäöüß]/i.test(ch) && B.n % 2 === 0) A.blip(B.voice, ch, B.n); } if (B.n >= B.text.length) S.bab = null; }
    ST.cutSound(S.cutWhich, S.cutVar, S.cutT, dt, (n) => A.play(n), rumbleAll, (n, l) => A.loop(n, l)); // Geräusche und Rumpeln zur Szene (Zeitplan in story.js, auch fürs Szenen-Studio)
    A.score(S.cutWhich === 'cliff' ? 'cliff:' + S.cutVar : S.cutWhich, S.cutT); // Filmmusik zur Szene (Partituren in audio.js)
    if (S.cut3d) { try { Cut3D.render(S.cutWhich, S.cutT, [pc(0), pc(1)], S.cutVar); } catch (e) { console.error(e); } if (S.cutT > len) endCut(); return; }
    const cv = $('cut'), w = cv.clientWidth * 1.5, h = cv.clientHeight * 1.5;
    if (cv.width !== Math.round(w)) { cv.width = Math.round(w); cv.height = Math.round(h); }
    const c = cv.getContext('2d');
    try { if (cl) ST.drawCliff(c, cv.width, cv.height, S.cutT, S.cutVar); else (S.cutWhich === 'intro' ? ST.drawIntro : ST.drawOutro)(c, cv.width, cv.height, S.cutT, [pc(0), pc(1)]); } catch (e) { console.error(e); }
    if (S.cutT > len) endCut();
  }

  function goReady() {
    if (S.phase === 'cut') { endCut(); return; }
    if (S.talk) { talkNext(); return; }
    if (S.camp) { closeCamp(); return; }
    if (S.phase === 'upgrade') { S.phase = 'none'; startRoom(S.room + 1); return; }
    if (S.phase === 'intro' && S.ready === false && S.count >= 4) S.arrived = false;
    if (S.phase !== 'intro' || S.ready || S.paused) return;
    S.ready = true; S.phaseT = 0; A.play('beep'); renderAll();
  }
  // Nach einem Raum: Gespräch, Tagebuchseiten, Kapitel-Cliffhanger, dann flüssig in den nächsten Raum
  function afterRoom(r) {
    const tk = ST.TALK[ST.ROOMS[r].name];
    S.talked = S.talked || {};
    const after0 = () => { const cl = ST.ROOMS[r].cliff; if (cl && !S.talked[r + 'x']) { S.talked[r + 'x'] = 1; playCut('cliff', cl); } else goNext(r); };
    const after = () => { const sn = (S.snips || []).splice(0); if (sn.length) { S.phase = 'talkend'; talk(sn.map((id) => ['n', colItem(id).text]), () => { if (S.room === r) after0(); }); } else after0(); };
    if (tk && tk.end && !S.talked[r + 'e']) { S.talked[r + 'e'] = 1; S.phase = 'talkend'; talk(tk.end, () => { if (S.room === r) after(); }); }
    else after();
  }
  function goNext(r, noSlide) {
    S.pendingUp = ST.UPGRADES.find((u) => u.after === r) || null;
    S.arrived = true; S.phase = 'none'; $('toasts').innerHTML = '';
    if (noSlide) startRoom(r + 1); else slideTo(() => startRoom(r + 1));
    if (S.pendingUp) setTimeout(() => A.play('upgrade'), 1300);
  }
  // Raumwechsel: Das alte Bild fährt nach links hinaus, der neue Raum kommt von rechts
  function slideTo(next) {
    const cv = $('cv'), r = cv.getBoundingClientRect(), shot = document.createElement('canvas'), EASE = 'transform 1.2s cubic-bezier(.6,0,.3,1)';
    shot.width = cv.width; shot.height = cv.height; shot.getContext('2d').drawImage(cv, 0, 0);
    Object.assign(shot.style, { position: 'fixed', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', zIndex: 3, transition: EASE, pointerEvents: 'none', willChange: 'transform' });
    document.body.appendChild(shot);
    S.sliding = true; $('overlay').classList.add('hidden');
    next();
    S.sliding = true;
    cv.style.willChange = 'transform'; cv.style.transition = 'none'; cv.style.transform = `translateX(${innerWidth}px)`;
    // Der neue Raum wird einmal komplett gezeichnet, solange noch das alte Bild steht: Hintergrund, Licht und Figuren liegen dann
    // fertig im Speicher, und das Gleiten selbst läuft ohne Ruckler.
    try { if (game) renderer.draw(0, []); } catch (e) {}
    void cv.offsetWidth;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      cv.style.transition = EASE; cv.style.transform = 'translateX(0)'; shot.style.transform = `translateX(${-innerWidth}px)`;
      A.play('nav');
      setTimeout(() => { shot.remove(); cv.style.transition = ''; cv.style.transform = ''; cv.style.willChange = ''; S.sliding = false; renderAll(); }, 1250);
    }));
  }
  // ---------- Käse-Werkstatt (nach jedem Raum): jeder Spieler kauft mit seinem Controller ----------
  function shopRows(i) {
    const p = S.players[i], lv = p.shop || (p.shop = {});
    return ST.SHOP.filter((it) => ST.shopOk(it, lv, S.room)).map((it) => {
      const n = lv[it.id] || 0, max = it.cost.length, cost = n < max ? it.cost[n] : null;
      return { it, n, max, cost, can: cost !== null && (p.wallet || 0) >= cost };
    });
  }
  function openShop() {
    S.phase = 'shop'; S.phaseT = 0; S.shopBought = false;
    S.shop = S.players.map((p, i) => ({ i: 0, done: false, flash: 0, rows: shopRows(i).length }));
    // erste Auswahl: etwas Bezahlbares
    S.shop.forEach((sh, i) => { const r = shopRows(i), k = r.findIndex((x) => x.can); sh.i = k >= 0 ? k : r.length; });
    A.play('upgrade'); renderAll();
  }
  const shopCtl = (i) => ({
    // zweispaltige Liste: ▲▼ springt um eine Zeile, ◀▶ wechselt die Spalte
    move: (d) => { const sh = S.shop[i]; if (!sh || sh.done) return; const n = shopRows(i).length;
      if (sh.i >= n) sh.i = d < 0 ? (n % 2 ? n - 1 : n - 2) : 0; else { sh.i += 2 * d; if (sh.i >= n || sh.i < 0) sh.i = n; }
      A.play('nav'); renderAll(); },
    change: (d) => { const sh = S.shop[i]; if (!sh || sh.done) return; const n = shopRows(i).length; if (sh.i >= n) return; const j = sh.i + d; if (j >= 0 && j < n && Math.floor(j / 2) === Math.floor(sh.i / 2)) { sh.i = j; A.play('nav'); renderAll(); } },
  });
  function shopOk(i) {
    const sh = S.shop[i]; if (!sh) return;
    if (sh.done) { sh.done = false; A.play('nav'); renderAll(); return; }
    const rows = shopRows(i);
    if (sh.i >= rows.length) { sh.done = true; A.play('select'); shopCheck(); renderAll(); return; }
    const r = rows[sh.i], p = S.players[i];
    if (!r.can) { A.play('nope'); sh.flash = Date.now(); renderAll(); return; }
    p.wallet -= r.cost; p.shop[r.it.id] = r.n + 1; sh.bought = r.it.id; sh.boughtAt = Date.now();
    { const SND = { mag: 'reload', twin: 'reload', guard: 'armor', hull: 'armor', speed: 'rev', missile: 'lockon', homing: 'lockon', cluster: 'lockon', mines: 'clunk', mortar: 'clunk', bounce: 'armor', spec: 'charge', heli: 'spinup' };
      A.play('buy'); setTimeout(() => A.play(SND[r.it.id] || 'select'), 120);
      rumble(i, 0.3, 0.5, 130);
      if (r.n + 1 === r.max) setTimeout(() => { A.play('rankup'); rumble(i, 0.6, 0.8, 320); }, 650); } // Stufe voll: Erfolgston
    rumble(i, 0.3, 0.6, 140);
    if (r.it.id === 'hull' && r.n + 1 === 3) toast(`🤖 <b style="color:${pc(i)}">${esc(p.name)}</b> fährt jetzt einen <b>Kampfroboter</b>!`, 'perk');
    if (r.it.id === 'heli') toast(`🚁 <b style="color:${pc(i)}">${esc(p.name)}</b> fliegt jetzt einen <b>Helikopter</b>!`, 'perk');
    S.shopBought = true; saveStory();
    renderAll();
  }
  function shopCheck() {
    if (!S.shop || !S.shop.every((sh, i) => sh.done || !online.has(S.players[i].pid) && i > 0)) return;
    S.shop = null; S.phase = 'intro'; S.phaseT = 0; S.count = 4; S.ready = false;
    if (S.shopBought) startRoom(S.room, true); // Einkäufe gelten sofort
    A.play('select'); renderAll();
  }
  function combosHtml() {
    if (S.players.length < 2) return '';
    const a = S.players[0].shop || {}, b = S.players[1].shop || {}, on = ST.combosFor(a, b).map((c) => c.id);
    return `<div class="combos"><div class="cb-h">Kombi-Boni <small>für beide, wenn sich eure Teile ergänzen</small></div>${ST.COMBOS.map((c) => `<div class="cb ${on.includes(c.id) ? 'on' : ''}"><span class="cb-i">${c.icon}</span><b>${esc(c.name)}</b><small>${on.includes(c.id) ? '✓ ' + esc(c.desc) : esc(c.need) + ' → ' + esc(c.desc)}</small></div>`).join('')}</div>`;
  }
  function shopHtml() {
    const cols = S.players.map((p, i) => {
      const sh = S.shop[i], rows = shopRows(i), lv = p.shop || {}, M = ST.MICE[i] || ST.MICE[0];
      const hull = lv.heli ? 'Helikopter' : ST.HULL_NAMES[lv.hull || 0];
      const list = rows.map((r, k) => {
        const pips = Array.from({ length: r.max }, (_, q) => `<i class="${q < r.n ? 'on' : ''}"></i>`).join('');
        const price = r.cost === null ? '<span class="sh-max">MAX</span>' : `<span class="sh-cost ${r.can ? '' : 'no'}">🧀 ${r.cost}</span>`;
        return `<div class="sh-it ${k === sh.i && !sh.done ? 'on' : ''} ${r.cost === null ? 'full' : ''} ${sh.bought === r.it.id && Date.now() - sh.boughtAt < 500 ? 'got' : ''}"><span class="sh-ic">${r.it.icon}</span><span class="sh-nm">${esc(r.it.name)}<span class="sh-pips">${pips}</span></span>${price}</div>`;
      }).join('') + `<div class="sh-it done ${sh.i >= rows.length || sh.done ? 'on' : ''}"><span class="sh-ic">✔</span><span class="sh-nm">${sh.done ? 'Bereit!' : 'Fertig'}</span></div>`;
      const cur = rows[sh.i];
      const desc = sh.done ? `Warte auf ${S.players.length > 1 ? 'die andere Maus' : '…'} · ${gk('x')} zurück in die Werkstatt` : cur ? `<b>${esc(cur.it.name)}${cur.max > 1 ? ' · Stufe ' + Math.min(cur.n + 1, cur.max) : ''}:</b> ${esc(cur.it.lv[Math.min(cur.n, cur.max - 1)])}${cur.cost !== null && !cur.can ? ` <span class="sh-need">– noch ${cur.cost - (p.wallet || 0)} 🧀</span>` : ''}` : 'Weiter zum nächsten Raum';
      const g = S.gain && S.gain[i] ? S.gain[i] : [0, 0];
      return `<div class="sh-col ${sh.done ? 'ready' : ''}" style="--pc:${pc(i)}">
        <div class="sh-head"><span class="sh-face">${mouseFace(i, 64)}</span><div><b class="sh-name">${esc(M.name)}</b><small>${esc(p.name)} · ${esc(hull)}</small></div><span class="sh-wallet"><span class="cheese-ic">🧀</span>${p.wallet || 0}</span></div>
        <div class="sh-gain">+${g[0]} gesammelt · +${g[1]} Raum-Bonus</div>${lookHtml(i)}
        <div class="sh-list">${list}</div><div class="sh-desc ${sh.flash && Date.now() - sh.flash < 400 ? 'shake' : ''}">${desc}</div></div>`;
    }).join('');
    return `<div class="card-ov shop"><div class="world">Vor Raum ${S.room + 1}: ${esc((ST.ROOMS[S.room] || {}).name || '')}</div><h1>🧀 Käse-Werkstatt</h1><div class="sh-cols n${S.players.length}">${cols}</div>${combosHtml()}<div class="pm-help">${gk('ud')} ◀ ▶ Auswählen ${gk('x')} Kaufen · auf <b>Fertig</b> ${gk('x')} wenn ihr bereit seid</div></div>`;
  }
  // ---------- Gespräche: Sprechblase rechts, Porträt, Schreibmaschine + Brabbel-Stimme ----------
  const WHO = {
    k: { name: () => ST.MICE[0].name, voice: 'kruemel', face: (z) => mouseFace(0, z), col: () => pc(0), p: 0 },
    f: { name: () => ST.MICE[1].name, voice: 'flocke', face: (z) => mouseFace(1, z), col: () => pc(1), p: 1 },
    c: { name: () => 'Kapitänin Frostig', voice: 'frostig', face: (z) => frostigFace(z), col: () => '#e8c08a', dark: true },
    u: { name: () => 'Uhu Unhold', voice: 'eule', face: (z) => owlFace(z), col: () => '#c9a24a', dark: true },
    h: { name: () => 'Minister Hochnase', voice: 'minister', face: (z) => hochnaseFace(z), col: () => '#3b6fd1', dark: true },
    r: { name: () => 'Graf Rotpelz', voice: 'fuchs', face: (z) => foxFace(z), col: () => '#d9642a', dark: true },
    b: { name: () => 'Baron Krawall', voice: 'baron', face: (z) => baronFace(z), col: () => '#d8452f', dark: true },
    n: { name: () => 'Tagebuch des Barons', voice: 'baron', face: (z) => baronFace(z), col: () => '#c9a868', dark: true },
    j: { name: () => 'Jäger Grimm', voice: 'jaeger', face: (z) => jaegerFace(z), col: () => '#7a9a4a', dark: true },
    m: { name: () => 'Mama Reh', voice: 'mama', face: (z) => deerFace(z, false), col: () => '#c8874a' },
    p: { name: () => 'Pünktchen', voice: 'kitz', face: (z) => deerFace(z, true), col: () => '#e9a36a' },
  };
  function talk(lines, done) {
    if (!lines || !lines.length) { if (done) done(); return; }
    S.talk = { lines, k: 0, n: 0, t: -0.25, done };
    renderTalk(true); renderAll();
  }
  function talkTick(dt) {
    const T = S.talk; if (!T) return;
    const [who, text] = T.lines[T.k];
    if (T.n >= text.length) return;
    T.t += dt;
    const want = Math.min(text.length, Math.floor(Math.max(0, T.t) * 34));
    let changed = false;
    while (T.n < want) { const ch = text[T.n++]; changed = true; if (S.voice && /[a-zäöüß]/i.test(ch) && T.n % 2 === 0) A.blip(WHO[who].voice, ch, T.n); }
    if (changed) renderTalk(false);
  }
  function talkNext() {
    const T = S.talk; if (!T) return;
    const text = T.lines[T.k][1];
    if (T.n < text.length) { T.n = text.length; renderTalk(false); return; }
    T.k++; T.n = 0; T.t = -0.12;
    if (T.k >= T.lines.length) {
      S.talk = null; renderer.talker = undefined; $('talk').classList.add('hidden'); A.play('nav');
      if (T.done) T.done(); renderAll(); return;
    }
    A.play('nav'); renderTalk(true);
  }
  function renderTalk(full) {
    const el = $('talk'), T = S.talk; if (!T) { el.classList.add('hidden'); return; }
    const [who, text] = T.lines[T.k], W = WHO[who], last = T.k === T.lines.length - 1;
    renderer.talker = W.p;
    const shown = esc(text.slice(0, T.n)) + `<span class="tk-rest">${esc(text.slice(T.n))}</span>`;
    if (full) {
      el.innerHTML = `<div class="tk-box ${W.dark ? 'tk-foe' : ''}" style="--tc:${W.col()}"><div class="tk-face">${W.face(118)}</div><div class="tk-bub"><div class="tk-name">${esc(W.name())}</div><div class="tk-text">${shown}</div><div class="tk-foot"><span class="tk-dots">${T.lines.map((l, k) => `<i class="${k === T.k ? 'on' : k < T.k ? 'old' : ''}"></i>`).join('')}</span><span class="tk-next">${gk('x')} ${last ? 'Los!' : 'Weiter'}</span></div></div></div>`;
      el.classList.remove('hidden');
    } else { const tx = el.querySelector('.tk-text'); if (tx) tx.innerHTML = shown; }
    el.classList.toggle('typing', T.n < text.length);
  }
  // Gesichter für die Sprechblasen (eigene Figuren)
  function baronFace(sz) {
    return `<svg viewBox="0 0 64 64" width="${sz}" height="${sz}"><path d="M14 30q0-20 18-20t18 20z" fill="#3b3f4a"/><rect x="30" y="2" width="4" height="10" rx="2" fill="#c9a23a"/><circle cx="32" cy="3" r="3" fill="#e8c252"/><rect x="12" y="27" width="40" height="5" rx="2" fill="#c9a23a"/><ellipse cx="32" cy="42" rx="16" ry="15" fill="#f0c3a0"/><circle cx="19" cy="46" r="4" fill="#e89a86" opacity=".6"/><circle cx="45" cy="46" r="4" fill="#e89a86" opacity=".6"/><path d="M20 36l8 2M44 36l-8 2" stroke="#3a2418" stroke-width="2.5" stroke-linecap="round"/><circle cx="25" cy="40" r="2.4" fill="#1d1620"/><circle cx="39" cy="40" r="5" fill="rgba(220,240,255,.5)" stroke="#c9a23a" stroke-width="1.6"/><circle cx="39" cy="40" r="2.2" fill="#1d1620"/><path d="M39 45q2 8 4 14" stroke="#c9a23a" stroke-width="1" fill="none"/><path d="M32 46q-8-3-16 2q6 3 16-1q10 4 16 1q-8-5-16-2z" fill="#5a3522"/><path d="M27 53q5 3 10 0" stroke="#7a3a30" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`;
  }
  function foxFace(sz) {
    return `<svg viewBox="0 0 64 64" width="${sz}" height="${sz}"><circle cx="32" cy="34" r="27" fill="rgba(150,210,255,.25)" stroke="#9fd6ff" stroke-width="2"/><path d="M14 12l8 18-12 2z" fill="#e07a2e"/><path d="M50 12l-8 18 12 2z" fill="#e07a2e"/><path d="M16 17l5 11-7 1z" fill="#2a2024"/><path d="M48 17l-5 11 7 1z" fill="#2a2024"/><ellipse cx="32" cy="36" rx="18" ry="15" fill="#e07a2e"/><path d="M18 40q14 18 28 0q-14 6-28 0z" fill="#fff1dc"/><circle cx="32" cy="47" r="3" fill="#1d1620"/><ellipse cx="24.5" cy="33" rx="3.2" ry="2" fill="#1d1620" transform="rotate(15 24.5 33)"/><ellipse cx="39.5" cy="33" rx="3.2" ry="2" fill="#1d1620" transform="rotate(-15 39.5 33)"/><path d="M19 28l10 3M45 28l-10 3" stroke="#7a3a18" stroke-width="2.4" stroke-linecap="round"/><path d="M27 52q5 2 10-1" stroke="#5a2a10" stroke-width="1.6" fill="none"/><ellipse cx="20" cy="18" rx="7" ry="3" fill="rgba(255,255,255,.5)" transform="rotate(-35 20 18)"/></svg>`;
  }
  // Erfundener Minister: langes Gesicht, hohe glänzende Stirn, graue Haarkränze, strenger Blick, Anzug mit blauer Krawatte
  // Erfundene Kapitänin: blonde, streng zurückgekämmte Haare mit Knoten, schmales Gesicht, dunkler Blazer, weißer Kragen
  function jaegerFace(sz) {
    return `<svg viewBox="0 0 64 64" width="${sz}" height="${sz}"><circle cx="32" cy="34" r="27" fill="rgba(150,210,255,.25)" stroke="#9fd6ff" stroke-width="2"/><path d="M9 64q2-14 23-15q21 1 23 15z" fill="#4a5a32"/><path d="M27 49l5 6 5-6z" fill="#e8e0c8"/><ellipse cx="32" cy="34" rx="13" ry="15" fill="#f0c3a0"/><ellipse cx="32" cy="20" rx="21" ry="5" fill="#3e5a2c"/><path d="M19 20q1-12 13-12t13 12z" fill="#56723a"/><rect x="19.5" y="16" width="25" height="3" fill="#7a3a2a"/><path d="M42 16q8-6 6-14" stroke="#e8e0c8" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M23 27l6 1M41 27l-6 1" stroke="#5a3a24" stroke-width="2.4" stroke-linecap="round"/><ellipse cx="27" cy="31" rx="1.8" ry="1.3" fill="#1d1620"/><ellipse cx="37" cy="31" rx="1.8" ry="1.3" fill="#1d1620"/><circle cx="32" cy="36.5" r="3.6" fill="#d9776a"/><path d="M32 40q-6-2-11 2q5 3 11 0q6 3 11 0q-5-4-11-2z" fill="#6a4a30"/><circle cx="19.5" cy="35" r="1.2" fill="#fff"/><circle cx="44.5" cy="35" r="1.2" fill="#fff"/></svg>`;
  }
  function frostigFace(sz) {
    return `<svg viewBox="0 0 64 64" width="${sz}" height="${sz}"><circle cx="32" cy="34" r="27" fill="rgba(150,210,255,.25)" stroke="#9fd6ff" stroke-width="2"/><path d="M10 64q2-14 22-15q20 1 22 15z" fill="#26324f"/><path d="M24 50l8 7 8-7-8 3z" fill="#fff"/><circle cx="32" cy="10.5" r="5.5" fill="#e3b97f"/><ellipse cx="32" cy="31" rx="11.5" ry="16" fill="#f3cfae"/><path d="M20.5 27q0-13 11.5-13t11.5 13q-3-7-11.5-7t-11.5 7z" fill="#e8c08a"/><path d="M27 16l-2 7M32 15v7M37 16l2 7" stroke="rgba(160,120,60,.55)" stroke-width="1"/><path d="M24 28.5l6-1M40 28.5l-6-1" stroke="#8a6a3a" stroke-width="1.8" stroke-linecap="round"/><ellipse cx="27" cy="31" rx="1.7" ry="1.1" fill="#1d1620"/><ellipse cx="37" cy="31" rx="1.7" ry="1.1" fill="#1d1620"/><path d="M32 31l-1.4 6.5h3z" fill="#e0b090"/><path d="M28.5 41.5h7" stroke="#a0404a" stroke-width="1.6" stroke-linecap="round"/><circle cx="20.6" cy="34" r="1.2" fill="#fff"/><circle cx="43.4" cy="34" r="1.2" fill="#fff"/></svg>`;
  }
  function owlFace(sz) {
    return `<svg viewBox="0 0 64 64" width="${sz}" height="${sz}"><circle cx="32" cy="34" r="27" fill="rgba(150,210,255,.25)" stroke="#9fd6ff" stroke-width="2"/><path d="M14 10l9 16-12 3z" fill="#7a6248"/><path d="M50 10l-9 16 12 3z" fill="#7a6248"/><ellipse cx="32" cy="36" rx="20" ry="18" fill="#7a6248"/><circle cx="23.5" cy="33" r="9" fill="#c8b494"/><circle cx="40.5" cy="33" r="9" fill="#c8b494"/><circle cx="23.5" cy="33" r="6" fill="#ffd34d"/><circle cx="40.5" cy="33" r="6" fill="#ffd34d"/><circle cx="24" cy="34" r="3.4" fill="#1d1620"/><circle cx="41" cy="34" r="3.4" fill="#1d1620"/><circle cx="22.6" cy="32" r="1.2" fill="#fff"/><circle cx="39.6" cy="32" r="1.2" fill="#fff"/><path d="M15 25l15 4M49 25l-15 4" stroke="#3a2a1a" stroke-width="2.4" stroke-linecap="round"/><path d="M29 40h6l-3 7z" fill="#e8a23a"/><path d="M22 49q10 5 20 0" stroke="#5a4636" stroke-width="1.4" fill="none"/></svg>`;
  }
  function hochnaseFace(sz) {
    return `<svg viewBox="0 0 64 64" width="${sz}" height="${sz}"><circle cx="32" cy="34" r="27" fill="rgba(150,210,255,.25)" stroke="#9fd6ff" stroke-width="2"/><path d="M8 64q2-14 24-15q22 1 24 15z" fill="#26324f"/><path d="M26 49l6 9 6-9z" fill="#fff"/><path d="M30.5 51h3l1 11h-5z" fill="#3b6fd1"/><ellipse cx="32" cy="29" rx="12.5" ry="18" fill="#efc6a2"/><ellipse cx="20" cy="29" rx="3.4" ry="8" fill="#b9bdc6"/><ellipse cx="44" cy="29" rx="3.4" ry="8" fill="#b9bdc6"/><ellipse cx="21.5" cy="31" rx="2.2" ry="3" fill="#e2b08c"/><ellipse cx="42.5" cy="31" rx="2.2" ry="3" fill="#e2b08c"/><ellipse cx="28" cy="15" rx="5" ry="2" fill="rgba(255,255,255,.5)" transform="rotate(-15 28 15)"/><path d="M26 19h12M27 21.5h10" stroke="rgba(150,100,80,.45)" stroke-width="1"/><path d="M23 25.5l7-1.2M41 25.5l-7-1.2" stroke="#5c5f68" stroke-width="2.2" stroke-linecap="round"/><ellipse cx="27" cy="28.5" rx="1.8" ry="1.2" fill="#1d1620"/><ellipse cx="37" cy="28.5" rx="1.8" ry="1.2" fill="#1d1620"/><path d="M32 28.5l-1.6 9.5h4z" fill="#d9a47e"/><path d="M27.5 41.5q4.5-1.6 9 0" stroke="#7a3a2a" stroke-width="1.5" fill="none" stroke-linecap="round"/></svg>`;
  }
  function deerFace(sz, kid) {
    const f = kid ? '#d99a5e' : '#b9773f';
    return `<svg viewBox="0 0 64 64" width="${sz}" height="${sz}"><ellipse cx="13" cy="20" rx="9" ry="5" transform="rotate(-30 13 20)" fill="${f}"/><ellipse cx="13" cy="20" rx="5.5" ry="2.6" transform="rotate(-30 13 20)" fill="#f2c5b6"/><ellipse cx="51" cy="20" rx="9" ry="5" transform="rotate(30 51 20)" fill="${f}"/><ellipse cx="51" cy="20" rx="5.5" ry="2.6" transform="rotate(30 51 20)" fill="#f2c5b6"/><ellipse cx="32" cy="34" rx="17" ry="18" fill="${f}"/><ellipse cx="32" cy="47" rx="10" ry="8" fill="#f3e0c8"/><ellipse cx="32" cy="43" rx="3.6" ry="2.6" fill="#2a1a14"/><ellipse cx="24" cy="32" rx="4" ry="5" fill="#1d1620"/><ellipse cx="40" cy="32" rx="4" ry="5" fill="#1d1620"/><circle cx="25.4" cy="30" r="1.6" fill="#fff"/><circle cx="41.4" cy="30" r="1.6" fill="#fff"/>${kid ? '<circle cx="22" cy="20" r="1.8" fill="#fff6e8"/><circle cx="29" cy="18" r="1.5" fill="#fff6e8"/><circle cx="40" cy="20" r="1.8" fill="#fff6e8"/><circle cx="35" cy="24" r="1.3" fill="#fff6e8"/><rect x="18" y="13" width="28" height="5" rx="2.5" fill="#fff" opacity=".95"/><path d="M30 13v5M34 13v5" stroke="#e5484d" stroke-width="1.4"/>' : ''}<path d="M28 50q4 3 8 0" stroke="#5a3a30" stroke-width="1.4" fill="none" stroke-linecap="round"/></svg>`;
  }
  // Kleines Mausgesicht (SVG, in Spielerfarbe)
  function mouseFace(i, sz) {
    const M = ST.MICE[i] || ST.MICE[0], f = M.fur, sc = pc(i);
    return `<svg viewBox="0 0 64 64" width="${sz}" height="${sz}"><circle cx="14" cy="18" r="12" fill="${f}"/><circle cx="14" cy="18" r="7.5" fill="#f4a9b8"/><circle cx="50" cy="18" r="12" fill="${f}"/><circle cx="50" cy="18" r="7.5" fill="#f4a9b8"/><ellipse cx="32" cy="37" rx="20" ry="18" fill="${f}"/><ellipse cx="25" cy="34" rx="4" ry="5" fill="#1d1620"/><ellipse cx="39" cy="34" rx="4" ry="5" fill="#1d1620"/><circle cx="26.3" cy="32.2" r="1.6" fill="#fff"/><circle cx="40.3" cy="32.2" r="1.6" fill="#fff"/><ellipse cx="32" cy="42" rx="3" ry="2.2" fill="#e56f8d"/><circle cx="20" cy="42" r="3.2" fill="#f7a7b9" opacity=".6"/><circle cx="44" cy="42" r="3.2" fill="#f7a7b9" opacity=".6"/><path d="M29 45.5q3 2.5 6 0" stroke="#5a3a40" stroke-width="1.4" fill="none" stroke-linecap="round"/><path d="M14 52q18 10 36 0l-2 6q-16 7-32 0z" fill="${sc}"/></svg>`;
  }
  const curSong = () => S.mode === 'story' ? (ST.ROOMS[S.room].boss || ST.ROOMS[S.room].midboss ? 'boss' : SONG_FOR[ST.ROOMS[S.room].theme] || 'rug') : (LEVELS[S.level].boss ? 'boss' : WORLDS[worldOf(S.level)].theme);
  const tkDoomLines = (r) => { const tk = ST.TALK[ST.ROOMS[r].name]; return tk && tk.doom ? tk.doom.length : 0; };
  function phaseTick(dt) {
    if (S.paused) return;
    S.phaseT += dt;
    if (S.driveIn) { // Reinfahren in den neuen Raum
      const D = S.driveIn; D.t += dt; const k = Math.min(1, D.t / 1.25), e = 1 - Math.pow(1 - k, 2);
      D.list.forEach((q) => { const nx = q.x0 - q.d * (1 - e); q.t.moving = (nx - q.t.x) / Math.max(dt, 1e-3); q.t.odo = (q.t.odo || 0) + (nx - q.t.x); q.t.x = nx; q.t.a = 0; });
      if (k >= 1) { D.list.forEach((q) => { q.t.x = q.x0; q.t.moving = 0; }); S.driveIn = null; }
    }
    if (S.phase === 'intro') {
      const c = !S.ready ? 4 : 3 - Math.floor(S.phaseT / 0.7);
      if (c !== S.count) {
        S.count = c;
        if (c > 0 && c < 4) A.play('beep');
        if (c <= 0) { S.phase = 'play'; S.phaseT = 0; S.pendingUp = null; A.play('go'); A.music(curSong()); if (renderer.cameo && !renderer.cameo.go) { renderer.cameoGo(); setTimeout(() => say('Hahaha! Hahaha!', 'baron'), 250); } }
        renderAll();
      }
    } else if (S.phase === 'play') {
      if (S.mode === 'story') S.storyT += dt;
      if (game.state === 'doom') { S.phase = 'doom'; S.phaseT = 0; S.doomDone = null; A.stopMusic(); renderer.doomT = 0; renderer.doomLine = -1; renderer.doomDragT = 0; renderAll(); }
      else if (game.state === 'lost' && game.caught) { if (game.endT > 1.1) caughtRetry(); }
      else if (game.state !== 'play' && game.endT > (game.state === 'won' && exitRoom() ? 0.05 : 1.4)) { if (game.state === 'won') levelWon(); else levelLost(); }
    } else if (S.phase === 'exitdrive') {
      // Raum geschafft: die Panzer drehen weich zur offenen Tür und rollen hinaus – ohne Standbild, ohne Sprung
      if (game) {
        const doors = S.exitDoors || (S.exitDoors = game.grid.map((ch, i) => ch === 'O' ? [i % game.W + 0.5, Math.floor(i / game.W) + 0.5] : null).filter(Boolean));
        game.players.forEach((p) => { const t = p.tank; if (!t || !t.alive) return;
          const d = doors.length ? doors.reduce((a, q) => Math.hypot(q[0] - t.x, q[1] - t.y) < Math.hypot(a[0] - t.x, a[1] - t.y) ? q : a) : [t.x + 3, t.y];
          const far = d[0] - t.x > 0.6, want = far ? Math.atan2(d[1] - t.y, d[0] - t.x) : 0, da = Math.atan2(Math.sin(want - t.a), Math.cos(want - t.a));
          t.a += Math.max(-7 * dt, Math.min(7 * dt, da)); t.ta += Math.atan2(Math.sin(t.a - t.ta), Math.cos(t.a - t.ta)) * Math.min(1, dt * 8);
          const k = Math.min(1, 0.35 + S.phaseT * 2.4), sp = Math.min(8, Math.max(3.8, far ? Math.hypot(d[0] - t.x, d[1] - t.y) / Math.max(0.15, 0.75 - S.phaseT) : 3.8)) * k * Math.max(0.25, Math.cos(da));
          t.x += Math.cos(t.a) * sp * dt; t.y += Math.sin(t.a) * sp * dt; t.moving = sp; t.odo = (t.odo || 0) + sp * dt; });
      }
      if (S.phaseT > 1.0) { S.phase = 'none'; S.exitDoors = null; afterRoom(S.room); }
    } else if (S.phase === 'clear') {
      if (S.phaseT > (S.mode === 'story' ? 2.4 : 3.6)) {
        if (S.mode === 'story') {
          if (ST.ROOMS[S.room].boss) { playCut('outro'); return; }
          S.phase = 'none'; afterRoom(S.room);
        } else if (S.level + 1 >= LEVELS.length) victory();
        else slideTo(() => startLevel(S.level + 1));
      }
    } else if (S.phase === 'doom') { // Waldbrand-Ende: Luke auf, Sprung, Flucht ins Mauseloch, die Panzer brennen aus
      const D = E.DOOM, t0 = S.phaseT - dt, at = (x) => t0 < x && S.phaseT >= x, list = game.doomTanks || [];
      const boom = (q) => { if (!q || q.wreck || q.ghost) return; A.play('mboom'); rumbleAll(1, 1, 700); renderer.onEvents([{ e: 'blast', x: q.x, y: q.y, r: 1.6 }]); };
      renderer.doomT = S.phaseT; renderer.doomLine = S.talk ? S.talk.k : S.doomDone ? 9 : -1;
      game.doomTick(S.phaseT);
      if (renderer.doomLine >= 2) renderer.doomDragT = (renderer.doomDragT || 0) + dt;
      if (at(0.05)) A.play('alarm');
      if (at(D.hatch)) { A.play('clunk'); setTimeout(() => A.play('clunk'), 180); }
      if (at(D.hop)) { A.play('squeak'); setTimeout(() => A.play('squeak'), 180); }
      if (at(D.run)) { A.play('patter'); setTimeout(() => A.play('patter'), 450); }
      if (at(D.dive)) { A.play('poof'); setTimeout(() => A.play('poof'), 180); }
      if (at(D.boom)) boom(list[0]);
      if (at(D.boom + 0.28)) boom(list[1]);
      if (at(D.close)) { A.play('fire'); rumbleAll(0.5, 0.7, 1400); }
      if (at(D.dark)) A.play('dampf');
      if (at(D.peek)) { A.play('squeak'); setTimeout(() => A.play('squeak'), 300); }
      if (renderer.doomHook) { renderer.doomHook = false; A.play('kette'); }
      if (at(D.talk)) {
        commitCheese(ST.CHEESE.room); const r = S.room; S.room++; saveStory(); S.room--;
        const tk = ST.TALK[ST.ROOMS[r].name];
        talk(tk && tk.doom, () => { S.doomDone = { r, t: S.phaseT }; });
      }
      // weiter geht es erst, wenn die Füchse die Wracks am Haken haben
      if (S.doomDone && !S.talk && (renderer.doomReady || S.phaseT - S.doomDone.t > 7 || !(tkDoomLines(S.doomDone.r) > 2))) { const r = S.doomDone.r; S.doomDone = null; if (S.room === r) goNext(r); }
    } else if (S.phase === 'fail') {
      if (S.phaseT > 3.2) {
        if (S.lives > 0) { if (S.mode === 'story') startRoom(S.room); else startLevel(S.level); }
        else gameOver();
      }
    }
  }
  function streaks(won) {
    if (!game || S.mode === 'story') return;
    game.players.forEach((gp, i) => {
      const st = S.players[i] && S.players[i].stats; if (!st) return;
      if (gp.hitThisLevel) st.streak = 0; else if (won) st.streak++;
      st.bestStreak = Math.max(st.bestStreak || 0, st.streak);
    });
    checkPerks();
  }
  const exitRoom = () => S.mode === 'story' && !ST.ROOMS[S.room].boss && !ST.ROOMS[S.room].midboss && game && game.mode === 'exit';
  function levelWon() {
    streaks(true); S.exitDoors = null;
    S.lk = game ? game.players.map((gp) => gp.lk || 0) : []; S.ok = game ? game.otherKills || 0 : 0;
    if (S.mode === 'arcade' && game) game.players.forEach((gp, i) => { if (S.players[i]) { S.players[i].missiles = gp.missiles; S.players[i].guards = gp.guards; } });
    A.stopMusic(); A.play('won');
    S.phase = exitRoom() ? 'exitdrive' : 'clear'; S.phaseT = 0;
    if (S.mode === 'story') {
      S.extra = false;
      commitCheese(ST.ROOMS[S.room].boss || ST.ROOMS[S.room].midboss ? ST.CHEESE.boss : ST.CHEESE.room);
      if (!ST.ROOMS[S.room].boss) { S.room++; saveStory(); S.room--; }
    } else {
      S.extra = (S.level + 1) % 5 === 0 && S.level + 1 < LEVELS.length;
      if (S.extra) setTimeout(() => addLife('Welt geschafft!'), 1200);
      const perfect = game && game.players.every((gp) => !gp.hitThisLevel);
      S.teamStreak = perfect ? (S.teamStreak || 0) + 1 : 0;
      if (S.teamStreak >= 3) { S.teamStreak = 0; setTimeout(() => addLife('3 Missionen ohne Verlust!'), 2200); }
      if (S.level + 1 < LEVELS.length) { S.level++; saveArcade(); S.level--; }
    }
    renderAll();
  }
  // Käse gutschreiben: Eingesammeltes + Raum-Bonus (wer ausgeschieden ist, bekommt trotzdem den Bonus)
  function commitCheese(bonus) {
    if (game && game.opts.ultimate) S.ult = game.ult || 0; // Mausfreunde-Leiste bleibt über Räume erhalten
    if (game && game.players.length) { // liegengebliebene Käsestücke werden gerecht aufgeteilt
      const rest = game.cheeses.filter((k) => !k.big).reduce((a, k) => a + k.v, 0), n = game.players.length;
      game.players.forEach((gp, i) => { gp.cheese += Math.floor(rest / n) + (i < rest % n ? 1 : 0); });
      game.cheeses = game.cheeses.filter((k) => k.big);
    }
    // Gewinn aus dem Raum davor (Brand ohne Werkstatt) wird mit angezeigt
    const prev = S.gainCarry || [];
    S.gain = S.players.map((p, i) => { const g = ((game && game.players[i] && game.players[i].cheese) || 0); p.wallet = (p.wallet || 0) + g + bonus; if (game && game.players[i]) game.players[i].cheese = 0; const pr = prev[i] || [0, 0]; return [g + pr[0], bonus + pr[1]]; });
    S.gainCarry = S.phase === 'doom' ? S.gain : null;
  }
  // Schleich-Level: erwischt -> kurz anzeigen, dann von vorn (kostet kein Leben)
  function caughtRetry() {
    S.phase = 'caught'; S.phaseT = 0; A.stopMusic(); renderAll();
    setTimeout(() => { if (S.phase === 'caught') startRoom(S.room); }, 1600);
  }
  function levelLost() {
    streaks(false);
    if (S.mode === 'arcade') S.players.forEach((p) => { p.missiles = p.mStart || 0; p.guards = p.gStart || 0; });
    A.stopMusic(); A.play('lost');
    S.lives--; if (S.campaign) S.campaign.lostLives++; S.teamStreak = 0;
    S.phase = 'fail'; S.phaseT = 0;
    renderAll();
  }
  function gameOver() {
    S.phase = 'over'; game = null; A.play('gameover');
    if (S.mode === 'story') {
      const cp = S.cp && S.cp.wallet ? S.cp : null;
      const died = S.room;
      S.room = cp ? cp.room : storyCheckpoint(S.room); S.lives = storyLives();
      if (bossRoom(S.room) && S.room < died) S.room++; // alter Spielstand: Rastplatz im schon besiegten Bossraum -> gleich dahinter weiter
      if (cp) { // zurück auf den Stand vom Rastplatz
        S.cpLoss = S.players.map((p, i) => ({ up: Math.max(0, shopCount(p.shop) - shopCount(cp.shop[i])), w: p.wallet || 0 }));
        S.players.forEach((p, i) => { p.wallet = 0; p.shop = Object.assign({}, cp.shop[i] || {}); }); // Käse ist weg, Ausbauten wie am Rastplatz
        S.ult = cp.ult || 0; S.camps = (cp.camps || []).slice(); // die Tierlager nach dem Rastplatz besucht ihr noch einmal
      } else S.cpLoss = null;
      S.gain = null; S.gainCarry = null; S.arrived = false;
      saveStory();
    }
    else if (S.diff !== 'leicht') localStorage.removeItem('bp_save');
    endMenu.open({ title: '', items: () => S.mode === 'story' ? [
      { icon: '▶', label: `Ab Raum ${S.room + 1} weiter`, sub: 'letzter Rastplatz', act: () => { S.cpLoss = null; startRoom(S.room); } },
      { icon: '🏠', label: 'Hauptmenü', act: () => toMenu() },
    ] : [
      { icon: '▶', label: `Ab Mission ${checkpointOf(S.level) + 1} weiter`, hide: () => S.diff !== 'leicht', act: () => startCampaign(checkpointOf(S.level), true) },
      { icon: '↺', label: 'Neues Spiel ab Mission 1', act: () => startCampaign(0) },
      { icon: '🏠', label: 'Hauptmenü', act: () => toMenu() },
    ] });
    renderAll();
  }
  function victory() {
    S.phase = 'victory'; A.play('victory');
    localStorage.removeItem('bp_save');
    setTimeout(() => { if (S.phase === 'victory') A.ambient(true); }, 3500);
    renderAll();
  }
  const endMenu = new Menu(document.createElement('div'), null);

  // ---------- Abzeichen (nur Arcade) ----------
  function checkPerks() {
    if (S.mode === 'story') return;
    S.players.forEach((p, i) => {
      for (const k in E.PERKS) {
        if (p.perks.includes(k) || !E.PERKS[k].need(p.stats)) continue;
        p.perks.push(k);
        const P = E.PERKS[k];
        toast(`${P.icon} <b style="color:${pc(i)}">${esc(p.name)}</b> hat <b>${esc(P.name)}</b> freigeschaltet: ${esc(P.desc)}`, 'perk');
        A.play('perk');
        if (game && game.players[i]) { game.players[i].mods = E.modsFor(p.perks); game.applyMods(game.players[i]); }
      }
    });
  }

  // ---------- Boss besiegt: Zeitlupe, Rückblick auf den letzten Treffer, Siegesfeier ----------
  // Ablauf: 'slow' (Zeitlupe, Kamera rückt heran, Kettenexplosionen, die Helfer geben auf) -> 'replay' (die letzten zwei Sekunden
  // noch einmal, halb so schnell) -> 'party' (Feuerwerk, Schriftband, Fanfare). Erst danach öffnet sich die Tür bzw. zählt der Sieg.
  const BF = { slow: 2.1, replay: 4.9, party: 7.2 };
  const KC_N = 44, KC_W = navigator.maxTouchPoints > 1 ? 800 : 1100; // Rückblick: 44 verkleinerte Bilder im Abstand von 50 ms
  const kc = { ring: [], meta: [], n: 0, at: 0, w: 0, h: 0, lock: false }; let kcOn = false;
  function kcRecord(now) {
    if (kc.lock || now - kc.at < 50) return; kc.at = now;
    const cv = $('cv'); if (!cv.width) return;
    const w = Math.min(cv.width, KC_W), h = Math.round(cv.height * w / cv.width);
    if (kc.w !== w || kc.h !== h) { kc.ring = []; kc.meta = []; kc.n = 0; kc.w = w; kc.h = h; }
    const k = kc.n % KC_N; let c = kc.ring[k]; if (!c) { c = kc.ring[k] = document.createElement('canvas'); c.width = w; c.height = h; }
    try { c.getContext('2d').drawImage(cv, 0, 0, w, h); } catch (e) { return; }
    const sc = w / cv.width, P = (t) => [(renderer.ox + t.x * renderer.ts) * sc, (renderer.oy + t.y * renderer.ts) * sc], bs = game.tanks.find((t) => t.alive && t.T && t.T.boss);
    kc.meta[k] = { boss: bs ? P(bs) : null, pl: game.players.map((p) => (p.tank && p.tank.alive ? P(p.tank) : null)), r: renderer.ts * sc };
    kc.n++; if (S.bf && S.bf.rec > 0 && --S.bf.rec === 0) kc.lock = true;
  }
  const kcFrames = () => { const cnt = Math.min(kc.n, KC_N), o = []; for (let i = 0; i < cnt; i++) { const k = (kc.n - cnt + i) % KC_N; o.push([kc.ring[k], kc.meta[k]]); } return o; };
  function bfReset() {
    const el = $('bossFx'); if (el) el.className = 'bossfx hidden';
    const cv = $('cv'); if (cv) { cv.style.transform = ''; cv.style.transition = ''; }
    if (S.bf) { A.triumph('off'); if (game) game.hold = false; }
    S.bf = null; kc.n = 0; kc.lock = false; kc.meta = [];
    const L = S.mode === 'story' ? ST.ROOMS[S.room] : LEVELS[S.level]; kcOn = !!(L && (L.boss || L.midboss)); // aufgezeichnet wird nur in Bossräumen
  }
  function bossFinale(ev) {
    if (S.bf || !game) return;
    const cv = $('cv'), k = cv.clientWidth / (cv.width || 1), el = $('bossFx');
    const frames = kc.n >= 14;
    S.bf = { t: 0, stage: 'slow', x: ev.x, y: ev.y, name: ev.name || 'Der Boss', kp: ev.kp, next: 0.12, booms: 0, rec: 4, replay: frames, fi: -1 };
    game.hold = true; A.stopMusic(); A.triumph('rise', BF.slow + (frames ? BF.replay : 0));
    cv.style.transformOrigin = `${(renderer.ox + ev.x * renderer.ts) * k}px ${(renderer.oy + ev.y * renderer.ts) * k}px`; cv.style.transition = 'transform .45s cubic-bezier(.2,.8,.2,1)'; cv.style.transform = 'scale(1.22)';
    el.className = 'bossfx slow';
  }
  function bfTick(dt) {
    const b = S.bf, el = $('bossFx'); if (!b || !game) return 1;
    b.t += dt;
    if (b.stage === 'slow') {
      if (b.t >= b.next && b.t < 1.5) { // der Boss zerlegt sich in einer Kette, seine Helfer geben einer nach dem anderen auf
        b.next = b.t + 0.17; const a = Math.random() * 6.28, d = 0.3 + Math.random() * 1.2;
        renderer.onEvents([{ e: 'blast', x: b.x + Math.cos(a) * d, y: b.y + Math.sin(a) * d, r: 0.9 + Math.random() * 0.8 }]); if (b.booms++ % 2 === 0) A.play('boom'); rumbleAll(0.5, 0.8, 150);
        game.routOne();
      }
      if (b.t > 1.3 && !b.out) { b.out = true; const cv = $('cv'); cv.style.transition = 'transform .7s ease-in-out'; cv.style.transform = ''; }
      if (b.t >= BF.slow) {
        while (game.routOne()) { /* niemand bleibt übrig */ }
        b.t = 0;
        if (b.replay) { b.stage = 'replay'; b.frames = kcFrames(); const c = $('bfCv'); c.width = kc.w; c.height = kc.h; const who = S.players[b.kp]; $('bfCap').innerHTML = who ? `Letzter Treffer: <b style="color:${pc(b.kp)}">${esc(who.name)}</b>` : 'Der letzte Treffer'; el.className = 'bossfx replay'; A.play('back'); }
        else bfParty();
      }
      return b.t < 1.3 && b.stage === 'slow' ? 0.16 : b.stage === 'slow' ? Math.min(1, 0.16 + (b.t - 1.3) / 0.8 * 0.84) : 0;
    }
    if (b.stage === 'replay') {
      const fr = b.frames, n = fr.length, play = BF.replay - 1.1, i = Math.min(n - 1, Math.floor(b.t / play * n));
      if (i !== b.fi) {
        b.fi = i; const c = $('bfCv').getContext('2d'), [img, m] = fr[i]; c.drawImage(img, 0, 0);
        if (m) { // Marken laufen mit: Ring um den Boss, Ring in Spielerfarbe um den Schützen
          c.lineWidth = Math.max(2, m.r * 0.07);
          if (m.boss) { c.strokeStyle = 'rgba(255,225,120,.9)'; c.setLineDash([m.r * 0.35, m.r * 0.2]); c.lineDashOffset = -i * m.r * 0.12; c.beginPath(); c.arc(m.boss[0], m.boss[1], m.r * 1.55, 0, 6.2832); c.stroke(); c.setLineDash([]); }
          const kp = m.pl[b.kp]; if (kp) { c.strokeStyle = pc(b.kp); c.beginPath(); c.arc(kp[0], kp[1], m.r * 0.95, 0, 6.2832); c.stroke(); }
        }
      }
      if (b.t >= play && !b.stamp) { b.stamp = true; el.classList.add('stamp'); A.play('bosshit'); rumbleAll(1, 1, 260); }
      if (b.t >= BF.replay) { b.t = 0; bfParty(); }
      return 0;
    }
    // Feier: Feuerwerk über dem Feld, die Mäuse jubeln
    if (b.t >= b.next) { b.next = b.t + 0.3 + Math.random() * 0.45; renderer.fireworkAt(2 + Math.random() * (game.W - 4), 1.5 + Math.random() * (game.H - 3)); A.play('firework'); if (Math.random() < 0.5) A.play('squeak'); }
    if (b.t >= BF.party) { game.hold = false; S.bf = null; kc.lock = false; kc.n = 0; el.className = 'bossfx hidden'; lastHud = ''; }
    return 1;
  }
  function bfParty() {
    const b = S.bf, el = $('bossFx'); b.stage = 'party'; b.next = 0;
    const who = S.players[b.kp];
    $('bfBand').innerHTML = `<small>Geschafft!</small><b>${esc(b.name)}</b><i>ist besiegt${who ? ` · letzter Treffer: <u style="color:${pc(b.kp)}">${esc(who.name)}</u>` : ''}</i>`;
    const cols = ['#ffd34d', '#ff6b8a', '#6fd6ff', '#8ef08e', '#c58af9', '#ffffff'];
    $('bfConf').innerHTML = Array.from({ length: 70 }, (_, i) => `<i style="left:${(Math.random() * 100).toFixed(1)}%;background:${cols[i % cols.length]};animation-delay:${(Math.random() * 2.6).toFixed(2)}s;animation-duration:${(2.6 + Math.random() * 2.2).toFixed(2)}s;--r:${Math.round(Math.random() * 360)}deg;--x:${Math.round(Math.random() * 160 - 80)}px"></i>`).join('');
    el.className = 'bossfx party'; A.triumph('party'); rumbleAll(0.8, 1, 400);
  }

  // ---------- HUD und Overlays ----------
  // Zeichen fürs HUD: eigene kleine Vektor-Bilder statt Emoji (scharf in jeder Größe, ein Stil)
  const HI = (d) => `<svg class="hi" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const HUD_IC = {
    rocket: HI('<path d="M12 1.5c3 2.3 4.5 5.6 4.5 9.5v5h-9v-5c0-3.9 1.5-7.2 4.5-9.5z" fill="currentColor"/><circle cx="12" cy="9" r="1.9" fill="#0d1018"/><path d="M7.5 12.5L4 17.5v3l3.5-2zM16.5 12.5L20 17.5v3l-3.5-2z" fill="currentColor" opacity=".75"/><path d="M10 17h4l-2 5.5z" fill="#ffb02e"/>'),
    shield: HI('<path d="M12 2l8 3v6.2c0 4.9-3.3 9-8 10.8-4.7-1.8-8-5.9-8-10.8V5z" fill="currentColor"/><path d="M12 4.6v15c3.3-1.5 5.6-4.7 5.6-8.4V6.7z" fill="#fff" opacity=".3"/>'),
    bolt: HI('<path d="M13.5 1.5L4.5 13.5h6l-1.5 9 10-13h-6.3z" fill="currentColor"/>'),
    drill: HI('<path d="M5 3h14v4H5z" fill="currentColor" opacity=".7"/><path d="M6.5 8h11L12 22.5z" fill="currentColor"/><path d="M7.5 10.5l9 1.5M9 14l6 1.3M10.5 17.5l3 .800" stroke="#0d1018" stroke-width="1.4" fill="none"/>'),
    mine: HI('<path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l2.7 2.7M16.3 16.3L19 19M19 5l-2.7 2.7M7.7 16.3L5 19" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="12" r="6.5" fill="currentColor"/><circle cx="12" cy="12" r="2.3" fill="#ff4d3d"/>'),
    cheese: HI('<path d="M2 15L17 4c3.3 1.1 5 4.4 5 8.5V20H2z" fill="#ffd34d" stroke="#9a6f16" stroke-width="1.5" stroke-linejoin="round"/><circle cx="8.5" cy="16" r="1.7" fill="#c9952a"/><circle cx="15" cy="13.5" r="1.3" fill="#c9952a"/><circle cx="17.5" cy="17.3" r="1" fill="#c9952a"/>'),
    kill: HI('<circle cx="12" cy="12" r="7.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M12 1.5v6M12 16.5v6M1.5 12h6M16.5 12h6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/>'),
    heart: HI('<path d="M12 21.5C5.5 16.5 2 13 2 8.8 2 5.7 4.4 3.5 7.2 3.5c1.9 0 3.7 1 4.8 2.7 1.1-1.7 2.9-2.7 4.8-2.7C19.6 3.5 22 5.7 22 8.8c0 4.2-3.5 7.7-10 12.7z" fill="currentColor"/><path d="M7.3 6.2c-1.6 0-2.8 1.2-2.8 2.8" stroke="#fff" stroke-width="1.5" stroke-linecap="round" fill="none" opacity=".65"/>'),
    mouse: HI('<circle cx="6.5" cy="7" r="4.2" fill="currentColor"/><circle cx="17.5" cy="7" r="4.2" fill="currentColor"/><circle cx="6.5" cy="7" r="2" fill="#ff9dbb"/><circle cx="17.5" cy="7" r="2" fill="#ff9dbb"/><ellipse cx="12" cy="14" rx="7.5" ry="7" fill="currentColor"/><circle cx="9.3" cy="12.7" r="1.2" fill="#0d1018"/><circle cx="14.7" cy="12.7" r="1.2" fill="#0d1018"/><ellipse cx="12" cy="16.5" rx="1.3" ry="1" fill="#ff7fa3"/>'),
    mortar: HI('<path d="M4 20h16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M7 20l4.500-9M15.500 20l-2-5" stroke="currentColor" stroke-width="1.600" stroke-linecap="round" fill="none"/><path d="M9.300 13.200l5.400-9.400 3 1.700-5.400 9.400z" fill="currentColor"/><circle cx="19.500" cy="3.800" r="1.500" fill="currentColor"/>'),
    boost: HI('<path d="M3 5l7.5 7L3 19v-4.200L6.200 12 3 9.200zM11 5l7.500 7L11 19v-4.200l3.200-2.800L11 9.200z" fill="currentColor"/><path d="M19.500 8l2 4-2 4" stroke="currentColor" stroke-width="1.800" fill="none" stroke-linecap="round"/>'),
    flag: HI('<path d="M5 2v20" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M6.5 3.5h12l-3 4.2 3 4.3h-12z" fill="currentColor"/>'),
    plating: HI('<path d="M4 6l8-3 8 3v6l-8 3-8-3z" fill="currentColor"/><path d="M4 14l8 3 8-3v4l-8 3-8-3z" fill="currentColor" opacity=".6"/>'),
  };
  // Euer Panzer im HUD: zeigt, was eingebaut ist (Doppelrohr, Panzerplatten, großer Panzer, Roboter, Helikopter)
  function playerIcon(i, size) {
    const c = pc(i), lv = (S.mode === 'story' && S.players[i] && S.players[i].shop) || {}, hull = lv.hull || 0, twin = !!lv.twin;
    const dk = 'rgba(0,0,0,.35)', lt = 'rgba(255,255,255,.35)';
    let g;
    if (lv.heli) g = `<ellipse cx="22" cy="24" rx="12" ry="7" fill="${c}" stroke="${dk}" stroke-width="1.5"/><path d="M33 22h10l2-4v12l-2-4H33z" fill="${c}" stroke="${dk}" stroke-width="1.2"/><ellipse cx="17" cy="24" rx="4.5" ry="4" fill="#bfe6ff" opacity=".9"/><g class="pi-rot"><path d="M22 4v40M2 24h40" stroke="#e9eef7" stroke-width="2.6" stroke-linecap="round" opacity=".85"/></g><circle cx="22" cy="24" r="2.4" fill="#2a2a2e"/>`;
    else if (hull >= 3) g = `<rect x="6" y="8" width="9" height="7" rx="2" fill="#2a2a2e"/><rect x="6" y="33" width="9" height="7" rx="2" fill="#2a2a2e"/><rect x="29" y="8" width="9" height="7" rx="2" fill="#2a2a2e"/><rect x="29" y="33" width="9" height="7" rx="2" fill="#2a2a2e"/><rect x="11" y="13" width="22" height="22" rx="6" fill="${c}" stroke="${dk}" stroke-width="1.5"/><rect x="30" y="15" width="14" height="4" rx="1.5" fill="#3a3d46"/><rect x="30" y="29" width="14" height="4" rx="1.5" fill="#3a3d46"/><circle cx="22" cy="24" r="6" fill="${lt}"/><circle cx="22" cy="24" r="3" fill="#bfe6ff"/>`;
    else {
      const big = hull >= 2, y0 = big ? 6 : 9, h = big ? 36 : 30;
      g = `<rect x="4" y="${y0}" width="34" height="8" rx="3" fill="#2a2a2e"/><rect x="4" y="${y0 + h - 8}" width="34" height="8" rx="3" fill="#2a2a2e"/><path d="M8 ${y0 + 2.5}h26M8 ${y0 + h - 5.5}h26" stroke="#55585f" stroke-width="2" stroke-dasharray="2 3"/>
        <rect x="7" y="${y0 + 5}" width="28" height="${h - 10}" rx="4" fill="${c}" stroke="${dk}" stroke-width="1.5"/>${hull >= 1 ? `<rect x="9" y="${y0 + 7}" width="8" height="${h - 14}" rx="2" fill="${lt}"/><rect x="27" y="${y0 + 7}" width="6" height="${h - 14}" rx="2" fill="${dk}"/>` : ''}
        ${twin ? '<rect x="22" y="19" width="23" height="3.6" rx="1.5" fill="#3a3d46"/><rect x="22" y="25.4" width="23" height="3.6" rx="1.5" fill="#3a3d46"/>' : '<rect x="22" y="21.8" width="23" height="4.4" rx="1.8" fill="#3a3d46"/>'}
        <circle cx="21" cy="24" r="${big ? 8.5 : 7.5}" fill="${c}" stroke="${dk}" stroke-width="1.5"/><circle cx="19" cy="22" r="2.6" fill="${lt}"/>`;
    }
    return `<svg class="pi" width="${size}" height="${size}" viewBox="0 0 48 48">${g}</svg>`;
  }
  // Kurze Animationen überleben das Neuzeichnen des HUD: Die Klasse bleibt für ihre Dauer gesetzt, eine negative Verzögerung lässt sie an derselben Stelle weiterlaufen.
  const hudFx = {}; let hudPrev = null, hudGame = null, hudMax = [{}, {}];
  const fxOn = (key, ms) => { hudFx[key] = [performance.now(), ms]; };
  const fxAt = (key, cls) => { const f = hudFx[key]; if (!f) return ['', '']; const el = performance.now() - f[0]; if (el >= f[1]) { delete hudFx[key]; return ['', '']; } return [' ' + cls, `animation-delay:-${Math.round(el)}ms;`]; };
  let lastHud = '';
  function hud() {
    if (!game) return;
    const story = S.mode === 'story', L = story ? ST.ROOMS[S.room] : LEVELS[S.level];
    const sum = game.summary();
    const all = [];
    for (const ch of L.map.join('')) if (E.LETTER[ch]) all.push(E.LETTER[ch]);
    all.sort((a, b) => TYPE_ORDER.indexOf(a) - TYPE_ORDER.indexOf(b));
    const alive = {}; game.tanks.forEach((t) => { if (t.team === 'e' && t.alive) alive[t.type] = (alive[t.type] || 0) + 1; });
    const boss = sum.boss;
    const foes = all.filter((ty) => !(boss && E.TYPES[ty].boss)).map((ty) => { const on = alive[ty] > 0; if (on) alive[ty]--; return [ty, on]; });
    // Aufgabe (Tür, Rätsel, Flagge, Feuer)
    let goal = '';
    if (sum.mode === 'goal') goal = '🏁 Fahrt beide zur Zielflagge!';
    else if (sum.mode === 'exit') goal = sum.doorsOpen ? '🚪 Die Tür ist offen – fahrt hindurch!' : !sum.solved ? puzzleHint() : sum.enemies ? '⚔️ Besiegt alle Gegner – dann öffnet sich die Tür' : '';
    if (game.mice) goal = '🌾 Schleicht zur Flagge – im hohen Gras seid ihr unsichtbar';
    if (sum.fire) goal = sum.doorsOpen ? '🔥 Feuer! Schnell durch die Tür!' : '🔥 Der Wald brennt – weiter nach rechts!';
    const key = [S.mode, S.level, S.room, S.lives, Math.round(game.ult || 0), foes.join(), boss ? boss.hp : '', goal, JSON.stringify(sum.players), S.players.map((p) => p.name + p.stats.kills + online.has(p.pid) + (p.perks || []).join() + (p.wallet || 0)).join()].join('|');
    if (key === lastHud) return;
    lastHud = key;
    // Was hat sich seit dem letzten Bild geändert? Daraus entstehen die kleinen Bewegungen (Hülse fliegt, Käse hüpft, Herz zerspringt).
    const now = { lives: S.lives, dead: foes.map((f) => !f[1]), boss: boss ? boss.hp : null, goal, pl: sum.players.map((ps, i) => ({ b: ps.bullets, m: ps.mines, c: (S.players[i] ? S.players[i].wallet || 0 : 0) + (ps.cheese || 0), k: S.players[i] ? S.players[i].stats.kills : 0, a: ps.alive, s: ps.shield, r: ps.missiles, g: ps.guards, o: ps.boosts, q: ps.mortars })) };
    if (hudGame !== game) { hudGame = game; hudPrev = null; hudMax = [{}, {}]; for (const k in hudFx) delete hudFx[k]; }
    const pv = hudPrev;
    if (pv) {
      if (now.lives < pv.lives) fxOn('life' + now.lives, 700);
      now.dead.forEach((d, k) => { if (d && !pv.dead[k]) fxOn('foe' + k, 500); });
      if (now.boss !== null && pv.boss !== null && now.boss < pv.boss) fxOn('boss', 350);
      if (now.goal !== pv.goal && now.goal) fxOn('goal', 700);
      now.pl.forEach((q, i) => { const o = pv.pl[i]; if (!o) return;
        if (q.b < o.b) for (let k = q.b; k < o.b; k++) fxOn('b' + i + k, 320);
        if (q.b > o.b) for (let k = o.b; k < q.b; k++) fxOn('l' + i + k, 260);
        if (q.c > o.c) fxOn('c' + i, 450); if (q.k > o.k) fxOn('k' + i, 450);
        if ((o.a && !q.a) || (o.s && !q.s)) fxOn('hit' + i, 450);
        if (q.r < o.r) fxOn('r' + i, 400); if (q.g < o.g) fxOn('g' + i, 400); if (q.o < o.o) fxOn('o' + i, 400); if (q.q < o.q) fxOn('q' + i, 400); if (q.m < o.m) fxOn('m' + i, 400);
      });
    }
    hudPrev = now;
    let enemies = foes.map(([ty, on], k) => { const f = fxAt('foe' + k, 'pop'); return `<span class="eic ${on ? '' : 'dead'}${f[0]}" style="${f[1]}">${foeIcon(ty, 28)}</span>`; }).join('');
    if (boss) { const f = fxAt('boss', 'hit'); enemies = `<div class="bossbar${f[0]}" style="${f[1]}"><span class="bname">👑 ${esc(boss.name)}</span>${boss.rounds ? `<span class="bround r${boss.round}">Runde ${boss.round}/${boss.rounds}</span>` : ''}<div class="bb"><i style="width:${Math.max(0, 100 * boss.hp / boss.max)}%"></i>${boss.rounds ? '<b style="left:33.33%"></b><b style="left:66.67%"></b>' : ''}</div><span class="bhp">${boss.hp}/${boss.max}</span></div>` + enemies; }
    const total = story ? ST.ROOMS.length : LEVELS.length, at = story ? S.room : S.level;
    $('hMission').innerHTML = `<small>${story ? 'Raum' : 'Mission'}</small><b>${at + 1}</b><i>/ ${total}</i>`;
    $('hName').textContent = story ? L.name : L.name + ' · ' + WORLDS[worldOf(S.level)].name;
    const gf = fxAt('goal', 'new');
    $('hEnemies').innerHTML = (goal ? `<span class="hgoal${gf[0]}" style="${gf[1]}">${goal}</span>` : '') + enemies;
    const maxL = story ? storyLives() : maxLives();
    $('hLives').innerHTML = Array.from({ length: Math.max(maxL, S.lives) }, (_, k) => { const f = fxAt('life' + k, 'lost'); return `<span class="hh ${k < S.lives ? 'on' : ''}${f[0]}" style="${f[1]}">${HUD_IC.heart}</span>`; }).join('');
    const ul = $('hUlt'), uv = story && game && !game.mice ? Math.round(game.ult || 0) : -1;
    ul.className = 'ult' + (uv >= 100 ? ' full' : ''); ul.innerHTML = uv < 0 ? '' : uv >= 100 ? `${HUD_IC.mouse} Mausfreunde bereit! <b>L3 + R3</b>` : `${HUD_IC.mouse}<span class="ub"><i style="width:${uv}%"></i></span>`;
    // Weg durch die Kampagne: dünne Leiste mit den Rastplätzen
    const pg = $('hProg');
    if (pg) pg.innerHTML = total > 1 ? `<i style="width:${100 * at / (total - 1)}%"></i>${story ? ST.CHECKPOINTS.filter((r) => r > 0).map((r) => `<u class="${r <= at ? 'on' : ''}" style="left:${100 * r / (total - 1)}%"></u>`).join('') : ''}<em style="left:${100 * at / (total - 1)}%"></em>` : '';
    [0, 1].forEach((i) => {
      const el = $('side' + i), p = S.players[i];
      if (!p) { el.innerHTML = ''; el.classList.add('empty'); return; }
      el.classList.remove('empty');
      const ps = sum.players[i], dead = ps && !ps.alive, mice = !!(game && game.mice), mx = hudMax[i];
      mx.r = Math.max(mx.r || 0, ps.missiles); mx.g = Math.max(mx.g || 0, ps.guards);
      const cls = (k, c) => fxAt(k + i, c);
      const shells = Array.from({ length: ps.maxB }, (_, k) => { const f = fxAt('b' + i + k, 'out'), l = fxAt('l' + i + k, 'in'); return `<i class="sh ${k < ps.bullets ? 'on' : ''}${f[0]}${l[0]}" style="${f[1] || l[1]}"></i>`; }).join('');
      const slot = (ic, o) => { const f = o.fx ? cls(o.fx, 'use') : ['', '']; return `<span class="hs${o.on ? ' on' : ''}${o.act ? ' act' : ''}${o.cls ? ' ' + o.cls : ''}${f[0]}" style="${o.cd != null ? `--cd:${o.cd};` : ''}${f[1]}"><i class="hs-ic">${HUD_IC[ic]}</i>${o.n != null ? `<b>${o.n}</b>` : ''}${o.t ? `<small>${o.t}</small>` : ''}${o.key ? gk(o.key) : ''}</span>`; };
      const slots = (ps.boosts != null && !mice ? slot('boost', { on: ps.boosts > 0 || !!ps.boost, act: !!ps.boost, n: ps.boost ? null : ps.boosts, t: ps.boost ? ps.boost + ' s' : '', key: 'l3', cls: 'c-boost', fx: 'o' }) : '')
        + (ps.maxM ? slot('mine', { on: ps.mines > 0, n: ps.mines, key: 'l2', cls: 'c-mine', fx: 'm' }) : '')
        + (mx.r ? slot('rocket', { on: ps.missiles > 0, act: !!ps.charge, n: ps.missiles, t: ps.charge ? ps.charge + ' %' : '', key: 'l1', cls: 'c-rocket', fx: 'r', cd: ps.charge ? 1 - ps.charge / 100 : null }) : '')
        + (ps.mortMax ? slot('mortar', { on: ps.mortars > 0, act: !!ps.mortAim, n: ps.mortars, key: 'r1', cls: 'c-mortar', fx: 'q' }) : '')
        + (mx.g || ps.guard ? slot('shield', { on: ps.guards > 0 || !!ps.guard, act: !!ps.guard, n: ps.guards, t: ps.guard ? ps.guard + ' s' : '', key: 'sq', cls: 'c-guard', fx: 'g' }) : '')
        + (ps.emp !== null ? slot('bolt', { on: !ps.emp, t: ps.emp ? ps.emp + ' s' : '', key: 'tr', cls: 'c-emp' + (ps.emp ? ' cool' : ''), cd: ps.emp ? Math.min(1, ps.emp / 20) : null }) : '')
        + (ps.drill !== null ? slot('drill', { on: true, act: !!ps.drill, key: ps.emp !== null ? 'o' : 'tr', cls: 'c-drill' }) : '');
      const state = !online.has(p.pid) ? '🎮 Controller getrennt' : dead ? (ps.down ? (ps.revive ? '⛑️ Hilfe kommt … ' + ps.revive + ' %' : '⛑️ Wiederbeleben!') : ps.respawn ? 'Zurück in ' + ps.respawn + ' s' : '💥 Zerstört') : '';
      const hit = cls('hit', 'hit'), cf = cls('c', 'bump'), kf = cls('k', 'bump');
      const lowAmmo = !dead && !mice && ps.bullets === 0;
      el.innerHTML = `<div class="pcard2 ${i ? 'r' : 'l'}${dead ? ' dead' : ''}${ps.shield ? ' shielded' : ''}${ps.guard ? ' guarded' : ''}${ps.bees ? ' stung' : ''}${hit[0]}" style="--pc:${pc(i)};${hit[1]}">
        <div class="pc-port">${mice ? `<span class="pmouse">${mouseFace(i, 46)}</span>` : playerIcon(i, 50)}<span class="pc-tag">P${i + 1}</span></div>
        <div class="pc-main">
          <div class="pc-top"><span class="pname">${esc(p.name)}</span>${story ? `<span class="pcheese${cf[0]}" style="${cf[1]}">${HUD_IC.cheese}<b>${now.pl[i].c}</b></span>` : ''}<span class="pkills${kf[0]}" style="${kf[1]}">${HUD_IC.kill}<b>${p.stats.kills}</b></span></div>
          <div class="pc-row">${state ? `<span class="pstate2">${state}</span>` : mice ? '<span class="pstate2 burnt">🔥 Panzer ausgebrannt · zu Fuß</span>' : `<span class="ammo${lowAmmo ? ' empty' : ''}">${shells}</span>${slots}`}</div>
          <div class="pperks">${ps.bees ? `<span class="buff bees" title="Bienen: kein Schuss">🐝 Bienen! <small>${ps.bees} s</small></span>` : ''}${ps.shield ? `<span class="buff hull" title="Schutzhülle">${HUD_IC.plating} Schutzhülle</span>` : ''}${ps.buffs.map(([k, t]) => `<span class="buff">${E.PICKUPS[k].icon}<small>${t}</small></span>`).join('')}${story ? '' : (p.perks || []).map((k) => `<span class="perk" title="${esc(E.PERKS[k].name)}">${E.PERKS[k].icon}</span>`).join('')}</div>
        </div>
      </div>`;
    });
  }
  // „NEU“ in der Raumübersicht: jeder Gegnertyp genau in dem Raum, in dem er zum ersten Mal vorkommt (aus den Karten berechnet, nicht von Hand gepflegt)
  let newMemo = null;
  function storyNew(room) {
    if (!newMemo) { const seen = new Set(); newMemo = ST.ROOMS.map((r) => { const o = []; for (const ch of r.map.join('')) { const t = E.LETTER[ch]; if (t && !seen.has(t)) { seen.add(t); if (!E.TYPES[t].boss) o.push(t); } } return o; }); }
    return newMemo[room] || [];
  }
  function puzzleHint() {
    const pz = game.puzzles.find((q) => !q.solved); if (!pz) return '';
    if (pz.kind === 'tones') return pz.demo >= 0 ? '🎵 Gut zuhören …' : `🎵 Klangsteine in der richtigen Reihenfolge abschießen (${pz.pos}/${pz.seq.length})`;
    if (pz.kind === 'plates' && game.cover && game.plates.some((i) => { const cv = game.cover.get(i); return cv && !cv.gone; })) { const n = game.plates.length, f = game.plates.filter((i) => { const cv = game.cover.get(i); return !cv || cv.gone; }).length; return `🔎 Findet die ${n === 2 ? 'zwei' : n} versteckten Platten (${f}/${n} gefunden)`; }
    if (pz.kind === 'plates') return `🟨 Beide gleichzeitig auf die gelben Platten (${pz.on || 0}/${Math.min(game.plates.length, game.players.filter((p) => p.tank && p.tank.alive).length)})`;
    if (pz.kind === 'switches') return `⚡ Beide Strom-Schalter mit EMP treffen (${game.switches.filter((s) => s.on > 0).length}/${game.switches.length})`;
    if (pz.kind === 'lamps') return `🏮 Alle Laternen anschießen (${game.lanterns.filter((l) => l.lit).length}/${game.lanterns.length})`;
    return '';
  }
  function menuHtml(m) {
    const p = m.page(), its = m.items();
    return `<div class="pm-list">${p.title ? `<div class="ml-title">${esc(p.title)}</div>` : ''}${its.map((it, k) => {
      const v = it.val ? `<span class="ml-val">${it.change ? '<i>◀</i>' : ''}${it.val()}${it.change ? '<i>▶</i>' : ''}</span>` : '';
      return `<div class="ml-it ${k === p.i ? 'on' : ''}" style="--d:${k * 40}ms"><span class="ml-lbl">${it.icon ? `<span class="ml-ic">${it.icon}</span>` : ''}${it.label}${it.sub ? `<small>${it.sub}</small>` : ''}</span>${v}</div>`;
    }).join('')}</div>${p.extra ? p.extra() : ''}<div class="pm-help">${gk('ud')} Auswählen ${gk('x')} Bestätigen ${gk('o')} Zurück</div>`;
  }
  function overlay() {
    const o = $('overlay');
    let h = '';
    const story = S.mode === 'story', L = story ? ST.ROOMS[S.room] : LEVELS[S.level];
    if (S.sliding || (S.talk && !S.paused) || (S.chapterUntil && performance.now() < S.chapterUntil && S.phase === 'intro' && !S.paused)) { o.classList.add('hidden'); if (S.chapterUntil && performance.now() < S.chapterUntil) setTimeout(renderAll, 250); return; }
    if (S.paused && pauseMenu.page()) {
      h = `<div class="card-ov pause">${S.pauseWhy ? `<div class="why">🎮 ${esc(S.pauseWhy)}</div>` : ''}${menuHtml(pauseMenu)}</div>`;
    } else if (S.camp && S.phase === 'intro' && game) {
      h = campHtml();
    } else if (S.phase === 'intro' && game) {
      const cnt = {};
      for (const ch of L.map.join('')) if (E.LETTER[ch]) cnt[E.LETTER[ch]] = (cnt[E.LETTER[ch]] || 0) + 1;
      const isNew = (t) => (story ? storyNew(S.room).includes(t) : L.newFoe === t);
      const list = TYPE_ORDER.filter((t) => cnt[t]).map((t, k) => `<div class="foe ${isNew(t) ? 'new' : ''}" style="--d:${k * 70}ms">${isNew(t) ? '<span class="newb">NEU</span>' : ''}${foeIcon(t, 46)}<b>${cnt[t]}× ${esc(E.TYPES[t].name)}</b><span>${esc(E.TYPES[t].desc)}</span></div>`).join('');
      const goHint = S.ready ? '' : `<div class="go-hint">Bereit? ${gk('x')} drücken</div>`;
      const head = story ? `<div class="world">Raum ${S.room + 1} von ${ST.ROOMS.length}${L.boss ? ' · Endkampf' : L.midboss ? ' · Bosskampf' : ''}</div>` : `<div class="world">${esc(WORLDS[worldOf(S.level)].name)} · Mission ${S.level + 1}${L.boss ? ' · Endboss' : ''}</div>`;
      const tip = (story && S.pendingUp ? `<div class="up-box"><span class="up-ic sm">${S.pendingUp.icon}</span><div><div class="world">Neue Ausrüstung</div><b>${esc(S.pendingUp.name)}</b><small>${esc(solo(S.pendingUp, 'desc'))}</small></div></div>` : '') + (story && L.tip ? `<div class="room-tip">💡 ${esc(solo(L, 'tip'))}</div>` : '') + (story && L.animal && game.cage && !game.cage.gone ? `<div class="room-tip side">🐾 <b>Nebenmission:</b> Hier sitzt ${esc(L.animal.name)}, ${esc(L.animal.art)}, im Käfig. Drei Treffer brechen ihn auf – freiwillig, aber im Tierlager gibt es dafür Käse.</div>` : '');
      const lv = hearts(S.lives, story ? storyLives() : maxLives());
      const canBuy = story ? S.players.map((p, i) => shopRows(i).filter((r) => r.can).length) : [];
      const arr = story && S.arrived && S.room > 0 ? `<div class="arrive"><span class="sv">💾 Gespeichert</span>${S.cpNew ? '<span class="cp new">🚩 Rastplatz erreicht</span>' : S.cp ? `<span class="cp">🚩 Rastplatz: Raum ${S.cp.room + 1}</span>` : ''}${(S.gain || []).map((g, i) => S.players[i] ? `<span class="gn" style="--pc:${pc(i)}">🧀 ${esc((ST.MICE[i] || {}).name || S.players[i].name)} +${g[0] + g[1]} <small>(${S.players[i].wallet || 0})</small></span>` : '').join('')}</div>` : '';
      const shopHint = story && S.room > 0 && !S.ready && !L.mice ? `<div class="shop-hint">${gk('tr')} Käse-Werkstatt${canBuy.some((n) => n > 0) ? ' <b>· etwas kaufbar!</b>' : ''}</div>` : '';
      if (S.count >= 4 && (L.boss || L.midboss)) {
        const bt = TYPE_ORDER.find((t) => E.TYPES[t].boss && cnt[t]);
        const B = E.TYPES[bt];
        h = `<div class="card-ov intro boss">${head}<h1>${esc(L.name)}</h1>
          <div class="boss-pic">${foeIcon(bt, 120)}</div><div class="boss-name">${esc(B.name)}</div><p>${esc(B.desc)} · ${(game.tanks.find((t) => t.T === B) || {}).maxHp || B.hp} Treffer</p>
          ${arr}${tip}<div class="foes">${list}</div><div class="lives-big">${lv}</div>${goHint}${shopHint}</div>`;
      } else if (S.count >= 4) h = `<div class="card-ov intro">${head}<h1>${esc(L.name)}</h1>${arr}${tip}<div class="foes">${list}</div><div class="lives-big">${lv}</div>${goHint}${shopHint}</div>`;
      else h = `<div class="count" key="${S.count}">${S.count}</div>`;
    } else if (S.phase === 'clear') {
      const rows = S.players.map((p, i) => `<div class="res" style="--pc:${pc(i)}"><b>${esc(p.name)}</b><span>${S.lk[i] || 0} ${S.lk[i] === 1 ? 'Abschuss' : 'Abschüsse'}</span></div>`).join('');
      const other = S.ok ? `<p class="muted">+${S.ok} durch Fässer, Feuer oder eigene Querschläger der Gegner</p>` : '';
      const nextW = S.extra ? WORLDS[worldOf(S.level + 1)] : null;
      h = `<div class="card-ov clear"><h1>${story ? (L.boss ? 'Baron Krawall ist besiegt!' : L.midboss ? 'Boss besiegt!' : 'Raum geschafft!') : 'Mission geschafft!'}</h1><div class="resrow">${rows}</div>${other}${S.extra ? `<div class="extra">♥ +1 Extra-Leben!</div><p>Nächste Welt: <b>${esc(nextW.name)}</b></p>` : ''}${story && !L.boss ? '<p class="muted">💾 Gespeichert</p>' : ''}</div>`;
    } else if (S.phase === 'shop' && S.shop) {
      h = shopHtml();
    } else if (S.phase === 'upgrade' && S.upgrade) {
      const u = S.upgrade;
      h = `<div class="card-ov upgrade"><div class="world">Neue Ausrüstung</div><div class="up-ic">${u.icon}</div><h1>${esc(u.name)}</h1><p class="up-d">${esc(solo(u, 'desc'))}</p><div class="go-hint">Weiter mit ${gk('x')}</div></div>`;
    } else if (S.phase === 'caught') {
      h = `<div class="card-ov fail"><h1>Erwischt! 🦊</h1><p>Der Fuchs-Wächter hat euch gesehen. Nochmal von vorn – kostet kein Leben.</p></div>`;
    } else if (S.phase === 'fail') {
      h = `<div class="card-ov fail"><h1>${story ? 'Raum gescheitert' : 'Mission gescheitert'}</h1><p>${S.lives > 0 ? 'Noch <b>' + S.lives + '</b> Leben – nochmal!' : 'Keine Leben mehr …'}</p></div>`;
    } else if (S.phase === 'over') {
      h = `<div class="card-ov fail big"><h1>Game Over</h1><p>${story ? `Zurück zum Rastplatz: <b>Raum ${S.room + 1}</b> – ${esc(ST.ROOMS[S.room].name)}${S.cpLoss ? `<br><span class="cp-loss">Der Käse ist weg, und alle Ausbauten seit dem Rastplatz auch.</span><span class="cp-rows">${S.cpLoss.map((l, i) => S.players[i] ? `<span style="--pc:${pc(i)}">${esc((ST.MICE[i] || {}).name || S.players[i].name)}: −${l.w} 🧀${l.up ? ` · −${l.up} ${l.up === 1 ? 'Ausbau' : 'Ausbauten'}` : ''}</span>` : '').join('')}</span>` : ''}` : `Erreicht: <b>Mission ${S.level + 1}</b> – ${esc(L.name)}`}</p>${statsTable()}${menuHtml(endMenu)}</div>`;
    } else if (S.phase === 'victory') {
      const mins = story ? fmtTime(S.storyT) : Math.round((Date.now() - S.campaign.t0) / 60000) + ' Min';
      if (!endMenu.page() || endMenu.page().v !== 1) endMenu.open({ v: 1, title: '', items: () => [{ icon: '🏠', label: 'Hauptmenü', act: () => toMenu() }, { icon: '↺', label: story ? 'Story nochmal' : 'Nochmal spielen', act: () => (story ? startStory(0, null) : startCampaign(0)) }] });
      h = `<div class="card-ov win big"><h1>${story ? 'Pünktchen ist gerettet! 🦌' : `Alle ${LEVELS.length} Missionen geschafft! 🏆`}</h1><p>Spielzeit ${mins}${S.campaign && !story ? ' · verlorene Leben: ' + S.campaign.lostLives : ''}</p>${statsTable()}${menuHtml(endMenu)}</div>`;
    }
    if (o.dataset.h !== h) {
      // gleiche Karte erneut zeichnen (z. B. Auswahl im Pausenmenü bewegt) -> nicht neu hereinanimieren
      const kind = (h.match(/class="card-ov ([^"]*)"/) || [])[1] || '', pg = (S.paused ? pauseMenu : endMenu).stack.length;
      const same = kind && o.dataset.kind === kind && +o.dataset.pg === pg;
      o.dataset.h = h; o.dataset.kind = kind; o.dataset.pg = pg;
      o.innerHTML = same ? h.replace('class="card-ov ', 'class="still card-ov ') : h;
    }
    o.classList.toggle('hidden', !h);
  }
  function statsTable() {
    const st = S.players.map((p) => p.stats);
    const acc = (s) => s.shots ? Math.round(s.kills / s.shots * 100) + ' %' : '–';
    const row = (lbl, f) => `<tr><td>${lbl}</td>${st.map((s) => `<td>${f(s)}</td>`).join('')}</tr>`;
    const fav = (s) => { const e = Object.entries(s.byType || {}).sort((a, b) => b[1] - a[1])[0]; return e ? E.TYPES[e[0]].name + ' (' + e[1] + ')' : '–'; };
    let awards = '';
    if (st.length === 2) {
      const aw = [];
      const best = (f, name, icon, low) => { const a = f(st[0]), b = f(st[1]); if (a === b) return; const w = (low ? a < b : a > b) ? 0 : 1; aw.push(`${icon} ${name}: <b style="color:${pc(w)}">${esc(S.players[w].name)}</b>`); };
      best((s) => s.kills, 'Panzerknacker', '🎯');
      best((s) => s.shots ? s.kills / s.shots : 0, 'Scharfschütze', '🔭');
      best((s) => s.deaths, 'Überlebenskünstler', '🛡️', true);
      if (st[0].team + st[1].team > 0) best((s) => s.team, 'Teamkiller', '😅');
      awards = `<div class="awards">${aw.join('')}</div>`;
    }
    return `<table class="stats"><tr><th></th>${S.players.map((p, i) => `<th style="color:${pc(i)}">${esc(p.name)}</th>`).join('')}</tr>
      ${row('Abschüsse', (s) => s.kills)}${row('Schüsse', (s) => s.shots)}${row('Trefferquote', acc)}${row('Zerstört worden', (s) => s.deaths)}${row('Partner getroffen', (s) => s.team)}${row('Wiederbelebt', (s) => s.revives || 0)}${row('Extras gesammelt', (s) => s.pickups || 0)}${row('Schüsse abgewehrt', (s) => s.deflects || 0)}${row('Team-Combos 💥', (s) => s.combos || 0)}${row('Lieblingsgegner', fav)}</table>${awards}`;
  }
  function renderAll() {
    if (S.screen === 'game') { lastHud = ''; hud(); overlay(); }
  }

  // ---------- Hintergrund: schwebende Lichtwürfel (eigenes Design) ----------
  // aus der Spieleauswahl gekommen? Dann läuft der Hintergrund im selben Bild weiter (siehe common/bg3d.js save/resume)
  const JUMP = (() => { try { const j = +(sessionStorage.getItem('sa_jump') || 0); sessionStorage.removeItem('sa_jump'); return !!(j && Date.now() - j < 20000); } catch (e) { return false; } })();
  const bg = $('bg'), use3d = !!(window.Bg3D && Bg3D.ok && Bg3D.start(bg, { resume: JUMP })), bgc = use3d ? null : bg.getContext('2d');
  const TOW = []; (() => { let sd = 7; const r = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }; for (let x = -6; x <= 6; x++) for (let z = -6; z <= 6; z++) { if (Math.abs(x) < 2 && Math.abs(z) < 2) continue; TOW.push({ x, z, h: 1 + Math.floor(r() * r() * 6), ph: r() * 6.28, lit: r() < 0.25 }); } })();
  let bgT = 0;
  function drawBg(dt) {
    bgT += dt;
    if (use3d) return; // 3D-Hintergrund zeichnet sich selbst
    const w = bg.clientWidth, h = bg.clientHeight; if (bg.width !== w) { bg.width = w; bg.height = h; }
    const c = bgc, boot = S.bootT !== undefined && S.bootT < 6 ? S.bootT : 6;
    const g = c.createRadialGradient(w * 0.5, h * 0.45, 0, w * 0.5, h * 0.5, Math.max(w, h) * 0.75);
    g.addColorStop(0, '#0b1a38'); g.addColorStop(0.6, '#050a1a'); g.addColorStop(1, '#010206');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    const rot = bgT * 0.05 + (6 - boot) * 0.25, cam = { y: 3.2 + (6 - boot) * 0.9, d: 13 - (6 - boot) * 0.8 };
    const proj = (x, y, z) => { const cx = x * Math.cos(rot) - z * Math.sin(rot), cz = x * Math.sin(rot) + z * Math.cos(rot) + cam.d; const f = h * 0.9 / Math.max(0.5, cz); return [w / 2 + cx * f, h * 0.62 - (y - cam.y) * f * 0.55 - cz * f * 0.18, cz]; };
    const cubes = [];
    for (const t of TOW) { const pulse = 0.5 + 0.5 * Math.sin(bgT * 0.8 + t.ph); for (let k = 0; k < t.h; k++) cubes.push({ x: t.x, y: k, z: t.z, glow: t.lit && k === t.h - 1 ? pulse : 0, d: 0 }); }
    for (const q of cubes) q.d = proj(q.x, q.y + 0.5, q.z)[2];
    cubes.sort((a, b) => b.d - a.d);
    const appear = Math.min(1, boot / 2.2);
    c.lineJoin = 'round';
    for (const q of cubes) {
      const fog = Math.max(0, Math.min(1, 1 - (q.d - 6) / 14));
      if (fog <= 0) continue;
      const P = (a, b, cc) => proj(q.x + a - 0.45, q.y * 0.9 + b, q.z + cc - 0.45);
      const s = 0.9, v = [P(0, 0, 0), P(s, 0, 0), P(s, 0, s), P(0, 0, s), P(0, s * 0.9, 0), P(s, s * 0.9, 0), P(s, s * 0.9, s), P(0, s * 0.9, s)];
      const face = (ids, col) => { c.beginPath(); ids.forEach((i, k) => k ? c.lineTo(v[i][0], v[i][1]) : c.moveTo(v[i][0], v[i][1])); c.closePath(); c.fillStyle = col; c.fill(); };
      const a = fog * appear;
      face([4, 5, 6, 7], `rgba(${80 + q.glow * 120},${150 + q.glow * 90},${230},${0.16 * a + q.glow * 0.35 * a})`);
      face([0, 1, 5, 4], `rgba(40,90,170,${0.1 * a})`); face([1, 2, 6, 5], `rgba(30,70,140,${0.08 * a})`);
      c.strokeStyle = `rgba(140,200,255,${0.22 * a + q.glow * 0.4 * a})`; c.lineWidth = 1;
      c.beginPath(); [[4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6]].forEach(([i, j]) => { c.moveTo(v[i][0], v[i][1]); c.lineTo(v[j][0], v[j][1]); }); c.stroke();
    }
    // Lichtpartikel
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 40; i++) { const px = (Math.sin(i * 12.9898) * 43758.5453 % 1 + 1) % 1, py = ((i * 0.137 + bgT * (0.01 + (i % 5) * 0.004)) % 1); const x = px * w, y = h - py * h, r = 1 + (i % 3); c.fillStyle = `rgba(150,210,255,${0.25 + 0.25 * Math.sin(bgT + i)})`; c.beginPath(); c.arc(x, y, r, 0, 6.283); c.fill(); }
    c.globalCompositeOperation = 'source-over';
    if (boot < 6) { const f = Math.max(0, 1 - boot / 1.2); if (f > 0) { c.fillStyle = `rgba(0,0,0,${f})`; c.fillRect(0, 0, w, h); } }
  }

  // ---------- Hauptschleife ----------
  let last = performance.now(), acc = 0;
  const STEP = 1 / 120;
  function frame(now) {
    requestAnimationFrame(frame);
    let dt = Math.min(0.1, (now - last) / 1000); last = now;
    pollPads(now);
    A.tick();
    const sw = $('sndWarn'); if (sw) sw.classList.toggle('hidden', !(A.stalled && !A.muted));
    if (S.screen !== 'game') {
      drawBg(dt);
      if (S.bootT !== undefined && S.bootT < 6) { S.bootT += dt; document.body.style.setProperty('--boot', Math.min(1, S.bootT / 6)); if (S.bootT >= 3.2 && S.screen === 'splash') bootToMenu(); }
      A.engine(0, 0); A.rotor(0, 0); A.loop('foes', 0); A.loop('boss', 0); A.loop('bohrer', 0); A.loop('baron', 0); return;
    }
    if (S.phase === 'cut') { A.engine(0, 0); A.rotor(0, 0); A.loop('foes', 0); A.loop('boss', 0); A.loop('bohrer', 0); if (!S.paused) cutTick(dt); else { A.loopsOff(); A.scoreOff(); } return; }
    if (DEBUG) debugInput();
    if (S.talk) talkTick(dt);
    phaseTick(dt);
    const ts = S.bf && !S.paused ? bfTick(dt) : 1; // Boss besiegt: Zeitlupe, beim Rückblick steht das Spiel
    if (game && S.phase === 'play' && !S.paused) {
      acc += dt * ts;
      while (acc >= STEP) { game.update(STEP); acc -= STEP; }
      handleEvents(game.events); game.events.length = 0;
      if (game.ultRun && game.ultRun.hold > 0 && game.ultRun.hold < 0.3) ultBand(-1); // das Band schießt hinaus, kurz bevor die Mäuse loslaufen
    } else { acc = 0; if (game && game.ultRun && !S.paused && S.phase !== 'intro') game.updateUlt(dt); } // die Mausfreunde laufen auch nach dem Sieg zu Ende
    if (A.heavenOn && !(game && game.ultRun)) A.heaven(false); // die Mäuse sind durch: Die himmlische Musik klingt mit einem Schlussakkord aus
    if (game) {
      const aims = [];
      if (S.phase === 'play' || S.phase === 'intro') game.players.forEach((p, i) => {
        const t = p.tank; if (!t || !t.alive || t.mouse) return;
        if (p.charging) aims.push({ missile: true, x: t.x, y: t.y, a: t.ta, charge: p.charge, color: p.color });
        if (p.mortOn) { const tg = game.mortarTarget(p); if (tg) aims.push({ mortar: true, x: t.x, y: t.y, tx: tg.x, ty: tg.y, r: tg.r, color: p.color }); }
        const sx = t.x + Math.cos(t.ta) * E.BARREL, sy = t.y + Math.sin(t.ta) * E.BARREL;
        if (game.solidBAt(sx, sy)) return;
        const tr = game.trace(sx, sy, t.ta, 1, 30, t.id, { noTanks: true });
        const pts = [tr.pts[0]];
        for (let k = 1; k < tr.pts.length; k++) {
          const [px, py] = tr.pts[k], [qx, qy] = pts[pts.length - 1];
          if (k >= 2) { const d = Math.hypot(px - qx, py - qy), l = Math.min(d, 2.2); pts.push([qx + (px - qx) / d * l, qy + (py - qy) / d * l]); break; }
          pts.push([px, py]);
        }
        aims.push({ pts, color: p.color, strong: inputs[i].aiming });
      });
      renderer.draw(S.paused ? 0 : dt * ts, aims);
      if (kcOn && S.phase === 'play' && !S.paused) kcRecord(now);
      if (renderer.thunder) { renderer.thunder = false; A.play('thunder'); }
      if (renderer.firework) { renderer.firework = false; A.play('firework'); }
      if (renderer.cameoClang) { renderer.cameoClang = false; A.play('clang'); }
      if (S.camp && AN) { const cc = $('campCv'); if (cc) { try { AN.drawCamp(cc.getContext('2d'), cc.width, cc.height, now / 1000, S.camp.list); } catch (e) {} } }
      if (renderer.cameoShot) { renderer.cameoShot = false; A.play('schuss'); setTimeout(() => A.play('squeak'), 220); S.players.forEach((p, k) => rumble(k, 0.7, 0.4, 180)); }
      if (S.test && game) { game.god = true; if (S.phase === 'play' && game.mode === 'exit' && !game.doorsOpen && !game.doom) game.openDoors(); }
      if (S.phase === 'play' && !S.paused) {
        let lv = 0, pv = 0, np = 0, foes = 0, boss = 0;
        for (const t of game.tanks) {
          if (!t.alive || t.heli) continue;
          if (t.T && t.T.boss && t.team !== 'p') { boss = Math.max(boss, 0.45 + 0.55 * (t.speed ? Math.min(1, (t.moving || 0) / t.speed) : 0)); continue; } // ein Boss blubbert schon im Stand
          if (!t.speed) continue;
          const m = Math.min(1, (t.moving || 0) / t.speed);
          if (t.team === 'p') { lv += m; pv += m; np++; } else foes += m;
        }
        if (game.mice) lv = pv = foes = boss = 0; // zu Fuß: keine Motoren, weder eigene noch die der Füchse
        A.engine(Math.min(1.6, lv), np ? pv / np : 0);
        A.loop('foes', Math.min(1, foes * 0.38)); // Gegner hört man kommen: schwerer, lauter Diesel
        A.loop('boss', boss); // Bosse haben ihren eigenen, großen Motor
        if (boss) { let lowHp = false; for (const t of game.tanks) if (t.alive && t.T && t.T.boss && t.team !== 'p' && t.maxHp > 2 && t.hp <= Math.max(1, t.maxHp * 0.34)) lowHp = true; A.rage(lowHp); } // letztes Drittel: Die Bossmusik zieht an
        A.loop('bohrer', game.players.some((gp) => gp.drill && gp.tank && gp.tank.alive) ? 1 : 0);
        const hel = game.tanks.filter((t) => t.alive && t.heli); A.rotor(hel.length, hel.length ? Math.min(1, Math.max(...hel.map((t) => (t.moving || 0) / (t.speed || 1)))) : 0);
        A.missile(game.missiles.length, Math.max(0, ...game.players.map((gp) => gp.charging ? gp.charge : 0)));
      } else { A.engine(0, 0); A.loop('foes', S.phase === 'doom' && !S.paused ? (renderer.doomFox || 0) * 0.45 : 0); A.loop('boss', 0); A.loop('bohrer', 0); A.missile(0, 0); A.rotor(game && S.phase === 'intro' ? game.tanks.filter((t) => t.alive && t.heli).length * 0.6 : 0, 0); }
    }
    A.loop('baron', game && !S.paused ? renderer.cameoLevel() * 0.8 : 0); // der Baron ist zu hören, solange er im Raum steht oder davonfährt
    A.wx(S.screen === 'game' && game && !S.paused && (S.phase === 'play' || S.phase === 'intro' || S.phase === 'shop' || S.phase === 'doom') ? renderer.wxSound() : null); // Regen, Sturm oder Wind des Raums
    if (S.phase === 'play' || S.phase === 'intro') hud();
  }
  requestAnimationFrame(frame);

  let perkCheckSoon = false;
  function handleEvents(evs) {
    if (!evs.length) return;
    renderer.onEvents(evs);
    let hudDirty = false;
    for (const ev of evs) {
      switch (ev.e) {
        case 'shot': A.gun(ev.k || (ev.rocket ? 'rakete' : 'maus')); hudDirty = true; break;
        case 'mg': rumble(ev.p, 0.12, 0.3, 45); A.gun('mg'); if (Math.random() < 0.5) setTimeout(() => A.play('casing'), 260 + Math.random() * 120); break;
        case 'mghit': A.play('mghit'); break;
        case 'bomb': A.play('bombdrop'); rumble(ev.p, 0.2, 0.2, 90); break;
        case 'bounce': A.play('bounce'); break;
        case 'fizzle': A.play('fizzle'); break;
        case 'clash': A.play('clash'); break;
        case 'boom': if (ev.boss) rumbleAll(1, 1, 900); else if (!ev.rout) rumbleAt(ev.x, ev.y, 7, 0.55, 0.7, 220); if (ev.boss && ev.team === 'e' && !game.tanks.some((t) => t.alive && t.T && t.T.boss)) { A.play('blast'); bossFinale(ev); } else A.play(ev.boss ? 'bossdown' : 'boom'); hudDirty = true; if (ev.team === 'e') perkCheckSoon = true; break;
        case 'blast': A.play('blast'); rumbleAt(ev.x, ev.y, 9, 0.9, 1, 380); hudDirty = true; break;
        case 'mine': A.play('mine'); hudDirty = true; break;
        case 'armed': A.play('armed'); break;
        case 'crate': A.play('crate'); break;
        case 'avwarn': A.play('avwarn'); rumbleAll(0.25, 0.1, 500); break;
        case 'snowpuff': A.play('snowpuff'); if (ev.x != null) rumbleAt(ev.x, ev.y, 5, 0.5, 0.4, 200); break;
        case 'dashwarn': A.play('charge'); rumbleAll(0.15, 0.3, 350); break;
        case 'dash': A.play('mlaunch'); S.players.forEach((p, k) => rumble(k, 0.3, 0.5, 200)); break;
        case 'bonk': A.play('clang'); A.play('stun'); S.players.forEach((p, k) => rumble(k, 0.6, 0.9, 300)); break;
        case 'eject': { const EJ = { hochnase: ['minister', 'Unerhört! Das gibt ein Nachspiel, ein Nachspiel!'], eule: ['eule', 'Schuhu! Ich komme wieder, ihr Leckerbissen!'], frostig: ['frostig', 'Unerhört! Das melde ich, das melde ich alles!'], jaeger: ['jaeger', 'Mein Hut! Mein schöner Hut!'], fuchs: ['fuchs', 'Grrr! Das zahle ich euch heim, ihr Nager!'] }, [vc, txt] = EJ[ev.pilot] || EJ.fuchs; let k = 0; const iv = setInterval(() => { const ch = txt[k++]; if (!ch) return clearInterval(iv); if (/[a-zäöü]/i.test(ch) && k % 2) A.blip(vc, ch, k); }, 32); break; }
        case 'lantern': A.play('lantern'); hudDirty = true; break;
        case 'owlwarn': A.play('avwarn'); A.play('hoot'); rumbleAll(0.1, 0.35, 450); break;
        case 'owlland': A.play('mboom'); S.players.forEach((p, k) => rumble(k, 0.7, 1, 300)); break;
        case 'shadegrab': A.play('hiss'); rumbleAll(0.9, 0.4, 350); break;
        case 'buoydrop': A.play('splash'); break;
        case 'netted': A.play('net'); toast('🦌 <b>Mama Reh ist im Netz!</b> Schießt das Netz kaputt (3 Treffer).', 'perk'); hudDirty = true; break;
        case 'nethit': A.play('wallhit'); break;
        case 'netfree': A.play('netfree'); toast('🦌 <b>Mama Reh ist frei!</b> Gleich nimmt sie Anlauf …', 'perk'); hudDirty = true; break;
        case 'deercharge': A.play('deer'); rumbleAll(0.2, 0.2, 600); break;
        case 'deerram': A.play('mboom'); toast('💥 <b>RUMMS!</b> Mama Reh hat den Jäger umgerannt – die Kuppel ist offen!', 'perk'); S.players.forEach((p, k) => rumble(k, 0.6, 0.9, 300)); break;
        case 'ultimate': A.play('ultimate'); A.heaven(true); rumbleAll(0.5, 0.2, 180); ultBand(ev.p); hudDirty = true; break;
        case 'ultgo': A.play('ultgo'); ultBand(-1); for (let d = 0; d < 3200; d += 130) setTimeout(() => { if (game && game.ultRun) rumbleAll(0.12, 0.35, 60); }, d); break;
        case 'poof': A.play('poof'); break;
        case 'splash': A.play('splash'); if (ev.up && Math.random() < 0.5) setTimeout(() => A.play('croak'), 180); break;
        case 'pumpsdown': A.play('pumpdown'); A.play('stun'); toast('💥 <b>Kraftfeld weg!</b> Die Kuppel ist offen – jetzt treffen!', 'perk'); S.players.forEach((p, k) => rumble(k, 0.6, 0.9, 300)); break;
        case 'pumpsup': A.play('pumpup'); break;
        case 'gondola': A.play('ring'); break;
        case 'gondolastop': A.play('crate'); break;
        case 'step': A.play(ev.n % 7 === 0 ? 'squeak' : 'patter'); break;
        case 'alarm': A.play('spotted'); rumbleAll(0, 0.4, 90); break;
        case 'caught': A.play('alarm'); S.players.forEach((p, k) => rumble(k, 0.6, 0.8, 300)); break;
        case 'treefall': rumbleAll(0.8, 0.5, 500); A.play('barrel'); toast('🔥 <b>Das Feuer kommt auch von rechts!</b> Der Weg ist versperrt …', 'perk'); break;
        case 'cheese': { const now = performance.now(); if (ev.big) A.play('cheesebig'); else if (now - (S.lastCheeseSnd || 0) > 55) { S.lastCheeseSnd = now; A.play('cheese'); } hudDirty = true; break; }
        case 'empty': A.play('empty'); break;
        case 'respawn': A.play('respawn'); if (ev.p !== undefined) rumble(ev.p, 0.2, 0.5, 300); hudDirty = true; break;
        case 'drop': A.play('drop'); break;
        case 'hurt': A.play(ev.boss ? 'bosshit' : 'hurt'); if (ev.boss) hudDirty = true; if (ev.p !== undefined) rumble(ev.p, 0.8, 0.8, 250); break;
        case 'wallhit': A.play('wallhit'); break;
        case 'charge': A.play('charge'); rumble(ev.p, 0.1, 0.3, 120); break;
        case 'chargeoff': A.play('chargeoff'); break;
        case 'nomissile': A.play('empty'); break;
        case 'mlaunch': A.play('mlaunch'); rumble(ev.p, 0.9, 0.9, 380); hudDirty = true; break;
        case 'mboom': A.play('mboom'); S.players.forEach((p, k) => rumble(k, 0.7, 1, 500)); hudDirty = true; break;
        case 'wallbreak': A.play('crate'); break;
        case 'sapfall': A.play('treefall'); break;
        case 'bees': A.play('hive'); A.play('bees'); hudDirty = true;
          if (ev.byP) { rumbleAll(0.4, 0.7, 500); toast('🐝 Autsch! Ihr habt das Bienennest getroffen: 5 Sekunden kein Schuss, Schilde weg!'); }
          else toast(ev.n ? `🐝 Volltreffer der Gegner: Die Bienen stürzen sich auf ${ev.n === 1 ? 'einen von ihnen' : ev.n + ' von ihnen'}!` : '🐝 Das Bienennest ist geplatzt!');
          break;
        case 'beeno': A.play('nope'); break;
        case 'barrel': A.play('barrel'); if (ev.x != null) rumbleAt(ev.x, ev.y, 9, 0.9, 1, 360); else rumbleAll(0.5, 0.8, 300); hudDirty = true; break;
        case 'ring': A.play('ring'); break;
        case 'shield': A.play('shieldbreak'); if (ev.p !== undefined) rumble(ev.p, 0.4, 0.9, 160); break;
        case 'guard': A.play('guard'); rumble(ev.p, 0.3, 0.6, 200); hudDirty = true; break;
        case 'guardend': A.play('guardend'); hudDirty = true; break;
        case 'noguard': A.play('empty'); break;
        case 'boost': A.play('boost'); rumble(ev.p, 0.9, 0.5, 350); hudDirty = true; break;
        case 'noboost': A.play('empty'); break;
        case 'deflect': A.play('deflect'); rumble(ev.p, 0.2, 0.5, 80); break;
        case 'lob': A.gun('moerser'); if (ev.mortar) { A.play('clunk'); setTimeout(() => { if (S.screen === 'game' && !S.paused) A.play('bombdrop'); }, Math.max(0, (ev.T || 1.2) * 1000 - 750)); } break;
        case 'nomortar': A.play('empty'); break;
        case 'mortaim': A.play('lockon'); break;
        case 'empthrow': A.play('empthrow'); hudDirty = true; break;
        case 'shellboom': A.play('shellboom'); if (ev.x != null) rumbleAt(ev.x, ev.y, 7, 0.7, 0.8, 260); else rumbleAll(0.3, 0.5, 200); break;
        case 'emp': A.play('emp'); if (ev.x != null) rumbleAt(ev.x, ev.y, 8, 0.3, 0.9, 260); break;
        case 'stun': A.play('stun'); break;
        case 'clang': A.play('clang'); break;
        case 'drillon': rumble(ev.p, 0.2, 0.4, 150); hudDirty = true; break; // der Bohrer selbst läuft als Dauerton (A.loop)
        case 'drilloff': hudDirty = true; break;
        case 'drillhit': A.play('drillhit'); if (ev.p !== undefined) rumble(ev.p, 0.5, 0.7, 110); break;
        case 'split': A.play('split'); break;
        case 'summon': rumbleAll(0.4, 0.2, 500); A.play('summon'); if (!(S.phaseToastT && performance.now() - S.phaseToastT < 500)) toast('👑 <b>Baron Krawall</b> ruft Verstärkung!'); break;
        case 'bossphase':
          hudDirty = true; S.phaseToastT = performance.now();
          if (ev.n >= 3) { rumbleAll(1, 1, 700); A.play('thunder'); setTimeout(() => say('Ich mach euch platt!', 'baron'), 250); toast('🔥 <b>Letzte Runde!</b> Der Baron rast vor Wut: Er wird schneller, seine Felsen zerspringen, und er ruft Verstärkung.', 'perk'); }
          else { setTimeout(() => say('Jetzt wirds dreckig!', 'baron'), 250); toast('🛢️ <b>Runde 2!</b> Der Baron ruft Verstärkung, und seine Bomben hinterlassen brennendes Öl – raus aus den Pfützen!', 'perk'); }
          break;
        case 'oilfire': A.play('fire'); break;
        case 'helper':
          setTimeout(() => A.play('squeak'), Math.max(0, ev.T * 1000 - 200));
          if (!S.helpToastT || performance.now() - S.helpToastT > 6000) { S.helpToastT = performance.now(); setTimeout(() => { if (game && S.phase === 'play') { A.play('perk'); toast('🐾 <b>Eure Tierfreunde bringen Hilfe!</b> Sammelt ihre Päckchen ein.', 'perk'); } }, 1600); }
          break;
        case 'repair': A.play('repair'); break;
        case 'tone': A.toneNote(ev.note); break;
        case 'wrong': A.play('wrong'); toast('🎵 Falsche Reihenfolge – hört noch einmal zu!'); break;
        case 'solved': [0, 140, 280].forEach((d) => setTimeout(() => rumbleAll(0.1, 0.5, 80), d)); A.play('solved'); toast('✨ <b>Rätsel gelöst!</b>', 'perk'); hudDirty = true; break;
        case 'gate': A.play('gate'); rumbleAll(0.35, 0.15, 400); break;
        case 'uncover': { // Wiese oder Beet wird platt gewalzt; lag eine Platte darunter, gibt es einen Hinweis
          const now = performance.now(); if (now - (S.crunchAt || 0) > 230) { S.crunchAt = now; A.play('knirsch'); }
          if (ev.plate) { A.play('switchon'); rumbleAll(0.3, 0.2, 200); toast(`🟨 <b>Eine Platte!</b> Sie lag ${ev.kind === 'gras' ? 'unter der Wiese' : 'im Gemüsebeet'} versteckt.`, 'perk'); hudDirty = true; }
          break; }
        case 'coverhint': if (!game.hintSaid) { game.hintSaid = true; A.play('ring'); toast('✨ Da blitzt etwas Gelbes unter dem Grün …', 'perk'); } break;
        case 'door': rumbleAll(0.4, 0.2, 450); A.play('door'); toast('🚪 <b>Die Tür ist offen!</b> Fahrt hindurch.', 'perk'); hudDirty = true; break;
        case 'rockbreak': A.play('rockbreak'); break;
        case 'zap': A.play('zap'); break;
        case 'switch': A.play('switchon'); hudDirty = true; break;
        case 'fire': rumbleAll(0.5, 0.3, 700); A.play('fire'); toast('🔥 <b>Der Wald brennt!</b> Schnell nach rechts!', 'perk'); hudDirty = true; break;
        case 'mega': {
          A.play('mega'); S.players.forEach((p, k) => rumble(k, 1, 1, 1200)); hudDirty = true;
          const a = S.players[ev.ps[0]], b = S.players[ev.ps[1]];
          if (a && b) toast(`💥 <b>TEAM-COMBO!</b> <b style="color:${pc(ev.ps[0])}">${esc(a.name)}</b> + <b style="color:${pc(ev.ps[1])}">${esc(b.name)}</b> – Mega-Explosion!`, 'perk');
          break;
        }
        case 'buffend': hudDirty = true; break;
        case 'cagehit': A.play('clang'); A.play('wallhit'); S.players.forEach((p, k) => rumble(k, 0.2, 0.3, 90)); break;
        case 'freed': {
          const an = ST.ANIMALS.find((a) => a.id === ev.id); if (!an) break;
          if (!(S.animals || (S.animals = [])).includes(an.id)) S.animals.push(an.id);
          if (an.hurt) S.hurtRescue = !!ev.hurt;
          saveStory();
          A.play('gate'); A.play('crate'); setTimeout(() => { A.play('perk'); A.play('squeak'); }, 350); setTimeout(() => A.play('squeak'), 800);
          S.players.forEach((p, k) => rumble(k, 0.4, 0.6, 250));
          toast(`${an.icon} <b>${esc(an.name)}, ${esc(an.art)}, ist frei!</b> ${ev.hurt ? 'Verletzt, aber in Sicherheit: Im Tierlager wird er gesund gepflegt.' : 'Im Tierlager wartet ein Dankeschön auf euch.'} <span class="muted">(${S.animals.length}/${ST.ANIMALS.length})</span>`, 'perk');
          break;
        }
        case 'secret': {
          const it = colItem(ev.id); if (!it) break;
          if (!COL.found.includes(it.id)) { COL.found.push(it.id); saveCol(); }
          A.play('cheesebig'); A.play('perk'); S.players.forEach((p, k) => rumble(k, 0.4, 0.6, 250));
          const how = it.kind === 'hat' ? 'In der Käse-Werkstatt mit △ aufsetzen.' : it.kind === 'paint' ? 'In der Käse-Werkstatt mit □ auftragen.' : 'Wird nach dem Raum vorgelesen.';
          toast(`🎁 <b>Gefunden: ${it.icon} ${esc(it.name)}!</b> ${how} <span class="muted">(${COL.found.length}/${ST.COLLECT.length})</span>`, 'perk');
          if (it.kind === 'snip') (S.snips = S.snips || []).push(it.id);
          break;
        }
        case 'pickup': {
          const P = E.PICKUPS[ev.kind], p = S.players[ev.p];
          if (ev.kind !== 'life') A.play('pickup');
          if (ev.kind === 'life') addLife('Extra gefunden!');
          if (p) toast(`${P.icon} <b style="color:${pc(ev.p)}">${esc(p.name)}</b>: ${esc(P.name)} – ${ev.full ? 'schon voll' : esc(P.desc)}`);
          checkPerks(); hudDirty = true; break;
        }
        case 'revive': {
          A.play('revive'); rumble(ev.p, 0.5, 0.8, 250);
          const a = S.players[ev.by], b = S.players[ev.p];
          if (a && b) toast(`⛑️ <b style="color:${pc(ev.by)}">${esc(a.name)}</b> hat <b style="color:${pc(ev.p)}">${esc(b.name)}</b> repariert!`);
          checkPerks(); hudDirty = true; break;
        }
        case 'pdead': A.play('pdead'); rumble(ev.p, 1, 1, 450); hudDirty = true; break;
      }
    }
    if (perkCheckSoon) { perkCheckSoon = false; checkPerks(); }
    if (game && S.phase === 'play') { const left = game.tanks.filter((t) => t.alive && t.team === 'e').length; A.setIntense(left === 1 && game.enemyCount > 1); }
    if (hudDirty) hud();
  }

  // ---------- Controller (Gamepad API) ----------
  // Standard-Belegung: 0 ✕, 1 ○, 2 □, 3 △, 4 L1, 5 R1, 6 L2, 7 R2, 9 Options, 12 ▲, 13 ▼, 14 ◀, 15 ▶
  const pads = {};
  const padPid = (idx) => 'pad' + idx;
  const pIdx = (pid) => S.players.findIndex((p) => p.pid === pid);
  function gpFor(i) {
    const p = S.players[i]; if (!p || !navigator.getGamepads) return null;
    return navigator.getGamepads()[+String(p.pid).slice(3)] || null;
  }
  // Vibration: Stärke aus den Optionen; ein laufender kräftiger Effekt wird nicht von einem schwachen (z. B. Fahr-Rumpeln) überschrieben
  const RUMBLE_LV = [0, 0.55, 1, 1.5], rumbleBusy = {}, rdState = {};
  function rumble(i, strong, weak, ms) {
    try {
      const k = RUMBLE_LV[S.rumble] || 0; if (!k || i == null) return;
      const now = performance.now(), b = rumbleBusy[i], pow = Math.max(strong, weak);
      if (b && now < b.until && pow < b.pow * 0.7) return;
      const gp = gpFor(i), va = gp && gp.vibrationActuator, ha = gp && gp.hapticActuators && gp.hapticActuators[0];
      if (va && va.playEffect) {
        rumbleBusy[i] = { until: now + ms, pow };
        const pr = va.playEffect('dual-rumble', { duration: ms, strongMagnitude: Math.min(1, strong * k), weakMagnitude: Math.min(1, weak * k) }); if (pr && pr.catch) pr.catch((e) => { rumbleErr = String((e && e.name) || e); });
      } else if (ha && ha.pulse) { // Firefox kennt nur diesen einfachen Weg
        rumbleBusy[i] = { until: now + ms, pow };
        const pr = ha.pulse(Math.min(1, pow * k), ms); if (pr && pr.catch) pr.catch((e) => { rumbleErr = String((e && e.name) || e); });
      }
    } catch (e) { rumbleErr = String((e && e.name) || e); }
  }
  // Für die Optionen: Meldet der Controller überhaupt eine Vibration? (hängt von Browser und Verbindung ab)
  let rumbleErr = '';
  function rumbleInfo() {
    if (!S.players.length) return '<p class="muted">Noch kein Controller angemeldet.</p>';
    return S.players.map((p, i) => {
      const gp = gpFor(i), ok = gp && ((gp.vibrationActuator && gp.vibrationActuator.playEffect) || (gp.hapticActuators && gp.hapticActuators[0]));
      const name = gp ? esc(String(gp.id).replace(/\s*\(.*$/, '').slice(0, 34)) : 'nicht verbunden';
      return `<p><b style="color:${pc(i)}">${esc(p.name)}</b>: ${name} – ${!gp ? 'kein Controller' : ok ? '✅ meldet Vibration' : '❌ meldet keine Vibration'}</p>`;
    }).join('') + (rumbleErr ? `<p class="muted">Letzte Meldung des Browsers: ${esc(rumbleErr)}</p>` : '');
  }
  const rumbleAll = (s, w, ms) => S.players.forEach((p, k) => rumble(k, s, w, ms));
  // je näher am Geschehen, desto kräftiger
  function rumbleAt(x, y, reach, s, w, ms) {
    if (!game) return;
    game.players.forEach((p, k) => { const t = p.tank; if (!t) return; const f = 1 - Math.hypot(t.x - x, t.y - y) / reach; if (f > 0.08) rumble(k, s * f, w * f, ms * (0.6 + 0.4 * f)); });
  }
  // Fahr-Rumpeln, Matsch, Floß, Helikopter und Herzklopfen, wenn ein Schattenschleicher nah ist
  function rumbleDrive(i, now) {
    if (!S.rumble || !game) return;
    const t = game.players[i] && game.players[i].tank, st = rdState[i] || (rdState[i] = {}); if (!t || !t.alive) return;
    if (now < (st.rdT || 0)) return;
    const sp = Math.hypot(t.vx || 0, t.vy || 0);
    let shade = 9; for (const o of game.tanks) if (o.alive && o.T && o.T.shade) shade = Math.min(shade, Math.hypot(o.x - t.x, o.y - t.y));
    if (shade < 3.6) { st.hb = !st.hb; rumble(i, st.hb ? 0.5 : 0.25, 0.1, 90); st.rdT = now + (st.hb ? 160 : 380 + shade * 160); return; }
    if (t.heli) { rumble(i, 0, 0.1 + Math.min(0.08, sp * 0.03), 110); st.rdT = now + 100; return; }
    if (sp < 0.5) { st.rdT = now + 80; return; }
    const c = game.cell(Math.floor(t.x), Math.floor(t.y));
    if (c === '%') { rumble(i, 0.22, 0.12, 130); st.rdT = now + 170; }
    else if (c === '~') { rumble(i, 0.1 + 0.06 * Math.sin(now / 300), 0, 160); st.rdT = now + 150; }
    else { rumble(i, 0, 0.09, 70); st.rdT = now + 150; }
  }
  function stick(x, y) {
    const m = Math.hypot(x, y), dz = 0.18;
    if (m < dz) return [0, 0, 0];
    const k = Math.min(1, (m - dz) / (1 - dz)) / m;
    return [x * k, y * k, Math.min(1, (m - dz) / (1 - dz))];
  }
  function padJoin(idx) {
    const pid = padPid(idx);
    let i = S.players.findIndex((p) => !online.has(p.pid)), fresh = false;
    if (i >= 0) S.players[i].pid = pid;
    else if (S.players.length < 2 && S.screen === 'menu') { const n = S.players.length, sn = cleanName(savedNames()[n]); S.players.push({ pid, name: sn || 'Spieler ' + (n + 1), stats: newStats(), perks: [] }); i = n; fresh = !sn; }
    else return false;
    online.set(pid, { seen: Date.now() });
    A.play('join'); rumble(i, 0.4, 0.6, 180);
    if (S.paused && S.pauseWhy && S.players.every((p) => online.has(p.pid))) S.pauseWhy = '';
    if (S.screen === 'menu') menu.render(false); else renderAll();
    if (fresh) nameOpen(i); // beim ersten Mal: gleich den Namen eintippen
    return true;
  }
  // Menü-Navigation mit Steuerkreuz oder Stick (mit Wiederholung beim Halten)
  function navInput(st, gp, now, m) {
    const ax = gp.axes || [], pr = st.prev;
    const dirY = pr[12] ? -1 : pr[13] ? 1 : ax[1] < -0.55 ? -1 : ax[1] > 0.55 ? 1 : 0;
    const dirX = pr[14] ? -1 : pr[15] ? 1 : ax[0] < -0.55 ? -1 : ax[0] > 0.55 ? 1 : 0;
    const key = dirY * 3 + dirX;
    if (key !== st.navKey) { st.navKey = key; st.navNext = now + 380; if (dirY) m.move(dirY); else if (dirX) m.change(dirX); }
    else if (key && now >= st.navNext) { st.navNext = now + 110; if (dirY) m.move(dirY); else if (dirX) m.change(dirX); }
  }
  function pollPads(now) {
    if (!navigator.getGamepads) return;
    let list; try { list = navigator.getGamepads(); } catch (e) { return; }
    for (const gp of list) {
      if (!gp || gp.connected === false) continue;
      const st = pads[gp.index] || (pads[gp.index] = { prev: [], nextFire: 0 });
      const old = st.prev;
      const pr = gp.buttons.map((b) => !!(b && (b.pressed || b.value > 0.5)));
      st.prev = pr;
      const btn = (b) => !!pr[b], down = (b) => pr[b] && !old[b];
      if (S.bootT !== undefined && A.state !== 'running' && pr.some((x, k) => x && !old[k])) A.init(); // weckt den Ton (z. B. nach dem Sprung aus der Spieleauswahl)
      const pid = padPid(gp.index); let i = pIdx(pid);
      if (i >= 0) { if (!online.has(pid)) { online.set(pid, { seen: Date.now() }); if (S.paused && S.pauseWhy && S.players.every((p) => online.has(p.pid))) S.pauseWhy = ''; renderAll(); } online.get(pid).seen = Date.now(); }
      if (S.guide) { if (down(0) || down(15) || down(5) || down(7)) guideStep(1); else if (down(1) || down(14) || down(4)) guideStep(-1); else if (down(9)) closeGuide(); continue; }
      if (S.screen === 'splash') { if (down(0) || down(9)) enter(); continue; }
      if (S.screen === 'menu') {
        if (i < 0) { if (down(0)) padJoin(gp.index); else if (S.players.length) continue; else { navInput(st, gp, now, menu); } continue; }
        if (nameEd(i)) { navInput(st, gp, now, nameCtl(i)); if (down(0)) nameOk(i); else if (down(2)) nameDel(i); else if (down(3)) nameRnd(i); else if (down(1) || down(9)) nameClose(i); continue; }
        if (down(3)) { nameOpen(i); continue; }
        navInput(st, gp, now, menu);
        if (down(0)) menu.ok(); else if (down(1) && !menu.back()) { const pg = menu.page(), last = pg ? menu.items().length - 1 : -1; if (pg && pg.i === last) toHub(); else if (pg) { pg.i = last; A.play('nav'); menu.render(false); } }
        continue;
      }
      // im Spiel
      if (i < 0) { if (down(0) && S.players.some((p) => !online.has(p.pid))) padJoin(gp.index); continue; }
      const ph = S.phase;
      if (ph === 'cut' || ph === 'upgrade') { if (down(0) || down(9)) goReady(); continue; }
      if (S.talk && !S.paused) { if (down(0) || down(7) || down(5)) talkNext(); continue; }
      if (ph === 'shop') { if (S.shop) { navInput(st, gp, now, shopCtl(i)); if (down(0)) shopOk(i); else if (down(3)) cycleLook(i, 'hat'); else if (down(2)) cycleLook(i, 'paint'); else if (down(1) && S.shop && S.shop[i]) { S.shop[i].i = shopRows(i).length; renderAll(); } } continue; }
      if (ph === 'over' || ph === 'victory') { navInput(st, gp, now, endMenu); if (down(0)) endMenu.ok(); renderAll(); continue; }
      if (ph !== 'play' && ph !== 'intro') continue;
      if (ph === 'intro' && S.mode === 'story' && !S.paused && !S.ready && !S.talk && !S.camp && !S.sliding && !S.driveIn && S.room > 0 && !(game && game.mice) && down(3)) { openShop(); continue; }
      if (S.paused) {
        const before = JSON.stringify([pauseMenu.page() && pauseMenu.page().i, pauseMenu.stack.length]);
        navInput(st, gp, now, pauseMenu);
        if (down(0)) pauseMenu.ok(); else if (down(1)) { if (!pauseMenu.back()) resume(); } else if (down(9)) resume();
        if (S.paused && JSON.stringify([pauseMenu.page() && pauseMenu.page().i, pauseMenu.stack.length]) !== before) renderAll();
        else if (S.paused && (down(0) || down(14) || down(15))) renderAll();
        continue;
      }
      if (ph === 'intro' && !S.ready && (down(0) || down(7) || down(5))) { if (!(S.chapterUntil && performance.now() < S.chapterUntil)) goReady(); continue; }
      if (down(9)) { openPause(); continue; }
      if (!game || i >= game.players.length) continue;
      const ax = gp.axes || [];
      const [mx, my] = stick(ax[0] || 0, ax[1] || 0);
      const [rx, ry, rm] = stick(ax[2] || 0, ax[3] || 0);
      const aiming = rm > 0.3;
      inputs[i].aiming = aiming;
      const kf = 1 - Math.exp(-Math.min(0.1, (now - (st.lastT || now)) / 1000) / 0.045); st.lastT = now;
      if (aiming) { if (st.avx == null) { st.avx = rx; st.avy = ry; } else { st.avx += (rx - st.avx) * kf; st.avy += (ry - st.avy) * kf; } } else st.avx = st.avy = null;
      game.setInput(i, mx, my, aiming ? Math.atan2(st.avy, st.avx) : undefined);
      if (ph === 'play') rumbleDrive(i, now);
      if (ph === 'play' && game.mice) { if (down(0) || down(7) || down(5)) A.play('squeak'); }
      else if (ph === 'play') {
        const hasMort = game.players[i].mortMax > 0, fireBtn = btn(7) || (!hasMort && btn(5)), frozen = game.ultRun && game.ultRun.hold > 0;
        if (fireBtn && !frozen && (!st.held || now >= st.nextFire)) {
          if (game.fire(i)) rumble(i, 0.3, 0.55, 75);
          st.nextFire = now + 320;
        }
        st.held = fireBtn;
        if (game.ultRun && game.ultRun.hold > 0) continue; // Mausfreunde-Pause: nur zielen
        if (down(6)) game.layMine(i);
        if (btn(10) && btn(11) && (down(10) || down(11))) { st.l3 = 0; if (game.ultimate(i)) continue; } // beide Sticks zusammen = Mausfreunde
        // L3 allein = Boost. Er zündet erst nach einem Wimpernschlag (oder beim Loslassen), damit „L3 + R3“ nicht versehentlich den Boost verbraucht.
        if (down(10) && !btn(11)) st.l3 = now;
        if (st.l3 && !btn(11) && (now - st.l3 > 150 || !btn(10))) { st.l3 = 0; game.boost(i); }
        if (btn(11)) st.l3 = 0;
        if (down(2)) game.activateGuard(i);
        if (hasMort) { if (down(5)) game.mortarAim(i, true); else if (!pr[5] && old[5]) game.mortarAim(i, false); } // Mörser: R1 halten, loslassen = Abwurf
        if (down(4)) game.chargeMissile(i, true);
        else if (!pr[4] && old[4]) game.chargeMissile(i, false);
        // Spezialfähigkeit: △ (allein: △ = EMP, ○ = Bohrer)
        const ab = game.players[i].abilities || [];
        if (ab.length) {
          const empBtn = 3, drillBtn = ab.includes('emp') ? 1 : 3;
          if (ab.includes('emp') && down(empBtn)) game.useAbility(i, 'emp');
          if (ab.includes('drill')) game.setDrill(i, btn(drillBtn));
        }
      }
    }
  }
  addEventListener('gamepadconnected', () => { if (S.screen === 'menu') toast('🎮 Controller verbunden – <b>✕</b> drücken zum Mitspielen'); });
  addEventListener('gamepaddisconnected', (e) => {
    const pid = padPid(e.gamepad.index); delete pads[e.gamepad.index];
    if (online.has(pid)) {
      online.delete(pid);
      const i = pIdx(pid);
      if (i >= 0 && game) game.setInput(i, 0, 0);
      if (i >= 0 && S.phase === 'play' && !S.paused) { openPause(); S.pauseWhy = S.players[i].name + ': Controller getrennt'; toast('🎮 ' + esc(S.players[i].name) + ': Controller getrennt – ✕ drücken zum Wiederverbinden'); }
      renderAll();
    }
  });
  // Ton wieder freischalten, falls das iPad ihn unterbrochen hat (eine Berührung genügt)
  ['pointerdown', 'touchend', 'keydown'].forEach((ev) => addEventListener(ev, () => { try { A.init(); } catch (e) {} }, { passive: true }));
  addEventListener('visibilitychange', () => { if (!document.hidden) try { A.init(); } catch (e) {} });

  // ---------- Debug: Tastatur für Tests am Rechner ----------
  const keys = new Set();
  function debugInput() {
    if (!game || !S.players.length) return;
    const mx = (keys.has('d') ? 1 : 0) - (keys.has('a') ? 1 : 0), my = (keys.has('s') ? 1 : 0) - (keys.has('w') ? 1 : 0);
    game.setInput(0, mx, my);
  }
  if (DEBUG) {
    addEventListener('keydown', (e) => { keys.add(e.key.toLowerCase()); if (e.key === 'n' && game) game.tanks.forEach((t) => { if (t.team === 'e') game.kill(t); }); if (e.key === 'Enter') goReady(); });
    addEventListener('keyup', (e) => { keys.delete(e.key.toLowerCase()); });
  }

  // ---------- Start ----------
  function enter(quick) {
    if (S.bootT !== undefined) return;
    A.init(); BP.keepAwake();
    if (quick === true) { S.bootT = 3.2; document.body.classList.add('booting'); if (window.Bg3D && Bg3D.ok) Bg3D.fly(true); return; }
        try { const de = document.documentElement; (de.requestFullscreen || de.webkitRequestFullscreen || (() => {})).call(de); } catch (e) {}
    S.bootT = 0; document.body.classList.add('booting'); A.play('boot'); if (window.Bg3D && Bg3D.ok) Bg3D.fly(localStorage.getItem('bp_fastboot') === '1');
    if (localStorage.getItem('bp_fastboot') === '1') S.bootT = 3.2;
  }
  function bootToMenu() {
    document.body.classList.remove('booting');
    showScreen('menu'); menu.open(mainPage());
    setTimeout(() => A.ambient(true), 600);
  }
  // 3D-Szenen vorbereiten, in zwei Stufen:
  // prep3d()     – läuft nebenher im Menü: Die Welt entsteht in kleinen Abschnitten (je Bild wenige Millisekunden), Modelle und
  //                Texturen werden geholt, Shader in Scheiben übersetzt. Das Menü und sein Hintergrund laufen dabei weiter.
  // prep3d(true) – baut den Rest sofort fertig und lädt alles auf die Grafikkarte. Das blockiert kurz und passiert deshalb erst
  //                im Schwarz vor einer Story.
  let prepLazy = null, prepFull = null;
  function prep3d(full) {
    const cv = $('cut3d'), ok = () => !!(window.Cut3D && Cut3D.ok);
    if (!full) return prepLazy || (prepLazy = new Promise((res) => {
      let done = false; const fin = () => { if (!done) { done = true; res(); } };
      setTimeout(fin, 20000);
      try {
        if (!ok()) return fin();
        Cut3D.initLazy(cv).then((good) => { if (!good) return fin(); const p = Cut3D.prepare([pc(0), pc(1)], true); if (p && p.then) p.then(fin, fin); else fin(); }, fin);
      } catch (e) { fin(); }
    }));
    return prepFull || (prepFull = new Promise((res) => {
      let done = false; const fin = () => { if (!done) { done = true; res(); } };
      setTimeout(fin, 14000);
      try {
        if (!(ok() && Cut3D.init(cv))) return fin();
        const p = Cut3D.prepare([pc(0), pc(1)], false);
        if (p && p.then) p.then(fin, fin); else fin();
      } catch (e) { fin(); }
    }));
  }
  // Szenen-Studio „Im Spiel ansehen“: host.html?szene=intro|outro|berg|sumpf|nacht|fluss|burg spielt die Szene im echten Spiel,
  // mit denselben Blenden und dem Übergang in den Spielbildschirm. Läuft als Testmodus: Der Spielstand bleibt unberührt.
  const SZENE = new URLSearchParams(location.search).get('szene');
  function previewScene(name) {
    const cl = ST.ROOMS.findIndex((r) => r.cliff === name), which = name === 'intro' || name === 'outro' ? name : cl >= 0 ? 'cliff' : null;
    if (!which) return;
    document.body.classList.add('vorschau');
    while (S.players.length < 2) { const n = S.players.length; S.players.push({ pid: 'vorschau' + n, name: cleanName(savedNames()[n]) || 'Spieler ' + (n + 1), stats: newStats(), perks: [] }); }
    const room = which === 'intro' ? 0 : which === 'outro' ? ST.ROOMS.length - 1 : cl;
    launch(() => startStory(room, { room, lives: storyLives(), wallet: [60, 60], shop: [{}, {}], diff: S.diff, test: true }, which), true);
  }
  if (SZENE) addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); goReady(); } });
  $('btnEnter').onclick = () => enter();
  // Aus der Spieleauswahl gekommen: kein Startbildschirm und kein Schwarz. Der Hintergrund steht schon im selben Bild,
  // das Menü ist vom ersten Bild an da und zoomt heran (html.jump, siehe host.css).
  if (JUMP) { enter(true); bootToMenu(); A.ambient(true, true); setTimeout(() => document.documentElement.classList.remove('jump'), 900); }
  else if (SZENE) { enter(true); setTimeout(() => previewScene(SZENE), 900); }
  // Das Gerüst der 3D-Szenen entsteht nebenher in kleinen Stücken, sobald das Menü ruhig steht – nichts davon hält das Bild an.
  if (!SZENE) setTimeout(() => prep3d(), JUMP ? 1400 : 900);
  addEventListener('pageshow', (e) => { if (e.persisted) { launching = false; document.body.classList.remove('leaving'); } }); // über „Zurück“ des Browsers wiedergekommen
  $('splash').addEventListener('click', (e) => { if (e.target.id !== 'btnEnter') enter(); });
  window.__bp = { toHub, startTest, testJump, openGuide, guideStep, S, talk, talkNext, get game() { return game; }, playCut, startCampaign, startLevel, startStory, startRoom, renderer, menu, pauseMenu, goReady, openPause, toMenu };
})();
