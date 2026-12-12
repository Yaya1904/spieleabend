// Klickbait – Handy-Controller
(() => {
  const { OPT_COLORS, OPT_SHAPES, esc, thumb, fmtVal, sliderToVal, valToSlider } = KB;
  const $ = (id) => document.getElementById(id);
  const pid = localStorage.getItem('kb_pid') || KB.uid();
  localStorage.setItem('kb_pid', pid);
  let code = (new URLSearchParams(location.search).get('r') || localStorage.getItem('kb_code') || '').toUpperCase();
  let name = localStorage.getItem('kb_name') || localStorage.getItem('mq_name') || '';
  let peer = null, conn = null, S = null, wantConn = false, retryT = null, menuOpen = false;
  let L = { key: '', joker: false }; // lokale Eingaben zur aktuellen Frage
  let deadline = 0, total = 1;

  $('inpCode').value = code; $('inpName').value = name;
  function banner(msg, ms = 5000) { const b = $('banner'); b.textContent = msg; b.classList.remove('hidden'); setTimeout(() => b.classList.add('hidden'), ms); }
  function setConn(ok, txt) { $('conn').querySelector('.dot').className = 'dot ' + (ok ? 'on' : 'off'); $('connTxt').textContent = txt || (ok ? 'verbunden' : 'getrennt'); }

  // ---------- Verbindung ----------
  function connect() {
    wantConn = true; clearTimeout(retryT); setConn(false, 'verbinde …');
    if (!peer || peer.destroyed) {
      peer = new Peer(KB.peerOpts());
      peer.on('open', dial);
      peer.on('disconnected', () => { try { peer.reconnect(); } catch (e) {} });
      peer.on('error', (e) => { if (e.type === 'peer-unavailable') setConn(false, 'TV nicht gefunden'); retry(); });
    } else if (peer.open) dial();
    else if (peer.disconnected) { try { peer.reconnect(); } catch (e) { peer.destroy(); retry(); } }
  }
  function dial() {
    if (conn && conn.open) return;
    try { conn && conn.close(); } catch (e) {}
    conn = peer.connect(KB.PREFIX + code, { reliable: true });
    const c = conn;
    c.on('open', () => { if (c !== conn) return; setConn(true); c.send({ t: 'join', pid, name }); });
    c.on('data', onMsg);
    c.on('close', () => { if (c === conn) { setConn(false); retry(); } });
    c.on('error', () => { if (c === conn) retry(); });
    setTimeout(() => { if (c === conn && !c.open) retry(); }, 7000);
  }
  function retry() { if (!wantConn) return; clearTimeout(retryT); retryT = setTimeout(() => { if (!conn || !conn.open) connect(); }, 2000); }
  function send(m) { if (conn && conn.open) conn.send(m); else { banner('Keine Verbindung zum TV – verbinde neu …', 2500); connect(); } }
  setInterval(() => { if (conn && conn.open) conn.send({ t: 'ping' }); }, 3000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && wantConn && (!conn || !conn.open)) connect(); });

  function onMsg(m) {
    if (m.t === 'reject') { wantConn = false; banner(m.msg, 8000); showJoin(); return; }
    if (m.t === 'state') {
      const prev = S; S = m;
      if (S.q) { deadline = Date.now() + S.q.left; total = S.q.total || 1; }
      else if (S.pick) { deadline = Date.now() + S.pick.left; total = 30000; }
      else deadline = 0;
      if (prev && prev.phase !== S.phase && navigator.vibrate) navigator.vibrate(30);
      render();
    }
  }

  // ---------- Beitreten ----------
  function showJoin() { $('join').classList.remove('hidden'); $('main').classList.add('hidden'); }
  $('btnMenu').onclick = () => act('menu');
  $('btnJoin').onclick = () => {
    code = $('inpCode').value.trim().toUpperCase(); name = $('inpName').value.trim();
    if (!/^[A-Z]{4}$/.test(code)) return banner('Bitte den 4-stelligen Code vom Fernseher eingeben.');
    if (!name) return banner('Bitte einen Namen eingeben.');
    localStorage.setItem('kb_code', code); localStorage.setItem('kb_name', name);
    KB.keepAwake();
    $('join').classList.add('hidden'); $('main').classList.remove('hidden');
    $('main').innerHTML = '<div class="center grow"><div class="spinner"></div><p class="muted">Verbinde mit dem Fernseher …</p></div>';
    connect();
  };
  if (code && name) $('btnJoin').click();

  // ---------- Darstellung ----------
  let lastKey = '';
  const P = (i) => S.players[i];
  const nm = (i) => `<b style="color:${P(i).color}">${esc(P(i).name)}</b>`;
  function qKey() { return S.q && S.round ? `${S.round.num}-${S.round.id}:${S.round.qi}-${S.q.prompt.length}:${S.q.stage}` : ''; }
  function render() {
    if (!S) return;
    const s = S, me = s.players[s.me];
    document.body.style.setProperty('--me', me.color);
    const qk = qKey();
    if (qk && qk.replace(/:[^:]*$/, '') !== L.key.replace(/:[^:]*$/, '')) L = { key: qk, joker: false };
    else if (qk) L.key = qk;
    const strip = s.q ? { ...s, q: { ...s.q, left: 0, total: 0 } } : s.pick ? { ...s, pick: { ...s.pick, left: 0 } } : s;
    const key = JSON.stringify([strip, menuOpen, L]);
    if (key === lastKey) return;
    lastKey = key;
    $('btnMenu').classList.toggle('hidden', s.phase === 'lobby');
    const scores = `<div class="mini-scores">${s.players.map((p) => `<span style="--c:${p.color}"><i class="dot ${p.online ? 'on' : 'off'}"></i>${esc(p.name)} <b>${p.score}</b></span>`).join('')}</div>`;
    let h = '';
    switch (s.phase) {
      case 'lobby': h = lobbyHtml(); break;
      case 'intro': h = `${scores}<div class="center grow"><div class="big-ic">${s.round.icon}</div><div class="kicker">${s.round.id === 'finale' ? 'Finale' : 'Runde ' + s.round.num + ' von ' + (s.round.total - 1)}</div><h2>${esc(s.round.name)}</h2><p class="muted">${esc(s.round.desc)}</p><button class="btn wide" data-a="next">Los geht's ▶</button></div>`; break;
      case 'pick': h = scores + pickHtml(); break;
      case 'q': h = scores + questionHtml(); break;
      case 'reveal': h = scores + revealHtml(); break;
      case 'board': h = boardHtml(); break;
      case 'end': h = endHtml(); break;
    }
    if (s.paused && s.phase !== 'lobby') h = `<div class="paused-bar">⏸ Pause <button class="btn small" data-a="pause">Weiter</button></div>` + h;
    $('main').innerHTML = h;
    $('sheet').innerHTML = menuOpen && s.phase !== 'lobby' ? `<div class="sheet-bg" data-a="menu"></div><div class="sheet glass">
      <button class="btn secondary wide" data-a="pause">${s.paused ? '▶ Weiterspielen' : '⏸ Pause'}</button>
      ${['q', 'reveal', 'intro'].includes(s.phase) ? '<button class="btn secondary wide" data-a="skip">⏭ Frage überspringen</button>' : ''}
      ${s.round && s.round.id !== 'finale' && ['q', 'reveal', 'intro', 'board', 'pick'].includes(s.phase) ? '<button class="btn secondary wide" data-a="finale">🏁 Direkt ins Finale</button>' : ''}
      <button class="btn bad wide" data-a="end">Spiel beenden (zur Lobby)</button>
      <button class="btn wide" data-a="menu">Zurück</button></div>` : '';
    bind();
  }
  function seg(key, val, opts) { return `<div class="seg">${opts.map(([v, l]) => `<button class="${String(val) === String(v) ? 'on' : ''}" data-set="${key}" data-v="${v}">${l}</button>`).join('')}</div>`; }
  function lobbyHtml() {
    const st = S.settings;
    return `<div class="center"><h2>Hi ${nm(S.me)}!</h2>
      <div class="list">${S.players.map((p) => `<div class="lp" style="--c:${p.color}">${esc(p.name)}</div>`).join('')}</div>
      <div class="glass settings">
        <div class="set-row col"><span>Spiellänge</span>${seg('len', st.len, [['kurz', 'Kurz<small>25 Min.</small>'], ['mittel', 'Mittel<small>45 Min.</small>'], ['lang', 'Lang<small>1¼ Std.</small>'], ['marathon', 'Marathon<small>2 Std.</small>']])}</div>
        <div class="set-row"><span>🎧 Musikrunde</span>${seg('audio', st.audio ? 1 : 0, [[1, 'an'], [0, 'aus']])}</div>
        <div class="set-row"><span>⏩ Automatisch weiter</span>${seg('auto', st.auto ? 1 : 0, [[1, 'an'], [0, 'aus']])}</div>
        ${st.audio && !S.audioOk ? '<p class="muted small">Tipp: Für die Musikrunde einmal am iPad im kleinen Video auf ▶ tippen.</p>' : ''}
      </div>
      <button class="btn wide" data-a="start">Spiel starten</button></div>`;
  }
  function pickHtml() {
    const p = S.pick;
    if (p.chooser !== S.me && p.chooser !== null) return `<div class="center grow"><h2>${nm(p.chooser)} wählt die nächste Runde …</h2><div class="spinner"></div><p class="muted">Wer hinten liegt, darf aussuchen.</p></div>`;
    return `<div class="center"><h2>Du wählst die nächste Runde!</h2><p class="muted">Du liegst hinten – such dir was aus, das dir liegt 😉</p>
      <div class="pick-list">${p.opts.map((o) => `<button class="pick-btn glass" data-pick="${o.id}"><span class="pi">${o.icon}</span><span><b>${esc(o.name)}</b><small>${esc(o.desc)}</small></span></button>`).join('')}</div></div>`;
  }
  const jokerBtn = (q) => (q.joker && !q.done ? `<button class="joker ${L.joker ? 'on' : ''}" data-a="joker">🃏 ×2-Joker ${L.joker ? 'aktiv!' : 'einsetzen'} <small>(${P(S.me).jokers} übrig)</small></button>` : '');
  function optButtons(q, act = 'ans') {
    return `<div class="obtns n${q.opts.length}">${q.opts.map((o, k) => `<button class="obtn ${q.mine === k ? 'mine' : ''}" style="--oc:${o.color || OPT_COLORS[k]}" data-${act}="${k}" ${q.done ? 'disabled' : ''}>
      ${o.img ? `<img src="${thumb(o.img, 'mqdefault')}" alt="">` : ''}<span class="sh">${OPT_SHAPES[k]}</span><span class="ol">${esc(o.label)}${o.sub ? `<small>${esc(o.sub)}</small>` : ''}</span></button>`).join('')}</div>`;
  }
  const waiting = (txt) => `<div class="center grow"><div class="locked pop">✓</div><h2>${txt || 'Antwort gespeichert'}</h2><p class="muted">Warte auf die anderen …</p></div>`;
  function questionHtml() {
    const q = S.q;
    const head = `<div class="qhead"><span class="qnum">${S.round.icon} ${S.round.qi + 1}/${S.round.qn}</span><p class="qp">${esc(q.prompt)}</p></div>`;
    if (q.stage === 'load') return `${head}<div class="center grow"><div class="eq on">${'<i></i>'.repeat(7)}</div><p class="muted">Song wird geladen … gleich hören!</p></div>`;
    switch (q.kind) {
      case 'mc': case 'duel':
        if (q.done) return head + waiting();
        return `${head}${jokerBtn(q)}${optButtons(q)}${q.audio ? '<p class="muted small center-t">🎧 Hör auf den Fernseher!</p>' : ''}`;
      case 'slider': return head + (q.done ? waiting('Geschätzt: ' + fmtVal(q.mine, q.slider.unit)) : jokerBtn(q) + sliderHtml(q, 'ans'));
      case 'order': return head + (q.done ? waiting() : jokerBtn(q) + orderHtml(q));
      case 'mind': return mindHtml(q, head);
      case 'konter': return konterHtml(q, head);
      case 'buzz': return buzzHtml(q, head);
      case 'bet': return betHtml(q, head);
    }
    return head;
  }
  function sliderHtml(q, act, label) {
    const s = q.slider;
    if (L.sv === undefined) L.sv = s.start;
    return `<div class="slider-box glass">${label ? `<p class="muted">${label}</p>` : ''}<div class="sval" id="sval">${fmtVal(L.sv, s.unit)}</div>
      <input type="range" id="srange" min="0" max="1000" step="1" value="${valToSlider(L.sv, s)}">
      <div class="srow"><button class="btn secondary" data-step="-1">−</button><span class="muted small">${fmtVal(s.min, s.unit)} … ${fmtVal(s.max, s.unit)}</span><button class="btn secondary" data-step="1">+</button></div>
      <button class="btn wide" data-a="${act}-slider">Festlegen</button></div>`;
  }
  function orderHtml(q) {
    L.ord = L.ord || [];
    return `<p class="muted center-t">Tippe vom ältesten zum neuesten.</p><div class="ord">${q.items.map((o, k) => {
      const pos = L.ord.indexOf(k);
      return `<button class="ord-it ${pos >= 0 ? 'set' : ''}" style="--oc:${OPT_COLORS[k]}" data-ord="${k}"><img src="${thumb(o.img, 'mqdefault')}" alt=""><span class="ol">${esc(o.label)}<small>${esc(o.sub)}</small></span><span class="onum">${pos >= 0 ? pos + 1 : ''}</span></button>`;
    }).join('')}</div>
      <div class="srow"><button class="btn secondary" data-a="ord-reset">Zurücksetzen</button><button class="btn" data-a="ord-send" ${L.ord.length === 4 ? '' : 'disabled'}>Festlegen</button></div>`;
  }
  function mindHtml(q, head) {
    if (q.done) return head + waiting();
    const two = q.hot === null;
    const iAmHot = !two && q.hot === S.me;
    // Schritt 1: eigene Antwort (2 Spieler oder Hot Seat), Schritt 2: Tipp
    const needSelf = two || iAmHot, needGuess = two || !iAmHot;
    if (needSelf && L.self === undefined) return `${head}<p class="step">${two ? 'Schritt 1/2: ' : ''}Deine ehrliche Antwort</p>${optButtons(q, 'self')}`;
    if (needGuess && L.guess === undefined) return `${head}<p class="step">${two ? 'Schritt 2/2: ' : ''}Was wählt <b>${esc(q.partner)}</b>?</p>${optButtons(q, 'guess')}${two ? '<button class="btn small secondary" data-a="mind-back">← zurück</button>' : ''}`;
    return head + waiting();
  }
  function konterHtml(q, head) {
    const iEst = q.est === S.me;
    if (q.stage === 'est') {
      if (!iEst) return `${head}<div class="center grow"><h2>${nm(q.est)} schätzt …</h2><div class="spinner"></div><p class="muted">Gleich darfst du kontern: drüber oder drunter?</p></div>`;
      if (q.done) return head + waiting('Schätzung abgegeben');
      return head + sliderHtml(q, 'est', 'Deine Schätzung – die anderen kontern gleich!');
    }
    if (iEst) return `${head}<div class="center grow"><h2>Du hast ${esc(q.estVal)} gesagt</h2><p class="muted">Die anderen kontern …</p><div class="spinner"></div></div>`;
    if (q.done) return head + waiting();
    return `${head}<div class="center grow"><p>${nm(q.est)} sagt:</p><div class="sval">${esc(q.estVal)}</div><p class="muted">Ist es in Wahrheit mehr oder weniger?</p>
      <div class="ou"><button class="btn good" data-ou="over">⬆ Drüber</button><button class="btn bad" data-ou="under">⬇ Drunter</button></div></div>`;
  }
  function buzzHtml(q, head) {
    if (q.stage === 'buzz') {
      if (q.excluded) return `${head}<div class="center grow"><div class="locked bad-l">✗</div><h2>Daneben!</h2><p class="muted">Jetzt dürfen die anderen.</p></div>`;
      return `${head}<div class="center grow"><button class="buzzer" data-a="buzz"><span>BUZZ</span></button><p class="muted">Erkannt? Drück zuerst!</p></div>`;
    }
    if (q.buzzer === S.me) return `${head}<p class="step">Schnell – von wem ist es?</p>${optButtons(q)}`;
    return `${head}<div class="center grow"><h2>${nm(q.buzzer)} antwortet …</h2><div class="spinner"></div></div>`;
  }
  function betHtml(q, head) {
    if (q.stage === 'bet') {
      if (q.done) return `${head}<div class="center grow"><div class="locked pop">🎰</div><h2>Einsatz: ${q.bet}</h2><p class="muted">Gleich kommt die Frage …</p></div>`;
      if (L.bet === undefined) L.bet = Math.round(q.maxBet / 2);
      return `<div class="qhead"><span class="qnum">🎰 Finale ${S.round.qi + 1}/${S.round.qn}</span><p class="qp">Thema: ${esc(q.topic || '')}<br>Wie viel setzt du? (Du hast ${q.score} Punkte)</p></div>
        <div class="slider-box glass"><div class="sval" id="bval">${L.bet}</div>
        <input type="range" id="brange" min="0" max="${q.maxBet}" step="10" value="${L.bet}">
        <div class="srow">${[0, 0.25, 0.5, 1].map((f) => `<button class="btn small secondary" data-bq="${Math.round(q.maxBet * f)}">${f === 1 ? 'Alles!' : f === 0 ? '0' : f * 100 + ' %'}</button>`).join('')}</div>
        <button class="btn wide" data-a="bet">Einsatz setzen</button></div>`;
    }
    if (q.done) return head + waiting();
    return `${head}<p class="step">Einsatz: <b>${q.bet || 0}</b></p>${optButtons(q)}`;
  }
  function revealHtml() {
    const r = S.reveal, m = r.mine || { pts: 0 };
    const good = m.pts > 0;
    return `<div class="center grow">
      <div class="res-big ${good ? 'ok' : m.pts < 0 ? 'neg' : 'meh'} pop">${good ? '+' + m.pts : m.pts < 0 ? m.pts : '0'}</div>
      <p class="hint">${good ? (m.joker ? 'Joker! Doppelte Punkte 🃏' : r.kind === 'mind' ? 'Gedanken gelesen! 🔮' : 'Richtig!') : r.kind === 'mind' ? 'Leider verlesen …' : m.pts < 0 ? 'Autsch!' : 'Leider nicht'}</p>
      ${r.answer ? `<div class="glass sol"><small class="muted">Richtig</small><b>${esc(r.answer)}</b></div>` : ''}
      ${r.rid ? `<img class="rimg" src="${thumb(r.rid, 'mqdefault')}" alt="">` : ''}
      ${r.info ? `<p class="muted small">${esc(r.info)}</p>` : ''}
      <button class="btn wide" data-a="next">Weiter ▶</button></div>`;
  }
  function boardHtml() {
    const rows = [...S.players].sort((a, b) => b.score - a.score);
    return `<div class="center grow"><h2>Zwischenstand</h2><div class="list">${rows.map((p, k) => `<div class="lp row-b" style="--c:${p.color}"><span>${k + 1}. ${esc(p.name)}</span><b>${p.score}</b></div>`).join('')}</div>
      <button class="btn wide" data-a="next">Weiter ▶</button></div>`;
  }
  function endHtml() {
    const fmt = (ms) => (ms === null ? '–' : (ms / 1000).toFixed(1).replace('.', ',') + ' s');
    const rows = S.stats;
    return `<div class="center grow"><div class="trophy">🏆</div><h2>${rows[0].name === P(S.me).name ? 'Du hast gewonnen!' : esc(rows[0].name) + ' hat gewonnen!'}</h2>
      <div class="stat-cards">${rows.map((r) => `<div class="glass stat-card" style="--c:${r.color}"><div class="sc-head"><b style="color:${r.color}">${esc(r.name)}</b><span class="big">${r.score}</span></div>
        <div class="sc-grid"><span>Richtig</span><b>${r.correct}/${r.answered}</b><span>Schnellste Antwort</span><b>${fmt(r.fastest)}</b><span>Gedanken gelesen</span><b>${r.mind}</b><span>Beste Runde</span><b>${esc(r.best)}</b><span>Joker genutzt</span><b>${r.jokers}</b></div></div>`).join('')}</div>
      <button class="btn wide" data-a="again">Nochmal spielen</button><button class="btn secondary wide" data-a="end">Zurück zur Lobby</button></div>`;
  }

  // ---------- Eingaben ----------
  function bind() {
    const el = document.body;
    el.querySelectorAll('[data-a]').forEach((b) => (b.onclick = () => act(b.dataset.a)));
    el.querySelectorAll('[data-set]').forEach((b) => (b.onclick = () => { const v = b.dataset.v; send({ t: 'set', key: b.dataset.set, val: b.dataset.set === 'len' ? v : v === '1' }); }));
    el.querySelectorAll('[data-pick]').forEach((b) => (b.onclick = () => send({ t: 'pick', id: b.dataset.pick })));
    el.querySelectorAll('[data-ans]').forEach((b) => (b.onclick = () => { send({ t: 'ans', v: +b.dataset.ans, joker: L.joker }); tap(); }));
    el.querySelectorAll('[data-self]').forEach((b) => (b.onclick = () => { L.self = +b.dataset.self; afterMind(); }));
    el.querySelectorAll('[data-guess]').forEach((b) => (b.onclick = () => { L.guess = +b.dataset.guess; afterMind(); }));
    el.querySelectorAll('[data-ou]').forEach((b) => (b.onclick = () => { send({ t: 'ans', v: b.dataset.ou }); tap(); }));
    el.querySelectorAll('[data-ord]').forEach((b) => (b.onclick = () => { const k = +b.dataset.ord; L.ord = L.ord || []; const p = L.ord.indexOf(k); if (p >= 0) L.ord.splice(p, 1); else if (L.ord.length < 4) L.ord.push(k); lastKey = ''; render(); }));
    el.querySelectorAll('[data-bq]').forEach((b) => (b.onclick = () => { L.bet = +b.dataset.bq; lastKey = ''; render(); }));
    const r = $('srange');
    if (r && S.q) {
      const s = S.q.slider;
      r.oninput = () => { L.sv = sliderToVal(+r.value, s); $('sval').textContent = fmtVal(L.sv, s.unit); };
      el.querySelectorAll('[data-step]').forEach((b) => (b.onclick = () => {
        const d = +b.dataset.step;
        if (s.unit === 'year' || s.unit === 'num' && s.max < 100) L.sv = Math.max(s.min, Math.min(s.max, L.sv + d));
        else L.sv = sliderToVal(Math.max(0, Math.min(1000, valToSlider(L.sv, s) + d * 8)), s);
        if (s.unit === 'num' && s.max >= 100) L.sv = Math.max(s.min, Math.min(s.max, Math.round(L.sv * (1 + d * 0.05)) + d));
        r.value = valToSlider(L.sv, s); $('sval').textContent = fmtVal(L.sv, s.unit);
      }));
    }
    const br = $('brange');
    if (br) br.oninput = () => { L.bet = +br.value; $('bval').textContent = L.bet; };
  }
  function tap() { if (navigator.vibrate) navigator.vibrate(20); }
  function afterMind() {
    const q = S.q, two = q.hot === null, iAmHot = !two && q.hot === S.me;
    const needSelf = two || iAmHot, needGuess = two || !iAmHot;
    if ((!needSelf || L.self !== undefined) && (!needGuess || L.guess !== undefined)) { send({ t: 'ans', v: { self: needSelf ? L.self : 0, guess: needGuess ? L.guess : null } }); tap(); }
    lastKey = ''; render();
  }
  function act(a) {
    switch (a) {
      case 'menu': menuOpen = !menuOpen; lastKey = ''; render(); break;
      case 'joker': L.joker = !L.joker; lastKey = ''; render(); break;
      case 'ans-slider': send({ t: 'ans', v: L.sv, joker: L.joker }); tap(); break;
      case 'est-slider': send({ t: 'ans', v: L.sv }); tap(); break;
      case 'ord-reset': L.ord = []; lastKey = ''; render(); break;
      case 'ord-send': if (L.ord && L.ord.length === 4) { send({ t: 'ans', v: L.ord, joker: L.joker }); tap(); } break;
      case 'mind-back': delete L.self; lastKey = ''; render(); break;
      case 'buzz': send({ t: 'buzz' }); tap(); document.querySelector('.buzzer')?.classList.add('pressed'); break;
      case 'bet': send({ t: 'ans', v: L.bet }); tap(); break;
      case 'skip': case 'end': case 'pause': case 'finale': menuOpen = false; lastKey = ''; send({ t: a }); render(); break;
      default: send({ t: a });
    }
  }

  // Timer-Balken
  function frame() {
    requestAnimationFrame(frame);
    const t = $('ptimer'), show = S && (S.phase === 'q' || S.phase === 'pick') && deadline && !S.paused && !(S.q && S.q.stage === 'load');
    t.classList.toggle('hidden', !show);
    if (show) { const f = Math.max(0, Math.min(1, (deadline - Date.now()) / total)); t.firstElementChild.style.transform = `scaleX(${f})`; t.classList.toggle('warn', f < 0.25); }
  }
  requestAnimationFrame(frame);
})();
