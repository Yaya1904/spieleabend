// Handy-Ansicht: Buzzer, Bewerten, Einordnen
(() => {
  const { CATS, esc } = MQ;
  const $ = (id) => document.getElementById(id);
  const pid = localStorage.getItem('mq_pid') || MQ.uid();
  localStorage.setItem('mq_pid', pid);
  let code = (new URLSearchParams(location.search).get('r') || localStorage.getItem('mq_code') || '').toUpperCase();
  let name = localStorage.getItem('mq_name') || '';
  let peer = null, conn = null, S = null, wantConn = false, retryT = null;

  $('inpCode').value = code; $('inpName').value = name;
  function banner(msg, ms = 5000) {
    const b = $('banner'); b.textContent = msg; b.classList.remove('hidden');
    setTimeout(() => b.classList.add('hidden'), ms);
  }
  function setConn(ok, txt) {
    $('conn').querySelector('.dot').className = 'dot ' + (ok ? 'on' : 'off');
    $('connTxt').textContent = txt || (ok ? 'verbunden' : 'getrennt');
  }

  // ---------- Verbindung ----------
  function connect() {
    wantConn = true;
    clearTimeout(retryT);
    setConn(false, 'verbinde …');
    if (!peer || peer.destroyed) {
      peer = new Peer(MQ.peerOpts());
      peer.on('open', dial);
      peer.on('disconnected', () => { try { peer.reconnect(); } catch (e) {} });
      peer.on('error', (e) => {
        if (e.type === 'peer-unavailable') setConn(false, 'TV nicht gefunden');
        retry();
      });
    } else if (peer.open) dial();
    else if (peer.disconnected) { try { peer.reconnect(); } catch (e) { peer.destroy(); retry(); } }
  }
  function dial() {
    if (conn && conn.open) return;
    try { conn && conn.close(); } catch (e) {}
    conn = peer.connect(MQ.PREFIX + code, { reliable: true });
    const c = conn;
    c.on('open', () => { if (c !== conn) return; setConn(true); c.send({ t: 'join', pid, name }); });
    c.on('data', onMsg);
    c.on('close', () => { if (c === conn) { setConn(false); retry(); } });
    c.on('error', () => { if (c === conn) retry(); });
    setTimeout(() => { if (c === conn && !c.open) retry(); }, 7000);
  }
  function retry() {
    if (!wantConn) return;
    clearTimeout(retryT);
    retryT = setTimeout(() => { if (!conn || !conn.open) connect(); }, 2000);
  }
  function send(m) { if (conn && conn.open) conn.send(m); else { banner('Keine Verbindung zum TV – verbinde neu …', 2500); connect(); } }
  setInterval(() => { if (conn && conn.open) conn.send({ t: 'ping' }); }, 3000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && wantConn && (!conn || !conn.open)) connect();
  });

  function onMsg(m) {
    if (m.t === 'reject') { wantConn = false; banner(m.msg, 8000); showJoin(); return; }
    if (m.t === 'state') { S = m; render(); }
  }

  // ---------- Beitreten ----------
  function showJoin() { $('join').classList.remove('hidden'); $('main').classList.add('hidden'); }
  $('btnJoin').onclick = () => {
    code = $('inpCode').value.trim().toUpperCase(); name = $('inpName').value.trim();
    if (!/^[A-Z]{4}$/.test(code)) return banner('Bitte den 4-stelligen Code vom Fernseher eingeben.');
    if (!name) return banner('Bitte einen Namen eingeben.');
    localStorage.setItem('mq_code', code); localStorage.setItem('mq_name', name);
    MQ.keepAwake();
    $('join').classList.add('hidden'); $('main').classList.remove('hidden');
    $('main').innerHTML = '<div class="center"><p class="muted">Verbinde mit dem Fernseher …</p></div>';
    connect();
  };
  if (code && name) $('btnJoin').click();

  // ---------- Darstellung ----------
  let lastKey = '';
  function render() {
    const s = S, me = s.players[s.me], el = $('main');
    document.body.style.setProperty('--me', me.color);
    const key = JSON.stringify([s.phase, s.buzzer, s.cat, s.judge, s.timeline, s.sel, s.reveal, s.winner, s.players]);
    if (key === lastKey) return;
    lastKey = key;
    const bz = s.buzzer !== null && s.buzzer !== undefined ? s.players[s.buzzer] : null;
    const isMe = s.buzzer === s.me;
    const nm = (p) => `<b style="color:${p.color}">${esc(p.name)}</b>`;
    const cat = CATS.find((c) => c.id === s.cat);
    const scores = `<div class="mini-scores">${s.players.map((p) => `<span style="--c:${p.color}"><i class="dot ${p.online ? 'on' : 'off'}"></i>${esc(p.name)} <b>${p.count}</b>/${s.target}</span>`).join('')}</div>`;
    let h = '';
    switch (s.phase) {
      case 'lobby':
        h = `<div class="center"><h2>Hi ${nm(me)}!</h2><p class="muted">Warte, bis alle da sind.</p>
          <div class="list">${s.players.map((p) => `<div class="lp" style="--c:${p.color}">${esc(p.name)}</div>`).join('')}</div>
          <button class="btn wide" data-a="start">Spiel starten</button></div>`;
        break;
      case 'listen':
        h = `${scores}<div class="center grow"><button class="buzzer" data-a="buzz"><span>BUZZ</span></button>
          <p class="muted">Drück, sobald du den Song erkennst!</p>
          ${s.demo ? '<p class="muted small">Demo-Modus: Songinfo steht auf dem TV</p>' : ''}
          <button class="btn small secondary" data-a="giveup">🤷 Keiner weiß es – auflösen</button></div>`;
        break;
      case 'spin':
        h = `${scores}<div class="center grow"><h2>${isMe ? 'Du warst am schnellsten!' : nm(bz) + ' hat gebuzzert!'}</h2>
          <div class="spinner"></div><p class="muted">Schau auf den Fernseher – das Licht entscheidet die Kategorie …</p></div>`;
        break;
      case 'answer':
        if (isMe) {
          h = `${scores}<div class="center grow"><div class="cat-big pop">${cat.icon}<div>${cat.name}</div></div>
            <p class="hint">${cat.id === 'sing' ? 'Sing den Song weiter!' : esc(cat.hint) + ' – sag es laut!'}</p>
            <p class="muted">Die anderen bewerten deine Antwort.</p></div>`;
        } else {
          h = `${scores}<div class="center grow"><p class="muted">${nm(bz)} muss:</p><div class="cat-big pop">${cat.icon}<div>${cat.name}</div></div>
            <div class="solution glass"><div class="muted small">Lösung (nur für dich)</div><div class="sol">${esc(s.judge.answer)}</div></div>
            ${cat.id === 'sing' ? `<button class="btn secondary" data-a="orig">${s.judge.orig ? '⏸ Original stoppen' : '▶ Original zum Vergleich'}</button>` : ''}
            <p>Hat ${nm(bz)} das richtig gemacht?</p>
            <div class="judge"><button class="btn bad" data-a="no">✗ Falsch</button><button class="btn good" data-a="ok">✓ Richtig</button></div></div>`;
        }
        break;
      case 'place':
        if (isMe) {
          const tl = s.timeline; let rows = '';
          const gap = (g) => `<button class="gap ${s.sel === g ? 'sel' : ''}" data-g="${g}">${s.sel === g ? '🎵 Hier einordnen' : '＋ hier'}</button>`;
          tl.forEach((c, j) => { rows += gap(j) + `<div class="tcard"><b>${c.y}</b><span>${esc(c.t)} · ${esc(c.a)}</span></div>`; });
          rows += gap(tl.length);
          h = `<div class="place"><h2>Wann kam der Song raus?</h2><p class="muted">Tippe auf die Lücke, wo er hingehört.</p>
            <div class="vtl"><div class="edge">früher ↑</div>${rows}<div class="edge">↓ später</div></div>
            <button class="btn wide sticky" data-a="place" ${s.sel === null || s.sel === undefined ? 'disabled' : ''}>Festlegen</button></div>`;
        } else {
          h = `${scores}<div class="center grow"><h2>${nm(bz)} ordnet ein …</h2><div class="spinner"></div><p class="muted">Gleich wird aufgelöst.</p></div>`;
        }
        break;
      case 'reveal':
      case 'won': {
        const r = s.reveal || {};
        let res;
        if (r.answerOk === null || r.answerOk === undefined) res = 'Keiner wusste es';
        else if (!r.answerOk) res = (isMe ? 'Deine Antwort war' : esc(bz.name) + 's Antwort war') + ' falsch';
        else if (r.placeOk) res = (isMe ? 'Richtig! Die Karte gehört dir 🎉' : esc(bz.name) + ' bekommt die Karte');
        else res = 'Falsch eingeordnet – Karte weg';
        const won = s.phase === 'won';
        h = `${scores}<div class="center grow">
          ${won ? `<div class="trophy">🏆</div><h2>${s.winner === s.me ? 'Du hast gewonnen!' : nm(s.players[s.winner]) + ' hat gewonnen!'}</h2>` : ''}
          <div class="rcard pop">${r.img ? `<img src="${esc(r.img)}" alt="">` : ''}<div><div class="yr">${r.y}</div><b>${esc(r.t)}</b><div class="muted">${esc(r.a)}</div></div></div>
          <p class="hint ${r.placeOk ? 'good-t' : ''}">${res}</p>
          ${won ? '<button class="btn wide" data-a="again">Nochmal spielen</button>' : '<button class="btn wide" data-a="next">Nächster Song ▶</button>'}</div>`;
        break;
      }
    }
    el.innerHTML = h;
    el.querySelectorAll('[data-a]').forEach((b) => b.onclick = () => act(b.dataset.a));
    el.querySelectorAll('[data-g]').forEach((b) => b.onclick = () => { S.sel = +b.dataset.g; send({ t: 'sel', g: S.sel }); lastKey = ''; render(); });
    const sel = el.querySelector('.gap.sel'); if (sel && s.phase === 'place') sel.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
  function act(a) {
    switch (a) {
      case 'buzz': send({ t: 'buzz' }); document.querySelector('.buzzer')?.classList.add('pressed'); break;
      case 'ok': send({ t: 'judge', ok: true }); break;
      case 'no': send({ t: 'judge', ok: false }); break;
      case 'place': if (S.sel !== null && S.sel !== undefined) send({ t: 'place', g: S.sel }); break;
      default: send({ t: a });
    }
  }
})();
