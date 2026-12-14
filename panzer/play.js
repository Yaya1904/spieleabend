// Blechpanzer – Handy als Controller (Twin-Stick)
(() => {
  const { esc } = BP;
  const $ = (id) => document.getElementById(id);
  const pid = localStorage.getItem('bp_pid') || BP.uid();
  localStorage.setItem('bp_pid', pid);
  let code = (new URLSearchParams(location.search).get('r') || localStorage.getItem('bp_code') || '').toUpperCase();
  let name = localStorage.getItem('bp_name') || localStorage.getItem('mq_name') || '';
  let peer = null, conn = null, S = null, wantConn = false, retryT = null, me = { idx: 0, color: '#2f6fe4' };
  // Schuss-Modus: release = beim Loslassen, auto = Dauerfeuer beim Ziehen, tap = Ziehen zielt nur, Tippen schießt
  let fireMode = localStorage.getItem('bp_fire') || 'release';
  const FIRE_MODES = { release: ['Loslassen', 'zielen · loslassen = Schuss'], auto: ['Dauerfeuer', 'weit ziehen = Dauerfeuer'], tap: ['Tippen', 'ziehen = zielen · tippen = Schuss'] };
  function setFireMode(m) { fireMode = m; localStorage.setItem('bp_fire', m); document.querySelector('.zone-label.r').textContent = FIRE_MODES[m][1]; lastMenu = ''; render(); }

  $('inpCode').value = code; $('inpName').value = name;
  let bannerT = null;
  function banner(msg, ms = 4000) {
    const b = $('banner'); b.textContent = msg; b.classList.remove('hidden');
    clearTimeout(bannerT); bannerT = setTimeout(() => b.classList.add('hidden'), ms);
  }

  // ---------- Verbindung ----------
  function connect() {
    wantConn = true; clearTimeout(retryT);
    if (!peer || peer.destroyed) {
      peer = new Peer(BP.peerOpts());
      peer.on('open', dial);
      peer.on('disconnected', () => { try { peer.reconnect(); } catch (e) {} });
      peer.on('error', (e) => { if (e.type === 'peer-unavailable') banner('TV nicht gefunden – stimmt der Code?'); retry(); });
    } else if (peer.open) dial();
    else if (peer.disconnected) { try { peer.reconnect(); } catch (e) { peer.destroy(); retry(); } }
  }
  function dial() {
    if (conn && conn.open) return;
    try { conn && conn.close(); } catch (e) {}
    // ungeordneter Kanal: kein Stau, wenn ein Paket nachgeschickt werden muss
    conn = peer.connect(BP.PREFIX + code, { reliable: false, serialization: 'json' });
    const c = conn;
    c.on('open', () => { if (c !== conn) return; c.send({ t: 'join', pid, name }); });
    c.on('data', onMsg);
    c.on('close', () => { if (c === conn) { setStatus(false); retry(); } });
    c.on('error', () => { if (c === conn) retry(); });
    setTimeout(() => { if (c === conn && !c.open) retry(); }, 7000);
  }
  function retry() {
    if (!wantConn) return;
    clearTimeout(retryT);
    retryT = setTimeout(() => { if (!conn || !conn.open) connect(); }, 1500);
  }
  function send(m) { if (conn && conn.open) { try { conn.send(m); } catch (e) {} } else if (wantConn) connect(); }
  setInterval(() => { if (conn && conn.open) conn.send({ t: 'ping' }); }, 2000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && wantConn && (!conn || !conn.open)) connect();
  });
  let online = false;
  function setStatus(ok) { online = ok; renderPadInfo(); }

  function onMsg(m) {
    if (m.t === 'reject') { wantConn = false; banner(m.msg, 8000); show('join'); return; }
    if (m.t === 'hello') { me = { idx: m.idx, color: m.color }; document.body.style.setProperty('--me', m.color); setStatus(true); return; }
    if (m.t === 'st') { S = m; setStatus(true); render(); return; }
    if (m.t === 'ev' && m.k === 'perk') { flash(`${m.icon} Abzeichen: ${m.name}<small>${m.desc}</small>`, 'perk'); try { navigator.vibrate && navigator.vibrate([30, 30, 30]); } catch (e) {} return; }
    if (m.t === 'ev' && m.k === 'nomissile') { flash('🚀 Keine Rakete – jede Welt gibt eine, sonst einsammeln', 'bad'); return; }
    if (m.t === 'ev' && m.k === 'noguard') { flash('🛡️ Kein Abwehrschild – als Extra einsammeln', 'bad'); return; }
    if (m.t === 'ev' && m.k === 'revived') { flash('⛑️ Wiederbelebt!', 'good'); return; }
    if (m.t === 'ev' && m.k === 'dead') {
      const txt = m.by === 'mate' ? 'Vom Partner erwischt! 😅' : m.by === 'self' ? 'Eigener Abpraller … 🙈' : m.by === 'mine' ? 'Auf eine Mine gefahren!' : m.by === 'barrel' ? 'Fass explodiert! 🛢️' : 'Abgeschossen!';
      flash(txt + (S && S.mate && !S.mate.down ? '<small>Dein Partner kann dich am Wrack wiederbeleben</small>' : ''));
      try { navigator.vibrate && navigator.vibrate([80, 40, 120]); } catch (e) {}
    }
  }

  function flash(html, cls) {
    const h = $('hit'); h.innerHTML = html; h.className = 'hit ' + (cls || ''); void h.offsetWidth; h.classList.add('go');
    clearTimeout(flash.t); flash.t = setTimeout(() => h.classList.add('hidden'), 2200);
  }
  // ---------- Ansichten ----------
  function show(v) {
    $('join').classList.toggle('hidden', v !== 'join');
    $('menu').classList.toggle('hidden', v !== 'menu');
    $('pad').classList.toggle('hidden', v !== 'pad');
    document.body.classList.toggle('padmode', v === 'pad');
    if (v !== 'pad') releaseAll();
  }
  let lastMenu = '';
  function render() {
    if (!S) return;
    const padPhases = ['intro', 'play', 'clear', 'fail'];
    if (padPhases.includes(S.phase) && !S.paused) { show('pad'); renderPadInfo(); return; }
    show('menu');
    const key = JSON.stringify([S.phase, S.paused, S.why, S.diff, S.ff, S.music, S.sfx, S.names, S.save, S.cp, S.level, me.idx]);
    if (key === lastMenu) return;
    lastMenu = key;
    let h = `<header class="ph-top"><div class="row-l"><a class="back-link inline" href="../">←</a><div class="bp-logo">Blechpanzer</div></div><div class="me-tag">P${me.idx + 1}</div></header>`;
    const fm = `<div class="lbl">Schießen (nur auf deinem Handy)</div><div class="segs">${Object.entries(FIRE_MODES).map(([k, v]) => `<button class="seg ${fireMode === k ? 'on' : ''}" data-fire="${k}">${v[0]}</button>`).join('')}</div><p class="muted small">${FIRE_MODES[fireMode][1]}</p>`;
    const snd = `<div class="lbl">Ton am Fernseher</div><div class="segs"><button class="seg ${S.music ? 'on' : ''}" data-set="music" data-v="${S.music ? 0 : 1}">🎵 Musik ${S.music ? 'an' : 'aus'}</button><button class="seg ${S.sfx ? 'on' : ''}" data-set="sfx" data-v="${S.sfx ? 0 : 1}">💥 Effekte ${S.sfx ? 'an' : 'aus'}</button></div>`;
    const players = `<div class="crew">${[0, 1].map((i) => `<div class="crew-p ${S.names[i] ? 'on' : ''}" style="--pc:${i === me.idx ? S.color : (S.mateColor || '#888')}"><span class="dot2"></span>${S.names[i] ? esc(S.names[i]) + (i === me.idx ? ' (du)' : '') : 'frei'}</div>`).join('')}</div>`;
    if (S.paused) {
      h += `<div class="glass panel"><h2>Pause</h2>${S.why ? `<p class="muted">${esc(S.why)}</p>` : ''}
        ${fm}${snd}
        <button class="btn bp-btn wide" data-a="pause">▶ Weiter</button>
        <button class="btn secondary wide" data-a="restart">↺ Mission neu starten</button>
        <button class="btn secondary wide" data-a="lobby">Spiel beenden</button></div>`;
    } else if (S.phase === 'lobby') {
      const d = ['leicht', 'normal', 'schwer'].map((k) => `<button class="seg ${S.diff === k ? 'on' : ''}" data-set="diff" data-v="${k}">${BP.DIFF_NAMES[k]}</button>`).join('');
      h += `<div class="glass panel">
        <h2>Besatzung</h2>${players}
        <div class="lbl">Deine Panzerfarbe</div><div class="swatches">${(S.colors || []).map((c) => `<button class="sw ${c === S.color ? 'on' : ''} ${c === S.mateColor ? 'taken' : ''}" style="background:${c}" data-set="color" data-v="${c}"></button>`).join('')}</div>
        <div class="lbl">Schwierigkeit</div><div class="segs">${d}</div>
        <div class="lbl">Eigenbeschuss (Partner &amp; eigene Abpraller)</div>
        <div class="segs"><button class="seg ${S.ff ? 'on' : ''}" data-set="ff" data-v="1">an</button><button class="seg ${!S.ff ? 'on' : ''}" data-set="ff" data-v="0">aus</button></div>
        ${fm}${snd}
        ${S.save > 1 ? `<button class="btn bp-btn wide" data-a="startSave">▶ Weiterspielen ab Mission ${S.save}</button><button class="btn secondary wide" data-a="start">Neues Spiel ab Mission 1</button>` : `<button class="btn bp-btn wide" data-a="start">▶ Spiel starten</button>`}
        <p class="muted small">Tipp: Handy quer halten. Linker Daumen fährt, rechter Daumen zielt – loslassen oder kurz tippen schießt. Zum Abbrechen den Daumen zurück in die Mitte ziehen. 🚀-Knopf 2 Sekunden halten = Rakete (fliegt durch Wände).</p>
      </div>`;
    } else if (S.phase === 'over') {
      h += `<div class="glass panel"><h2>Game Over</h2><p class="muted">Erreicht: Mission ${S.level}</p>
        ${S.cp ? `<button class="btn bp-btn wide" data-a="continue">▶ Ab Mission ${S.cp} weiter</button>` : '<p class="muted">Alle Leben weg – es geht von vorn los!</p>'}
        <button class="btn secondary wide" data-a="start">Neues Spiel ab Mission 1</button>
        <button class="btn secondary wide" data-a="lobby">Zur Lobby</button></div>`;
    } else if (S.phase === 'victory') {
      h += `<div class="glass panel"><h2>🏆 Geschafft!</h2><p class="muted">Alle Missionen erledigt – die Statistik steht am Fernseher.</p>
        <button class="btn bp-btn wide" data-a="start">Nochmal spielen</button>
        <button class="btn secondary wide" data-a="lobby">Zur Lobby</button></div>`;
    } else {
      h += `<div class="glass panel"><p class="muted">Warte auf den Fernseher …</p></div>`;
    }
    const el = $('menu');
    el.innerHTML = h;
    el.querySelectorAll('[data-set]').forEach((b) => b.onclick = () => send({ t: 'set', key: b.dataset.set, val: ['ff', 'music', 'sfx'].includes(b.dataset.set) ? b.dataset.v === '1' : b.dataset.v }));
    el.querySelectorAll('[data-fire]').forEach((b) => b.onclick = () => setFireMode(b.dataset.fire));
    el.querySelectorAll('[data-a]').forEach((b) => b.onclick = () => {
      const a = b.dataset.a;
      if (a === 'startSave') send({ t: 'start', from: 'save' });
      else send({ t: a });
    });
  }
  let lastInfo = '';
  function renderPadInfo() {
    if (!S) return;
    const m = S.me || { bullets: 5, mines: 2, alive: true };
    const hearts = '<span class="heart">' + '♥'.repeat(Math.max(0, S.lives)) + '</span><span class="heart off">' + '♥'.repeat(Math.max(0, (S.maxLives || 5) - S.lives)) + '</span>';
    const info = `<span class="me-tag">P${me.idx + 1}</span> Mission ${S.level}/${S.total} <span class="sep">·</span> ${hearts} <span class="sep">·</span> Gegner ${S.enemies}/${S.etotal} <span class="sep">·</span> ${S.kills} ✕${online ? '' : ' <span class="off">· getrennt</span>'}`;
    let msg = '';
    $('btnGo').classList.toggle('hidden', !(S.phase === 'intro' && !S.ready && !S.paused));
    if (S.phase === 'intro') msg = S.ready ? 'Gleich geht’s los …' : '';
    else if (S.phase === 'clear') msg = 'Mission geschafft! 🎉';
    else if (S.phase === 'fail') msg = 'Mission gescheitert';
    else if (S.inGame === false) msg = 'Du steigst in der nächsten Mission ein';
    else if (S.phase === 'play' && !m.alive) msg = m.revive ? '⛑️ Wiederbelebung ' + m.revive + ' %' : m.respawn ? 'Zerstört – zurück in ' + m.respawn + ' s' : 'Zerstört – dein Partner kann dich am Wrack wiederbeleben';
    else if (S.phase === 'play' && S.mate && S.mate.down) msg = '⛑️ ' + esc(S.mate.name) + ' wiederbeleben: zum Wrack fahren!' + (S.mate.revive ? ' ' + S.mate.revive + ' %' : '');
    const ammo = Array.from({ length: m.maxB || 5 }, (_, k) => `<i class="${k < m.bullets ? 'on' : ''}"></i>`).join('');
    const ICON = { rapid: '⚡', rubber: '🎾', turbo: '💨' };
    const buffs = (m.shield ? '<span>🔰</span>' : '') + (m.buffs || []).map(([k, t]) => `<span>${ICON[k] || ''}<small>${t}</small></span>`).join('') + (S.perks || []).map((ic) => `<span class="pk">${ic}</span>`).join('');
    const key = info + msg + ammo + m.mines + buffs + '|' + S.missiles + '|' + S.charge + '|' + S.guards + '|' + S.guard;
    $('rocketN').textContent = S.missiles || 0;
    $('btnRocket').classList.toggle('empty', !S.missiles);
    $('rocketRing').style.setProperty('--ch', (S.charge || 0) + '%');
    $('guardN').textContent = S.guard ? S.guard + ' s' : (S.guards || 0);
    $('btnGuard').classList.toggle('empty', !S.guards && !S.guard);
    $('btnGuard').classList.toggle('active', !!S.guard);
    if (key === lastInfo) return;
    lastInfo = key;
    $('padInfo').innerHTML = info;
    $('ammo').innerHTML = ammo;
    $('buffs').innerHTML = buffs;
    $('mineN').textContent = m.mines;
    $('btnMine').classList.toggle('empty', !m.mines);
    const pm = $('padMsg'); pm.textContent = msg; pm.classList.toggle('hidden', !msg);
  }

  // ---------- Twin-Stick ----------
  const R = 64, DZ = 14;
  let mv = null, am = null, seq = 0, lastSend = 0, sendT = null, aim = null;
  const input = { mx: 0, my: 0, ai: false };
  function sendInput() {
    const now = performance.now();
    if (now - lastSend < 30) { if (!sendT) sendT = setTimeout(() => { sendT = null; sendInput(); }, 30 - (now - lastSend)); return; }
    lastSend = now;
    send({ t: 'in', s: ++seq, mx: +input.mx.toFixed(3), my: +input.my.toFixed(3), a: aim === null ? undefined : +aim.toFixed(4), ai: input.ai });
  }
  function placeStick(el, x, y) { el.style.left = x + 'px'; el.style.top = y + 'px'; el.classList.remove('hidden'); }
  function knob(el, dx, dy) { el.querySelector('.knob').style.transform = `translate(${dx}px, ${dy}px)`; }
  const pad = $('pad');
  function onStart(e) {
    for (const t of e.changedTouches) {
      if (t.target.closest && t.target.closest('.pad-btn')) continue;
      const left = t.clientX < innerWidth / 2;
      if (left && !mv) { mv = { id: t.identifier, ox: t.clientX, oy: t.clientY }; placeStick($('stickL'), t.clientX, t.clientY); knob($('stickL'), 0, 0); }
      else if (!left && !am) { am = { id: t.identifier, ox: t.clientX, oy: t.clientY, moved: false, d: 0, ang: aim, t0: performance.now() }; placeStick($('stickR'), t.clientX, t.clientY); knob($('stickR'), 0, 0); $('stickR').classList.remove('cancel'); }
    }
    e.preventDefault();
  }
  function onMove(e) {
    for (const t of e.changedTouches) {
      if (mv && t.identifier === mv.id) {
        let dx = t.clientX - mv.ox, dy = t.clientY - mv.oy;
        const d = Math.hypot(dx, dy);
        if (d > R) { // Stick wandert mit, damit er nie „anschlägt“
          mv.ox += dx / d * (d - R); mv.oy += dy / d * (d - R);
          placeStick($('stickL'), mv.ox, mv.oy);
          dx = t.clientX - mv.ox; dy = t.clientY - mv.oy;
        }
        const m = Math.min(1, Math.hypot(dx, dy) / R);
        const dd = Math.hypot(dx, dy) || 1;
        const k = Math.hypot(dx, dy) < 6 ? 0 : m;
        input.mx = dx / dd * k; input.my = dy / dd * k;
        knob($('stickL'), dx, dy);
        sendInput();
      } else if (am && t.identifier === am.id) {
        const dx = t.clientX - am.ox, dy = t.clientY - am.oy, d = Math.hypot(dx, dy);
        am.d = d;
        const kd = Math.min(d, R);
        knob($('stickR'), dx / (d || 1) * kd, dy / (d || 1) * kd);
        if (d > DZ) {
          am.moved = true; am.ang = Math.atan2(dy, dx); aim = am.ang; input.ai = true;
          $('stickR').classList.remove('cancel');
          sendInput();
          if (fireMode === 'auto' && d > R * 0.55 && !am.auto) { fire(aim); am.auto = setInterval(() => { if (am && am.d > R * 0.55) fire(aim); }, 320); }
        } else if (am.moved) $('stickR').classList.add('cancel');
      }
    }
    e.preventDefault();
  }
  function onEnd(e) {
    for (const t of e.changedTouches) {
      if (mv && t.identifier === mv.id) { mv = null; input.mx = input.my = 0; $('stickL').classList.add('hidden'); sendInput(); }
      else if (am && t.identifier === am.id) {
        const a = am; am = null; input.ai = false; $('stickR').classList.add('hidden');
        if (a.auto) clearInterval(a.auto);
        if (e.type !== 'touchcancel') {
          if (!a.moved) fire(aim); // kurz tippen = Schuss in aktuelle Richtung
          else if (fireMode === 'release' && a.d > DZ) fire(a.ang);
          // sonst: zurück in die Mitte gezogen = abbrechen
        }
        sendInput();
      }
    }
    e.preventDefault();
  }
  function fire(a) {
    send({ t: 'fire', a: a === null ? undefined : a });
    try { navigator.vibrate && navigator.vibrate(12); } catch (e) {}
    const el = $('ammo'); el.classList.remove('shot'); void el.offsetWidth; el.classList.add('shot');
  }
  function releaseAll() {
    if (am && am.auto) clearInterval(am.auto);
    if (mv || am) { mv = am = null; input.mx = input.my = 0; input.ai = false; $('stickL').classList.add('hidden'); $('stickR').classList.add('hidden'); sendInput(); }
  }
  pad.addEventListener('touchstart', onStart, { passive: false });
  pad.addEventListener('touchmove', onMove, { passive: false });
  pad.addEventListener('touchend', onEnd, { passive: false });
  pad.addEventListener('touchcancel', onEnd, { passive: false });
  const tapBtn = (el, fn) => {
    el.addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); el.classList.add('down'); fn(); }, { passive: false });
    el.addEventListener('touchend', (e) => { e.preventDefault(); el.classList.remove('down'); }, { passive: false });
    el.addEventListener('click', (e) => { if (!('ontouchstart' in window)) fn(); });
  };
  tapBtn($('btnMine'), () => { send({ t: 'mine' }); try { navigator.vibrate && navigator.vibrate(20); } catch (e) {} });
  tapBtn($('btnPause'), () => send({ t: 'pause' }));
  tapBtn($('btnGo'), () => { send({ t: 'go' }); $('btnGo').classList.add('hidden'); try { navigator.vibrate && navigator.vibrate(30); } catch (e) {} });
  tapBtn($('btnGuard'), () => { send({ t: 'guard' }); try { navigator.vibrate && navigator.vibrate(20); } catch (e) {} });
  // Rakete: halten zum Laden, loslassen bricht ab
  (() => {
    const el = $('btnRocket');
    const on = (e) => { e.preventDefault(); e.stopPropagation(); el.classList.add('down'); send({ t: 'charge', on: true }); try { navigator.vibrate && navigator.vibrate(15); } catch (x) {} };
    const off = (e) => { e.preventDefault(); el.classList.remove('down'); send({ t: 'charge', on: false }); };
    el.addEventListener('touchstart', on, { passive: false });
    el.addEventListener('touchend', off, { passive: false });
    el.addEventListener('touchcancel', off, { passive: false });
    if (!('ontouchstart' in window)) { el.addEventListener('mousedown', on); el.addEventListener('mouseup', off); el.addEventListener('mouseleave', (e) => { if (el.classList.contains('down')) off(e); }); }
  })();
  // Maus (zum Testen am Rechner)
  if (!('ontouchstart' in window)) {
    const fakeT = (e, id) => ({ changedTouches: [{ identifier: id, clientX: e.clientX, clientY: e.clientY, target: e.target }], type: e.type === 'mouseup' ? 'touchend' : e.type, preventDefault() {} });
    let down = false;
    pad.addEventListener('mousedown', (e) => { if (e.target.closest('.pad-btn')) return; down = true; onStart(fakeT(e, 1)); });
    addEventListener('mousemove', (e) => { if (down) onMove(fakeT(e, 1)); });
    addEventListener('mouseup', (e) => { if (down) { down = false; onEnd(fakeT(e, 1)); } });
  }
  document.addEventListener('gesturestart', (e) => e.preventDefault());

  // ---------- Beitreten ----------
  $('btnJoin').onclick = () => {
    code = $('inpCode').value.trim().toUpperCase();
    name = $('inpName').value.trim() || 'Spieler';
    if (code.length !== 4) return banner('Bitte den 4-stelligen Code vom Fernseher eingeben.');
    localStorage.setItem('bp_code', code); localStorage.setItem('bp_name', name);
    BP.keepAwake();
    show('menu');
    $('menu').innerHTML = '<div class="glass panel"><p class="muted">Verbinde mit dem Fernseher …</p></div>';
    connect();
  };
  // Direkt aus dem QR-Code mit bekanntem Namen: automatisch verbinden
  if (code && name && new URLSearchParams(location.search).get('r')) $('btnJoin').click();
  document.querySelector('.zone-label.r').textContent = FIRE_MODES[fireMode][1];
  window.__pad = { get S() { return S; }, send, fire };
})();
