// Rückblick – Handy-Controller
(() => {
  const { esc, fmtDay, daysTxt, MONATE, MON3, DAYS } = RB;
  const $ = (id) => document.getElementById(id);
  const pid = localStorage.getItem('rb_pid') || RB.uid();
  localStorage.setItem('rb_pid', pid);
  let code = (new URLSearchParams(location.search).get('r') || localStorage.getItem('rb_code') || '').toUpperCase();
  let name = localStorage.getItem('rb_name') || localStorage.getItem('ai_name') || localStorage.getItem('mq_name') || '';
  let peer = null, conn = null, S = null, wantConn = false, retryT = null, clockOff = 0;
  let L = { key: '' }; // lokale Auswahl zur aktuellen Runde
  let sheet = null; // 'menu' | 'own'
  let O = { m: null, day: null, text: '' }; // neuer eigener Moment
  let A = { m: null, day: null, text: '', closed: false }; // Einzelfrage: richtiges Datum

  $('inpCode').value = code; $('inpName').value = name;
  function banner(msg, ms = 5000) { const b = $('banner'); b.textContent = msg; b.classList.remove('hidden'); setTimeout(() => b.classList.add('hidden'), ms); }
  function setConn(ok, txt) { $('conn').querySelector('.dot').className = 'dot ' + (ok ? 'on' : 'off'); $('connTxt').textContent = txt || (ok ? 'verbunden' : 'getrennt'); }

  // ---------- Verbindung ----------
  function connect() {
    wantConn = true; clearTimeout(retryT); setConn(false, 'verbinde …');
    if (!peer || peer.destroyed) {
      peer = new Peer(RB.peerOpts());
      peer.on('open', dial);
      peer.on('disconnected', () => { try { peer.reconnect(); } catch (e) {} });
      peer.on('error', (e) => { if (conn && conn.open) return; if (e.type === 'peer-unavailable') setConn(false, S ? 'TV kurz weg …' : 'TV nicht gefunden'); retry(); }); // alte Fehler (z. B. falscher Code vorher) ignorieren
    } else if (peer.open) dial();
    else if (peer.disconnected) { try { peer.reconnect(); } catch (e) { peer.destroy(); retry(); } }
  }
  function dial() {
    if (conn && conn.open) return;
    try { conn && conn.close(); } catch (e) {}
    conn = peer.connect(RB.PREFIX + code, { reliable: true });
    const c = conn;
    c.on('open', () => { if (c !== conn) return; lastIn = Date.now(); setConn(true); c.send({ t: 'join', pid, name }); });
    c.on('data', onMsg);
    c.on('close', () => { if (c === conn) { setConn(false); retry(); } });
    c.on('error', () => { if (c === conn) retry(); });
    setTimeout(() => { if (c === conn && !c.open) retry(); }, 7000);
  }
  function retry() { if (!wantConn) return; clearTimeout(retryT); retryT = setTimeout(() => { if (!conn || !conn.open) connect(); }, 2000); }
  function send(m) { if (conn && conn.open) conn.send(m); else { banner('Keine Verbindung zum TV – verbinde neu …', 2500); connect(); } }
  // Lebenszeichen: Kommt vom Fernseher länger nichts zurück (z. B. nach dem Entsperren), neu verbinden
  let lastIn = Date.now();
  setInterval(() => {
    if (!wantConn) return;
    if (conn && conn.open) { try { conn.send({ t: 'ping' }); } catch (e) {} if (Date.now() - lastIn > 10000) { lastIn = Date.now(); try { conn.close(); } catch (e) {} conn = null; setConn(false, 'verbinde neu …'); connect(); } }
  }, 3000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && wantConn && (!conn || !conn.open)) connect(); });

  function onMsg(m) {
    lastIn = Date.now();
    if (m.t === 'pong') return;
    if (m.t === 'reject') { wantConn = false; banner(m.msg, 8000); showJoin(); return; }
    if (m.t === 'state') {
      const prev = S; S = m; clockOff = S.now - Date.now();
      if (prev && (prev.phase !== S.phase || prev.ri !== S.ri) && navigator.vibrate) navigator.vibrate(30);
      render();
    }
  }
  const hostNow = () => Date.now() + clockOff;

  // ---------- Beitreten ----------
  function showJoin() { $('join').classList.remove('hidden'); $('main').classList.add('hidden'); }
  $('btnMenu').onclick = () => { sheet = sheet === 'menu' ? null : 'menu'; render(true); };
  $('btnJoin').onclick = () => {
    code = $('inpCode').value.trim().toUpperCase(); name = $('inpName').value.trim();
    if (!/^[A-Z]{4}$/.test(code)) return banner('Bitte den 4-stelligen Code vom Fernseher eingeben.');
    if (!name) return banner('Bitte einen Namen eingeben.');
    localStorage.setItem('rb_code', code); localStorage.setItem('rb_name', name);
    RB.keepAwake();
    $('join').classList.add('hidden'); $('main').classList.remove('hidden');
    $('main').innerHTML = `<div class="center grow"><div class="spinner"></div><p class="muted">Verbinde mit dem Fernseher (Code ${esc(code)}) …</p><button class="link" id="btnOther">Anderen Code eingeben</button></div>`;
    $('btnOther').onclick = () => { wantConn = false; clearTimeout(retryT); try { conn && conn.close(); } catch (x) {} setConn(false, 'offline'); showJoin(); };
    connect();
  };
  if (code && name) $('btnJoin').click();

  // ---------- Bausteine ----------
  const P = (i) => S.players[i];
  const nm = (i) => `<b style="color:${P(i).color}">${esc(P(i).name)}</b>`;
  // Datumswahl: erst Monat, dann Tag (mit Wochentagen, denn viele Ereignisse waren am Wochenende)
  function datePicker(st, pre, joker) {
    let h = `<div class="months">${MON3.map((m, k) => `<button class="mb ${st.m === k ? 'on' : ''} ${joker && (k < joker[0] || k > joker[1]) ? 'dim' : ''}" data-a="${pre}m" data-v="${k}">${m}</button>`).join('')}</div>`;
    if (st.m !== null && st.m !== undefined) {
      const start = RB.monthStart(st.m), len = RB.monthLen(st.m), w0 = (RB.parts(start).w + 6) % 7; // Montag = 0
      h += `<div class="cal"><div class="cal-h">${MONATE[st.m]} ${RB.YEAR}</div><div class="wd">${['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((d) => `<span>${d}</span>`).join('')}</div><div class="days">`;
      for (let k = 0; k < w0; k++) h += '<span></span>';
      for (let d = 0; d < len; d++) { const n = start + d, we = (w0 + d) % 7 >= 5; h += `<button class="db ${st.day === n ? 'on' : ''} ${we ? 'we' : ''}" data-a="${pre}d" data-v="${n}">${d + 1}</button>`; }
      h += '</div></div>';
    }
    return h;
  }
  const cardH = (c, letter) => `<div class="pcard">${letter ? `<span class="pl">${letter}</span>` : ''}<small>${c.icon} ${esc(c.cat)}</small><b>${esc(c.t)}</b></div>`;

  // ---------- Darstellung ----------
  let lastKey = '', lastSheet = '', revealT = null;
  function render(force) {
    if (!S) return;
    const s = S, me = s.players[s.me];
    document.body.style.setProperty('--me', me.color);
    const rk = s.r ? `${s.ri}|${s.r.type}|${s.r.type === 'own' ? s.r.by : JSON.stringify(s.r.card || s.r.cards)}` : '';
    if (s.r && rk !== L.key) { L = { key: rk, m: null, day: null, first: null, order: [] }; A = { m: null, day: null, text: '', closed: false }; }
    // Einzelfrage: wer fragt, bekommt das Eingabeblatt fürs richtige Datum automatisch
    const asking = s.phase === 'round' && s.r && s.r.type === 'own' && !s.r.guess && !s.r.asked;
    if (asking && !sheet && !A.closed) sheet = 'ask';
    if (!asking && sheet === 'ask') sheet = null;
    const secs = s.r && s.r.deadline ? Math.max(0, Math.ceil((s.r.deadline - hostNow()) / 1000)) : null;
    const showRes = s.phase === 'reveal' && s.r && s.r.res && hostNow() - s.r.res.at > 4500;
    if (s.phase === 'reveal' && !showRes) { clearTimeout(revealT); revealT = setTimeout(render, 500); }
    const key = JSON.stringify([{ ...s, now: 0 }, L, sheet, O.m, O.day, secs, showRes]);
    if (key === lastKey && !force) return;
    lastKey = key;
    $('btnMenu').classList.toggle('hidden', s.phase === 'lobby');
    const bar = `<div class="mybar"><span class="me-name" style="color:${me.color}">${esc(me.name)}</span><span class="me-score">${s.tage ? `${me.score} ${me.score === 1 ? 'Tag' : 'Tage'} daneben` : `${me.score} ${me.score === 1 ? 'Punkt' : 'Punkte'}`}</span>${s.r ? `<span class="me-r">Runde ${s.ri + 1}/${s.total}${s.tage ? '' : ` · ${s.r.val} P.`}</span>` : ''}</div>`;
    let h = '';
    if (s.phase === 'lobby') h = lobbyHtml();
    else if (s.phase === 'round') h = bar + roundHtml(secs);
    else if (s.phase === 'reveal') h = bar + revealHtml(showRes);
    else if (s.phase === 'end') h = endHtml();
    if (s.note && s.phase !== 'lobby') h += `<div class="pnote">${esc(s.note)}</div>`;
    $('main').innerHTML = h;
    // Das Blatt nur neu bauen, wenn es sich ändert (sonst verliert das Textfeld beim Tippen den Fokus)
    const sh = sheet === 'menu' ? menuHtml() : sheet === 'ask' ? askHtml() : '';
    if (sh !== lastSheet) {
      const keepTxt = document.getElementById('askText') ? document.getElementById('askText').value : A.text;
      lastSheet = sh; $('sheet').innerHTML = sh; $('sheet').className = sheet ? 'on' : '';
      const ot = document.getElementById('askText'); if (ot) { ot.value = keepTxt; A.text = keepTxt; }
    }
  }
  setInterval(() => { if (S && S.r && S.r.deadline && S.phase === 'round') render(); }, 1000);

  function lobbyHtml() {
    const s = S, st = s.settings;
    const seg = (k, opts) => `<div class="seg">${opts.map(([v, t]) => `<button class="${st[k] === v ? 'on' : ''}" data-a="set" data-k="${k}" data-v='${JSON.stringify(v)}'>${t}</button>`).join('')}</div>`;
    const mine = s.myOwn || [];
    return `<div class="lobby">
      <div class="glass panel"><h3>Dabei</h3><div class="who">${s.players.map((p, i) => `<span class="chip" style="--c:${p.color}">${esc(p.name)}${s.ownCounts[i] ? ` · 💞${s.ownCounts[i]}` : ''}${p.on ? '' : ' (offline)'}</span>`).join('')}</div></div>
      ${st.own ? `<div class="glass panel"><h3>💞 Einzelfragen</h3><p class="muted small">Bei 10 Runden stellt jeder <b>eine</b> eigene Frage, bei 15 <b>zwei</b>, bei 20 <b>drei</b>. Wenn du dran bist, fragst du laut („Wann war …?“) und trägst am Handy nur das richtige Datum ein – ${s.tage ? 'gezählt werden nur die Tage der anderen' : "wer auf 7 Tage genau trifft, punktet, sonst punktest du"}. Überlegt euch schon mal was!</p></div>` : ''}
      <div class="glass panel"><h3>Einstellungen</h3>
        <label class="lab">Wertung</label>${seg('mode', [['tage', '📏 Tage zählen'], ['punkte', '🏅 Punkte']])}
        <p class="muted small">${st.mode === 'punkte' ? 'Wer am nächsten dran ist, holt die Punkte – die Runden werden immer mehr wert, dazu Runden wie „Was war zuerst?“.' : 'Jeder Tag daneben wird addiert. Wer am Ende die wenigsten Tage hat, gewinnt.'}</p>
        <label class="lab">Länge</label>${seg('len', [['kurz', '10 Runden'], ['mittel', '15 Runden'], ['lang', '20 Runden']])}
        <label class="lab">Zeit zum Tippen</label>${seg('timer', [[0, 'ohne'], [30, '30 s'], [60, '60 s']])}
        <label class="lab">Einzelfragen</label>${seg('own', [[true, 'mit'], [false, 'ohne']])}
        <label class="lab">Themen</label><div class="cats">${s.themen.map((t) => `<button class="cat ${st.cats[t.id] ? 'on' : ''}" data-a="cat" data-v="${t.id}">${t.icon} ${esc(t.name)}</button>`).join('')}</div>
      </div>
      <button class="btn wide big" data-a="start">Spiel starten</button>
      <button class="link" data-a="leave">Nicht mitspielen</button>
    </div>`;
  }

  function roundHtml(secs) {
    const r = S.r;
    const tm = secs !== null ? `<div class="ptimer ${secs <= 5 ? 'hot' : ''}">⏱ noch ${secs} s</div>` : '';
    const waiting = S.players.map((p, i) => i).filter((i) => i !== S.me && !P(i).locked && !P(i).out && !(r.type === 'own' && r.by === i));
    const offWait = waiting.filter((i) => !P(i).on);
    const askW = r.type === 'own' && !r.asked && r.by !== S.me ? `<div class="wait">${nm(r.by)} trägt noch das richtige Datum ein …</div>` : '';
    const waitH = r.locked ? `${askW}<div class="wait">${waiting.length ? `Warte auf ${waiting.map(nm).join(', ')} …` : askW ? '' : 'Gleich geht\'s los …'}</div>${offWait.map((i) => `<button class="btn secondary wide" data-a="without" data-v="${i}">Ohne ${esc(P(i).name)} auflösen</button>`).join('')}` : '';
    if (!r.guess) {
      if (r.type === 'own') {
        if (!r.asked) return `<div class="glass panel center"><div class="big-ic">🎤</div><p><b>Du fragst!</b> Stell deine Frage laut („Wann war …?“) und trag das richtige Datum ein.</p><button class="btn wide big" data-a="askOpen">Richtiges Datum eintragen</button></div>${tm}`;
        return `<div class="locked glass"><small>Richtiges Datum (nur du siehst es)</small><b>${fmtDay(r.ask.n)}</b>${r.ask.t ? `<p class="muted small">${esc(r.ask.t)}</p>` : ''}</div><div class="wait">${waiting.length ? `Warte auf ${waiting.map(nm).join(', ')} …` : 'Gleich geht\'s los …'}</div><button class="link" data-a="unask">Doch noch ändern</button>${tm}`;
      }
      return `<div class="glass panel center"><p>Diese Runde setzt du aus.</p></div>`;
    }
    if (r.type === 'date' || r.type === 'own') {
      if (r.locked) return `${cardH(r.card)}<div class="locked glass"><small>Festgelegt</small><b>${fmtDay(r.pick)}</b></div>${waitH}<button class="link" data-a="unlock">Doch noch ändern</button>${tm}`;
      const jk = r.joker ? `<div class="jok">🃏 Es war zwischen <b>${MONATE[r.joker[0]]}</b> und <b>${MONATE[r.joker[1]]}</b>.</div>` : S.jokers > 0 ? `<button class="btn secondary small jbtn" data-a="joker">🃏 Tipp-Joker (${S.jokers} übrig)</button>` : '';
      return `${cardH(r.card)}${tm}${jk}${datePicker(L, '', r.joker)}<button class="btn wide big" data-a="lock" ${L.day === null ? 'disabled' : ''}>${L.day === null ? 'Monat und Tag wählen' : `Festlegen: ${fmtDay(L.day)}`}</button>`;
    }
    if (r.type === 'first') {
      if (r.locked) return `<div class="locked glass"><small>Dein Tipp: Das war zuerst</small><b>${esc(r.cards[r.pick].t)}</b></div>${waitH}<button class="link" data-a="unlock">Doch noch ändern</button>${tm}`;
      return `<p class="ask">Was war <b>früher</b> im Jahr?</p>${tm}${r.cards.map((c, k) => `<button class="pick ${L.first === k ? 'on' : ''}" data-a="f" data-v="${k}">${cardH(c, 'AB'[k])}</button>`).join('')}<button class="btn wide big" data-a="lock" ${L.first === null ? 'disabled' : ''}>Festlegen</button>`;
    }
    // Reihenfolge
    if (r.locked) return `<div class="locked glass"><small>Deine Reihenfolge</small><b>${r.pick.map((k) => 'ABCD'[k]).join(' → ')}</b></div>${waitH}<button class="link" data-a="unlock">Doch noch ändern</button>${tm}`;
    return `<p class="ask">Tippe sie an – vom <b>frühesten</b> zum spätesten.</p>${tm}${r.cards.map((c, k) => { const at = L.order.indexOf(k); return `<button class="pick ${at >= 0 ? 'on' : ''}" data-a="o" data-v="${k}">${at >= 0 ? `<span class="onum">${at + 1}</span>` : ''}${cardH(c, 'ABCD'[k])}</button>`; }).join('')}
      <div class="row2"><button class="btn secondary" data-a="oreset">Zurücksetzen</button><button class="btn big" data-a="lock" ${L.order.length < 4 ? 'disabled' : ''}>Festlegen</button></div>`;
  }

  function revealHtml(showRes) {
    const r = S.r, res = r.res;
    if (!showRes) return `<div class="glass panel center"><div class="big-ic">📺</div><p>Schaut auf den Fernseher …</p></div>`;
    let h = '';
    const pts = res.pts ? `<div class="pts">+${res.pts} ${res.pts === 1 ? 'Punkt' : 'Punkte'}</div>` : '<div class="pts none">diesmal keine Punkte</div>';
    if ((r.type === 'date' || r.type === 'own') && S.tage) {
      const best = res.winners.includes(S.me) && S.players.length > 1;
      const mine = res.exact ? '<div class="pts">🎯 Volltreffer – +0 Tage!</div>' : `<div class="pts ${best ? '' : 'none'}">+${res.pts} ${res.pts === 1 ? 'Tag' : 'Tage'}${best ? ' · am nächsten dran 🏅' : ''}</div>`;
      h += `<div class="glass panel center"><small class="muted">Richtig war</small><div class="truth">${fmtDay(res.truth)}</div>${r.guess && res.err !== null ? `<p>Du: ${fmtDay(r.pick)} – <b>${daysTxt(res.err)}</b></p>` : ''}${res.text ? `<p class="muted">${esc(res.text)}</p>` : ''}${!r.guess && r.type === 'own' ? '<p>Deine Frage – für dich zählt diese Runde nicht.</p>' : ''}${res.miss ? '<p class="muted">Kein Tipp – es zählt der weiteste Tipp der Runde.</p>' : ''}${!r.guess && r.type === 'own' ? '' : mine}</div>`;
      if (res.fact) h += `<div class="fact">💡 ${esc(res.fact)}</div>`;
    } else if (r.type === 'date' || r.type === 'own') {
      h += `<div class="glass panel center"><small class="muted">Richtig war</small><div class="truth">${fmtDay(res.truth)}</div>${res.text ? `<p class="muted">${esc(res.text)}</p>` : ''}${r.guess && res.err !== null ? `<p>Du: ${fmtDay(r.pick)} – <b>${daysTxt(res.err)}</b></p>` : ''}${res.authorWins && !r.guess ? '<p>Die anderen lagen zu weit weg – der Punkt geht an dich! 😏</p>' : ''}${pts}</div>`;
      if (res.fact) h += `<div class="fact">💡 ${esc(res.fact)}</div>`;
    } else if (r.type === 'first') {
      h += `<div class="glass panel center"><small class="muted">Zuerst war</small><div class="truth sm">${esc(r.cards[res.first].t)}</div><p class="muted">${fmtDay(res.dates[res.first])} – das andere am ${fmtDay(res.dates[1 - res.first])}</p>${r.guess ? `<p>${r.pick === res.first ? '✅ Richtig!' : '❌ Leider falsch'}</p>` : ''}${pts}</div>`;
    } else {
      h += `<div class="glass panel center"><small class="muted">Richtige Reihenfolge</small><ol class="ord">${res.ord.map((k) => `<li><b>${'ABCD'[k]}</b> ${esc(r.cards[k].t)} <small>${fmtDay(res.dates[k], false)}</small></li>`).join('')}</ol>${r.guess && res.score !== null ? `<p>Du hattest <b>${res.score} von 4</b> richtig.</p>` : ''}${pts}</div>`;
    }
    return h + `<button class="btn wide big" data-a="next">${S.ri + 1 >= S.total ? 'Zum Endstand 🏆' : 'Nächste Runde ▶'}</button>`;
  }

  function endHtml() {
    const e = S.end;
    return `<div class="glass panel center"><div class="big-ic">🎆</div><h2>Endstand</h2>${e.rows.map((x, k) => `<div class="erow" style="--c:${x.color}"><span>${k + 1}.</span><b>${esc(x.name)}</b><em>${S.tage ? `${x.score} Tage` : `${x.score} P.`}</em></div>`).join('')}<p class="muted small">Frohes neues Jahr!</p></div>
      <button class="btn wide big" data-a="again">Nochmal spielen</button><button class="btn secondary wide" data-a="lobby">Zur Lobby</button>`;
  }
  function menuHtml() {
    const inGame = S.phase === 'round' || S.phase === 'reveal';
    return `<div class="sh glass"><h3>Menü</h3>
      ${S.phase === 'round' && S.r && S.r.type !== 'own' ? '<button class="btn secondary wide" data-a="skip">🔄 Andere Karte (kennt jemand schon)</button>' : ''}
      <button class="btn secondary wide" data-a="music">♫ Musik am Fernseher ${S.music ? 'aus' : 'an'}</button>
      ${inGame ? '<button class="btn secondary wide" data-a="endnow">🏁 Jetzt abrechnen</button>' : ''}
      <button class="btn secondary wide" data-a="lobby">↩ Zurück zur Lobby</button>
      <button class="link" data-a="close">Schließen</button></div>`;
  }
  function askHtml() {
    return `<div class="sh glass"><h3>🎤 Deine Frage</h3>
      <p class="muted small">Stell die Frage laut. Hier trägst du nur das <b>richtige Datum</b> ein – die anderen sehen es erst bei der Auflösung.</p>
      <input id="askText" class="inp" maxlength="90" placeholder="Was war das? (freiwillig, steht dann am Fernseher)" autocomplete="off">
      ${datePicker(A, 'a')}
      <button class="btn wide" data-a="askSave" ${A.day === null ? 'disabled' : ''}>${A.day === null ? 'Monat und Tag wählen' : `Festlegen: ${fmtDay(A.day)}`}</button>
      <button class="link" data-a="close">Später</button></div>`;
  }
  function ownHtml() {
    return `<div class="sh glass"><h3>💞 Moment eintragen</h3>
      <input id="ownText" class="inp" maxlength="90" placeholder="z. B. Unser erstes Konzert zusammen" autocomplete="off">
      <p class="muted small">Wann war das?</p>${datePicker(O, 'o')}
      <button class="btn wide" data-a="ownSave" ${O.day === null ? 'disabled' : ''}>${O.day === null ? 'Datum wählen' : `Speichern: ${fmtDay(O.day)}`}</button>
      <button class="link" data-a="close">Abbrechen</button></div>`;
  }

  // ---------- Eingaben ----------
  function onTap(e) {
    const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
    const a = b.dataset.a, v = b.dataset.v;
    switch (a) {
      case 'm': L.m = +v; if (L.day !== null && RB.parts(L.day).m !== L.m) L.day = null; break;
      case 'd': L.day = +v; break;
      case 'om': O.m = +v; if (O.day !== null && RB.parts(O.day).m !== O.m) O.day = null; break;
      case 'od': O.day = +v; break;
      case 'am': A.m = +v; if (A.day !== null && RB.parts(A.day).m !== A.m) A.day = null; break;
      case 'ad': A.day = +v; break;
      case 'askOpen': sheet = 'ask'; A.closed = false; break;
      case 'askSave': { if (A.day === null) return; const el = $('askText'); A.text = el ? el.value.trim() : A.text; send({ t: 'ask', d: A.day, text: A.text }); sheet = null; break; }
      case 'unask': send({ t: 'unask' }); A.closed = false; break;
      case 'f': L.first = +v; break;
      case 'o': { const k = +v, at = L.order.indexOf(k); if (at >= 0) L.order.splice(at, 1); else if (L.order.length < 4) L.order.push(k); break; }
      case 'oreset': L.order = []; break;
      case 'lock': {
        const r = S.r; let val = null;
        if (r.type === 'date' || r.type === 'own') val = L.day; else if (r.type === 'first') val = L.first; else val = L.order.slice();
        send({ t: 'lock', v: val }); if (navigator.vibrate) navigator.vibrate(20); break;
      }
      case 'unlock': send({ t: 'unlock' }); break;
      case 'joker': send({ t: 'joker' }); break;
      case 'without': send({ t: 'without', i: +v }); break;
      case 'next': send({ t: 'next' }); break;
      case 'set': send({ t: 'set', key: b.dataset.k, val: JSON.parse(v) }); break;
      case 'cat': send({ t: 'cat', id: v, on: !S.settings.cats[v] }); break;
      case 'start': send({ t: 'start' }); break;
      case 'leave': send({ t: 'leave' }); wantConn = false; try { conn.close(); } catch (x) {} showJoin(); return;
      case 'ownOpen': sheet = 'own'; O = { m: null, day: null, text: '' }; break;
      case 'ownSave': { const t = ($('ownText').value || '').trim(); if (!t) { banner('Bitte kurz beschreiben, was passiert ist.', 2500); return; } send({ t: 'ownAdd', text: t, d: RB.isoOf(O.day) }); sheet = null; O = { m: null, day: null, text: '' }; break; }
      case 'ownDel': send({ t: 'ownDel', i: +v }); break;
      case 'close': if (sheet === 'ask') A.closed = true; sheet = null; break;
      case 'skip': case 'endnow': case 'lobby': case 'again': case 'music': send({ t: a }); sheet = null; break;
    }
    render(true);
  }
  $('main').addEventListener('click', onTap);
  $('sheet').addEventListener('click', (e) => { if (e.target.id === 'sheet') { sheet = null; render(true); return; } onTap(e); });
  // Für automatische Tests
  window.__rbp = { get S() { return S; }, get L() { return L; }, get conn() { return conn; }, get peer() { return peer; } };
})();
