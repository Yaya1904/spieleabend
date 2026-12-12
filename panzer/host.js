// Blechpanzer – TV/iPad: Lobby, Spielablauf, Darstellung
(() => {
  const E = window.TankEngine, A = window.TankAudio, { esc } = BP;
  const LEVELS = window.TANK_LEVELS, WORLDS = window.TANK_WORLDS;
  const $ = (id) => document.getElementById(id);
  const DEBUG = /[?&]debug/.test(location.search);

  // ---------- Zustand ----------
  const S = {
    phase: 'splash', diff: localStorage.getItem('bp_diff') || 'normal', ff: localStorage.getItem('bp_ff') !== '0',
    players: [], // {pid, name, stats}
    level: 0, lives: 3, paused: false, pauseWhy: '', phaseT: 0, count: 0,
    campaign: null, // {start, t0, lostLives}
  };
  let game = null;
  const online = new Map(); // pid -> {conn, seen}
  const inputs = [{ s: -1, aiming: false }, { s: -1, aiming: false }];
  function save() {
    localStorage.setItem('bp_save', JSON.stringify({ level: S.level, diff: S.diff, at: Date.now() }));
  }
  function loadSave() { try { return JSON.parse(localStorage.getItem('bp_save') || 'null'); } catch (e) { return null; } }
  const worldOf = (lv) => Math.floor(lv / 5);
  const checkpointOf = (lv) => worldOf(lv) * 5;

  // ---------- Banner ----------
  let bannerT = null;
  function banner(msg, kind = 'err', ms = 5000) {
    const b = $('banner'); b.textContent = msg; b.className = 'banner' + (kind === 'info' ? ' info' : '');
    clearTimeout(bannerT); bannerT = setTimeout(() => b.classList.add('hidden'), ms);
  }

  // ---------- Verbindung ----------
  let peer = null, roomCode = localStorage.getItem('bp_room') || BP.randomCode(), idTries = 0;
  function openRoom() {
    localStorage.setItem('bp_room', roomCode);
    $('roomCode').textContent = roomCode;
    const url = new URL('play.html', location.href); url.search = '?r=' + roomCode;
    $('joinUrl').textContent = url.href.replace(/^https?:\/\//, '');
    try { const qr = qrcode(0, 'M'); qr.addData(url.href); qr.make(); $('qr').innerHTML = qr.createSvgTag({ cellSize: 6, margin: 2, scalable: true }); } catch (e) {}
    peer = new Peer(BP.PREFIX + roomCode, BP.peerOpts());
    peer.on('open', () => { idTries = 0; });
    peer.on('connection', onConn);
    peer.on('disconnected', () => setTimeout(() => { try { peer.reconnect(); } catch (e) {} }, 1500));
    peer.on('error', (e) => {
      if (e.type === 'unavailable-id') {
        peer.destroy();
        if (++idTries > 4) { roomCode = BP.randomCode(); idTries = 0; }
        setTimeout(openRoom, 2500);
      } else if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) {
        banner('Verbindungsproblem – versuche es erneut …', 'info', 3000);
      }
    });
  }
  function onConn(conn) {
    conn.on('data', (m) => { try { handle(conn, m); } catch (e) { console.error(e); } });
    conn.on('close', () => { for (const [pid, o] of online) if (o.conn === conn) { online.delete(pid); lostPlayer(pid); } });
  }
  function send(conn, m) { try { if (conn && conn.open) conn.send(m); } catch (e) {} }
  setInterval(() => {
    for (const [pid, o] of online) if (Date.now() - o.seen > 7000) { online.delete(pid); lostPlayer(pid); }
  }, 2000);
  function lostPlayer(pid) {
    const i = S.players.findIndex((p) => p.pid === pid);
    if (i >= 0 && game) game.setInput(i, 0, 0);
    if (i >= 0 && S.phase === 'play' && !S.paused) { S.paused = true; S.pauseWhy = S.players[i].name + ' ist nicht mehr verbunden'; }
    renderAll();
  }
  const pIdx = (pid) => S.players.findIndex((p) => p.pid === pid);

  function handle(conn, m) {
    if (m.t === 'join') {
      let i = pIdx(m.pid);
      const name = String(m.name || 'Spieler').slice(0, 16);
      if (i < 0) {
        if (S.players.length >= 2) return send(conn, { t: 'reject', msg: 'Es sind schon zwei Panzer besetzt.' });
        S.players.push({ pid: m.pid, name, stats: newStats() });
        i = S.players.length - 1;
        A.play('join');
      } else S.players[i].name = name;
      const old = online.get(m.pid);
      if (old && old.conn !== conn) { try { old.conn.close(); } catch (e) {} }
      online.set(m.pid, { conn, seen: Date.now() });
      inputs[i].s = -1;
      if (S.paused && S.pauseWhy && S.players.every((p) => online.has(p.pid))) S.pauseWhy = '';
      send(conn, { t: 'hello', idx: i, color: E.PLAYER_COLORS[i] });
      renderAll();
      return;
    }
    let pid = null;
    for (const [k, o] of online) if (o.conn === conn) { pid = k; o.seen = Date.now(); }
    if (!pid) return;
    const i = pIdx(pid); if (i < 0) return;
    switch (m.t) {
      case 'ping': break;
      case 'in': {
        const inp = inputs[i];
        if (typeof m.s === 'number' && m.s <= inp.s && m.s > inp.s - 100000) return; // veraltet (ungeordneter Kanal)
        inp.s = m.s; inp.aiming = !!m.ai;
        if (game && i < game.players.length) game.setInput(i, +m.mx || 0, +m.my || 0, typeof m.a === 'number' ? m.a : undefined);
        break;
      }
      case 'fire':
        if (game && S.phase === 'play' && !S.paused && i < game.players.length) game.fire(i, m.a);
        break;
      case 'mine':
        if (game && S.phase === 'play' && !S.paused && i < game.players.length) game.layMine(i);
        break;
      case 'set':
        if (S.phase !== 'lobby') break;
        if (m.key === 'diff' && E.DIFF[m.val]) { S.diff = m.val; localStorage.setItem('bp_diff', S.diff); }
        if (m.key === 'ff') { S.ff = !!m.val; localStorage.setItem('bp_ff', S.ff ? '1' : '0'); }
        renderAll();
        break;
      case 'start':
        if (S.phase === 'lobby' || S.phase === 'over' || S.phase === 'victory') startCampaign(m.from === 'save' ? (loadSave() || {}).level || 0 : 0);
        break;
      case 'continue': // nach Game Over ab Checkpoint
        if (S.phase === 'over') startCampaign(checkpointOf(S.level), true);
        break;
      case 'pause':
        if (['play', 'intro'].includes(S.phase)) { S.paused = !S.paused; S.pauseWhy = ''; if (S.paused) A.play('beep'); renderAll(); }
        break;
      case 'restart':
        if (S.paused && ['play', 'intro'].includes(S.phase)) { S.paused = false; startLevel(S.level); }
        break;
      case 'lobby':
        toLobby();
        break;
    }
  }
  function newStats() { return { shots: 0, kills: 0, team: 0, deaths: 0, mines: 0, byType: {} }; }

  // ---------- Spielablauf ----------
  function toLobby() {
    S.phase = 'lobby'; S.paused = false; game = null;
    A.music('menu');
    // Spieler, die nicht mehr da sind, entfernen
    S.players = S.players.filter((p) => online.has(p.pid));
    showScreen('lobby'); renderAll();
  }
  function startCampaign(from, keepStats) {
    if (!S.players.length) return;
    from = Math.max(0, Math.min(LEVELS.length - 1, from | 0));
    if (!keepStats) S.players.forEach((p) => { p.stats = newStats(); });
    S.campaign = keepStats && S.campaign ? S.campaign : { start: from, t0: Date.now(), lostLives: 0 };
    S.lives = E.DIFF[S.diff].lives;
    showScreen('game');
    startLevel(from);
  }
  function startLevel(lv) {
    S.level = lv; S.paused = false;
    const L = LEVELS[lv];
    game = new E.Game({ difficulty: S.diff, friendlyFire: S.ff, players: S.players.map((p) => ({ name: p.name, stats: p.stats })) });
    game.load(L);
    layout();
    renderer.setGame(game, WORLDS[worldOf(lv)].theme);
    inputs.forEach((x) => { x.s = -1; x.aiming = false; });
    S.phase = 'intro'; S.phaseT = 0; S.count = 4;
    S.levelStart = S.players.map((p) => p.stats.kills);
    save();
    A.music(null); A.stopMusic();
    A.play('start');
    renderAll();
  }
  function phaseTick(dt) {
    if (S.paused) return;
    S.phaseT += dt;
    if (S.phase === 'intro') {
      const c = S.phaseT < 2.6 ? 4 : 3 - Math.floor((S.phaseT - 2.6) / 0.7);
      if (c !== S.count) {
        S.count = c;
        if (c > 0 && c < 4) A.play('beep');
        if (c <= 0) { S.phase = 'play'; S.phaseT = 0; A.play('go'); A.music(WORLDS[worldOf(S.level)].theme); }
        renderAll();
      }
    } else if (S.phase === 'play') {
      if (game.state !== 'play' && game.endT > 1.4) {
        if (game.state === 'won') levelWon(); else levelLost();
      }
    } else if (S.phase === 'clear') {
      if (S.phaseT > 4.2) {
        if (S.level + 1 >= LEVELS.length) victory();
        else startLevel(S.level + 1);
      }
    } else if (S.phase === 'fail') {
      if (S.phaseT > 3.2) {
        if (S.lives > 0) startLevel(S.level);
        else gameOver();
      }
    }
  }
  function levelWon() {
    A.stopMusic(); A.play('won');
    S.phase = 'clear'; S.phaseT = 0;
    S.extra = (S.level + 1) % 5 === 0 && S.level + 1 < LEVELS.length;
    if (S.extra) { S.lives = Math.min(9, S.lives + 1); setTimeout(() => A.play('extra'), 1200); }
    if (S.level + 1 < LEVELS.length) { S.level++; save(); S.level--; }
    renderAll();
  }
  function levelLost() {
    A.stopMusic(); A.play('lost');
    S.lives--; S.campaign.lostLives++;
    S.phase = 'fail'; S.phaseT = 0;
    renderAll();
  }
  function gameOver() {
    S.phase = 'over'; game = null; A.play('gameover');
    showScreen('game'); renderAll();
  }
  function victory() {
    S.phase = 'victory'; A.play('victory');
    localStorage.removeItem('bp_save');
    setTimeout(() => { if (S.phase === 'victory') A.music('menu'); }, 3500);
    renderAll();
  }

  // ---------- Darstellung ----------
  const renderer = new TankRenderer($('cv'));
  function showScreen(id) {
    ['splash', 'lobby', 'game'].forEach((s) => $(s).classList.toggle('hidden', s !== id));
    if (id === 'game') layout();
  }
  function layout() {
    const arena = document.querySelector('.arena');
    const r = arena.getBoundingClientRect();
    if (r.width < 10) return;
    // Seitenverhältnis Spielfeld + Rahmen
    renderer.resize(Math.floor(r.width), Math.floor(r.height));
  }
  window.addEventListener('resize', () => { if (S.phase !== 'lobby' && S.phase !== 'splash') layout(); });

  const TYPE_ORDER = ['rost', 'kiesel', 'blitz', 'maulwurf', 'hornisse', 'quer', 'phantom', 'kommandant'];
  function tankIcon(color, accent, size = 30) {
    return `<svg class="ticon" width="${size}" height="${size}" viewBox="0 0 30 30"><rect x="3" y="5" width="24" height="5" rx="2" fill="#2a2a2e"/><rect x="3" y="20" width="24" height="5" rx="2" fill="#2a2a2e"/><rect x="5" y="8" width="20" height="14" rx="3" fill="${color}" stroke="rgba(0,0,0,.35)"/><circle cx="14" cy="15" r="5" fill="${color}" stroke="rgba(0,0,0,.4)"/>${accent ? `<circle cx="14" cy="15" r="2" fill="${accent}"/>` : ''}<rect x="17" y="13.5" width="11" height="3" rx="1" fill="rgba(0,0,0,.45)"/></svg>`;
  }
  let lastHud = '';
  function hud() {
    if (!game && S.phase !== 'over') return;
    const L = LEVELS[S.level];
    const sum = game ? game.summary() : null;
    let enemies = '';
    if (game) {
      const all = []; // alle Gegner der Mission (inkl. zerstörter)
      for (const ch of L.map.join('')) if (E.LETTER[ch]) all.push(E.LETTER[ch]);
      all.sort((a, b) => TYPE_ORDER.indexOf(a) - TYPE_ORDER.indexOf(b));
      const alive = {}; game.tanks.forEach((t) => { if (t.team === 'e' && t.alive) alive[t.type] = (alive[t.type] || 0) + 1; });
      enemies = all.map((ty) => { const on = alive[ty] > 0; if (on) alive[ty]--; return `<span class="eic ${on ? '' : 'dead'}">${tankIcon(E.TYPES[ty].color, E.TYPES[ty].accent, 28)}</span>`; }).join('');
    }
    const key = [S.level, S.lives, enemies, JSON.stringify(sum && sum.players), S.players.map((p) => p.name + p.stats.kills + online.has(p.pid)).join()].join('|');
    if (key === lastHud) return;
    lastHud = key;
    $('hMission').textContent = 'Mission ' + (S.level + 1) + ' / ' + LEVELS.length;
    $('hName').textContent = L.name + ' · ' + WORLDS[worldOf(S.level)].name;
    $('hEnemies').innerHTML = enemies;
    $('hLives').innerHTML = '<span class="heart">♥</span> × ' + S.lives;
    [0, 1].forEach((i) => {
      const el = $('side' + i), p = S.players[i];
      if (!p) { el.innerHTML = ''; el.classList.add('empty'); return; }
      el.classList.remove('empty');
      const ps = sum && sum.players[i];
      const dead = ps && !ps.alive;
      const pips = (n, max, cls) => Array.from({ length: max }, (_, k) => `<i class="${cls} ${k < n ? 'on' : ''}"></i>`).join('');
      el.innerHTML = `<div class="pcard ${dead ? 'dead' : ''}" style="--pc:${E.PLAYER_COLORS[i]}">
        ${tankIcon(E.PLAYER_COLORS[i], null, 44)}
        <div class="pline"><span class="pname">P${i + 1} · ${esc(p.name)}</span><span class="pkills">${p.stats.kills} ✕</span></div>
        <div class="prow">${pips(ps ? ps.bullets : 5, 5, 'bul')}${pips(ps ? ps.mines : 2, 2, 'min')}<span class="pstate">${!online.has(p.pid) ? '📵 getrennt' : dead ? (ps.respawn ? 'zurück in ' + ps.respawn + ' s' : '💥 zerstört') : ''}</span></div>
      </div>`;
    });
  }
  function overlay() {
    const o = $('overlay');
    let h = '';
    const L = LEVELS[S.level];
    if (S.paused) {
      h = `<div class="card-ov"><h1>Pause</h1><p>${esc(S.pauseWhy || 'Weiter geht’s am Handy.')}</p></div>`;
    } else if (S.phase === 'intro') {
      const w = WORLDS[worldOf(S.level)];
      const cnt = {};
      for (const ch of L.map.join('')) if (E.LETTER[ch]) cnt[E.LETTER[ch]] = (cnt[E.LETTER[ch]] || 0) + 1;
      const list = TYPE_ORDER.filter((t) => cnt[t]).map((t) => `<div class="foe">${tankIcon(E.TYPES[t].color, E.TYPES[t].accent, 46)}<b>${cnt[t]}× ${esc(E.TYPES[t].name)}</b><span>${esc(E.TYPES[t].desc)}</span></div>`).join('');
      if (S.count >= 4) h = `<div class="card-ov intro"><div class="world">${esc(w.name)} · Mission ${S.level + 1}</div><h1>${esc(L.name)}</h1><div class="foes">${list}</div><div class="lives-big"><span class="heart">♥</span> × ${S.lives}</div></div>`;
      else h = `<div class="count" key="${S.count}">${S.count}</div>`;
    } else if (S.phase === 'clear') {
      const rows = S.players.map((p, i) => `<div class="res" style="--pc:${E.PLAYER_COLORS[i]}"><b>${esc(p.name)}</b><span>+${p.stats.kills - (S.levelStart[i] || 0)} Abschüsse</span></div>`).join('');
      const nextW = S.extra ? WORLDS[worldOf(S.level + 1)] : null;
      h = `<div class="card-ov clear"><h1>Mission geschafft!</h1><div class="resrow">${rows}</div>${S.extra ? `<div class="extra">♥ +1 Extra-Leben!</div><p>Nächste Welt: <b>${esc(nextW.name)}</b></p>` : ''}</div>`;
    } else if (S.phase === 'fail') {
      h = `<div class="card-ov fail"><h1>Mission gescheitert</h1><p>${S.lives > 0 ? 'Noch <b>' + S.lives + '</b> ' + (S.lives === 1 ? 'Leben' : 'Leben') + ' – nochmal!' : 'Keine Leben mehr …'}</p></div>`;
    } else if (S.phase === 'over') {
      h = `<div class="card-ov fail big"><h1>Game Over</h1><p>Erreicht: <b>Mission ${S.level + 1}</b> – ${esc(L.name)}</p>${statsTable()}<p class="muted">Am Handy: „Ab Mission ${checkpointOf(S.level) + 1} weiter“ oder neues Spiel.</p></div>`;
    } else if (S.phase === 'victory') {
      const mins = Math.round((Date.now() - S.campaign.t0) / 60000);
      h = `<div class="card-ov win big"><h1>Alle 20 Missionen geschafft! 🏆</h1><p>Spielzeit ${mins} Min · verlorene Leben: ${S.campaign.lostLives}</p>${statsTable()}<p class="muted">Am Handy: neues Spiel starten.</p></div>`;
    }
    o.innerHTML = h;
    o.classList.toggle('hidden', !h);
  }
  function statsTable() {
    const st = S.players.map((p) => p.stats);
    const acc = (s) => s.shots ? Math.round(s.kills / s.shots * 100) + ' %' : '–';
    const row = (lbl, f) => `<tr><td>${lbl}</td>${st.map((s) => `<td>${f(s)}</td>`).join('')}</tr>`;
    const fav = (s) => { const e = Object.entries(s.byType).sort((a, b) => b[1] - a[1])[0]; return e ? E.TYPES[e[0]].name + ' (' + e[1] + ')' : '–'; };
    let awards = '';
    if (st.length === 2) {
      const aw = [];
      const best = (f, name, icon, low) => { const a = f(st[0]), b = f(st[1]); if (a === b) return; const w = (low ? a < b : a > b) ? 0 : 1; aw.push(`${icon} ${name}: <b style="color:${E.PLAYER_COLORS[w]}">${esc(S.players[w].name)}</b>`); };
      best((s) => s.kills, 'Panzerknacker', '🎯');
      best((s) => s.shots ? s.kills / s.shots : 0, 'Scharfschütze', '🔭');
      best((s) => s.deaths, 'Überlebenskünstler', '🛡️', true);
      if (st[0].team + st[1].team > 0) best((s) => s.team, 'Teamkiller', '😅');
      awards = `<div class="awards">${aw.join('')}</div>`;
    }
    return `<table class="stats"><tr><th></th>${S.players.map((p, i) => `<th style="color:${E.PLAYER_COLORS[i]}">${esc(p.name)}</th>`).join('')}</tr>
      ${row('Abschüsse', (s) => s.kills)}${row('Schüsse', (s) => s.shots)}${row('Trefferquote', acc)}${row('Minen gelegt', (s) => s.mines)}${row('Zerstört worden', (s) => s.deaths)}${row('Partner getroffen', (s) => s.team)}${row('Lieblingsgegner', fav)}</table>${awards}`;
  }
  function renderLobby() {
    $('lDiff').textContent = BP.DIFF_NAMES[S.diff];
    $('lFF').textContent = S.ff ? 'an' : 'aus';
    $('slots').innerHTML = [0, 1].map((i) => {
      const p = S.players[i];
      return `<div class="slot ${p ? 'on' : ''}" style="--pc:${E.PLAYER_COLORS[i]}">${tankIcon(p ? E.PLAYER_COLORS[i] : '#555', null, 56)}<div><b>${p ? esc(p.name) : 'Spieler ' + (i + 1)}</b><span>${p ? (online.has(p.pid) ? 'bereit' : 'getrennt') : 'wartet auf Handy …'}</span></div></div>`;
    }).join('');
    const sv = loadSave();
    $('saveInfo').textContent = sv && sv.level > 0 ? 'Gespeicherter Fortschritt: Mission ' + (sv.level + 1) + ' (am Handy „Weiterspielen“)' : '';
  }
  function renderAll() {
    if (S.phase === 'lobby') renderLobby();
    if (S.phase !== 'splash' && S.phase !== 'lobby') { lastHud = ''; hud(); overlay(); }
    pushState();
  }

  // ---------- Status an die Handys ----------
  let lastPush = 0;
  function pushState() {
    lastPush = performance.now();
    const sum = game ? game.summary() : null;
    const sv = loadSave();
    S.players.forEach((p, i) => {
      const o = online.get(p.pid); if (!o) return;
      send(o.conn, {
        t: 'st', phase: S.phase, idx: i, color: E.PLAYER_COLORS[i], paused: S.paused, why: S.pauseWhy,
        level: S.level + 1, total: LEVELS.length, lname: LEVELS[S.level] ? LEVELS[S.level].name : '',
        lives: S.lives, diff: S.diff, ff: S.ff, names: S.players.map((x) => x.name),
        me: sum && sum.players[i] ? sum.players[i] : null, enemies: sum ? sum.enemies : 0, etotal: sum ? sum.total : 0,
        save: sv && sv.level > 0 ? sv.level + 1 : 0, cp: checkpointOf(S.level) + 1,
        kills: p.stats.kills, inGame: !game || i < game.players.length,
      });
    });
  }

  // ---------- Hauptschleife ----------
  let last = performance.now(), acc = 0;
  const STEP = 1 / 120;
  function frame(now) {
    requestAnimationFrame(frame);
    let dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (S.phase === 'splash' || S.phase === 'lobby') return;
    if (DEBUG) debugInput();
    phaseTick(dt);
    if (game && S.phase === 'play' && !S.paused) {
      acc += dt;
      while (acc >= STEP) { game.update(STEP); acc -= STEP; }
      handleEvents(game.events); game.events.length = 0;
    } else acc = 0;
    if (game) {
      const aims = [];
      if (S.phase === 'play' || S.phase === 'intro') game.players.forEach((p, i) => {
        const t = p.tank; if (!t || !t.alive) return;
        const sx = t.x + Math.cos(t.ta) * E.BARREL, sy = t.y + Math.sin(t.ta) * E.BARREL;
        if (game.solidBAt(sx, sy)) return;
        const tr = game.trace(sx, sy, t.ta, 1, 30, t.id, { noTanks: true });
        // bis zum ersten Abprall + ein Stück danach
        const pts = [tr.pts[0]];
        for (let k = 1; k < tr.pts.length; k++) {
          const [px, py] = tr.pts[k], [qx, qy] = pts[pts.length - 1];
          if (k >= 2) { const d = Math.hypot(px - qx, py - qy), l = Math.min(d, 2.2); pts.push([qx + (px - qx) / d * l, qy + (py - qy) / d * l]); break; }
          pts.push([px, py]);
        }
        aims.push({ pts, color: p.color, strong: inputs[i].aiming });
      });
      renderer.draw(S.paused ? 0 : dt, aims);
    }
    if (now - lastPush > 250 && (S.phase === 'play' || S.phase === 'intro')) { hud(); pushState(); }
  }
  requestAnimationFrame(frame);

  function handleEvents(evs) {
    if (!evs.length) return;
    renderer.onEvents(evs);
    let hudDirty = false;
    for (const ev of evs) {
      switch (ev.e) {
        case 'shot': A.play(ev.rocket ? 'rocket' : 'shot'); hudDirty = true; break;
        case 'bounce': A.play('bounce'); break;
        case 'fizzle': A.play('fizzle'); break;
        case 'clash': A.play('clash'); break;
        case 'boom': A.play('boom'); hudDirty = true; break;
        case 'blast': A.play('blast'); hudDirty = true; break;
        case 'mine': A.play('mine'); hudDirty = true; break;
        case 'armed': A.play('armed'); break;
        case 'crate': A.play('crate'); break;
        case 'empty': A.play('empty'); break;
        case 'respawn': A.play('respawn'); hudDirty = true; break;
        case 'pdead': {
          A.play('pdead');
          const p = S.players[ev.p], o = p && online.get(p.pid);
          if (o) send(o.conn, { t: 'ev', k: 'dead', by: ev.by });
          hudDirty = true; break;
        }
      }
    }
    if (hudDirty) { hud(); }
  }

  // ---------- Debug: Tastatur/Maus für P1 am Rechner ----------
  const keys = new Set();
  let mouse = null;
  function debugInput() {
    if (!game || !S.players.length) return;
    const mx = (keys.has('d') ? 1 : 0) - (keys.has('a') ? 1 : 0), my = (keys.has('s') ? 1 : 0) - (keys.has('w') ? 1 : 0);
    let aim;
    const t = game.players[0] && game.players[0].tank;
    if (mouse && t) {
      const r = $('cv').getBoundingClientRect();
      const x = (mouse[0] - r.left) * renderer.dpr - renderer.ox, y = (mouse[1] - r.top) * renderer.dpr - renderer.oy;
      aim = Math.atan2(y / renderer.ts - t.y, x / renderer.ts - t.x);
    }
    game.setInput(0, mx, my, aim);
  }
  if (DEBUG) {
    addEventListener('keydown', (e) => { keys.add(e.key.toLowerCase()); if (e.key === ' ' && game) game.layMine(0); if (e.key === 'n' && game) game.tanks.forEach((t) => { if (t.team === 'e') game.kill(t); }); });
    addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
    addEventListener('mousemove', (e) => { mouse = [e.clientX, e.clientY]; });
    addEventListener('mousedown', () => { if (game) game.fire(0); });
  }

  // ---------- Start ----------
  function drawSplashTank() {
    const c = $('splashTank').getContext('2d');
    const fake = { x: 0, y: 0, a: -0.35, ta: -0.6, color: E.PLAYER_COLORS[0], odo: 0 };
    const r = new TankRenderer(document.createElement('canvas'));
    r.ts = 150; r.time = 0;
    c.save(); c.translate(160, 115); c.translate(-0, -0);
    r.drawTank(c, fake, 1);
    c.restore();
  }
  drawSplashTank();
  $('roster').innerHTML = TYPE_ORDER.map((t) => `<div class="rfoe">${tankIcon(E.TYPES[t].color, E.TYPES[t].accent, 34)}<div><b>${esc(E.TYPES[t].name)}</b><span>${esc(E.TYPES[t].desc)}</span></div></div>`).join('');
  $('btnEnter').onclick = () => {
    A.init(); BP.keepAwake();
    try { const de = document.documentElement; (de.requestFullscreen || de.webkitRequestFullscreen || (() => {})).call(de); } catch (e) {}
    S.phase = 'lobby'; showScreen('lobby'); A.music('menu');
    renderAll();
  };
  openRoom();
  window.__bp = { S, get game() { return game; }, startCampaign, startLevel, renderer };
})();
