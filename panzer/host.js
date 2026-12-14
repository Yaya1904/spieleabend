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
  // Panzerfarben je Platz (gemerkt), Raketen je Spieler
  const COLORS = E.COLOR_CHOICES.map((c) => c[0]);
  let slotColors = (() => { try { const c = JSON.parse(localStorage.getItem('bp_colors') || 'null'); if (Array.isArray(c) && c.length === 2) return c; } catch (e) {} return E.PLAYER_COLORS.slice(); })();
  const pc = (i) => slotColors[i] || pc(i);
  function cycleColor(i, dir) {
    let k = COLORS.indexOf(pc(i));
    do { k = (k + dir + COLORS.length) % COLORS.length; } while (COLORS[k] === pc(1 - i));
    setColor(i, COLORS[k]);
  }
  function setColor(i, col) {
    if (!COLORS.includes(col) || col === pc(1 - i)) return;
    slotColors[i] = col; localStorage.setItem('bp_colors', JSON.stringify(slotColors));
    A.play('pickup'); renderAll();
  }
  function save() {
    localStorage.setItem('bp_save', JSON.stringify({ level: S.level, diff: S.diff, lives: S.lives, at: Date.now(), players: S.players.map((p) => ({ name: p.name, stats: p.stats, perks: p.perks, missiles: p.missiles || 0, guards: p.guards || 0, mWorld: p.mWorld })) }));
  }
  function loadSave() { try { return JSON.parse(localStorage.getItem('bp_save') || 'null'); } catch (e) { return null; } }
  const worldOf = (lv) => Math.floor(lv / 5);
  const checkpointOf = (lv) => worldOf(lv) * 5;
  const maxLives = () => Math.max(5, E.DIFF[S.diff].lives);
  const hearts = (n) => '<span class="heart">' + '♥'.repeat(Math.max(0, n)) + '</span><span class="heart off">' + '♥'.repeat(Math.max(0, maxLives() - n)) + '</span>';
  function addLife(why) {
    if (S.lives >= maxLives()) { toast('♥ ' + why + ' – Leben sind schon voll!'); return; }
    S.lives++; toast('♥ <b>+1 Leben</b> – ' + why, 'perk'); A.play('extra');
  }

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
        S.players.push({ pid: m.pid, name, stats: newStats(), perks: [] });
        i = S.players.length - 1;
        A.play('join');
      } else S.players[i].name = name;
      const old = online.get(m.pid);
      if (old && old.conn !== conn) { try { old.conn.close(); } catch (e) {} }
      online.set(m.pid, { conn, seen: Date.now() });
      inputs[i].s = -1;
      if (S.paused && S.pauseWhy && S.players.every((p) => online.has(p.pid))) S.pauseWhy = '';
      send(conn, { t: 'hello', idx: i, color: pc(i) });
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
      case 'charge':
        if (game && i < game.players.length) game.chargeMissile(i, !!m.on && S.phase === 'play' && !S.paused);
        break;
      case 'guard':
        if (game && S.phase === 'play' && !S.paused && i < game.players.length) game.activateGuard(i);
        break;
      case 'set':
        if (m.key === 'music') { A.setMusic(!!m.val); renderAll(); break; }
        if (m.key === 'sfx') { A.setSfx(!!m.val); renderAll(); break; }
        if (S.phase !== 'lobby') break;
        if (m.key === 'color') { setColor(i, m.val); break; }
        if (m.key === 'diff' && E.DIFF[m.val]) { S.diff = m.val; localStorage.setItem('bp_diff', S.diff); }
        if (m.key === 'ff') { S.ff = !!m.val; localStorage.setItem('bp_ff', S.ff ? '1' : '0'); }
        renderAll();
        break;
      case 'start':
        if (S.phase === 'lobby' || S.phase === 'over' || S.phase === 'victory') {
          if (m.from === 'save') {
            const sv = loadSave() || {};
            (sv.players || []).forEach((sp, k) => { const p = S.players[k]; if (p && sp) { p.stats = Object.assign(newStats(), sp.stats || {}); p.perks = sp.perks || []; p.missiles = sp.missiles || 0; p.guards = sp.guards || 0; p.mWorld = sp.mWorld; } });
            if (sv.diff && E.DIFF[sv.diff]) S.diff = sv.diff;
            startCampaign(sv.level || 0, true, sv.lives);
          } else startCampaign(0);
        }
        break;
      case 'continue': // nach Game Over ab Checkpoint – nur auf Leicht
        if (S.phase === 'over' && S.diff === 'leicht') startCampaign(checkpointOf(S.level), true);
        break;
      case 'go': goReady(); break;
      case 'pause':
        if (game) game.players.forEach((gp, k) => game.chargeMissile(k, false));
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
  function newStats() { return E.newStats(); }

  // ---------- Spielablauf ----------
  function toLobby() {
    S.phase = 'lobby'; S.paused = false; game = null;
    A.music('menu');
    // Spieler, die nicht mehr da sind, entfernen
    S.players = S.players.filter((p) => online.has(p.pid));
    showScreen('lobby'); renderAll();
  }
  function startCampaign(from, keepStats, lives) {
    if (!S.players.length) return;
    from = Math.max(0, Math.min(LEVELS.length - 1, from | 0));
    if (!keepStats) S.players.forEach((p) => { p.stats = newStats(); p.perks = []; p.missiles = 0; p.guards = 0; p.mWorld = -1; });
    S.campaign = keepStats && S.campaign ? S.campaign : { start: from, t0: Date.now(), lostLives: 0 };
    S.lives = lives > 0 ? lives : E.DIFF[S.diff].lives;
    showScreen('game');
    startLevel(from);
  }
  function startLevel(lv) {
    S.level = lv; S.paused = false;
    const L = LEVELS[lv];
    S.mGift = false;
    S.players.forEach((p) => { // jede Welt (alle 5 Missionen) gibt eine Rakete
      if (p.mWorld !== worldOf(lv)) { p.mWorld = worldOf(lv); if ((p.missiles || 0) < E.MISSILE_MAX) { p.missiles = (p.missiles || 0) + 1; S.mGift = true; } }
      p.mStart = p.missiles || 0; p.gStart = p.guards || 0;
    });
    game = new E.Game({ stage: lv, difficulty: S.diff, friendlyFire: S.ff, players: S.players.map((p, i) => ({ name: p.name, stats: p.stats, perks: p.perks, color: pc(i), missiles: p.missiles || 0, guards: p.guards || 0 })) });
    game.load(L);
    layout();
    renderer.setGame(game, WORLDS[worldOf(lv)].theme);
    inputs.forEach((x) => { x.s = -1; x.aiming = false; });
    S.phase = 'intro'; S.phaseT = 0; S.count = 4; S.ready = localStorage.getItem('bp_autogo') === '1';
    S.levelStart = S.players.map((p) => p.stats.kills);
    save();
    A.music(null); A.stopMusic();
    A.play('start');
    // Musik läuft schon während der Gegner-Vorschau
    setTimeout(() => { if (S.level === lv && S.phase === 'intro') A.music(LEVELS[lv].boss ? 'boss' : WORLDS[worldOf(lv)].theme); }, 1700);
    if (S.mGift) setTimeout(() => { if (S.level === lv) toast('🚀 <b>Neue Rakete!</b> L1 am Controller bzw. Raketen-Knopf am Handy <b>2 Sekunden halten</b> – fliegt durch Wände.', 'perk'); }, 2700);
    renderAll();
  }
  function goReady() {
    if (S.phase !== 'intro' || S.ready || S.paused) return;
    S.ready = true; S.phaseT = 0; A.play('beep'); renderAll(); pushState();
  }
  function phaseTick(dt) {
    if (S.paused) return;
    S.phaseT += dt;
    if (S.phase === 'intro') {
      // Vorschau bleibt stehen, bis jemand ✕ (Controller) oder „Los!“ (Handy) drückt
      const c = !S.ready ? 4 : 3 - Math.floor(S.phaseT / 0.7);
      if (c !== S.count) {
        S.count = c;
        if (c > 0 && c < 4) A.play('beep');
        if (c <= 0) { S.phase = 'play'; S.phaseT = 0; A.play('go'); A.music(LEVELS[S.level].boss ? 'boss' : WORLDS[worldOf(S.level)].theme); }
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
  function streaks(won) {
    if (!game) return;
    game.players.forEach((gp, i) => {
      const st = S.players[i] && S.players[i].stats; if (!st) return;
      if (gp.hitThisLevel) st.streak = 0; else if (won) st.streak++;
      st.bestStreak = Math.max(st.bestStreak || 0, st.streak);
    });
    checkPerks();
  }
  function levelWon() {
    streaks(true);
    if (game) game.players.forEach((gp, i) => { if (S.players[i]) { S.players[i].missiles = gp.missiles; S.players[i].guards = gp.guards; } });
    A.stopMusic(); A.play('won');
    S.phase = 'clear'; S.phaseT = 0;
    S.extra = (S.level + 1) % 5 === 0 && S.level + 1 < LEVELS.length;
    if (S.extra) setTimeout(() => addLife('Welt geschafft!'), 1200);
    // Team-Serie: Missionen ohne Verlust
    const perfect = game && game.players.every((gp) => !gp.hitThisLevel);
    S.teamStreak = perfect ? (S.teamStreak || 0) + 1 : 0;
    if (S.teamStreak >= 3) { S.teamStreak = 0; setTimeout(() => addLife('3 Missionen ohne Verlust!'), 2200); }
    if (S.level + 1 < LEVELS.length) { S.level++; save(); S.level--; }
    renderAll();
  }
  function levelLost() {
    streaks(false);
    S.players.forEach((p) => { p.missiles = p.mStart || 0; p.guards = p.gStart || 0; }); // verbrauchte Raketen/Schilde gibt es beim neuen Versuch zurück
    A.stopMusic(); A.play('lost');
    S.lives--; S.campaign.lostLives++; S.teamStreak = 0;
    S.phase = 'fail'; S.phaseT = 0;
    renderAll();
  }
  function gameOver() {
    S.phase = 'over'; game = null; A.play('gameover');
    if (S.diff !== 'leicht') localStorage.removeItem('bp_save'); // Neustart von vorn
    showScreen('game'); renderAll();
  }
  function victory() {
    S.phase = 'victory'; A.play('victory');
    localStorage.removeItem('bp_save');
    setTimeout(() => { if (S.phase === 'victory') A.music('menu'); }, 3500);
    renderAll();
  }

  // ---------- Abzeichen / Fähigkeiten ----------
  function checkPerks() {
    S.players.forEach((p, i) => {
      for (const k in E.PERKS) {
        if (p.perks.includes(k) || !E.PERKS[k].need(p.stats)) continue;
        p.perks.push(k);
        const P = E.PERKS[k];
        toast(`${P.icon} <b style="color:${pc(i)}">${esc(p.name)}</b> hat <b>${esc(P.name)}</b> freigeschaltet: ${esc(P.desc)}`, 'perk');
        A.play('perk');
        const o = online.get(p.pid); if (o) send(o.conn, { t: 'ev', k: 'perk', name: P.name, desc: P.desc, icon: P.icon });
        if (game && game.players[i]) { game.players[i].mods = E.modsFor(p.perks); game.applyMods(game.players[i]); }
      }
    });
  }
  // Hinweise stehen neben dem Spielfeld (oder darunter, wenn seitlich kein Platz ist) und bleiben lange genug zum Lesen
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

  // ---------- Darstellung ----------
  const renderer = new TankRenderer($('cv'));
  function showScreen(id) {
    ['splash', 'lobby', 'game'].forEach((s) => $(s).classList.toggle('hidden', s !== id));
    if (id === 'game') layout();
  }
  function layout() {
    const arena = document.querySelector('.arena'), box = $('toasts');
    arena.style.marginBottom = '';
    let r = arena.getBoundingClientRect();
    if (r.width < 10) return;
    renderer.resize(Math.floor(r.width), Math.floor(r.height));
    // Platz für Hinweise: seitlich neben dem Rahmen, sonst unten einen Streifen freihalten
    const side = (renderer.ox - renderer.ts * 0.55) / (renderer.dpr || 1);
    if (side >= 200) {
      box.className = 'toasts side';
      box.style.width = Math.min(340, side - 16) + 'px'; box.style.top = (r.top + 8) + 'px';
    } else {
      arena.style.marginBottom = '74px';
      r = arena.getBoundingClientRect();
      renderer.resize(Math.floor(r.width), Math.floor(r.height));
      box.className = 'toasts bottom'; box.style.width = ''; box.style.top = (r.bottom + 8) + 'px';
    }
  }
  window.addEventListener('resize', () => { if (S.phase !== 'lobby' && S.phase !== 'splash') layout(); });

  const TYPE_ORDER = ['rost', 'kiesel', 'blitz', 'maulwurf', 'hornisse', 'quer', 'brummer', 'phantom', 'funke', 'kommandant', 'sandbaron', 'kuschel', 'professor', 'titan', 'koenig', 'grube', 'krabbe', 'drache'];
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
      const boss = sum && sum.boss;
      enemies = all.filter((ty) => !(boss && E.TYPES[ty].boss)).map((ty) => { const on = alive[ty] > 0; if (on) alive[ty]--; return `<span class="eic ${on ? '' : 'dead'}">${tankIcon(E.TYPES[ty].color, E.TYPES[ty].accent, 28)}</span>`; }).join('');
      // Boss-Lebensleiste in der Kopfzeile (nicht im Spielfeld)
      if (boss) enemies = `<div class="bossbar"><span class="bname">👑 ${esc(boss.name)}</span><div class="bb"><i style="width:${Math.max(0, 100 * boss.hp / boss.max)}%"></i></div><span class="bhp">${boss.hp}/${boss.max}</span></div>` + enemies;
    }
    const key = [S.level, S.lives, enemies, JSON.stringify(sum && sum.players), S.players.map((p) => p.name + p.stats.kills + online.has(p.pid) + p.perks.join()).join()].join('|');
    if (key === lastHud) return;
    lastHud = key;
    $('hMission').textContent = 'Mission ' + (S.level + 1) + ' / ' + LEVELS.length;
    $('hName').textContent = L.name + ' · ' + WORLDS[worldOf(S.level)].name;
    $('hEnemies').innerHTML = enemies;
    $('hLives').innerHTML = hearts(S.lives);
    [0, 1].forEach((i) => {
      const el = $('side' + i), p = S.players[i];
      if (!p) { el.innerHTML = ''; el.classList.add('empty'); return; }
      el.classList.remove('empty');
      const ps = sum && sum.players[i];
      const dead = ps && !ps.alive;
      const pips = (n, max, cls) => Array.from({ length: max }, (_, k) => `<i class="${cls} ${k < n ? 'on' : ''}"></i>`).join('');
      el.innerHTML = `<div class="pcard ${dead ? 'dead' : ''}" style="--pc:${pc(i)}">
        ${tankIcon(pc(i), null, 44)}
        <div class="pline"><span class="pname">P${i + 1} · ${esc(p.name)}</span><span class="pkills">${p.stats.kills} ✕</span></div>
        <div class="prow">${pips(ps ? ps.bullets : 5, ps ? ps.maxB : 5, 'bul')}${pips(ps ? ps.mines : 2, ps ? ps.maxM : 2, 'min')}<span class="pmis ${(ps ? ps.missiles : p.missiles) ? 'on' : ''}">🚀×${ps ? ps.missiles : (p.missiles || 0)}${ps && ps.charge ? ' <small>' + ps.charge + ' %</small>' : ''}</span><span class="pmis grd ${(ps ? ps.guards : p.guards) || (ps && ps.guard) ? 'on' : ''}">🛡️×${ps ? ps.guards : (p.guards || 0)}${ps && ps.guard ? ' <small>' + ps.guard + ' s</small>' : ''}</span><span class="pstate">${!online.has(p.pid) ? '📵 getrennt' : dead ? (ps.down ? (ps.revive ? '⛑️ ' + ps.revive + ' %' : '⛑️ wiederbeleben!') : ps.respawn ? 'zurück in ' + ps.respawn + ' s' : '💥 zerstört') : ''}</span></div>
        <div class="pperks">${ps && ps.shield ? '<span class="buff" title="Schutzhülle">🔰</span>' : ''}${(ps ? ps.buffs : []).map(([k, t]) => `<span class="buff">${E.PICKUPS[k].icon}<small>${t}</small></span>`).join('')}${p.perks.map((k) => `<span class="perk" title="${esc(E.PERKS[k].name)}">${E.PERKS[k].icon}</span>`).join('')}</div>
      </div>`;
    });
  }
  function overlay() {
    const o = $('overlay');
    let h = '';
    const L = LEVELS[S.level];
    if (S.paused) {
      h = `<div class="card-ov"><h1>Pause</h1><p>${esc(S.pauseWhy || 'Weiter: Handy oder ✕ / Options am Controller · △ Mission neu · □ zur Lobby')}</p></div>`;
    } else if (S.phase === 'intro') {
      const w = WORLDS[worldOf(S.level)];
      const cnt = {};
      for (const ch of L.map.join('')) if (E.LETTER[ch]) cnt[E.LETTER[ch]] = (cnt[E.LETTER[ch]] || 0) + 1;
      const list = TYPE_ORDER.filter((t) => cnt[t]).map((t) => `<div class="foe">${tankIcon(E.TYPES[t].color, E.TYPES[t].accent, 46)}<b>${cnt[t]}× ${esc(E.TYPES[t].name)}</b><span>${esc(E.TYPES[t].desc)}</span></div>`).join('');
      const goHint = S.ready ? '' : `<div class="go-hint">Bereit? <kbd>✕</kbd> am Controller oder <b>„Los!“</b> am Handy</div>`;
      if (S.count >= 4 && L.boss) {
        const bt = TYPE_ORDER.concat(Object.keys(E.TYPES)).find((t) => E.TYPES[t].boss && cnt[t]);
        const B = E.TYPES[bt];
        h = `<div class="card-ov intro boss"><div class="world">${esc(w.name)} · Mission ${S.level + 1} · Endboss</div><h1>${esc(L.name)}</h1>
          <div class="boss-pic">${tankIcon(B.color, B.accent, 120)}</div><div class="boss-name">${esc(B.name)}</div><p>${esc(B.desc)} · ${(game && (game.tanks.find((t) => t.T === B) || {}).maxHp) || B.hp} Treffer</p>
          <div class="foes">${list}</div><div class="lives-big">${hearts(S.lives)}</div>${goHint}</div>`;
      } else if (S.count >= 4) h = `<div class="card-ov intro"><div class="world">${esc(w.name)} · Mission ${S.level + 1}</div><h1>${esc(L.name)}</h1><div class="foes">${list}</div><div class="lives-big">${hearts(S.lives)}</div>${goHint}</div>`;
      else h = `<div class="count" key="${S.count}">${S.count}</div>`;
    } else if (S.phase === 'clear') {
      const rows = S.players.map((p, i) => `<div class="res" style="--pc:${pc(i)}"><b>${esc(p.name)}</b><span>+${p.stats.kills - (S.levelStart[i] || 0)} Abschüsse</span></div>`).join('');
      const nextW = S.extra ? WORLDS[worldOf(S.level + 1)] : null;
      h = `<div class="card-ov clear"><h1>Mission geschafft!</h1><div class="resrow">${rows}</div>${S.extra ? `<div class="extra">♥ +1 Extra-Leben!</div><p>Nächste Welt: <b>${esc(nextW.name)}</b></p>` : ''}</div>`;
    } else if (S.phase === 'fail') {
      h = `<div class="card-ov fail"><h1>Mission gescheitert</h1><p>${S.lives > 0 ? 'Noch <b>' + S.lives + '</b> ' + (S.lives === 1 ? 'Leben' : 'Leben') + ' – nochmal!' : 'Keine Leben mehr …'}</p></div>`;
    } else if (S.phase === 'over') {
      h = `<div class="card-ov fail big"><h1>Game Over</h1><p>Erreicht: <b>Mission ${S.level + 1}</b> – ${esc(L.name)}</p>${statsTable()}<p class="muted">${S.diff === 'leicht' ? 'Am Handy oder Controller: □ = ab Mission ' + (checkpointOf(S.level) + 1) + ' weiter, ✕ = neues Spiel, ○ = Lobby.' : 'Alle Leben verbraucht – zurück auf Mission 1. Neu starten am Handy oder mit ✕ am Controller (○ = Lobby).'}</p></div>`;
    } else if (S.phase === 'victory') {
      const mins = Math.round((Date.now() - S.campaign.t0) / 60000);
      h = `<div class="card-ov win big"><h1>Alle ${LEVELS.length} Missionen geschafft! 🏆</h1><p>Spielzeit ${mins} Min · verlorene Leben: ${S.campaign.lostLives}</p>${statsTable()}<p class="muted">Neues Spiel am Handy oder mit ✕ am Controller.</p></div>`;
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
      const best = (f, name, icon, low) => { const a = f(st[0]), b = f(st[1]); if (a === b) return; const w = (low ? a < b : a > b) ? 0 : 1; aw.push(`${icon} ${name}: <b style="color:${pc(w)}">${esc(S.players[w].name)}</b>`); };
      best((s) => s.kills, 'Panzerknacker', '🎯');
      best((s) => s.shots ? s.kills / s.shots : 0, 'Scharfschütze', '🔭');
      best((s) => s.deaths, 'Überlebenskünstler', '🛡️', true);
      if (st[0].team + st[1].team > 0) best((s) => s.team, 'Teamkiller', '😅');
      awards = `<div class="awards">${aw.join('')}</div>`;
    }
    return `<table class="stats"><tr><th></th>${S.players.map((p, i) => `<th style="color:${pc(i)}">${esc(p.name)}</th>`).join('')}</tr>
      ${row('Abschüsse', (s) => s.kills)}${row('Schüsse', (s) => s.shots)}${row('Trefferquote', acc)}${row('Minen gelegt', (s) => s.mines)}${row('Zerstört worden', (s) => s.deaths)}${row('Partner getroffen', (s) => s.team)}${row('Wiederbelebt', (s) => s.revives || 0)}${row('Extras gesammelt', (s) => s.pickups || 0)}${row('Schüsse abgewehrt', (s) => s.deflects || 0)}${row('Team-Combos 💥', (s) => s.combos || 0)}${row('Abzeichen', (s) => { const p = S.players[st.indexOf(s)]; return p.perks.length ? p.perks.map((k) => E.PERKS[k].icon).join(' ') : '–'; })}${row('Lieblingsgegner', fav)}</table>${awards}`;
  }
  function renderLobby() {
    $('lDiff').textContent = BP.DIFF_NAMES[S.diff];
    $('lFF').textContent = S.ff ? 'an' : 'aus';
    $('slots').innerHTML = [0, 1].map((i) => {
      const p = S.players[i];
      return `<div class="slot ${p ? 'on' : ''}" style="--pc:${pc(i)}">${tankIcon(p ? pc(i) : '#555', null, 56)}<div><b>${p ? esc(p.name) : 'Spieler ' + (i + 1)}</b><span>${p ? (online.has(p.pid) ? (isPad(p) ? '🎮 bereit' : '📱 bereit') + ' · ' + esc((E.COLOR_CHOICES.find((c) => c[0] === pc(i)) || ['', ''])[1]) : 'getrennt') : 'Handy scannen oder ✕ am Controller'}</span>${p ? `<div class="sws">${COLORS.map((c) => `<i class="${c === pc(i) ? 'on' : ''} ${c === pc(1 - i) ? 'taken' : ''}" style="background:${c}"></i>`).join('')}</div><small class="swh">${isPad(p) ? 'Farbe: ▲ ▼ am Steuerkreuz' : 'Farbe: Farbfelder am Handy'}</small>` : ''}</div></div>`;
    }).join('');
    const got = new Set(); S.players.forEach((p) => p.perks.forEach((k) => got.add(k)));
    $('perkList').innerHTML = Object.entries(E.PERKS).map(([k, P]) => got.has(k)
      ? `<div class="pk on"><span>${P.icon}</span><div><b>${esc(P.name)}</b><small>${esc(P.desc)}</small></div></div>`
      : `<div class="pk"><span>🔒</span><div><b>???</b><small>${esc(P.hint)}</small></div></div>`).join('');
    renderItems();
    const sv = loadSave();
    $('saveInfo').textContent = sv && sv.level > 0 ? 'Gespeicherter Fortschritt: Mission ' + (sv.level + 1) + ' (am Handy „Weiterspielen“ oder □ am Controller)' : '';
  }
  // Legende der Extras mit denselben Symbolen wie im Spiel (einmalig gezeichnet)
  function renderItems() {
    const box = $('itemList'); if (!box || box.dataset.done) return;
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
        t: 'st', phase: S.phase, ready: !!S.ready, idx: i, color: pc(i), paused: S.paused, why: S.pauseWhy,
        level: S.level + 1, total: LEVELS.length, lname: LEVELS[S.level] ? LEVELS[S.level].name : '',
        lives: S.lives, diff: S.diff, ff: S.ff, music: A.musicOn, sfx: A.sfxOn, names: S.players.map((x) => x.name),
        me: sum && sum.players[i] ? sum.players[i] : null, enemies: sum ? sum.enemies : 0, etotal: sum ? sum.total : 0,
        save: sv && sv.level > 0 ? sv.level + 1 : 0, cp: S.diff === 'leicht' ? checkpointOf(S.level) + 1 : 0, maxLives: maxLives(),
        kills: p.stats.kills, inGame: !game || i < game.players.length,
        mate: sum && sum.players[1 - i] ? { down: sum.players[1 - i].down, revive: sum.players[1 - i].revive, name: S.players[1 - i] ? S.players[1 - i].name : '' } : null,
        perks: p.perks.map((k) => E.PERKS[k].icon),
        colors: COLORS, mateColor: pc(1 - i), missiles: sum && sum.players[i] ? sum.players[i].missiles : (p.missiles || 0), charge: sum && sum.players[i] ? sum.players[i].charge : 0,
        guards: sum && sum.players[i] ? sum.players[i].guards : (p.guards || 0), guard: sum && sum.players[i] ? sum.players[i].guard : 0,
      });
    });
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
    if (S.phase === 'splash' || S.phase === 'lobby') { A.engine(0, 0); return; }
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
        if (p.charging) aims.push({ missile: true, x: t.x, y: t.y, a: t.ta, charge: p.charge, color: p.color });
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
      if (renderer.thunder) { renderer.thunder = false; A.play('thunder'); }
      if (renderer.firework) { renderer.firework = false; A.play('firework'); }
      // Fahrgeräusch
      if (S.phase === 'play' && !S.paused) {
        let lv = 0, pv = 0, np = 0;
        for (const t of game.tanks) {
          if (!t.alive || !t.speed) continue;
          const m = Math.min(1, (t.moving || 0) / t.speed);
          if (t.team === 'p') { lv += m; pv += m; np++; } else lv += m * 0.25;
        }
        A.engine(Math.min(1.6, lv), np ? pv / np : 0);
        A.missile(game.missiles.length, Math.max(0, ...game.players.map((gp) => gp.charging ? gp.charge : 0)));
      } else { A.engine(0, 0); A.missile(0, 0); }
    }
    if (now - lastPush > 250 && (S.phase === 'play' || S.phase === 'intro')) { hud(); pushState(); }
  }
  requestAnimationFrame(frame);

  let perkCheckSoon = false;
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
        case 'boom': A.play(ev.boss ? 'bossdown' : 'boom'); hudDirty = true; if (ev.team === 'e') perkCheckSoon = true; break;
        case 'blast': A.play('blast'); hudDirty = true; break;
        case 'mine': A.play('mine'); hudDirty = true; break;
        case 'armed': A.play('armed'); break;
        case 'crate': A.play('crate'); break;
        case 'empty': A.play('empty'); break;
        case 'respawn': A.play('respawn'); hudDirty = true; break;
        case 'drop': A.play('drop'); break;
        case 'hurt': A.play(ev.boss ? 'bosshit' : 'hurt'); if (ev.boss) hudDirty = true; break;
        case 'wallhit': A.play('wallhit'); break;
        case 'charge': A.play('charge'); rumble(ev.p, 0.1, 0.3, 120); break;
        case 'chargeoff': A.play('chargeoff'); break;
        case 'nomissile': A.play('empty'); { const p = S.players[ev.p], o = p && online.get(p.pid); if (o) send(o.conn, { t: 'ev', k: 'nomissile' }); } break;
        case 'mlaunch': A.play('mlaunch'); rumble(ev.p, 0.9, 0.9, 380); hudDirty = true; break;
        case 'mboom': A.play('mboom'); S.players.forEach((p, k) => rumble(k, 0.7, 1, 500)); hudDirty = true; break;
        case 'wallbreak': A.play('crate'); break;
        case 'barrel': A.play('barrel'); S.players.forEach((p, k) => rumble(k, 0.5, 0.8, 300)); hudDirty = true; break;
        case 'ring': A.play('ring'); break;
        case 'shield': A.play('shieldbreak'); break;
        case 'guard': A.play('guard'); rumble(ev.p, 0.3, 0.6, 200); hudDirty = true; break;
        case 'guardend': A.play('guardend'); hudDirty = true; break;
        case 'noguard': A.play('empty'); { const p = S.players[ev.p], o = p && online.get(p.pid); if (o) send(o.conn, { t: 'ev', k: 'noguard' }); } break;
        case 'deflect': A.play('deflect'); rumble(ev.p, 0.2, 0.5, 80); break;
        case 'mega': {
          A.play('mega'); S.players.forEach((p, k) => rumble(k, 1, 1, 1200)); hudDirty = true;
          const a = S.players[ev.ps[0]], b = S.players[ev.ps[1]];
          if (a && b) toast(`💥 <b>TEAM-COMBO!</b> <b style="color:${pc(ev.ps[0])}">${esc(a.name)}</b> + <b style="color:${pc(ev.ps[1])}">${esc(b.name)}</b> – Mega-Explosion!`, 'perk');
          break;
        }
        case 'buffend': hudDirty = true; break;
        case 'pickup': {
          const P = E.PICKUPS[ev.kind], p = S.players[ev.p];
          if (ev.kind !== 'life') A.play('pickup');
          if (ev.kind === 'life') addLife('Extra gefunden!');
          if (p) toast(`${P.icon} <b style="color:${pc(ev.p)}">${esc(p.name)}</b>: ${esc(P.name)} – ${ev.full ? 'schon voll (max. ' + (ev.kind === 'missile' ? E.MISSILE_MAX : E.GUARD_MAX) + ')' : esc(P.desc)}`);
          checkPerks(); hudDirty = true; break;
        }
        case 'revive': {
          A.play('revive'); rumble(ev.p, 0.5, 0.8, 250);
          const a = S.players[ev.by], b = S.players[ev.p];
          if (a && b) toast(`⛑️ <b style="color:${pc(ev.by)}">${esc(a.name)}</b> hat <b style="color:${pc(ev.p)}">${esc(b.name)}</b> wiederbelebt!`);
          const o = b && online.get(b.pid); if (o) send(o.conn, { t: 'ev', k: 'revived' });
          checkPerks(); hudDirty = true; break;
        }
        case 'pdead': {
          A.play('pdead'); rumble(ev.p, 1, 1, 450);
          const p = S.players[ev.p], o = p && online.get(p.pid);
          if (o) send(o.conn, { t: 'ev', k: 'dead', by: ev.by });
          hudDirty = true; break;
        }
      }
    }
    if (perkCheckSoon) { perkCheckSoon = false; checkPerks(); }
    if (game && S.phase === 'play') { const left = game.tanks.filter((t) => t.alive && t.team === 'e').length; A.setIntense(left === 1 && game.enemyCount > 1); }
    if (hudDirty) { hud(); }
  }

  // ---------- PS5-/Xbox-Controller direkt am iPad/Mac (Gamepad API) ----------
  // Standard-Belegung: 0 ✕, 1 ○, 2 □, 3 △, 4 L1, 5 R1, 6 L2, 7 R2, 9 Options, 14 ◀, 15 ▶
  const pads = {};
  const padPid = (idx) => 'pad' + idx;
  const isPad = (p) => p && String(p.pid).startsWith('pad');
  function gpFor(i) {
    const p = S.players[i]; if (!isPad(p) || !navigator.getGamepads) return null;
    return navigator.getGamepads()[+String(p.pid).slice(3)] || null;
  }
  function rumble(i, strong, weak, ms) {
    try { const gp = gpFor(i), va = gp && gp.vibrationActuator; if (va && va.playEffect) va.playEffect('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: weak }).catch(() => {}); } catch (e) {}
  }
  function stick(x, y) {
    const m = Math.hypot(x, y), dz = 0.18;
    if (m < dz) return [0, 0, 0];
    const k = Math.min(1, (m - dz) / (1 - dz)) / m;
    return [x * k, y * k, Math.min(1, (m - dz) / (1 - dz))];
  }
  function padJoin(idx) {
    const pid = padPid(idx);
    // freien oder getrennten Platz übernehmen
    let i = S.players.findIndex((p) => !online.has(p.pid));
    if (i >= 0) S.players[i].pid = pid;
    else if (S.players.length < 2 && S.phase === 'lobby') { S.players.push({ pid, name: 'Spieler ' + (S.players.length + 1), stats: newStats(), perks: [] }); i = S.players.length - 1; }
    else return;
    online.set(pid, { conn: null, seen: Date.now(), pad: true });
    inputs[i].s = -1;
    A.play('join'); rumble(i, 0.4, 0.6, 180);
    if (S.paused && S.pauseWhy && S.players.every((p) => online.has(p.pid))) S.pauseWhy = '';
    renderAll();
  }
  function pollPads(now) {
    if (!navigator.getGamepads) return;
    let list; try { list = navigator.getGamepads(); } catch (e) { return; }
    for (const gp of list) {
      if (!gp || gp.connected === false) continue;
      const st = pads[gp.index] || (pads[gp.index] = { prev: [], nextFire: 0 });
      const pr = gp.buttons.map((b) => !!(b && (b.pressed || b.value > 0.5)));
      const old = st.prev; st.prev = pr;
      const btn = (b) => !!pr[b], down = (b) => pr[b] && !old[b];
      const pid = padPid(gp.index), i = pIdx(pid);
      if (i >= 0) {
        const o = online.get(pid);
        if (o) o.seen = Date.now();
        else { online.set(pid, { conn: null, seen: Date.now(), pad: true }); if (S.paused && S.pauseWhy && S.players.every((p) => online.has(p.pid))) S.pauseWhy = ''; renderAll(); }
      }
      const ph = S.phase;
      if (ph === 'splash') { if (down(0) || down(9)) $('btnEnter').click(); continue; }
      if (i < 0) { if (down(0) && (ph === 'lobby' || S.players.some((p) => !online.has(p.pid)))) padJoin(gp.index); continue; }
      if (ph === 'lobby') {
        { const ay = (gp.axes || [])[3] || 0; if (Math.abs(ay) > 0.25) $('lobby').scrollBy(0, ay * 18); } // rechter Stick scrollt
        if (down(9)) startCampaign(0);
        else if (down(2) && (loadSave() || {}).level > 0) handlePad(i, { t: 'start', from: 'save' });
        else if (down(14) || down(15)) {
          const ks = Object.keys(E.DIFF), k = ks.indexOf(S.diff);
          S.diff = ks[(k + (down(15) ? 1 : ks.length - 1)) % ks.length]; localStorage.setItem('bp_diff', S.diff); A.play('beep'); renderAll();
        } else if (down(12) || down(13)) cycleColor(i, down(12) ? -1 : 1);
        else if (down(3)) { S.ff = !S.ff; localStorage.setItem('bp_ff', S.ff ? '1' : '0'); A.play('beep'); renderAll(); }
        else if (down(1)) { S.players.splice(i, 1); online.delete(pid); renderAll(); }
        continue;
      }
      if (ph === 'over' || ph === 'victory') {
        if (down(0) || down(9)) startCampaign(0);
        else if (down(2) && ph === 'over' && S.diff === 'leicht') startCampaign(checkpointOf(S.level), true);
        else if (down(1)) toLobby();
        continue;
      }
      if (ph !== 'play' && ph !== 'intro') continue;
      if (ph === 'intro' && !S.ready && !S.paused && (down(0) || down(7) || down(5))) { goReady(); continue; }
      if (S.paused) {
        if (down(9) || down(0)) { S.paused = false; S.pauseWhy = ''; renderAll(); }
        else if (down(3)) { S.paused = false; startLevel(S.level); }
        else if (down(2)) toLobby();
        continue;
      }
      if (down(9)) { if (game) game.players.forEach((gp, k) => game.chargeMissile(k, false)); S.paused = true; S.pauseWhy = ''; A.play('beep'); renderAll(); continue; }
      if (!game || i >= game.players.length) continue;
      const ax = gp.axes || [];
      const [mx, my] = stick(ax[0] || 0, ax[1] || 0);
      const [rx, ry, rm] = stick(ax[2] || 0, ax[3] || 0);
      const aiming = rm > 0.3;
      inputs[i].aiming = aiming;
      // Stick-Rauschen glätten (das Nachziehen des Turms macht die Engine)
      const kf = 1 - Math.exp(-Math.min(0.1, (now - (st.lastT || now)) / 1000) / 0.045); st.lastT = now;
      if (aiming) { if (st.avx == null) { st.avx = rx; st.avy = ry; } else { st.avx += (rx - st.avx) * kf; st.avy += (ry - st.avy) * kf; } } else st.avx = st.avy = null;
      game.setInput(i, mx, my, aiming ? Math.atan2(st.avy, st.avx) : undefined);
      if (ph === 'play') {
        const fireBtn = btn(7) || btn(5);
        if (fireBtn && (!st.held || now >= st.nextFire)) { // drücken = Schuss, halten = Dauerfeuer
          if (game.fire(i)) rumble(i, 0.15, 0.35, 60);
          st.nextFire = now + 320;
        }
        st.held = fireBtn;
        if (down(6)) game.layMine(i);
        if (down(2)) game.activateGuard(i); // □ = Abwehrschild
        if (down(4)) game.chargeMissile(i, true); // L1 halten = Rakete laden
        else if (!pr[4] && old[4]) game.chargeMissile(i, false);
      }
    }
  }
  function handlePad(i, m) { // gleiche Wege wie das Handy
    const fake = { open: false };
    const pid = S.players[i].pid, o = online.get(pid);
    if (o) { o.conn = fake; handle(fake, m); o.conn = null; }
  }
  // Ton wieder freischalten, falls das iPad ihn unterbrochen hat (eine Berührung genügt)
  ['pointerdown', 'touchend', 'keydown'].forEach((ev) => addEventListener(ev, () => { try { A.init(); } catch (e) {} }, { passive: true }));
  addEventListener('visibilitychange', () => { if (!document.hidden) try { A.init(); } catch (e) {} });
  addEventListener('gamepadconnected', (e) => { if (S.phase === 'lobby') { toast(`🎮 Controller verbunden – <b>✕</b> drücken zum Mitspielen`); } });
  addEventListener('gamepaddisconnected', (e) => {
    const pid = padPid(e.gamepad.index); delete pads[e.gamepad.index];
    if (online.has(pid)) { online.delete(pid); lostPlayer(pid); }
  });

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
    addEventListener('keydown', (e) => { keys.add(e.key.toLowerCase()); if (e.key === ' ' && game) game.layMine(0); if (e.key === 'n' && game) game.tanks.forEach((t) => { if (t.team === 'e') game.kill(t); }); if (e.key === 'r' && !e.repeat && game) game.chargeMissile(0, true); if (e.key === 'q' && game) game.activateGuard(0); if (e.key === 'Enter') goReady(); });
    addEventListener('keyup', (e) => { keys.delete(e.key.toLowerCase()); if (e.key === 'r' && game) game.chargeMissile(0, false); });
    addEventListener('mousemove', (e) => { mouse = [e.clientX, e.clientY]; });
    addEventListener('mousedown', () => { if (game) game.fire(0); });
  }

  // ---------- Start ----------
  function drawSplashTank() {
    const c = $('splashTank').getContext('2d');
    const fake = { x: 0, y: 0, a: -0.35, ta: -0.6, color: pc(0), odo: 0 };
    const r = new TankRenderer(document.createElement('canvas'));
    r.ts = 150; r.time = 0;
    c.save(); c.translate(160, 115); c.translate(-0, -0);
    r.drawTank(c, fake, 1);
    c.restore();
  }
  drawSplashTank();
  $('roster').innerHTML = TYPE_ORDER.filter((t) => !E.TYPES[t].boss).map((t) => `<div class="rfoe">${tankIcon(E.TYPES[t].color, E.TYPES[t].accent, 34)}<div><b>${esc(E.TYPES[t].name)}</b><span>${esc(E.TYPES[t].desc)}</span></div></div>`).join('') + '<div class="rfoe"><span style="font-size:28px">👑</span><div><b>${WORLDS.length} Endbosse</b><span>am Ende jeder Welt</span></div></div>';
  $('btnEnter').onclick = () => {
    A.init(); BP.keepAwake();
    try { const de = document.documentElement; (de.requestFullscreen || de.webkitRequestFullscreen || (() => {})).call(de); } catch (e) {}
    S.phase = 'lobby'; showScreen('lobby'); A.music('menu');
    renderAll();
  };
  openRoom();
  window.__bp = { S, get game() { return game; }, startCampaign, startLevel, renderer };
})();
