// Handy-Ansicht: Einstellungen, Buzzer, Bewerten, Klauen, Einordnen, Statistik
(() => {
  const { CATS, esc } = MQ;
  const $ = (id) => document.getElementById(id);
  const pid = localStorage.getItem('mq_pid') || MQ.uid();
  localStorage.setItem('mq_pid', pid);
  let code = (new URLSearchParams(location.search).get('r') || localStorage.getItem('mq_code') || '').toUpperCase();
  let name = localStorage.getItem('mq_name') || '';
  let guessY = null, guessRound = -1;
  let peer = null, conn = null, S = null, wantConn = false, retryT = null, menuOpen = false, confirmEnd = false;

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
    $('main').innerHTML = '<div class="center grow"><div class="spinner"></div><p class="muted">Verbinde mit dem Fernseher …</p></div>';
    connect();
  };
  if (code && name) $('btnJoin').click();

  // ---------- Darstellung ----------
  let lastKey = '';
  function render() {
    if (!S) return;
    const s = S, me = s.players[s.me], el = $('main');
    document.body.style.setProperty('--me', me.color);
    // Beim Jahr-Tippen nicht neu zeichnen, nur weil andere getippt haben (sonst springt der Regler)
    const ks = { ...s };
    if (s.guess) ks.guess = { ...s.guess, now: 0, done: s.guess.mine == null ? [] : s.guess.done };
    if (s.offer) ks.offer = { ...s.offer, now: 0 };
    const key = JSON.stringify([ks, menuOpen, confirmEnd]);
    const cnt = $('main').querySelector('.gcount');
    if (cnt && s.guess) cnt.textContent = `${s.guess.done.length}/${s.players.length} haben getippt`;
    if (key === lastKey) return;
    lastKey = key;
    const P = (i) => s.players[i];
    const nm = (i) => `<b style="color:${P(i).color}">${esc(P(i).name)}</b>`;
    const isMe = s.answerer === s.me;
    const cat = CATS.find((c) => c.id === s.cat);
    const many = s.players.length > 4;
    const scores = `<div class="mini-scores ${many ? 'many' : ''}">${s.players.map((p) => `<span style="--c:${p.color}"><i class="dot ${p.online ? 'on' : 'off'}"></i>${esc(p.name)} <b>${p.count}</b>${many ? '' : '/' + s.target}${s.settings.steal && s.mode !== 'party' ? `<em class="jk ${p.joker ? '' : 'gone'}">🃏</em>` : ''}${s.settings.sing && s.mode !== 'party' ? `<em class="jk ${p.sj ? '' : 'gone'}">🎤</em>` : ''}</span>`).join('')}
      ${s.phase !== 'lobby' ? '<button class="menu-btn" data-a="menu">☰</button>' : ''}</div>`;
    let h = '';
    switch (s.phase) {
      case 'lobby': {
        const st = s.settings, duel = s.mode === 'duel';
        const teamBox = duel ? `<div class="glass my-team" style="--c:${me.color}"><div>Du spielst für <b style="color:${me.color}">${esc(me.name)}</b></div>
            <button class="btn small secondary" data-a="team">⇄ Team wechseln</button></div>
          <div class="teams ${s.players.length === 3 ? 'three' : ''}">${s.players.map((p) => `<div class="team-box" style="--c:${p.color}"><b>${esc(p.name)}</b>${p.who.map((w) => `<span>${esc(w)}</span>`).join('') || '<span class="muted">noch leer</span>'}</div>`).join('')}</div>`
          : `${me.team > 1 ? `<p class="muted small">Ihr seid ein Team mit ${me.team} Handys – jedes Handy kann buzzern.</p>` : ''}
          <div class="list ${s.players.length > 4 ? 'many' : ''}">${s.players.map((p) => `<div class="lp" style="--c:${p.color}">${esc(p.name)}${p.team > 1 ? ` <small class="muted">${p.team} 📱</small>` : ''}</div>`).join('')}</div>`;
        const ready = duel ? s.players.length === (st.teams === 3 ? 3 : 2) && s.players.every((p) => p.team > 0) : s.players.length > 0;
        h = `<div class="center lobby-ph"><h2>Hi ${duel ? esc(name) : nm(s.me)}!</h2>
          <div class="sec-title">Spielmodus</div>
          <div class="modes-ph">${MQ.modesHtml(s.mode)}</div>
          ${teamBox}
          <div class="sec-title">Einstellungen</div>
          <div class="glass settings">${MQ.settingsHtml(st)}
            <div class="muted small">${s.pool} Songs${s.fresh != null ? ' (' + s.fresh + ' noch nicht gehört)' : ''} · ${s.demo ? 'ohne Musik (Spotify am iPad nicht verbunden)' : 'Musik über Spotify'}</div>
          </div>
          <div class="sticky-pad"></div>
          <button class="btn wide sticky" data-a="start" ${ready ? '' : 'disabled'}>${ready ? 'Spiel starten' : 'Jedes Team braucht ein Handy'}</button></div>`;
        break;
      }
      case 'guess': {
        const g = s.guess || {};
        const ready = s.status === 'playing' || s.status === 'demo';
        if (s.status === 'error') {
          h = `${scores}<div class="center grow"><div class="err-box glass"><b>Musik hakt</b><p>${esc(s.err)}</p></div>
            <button class="btn wide" data-a="retry">Nochmal versuchen</button>
            <button class="btn secondary wide" data-a="skip">Anderen Song nehmen</button></div>`;
          break;
        }
        const left = g.until ? Math.max(0, g.until - g.now) : 0;
        const clock = left ? `<div class="steal-clock" style="--ms:${left}ms"><i></i></div>` : '';
        const done = (g.done || []).length;
        if (g.mine != null) {
          h = `${scores}<div class="center grow"><div class="cat-big pop">🗓️<div>${g.mine}</div></div>
            <h2>Tipp abgegeben ✓</h2><p class="muted">${done}/${s.players.length} haben getippt – gleich wird aufgelöst.</p>${clock}</div>`;
          break;
        }
        if (guessY === null || guessRound !== s.round) { guessY = 2005; guessRound = s.round; }
        h = `${scores}<div class="center grow guess">
          <p class="muted">${ready ? 'Aus welchem Jahr ist der Song?' : 'Song lädt …'}</p>
          <div class="year-big" id="yearBig">${guessY}</div>
          <div class="year-row"><button class="btn secondary yr-btn" data-y="-1">−</button>
            <input type="range" id="yearRange" min="${g.min}" max="${g.max}" value="${guessY}">
            <button class="btn secondary yr-btn" data-y="1">＋</button></div>
          <div class="chips decs">${MQ.DECADES.map((d) => `<button class="chip" data-dec="${d}">${d === 1960 ? "60er" : String(d).slice(2) + "er"}</button>`).join('')}</div>
          <button class="btn wide" data-a="guess" ${ready ? '' : 'disabled'}>Tipp abgeben</button>
          ${clock}<p class="muted small gcount">${done}/${s.players.length} haben getippt</p></div>`;
        break;
      }
      case 'listen':
        if (s.status === 'error') {
          h = `${scores}<div class="center grow"><div class="err-box glass"><b>Musik hakt</b><p>${esc(s.err)}</p></div>
            <button class="btn wide" data-a="retry">Nochmal versuchen</button>
            <button class="btn secondary wide" data-a="skip">Anderen Song nehmen</button></div>`;
        } else {
          const ready = s.status === 'playing' || s.status === 'demo';
          h = `${scores}<div class="center grow"><button class="buzzer" data-a="buzz" ${ready ? '' : 'disabled'}><span>${ready ? 'BUZZ' : '…'}</span></button>
            <p class="muted">${ready ? 'Drück, sobald du den Song erkennst!' : 'Song lädt …'}</p>
            ${s.demo ? '<p class="muted small">Demo-Modus: Songinfo steht auf dem TV</p>' : ''}
            <button class="btn small secondary" data-a="giveup">🤷 Keiner weiß es – auflösen</button></div>`;
        }
        break;
      case 'spin':
        h = `${scores}<div class="center grow"><h2>${s.buzzer === s.me ? (s.buzzName ? esc(s.buzzName) + ' war für euch am schnellsten!' : 'Du warst am schnellsten!') : (s.buzzName ? esc(s.buzzName) + ' (' + nm(s.buzzer) + ')' : nm(s.buzzer)) + ' hat gebuzzert!'}</h2>
          <div class="spinner"></div><p class="muted">Schau auf den Fernseher – das Licht entscheidet die Kategorie …</p></div>`;
        break;
      case 'answer': {
        const thief = s.stolen && s.answerer !== s.buzzer;
        if (isMe && !s.judge) {
          h = `${scores}<div class="center grow">${thief ? '<div class="steal-badge">🃏 Du klaust!</div>' : ''}<div class="cat-big pop">${cat.icon}<div>${cat.name}</div></div>
            <p class="hint">${cat.id === 'sing' ? 'Sing den Song weiter!' : esc(cat.hint) + ' – sag es laut!'}</p>
            <p class="muted">${s.players.length === 2 ? nm(s.me === 0 ? 1 : 0) + ' bewertet deine Antwort.' : 'Die anderen bewerten deine Antwort.'}</p>
            ${s.sing && s.sing.on ? '<div class="sing-badge pop">🎤 Der Song läuft – sing mit!</div>' : ''}
            ${s.sing && s.sing.can ? '<button class="btn wide sing-btn" data-a="singjoker">🎤 Mitsing-Joker einsetzen<small>Der Song läuft beim Singen mit · 1× pro Spiel</small></button>' : ''}
            ${!thief && me.count > 1 ? '<p class="muted small">⚠️ Falsch = deine neueste Karte ist weg</p>' : ''}</div>`;
        } else {
          const j = s.judge;
          const quickSteal = !isMe && j.canSteal && !j.peeked && s.players.length === 2;
          const sol = j.peeked
            ? `<div class="solution glass"><div class="muted small">Lösung</div><div class="sol">${esc(j.answer)}</div></div>`
            : `<button class="btn secondary wide" data-a="peek">👁 Lösung zeigen${j.canSteal ? ' <small>(dann kein Klauen)</small>' : ''}</button>`;
          h = `${scores}<div class="center grow"><p class="muted">${isMe ? 'Bewerte dich selbst:' : nm(s.answerer) + (thief ? ' klaut und muss:' : ' muss:')}</p>
            <div class="cat-big pop">${cat.icon}<div>${cat.name}</div></div>
            ${sol}
            ${j.singAlong ? '<p class="hint">🎤 Mitsing-Joker: Der Song läuft mit</p>' : ''}
            ${cat.id === 'sing' && !j.singAlong ? `<button class="btn secondary" data-a="orig">${j.orig ? '⏸ Original stoppen' : '▶ Original zum Vergleich'}${j.peeked || !j.canSteal ? '' : ' <small>(dann kein Klauen)</small>'}</button>` : ''}
            <p>${isMe ? 'Lagst du richtig?' : 'Hat ' + nm(s.answerer) + ' das richtig gemacht?'}</p>
            <div class="judge"><button class="btn bad" data-a="no">✗ Falsch</button><button class="btn good" data-a="ok">✓ Richtig</button></div>
            ${quickSteal ? '<button class="btn wide steal-now" data-a="judgesteal">🃏 Falsch – ich klaue!<small>Du weißt es besser? Dann antworte direkt selbst</small></button>' : ''}
            ${j.victim ? '<button class="btn small secondary" data-a="mine">↩ Meine Antwort war doch richtig</button>' : ''}
            ${j.canSteal && !j.peeked ? (s.players.length > 2
              ? '<p class="muted small">Tipp: Lass jemand anderen bewerten – wer die Lösung nicht sieht und nicht bewertet, darf bei „Falsch“ mit 🃏 klauen.</p>'
              : '<p class="muted small">Tipp: Wenn du sicher bist, dass es falsch ist, schau die Lösung nicht an – sonst ist Klauen weg.</p>') : ''}</div>`;
        }
        break;
      }
      case 'stealOffer': {
        const o = s.offer || { open: [], to: [] };
        const left = o.until ? Math.max(0, o.until - o.now) : 0;
        const clock = left ? `<div class="steal-clock" style="--ms:${left}ms"><i></i></div>` : '';
        const undo = o.undo ? '<button class="btn small secondary" data-a="undo">↩ Vertippt – war doch richtig</button>' : '';
        if (o.mine) {
          h = `${scores}<div class="center grow"><div class="trophy">🃏</div><h2>Klauen?</h2>
            <p>Du darfst selbst antworten: <b>${cat.icon} ${cat.name}</b>.</p>
            ${o.open.length > 1 ? '<p class="hint">Schnell sein: Wer zuerst drückt, ist dran!</p>' : ''}
            <p class="muted small">Richtig → du ordnest den Song bei dir ein und behältst den Joker.<br>Falsch → dein Klau-Joker ist für dieses Spiel weg.</p>
            <button class="btn wide" data-a="steal">🃏 Ja, ich klaue!</button>
            <button class="btn secondary wide" data-a="nosteal">${o.open.length > 1 ? 'Nein, ich passe' : 'Nein, auflösen'}</button>
            ${clock}${undo}</div>`;
        } else {
          const who = o.open.map(nm).join(', ');
          h = `${scores}<div class="center grow"><h2>${o.open.length === 1 ? who + ' überlegt zu klauen …' : 'Wer klaut? ' + who}</h2>
            <div class="spinner"></div>${clock}${undo}</div>`;
        }
        break;
      }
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
          h = `${scores}<div class="center grow"><h2>${nm(s.answerer)} ordnet ein …</h2><div class="spinner"></div><p class="muted">Gleich wird aufgelöst.</p></div>`;
        }
        break;
      case 'reveal': {
        const r = s.reveal || {};
        h = `${scores}<div class="center grow">
          <div class="rcard pop">${r.img ? `<img src="${esc(r.img)}" alt="">` : ''}<div><div class="yr">${r.y}</div><b>${esc(r.t)}</b><div class="muted">${esc(r.a)}</div></div></div>
          <p class="hint">${esc(r.text)}</p>
          ${s.party ? `<div class="party-list">${s.party.map((x) => `<div class="${x.win ? 'win' : ''}" style="--c:${P(x.i).color}"><b>${esc(P(x.i).name)}</b><span>${x.y}</span><em>${x.d === 0 ? '🎯 exakt' : '±' + x.d}</em></div>`).join('')}</div>` : ''}
          <button class="btn wide" data-a="next">Nächster Song ▶</button></div>`;
        break;
      }
      case 'won': {
        const rows = [...s.stats].sort((a, b) => b.cards - a.cards);
        h = `<div class="center grow"><div class="trophy">🏆</div><h2>${s.winner === s.me ? (s.mode === 'duel' ? 'Euer Team hat gewonnen!' : 'Du hast gewonnen!') : nm(s.winner) + ' hat gewonnen!'}</h2>
          ${(s.awards || []).length ? `<div class="awards-ph">${s.awards.map((a) => `<div class="glass" style="--c:${a.color}"><span>${a.ic}</span><div><small class="muted">${esc(a.t)}</small><b style="color:${a.color}">${esc(a.name)}</b></div></div>`).join('')}</div>` : ''}
          <div class="stat-cards">${rows.map((r) => `<div class="glass stat-card" style="--c:${r.color}"><div class="sc-head"><b style="color:${r.color}">${esc(r.name)}</b><span class="big">${r.cards} 🎵</span></div>
            ${r.who ? `<div class="muted small">${esc(r.who)}</div>` : ''}
            <div class="sc-grid">${r.cells.map((c) => `<span>${esc(c[0])}</span><b>${esc(c[1])}</b>`).join('')}</div></div>`).join('')}</div>
          <button class="btn wide" data-a="again">Nochmal spielen</button>
          <button class="btn secondary wide" data-a="end">Zurück zum Menü</button></div>`;
        break;
      }
    }
    if (menuOpen && s.phase !== 'lobby') {
      h += `<div class="sheet-bg" data-a="menu"></div><div class="sheet glass">
        <button class="btn secondary wide" data-a="skip">⏭ Song überspringen</button>
        ${confirmEnd ? `<p class="muted small">Wirklich beenden? Der aktuelle Spielstand geht verloren.</p>
        <button class="btn bad wide" data-a="end">Ja, Spiel beenden</button>`
        : '<button class="btn bad wide" data-a="askend">Spiel beenden (zur Lobby)</button>'}
        <button class="btn wide" data-a="menu">Zurück</button></div>`;
    }
    el.innerHTML = h;
    el.querySelectorAll('[data-a]').forEach((b) => b.onclick = () => act(b.dataset.a));
    el.querySelectorAll('[data-set]').forEach((b) => b.onclick = () => send({ t: 'set', key: b.dataset.set, val: b.dataset.v }));
    el.querySelectorAll('[data-g]').forEach((b) => b.onclick = () => { S.sel = +b.dataset.g; send({ t: 'sel', g: S.sel }); lastKey = ''; render(); });
    const rng = el.querySelector('#yearRange');
    const setY = (y) => { guessY = Math.max(+rng.min, Math.min(+rng.max, y)); rng.value = guessY; el.querySelector('#yearBig').textContent = guessY; };
    if (rng) {
      rng.oninput = () => setY(+rng.value);
      el.querySelectorAll('[data-y]').forEach((b) => b.onclick = () => setY(guessY + +b.dataset.y));
      el.querySelectorAll('[data-dec]').forEach((b) => b.onclick = () => setY(+b.dataset.dec + 5));
    }
    const sel = el.querySelector('.gap.sel'); if (sel && s.phase === 'place') sel.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
  function act(a) {
    switch (a) {
      case 'menu': menuOpen = !menuOpen; confirmEnd = false; lastKey = ''; render(); break;
      case 'askend': confirmEnd = true; lastKey = ''; render(); break;
      case 'buzz': send({ t: 'buzz' }); document.querySelector('.buzzer')?.classList.add('pressed'); break;
      case 'ok': send({ t: 'judge', ok: true }); break;
      case 'no': send({ t: 'judge', ok: false }); break;
      case 'judgesteal': send({ t: 'judgesteal' }); break;
      case 'mine': send({ t: 'mine' }); break;
      case 'place': if (S.sel !== null && S.sel !== undefined) send({ t: 'place', g: S.sel }); break;
      case 'guess': send({ t: 'guess', y: guessY }); break;
      case 'skip': case 'end': menuOpen = false; confirmEnd = false; send({ t: a }); break;
      default: send({ t: a });
    }
  }
})();
