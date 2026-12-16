// TV-Ansicht (läuft auf dem iPad, per AirPlay auf den Fernseher gespiegelt).
// Bedient wird alles über die Handys – am iPad muss nur einmal „Los geht's“ getippt werden.
(() => {
  const { CATS, COLORS, MAX_PLAYERS, Sfx, esc } = MQ;
  const $ = (id) => document.getElementById(id);
  const SAVE_KEY = 'mq_game';
  const DECADES = [1970, 1980, 1990, 2000, 2010, 2020];

  // ---------- Zustand ----------
  function fixSettings(st) { const old = !st || st.sv !== 2; st = { ...defaultSettings(), ...st }; if (old) { st.sv = 2; st.start = 'rand'; } st.decades = (st.decades || []).filter((d) => DECADES.includes(d)); if (!st.decades.length) st.decades = DECADES.slice(); return st; }
  const defaultSettings = () => ({ sv: 2, target: 10, start: 'rand', lang: 'all', decades: DECADES.slice(), demo: false });
  const freshStats = () => ({ buzz: 0, right: 0, wrong: 0, placeOk: 0, placeBad: 0, steals: 0, stealOk: 0, lost: 0, fastest: null });
  let G = null;
  G = newGame();
  function newGame(keepPlayers) {
    const old = G;
    return {
      v: 2, phase: 'lobby',
      players: keepPlayers && old ? old.players.map((p) => ({ ...p, cards: [], joker: true, stats: freshStats() })) : [],
      settings: fixSettings((old && old.settings) || JSON.parse(localStorage.getItem('mq_settings') || 'null') || defaultSettings()),
      deck: [], cur: null, winner: null, round: 0, startedAt: null,
    };
  }
  const online = new Map(); // pid -> {conn, seen}
  function save() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(G)); localStorage.setItem('mq_settings', JSON.stringify(G.settings)); } catch (e) {}
  }
  const song = (id) => MQ.byId.get(id);
  const solo = () => G.players.length === 1;

  // ---------- Banner ----------
  let bannerT = null;
  function banner(msg, kind = 'err', ms = 6000) {
    const b = $('banner');
    b.textContent = msg; b.className = 'banner' + (kind === 'info' ? ' info' : '');
    clearTimeout(bannerT); bannerT = setTimeout(() => b.classList.add('hidden'), ms);
  }

  // ---------- Verbindung (PeerJS) ----------
  let peer = null, roomCode = localStorage.getItem('mq_room') || MQ.randomCode(), idTries = 0;
  function openRoom() {
    localStorage.setItem('mq_room', roomCode);
    $('roomCode').textContent = roomCode; $('roomCode2').textContent = roomCode;
    const url = new URL('play.html', location.href); url.search = '?r=' + roomCode;
    $('joinUrl').textContent = url.href.replace(/^https?:\/\//, '');
    const qr = qrcode(0, 'M'); qr.addData(url.href); qr.make();
    $('qr').innerHTML = qr.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
    peer = new Peer(MQ.PREFIX + roomCode, MQ.peerOpts());
    peer.on('open', () => { idTries = 0; });
    peer.on('connection', onConn);
    peer.on('disconnected', () => setTimeout(() => { try { peer.reconnect(); } catch (e) {} }, 1500));
    peer.on('error', (e) => {
      if (e.type === 'unavailable-id') {
        peer.destroy();
        if (++idTries > 4) { roomCode = MQ.randomCode(); idTries = 0; }
        setTimeout(openRoom, 2500);
      } else if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) {
        banner('Verbindungsproblem – versuche es erneut …', 'info', 3000);
      }
    });
  }
  function onConn(conn) {
    conn.on('data', (m) => { try { handle(conn, m); } catch (e) { console.error(e); } });
    conn.on('close', () => {
      for (const [pid, o] of online) if (o.conn === conn) { online.delete(pid); refresh(false); }
    });
  }
  function send(conn, m) { try { if (conn && conn.open) conn.send(m); } catch (e) {} }
  setInterval(() => {
    let ch = false;
    for (const [pid, o] of online) if (Date.now() - o.seen > 9000) { online.delete(pid); ch = true; }
    if (ch) refresh(false);
  }, 3000);

  // Ein Spieler kann ein Team mit mehreren Handys sein (gleicher Name = gleiches Team)
  const members = (p) => (p.members && p.members.length ? p.members : [p.pid]);
  const isOn = (p) => members(p).some((x) => online.has(x));
  function playerIdx(pid) { return G.players.findIndex((p) => members(p).includes(pid)); }
  function addMember(p, pid) { p.members = members(p).filter((x) => x !== pid); p.members.push(pid); p.pid = p.members[0]; }

  function handle(conn, m) {
    if (m.t === 'join') {
      const nm = String(m.name || '').trim().slice(0, 16), byName = G.players.findIndex((p) => p.name.toLowerCase() === nm.toLowerCase());
      let i = playerIdx(m.pid);
      if (G.phase === 'lobby' && i >= 0 && nm && byName !== i) {
        // In der Lobby umbenannt: aus dem alten Team austreten
        const old = G.players[i]; old.members = members(old).filter((x) => x !== m.pid);
        if (!old.members.length) G.players.splice(i, 1); else old.pid = old.members[0];
        i = -1;
      }
      if (i < 0) {
        i = G.players.findIndex((p) => p.name.toLowerCase() === nm.toLowerCase());
        if (i >= 0) { addMember(G.players[i], m.pid); Sfx.play('join'); }
      }
      if (i < 0) {
        if (G.phase !== 'lobby') return send(conn, { t: 'reject', msg: 'Das Spiel läuft schon. Tritt mit demselben Namen bei, um weiterzuspielen.' });
        if (G.players.length >= MAX_PLAYERS) return send(conn, { t: 'reject', msg: `Es sind schon ${MAX_PLAYERS} Spieler/Teams da. Tipp: Mit gleichem Namen wie ein Team trittst du diesem Team bei.` });
        const used = G.players.map((p) => p.color);
        G.players.push({ pid: m.pid, members: [m.pid], name: nm || 'Spieler', color: COLORS.find((c) => !used.includes(c)) || COLORS[0], cards: [], joker: true, stats: freshStats() });
        Sfx.play('join');
      }
      online.set(m.pid, { conn, seen: Date.now() });
      return refresh();
    }
    const pid = [...online].find(([, o]) => o.conn === conn)?.[0];
    if (!pid) return;
    online.get(pid).seen = Date.now();
    const me = playerIdx(pid);
    if (me < 0) return;
    const c = G.cur;
    const canJudge = () => G.phase === 'answer' && (me !== c.answerer || solo());
    switch (m.t) {
      case 'ping': return;
      case 'start': if (G.phase === 'lobby') startGame(); return;
      case 'set': if (G.phase === 'lobby') setSetting(m.key, m.val); return;
      case 'leave': if (G.phase === 'lobby') { const p = G.players[me]; p.members = members(p).filter((x) => x !== pid); if (!p.members.length) G.players.splice(me, 1); else p.pid = p.members[0]; online.delete(pid); refresh(); } return;
      case 'buzz': return buzz(me);
      case 'peek': if (canJudge()) { if (!c.peeked.includes(me)) c.peeked.push(me); refresh(); } return;
      case 'orig': if (canJudge()) toggleOriginal(me); return;
      case 'judge': if (canJudge()) judge(!!m.ok, me); return;
      case 'steal': if (G.phase === 'stealOffer' && canStealNow(me)) steal(me); return;
      case 'nosteal': if (G.phase === 'stealOffer' && canStealNow(me)) { c.declined.push(me); if (!c.offerTo.some(canStealNow)) reveal(); else refresh(); } return;
      case 'undo': if (G.phase === 'stealOffer' && c.judgedBy === me) undoWrong(); return;
      case 'sel': if (G.phase === 'place' && me === c.answerer) { c.sel = m.g | 0; refresh(); } return;
      case 'place': if (G.phase === 'place' && me === c.answerer) place(m.g | 0); return;
      case 'giveup': if (G.phase === 'listen') { c.giveup = true; reveal(); } return;
      case 'retry': if (G.phase === 'listen' && c.status === 'error') startMusic(); return;
      case 'next': if (G.phase === 'reveal') nextRound(); return;
      case 'skip': if (['listen', 'spin', 'answer', 'stealOffer', 'place', 'reveal'].includes(G.phase)) nextRound(); return;
      case 'again': if (G.phase === 'won') { G = newGame(true); startGame(); } return;
      case 'end': endGame(); return;
    }
  }
  function setSetting(key, val) {
    const st = G.settings;
    if (key === 'target' && [5, 10, 15, 20].includes(+val)) st.target = +val;
    else if (key === 'start' && ['0', '30', 'rand'].includes(val)) st.start = val;
    else if (key === 'lang' && ['all', 'de', 'int'].includes(val)) st.lang = val;
    else if (key === 'decade' && DECADES.includes(+val)) st.decades = st.decades.includes(+val) ? st.decades.filter((x) => x !== +val) : [...st.decades, +val].sort();
    else return;
    refresh();
  }

  // ---------- Status an Handys ----------
  function viewFor(i) {
    const c = G.cur, s = c && song(c.sid);
    const v = {
      t: 'state', me: i, phase: G.phase, target: G.settings.target,
      players: G.players.map((p, k) => ({ name: p.name, color: p.color, count: p.cards.length, joker: p.joker, online: isOn(p) || k === i, team: members(p).length })),
      buzzer: c ? c.buzzer : null, answerer: c ? c.answerer : null, cat: c ? c.cat : null, winner: G.winner, demo: isDemo(),
      stolen: c ? c.stealers.length > 0 : false,
    };
    if (G.phase === 'stealOffer') {
      v.offer = { to: c.offerTo, open: c.offerTo.filter(canStealNow), mine: canStealNow(i), undo: c.judgedBy === i, until: c.offerUntil || 0, now: Date.now() };
    }
    if (G.phase === 'lobby') {
      const pl = pool(); v.settings = G.settings; v.pool = pl.length; v.fresh = pl.filter((x) => !played.has(x.id)).length;
    }
    if (G.phase === 'listen') { v.status = c.status; v.err = c.err || ''; }
    if (G.phase === 'answer' && (i !== c.answerer || solo())) {
      const peeked = c.peeked.includes(i) || solo();
      v.judge = { peeked, answer: peeked ? MQ.catAnswer(c.cat, s) : null, orig: !!c.orig, canSteal: G.players[i].joker && !c.stealers.includes(i) && !solo() };
    }
    if (G.phase === 'place' && i === c.answerer) { v.timeline = sortedCards(i).map((x) => ({ y: x.y, t: x.t, a: x.a })); v.sel = c.sel; }
    if ((G.phase === 'reveal' || G.phase === 'won') && s) v.reveal = { t: s.t, a: s.a, y: s.y, img: c.img || '', text: resultText(false) };
    if (G.phase === 'won') v.stats = statRows();
    return v;
  }
  function broadcast() {
    G.players.forEach((p, i) => {
      let v = null;
      members(p).forEach((x) => { const o = online.get(x); if (o) send(o.conn, v || (v = viewFor(i))); });
    });
  }
  function refresh(doSave = true) { if (doSave) save(); render(); broadcast(); }

  // ---------- Musik ----------
  function isDemo() { return G.settings.demo || !Spotify.connected(); }
  const musicHold = () => { if (!isDemo()) Spotify.hold().catch((e) => banner(e.message)); };
  const musicContinue = () => {
    const c = G.cur;
    if (!isDemo() && c && c.uri) Spotify.play(c.uri, c.posAtBuzz ?? c.pos0).catch((e) => banner(e.message));
  };

  // ---------- Spielablauf ----------
  function pool() {
    const st = G.settings;
    const T = window.MQ_TRACKS || {}, baked = Object.keys(T).length > 0 && !isDemo();
    return MQ.songs.filter((s) => (!baked || T[s.id]) && st.decades.includes(Math.floor(s.y / 10) * 10) && (st.lang === 'all' || (st.lang === 'de' ? s.de : !s.de)));
  }
  // Gespielte Songs merken (über alle Partien hinweg), damit sich nichts wiederholt,
  // bis die aktuelle Auswahl einmal komplett durch ist.
  const PLAYED_KEY = 'mq_played';
  const played = new Set(JSON.parse(localStorage.getItem(PLAYED_KEY) || '[]'));
  function markPlayed(id) { played.add(id); try { localStorage.setItem(PLAYED_KEY, JSON.stringify([...played])); } catch (e) {} }
  function freshDeck() {
    const inUse = new Set(G.players.flatMap((p) => p.cards));
    const ids = pool().map((s) => s.id).filter((id) => !inUse.has(id));
    let fresh = ids.filter((id) => !played.has(id));
    if (fresh.length < 30) { ids.forEach((id) => played.delete(id)); fresh = ids; } // alles gehört -> von vorn
    return MQ.shuffle(fresh);
  }
  function drawSong() {
    if (!G.deck.length) {
      G.deck = freshDeck();
      if (!G.deck.length) return null;
    }
    const id = G.deck.pop();
    markPlayed(id);
    return id;
  }
  function startGame() {
    if (!G.players.length) return;
    if (pool().length < G.players.length * 2 + 5) return banner('Zu wenige Songs für diese Auswahl – bitte mehr Jahrzehnte wählen.');
    G.players.forEach((p) => { p.cards = []; });
    G.deck = freshDeck();
    G.players.forEach((p) => { p.cards = [drawSong()]; p.joker = true; p.stats = freshStats(); });
    G.winner = null; G.round = 0; G.startedAt = Date.now();
    Sfx.stopBg();
    nextRound();
  }
  function endGame() {
    musicHold();
    G = newGame(true);
    refresh(); Sfx.startBg();
  }
  let playToken = 0;
  async function nextRound() {
    if (G.winner !== null) return;
    const sid = drawSong();
    if (!sid) { banner('Keine Songs mehr übrig.'); return; }
    G.round++;
    G.cur = { sid, uri: '', img: '', status: 'loading', err: '', pos0: 0, t0: Date.now(), posAtBuzz: null,
      buzzer: null, answerer: null, cat: null, stealers: [], peeked: [], offerTo: [], declined: [], judgedBy: null, offerUntil: 0, orig: false,
      answerOk: null, sel: null, placeOk: null, giveup: false, lost: null };
    G.phase = 'listen';
    Sfx.stopBg();
    refresh();
    await startMusic();
  }
  async function startMusic() {
    const my = ++playToken, c = G.cur, s = song(c.sid);
    if (isDemo()) { c.status = 'demo'; c.t0 = Date.now(); refresh(); return; }
    try {
      c.status = 'loading'; c.err = ''; refresh(false);
      const hit = await Spotify.findTrack(s);
      if (my !== playToken) return;
      if (!hit) { banner('„' + s.t + '“ nicht bei Spotify gefunden – nächster Song.', 'info', 3000); return nextRound(); }
      c.img = hit.img; c.uri = hit.uri;
      let pos = 0;
      if (G.settings.start === '30') pos = Math.min(30000, hit.dur * 0.3);
      if (G.settings.start === 'rand') pos = Math.floor(hit.dur * (0.28 + Math.random() * 0.22)); // Mittelteil, meist Refrain
      c.pos0 = pos;
      await Spotify.play(hit.uri, pos);
      if (my !== playToken) return;
      c.status = 'playing'; c.t0 = Date.now(); refresh();
      prefetch();
    } catch (e) {
      if (my !== playToken) return;
      c.status = 'error'; c.err = e.message; refresh();
    }
  }
  function prefetch() {
    const nx = G.deck[G.deck.length - 1];
    if (nx && !isDemo()) Spotify.findTrack(song(nx)).then((h) => { if (h && h.img) new Image().src = h.img; }).catch(() => {});
  }

  function buzz(i) {
    const c = G.cur;
    if (G.phase !== 'listen' || c.buzzer !== null || !['playing', 'demo'].includes(c.status)) return;
    c.buzzer = i; c.answerer = i;
    c.posAtBuzz = c.pos0 + (Date.now() - c.t0);
    c.cat = CATS[Math.floor(Math.random() * CATS.length)].id;
    const st = G.players[i].stats, ms = Date.now() - c.t0;
    st.buzz++; if (st.fastest === null || ms < st.fastest) st.fastest = ms;
    G.phase = 'spin';
    Sfx.play('buzz');
    musicHold();
    refresh();
    runRoulette();
  }
  function toggleOriginal(judgeIdx) {
    const c = G.cur;
    if (!c.peeked.includes(judgeIdx)) c.peeked.push(judgeIdx); // Original hören = Lösung gesehen
    c.orig = !c.orig;
    c.orig ? musicContinue() : musicHold();
    refresh();
  }
  function judge(ok, judgeIdx) {
    const c = G.cur, a = c.answerer, st = G.players[a].stats, isSteal = c.stealers.includes(a);
    if (c.orig) { c.orig = false; musicHold(); }
    if (ok) {
      st.right++; if (isSteal) st.stealOk++;
      c.answerOk = true; c.sel = null;
      Sfx.play('good'); G.phase = 'place'; Sfx.startBg(); refresh();
      return;
    }
    st.wrong++;
    if (isSteal) G.players[a].joker = false; // Klau daneben -> Joker für dieses Spiel weg
    else {
      // Strafe für falsche Antwort: neueste Karte abgeben (die Startkarte bleibt)
      const p = G.players[a];
      if (p.cards.length > 1) { c.lost = { p: a, sid: p.cards.pop() }; st.lost = (st.lost || 0) + 1; }
    }
    c.answerOk = false;
    Sfx.play('bad');
    // Wer darf klauen? Alle anderen mit Joker, die in dieser Runde noch nicht geklaut
    // und die Lösung nicht angesehen haben. Wer zuerst „Klauen“ drückt, ist dran.
    c.judgedBy = judgeIdx; c.declined = [];
    // Ab 3 Spielern darf, wer „Falsch“ gedrückt hat, nicht selbst klauen (sonst lohnt sich unfaires Bewerten).
    const many = G.players.length > 2;
    c.offerTo = solo() ? [] : G.players.map((p, j) => j).filter((j) => j !== a && !(many && j === judgeIdx) && G.players[j].joker && !c.stealers.includes(j) && !c.peeked.includes(j));
    if (c.offerTo.length) {
      G.phase = 'stealOffer';
      // Bei mehreren Klau-Kandidaten läuft eine Uhr, damit niemand den Abend aufhält
      c.offerUntil = c.offerTo.length > 1 ? Date.now() + STEAL_MS : 0;
      if (c.offerUntil) { const tok = c.t0 + ':' + c.stealers.length; setTimeout(() => { if (G.phase === 'stealOffer' && G.cur.t0 + ':' + G.cur.stealers.length === tok) reveal(); }, STEAL_MS + 300); }
      refresh();
    } else reveal();
  }
  const STEAL_MS = 15000;
  function canStealNow(j) {
    const c = G.cur;
    return !!c && c.offerTo.includes(j) && !c.declined.includes(j) && G.players[j].joker && !c.stealers.includes(j) && !c.peeked.includes(j);
  }
  // Versehentlich „Falsch“ gedrückt: im Klau-Angebot zurück zu „doch richtig“
  function undoWrong() {
    const c = G.cur, a = c.answerer, p = G.players[a], st = p.stats;
    st.wrong--; st.right++;
    if (c.stealers.includes(a)) { p.joker = true; st.stealOk++; }
    if (c.lost && c.lost.p === a) { p.cards.push(c.lost.sid); st.lost--; c.lost = null; }
    c.offerTo = []; c.judgedBy = null; c.offerUntil = 0; c.answerOk = true; c.sel = null;
    Sfx.play('good'); G.phase = 'place'; Sfx.startBg(); refresh();
  }
  function steal(i) {
    const c = G.cur;
    c.stealers.push(i); c.answerer = i; c.offerTo = []; c.judgedBy = null; c.offerUntil = 0; c.answerOk = null;
    G.players[i].stats.steals++;
    G.phase = 'answer';
    Sfx.play('land');
    refresh();
  }
  function sortedCards(i) {
    return G.players[i].cards.map(song).filter(Boolean).sort((a, b) => a.y - b.y);
  }
  function place(g) {
    const c = G.cur, s = song(c.sid), list = sortedCards(c.answerer);
    g = Math.max(0, Math.min(list.length, g));
    const left = list[g - 1], right = list[g];
    c.sel = g;
    c.placeOk = (!left || left.y <= s.y) && (!right || s.y <= right.y);
    const st = G.players[c.answerer].stats;
    if (c.placeOk) { G.players[c.answerer].cards.push(c.sid); st.placeOk++; } else st.placeBad++;
    reveal();
  }
  function reveal() {
    const c = G.cur;
    Sfx.stopBg();
    G.phase = 'reveal';
    if (c.placeOk) {
      Sfx.play('card');
      const p = G.players[c.answerer];
      if (p.cards.length >= G.settings.target) { G.winner = c.answerer; G.phase = 'won'; }
    } else if (c.placeOk === false) Sfx.play('bad');
    if (G.phase === 'won') { musicHold(); setTimeout(() => { Sfx.play('win'); Sfx.startBg(); }, 900); }
    else if (c.giveup) { /* Musik läuft ohnehin */ } else setTimeout(musicContinue, 500);
    refresh();
  }
  function resultText(html = true) {
    const c = G.cur, nm = (i) => html ? `<b style="color:${G.players[i].color}">${esc(G.players[i].name)}</b>` : G.players[i].name;
    if (c.giveup || c.answerer === null) return 'Keiner wusste es';
    const thief = c.stealers.length && c.stealers[c.stealers.length - 1] === c.answerer;
    if (c.placeOk) return `${thief ? 'Geklaut! ' : ''}${nm(c.answerer)} ordnet richtig ein und bekommt die Karte` + lostText(nm);
    if (c.placeOk === false) return `${nm(c.answerer)} hat falsch eingeordnet – Karte weg` + lostText(nm);
    if (thief) return `Klau daneben – ${nm(c.answerer)} verliert den Klau-Joker` + lostText(nm);
    return `${nm(c.answerer)} lag leider falsch` + lostText(nm);
  }
  function lostText(nm) {
    const l = G.cur.lost, s = l && song(l.sid);
    return s ? ` · ${nm(l.p)} gibt die Karte „${s.t}“ (${s.y}) ab` : '';
  }
  function statRows() {
    return G.players.map((p) => ({
      name: p.name, color: p.color, cards: p.cards.length, ...p.stats, joker: p.joker,
    }));
  }

  // ---------- Kategorie-Licht ----------
  let spinning = false;
  function runRoulette() {
    if (spinning) return;
    spinning = true;
    const target = CATS.findIndex((x) => x.id === G.cur.cat);
    const seq = []; let pos = 0, dir = 1;
    while (seq.length < 16 || pos !== target) {
      seq.push(pos);
      if (pos + dir < 0 || pos + dir > 3) dir = -dir;
      pos += dir;
      if (seq.length > 40) break;
    }
    seq.push(target);
    let k = 0;
    const step = () => {
      document.querySelectorAll('.cat-tile').forEach((t, j) => t.classList.toggle('lit', j === seq[k]));
      Sfx.play('tick');
      k++;
      if (k < seq.length) setTimeout(step, 60 + Math.pow(k / seq.length, 3) * 520);
      else setTimeout(() => {
        spinning = false;
        Sfx.play('land');
        if (G.phase === 'spin') { G.phase = 'answer'; refresh(); }
      }, 650);
    };
    setTimeout(step, 250);
  }

  // ---------- Darstellung ----------
  function show(id) { ['splash', 'lobby', 'game'].forEach((s) => $(s).classList.toggle('hidden', s !== id)); }
  let entered = false;
  function render() {
    if (!entered) return;
    if (G.phase === 'lobby') { show('lobby'); renderLobby(); return; }
    show('game');
    // Ab 4 Spielern/Teams kompakte Ansicht, damit alles auf den Fernseher passt
    $('game').classList.toggle('many', G.players.length > 3);
    renderScores(); renderStage(); renderTimelines();
  }
  function renderLobby() {
    const ps = G.players;
    $('lobbyPlayers').classList.toggle('many', ps.length > 4);
    $('lobbyPlayers').innerHTML = ps.length ? ps.map((p, i) => `
      <div class="lp pop" style="--c:${p.color}">
        <span class="dot ${isOn(p) ? 'on' : 'off'}"></span><b>${esc(p.name)}</b>${members(p).length > 1 ? `<span class="muted team-n">${members(p).length} 📱</span>` : ''}
        <button class="btn small secondary" data-kick="${i}">✕</button>
      </div>`).join('') : '<p class="muted">Noch niemand da – scannt den Code mit euren Handys.</p>';
    $('playerCount').textContent = ps.length ? `(${ps.length}/${MAX_PLAYERS})` : '';
    $('lobbyPlayers').querySelectorAll('[data-kick]').forEach((b) => b.onclick = () => { G.players.splice(+b.dataset.kick, 1); refresh(); });
    const st = G.settings;
    seg('segTarget', String(st.target)); seg('segStart', st.start); seg('segLang', st.lang);
    $('chipsDecades').innerHTML = DECADES.map((d) => `<button class="chip ${st.decades.includes(d) ? 'on' : ''}" data-d="${d}">${String(d).slice(2)}er</button>`).join('');
    $('chipsDecades').querySelectorAll('.chip').forEach((b) => b.onclick = () => setSetting('decade', b.dataset.d));
    { const pl = pool(); $('songCount').textContent = pl.length + ' Songs in der Auswahl · ' + pl.filter((x) => !played.has(x.id)).length + ' noch nicht gehört'; }
    $('chkDemo').checked = !!st.demo;
    $('btnStart').disabled = ps.length < 1;
    $('btnStart').textContent = ps.length ? 'Spiel starten (oder auf dem Handy)' : 'Warte auf Spieler …';
    renderSpotify();
  }
  function seg(id, val) { $(id).querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.v === val)); }
  function renderSpotify() {
    const ok = Spotify.connected();
    $('spStatus').innerHTML = `<span class="dot ${ok ? 'on' : ''}"></span>${ok ? 'verbunden' : 'nicht verbunden'}`;
    $('spSetup').classList.toggle('hidden', ok);
    $('spReady').classList.toggle('hidden', !ok);
    $('redirUri').textContent = Spotify.redirectUri();
    if (!$('inpClient').value) $('inpClient').value = Spotify.clientId();
  }
  async function loadDevices() {
    const sel = $('selDevice');
    try {
      const list = await Spotify.devices();
      const want = Spotify.savedDevice();
      sel.innerHTML = list.length ? list.map((d) => `<option ${d.name === want ? 'selected' : ''}>${esc(d.name)}</option>`).join('')
        : '<option value="">Kein Gerät – Spotify-App öffnen und ↻</option>';
      if (list.length && !list.some((d) => d.name === want)) {
        const tab = list.find((d) => /tablet/i.test(d.type)) || list[0];
        Spotify.setDevice(tab.name); sel.value = tab.name;
      }
    } catch (e) { sel.innerHTML = `<option value="">${esc(e.message)}</option>`; }
  }
  function renderScores() {
    $('scores').innerHTML = G.players.map((p, i) => `
      <div class="score ${G.cur && G.cur.answerer === i ? 'active' : ''}" style="--c:${p.color}">
        <span class="dot ${isOn(p) ? 'on' : 'off'}"></span>
        <b>${esc(p.name)} <span class="joker ${p.joker ? '' : 'gone'}" title="Klau-Joker">🃏</span></b><span class="cnt">${p.cards.length}<small>/${G.settings.target}</small></span>
        <div class="bar"><i style="width:${Math.min(100, (p.cards.length / G.settings.target) * 100)}%"></i></div>
      </div>`).join('');
  }
  let stageKey = '';
  function renderStage() {
    const c = G.cur, s = c && song(c.sid), st = $('stage');
    const key = JSON.stringify([G.phase, c && [c.sid, c.status, c.sel, c.orig, c.answerer, c.offerTo, c.declined, c.stealers.length, c.img]]);
    if (key === stageKey) return;
    stageKey = key;
    const tiles = (lit) => `<div class="cats">${CATS.map((k) => `<div class="cat-tile ${lit === k.id ? 'lit chosen' : ''}"><div class="ic">${k.icon}</div><div>${k.name}</div></div>`).join('')}</div>`;
    const name = (i) => `<b style="color:${G.players[i].color}">${esc(G.players[i].name)}</b>`;
    const others = (i) => G.players.length === 1 ? 'Bewerte dich selbst auf dem Handy.' : (G.players.length === 2 ? name(1 - i) + ' bewertet auf dem Handy.' : 'Die anderen bewerten auf dem Handy. Wer die Lösung nicht ansieht, darf bei „Falsch“ klauen.');
    let h = '';
    switch (G.phase) {
      case 'listen': {
        const status = {
          loading: '<p class="muted">Song wird geladen …</p>',
          demo: `<p class="demo-note">Demo-Modus ohne Musik · Tipp: <b>${esc(s.t)}</b> – ${esc(s.a)}</p>`,
          error: `<p class="err">${esc(c.err || 'Fehler')}</p><p class="muted">Auf dem Handy: „Nochmal versuchen“</p>`,
        }[c.status] || '';
        h = `<div class="center-col">
          <div class="vinyl ${c.status === 'playing' || c.status === 'demo' ? 'spin' : ''}"><div class="label"></div></div>
          <div class="eq ${c.status === 'playing' ? 'on' : ''}">${'<i></i>'.repeat(9)}</div>
          <h1 class="headline">Wer erkennt den Song?</h1>
          <p class="muted">Runde ${G.round} · Buzzert auf dem Handy!</p>
          ${status}
        </div>`;
        break;
      }
      case 'spin':
        h = `<div class="center-col"><h1 class="headline pop">${name(c.buzzer)} hat gebuzzert!</h1>${tiles(null)}<p class="muted">Das Licht entscheidet …</p></div>`;
        break;
      case 'answer': {
        const k = CATS.find((x) => x.id === c.cat), thief = c.stealers.includes(c.answerer);
        h = `<div class="center-col">
          ${thief ? `<div class="steal-badge pop">🃏 ${name(c.answerer)} klaut!</div>` : ''}
          <h1 class="headline">${name(c.answerer)}: ${k.icon} ${k.name}</h1>${tiles(c.cat)}
          <p class="hint pop">${k.id === 'sing' ? '🎙️ Sing den Song weiter – jetzt!' : esc(k.hint) + ' – laut sagen!'}</p>
          ${c.orig ? '<p class="muted">▶ Original läuft zum Vergleich …</p>' : ''}
          <p class="muted">${others(c.answerer)}</p></div>`;
        break;
      }
      case 'stealOffer': {
        const open = c.offerTo.filter(canStealNow), list = open.map(name).join(', ');
        h = `<div class="center-col"><div class="trophy">🃏</div><h1 class="headline">Klauen?</h1>
          ${open.length === 1 ? `<p class="hint">${list} kann mit dem Klau-Joker selbst antworten.</p>`
            : `<p class="hint">Wer zuerst „Klauen“ drückt, darf antworten:<br>${list}</p>`}
          <p class="muted">Klappt es, wird der Song bei dir eingeordnet. Geht es schief, ist dein Joker für dieses Spiel weg.</p>
          ${c.offerUntil ? `<div class="steal-clock" style="--ms:${Math.max(0, c.offerUntil - Date.now())}ms"><i></i></div>` : ''}</div>`;
        break;
      }
      case 'place':
        h = `<div class="center-col"><h1 class="headline">${name(c.answerer)} ordnet den Song ein</h1>
          <p class="muted">Wo gehört der Song auf den Zeitstrahl? Gewählt wird auf dem Handy.</p>
          <div class="mystery pop">?</div></div>`;
        break;
      case 'reveal': {
        const good = c.placeOk;
        h = `<div class="reveal">${bigCard(s, c)}
          <div class="center-col"><p class="result ${good ? 'good-t' : good === false || c.answerOk === false ? 'bad-t' : 'muted'}">${resultText(true)}</p>
          <p class="muted">Weiter geht's auf dem Handy: „Nächster Song“</p></div></div>`;
        break;
      }
      case 'won':
        h = `<div class="won">
          <div class="won-head"><div class="trophy pop">🏆</div><h1 class="headline">${name(G.winner)} gewinnt!</h1>
          <p class="muted">${G.round} Runden · ${((m) => m === 1 ? '1 Minute' : m + ' Minuten')(Math.max(1, Math.round((Date.now() - (G.startedAt || Date.now())) / 60000)))} · „Nochmal spielen“ auf dem Handy</p></div>
          ${statsTable()}</div>${confetti()}`;
        break;
    }
    st.innerHTML = h;
  }
  function bigCard(s, c) {
    return `<div class="big-card pop">${c.img ? `<img class="cv" src="${esc(c.img)}" alt="">` : '<div class="cv ph">♪</div>'}
      <div class="meta"><div class="yr">${s.y}</div><div class="ti">${esc(s.t)}</div><div class="ar">${esc(s.a)}</div></div></div>`;
  }
  function statsTable() {
    const rows = statRows().sort((a, b) => b.cards - a.cards);
    const fmt = (ms) => ms === null ? '–' : (ms / 1000).toFixed(1).replace('.', ',') + ' s';
    const pct = (a, b) => b ? Math.round((a / b) * 100) + ' %' : '–';
    return `<table class="stats glass"><thead><tr><th>Spieler</th><th>Karten</th><th>Gebuzzert</th><th>Antworten richtig</th><th>Einordnen richtig</th><th>Geklaut</th><th>Karten abgegeben</th><th>Schnellster Buzz</th></tr></thead><tbody>
      ${rows.map((r) => `<tr><td><b style="color:${r.color}">${esc(r.name)}</b></td><td class="big">${r.cards}</td><td>${r.buzz}</td>
        <td>${r.right}/${r.right + r.wrong} <span class="muted">(${pct(r.right, r.right + r.wrong)})</span></td>
        <td>${r.placeOk}/${r.placeOk + r.placeBad}</td><td>${r.stealOk}/${r.steals}${r.joker ? '' : ' <span class="muted">(Joker weg)</span>'}</td><td>${r.lost || 0}</td><td>${fmt(r.fastest)}</td></tr>`).join('')}
    </tbody></table>`;
  }
  function confetti() {
    let h = '<div class="confetti">';
    for (let i = 0; i < 70; i++) h += `<i style="left:${Math.random() * 100}%;background:${COLORS[i % COLORS.length]};animation-delay:${Math.random() * 3}s;animation-duration:${3 + Math.random() * 3}s"></i>`;
    return h + '</div>';
  }
  function renderTimelines() {
    const c = G.cur;
    $('timelines').classList.toggle('hidden', G.phase === 'won');
    $('timelines').innerHTML = G.players.map((p, i) => {
      const list = sortedCards(i);
      const placing = G.phase === 'place' && c.answerer === i;
      const isNew = (G.phase === 'reveal' || G.phase === 'won') && c.placeOk && c.answerer === i;
      let cards = '';
      list.forEach((s, j) => {
        if (placing) cards += gap(j, c.sel);
        cards += `<div class="tcard ${isNew && s.id === c.sid ? 'new pop' : ''}" style="--c:${p.color}"><div class="yr">${s.y}</div><div class="ti">${esc(s.t)}</div><div class="ar">${esc(s.a)}</div></div>`;
      });
      if (placing) cards += gap(list.length, c.sel);
      const focus = c && c.answerer === i && ['answer', 'place', 'reveal'].includes(G.phase);
      return `<div class="tl ${placing ? 'placing' : ''} ${focus ? 'focus' : ''}" style="--c:${p.color}"><div class="tl-name"><b>${esc(p.name)}</b></div><div class="tl-cards">${cards}</div></div>`;
    }).join('');
    const sel = $('timelines').querySelector('.gap.sel'); if (sel) sel.scrollIntoView({ inline: 'center', block: 'nearest' });
  }
  function gap(g, sel) { return `<div class="gap ${sel === g ? 'sel' : ''}">${sel === g ? '?' : ''}</div>`; }

  // ---------- Bedienelemente (nur Lobby + Notfall-Menü) ----------
  function bindSeg(id, key) { $(id).querySelectorAll('button').forEach((b) => b.onclick = () => setSetting(key, b.dataset.v)); }
  bindSeg('segTarget', 'target'); bindSeg('segStart', 'start'); bindSeg('segLang', 'lang');
  $('chkDemo').onchange = (e) => { G.settings.demo = e.target.checked; refresh(); };
  $('btnStart').onclick = () => { Sfx.init(); startGame(); };
  $('btnSpLogin').onclick = async () => {
    const id = $('inpClient').value.trim();
    if (!/^[0-9a-f]{32}$/i.test(id)) return banner('Die Client-ID ist 32 Zeichen lang (aus dem Spotify-Dashboard).');
    Spotify.setClientId(id);
    try { await Spotify.login(); } catch (e) { banner(e.message); }
  };
  $('btnSpLogout').onclick = () => { Spotify.logout(); renderSpotify(); };
  $('btnDevRefresh').onclick = loadDevices;
  $('selDevice').onchange = (e) => e.target.value && Spotify.setDevice(e.target.value);
  $('btnSpTest').onclick = async () => {
    try {
      const hit = await Spotify.findTrack(MQ.byId.get('dancing queen|abba') || MQ.songs[0]);
      await Spotify.play(hit.uri, 45000);
      banner('Läuft? Dann passt alles. (Stoppt in 8 Sekunden)', 'info', 8000);
      setTimeout(() => Spotify.hold(), 8000);
    } catch (e) { banner(e.message); loadDevices(); }
  };
  const muteBtns = ['btnMute', 'btnMuteL'];
  function syncMute() { muteBtns.forEach((id) => $(id).textContent = Sfx.muted ? '🔇' : '🔊'); }
  muteBtns.forEach((id) => $(id).onclick = () => { Sfx.setMuted(!Sfx.muted); syncMute(); });
  syncMute();
  $('btnMenu').onclick = () => $('menu').classList.remove('hidden');
  $('btnCloseMenu').onclick = () => $('menu').classList.add('hidden');
  $('btnSkipSong').onclick = () => { $('menu').classList.add('hidden'); if (G.winner === null) nextRound(); };
  $('btnEndGame').onclick = () => { $('menu').classList.add('hidden'); endGame(); };

  // ---------- Start ----------
  async function boot() {
    try { if (await Spotify.handleRedirect()) banner('Spotify verbunden ✓', 'info', 3000); } catch (e) { banner(e.message); }
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (e) {}
    if (saved && saved.v === 2) G = saved;
    else if (saved && saved.v === 1) { G.players = (saved.players || []).map((p) => ({ ...p, cards: [], joker: true, stats: freshStats() })); }
    G.settings = fixSettings(G.settings);
    G.players.forEach((p) => { p.members = members(p); });
    if (G.cur) Object.assign(G.cur, { offerTo: G.cur.offerTo || (G.cur.offer != null ? [G.cur.offer] : []), declined: G.cur.declined || [], judgedBy: G.cur.judgedBy ?? G.cur.offer ?? null, offerUntil: 0 });
    if (G.cur && G.cur.cat === 'kind') G.cur.cat = 'both'; // alte Kategorie aus gespeicherten Spielen
    if (G.phase !== 'lobby') $('btnEnter').textContent = 'Spiel fortsetzen';
    $('btnEnter').onclick = enter;
    openRoom();
    show('splash');
  }
  function enter() {
    Sfx.init(); MQ.keepAwake(); entered = true;
    // Vollbild in Safari (blendet die Adressleiste aus); als Home-Bildschirm-App ohnehin ohne Leiste
    try {
      const el = document.documentElement, fs = el.requestFullscreen || el.webkitRequestFullscreen;
      if (fs && !matchMedia('(display-mode: standalone)').matches && !(document.fullscreenElement || document.webkitFullscreenElement)) {
        const r = fs.call(el); if (r && r.catch) r.catch(() => {});
      }
    } catch (e) {}
    if (G.phase === 'listen' || G.phase === 'spin') {
      G.phase = 'listen'; Object.assign(G.cur, { buzzer: null, answerer: null, cat: null, stealers: [], peeked: [], offerTo: [], declined: [], judgedBy: null, offerUntil: 0 });
      refresh(); startMusic();
    } else if (G.phase === 'lobby') { refresh(); Sfx.startBg(); }
    else refresh();
    if (Spotify.connected()) {
      loadDevices();
      // Stille abspielen, damit die Spotify-App auf dem iPad den ganzen Abend wach bleibt
      if (!isDemo() && G.phase !== 'listen') musicHold();
    }
  }
  boot();
})();
