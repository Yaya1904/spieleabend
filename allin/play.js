// Pi mal Daumen – Handy-Controller
(() => {
  const { esc, fmt, withUnit, money } = AI;
  const $ = (id) => document.getElementById(id);
  const pid = localStorage.getItem('ai_pid') || AI.uid();
  localStorage.setItem('ai_pid', pid);
  let code = (new URLSearchParams(location.search).get('r') || localStorage.getItem('ai_code') || '').toUpperCase();
  let name = localStorage.getItem('ai_name') || localStorage.getItem('kb_name') || localStorage.getItem('mq_name') || '';
  let peer = null, conn = null, S = null, wantConn = false, retryT = null, menuOpen = false, clockOff = 0;
  let L = { key: '' }; // lokale Eingaben zur aktuellen Frage
  let confirmEnd = false;

  $('inpCode').value = code; $('inpName').value = name;
  function banner(msg, ms = 5000) { const b = $('banner'); b.textContent = msg; b.classList.remove('hidden'); setTimeout(() => b.classList.add('hidden'), ms); }
  function setConn(ok, txt) { $('conn').querySelector('.dot').className = 'dot ' + (ok ? 'on' : 'off'); $('connTxt').textContent = txt || (ok ? 'verbunden' : 'getrennt'); }

  // ---------- Verbindung ----------
  function connect() {
    wantConn = true; clearTimeout(retryT); setConn(false, 'verbinde …');
    if (!peer || peer.destroyed) {
      peer = new Peer(AI.peerOpts());
      peer.on('open', dial);
      peer.on('disconnected', () => { try { peer.reconnect(); } catch (e) {} });
      peer.on('error', (e) => { if (e.type === 'peer-unavailable') setConn(false, 'TV nicht gefunden'); retry(); });
    } else if (peer.open) dial();
    else if (peer.disconnected) { try { peer.reconnect(); } catch (e) { peer.destroy(); retry(); } }
  }
  function dial() {
    if (conn && conn.open) return;
    try { conn && conn.close(); } catch (e) {}
    conn = peer.connect(AI.PREFIX + code, { reliable: true });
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
      if (S.q) clockOff = S.q.now - Date.now();
      const myTurn = S.phase === 'bet' && S.q && S.q.toAct === S.me;
      const wasTurn = prev && prev.phase === 'bet' && prev.q && prev.q.toAct === prev.me;
      if (myTurn && !wasTurn && navigator.vibrate) navigator.vibrate([40, 60, 40]);
      else if (prev && prev.phase !== S.phase && navigator.vibrate) navigator.vibrate(25);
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
    localStorage.setItem('ai_code', code); localStorage.setItem('ai_name', name);
    AI.keepAwake();
    $('join').classList.add('hidden'); $('main').classList.remove('hidden');
    $('main').innerHTML = '<div class="center grow"><div class="spinner"></div><p class="muted">Verbinde mit dem Fernseher …</p></div>';
    connect();
  };
  if (code && name) $('btnJoin').click();

  // ---------- Darstellung ----------
  let lastKey = '';
  const P = (i) => S.players[i];
  const nm = (i) => `<b style="color:${P(i).color}">${esc(P(i).name)}</b>`;
  function render() {
    if (!S) return;
    const s = S, me = s.players[s.me];
    document.body.style.setProperty('--me', me.color);
    if (s.q && s.q.key + s.qi !== L.key) L = { key: s.q.key + s.qi };
    const strip = s.q ? { ...s, q: { ...s.q, now: 0 } } : s;
    const key = JSON.stringify([strip, menuOpen, L, confirmEnd]);
    if (key === lastKey) return;
    lastKey = key;
    $('btnMenu').classList.toggle('hidden', s.phase === 'lobby');
    const bar = `<div class="mybar"><span class="me-name" style="color:${me.color}">${esc(me.name)}</span><span class="me-stack">${money(me.stack)}</span>${me.debt ? `<small class="me-debt">Kredit −${money(me.debt)}</small>` : ''}${s.q && ['bet', 'runout', 'ask'].includes(s.phase) ? `<span class="me-pot">Pott ${money(s.q.pot)}</span>` : ''}</div>`;
    let h = '';
    switch (s.phase) {
      case 'lobby': h = lobbyHtml(); break;
      case 'ask': h = bar + askHtml(); break;
      case 'bet': h = bar + betHtml(); break;
      case 'runout': h = bar + headHtml() + `<div class="center grow"><div class="big-ic">🃏</div><h2>Alle Einsätze stehen</h2><p class="muted">Die restlichen Hinweise kommen auf dem Fernseher …</p></div>` + hintsHtml() + swHtml(); break;
      case 'show': h = bar + headHtml() + `<div class="center grow"><div class="big-ic">🥁</div><h2>Showdown!</h2><p class="muted">Schaut auf den Fernseher.</p></div>` + swHtml(); break;
      case 'truth': h = bar + truthHtml(); break;
      case 'result': h = bar + resultHtml(); break;
      case 'end': h = endHtml(); break;
    }
    $('main').innerHTML = h;
    $('sheet').innerHTML = menuOpen && s.phase !== 'lobby' ? `<div class="sheet-bg" data-a="menu"></div><div class="sheet glass">
      ${['ask', 'bet', 'runout', 'show', 'truth'].includes(s.phase) ? '<button class="btn secondary wide" data-a="skipQ">⏭ Frage abbrechen (Einsätze zurück)</button>' : ''}
      ${s.phase !== 'end' ? '<button class="btn secondary wide" data-a="finish">🏁 Jetzt abrechnen (Spielende)</button>' : ''}
      ${confirmEnd ? '<p class="muted small center-txt">Das Spiel wird beendet, alle Kontostände verfallen.</p><button class="btn bad wide" data-a="endYes">Ja, Spiel beenden</button>' : '<button class="btn bad wide" data-a="end">Zurück zur Lobby</button>'}
      <button class="btn wide" data-a="menu">Schließen</button></div>` : '';
    bind();
  }
  function seg(key, val, opts, cls = '') { return `<div class="seg ${cls}">${opts.map(([v, l]) => `<button class="${String(val) === String(v) ? 'on' : ''}" data-set="${key}" data-v="${v}">${l}</button>`).join('')}</div>`; }
  function lobbyHtml() {
    const st = S.settings, me = P(S.me), n = S.players.length;
    const nQ = S.themen.filter((t) => st.cats[t.id]).reduce((a, t) => a + (t.n || 0), 0);
    return `<div class="lob">
      <div class="lob-me glass" style="--c:${me.color}"><span class="av big">${esc(me.name[0] || '?')}</span><div><small>Du sitzt am Tisch</small><b>${esc(me.name)}</b></div></div>
      <div class="lob-table">${S.players.map((p, i) => `<span class="lchip ${i === S.me ? 'me' : ''}" style="--c:${p.color}"><i class="${p.online ? 'on' : 'off'}"></i>${esc(p.name)}</span>`).join('')}
        ${n < S.maxp ? `<span class="lchip free">+ ${S.maxp - n} frei</span>` : ''}</div>
      <details class="howto-box glass"><summary>🃏 So wird gespielt</summary>
        <ol><li><b>Heimlich schätzen:</b> Antwort als Zahl eintippen.</li><li><b>Pokern:</b> 4 Setzrunden – schieben, mitgehen, erhöhen, aussteigen.</li>
        <li><b>Hinweise:</b> Vor Runde 2, 3 und 4 kommt eine Hinweiskarte.</li><li><b>Showdown:</b> Am nächsten dran gewinnt den Pott, exakt = Bonus.</li>
        <li><b>🕵️ Geheimtipp:</b> 3× pro Spiel, nur in Setzrunde 1–2.</li></ol></details>
      <div class="glass settings">
        <div class="set-row col"><span class="set-lbl">Spiellänge</span>${seg('len', st.len, [['kurz', 'Kurz<small>10 Fragen</small>'], ['mittel', 'Mittel<small>20 Fragen</small>'], ['lang', 'Lang<small>30 Fragen</small>'], ['marathon', 'Marathon<small>40 Fragen</small>']], 'g2')}</div>
        <div class="set-row col"><span class="set-lbl">Startgeld</span>${seg('start', st.start, [[500, '500 €'], [1000, '1.000 €'], [2000, '2.000 €']])}</div>
        <div class="set-row col"><span class="set-lbl">Themen <small>${nQ} Fragen</small></span><div class="tgrid">${S.themen.map((t) => `<button class="tbtn ${st.cats[t.id] ? 'on' : ''}" data-cat="${t.id}"><span>${t.icon}</span>${esc(t.name)}</button>`).join('')}</div></div>
      </div>
      ${n < 2 ? '<p class="muted center-txt">Warte auf ein zweites Handy …</p>' : ''}
      <button class="btn wide start" data-a="start" ${n < 2 ? 'disabled' : ''}>Spiel starten${n >= 2 ? ` · ${n} am Tisch` : ''}</button></div>`;
  }
  function headHtml() {
    const q = S.q;
    return `${q.special ? `<div class="sp-rib ${q.special.id}">${q.special.icon} ${esc(q.special.name)} · ${esc(q.special.txt)}</div>` : ''}<div class="qhead"><span class="qnum">Frage ${S.qi + 1}/${S.total} · ${esc(q.theme)}${q.mach ? ' · <b class="mach">Mach-Frage</b>' : ''}</span><p class="qp">${esc(q.prompt)}</p>${q.sub ? `<p class="qsub">${esc(q.sub)}</p>` : ''}</div>`;
  }
  const unitTxt = (q) => (q.unit === 'Jahr' ? 'Jahreszahl' : q.unit ? 'in ' + q.unit : '');
  // Ziffernblock
  function pad(buf, label, act) {
    return `<div class="pad-box glass"><div class="pad-disp"><span>${buf ? esc(prettyBuf(buf)) : '<i>0</i>'}</span><small>${esc(label)}</small></div>
      <div class="pad">${['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', '⌫'].map((k) => `<button data-k="${k}">${k}</button>`).join('')}</div>
      <button class="btn wide" data-a="${act}" ${buf ? '' : 'disabled'}>${act === 'sendAns' ? 'Antwort abgeben 🔒' : 'Ergebnis eintragen'}</button></div>`;
  }
  function prettyBuf(b) { const [i, d] = b.split(','); const n = i ? Number(i).toLocaleString('de-DE') : '0'; return d !== undefined ? n + ',' + d : n; }
  const bufVal = (b) => Number(String(b).replace(',', '.'));
  // Wer fehlt noch – und wer ist gar nicht verbunden (dann kann man ohne ihn weiterspielen)?
  function waitHtml() {
    const wait = S.players.map((p, i) => ({ ...p, i })).filter((p) => !p.answered && !p.out);
    if (!wait.length) return '<p class="muted">Gleich wird gepokert!</p>';
    return `<p class="muted">Warte auf ${wait.map((p) => esc(p.name)).join(', ')} …</p>` + wait.filter((p) => !p.online && p.i !== S.me)
      .map((p) => `<button class="btn small secondary" data-skip="${p.i}">📵 ${esc(p.name)} ist nicht verbunden – diese Frage ohne ${esc(p.name)}</button>`).join('');
  }
  function askHtml() {
    const q = S.q;
    if (q.out) return headHtml() + `<div class="center grow"><div class="big-ic">☕</div><h2>Du setzt diese Frage aus</h2><p class="muted">Ab der nächsten Frage bist du wieder dabei.</p></div>`;
    if (q.myAns !== null && q.myAns !== undefined) {
      return headHtml() + `<div class="center grow"><div class="locked pop">🔒</div><h2>Dein Tipp: ${esc(withUnit(q.myAns, q.unit))}</h2>
        ${waitHtml()}
        <button class="btn small secondary" data-a="unans">Ändern</button></div>${swHtml()}`;
    }
    if (L.buf === undefined) L.buf = '';
    return headHtml() + (q.mach && q.act ? `<p class="howto">${q.act.need ? `🧰 Ihr braucht: <b>${esc(q.act.need)}</b>. ` : ''}Aufgelöst wird am Ende: ${esc(q.act.how)}</p>` : '')
      + pad(L.buf, unitTxt(q), 'sendAns') + `<button class="btn small secondary swap" data-a="swap">🔄 Andere Frage</button>` + swHtml();
  }
  function hintsHtml() {
    const q = S.q;
    if (!q.hints.length) return '';
    return `<div class="hints">${q.hints.map((h, k) => `<div class="hint ${k === q.hints.length - 1 && S.phase !== 'result' ? 'new' : ''}"><b>${k + 1}${['♠', '♥', '♦'][k]}</b><span>${esc(h)}</span></div>`).join('')}</div>`;
  }
  const STREET = ['Setzrunde 1 von 4', 'Setzrunde 2 von 4', 'Setzrunde 3 von 4', 'Letzte Setzrunde'];
  // Geheimtipp: nur der Käufer sieht ihn
  function tipHtml() {
    const q = S.q;
    if (q.tip) return `<div class="spytip pop"><span>🕵️</span><div><small>Dein Geheimtipp</small><b>zwischen ${esc(withUnit(q.tip[0], q.unit))} und ${esc(withUnit(q.tip[1], q.unit))}</b></div></div>`;
    if (q.canTip) return `<button class="tipbtn" data-a="tip">🕵️ Geheimtipp kaufen · ${money(q.tipPrice)} <small>noch ${q.tipsLeft}× im Spiel</small></button>`;
    return '';
  }
  function betHtml() {
    const q = S.q, my = q.my;
    const tip = `<div class="tip">Dein Tipp: <b>${esc(withUnit(q.myAns, q.unit))}</b></div>`;
    const me = P(S.me);
    if (me.out) return headHtml() + `<div class="center grow"><div class="big-ic">☕</div><h2>Du setzt diese Frage aus</h2><p class="muted">Ab der nächsten Frage bist du wieder dabei.</p></div>` + hintsHtml();
    if (me.folded) return headHtml() + tip + `<div class="center grow"><div class="big-ic">🙈</div><h2>Du bist ausgestiegen</h2><p class="muted">Schau zu, wie die anderen pokern.</p></div>` + hintsHtml() + swHtml();
    if (!my) {
      return headHtml() + tip + tipHtml() + `<div class="center grow"><p class="kicker">${STREET[q.street]}</p><h2>${nm(q.toAct)} ist dran …</h2>${q.log.length ? `<p class="muted">${esc(q.log[q.log.length - 1])}</p>` : ''}</div>` + hintsHtml() + swHtml();
    }
    // Ich bin dran
    if (L.raise === undefined || L.raise < my.minTo || L.raise > my.maxTo) L.raise = my.minTo;
    const step = Math.max(10, q.ante);
    let h = headHtml() + tip + tipHtml() + `<div class="turn-box glass"><p class="kicker">${STREET[q.street]} · Du bist dran!</p>
      ${q.bet ? `<p class="muted small">Aktueller Einsatz ${money(q.bet)} · du hast ${money(my.contrib)} gesetzt</p>` : ''}
      <div class="acts">${my.canCheck ? '<button class="btn secondary" data-a="check">Schieben ✋</button>' : `<button class="btn bad" data-a="fold">Aussteigen</button><button class="btn good" data-a="call">${my.toCall >= my.stack ? 'All-in mitgehen' : 'Mitgehen'} ${money(my.toCall)}</button>`}</div>`;
    if (my.canRaise) {
      const allIn = (v) => v >= my.allTo;
      if (my.minTo >= my.maxTo) h += `<button class="btn ${allIn(my.maxTo) ? 'allin' : ''} wide" data-a="raiseMax">${allIn(my.maxTo) ? '🔥 ALL-IN auf' : 'Erhöhen auf'} ${money(my.maxTo)}</button>`;
      else {
        const potTo = (f) => Math.max(my.minTo, Math.min(my.maxTo, Math.round((q.bet + (q.pot + my.toCall) * f) / 10) * 10));
        h += `<div class="raise"><div class="r-row"><button class="btn secondary" data-r="-${step}">−</button><div class="r-val"><small>${q.bet ? 'Erhöhen auf' : 'Setzen'}</small><b>${money(L.raise)}</b></div><button class="btn secondary" data-r="+${step}">+</button></div>
          <div class="r-quick"><button data-rto="${my.minTo}">Min</button><button data-rto="${potTo(0.5)}">½ Pott</button><button data-rto="${potTo(1)}">Pott</button><button data-rto="${my.maxTo}" class="hot">${allIn(my.maxTo) ? 'All-in' : 'Max'}</button></div>
          <button class="btn wide ${allIn(L.raise) ? 'allin' : ''}" data-a="raise">${allIn(L.raise) ? '🔥 ALL-IN mit' : q.bet ? 'Erhöhen auf' : 'Setzen:'} ${money(L.raise)}</button>
          ${my.maxTo < my.allTo ? `<p class="muted small">Mehr als ${money(my.maxTo)} kann niemand mitgehen.</p>` : ''}</div>`;
      }
    }
    return h + '</div>' + hintsHtml() + swHtml();
  }
  function truthHtml() {
    const q = S.q;
    if (L.tb === undefined) L.tb = '';
    const swv = q.sw && q.sw.start && q.sw.stop ? Math.round((q.sw.stop - q.sw.start) / 100) / 10 : null;
    const fw = q.foldWin !== null && q.foldWin !== undefined;
    return headHtml() + `<div class="center"><h2>${fw ? `${nm(q.foldWin)} gewinnt den Pott` : '🔎 Jetzt nachschauen!'}</h2>
      <p class="howto">${fw ? 'Wollt ihr trotzdem wissen, wer richtig lag? ' : ''}${esc(q.act ? q.act.how : '')}</p></div>
      ${swv !== null ? `<button class="btn good wide" data-tv="${swv}">⏱ Gestoppt: ${swv.toLocaleString('de-DE')} s übernehmen</button>` : ''}
      ${pad(L.tb, unitTxt(q), 'sendTruth')}${fw ? '<button class="btn small secondary swap" data-a="noTruth">Überspringen</button>' : ''}${swHtml()}`;
  }
  function resultHtml() {
    const q = S.q, r = q.res, me = S.me;
    const g = r.gain[me] + r.bonus[me], net = g - (q.paid || 0);
    const won = r.winners.includes(me), pots = (r.pots || [{ amt: r.pot, winners: r.winners }]).filter((pt, k) => !k || !pt.refund);
    const sideWon = !won && pots.slice(1).some((pt) => pt.winners.includes(me));
    let h = headHtml() + `<div class="center"><div class="res-big ${net > 0 ? 'ok' : 'meh'} pop">${net > 0 ? '+' + money(net) : net < 0 ? '−' + money(-net) : '±0 €'}</div>
      <h2>${won ? (r.winners.length > 1 ? 'Geteilter Pott!' : q.foldWin !== null ? 'Alle sind ausgestiegen!' : 'Du warst am nächsten dran!') : r.winners.map((i) => nm(i)).join(' & ') + (r.winners.length > 1 ? ' teilen' : ' gewinnt')}</h2>
      ${sideWon ? `<p class="bull">Du holst dir einen Nebentopf: +${money(r.gain[me])}</p>` : ''}${pots.length > 1 ? `<p class="muted small">${pots.map((pt, k) => `${k ? 'Nebentopf' : 'Hauptpott'} ${money(pt.amt)} → ${pt.winners.map((i) => esc(P(i).name)).join(' & ')}`).join(' · ')}</p>` : ''}`;
    if (r.bonus[me]) h += `<p class="bull">🎯 Volltreffer! +${money(r.bonus[me])} Bonus</p>`;
    if (r.bluff === me) h += '<p class="bluff">😏 Erfolgreich geblufft!</p>';
    if (r.early.includes(me)) h += '<p class="bluff">😬 Du lagst eigentlich näher dran …</p>';
    if (q.truth !== null && q.truth !== undefined) h += `<div class="glass sol"><small class="muted">Lösung</small><b>${esc(withUnit(q.truth, q.unit))}</b>${q.myAns !== null ? `<small class="muted">Dein Tipp: ${esc(withUnit(q.myAns, q.unit))}</small>` : ''}</div>`;
    if (q.info) h += `<p class="muted small">${esc(q.info)}</p>`;
    h += `<button class="btn wide" data-a="next">Weiter ▶</button>${q.mach ? '<button class="btn small secondary" data-a="fix">Ergebnis korrigieren</button>' : ''}</div>`;
    return h;
  }
  // Stoppuhr (nur bei Mess-Fragen)
  function swHtml() {
    const q = S.q;
    if (!q || !q.act || !q.act.sw || ['result'].includes(S.phase)) return '';
    const st = q.sw.start ? (q.sw.stop ? 'stop' : 'run') : 'idle';
    return `<div class="swbox glass ${st}"><span id="swVal" class="sw-val">0,0 s</span>
      ${st === 'idle' ? '<button class="btn good" data-sw="start">⏱ Start</button>' : st === 'run' ? '<button class="btn bad" data-sw="stop">⏹ Stopp</button>' : '<button class="btn small secondary" data-sw="reset">↺ Neu</button>'}</div>`;
  }
  function endHtml() {
    const rows = S.stats;
    return `<div class="center grow"><div class="trophy">🏆</div><h2>${rows[0].name === P(S.me).name ? 'Du hast gewonnen!' : esc(rows[0].name) + ' hat gewonnen!'}</h2>
      <div class="list">${rows.map((r, k) => `<div class="lp row-b" style="--c:${r.color}"><span>${k + 1}. ${esc(r.name)}</span><b>${money(r.net)}</b></div>`).join('')}</div>
      <p class="muted small">Die ganze Statistik steht auf dem Fernseher.</p>
      <button class="btn wide" data-a="again">Nochmal spielen</button><button class="btn secondary wide" data-a="end">Zurück zur Lobby</button></div>`;
  }

  // ---------- Eingaben ----------
  function bind() {
    const el = document.body;
    el.querySelectorAll('[data-a]').forEach((b) => (b.onclick = () => act(b.dataset.a)));
    el.querySelectorAll('[data-set]').forEach((b) => (b.onclick = () => send({ t: 'set', key: b.dataset.set, val: b.dataset.v })));
    el.querySelectorAll('[data-cat]').forEach((b) => (b.onclick = () => send({ t: 'cat', id: b.dataset.cat, on: !S.settings.cats[b.dataset.cat] })));
    el.querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => key(b.dataset.k)));
    el.querySelectorAll('[data-r]').forEach((b) => (b.onclick = () => { const my = S.q.my; L.raise = Math.max(my.minTo, Math.min(my.maxTo, L.raise + Number(b.dataset.r))); rerender(); tap(); }));
    el.querySelectorAll('[data-rto]').forEach((b) => (b.onclick = () => { L.raise = Number(b.dataset.rto); rerender(); tap(); }));
    el.querySelectorAll('[data-sw]').forEach((b) => (b.onclick = () => { send({ t: 'sw', cmd: b.dataset.sw }); tap(); }));
    el.querySelectorAll('[data-skip]').forEach((b) => (b.onclick = () => { send({ t: 'skipP', i: Number(b.dataset.skip) }); tap(); }));
    el.querySelectorAll('[data-tv]').forEach((b) => (b.onclick = () => { send({ t: 'truth', v: Number(b.dataset.tv) }); tap(); }));
  }
  function rerender() { lastKey = ''; render(); }
  function key(k) {
    const f = S.phase === 'truth' ? 'tb' : 'buf';
    let b = L[f] || '';
    if (k === '⌫') b = b.slice(0, -1);
    else if (k === ',') { if (!b.includes(',')) b = (b || '0') + ','; }
    else if (b.replace(',', '').length < 11) b = b === '0' ? k : b + k;
    L[f] = b; tap(); rerender();
  }
  function tap() { if (navigator.vibrate) navigator.vibrate(12); }
  function act(a) {
    switch (a) {
      case 'menu': menuOpen = !menuOpen; confirmEnd = false; rerender(); break;
      case 'end': if (S.phase !== 'end' && !confirmEnd) { confirmEnd = true; rerender(); break; } menuOpen = false; confirmEnd = false; send({ t: 'end' }); rerender(); break;
      case 'endYes': menuOpen = false; confirmEnd = false; send({ t: 'end' }); rerender(); break;
      case 'sendAns': if (L.buf) { send({ t: 'ans', v: bufVal(L.buf) }); tap(); } break;
      case 'sendTruth': if (L.tb) { send({ t: 'truth', v: bufVal(L.tb) }); tap(); } break;
      case 'unans': L.buf = S.q.myAns !== null ? String(S.q.myAns).replace('.', ',') : ''; send({ t: 'unans' }); break;
      case 'check': case 'fold': case 'call': send({ t: 'act', a }); tap(); break;
      case 'raise': send({ t: 'act', a: 'raise', to: L.raise }); tap(); break;
      case 'raiseMax': send({ t: 'act', a: 'raise', to: S.q.my.maxTo }); tap(); break;
      case 'fix': L.tb = ''; send({ t: 'fix' }); break;
      case 'skipQ': case 'finish': menuOpen = false; send({ t: a }); rerender(); break;
      default: send({ t: a });
    }
  }

  // Stoppuhr-Anzeige
  function frame() {
    requestAnimationFrame(frame);
    const el = $('swVal');
    if (!el || !S || !S.q || !S.q.sw) return;
    const sw = S.q.sw, now = Date.now() + clockOff;
    const s = sw.start ? ((sw.stop || now) - sw.start) / 1000 : 0;
    el.textContent = s.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' s';
  }
  requestAnimationFrame(frame);
})();
