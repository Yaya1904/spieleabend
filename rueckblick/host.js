// Rückblick – TV-Ansicht (iPad per AirPlay auf dem Fernseher). Bedient wird alles über die Handys.
(() => {
  const { COLORS, Sfx, esc, shuffle, doy, fmtDay, fmtShort, daysTxt, DAYS, MONATE, MON3 } = RB;
  const $ = (id) => document.getElementById(id);
  const SAVE_KEY = 'rb_game';
  const THEMEN = window.RB_THEMEN;
  const EVENTS = window.RB_EVENTS.map((e, k) => ({ ...e, id: e.d + '#' + k, n: doy(e.d) }));
  const themaOf = (id) => THEMEN.find((t) => t.id === id) || { name: 'Unser Jahr', icon: '💞' };
  const LENGTHS = { kurz: 12, mittel: 20, lang: 30 };
  const MAXP = 6, OWN_MAX = 5, OWN_RANGE = 7, JOKERS = 2;
  const TYPES = {
    date: { name: 'Wann war das?', icon: '📅', how: 'Tippt das Datum ins Handy. Wer am nächsten dran ist, holt die Punkte.' },
    own: { name: 'Unser Jahr', icon: '💞', how: 'Ein Moment von euch! Wer ihn auf 7 Tage genau trifft, punktet – sonst punktet, wer ihn eingetragen hat.' },
    first: { name: 'Was war zuerst?', icon: '⚡', how: 'Zwei Ereignisse – tippt das, das früher im Jahr war.' },
    order: { name: 'Bringt sie in Reihenfolge', icon: '🔢', how: 'Vier Ereignisse – tippt sie in der richtigen Reihenfolge an.' },
  };

  // ---------- Zustand ----------
  const defaultSettings = () => ({ len: 'mittel', timer: 0, own: true, cats: Object.fromEntries(THEMEN.map((t) => [t.id, true])) });
  const freshStats = () => ({ exact: 0, errSum: 0, errN: 0, wins: 0, jokers: 0, cat: {} });
  function loadSettings() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem('rb_settings') || 'null'); } catch (e) {}
    const d = defaultSettings();
    return s ? { ...d, ...s, cats: { ...d.cats, ...(s.cats || {}) } } : d;
  }
  function newGame(keepPlayers) {
    const old = G;
    return {
      v: 1, phase: 'lobby',
      players: keepPlayers && old ? old.players.map((p) => ({ ...p, score: 0, jokers: JOKERS, stats: freshStats() })) : [],
      settings: (old && old.settings) || loadSettings(),
      plan: [], ri: 0, r: null, used: [], hist: [], note: '',
    };
  }
  let G = null;
  G = newGame();
  // Eigene Momente: nur auf diesem iPad gespeichert, nach Namen (bleiben über Spieleabende erhalten)
  let OWN = {};
  try { OWN = JSON.parse(localStorage.getItem('rb_own') || '{}') || {}; } catch (e) {}
  const ownKey = (p) => String(p.name || '').trim().toLowerCase();
  const ownOf = (p) => OWN[ownKey(p)] || [];
  function saveOwn() { try { localStorage.setItem('rb_own', JSON.stringify(OWN)); } catch (e) {} }

  const online = new Map(); // pid -> {conn, seen}
  const offSince = {};
  function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(G)); localStorage.setItem('rb_settings', JSON.stringify(G.settings)); } catch (e) {} }
  const P = (i) => G.players[i];
  const N = () => G.players.length;
  const nm = (i) => `<b style="color:${P(i).color}">${esc(P(i).name)}</b>`;
  const isOff = (i) => !online.has(P(i).pid);

  let bannerT = null;
  function banner(msg, kind = 'err', ms = 6000) {
    const b = $('banner'); b.textContent = msg; b.className = 'banner' + (kind === 'info' ? ' info' : '');
    clearTimeout(bannerT); bannerT = setTimeout(() => b.classList.add('hidden'), ms);
  }

  // ---------- Schon gespielt? (über Spieleabende hinweg) ----------
  let seen = {};
  try { seen = JSON.parse(localStorage.getItem('rb_seen') || '{}'); } catch (e) {}
  function markSeen(id) { seen[id] = Date.now(); try { localStorage.setItem('rb_seen', JSON.stringify(seen)); } catch (e) {} }
  function pool() {
    const on = EVENTS.filter((e) => G.settings.cats[e.c] !== false && !G.used.includes(e.id));
    const list = on.length >= 6 ? on : EVENTS.filter((e) => !G.used.includes(e.id));
    const un = list.filter((e) => !seen[e.id]);
    if (un.length >= 6) return un;
    return list.sort((a, b) => (seen[a.id] || 0) - (seen[b.id] || 0)).slice(0, Math.max(8, Math.ceil(list.length / 2)));
  }
  const pick1 = (a) => a[Math.floor(Math.random() * a.length)];
  function takeDate() { const e = pick1(pool()); G.used.push(e.id); return e; }
  // zwei Ereignisse, die nicht weit auseinander liegen (sonst wäre es zu leicht)
  function takeFirst() {
    const L = pool();
    for (let k = 0; k < 400; k++) {
      const a = pick1(L), b = pick1(L), gap = Math.abs(a.n - b.n);
      if (a !== b && gap >= 3 && gap <= (k < 200 ? 45 : 90)) { G.used.push(a.id, b.id); return shuffle([a, b]); }
    }
    const a = L[0], b = L.find((x) => x.n !== a.n) || L[1]; G.used.push(a.id, b.id); return shuffle([a, b]);
  }
  // vier Ereignisse in einem Zeitraum von höchstens einem halben Jahr, je mindestens 5 Tage auseinander
  function takeOrder() {
    const L = pool();
    for (let k = 0; k < 600; k++) {
      const s = shuffle(L.slice()).slice(0, 4), ns = s.map((e) => e.n).sort((a, b) => a - b);
      const span = ns[3] - ns[0], minGap = Math.min(ns[1] - ns[0], ns[2] - ns[1], ns[3] - ns[2]);
      if (minGap >= 5 && span <= (k < 300 ? 170 : 300)) { s.forEach((e) => G.used.push(e.id)); return s; }
    }
    const s = shuffle(L.slice()).slice(0, 4); s.forEach((e) => G.used.push(e.id)); return s;
  }

  // ---------- Ablauf planen ----------
  // Wie bei „Schlag den Star“ steigt der Wert: vier Stufen mit 1, 2, 3 und 4 Punkten, die letzte Runde zählt 5.
  function buildPlan() {
    const n = LENGTHS[G.settings.len] || 20, plan = [];
    const step = Math.ceil(n / 4);
    const specials = ['first', 'order'];
    for (let i = 0; i < n; i++) plan.push({ type: (i % 4 === 3 && i < n - 1) ? specials[Math.floor(i / 4) % 2] : 'date', val: i === n - 1 ? 5 : 1 + Math.floor(i / step) });
    // eigene Momente gleichmäßig verteilen (nur wenn jemand anderes raten kann)
    if (G.settings.own && N() >= 2) {
      const mine = shuffle(G.players.flatMap((p, i) => ownOf(p).map((o) => ({ ...o, by: i }))));
      const max = Math.min(mine.length, Math.floor(n / 3));
      const slots = plan.map((x, i) => i).filter((i) => plan[i].type === 'date' && i > 0 && i < n - 1);
      for (let k = 0; k < max && slots.length; k++) {
        const at = slots[Math.min(slots.length - 1, Math.round((k + 0.5) * slots.length / max))];
        slots.splice(slots.indexOf(at), 1);
        plan[at].type = 'own'; plan[at].own = mine[k];
      }
    }
    return plan;
  }
  function makeRound() {
    const pl = G.plan[G.ri], r = { type: pl.type, val: pl.val, final: G.ri === G.plan.length - 1, picks: {}, locked: {}, joker: {}, out: {}, deadline: null, res: null, at: Date.now() };
    if (pl.type === 'date') r.ev = takeDate();
    else if (pl.type === 'own') r.ev = { id: 'own', t: pl.own.t, n: doy(pl.own.d), c: 'own', by: pl.own.by, f: `Eingetragen von ${P(pl.own.by) ? P(pl.own.by).name : '?'}.` };
    else if (pl.type === 'first') r.evs = takeFirst();
    else r.evs = takeOrder();
    return r;
  }
  // Wer muss in dieser Runde tippen?
  const guessers = (r = G.r) => G.players.map((p, i) => i).filter((i) => !(r.type === 'own' && r.ev.by === i) && !r.out[i]);

  // ---------- Verbindung ----------
  let peer = null, roomCode = localStorage.getItem('rb_room') || RB.randomCode(), idTries = 0;
  function openRoom() {
    localStorage.setItem('rb_room', roomCode);
    $('roomCode').textContent = roomCode; $('roomCode2').textContent = roomCode;
    const url = new URL('play.html', location.href); url.search = '?r=' + roomCode;
    $('joinUrl').textContent = url.href.replace(/^https?:\/\//, '');
    const qr = qrcode(0, 'M'); qr.addData(url.href); qr.make();
    $('qr').innerHTML = qr.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
    peer = new Peer(RB.PREFIX + roomCode, RB.peerOpts());
    peer.on('open', () => { idTries = 0; });
    peer.on('connection', onConn);
    peer.on('disconnected', () => setTimeout(() => { try { peer.reconnect(); } catch (e) {} }, 1500));
    peer.on('error', (e) => {
      if (e.type === 'unavailable-id') { peer.destroy(); if (++idTries > 4) { roomCode = RB.randomCode(); idTries = 0; } setTimeout(openRoom, 2500); }
      else if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) banner('Verbindungsproblem – versuche es erneut …', 'info', 3000);
    });
  }
  function onConn(conn) {
    conn.on('data', (m) => { try { handle(conn, m); } catch (e) { console.error(e); } });
    conn.on('close', () => { for (const [pid, o] of online) if (o.conn === conn) { online.delete(pid); offSince[pid] = Date.now(); refresh(false); } });
  }
  function send(conn, m) { try { if (conn && conn.open) conn.send(m); } catch (e) {} }
  setInterval(() => {
    let ch = false;
    for (const [pid, o] of online) if (Date.now() - o.seen > 9000) { online.delete(pid); offSince[pid] = Date.now(); ch = true; }
    if (ch) refresh(false);
    tickRound();
  }, 1000);
  const playerIdx = (pid) => G.players.findIndex((p) => p.pid === pid);

  function handle(conn, m) {
    if (m.t === 'join') {
      let i = playerIdx(m.pid);
      if (i < 0) { i = G.players.findIndex((p) => p.name.toLowerCase() === String(m.name || '').trim().toLowerCase()); if (i >= 0 && !online.has(G.players[i].pid)) G.players[i].pid = m.pid; else if (i >= 0) i = -1; }
      if (i < 0) {
        if (G.players.length >= MAXP) return send(conn, { t: 'reject', msg: `Es spielen schon ${MAXP} Leute mit.` });
        const used = G.players.map((p) => p.color);
        G.players.push({ pid: m.pid, name: String(m.name || 'Spieler').trim().slice(0, 16) || 'Spieler', color: COLORS.find((c) => !used.includes(c)) || COLORS[0], score: 0, jokers: JOKERS, stats: freshStats() });
        if (G.phase !== 'lobby') G.note = `👋 ${G.players[G.players.length - 1].name} spielt ab jetzt mit.`;
        Sfx.play('join');
      } else if (m.name && G.phase === 'lobby') G.players[i].name = String(m.name).trim().slice(0, 16) || G.players[i].name;
      online.set(m.pid, { conn, seen: Date.now() });
      delete offSince[m.pid];
      return refresh();
    }
    const pid = [...online].find(([, o]) => o.conn === conn)?.[0];
    if (!pid) return;
    online.get(pid).seen = Date.now();
    const me = playerIdx(pid);
    if (me < 0) return;
    const r = G.r;
    switch (m.t) {
      case 'ping': return;
      case 'set': if (G.phase === 'lobby' && ['len', 'timer', 'own'].includes(m.key)) { G.settings[m.key] = m.val; refresh(); } return;
      case 'cat': if (G.phase === 'lobby') { G.settings.cats[m.id] = !!m.on; if (!THEMEN.some((t) => G.settings.cats[t.id])) G.settings.cats[m.id] = true; refresh(); } return;
      case 'ownAdd': {
        const t = String(m.text || '').trim().slice(0, 90), d = String(m.d || '');
        if (!t || !/^\d{4}-\d\d-\d\d$/.test(d) || doy(d) < 0 || doy(d) >= DAYS) return;
        const k = ownKey(P(me)), list = OWN[k] || (OWN[k] = []);
        if (list.length >= OWN_MAX) return;
        list.push({ t, d }); saveOwn(); Sfx.play('lock'); return refresh(false);
      }
      case 'ownDel': { const list = OWN[ownKey(P(me))]; if (list && list[m.i]) { list.splice(m.i, 1); saveOwn(); refresh(false); } return; }
      case 'start': if (G.phase === 'lobby') startGame(); return;
      case 'leave': if (G.phase === 'lobby') { G.players.splice(me, 1); online.delete(pid); refresh(); } return;
      case 'lock': if (G.phase === 'round' && r && guessers().includes(me)) lockIn(me, m.v); return;
      case 'unlock': if (G.phase === 'round' && r && r.locked[me]) { r.locked[me] = false; refresh(); } return;
      case 'joker': if (G.phase === 'round' && r && (r.type === 'date' || r.type === 'own') && guessers().includes(me) && !r.joker[me] && P(me).jokers > 0) useJoker(me); return;
      case 'without': if (G.phase === 'round' && r) { const i = +m.i; if (P(i) && isOff(i) && !r.locked[i]) { r.out[i] = true; G.note = `📵 ${P(i).name} setzt diese Runde aus.`; checkAll(); } } return;
      case 'next': if (G.phase === 'reveal' && Date.now() - (r.res.at || 0) > 3500) nextRound(); return;
      case 'skip': if (G.phase === 'round' && r && r.type !== 'own') { G.r = makeRound(); G.r.val = r.val; G.r.final = r.final; G.note = '🔄 Neue Karte gezogen.'; refresh(); } return;
      case 'endnow': if (G.phase === 'round' || G.phase === 'reveal') endGame(); return;
      case 'again': if (G.phase === 'end') { G = newGame(true); startGame(); } return;
      case 'lobby': G = newGame(true); refresh(); return;
      case 'music': if (Sfx.bgOn) Sfx.stopBg(); else Sfx.startBg(); return;
    }
  }

  // ---------- Spiel ----------
  function startGame() {
    if (!N()) return;
    G.players.forEach((p) => { p.score = 0; p.jokers = JOKERS; p.stats = freshStats(); });
    G.used = []; G.hist = []; G.note = ''; G.ri = 0;
    G.plan = buildPlan();
    G.r = makeRound();
    G.phase = 'round';
    Sfx.play('card');
    refresh();
  }
  function lockIn(i, v) {
    const r = G.r;
    if (r.type === 'date' || r.type === 'own') { v = Math.round(+v); if (!(v >= 0 && v < DAYS)) return; }
    else if (r.type === 'first') { v = +v; if (v !== 0 && v !== 1) return; }
    else { if (!Array.isArray(v) || v.length !== 4 || new Set(v).size !== 4 || v.some((x) => !(x >= 0 && x < 4))) return; v = v.map(Number); }
    r.picks[i] = v; r.locked[i] = true;
    if (G.settings.timer && !r.deadline) r.deadline = Date.now() + G.settings.timer * 1000;
    Sfx.play('lock');
    checkAll();
  }
  function useJoker(i) {
    const r = G.r, m = RB.parts(r.ev.n).m, from = Math.max(0, Math.min(9, m - Math.floor(Math.random() * 3)));
    r.joker[i] = [from, from + 2]; P(i).jokers--; P(i).stats.jokers++;
    refresh();
  }
  function checkAll() {
    const r = G.r, g = guessers();
    if (g.length && g.every((i) => r.locked[i])) return reveal();
    if (!g.length) return reveal();
    refresh();
  }
  // Zeit abgelaufen / Handy weg
  function tickRound() {
    if (!entered || G.phase !== 'round' || !G.r) return;
    const r = G.r;
    let ch = false;
    G.players.forEach((p, i) => { if (!r.locked[i] && !r.out[i] && isOff(i) && Date.now() - (offSince[p.pid] || 0) > 60000) { r.out[i] = true; ch = true; } });
    if (r.deadline && Date.now() > r.deadline) {
      guessers().forEach((i) => { if (!r.locked[i]) { if (r.picks[i] !== undefined) r.locked[i] = true; else r.out[i] = true; } });
      return reveal();
    }
    if (ch) checkAll();
  }

  // ---------- Auflösung ----------
  function reveal() {
    const r = G.r, g = guessers().filter((i) => r.locked[i]), res = { at: Date.now(), pts: {}, err: {}, winners: [], exact: [], bonus: {} };
    const add = (i, n) => { res.pts[i] = (res.pts[i] || 0) + n; P(i).score += n; };
    if (r.type === 'date' || r.type === 'own') {
      g.forEach((i) => { res.err[i] = Math.abs(r.picks[i] - r.ev.n); });
      res.exact = g.filter((i) => res.err[i] === 0);
      if (r.type === 'date') {
        const min = Math.min(...g.map((i) => res.err[i]));
        res.winners = g.length ? g.filter((i) => res.err[i] === min) : [];
        g.forEach((i) => { const st = P(i).stats, e = res.err[i]; st.errSum += e; st.errN++; const c = st.cat[r.ev.c] || (st.cat[r.ev.c] = [0, 0]); c[0] += e; c[1]++; });
      } else {
        res.winners = g.filter((i) => res.err[i] <= OWN_RANGE);
        if (!res.winners.length && P(r.ev.by)) { res.winners = [r.ev.by]; res.authorWins = true; }
      }
      res.winners.forEach((i) => add(i, r.val));
      res.exact.forEach((i) => { add(i, 1); res.bonus[i] = 1; P(i).stats.exact++; });
      G.hist.push({ id: r.ev.id, t: r.ev.t, c: r.ev.c, n: r.ev.n, own: r.type === 'own', err: { ...res.err } });
      if (r.type === 'date') markSeen(r.ev.id);
    } else if (r.type === 'first') {
      const first = r.evs[0].n <= r.evs[1].n ? 0 : 1; res.first = first;
      res.winners = g.filter((i) => r.picks[i] === first);
      res.winners.forEach((i) => add(i, r.val));
      r.evs.forEach((e) => { G.hist.push({ id: e.id, t: e.t, c: e.c, n: e.n }); markSeen(e.id); });
    } else {
      const ord = r.evs.map((e, k) => k).sort((a, b) => r.evs[a].n - r.evs[b].n); res.ord = ord;
      res.score = {}; g.forEach((i) => { res.score[i] = r.picks[i].filter((x, k) => x === ord[k]).length; });
      const max = Math.max(0, ...g.map((i) => res.score[i]));
      res.winners = max > 0 ? g.filter((i) => res.score[i] === max) : [];
      res.winners.forEach((i) => add(i, r.val));
      g.filter((i) => res.score[i] === 4).forEach((i) => { add(i, 1); res.bonus[i] = 1; res.exact.push(i); P(i).stats.exact++; });
      r.evs.forEach((e) => { G.hist.push({ id: e.id, t: e.t, c: e.c, n: e.n }); markSeen(e.id); });
    }
    res.winners.forEach((i) => P(i).stats.wins++);
    r.res = res;
    G.phase = 'reveal'; G.note = '';
    refresh();
  }
  function nextRound() {
    if (G.ri + 1 >= G.plan.length) return endGame();
    G.ri++; G.r = makeRound(); G.phase = 'round'; G.note = '';
    Sfx.play('card');
    refresh();
  }
  function endGame() { G.phase = 'end'; G.r = null; refresh(); }

  // ---------- Handy-Ansichten ----------
  const pubCard = (e) => ({ t: e.t, c: e.c, icon: themaOf(e.c).icon, cat: themaOf(e.c).name });
  function viewFor(i) {
    const r = G.r, s = G.settings;
    const v = {
      t: 'state', me: i, phase: G.phase, ri: G.ri, total: G.plan.length, now: Date.now(), note: G.note, music: Sfx.bgOn,
      players: G.players.map((p, k) => ({ name: p.name, color: p.color, score: p.score, on: !isOff(k), locked: !!(r && r.locked[k]), out: !!(r && r.out[k]) })),
      settings: { len: s.len, timer: s.timer, own: s.own, cats: s.cats }, themen: THEMEN,
      myOwn: ownOf(P(i)), ownCounts: G.players.map((p) => ownOf(p).length), jokers: P(i).jokers,
    };
    if (r && (G.phase === 'round' || G.phase === 'reveal')) {
      const q = v.r = { type: r.type, val: r.val, final: r.final, deadline: r.deadline, guess: guessers(r).includes(i), locked: !!r.locked[i], pick: r.picks[i] ?? null, joker: r.joker[i] || null };
      if (r.type === 'date' || r.type === 'own') { q.card = pubCard(r.ev); if (r.type === 'own') { q.card = { t: r.ev.t, icon: '💞', cat: 'Unser Jahr' }; q.by = r.ev.by; } }
      else q.cards = r.evs.map(pubCard);
      if (G.phase === 'reveal') {
        const res = r.res;
        q.res = { at: res.at, pts: res.pts[i] || 0, err: res.err[i] ?? null, winners: res.winners, exact: res.exact.includes(i), authorWins: !!res.authorWins, score: res.score ? res.score[i] ?? null : null, first: res.first ?? null, ord: res.ord || null };
        if (r.ev) { q.res.truth = r.ev.n; q.res.fact = r.ev.f || ''; }
        else q.res.dates = r.evs.map((e) => e.n);
      }
    }
    if (G.phase === 'end') v.end = summary();
    return v;
  }
  function broadcast() { G.players.forEach((p, i) => { const o = online.get(p.pid); if (o) send(o.conn, viewFor(i)); }); }
  function refresh(doSave = true) { if (doSave) save(); render(); broadcast(); }

  // ---------- Auswertung am Ende ----------
  function summary() {
    const rows = G.players.map((p, i) => {
      const st = p.stats, cats = Object.entries(st.cat).filter(([, v]) => v[1] >= 2).map(([c, v]) => [c, v[0] / v[1]]).sort((a, b) => a[1] - b[1]);
      return { i, name: p.name, color: p.color, score: p.score, exact: st.exact, wins: st.wins, jokers: st.jokers, avg: st.errN ? Math.round(st.errSum / st.errN) : null, best: cats[0] ? themaOf(cats[0][0]).name : null };
    }).sort((a, b) => b.score - a.score || (a.avg ?? 999) - (b.avg ?? 999));
    const ev = G.hist.filter((h) => !h.own && h.err && Object.keys(h.err).length).map((h) => ({ t: h.t, n: h.n, avg: Object.values(h.err).reduce((a, b) => a + b, 0) / Object.keys(h.err).length }));
    ev.sort((a, b) => a.avg - b.avg);
    return { rows, best: ev[0] || null, worst: ev.length > 1 ? ev[ev.length - 1] : null };
  }

  // ---------- TV-Darstellung ----------
  let entered = false, stageKey = '', lastPhase = '';
  const pos = (n) => `${((n + 0.5) / DAYS * 100).toFixed(3)}%`;
  function show(id) { ['splash', 'lobby', 'game'].forEach((s) => $(s).classList.toggle('hidden', s !== id)); }
  function render() {
    if (!entered) { show('splash'); return; }
    if (G.phase === 'lobby') { show('lobby'); renderLobby(); }
    else { show('game'); renderGame(); }
    if (G.phase !== lastPhase) { if (G.phase === 'end') { Sfx.play('end'); FX.show(12); } lastPhase = G.phase; }
  }
  function renderLobby() {
    const ps = G.players;
    $('lobbyCount').textContent = ps.length ? `${ps.length} ${ps.length === 1 ? 'Person' : 'Personen'}` : '';
    $('lobbySeats').innerHTML = ps.length ? ps.map((p, i) => `<div class="seat-l pop" style="--c:${p.color}"><span class="av">${esc(p.name[0] || '?').toUpperCase()}</span><b>${esc(p.name)}</b>${isOff(i) ? '<small class="off">offline</small>' : ''}${ownOf(p).length ? `<small class="ownc">💞 ${ownOf(p).length} ${ownOf(p).length === 1 ? 'Moment' : 'Momente'}</small>` : ''}</div>`).join('') : '<div class="muted empty">Scannt den Code mit dem Handy, um mitzuspielen.</div>';
    const s = G.settings, n = LENGTHS[s.len];
    const cats = THEMEN.filter((t) => s.cats[t.id]).map((t) => t.icon).join(' ');
    $('lobbySettings').innerHTML = `<span class="pill">🎯 ${n} Runden · ca. ${Math.round(n * 2.2)} Min.</span><span class="pill">${cats}</span><span class="pill">⏱ ${s.timer ? s.timer + ' s' : 'ohne Zeitdruck'}</span><span class="pill">💞 ${s.own ? 'eigene Momente an' : 'eigene Momente aus'}</span>`;
  }
  function scoresHtml() {
    const r = G.r;
    return G.players.map((p, i) => `<div class="sc ${r && G.phase === 'round' && r.locked[i] ? 'lk' : ''} ${isOff(i) ? 'off' : ''}" style="--c:${p.color}"><span class="sc-n">${esc(p.name)}</span><b class="sc-p" data-i="${i}">${p.score}</b>${G.phase === 'round' && r ? `<i class="sc-st">${r.type === 'own' && r.ev.by === i ? '💞' : r.out[i] ? '📵' : r.locked[i] ? '✓' : '…'}</i>` : ''}</div>`).join('');
  }
  function months(withLabels = true) {
    let h = '';
    for (let m = 0; m < 12; m++) { const a = RB.monthStart(m), b = m < 11 ? RB.monthStart(m + 1) : DAYS; h += `<div class="mo ${m % 2 ? 'odd' : ''}" style="left:${(a / DAYS * 100).toFixed(3)}%;width:${((b - a) / DAYS * 100).toFixed(3)}%">${withLabels ? `<span>${MON3[m]}</span>` : ''}</div>`; }
    return h;
  }
  // Jahresband unten: alle aufgelösten Ereignisse als Punkte
  function bandHtml() {
    return `<div class="band-l">Euer ${RB.YEAR}</div><div class="band-tl">${months(true)}${G.hist.map((h) => `<i class="bd c-${h.c}" style="left:${pos(h.n)}" title="${esc(h.t)}"></i>`).join('')}</div>`;
  }
  function renderGame() {
    const r = G.r;
    $('scores').innerHTML = scoresHtml();
    $('band').innerHTML = bandHtml();
    $('note').textContent = G.note || '';
    if (G.phase === 'end') { $('rinfo').innerHTML = '<b>Endstand</b>'; return stage('end', endHtml); }
    const T = TYPES[r.type];
    $('rinfo').innerHTML = `<span class="ri-n">Runde ${G.ri + 1} von ${G.plan.length}</span><span class="ri-t">${T.icon} ${T.name}</span><span class="ri-v ${r.final ? 'fin' : ''}">${r.final ? '🏆 Finale · ' : ''}${r.val} ${r.val === 1 ? 'Punkt' : 'Punkte'}</span>`;
    if (G.phase === 'round') {
      stage('round' + G.ri + r.type + (r.ev ? r.ev.id : r.evs.map((e) => e.id).join()), roundHtml, true);
      $('timer').innerHTML = r.deadline ? `<span class="tm">⏱ ${Math.max(0, Math.ceil((r.deadline - Date.now()) / 1000))} s</span>` : '';
      const st = $('lockState'); if (st) st.innerHTML = lockStateHtml();
    } else if (G.phase === 'reveal') {
      $('timer').innerHTML = '';
      stage('reveal' + G.ri, revealHtml, false, playReveal);
    }
  }
  // Bühne nur neu aufbauen, wenn sich wirklich etwas ändert (sonst würden Animationen neu starten)
  function stage(key, fn, sound, after) {
    if (key === stageKey) return;
    const instant = !stageKey && G.phase === 'reveal'; // nach einem Neuladen ohne Animation
    stageKey = key;
    const el = $('stage'); el.className = 'stage' + (instant ? ' instant' : ''); el.innerHTML = fn();
    if (after) after(instant);
  }
  setInterval(() => { if (entered && G.phase === 'round' && G.r && G.r.deadline) { const t = $('timer'); if (t) { const s = Math.max(0, Math.ceil((G.r.deadline - Date.now()) / 1000)); t.innerHTML = `<span class="tm ${s <= 5 ? 'hot' : ''}">⏱ ${s} s</span>`; if (s <= 5 && s > 0) Sfx.play('tick'); } } }, 1000);
  function lockStateHtml() {
    const r = G.r, g = guessers();
    const waiting = g.filter((i) => !r.locked[i]);
    if (!waiting.length) return '';
    return `<span class="muted">Noch nicht festgelegt: ${waiting.map(nm).join(', ')}</span>`;
  }
  function cardHtml(e, k, big) {
    const th = e.c === 'own' ? { icon: '💞', name: 'Unser Jahr' } : themaOf(e.c);
    return `<div class="ev ${big ? 'big' : ''} c-${e.c}" style="--d:${k * 120}ms">${k !== undefined && !big ? `<span class="ev-l">${'ABCD'[k]}</span>` : ''}<div class="ev-cat">${th.icon} ${esc(th.name)}</div><div class="ev-t">${esc(e.t)}</div></div>`;
  }
  function roundHtml() {
    const r = G.r, T = TYPES[r.type];
    let h = '';
    if (r.type === 'date' || r.type === 'own') {
      h = `<div class="cardwrap">${cardHtml(r.ev, 0, true)}</div>`;
      if (r.type === 'own') h += `<div class="ownby">Ein Moment von ${nm(r.ev.by)} – die anderen raten.</div>`;
      h += `<div class="tl big">${months(true)}</div>`;
    } else if (r.type === 'first') {
      h = `<div class="duo">${cardHtml(r.evs[0], 0)}<div class="vs">oder</div>${cardHtml(r.evs[1], 1)}</div>`;
    } else {
      h = `<div class="quad">${r.evs.map((e, k) => cardHtml(e, k)).join('')}</div>`;
    }
    return `<div class="how">${T.how}</div>${h}<div id="lockState" class="lockstate">${lockStateHtml()}</div>`;
  }
  // Stecknadeln der Spieler auf dem Zeitstrahl, bei Gedränge in mehreren Reihen
  function pinsHtml(list) {
    const rows = [];
    return list.map(({ i, n }, k) => {
      let row = 0; while ((rows[row] || []).some((x) => Math.abs(x - n) < 22)) row++;
      (rows[row] = rows[row] || []).push(n);
      return `<div class="pin p-${i}" style="left:${pos(n)};--c:${P(i).color};--row:${row};--d:${300 + k * 550}ms"><span class="pn">${esc(P(i).name)}<small>${fmtShort(n)}</small></span><i></i></div>`;
    }).join('');
  }
  function revealHtml() {
    const r = G.r, res = r.res, g = guessers().filter((i) => r.locked[i]);
    const ptsLine = () => {
      if (!res.winners.length) return '<div class="win none">Diesmal gibt es keine Punkte.</div>';
      return `<div class="win">${res.winners.map((i) => `<span style="--c:${P(i).color}">${esc(P(i).name)} <b>+${res.pts[i]}</b></span>`).join('')}${res.authorWins ? '<small>Zu weit weg – der Punkt geht an den, der es eingetragen hat!</small>' : ''}${res.exact.length ? `<small>${r.type === 'order' ? 'Perfekte Reihenfolge' : 'Volltreffer'} – ein Bonuspunkt!</small>` : ''}</div>`;
    };
    if (r.type === 'date' || r.type === 'own') {
      const t = r.ev.n, pins = g.map((i) => ({ i, n: r.picks[i] })).sort((a, b) => a.n - b.n);
      const lines = g.map((i) => { const a = Math.min(r.picks[i], t), b = Math.max(r.picks[i], t); return `<div class="gap" style="left:${pos(a)};width:calc(${pos(b)} - ${pos(a)});--c:${P(i).color}"></div>`; }).join('');
      const errs = g.map((i) => `<div class="er ${res.winners.includes(i) ? 'w' : ''}" style="--c:${P(i).color}"><b>${esc(P(i).name)}</b><span>${fmtDay(r.picks[i])}</span><em>${daysTxt(res.err[i])}</em></div>`).join('');
      return `<div class="cardwrap small">${cardHtml(r.ev, 0, true)}</div>
        <div class="tl big rev">${months(true)}${pinsHtml(pins)}<div class="gaps">${lines}</div><div class="truth" style="left:${pos(t)}"><i></i><span>${fmtDay(t)}</span></div></div>
        <div class="after"><div class="errs">${errs}</div>${ptsLine()}${r.ev.f ? `<div class="fact">💡 ${esc(r.ev.f)}</div>` : ''}<div class="nextp">Weiter geht's am Handy ▶</div></div>`;
    }
    if (r.type === 'first') {
      const cards = r.evs.map((e, k) => {
        const who = g.filter((i) => r.picks[i] === k).map((i) => `<span class="chip" style="--c:${P(i).color}">${esc(P(i).name)}</span>`).join('');
        return `<div class="fcol ${k === res.first ? 'yes' : 'no'}">${cardHtml(e, k)}<div class="fdate">${fmtDay(e.n)}</div><div class="fwho">${who}</div>${k === res.first ? '<div class="ftag">Zuerst!</div>' : ''}</div>`;
      });
      return `<div class="duo rev">${cards[0]}<div class="vs">${Math.abs(r.evs[0].n - r.evs[1].n)} Tage<br>dazwischen</div>${cards[1]}</div><div class="after">${ptsLine()}<div class="nextp">Weiter geht's am Handy ▶</div></div>`;
    }
    const ord = res.ord;
    const row = ord.map((k, j) => `<div class="oc" style="--d:${400 + j * 450}ms"><span class="on">${j + 1}</span>${cardHtml(r.evs[k], k)}<div class="fdate">${fmtDay(r.evs[k].n)}</div></div>`).join('');
    const guesses = g.map((i) => `<div class="og" style="--c:${P(i).color}"><b>${esc(P(i).name)}</b>${r.picks[i].map((x, j) => `<span class="${x === ord[j] ? 'ok' : 'bad'}">${'ABCD'[x]}</span>`).join('')}<em>${res.score[i]} von 4 richtig</em></div>`).join('');
    return `<div class="orow">${row}</div><div class="after"><div class="ogs">${guesses}</div>${ptsLine()}<div class="nextp">Weiter geht's am Handy ▶</div></div>`;
  }
  function playReveal(instant) {
    const r = G.r, el = $('stage');
    if (instant) { el.classList.add('done'); return; }
    if (r.type === 'date' || r.type === 'own') {
      const g = guessers().filter((i) => r.locked[i]);
      g.forEach((x, k) => setTimeout(() => Sfx.play('pin'), 300 + k * 550));
      const tDrum = 300 + g.length * 550 + 200, tTruth = tDrum + 1300;
      setTimeout(() => Sfx.play('drum'), tDrum);
      setTimeout(() => { el.classList.add('truthIn'); Sfx.play('truth'); }, tTruth);
      setTimeout(() => {
        el.classList.add('done'); celebrate();
      }, tTruth + 1300);
    } else {
      setTimeout(() => Sfx.play('drum'), 200);
      setTimeout(() => { el.classList.add('done'); Sfx.play('truth'); }, 1500);
      setTimeout(celebrate, 2600);
    }
  }
  function celebrate() {
    const r = G.r, res = r.res;
    if (res.exact.length) Sfx.play('bull'); else if (res.winners.length) Sfx.play('win'); else Sfx.play('bad');
    if (res.winners.length) {
      res.winners.forEach((i) => { const b = document.querySelector(`.sc-p[data-i="${i}"]`); if (b) { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); } });
      FX.show(res.exact.length ? 7 : 3, res.winners.map((i) => P(i).color));
    }
  }
  function endHtml() {
    const s = summary(), top = s.rows[0];
    const tie = s.rows.length > 1 && s.rows[1].score === top.score;
    const podium = s.rows.map((x, k) => `<div class="pod" style="--c:${x.color};--d:${300 + k * 200}ms"><span class="pl">${k + 1}.</span><b>${esc(x.name)}</b><span class="ps">${x.score} Punkte</span>
      <ul><li>🎯 ${x.exact} ${x.exact === 1 ? 'Volltreffer' : 'Volltreffer'}</li><li>🏅 ${x.wins} Runden gewonnen</li>${x.avg !== null ? `<li>📏 im Schnitt ${x.avg} Tage daneben</li>` : ''}${x.best ? `<li>⭐ stark bei ${esc(x.best)}</li>` : ''}</ul></div>`).join('');
    const ev = [s.best ? `<div class="hl"><small>Am besten erinnert</small><b>${esc(s.best.t)}</b><span>${fmtDay(s.best.n)} · im Schnitt ${Math.round(s.best.avg)} Tage daneben</span></div>` : '', s.worst ? `<div class="hl"><small>Am meisten vergessen</small><b>${esc(s.worst.t)}</b><span>${fmtDay(s.worst.n)} · im Schnitt ${Math.round(s.worst.avg)} Tage daneben</span></div>` : ''].join('');
    return `<div class="endw"><div class="champ">${tie ? 'Unentschieden!' : `🏆 ${esc(top.name)} erinnert sich am besten an ${RB.YEAR}!`}</div><div class="pods">${podium}</div><div class="hls">${ev}</div><div class="nextp">Am Handy: nochmal spielen oder zurück zur Lobby</div><div class="newyear">Frohes neues Jahr! 🎆</div></div>`;
  }

  // ---------- Feuerwerk (Canvas, läuft nur, solange Funken fliegen) ----------
  const FX = (() => {
    const cv = $('fx'), cx = cv.getContext('2d'); let parts = [], running = false, W = 0, H = 0, dpr = 1;
    function size() { dpr = Math.min(2, window.devicePixelRatio || 1); W = cv.width = innerWidth * dpr; H = cv.height = innerHeight * dpr; }
    addEventListener('resize', size); size();
    const PAL = ['#fde68a', '#f9a8d4', '#a5f3fc', '#fca5a5', '#c4b5fd', '#fdba74', '#bbf7d0'];
    function burst(x, y, cols) {
      const n = 70 + Math.floor(Math.random() * 40), col = cols || [PAL[Math.floor(Math.random() * PAL.length)]];
      for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = (1.5 + Math.random() * 3.5) * dpr; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, dec: 0.008 + Math.random() * 0.012, c: col[i % col.length], s: (1.2 + Math.random() * 1.6) * dpr }); }
      if (!running) { running = true; requestAnimationFrame(loop); }
    }
    function loop() {
      cx.globalCompositeOperation = 'source-over'; cx.clearRect(0, 0, W, H);
      cx.globalCompositeOperation = 'lighter';
      parts = parts.filter((p) => p.life > 0);
      for (const p of parts) { p.x += p.vx; p.y += p.vy; p.vy += 0.035 * dpr; p.vx *= 0.985; p.vy *= 0.985; p.life -= p.dec; cx.globalAlpha = Math.max(0, p.life); cx.fillStyle = p.c; cx.beginPath(); cx.arc(p.x, p.y, p.s, 0, 6.283); cx.fill(); }
      cx.globalAlpha = 1;
      if (parts.length) requestAnimationFrame(loop); else { running = false; cx.clearRect(0, 0, W, H); }
    }
    function show(n = 4, cols) {
      for (let k = 0; k < n; k++) setTimeout(() => { burst(W * (0.15 + Math.random() * 0.7), H * (0.12 + Math.random() * 0.35), cols && Math.random() < 0.7 ? cols.concat(['#fde68a']) : null); if (k % 2 === 0) Sfx.play('firework'); }, k * 380 + Math.random() * 200);
    }
    return { burst, show };
  })();
  // ruhiges Feuerwerk auf dem Startbild
  setInterval(() => { if (!$('splash').classList.contains('hidden') && document.visibilityState === 'visible') FX.burst(innerWidth * (0.1 + Math.random() * 0.8) * Math.min(2, devicePixelRatio || 1), innerHeight * (0.1 + Math.random() * 0.3) * Math.min(2, devicePixelRatio || 1)); }, 1600);

  // ---------- Bedienung am iPad (nur Notfall) ----------
  const muteBtns = ['btnMute', 'btnMuteL'];
  function syncMute() { muteBtns.forEach((id) => ($(id).textContent = Sfx.muted ? '🔇' : '🔊')); }
  muteBtns.forEach((id) => ($(id).onclick = () => { Sfx.setMuted(!Sfx.muted); syncMute(); }));
  syncMute();
  $('btnMusic').onclick = () => { if (Sfx.bgOn) Sfx.stopBg(); else Sfx.startBg(); };

  function boot() {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (e) {}
    if (saved && saved.v === 1 && saved.players) { G = saved; G.settings = { ...loadSettings(), ...G.settings }; }
    if (G.phase !== 'lobby') $('btnEnter').textContent = 'Spiel fortsetzen';
    $('btnEnter').onclick = enter;
    openRoom();
    show('splash');
  }
  function enter() {
    Sfx.init(); RB.keepAwake(); entered = true;
    try {
      const el = document.documentElement, fs = el.requestFullscreen || el.webkitRequestFullscreen;
      if (fs && !matchMedia('(display-mode: standalone)').matches && !(document.fullscreenElement || document.webkitFullscreenElement)) { const r = fs.call(el); if (r && r.catch) r.catch(() => {}); }
    } catch (e) {}
    Sfx.startBg();
    if (G.r && G.r.deadline) G.r.deadline = Date.now() + G.settings.timer * 1000;
    lastPhase = G.phase;
    refresh();
  }
  // Für automatische Tests
  window.__rb = { get G() { return G; }, refresh, lockIn, reveal, next: nextRound, end: endGame, enter, OWN };
  boot();
})();
