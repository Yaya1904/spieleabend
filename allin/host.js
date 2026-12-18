// Pi mal Daumen – TV-Ansicht (iPad per AirPlay auf dem Fernseher). Bedient wird alles über die Handys.
(() => {
  const { COLORS, Sfx, esc, fmt, withUnit, money, thumb, shuffle, pick } = AI;
  const $ = (id) => document.getElementById(id);
  const SAVE_KEY = 'ai_game';
  const THEMEN = window.AI_THEMEN, FRAGEN = window.AI_FRAGEN;
  const MACH = new Set(THEMEN.filter((t) => t.mach).map((t) => t.id));
  const themaOf = (id) => THEMEN.find((t) => t.id === id) || { name: '', icon: '❓' };
  const LENGTHS = { kurz: 10, mittel: 20, lang: 30, marathon: 40 };
  const MAXP = 6;
  // Sonderfragen: High-Roller (doppelter Grundeinsatz) und die Finalfrage (dreifach)
  const SPECIAL = { high: { mult: 2, name: 'High-Roller-Frage', icon: '✨', txt: 'Doppelter Grundeinsatz' }, final: { mult: 3, name: 'Finalfrage', icon: '🏆', txt: 'Dreifacher Grundeinsatz' } };
  const CREDIT = 500;

  // ---------- Zustand ----------
  const defaultSettings = () => ({ len: 'mittel', start: 1000, cats: Object.fromEntries(THEMEN.map((t) => [t.id, true])) });
  const freshStats = () => ({ won: 0, biggest: 0, bull: 0, bluff: 0, early: 0, folds: 0, allins: 0, shows: 0, closest: 0, tips: 0 });
  const TIPS = 3; // Geheimtipps pro Spieler und Spiel
  function loadSettings() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem('ai_settings') || 'null'); } catch (e) {}
    const d = defaultSettings();
    return s ? { ...d, ...s, cats: { ...d.cats, ...(s.cats || {}) } } : d;
  }
  function newGame(keepPlayers) {
    const old = G;
    return {
      v: 1, phase: 'lobby',
      players: keepPlayers && old ? old.players.map((p) => ({ ...p, stack: 0, debt: 0, stats: freshStats() })) : [],
      settings: (old && old.settings) || loadSettings(),
      deck: [], qi: 0, total: 0, btn: 0, q: null, used: [], timer: null, note: '',
    };
  }
  let G = null;
  G = newGame();
  const online = new Map(); // pid -> {conn, seen}
  const offSince = {}; // pid -> seit wann das Handy weg ist
  function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(G)); localStorage.setItem('ai_settings', JSON.stringify(G.settings)); } catch (e) {} }
  const P = (i) => G.players[i];
  const N = () => G.players.length;
  const nm = (i) => `<b style="color:${P(i).color}">${esc(P(i).name)}</b>`;

  let bannerT = null;
  function banner(msg, kind = 'err', ms = 6000) {
    const b = $('banner'); b.textContent = msg; b.className = 'banner' + (kind === 'info' ? ' info' : '');
    clearTimeout(bannerT); bannerT = setTimeout(() => b.classList.add('hidden'), ms);
  }

  // ---------- Schon gespielt? (über Spieleabende hinweg) ----------
  let seen = {};
  try { seen = JSON.parse(localStorage.getItem('ai_seen') || '{}'); } catch (e) {}
  function markSeen(key) { seen[key] = Date.now(); try { localStorage.setItem('ai_seen', JSON.stringify(seen)); } catch (e) {} }
  // bevorzugt ungespielte, sonst die am längsten nicht gespielten
  function fresh(list, keyFn) {
    const avail = list.filter((x) => !G.used.includes(keyFn(x)));
    const un = avail.filter((x) => !seen[keyFn(x)]);
    if (un.length) return un;
    return avail.sort((a, b) => (seen[keyFn(a)] || 0) - (seen[keyFn(b)] || 0)).slice(0, Math.max(3, Math.ceil(avail.length / 3)));
  }

  // ---------- Verbindung ----------
  let peer = null, roomCode = localStorage.getItem('ai_room') || AI.randomCode(), idTries = 0;
  function openRoom() {
    localStorage.setItem('ai_room', roomCode);
    $('roomCode').textContent = roomCode; $('roomCode2').textContent = roomCode;
    const url = new URL('play.html', location.href); url.search = '?r=' + roomCode;
    $('joinUrl').textContent = url.href.replace(/^https?:\/\//, '');
    const qr = qrcode(0, 'M'); qr.addData(url.href); qr.make();
    $('qr').innerHTML = qr.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
    peer = new Peer(AI.PREFIX + roomCode, AI.peerOpts());
    peer.on('open', () => { idTries = 0; });
    peer.on('connection', onConn);
    peer.on('disconnected', () => setTimeout(() => { try { peer.reconnect(); } catch (e) {} }, 1500));
    peer.on('error', (e) => {
      if (e.type === 'unavailable-id') { peer.destroy(); if (++idTries > 4) { roomCode = AI.randomCode(); idTries = 0; } setTimeout(openRoom, 2500); }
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
    awayCheck();
  }, 3000);
  // Handy weg (Akku, Funkloch)? Damit das Spiel nicht hängt: am Zug nach 20 s automatisch schieben bzw. aussteigen,
  // beim Tippen nach 60 s für diese Frage aussetzen. Die anderen können das am Handy auch sofort auslösen.
  const isOff = (i) => !online.has(P(i).pid);
  const offFor = (i) => (isOff(i) ? Date.now() - (offSince[P(i).pid] || 0) : 0);
  function awayCheck() {
    const q = G.q;
    if (!q || !entered) return;
    if (G.phase === 'bet' && q.toAct !== null && isOff(q.toAct) && offFor(q.toAct) > 20000) {
      const i = q.toAct, auto = q.bet - q.contrib[i] > 0 ? 'fold' : 'check';
      logAct(`${P(i).name} ist nicht da – ${auto === 'fold' ? 'steigt automatisch aus' : 'schiebt automatisch'}`);
      playerAct(i, auto, 0, true);
    } else if (G.phase === 'ask') {
      G.players.forEach((p, i) => { if (G.phase === 'ask' && q.ans[i] === null && !q.out[i] && isOff(i) && offFor(i) > 60000) sitOut(i); });
    }
  }
  function sitOut(i) {
    const q = G.q;
    if (!q || !P(i) || q.ans[i] !== null || q.out[i] || !isOff(i)) return;
    q.out[i] = true; q.folded[i] = true;
    logNote(`📵 ${P(i).name} setzt bei dieser Frage aus (Handy nicht verbunden).`);
    checkAnswered();
  }
  function logNote(t) { G.note = t; }
  // Neuer Spieler mitten im Spiel: sitzt bei der laufenden Frage aus
  function joinLate() {
    const q = G.q;
    if (!q) return false;
    const now = G.phase === 'ask'; // beim Tippen darf man noch einsteigen
    q.ans.push(null); q.paid.push(0); q.folded.push(!now); q.contrib.push(0); q.inv.push(0); q.tips.push(null); q.out.push(!now);
    return now;
  }
  const playerIdx = (pid) => G.players.findIndex((p) => p.pid === pid);

  function handle(conn, m) {
    if (m.t === 'join') {
      let i = playerIdx(m.pid);
      if (i < 0 && G.phase !== 'lobby') {
        i = G.players.findIndex((p) => p.name.toLowerCase() === String(m.name || '').trim().toLowerCase());
        if (i >= 0) G.players[i].pid = m.pid;
      }
      if (i < 0) {
        if (G.players.length >= MAXP) return send(conn, { t: 'reject', msg: `Der Tisch ist voll – es spielen schon ${MAXP} Leute.` });
        if (G.phase === 'end') return send(conn, { t: 'reject', msg: 'Das Spiel ist gerade vorbei. Steig in der nächsten Runde ein.' });
        const used = G.players.map((p) => p.color);
        const late = G.phase !== 'lobby';
        G.players.push({ pid: m.pid, name: String(m.name || 'Spieler').trim().slice(0, 16) || 'Spieler', color: COLORS.find((c) => !used.includes(c)) || COLORS[0], stack: late ? G.settings.start : 0, debt: 0, tipsLeft: TIPS, stats: freshStats() });
        if (late) { const now = joinLate(); logNote(`👋 ${G.players[G.players.length - 1].name} setzt sich an den Tisch${now ? ' und spielt gleich mit.' : ' und spielt ab der nächsten Frage mit.'}`); }
        Sfx.play('join');
      } else if (m.name && G.phase === 'lobby') G.players[i].name = String(m.name).slice(0, 16);
      online.set(m.pid, { conn, seen: Date.now() });
      delete offSince[m.pid];
      return refresh();
    }
    const pid = [...online].find(([, o]) => o.conn === conn)?.[0];
    if (!pid) return;
    online.get(pid).seen = Date.now();
    const me = playerIdx(pid);
    if (me < 0) return;
    const q = G.q;
    switch (m.t) {
      case 'ping': return;
      case 'set': if (G.phase === 'lobby') setSetting(m.key, m.val); return;
      case 'cat': if (G.phase === 'lobby') { G.settings.cats[m.id] = !!m.on; refresh(); } return;
      case 'start': if (G.phase === 'lobby') { if (N() < 2) banner('Für Pi mal Daumen braucht ihr mindestens zwei Handys.', 'info', 4000); else startGame(); } return;
      case 'leave': if (G.phase === 'lobby') { G.players.splice(me, 1); online.delete(pid); refresh(); } return;
      case 'ans': if (G.phase === 'ask') answer(me, m.v); return;
      case 'unans': if (G.phase === 'ask' && q.ans[me] !== null) { q.ans[me] = null; refresh(); } return;
      case 'swap': if (G.phase === 'ask') swapQuestion(); return;
      case 'skipP': if (G.phase === 'ask') sitOut(+m.i); return;
      case 'act': if (G.phase === 'bet' && q.toAct === me) playerAct(me, m.a, m.to); return;
      case 'sw': return stopwatch(m.cmd);
      case 'tip': return buyTip(me);
      case 'truth': if (G.phase === 'truth') setTruth(+m.v, me); return;
      case 'noTruth': if (G.phase === 'truth' && q.foldWin !== null) resolve(); return;
      case 'fix': if (G.phase === 'result' && q.act && q.snap) { G.players = JSON.parse(q.snap); q.pot = q.res.pot; q.truth = null; q.res = null; q.snap = null; G.phase = 'truth'; refresh(); } return;
      case 'next': if (G.phase === 'result') nextQuestion(); return;
      case 'skipQ': if (['ask', 'bet', 'runout', 'show', 'truth'].includes(G.phase)) abortQuestion(); return;
      case 'finish': if (G.phase !== 'lobby' && G.phase !== 'end') { if (q && G.phase !== 'result') refundQuestion(); endGame(); } return;
      case 'end': if (G.phase !== 'lobby') { G = newGame(true); G.players.forEach((p) => (p.stack = 0)); Sfx.stopBg(); Sfx.startBg(); refresh(); } return;
      case 'again': if (G.phase === 'end') { G = newGame(true); startGame(); } return;
    }
  }
  function setSetting(key, val) {
    const st = G.settings;
    if (key === 'len' && LENGTHS[val]) st.len = val;
    if (key === 'start' && [500, 1000, 2000].includes(+val)) st.start = +val;
    refresh();
  }

  // ---------- Fragenstapel ----------
  // Platzhalter ersetzen: {P} = Mitspieler, {GESTERN} = gestriger Wochentag
  function fill(s, who) {
    const wd = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'][(new Date().getDay() + 6) % 7];
    return String(s).replace(/\{P\}s\b/g, () => (/[sßxz]$/i.test(who) ? who + '’' : who + 's')).replace(/\{P\}/g, who).replace(/\{GESTERN\}/g, wd);
  }
  const hasYT = () => window.KB_CH && window.KB_V;
  function buildDeck() {
    const cats = G.settings.cats;
    const know = THEMEN.filter((t) => !t.mach && t.id !== 'youtube' && cats[t.id]).map((t) => t.id);
    const mach = THEMEN.filter((t) => t.mach && cats[t.id]).map((t) => t.id);
    const yt = cats.youtube && hasYT();
    const total = LENGTHS[G.settings.len] || 15;
    const slots = [];
    for (let k = 0; k < total; k++) {
      if (yt && k % 7 === 3 && know.length + mach.length) slots.push('youtube');
      else if (mach.length && know.length && k % 3 === 2) slots.push('mach');
      else if (know.length) slots.push('know');
      else if (mach.length) slots.push('mach');
      else slots.push('youtube');
    }
    G.deck = slots; G.total = total;
    // jede 6. Frage High-Roller, die letzte ist die Finalfrage
    G.special = slots.map((_, k) => (k === total - 1 ? 'final' : k % 6 === 4 ? 'high' : null));
  }
  // nächste Frage für einen Platz im Stapel auswählen (Themen abwechseln)
  function chooseFor(slot, avoidId) {
    if (slot === 'youtube') return genYT();
    const cats = G.settings.cats;
    const ids = THEMEN.filter((t) => cats[t.id] && t.id !== 'youtube' && (slot === 'mach' ? t.mach : !t.mach)).map((t) => t.id);
    const counts = {}; G.used.forEach((k) => { const f = FRAGEN.find((x) => 'q:' + x.id === k); if (f) counts[f.c] = (counts[f.c] || 0) + 1; });
    const last = G.q && G.q.c;
    const order = shuffle(ids.slice()).sort((a, b) => (counts[a] || 0) - (counts[b] || 0) + (a === last ? 1 : 0) - (b === last ? 1 : 0));
    for (const c of order) {
      const list = fresh(FRAGEN.filter((f) => f.c === c && f.id !== avoidId), (f) => 'q:' + f.id);
      if (list.length) return { f: pick(list) };
    }
    const any = fresh(FRAGEN.filter((f) => ids.includes(f.c) && f.id !== avoidId), (f) => 'q:' + f.id);
    return any.length ? { f: pick(any) } : genYT();
  }
  function genYT() {
    if (!hasYT()) return { f: pick(FRAGEN.filter((f) => !f.act)) };
    const CH = window.KB_CH;
    const V = window.KB_V.map(([id, ch, t, v, y, d, flag]) => ({ id, ch, t, v, y, flag: !!flag })).filter((v) => !v.flag && CH[v.ch] && (CH[v.ch].nv || 0) >= 4);
    const byCh = {}; V.forEach((v) => (byCh[v.ch] = byCh[v.ch] || []).push(v));
    const median = (a) => { const s = a.map((x) => x.v).sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
    const top = (k) => byCh[k].slice().sort((a, b) => b.v - a.v)[0];
    const name = (k) => CH[k].n;
    const big = (n) => AI.fmt(n >= 1e6 ? Math.round(n / 1e5) * 1e5 : n >= 1e4 ? Math.round(n / 1e3) * 1e3 : n);
    if (Math.random() < 0.6) {
      const pool = fresh(V.filter((v) => v.v >= 300000 && v.y >= 2021), (v) => 'yv:' + v.id);
      const v = pick(pool);
      return { key: 'yv:' + v.id, q: { c: 'youtube', prompt: `Wie viele Aufrufe hat dieses Video von ${name(v.ch)}?`, sub: `„${v.t}“`, img: v.id, unit: 'Aufrufe', truth: v.v,
        hints: [`Hochgeladen ${v.y}.`, `Der Kanal hat ${big(CH[v.ch].s)} Abonnenten.`, `Ein typisches Video des Kanals hat rund ${big(median(byCh[v.ch]))} Aufrufe.`], info: `${AI.fmt(v.v)} Aufrufe (Stand Dez. 2026).` } };
    }
    const ks = fresh(Object.keys(byCh).filter((k) => CH[k].s >= 100000 && CH[k].j && CH[k].vc), (k) => 'ys:' + k);
    const k = pick(ks), tv = top(k);
    return { key: 'ys:' + k, q: { c: 'youtube', prompt: `Wie viele Abonnenten hat ${name(k)}?`, sub: 'Kanal auf YouTube', img: tv.id, unit: 'Abos', truth: CH[k].s,
      hints: [`Den Kanal gibt es seit ${CH[k].j}.`, `Auf dem Kanal sind ${AI.fmt(CH[k].vc)} Videos.`, `Das meistgesehene Video hat ${big(tv.v)} Aufrufe.`], info: `${AI.fmt(CH[k].s)} Abonnenten (Stand Dez. 2026).` } };
  }
  function makeQ(choice) {
    let base, key;
    if (choice.f) {
      const f = choice.f, who = P(Math.floor(Math.random() * N())).name;
      key = 'q:' + f.id;
      base = { id: f.id, c: f.c, prompt: fill(f.q, who), unit: f.u || '', truth: f.act ? null : f.a, hints: f.h.map((h) => fill(h, who)), info: f.i || '',
        act: f.act ? { how: fill(f.act.how, who), need: f.act.need || '', sw: !!f.act.sw } : null };
    } else { key = choice.key; base = { id: key, act: null, ...choice.q }; }
    const n = N(), special = (G.special && G.special[G.qi]) || null;
    return { ...base, key, special, ans: Array(n).fill(null), ante: anteFor(G.qi) * (special ? SPECIAL[special].mult : 1), pot: 0, tipPot: 0, paid: Array(n).fill(0), inv: Array(n).fill(0),
      folded: Array(n).fill(false), out: Array(n).fill(false), contrib: Array(n).fill(0),
      street: 0, shown: 0, bet: 0, minRaise: 0, toAct: null, acted: [], log: [], tips: Array(n).fill(null), foldWin: null, sw: { start: 0, stop: 0 }, res: null, snap: null, truthBy: null, at: Date.now() };
  }
  // Grundeinsatz steigt im Lauf des Abends
  function anteFor(qi) {
    const f = qi / Math.max(1, G.total - 1), base = G.settings.start / 1000;
    const a = f < 0.25 ? 20 : f < 0.5 ? 30 : f < 0.75 ? 50 : 80;
    return Math.round(a * base / 10) * 10;
  }

  // ---------- Ablauf ----------
  function startGame() {
    G.players.forEach((p) => { p.stack = G.settings.start; p.debt = 0; p.tipsLeft = TIPS; p.stats = freshStats(); });
    G.used = []; G.qi = 0; G.btn = Math.floor(Math.random() * N());
    buildDeck();
    Sfx.play('chips');
    beginQuestion();
  }
  function beginQuestion(choice) {
    // Pleite? Dann gibt's einen Kredit von der Bank – der wird am Ende abgezogen.
    const sp = G.special && G.special[G.qi], ante = anteFor(G.qi) * (sp ? SPECIAL[sp].mult : 1);
    const broke = G.players.filter((p) => p.stack < ante);
    broke.forEach((p) => { p.stack += CREDIT; p.debt += CREDIT; });
    G.note = broke.length ? `💳 ${broke.map((p) => p.name).join(' und ')} ${broke.length > 1 ? 'nehmen' : 'nimmt'} einen Kredit über ${money(CREDIT)} – wird am Ende abgezogen.` : '';
    const ch = choice || chooseFor(G.deck[G.qi]);
    G.q = makeQ(ch);
    G.used.push(G.q.key);
    G.phase = 'ask';
    Sfx.play('card');
    refresh();
  }
  function swapQuestion() {
    const q = G.q, slot = G.deck[G.qi];
    G.used = G.used.filter((k) => k !== q.key);
    markSeen(q.key); // nicht gleich wieder ziehen
    G.used.push(q.key);
    const ch = chooseFor(slot, q.id);
    G.q = makeQ(ch); G.used.push(G.q.key);
    Sfx.play('card');
    refresh();
  }
  function answer(i, v) {
    const q = G.q;
    v = Number(v);
    if (!isFinite(v) || v < 0) return;
    if (q.out[i]) return;
    q.ans[i] = v;
    Sfx.play('lock');
    checkAnswered();
  }
  function checkAnswered() {
    const q = G.q;
    if (q.ans.every((a, k) => a !== null || q.out[k])) {
      // Grundeinsatz einsammeln und los geht's mit der ersten Setzrunde
      G.players.forEach((p, k) => { if (q.out[k]) return; const a = Math.min(q.ante, p.stack); p.stack -= a; q.paid[k] += a; q.inv[k] += a; q.pot += a; });
      Sfx.play('chips');
      markSeen(q.key);
      startStreet(0);
    } else refresh();
  }
  const alive = () => G.players.map((p, i) => i).filter((i) => !G.q.folded[i]);
  const canAct = () => alive().filter((i) => P(i).stack > 0);
  // höchstens so viel setzen, wie der reichste Gegner noch mitgehen kann (der Rest wäre sowieso Nebentopf ohne Gegner)
  const maxFor = (i) => { const q = G.q, opp = alive().filter((j) => j !== i).map((j) => P(j).stack + q.contrib[j]); return Math.min(P(i).stack + q.contrib[i], opp.length ? Math.max(...opp) : 0); };
  // nächster Spieler nach Index i (im Kreis), der eine Bedingung erfüllt
  function nextFrom(i, ok) { for (let k = 1; k <= N(); k++) { const j = (i + k) % N(); if (ok(j)) return j; } return null; }
  function startStreet(s) {
    const q = G.q;
    q.street = s; q.shown = s; q.contrib = Array(N()).fill(0); q.bet = 0; q.minRaise = q.ante; q.acted = [];
    if (s > 0) { q.hintAt = Date.now(); Sfx.play('card'); }
    if (canAct().length < 2) return runout();
    q.toAct = nextFrom(G.btn, (j) => canAct().includes(j));
    G.phase = 'bet';
    setTimeout(() => Sfx.play('turn'), s > 0 ? 900 : 300);
    refresh();
  }
  function logAct(txt) { const q = G.q; q.log.push(txt); if (q.log.length > 5) q.log.shift(); }
  function pay(i, amt) { const q = G.q, p = P(i); amt = Math.max(0, Math.min(amt, p.stack)); p.stack -= amt; q.contrib[i] += amt; q.inv[i] += amt; q.paid[i] += amt; q.pot += amt; return amt; }
  function playerAct(i, a, to, auto) {
    const q = G.q, p = P(i), toCall = q.bet - q.contrib[i], cap = maxFor(i);
    if (!q || G.phase !== 'bet' || q.toAct !== i) return;
    switch (a) {
      case 'fold':
        if (toCall <= 0) return; // ohne Einsatz wird nicht ausgestiegen, sondern geschoben
        q.folded[i] = true; p.stats.folds++; if (!auto) logAct(`${p.name} steigt aus`); Sfx.play('fold'); break;
      case 'check':
        if (toCall > 0) return;
        if (!auto) logAct(`${p.name} schiebt`); Sfx.play('check'); break;
      case 'call':
        if (toCall <= 0) return;
        pay(i, toCall); logAct(`${p.name} geht mit (${money(q.contrib[i])})`);
        Sfx.play(p.stack === 0 ? 'allin' : 'chips'); if (p.stack === 0) p.stats.allins++; break;
      case 'raise': {
        to = Math.round(Number(to));
        if (!isFinite(to) || to <= q.bet || to > cap) return;
        if (to - q.bet < q.minRaise && to !== cap) return;
        const isAll = to === p.stack + q.contrib[i], first = q.bet === 0;
        q.minRaise = Math.max(q.minRaise, to - q.bet);
        q.bet = to; pay(i, to - q.contrib[i]); q.acted = [];
        logAct(isAll ? `${p.name} geht ALL-IN (${money(to)})` : first ? `${p.name} setzt ${money(to)}` : `${p.name} erhöht auf ${money(to)}`);
        if (isAll) { p.stats.allins++; Sfx.play('allin'); } else Sfx.play('chips');
        break;
      }
      default: return;
    }
    if (!q.acted.includes(i)) q.acted.push(i);
    afterAction(i);
  }
  function afterAction(last) {
    const q = G.q, al = alive();
    if (al.length === 1) return foldWin(al[0]);
    const ca = canAct();
    const need = ca.filter((j) => !q.acted.includes(j) || q.contrib[j] < q.bet);
    if (!need.length) {
      if (q.street < 3 && ca.length >= 2) return startStreet(q.street + 1);
      if (q.street < 3) return runout();
      return showdown();
    }
    q.toAct = nextFrom(last, (j) => need.includes(j));
    setTimeout(() => Sfx.play('turn'), 250);
    refresh();
  }
  // Keiner kann mehr setzen: restliche Hinweise nacheinander aufdecken
  function runout() {
    const q = G.q;
    q.toAct = null;
    G.phase = 'runout';
    if (q.shown >= 3) return schedule(1500, 'showdown');
    schedule(q.shown === q.street ? 1800 : 3200, 'runStep');
    refresh();
  }
  function runStep() {
    const q = G.q;
    q.shown++; q.hintAt = Date.now(); Sfx.play('card');
    if (q.shown >= 3) schedule(3500, 'showdown'); else schedule(3800, 'runStep');
    refresh();
  }
  // ---------- Geheimtipp ----------
  // Nur in den ersten beiden Setzrunden, einmal pro Frage, drei pro Spiel. Der Preis geht in den Pott.
  // Die Antwort ist da schon festgelegt – der Tipp hilft beim Setzen, nicht beim Antworten.
  const tipPrice = (q) => q.ante * 3;
  function canTip(i) {
    const q = G.q, p = P(i);
    return !!q && G.phase === 'bet' && q.street <= 1 && q.truth !== null && !q.act && !q.folded[i] && !q.tips[i] && (p.tipsLeft || 0) > 0 && p.stack > tipPrice(q);
  }
  function tipRange(v, unit) {
    const r = () => 0.12 + Math.random() * 0.28;
    if (unit === 'Jahr') { const a = 2 + Math.floor(Math.random() * 7), b = 2 + Math.floor(Math.random() * 7); return [v - a, v + b]; }
    if (v <= 12 && Number.isInteger(v)) { const a = 1 + Math.floor(Math.random() * 3), b = 1 + Math.floor(Math.random() * 3); return [Math.max(0, v - a), v + b]; }
    const step = Math.pow(10, Math.floor(Math.log10(Math.max(v, 1e-9))) - 1);
    const lo = Math.floor(v * (1 - r()) / step) * step, hi = Math.ceil(v * (1 + r()) / step) * step;
    const clean = (x) => Number(x.toPrecision(6));
    return [clean(Math.max(0, lo)), clean(hi)];
  }
  function buyTip(i) {
    if (!canTip(i)) return;
    const q = G.q, p = P(i), price = tipPrice(q);
    p.stack -= price; q.pot += price; q.tipPot += price; q.paid[i] += price; p.tipsLeft--; p.stats.tips++;
    q.tips[i] = tipRange(q.truth, q.unit);
    logAct(`${p.name} kauft einen Geheimtipp 🕵️`);
    Sfx.play('spy');
    refresh();
  }
  function showdown() {
    const q = G.q;
    q.toAct = null; q.shown = 3;
    G.phase = 'show'; q.showAt = Date.now();
    alive().forEach((i) => P(i).stats.shows++);
    Sfx.play('drum');
    schedule(4200, q.truth === null ? 'toTruth' : 'resolve');
    refresh();
  }
  function foldWin(w) {
    const q = G.q;
    q.foldWin = w; q.toAct = null;
    if (q.truth === null) { G.phase = 'truth'; refresh(); }
    else resolve();
  }
  function toTruth() { G.phase = 'truth'; Sfx.play('reveal'); refresh(); }
  function setTruth(v, by) {
    if (!isFinite(v) || v < 0) return;
    G.q.truth = v; G.q.truthBy = by;
    resolve();
  }
  function stopwatch(cmd) {
    const q = G.q;
    if (!q || !q.act || !q.act.sw || ['result', 'end', 'lobby'].includes(G.phase)) return;
    if (cmd === 'start' && !q.sw.start) { q.sw = { start: Date.now(), stop: 0 }; Sfx.play('tick'); }
    else if (cmd === 'stop' && q.sw.start && !q.sw.stop) { q.sw.stop = Date.now(); Sfx.play('lock'); }
    else if (cmd === 'reset') q.sw = { start: 0, stop: 0 };
    refresh();
  }
  const dist = (i) => Math.abs(G.q.ans[i] - G.q.truth);
  // Haupt- und Nebentöpfe: Wer All-in mit weniger Geld ist, kann nur so viel gewinnen, wie er selbst gesetzt hat (von jedem).
  function buildPots() {
    const q = G.q, al = alive();
    const levels = [...new Set(q.inv.filter((x) => x > 0))].sort((a, b) => a - b);
    const pots = [];
    let prev = 0;
    for (const L of levels) {
      let amt = 0;
      q.inv.forEach((x) => { amt += Math.max(0, Math.min(x, L) - prev); });
      const elig = al.filter((i) => q.inv[i] >= L);
      if (!elig.length && pots.length) pots[pots.length - 1].amt += amt;
      else pots.push({ amt, elig: elig.length ? elig : al });
      prev = L;
    }
    if (!pots.length) pots.push({ amt: 0, elig: al });
    pots[0].amt += q.tipPot; // Geheimtipp-Geld liegt im Hauptpott
    return pots;
  }
  function resolve() {
    const q = G.q;
    q.snap = JSON.stringify(G.players);
    const al = alive(), has = q.truth !== null;
    const gain = Array(N()).fill(0), bonus = Array(N()).fill(0);
    const pots = buildPots().map((pt) => {
      let w;
      if (q.foldWin !== null) w = [q.foldWin];
      else { const best = Math.min(...pt.elig.map(dist)); w = pt.elig.filter((i) => dist(i) - best < 1e-9); }
      const share = Math.floor(pt.amt / w.length);
      w.forEach((i, k) => { gain[i] += share + (k === 0 ? pt.amt - share * w.length : 0); });
      return { amt: pt.amt, winners: w, refund: pt.elig.length === 1 && q.foldWin === null };
    }).filter((pt) => pt.amt > 0);
    if (!pots.length) pots.push({ amt: 0, winners: q.foldWin !== null ? [q.foldWin] : al.slice(0, 1) });
    const winners = pots[0].winners;
    let bluff = null, early = [];
    const tipped = G.players.map((p, i) => i).filter((i) => q.ans[i] !== null && !q.out[i]);
    if (has) {
      al.forEach((i) => { if (dist(i) < 1e-9 && q.foldWin === null) bonus[i] = q.ante * 5; });
      const allBest = Math.min(...tipped.map(dist));
      tipped.forEach((i) => { if (dist(i) - allBest < 1e-9) P(i).stats.closest++; });
      if (q.foldWin !== null) {
        const w = q.foldWin, others = tipped.filter((i) => i !== w);
        if (others.some((i) => dist(i) < dist(w) - 1e-9)) { bluff = w; P(w).stats.bluff++; }
        early = others.filter((i) => dist(i) < dist(w) - 1e-9);
        early.forEach((i) => P(i).stats.early++);
      }
    }
    G.players.forEach((p, i) => {
      p.stack += gain[i] + bonus[i];
      if (gain[i] > q.paid[i]) { p.stats.won++; p.stats.biggest = Math.max(p.stats.biggest, gain[i]); }
      if (bonus[i]) p.stats.bull++;
    });
    q.res = { winners, pots, gain, bonus, bluff, early, pot: q.pot };
    q.pot = 0;
    G.phase = 'result';
    Sfx.play(bonus.some((b) => b) ? 'bull' : 'win');
    refresh();
  }
  function refundQuestion() {
    const q = G.q;
    if (!q) return;
    G.players.forEach((p, i) => { p.stack += q.paid[i]; });
    q.pot = 0; q.paid = q.paid.map(() => 0);
  }
  function abortQuestion() {
    // Einsätze zurück, gleiche Position im Stapel neu besetzen
    refundQuestion();
    G.timer = null;
    beginQuestion(chooseFor(G.deck[G.qi], G.q.id));
  }
  function nextQuestion() {
    G.qi++; G.btn = (G.btn + 1) % N();
    if (G.qi >= G.total) return endGame();
    beginQuestion();
  }
  function endGame() {
    G.phase = 'end'; G.timer = null;
    Sfx.play('end');
    refresh();
  }

  // ---------- Zeitsteuerung ----------
  const ACTIONS = { runStep, showdown, toTruth, resolve };
  function schedule(ms, name) { G.timer = { at: Date.now() + ms, name }; }
  setInterval(() => {
    if (!entered || !G.timer) return;
    if (Date.now() >= G.timer.at) { const n = G.timer.name; G.timer = null; ACTIONS[n] && ACTIONS[n](); }
  }, 200);

  // ---------- Ansicht fürs Handy ----------
  function viewFor(i) {
    const q = G.q;
    const v = {
      t: 'state', phase: G.phase, me: i, qi: G.qi, total: G.total, note: G.note,
      players: G.players.map((p, k) => ({ name: p.name, color: p.color, stack: p.stack, debt: p.debt, online: online.has(p.pid),
        folded: q ? !!q.folded[k] : false, out: q ? !!q.out[k] : false, contrib: q ? q.contrib[k] || 0 : 0, answered: q ? q.ans[k] !== null : false, tipped: q ? !!q.tips[k] : false })),
    };
    if (G.phase === 'lobby') { v.settings = G.settings; v.themen = THEMEN.map((t) => ({ ...t, n: FRAGEN.filter((f) => f.c === t.id).length })); v.lens = LENGTHS; v.maxp = MAXP; return v; }
    if (G.phase === 'end') { v.stats = statRows(); return v; }
    if (!q) return v;
    const th = themaOf(q.c);
    v.q = { key: q.key, special: q.special ? { id: q.special, ...SPECIAL[q.special] } : null, out: !!q.out[i], prompt: q.prompt, sub: q.sub || '', unit: q.unit, theme: th.icon + ' ' + th.name, mach: !!q.act, act: q.act, hints: q.hints.slice(0, q.shown), shown: q.shown,
      street: q.street, pot: q.pot, ante: q.ante, bet: q.bet, toAct: q.toAct, myAns: q.ans[i], log: q.log.slice(-2), img: q.img || null,
      sw: q.sw, now: Date.now(), tip: q.tips[i], canTip: canTip(i), tipPrice: tipPrice(q), tipsLeft: P(i).tipsLeft || 0, tipAvail: q.truth !== null && !q.act };
    if (G.phase === 'bet' && q.toAct === i) {
      const p = P(i), cap = maxFor(i), toCall = q.bet - q.contrib[i];
      v.q.my = { toCall: Math.min(toCall, p.stack), canCheck: toCall <= 0, canRaise: p.stack > toCall && cap > q.bet, minTo: Math.min(cap, q.bet + q.minRaise), maxTo: cap, allTo: p.stack + q.contrib[i], contrib: q.contrib[i], stack: p.stack };
    }
    if (['show', 'truth', 'result'].includes(G.phase)) {
      v.q.answers = G.players.map((p, k) => ({ name: p.name, color: p.color, v: q.ans[k], folded: q.folded[k] }));
      v.q.foldWin = q.foldWin;
    }
    if (G.phase === 'result') {
      v.q.truth = q.truth; v.q.info = q.info; v.q.res = q.res; v.q.paid = q.paid[i];
      v.q.hints = q.hints;
    }
    return v;
  }
  function broadcast() { G.players.forEach((p, i) => { const o = online.get(p.pid); if (o) send(o.conn, viewFor(i)); }); }
  function refresh(doSave = true) { if (doSave) save(); render(); broadcast(); }
  function statRows() {
    return G.players.map((p) => ({ name: p.name, color: p.color, stack: p.stack, debt: p.debt, net: p.stack - p.debt, ...p.stats })).sort((a, b) => b.net - a.net);
  }

  // ---------- Darstellung ----------
  function show(id) { ['splash', 'lobby', 'game'].forEach((s) => $(s).classList.toggle('hidden', s !== id)); }
  let entered = false, keys = {};
  function render() {
    if (!entered) return;
    if (G.phase === 'lobby') { show('lobby'); renderLobby(); keys = {}; return; }
    show('game');
    renderTop(); renderMain(); renderSeats();
  }
  const LEN_TXT = { kurz: ['Kurz', '10 Fragen'], mittel: ['Mittel', '20 Fragen'], lang: ['Lang', '30 Fragen'], marathon: ['Marathon', '40 Fragen'] };
  function renderLobby() {
    const ps = G.players;
    $('lobbyCount').textContent = `${ps.length} von ${MAXP} Plätzen`;
    $('lobbySeats').innerHTML = Array.from({ length: MAXP }, (_, i) => {
      const p = ps[i];
      if (!p) return `<div class="lseat free"><span class="av">+</span><b>Platz frei</b></div>`;
      return `<div class="lseat pop" style="--c:${p.color}"><span class="av">${esc(p.name[0] || '?')}<span class="dot ${online.has(p.pid) ? 'on' : 'off'}"></span></span><b>${esc(p.name)}</b>
        <button class="kick" data-kick="${i}" title="Entfernen">✕</button></div>`;
    }).join('');
    $('lobbySeats').querySelectorAll('[data-kick]').forEach((b) => (b.onclick = () => { G.players.splice(+b.dataset.kick, 1); refresh(); }));
    const st = G.settings, on = THEMEN.filter((t) => st.cats[t.id]);
    const [lName, lSub] = LEN_TXT[st.len] || LEN_TXT.mittel;
    const nQ = FRAGEN.filter((f) => st.cats[f.c]).length;
    $('lobbySettings').innerHTML = `<div class="ls-row"><div class="ls-box"><small>Spiellänge</small><b>${lName}</b><span>${lSub}</span></div>
        <div class="ls-box"><small>Startgeld</small><b>${money(st.start)}</b><span>pro Person</span></div>
        <div class="ls-box"><small>Themen</small><b>${on.length} von ${THEMEN.length}</b><span>${nQ} Fragen im Stapel</span></div></div>
      <div class="theme-chips">${THEMEN.map((t) => `<span class="tchip ${st.cats[t.id] ? 'on' : ''}">${t.icon} ${esc(t.name)}</span>`).join('')}</div>`;
    $('lobbyHint').innerHTML = ps.length >= 2 ? 'Alle da? Dann auf einem Handy <b>„Spiel starten“</b> tippen. Einstellungen ändert ihr auch dort.'
      : ps.length ? `Noch ein Handy fehlt. Gespielt wird zu zweit bis zu ${MAXP} Leuten.` : `Scannt den Code mit euren Handys. Zwei bis ${MAXP} Leute können mitspielen.`;
  }
  function renderTop() {
    const q = G.q;
    $('qInfo').innerHTML = G.phase === 'end' ? '<b>Abrechnung</b>' : q ? `<span class="qn">Frage <b>${G.qi + 1}</b> von ${G.total}</span><span class="sep">◆</span><span>Grundeinsatz <b>${money(q.ante)}</b></span>` : '';
  }
  const STREET_TXT = ['Setzrunde 1 · noch ohne Hinweis', 'Setzrunde 2 · nach Hinweis 1', 'Setzrunde 3 · nach Hinweis 2', 'Letzte Setzrunde'];
  const SUITS = [['♠', 'blk'], ['♥', 'red'], ['♦', 'red']];
  function renderMain() {
    const q = G.q;
    if (G.phase === 'end') {
      if (keys.main !== 'end') { keys.main = 'end'; keys.q = ''; $('placard').innerHTML = ''; $('placard').classList.add('hidden'); $('felt').innerHTML = endHtml(); confetti(); }
      return;
    }
    if (!q) return;
    const showRev = ['show', 'truth', 'result'].includes(G.phase);
    // Fragekarte oben
    const qk = q.key + G.qi;
    if (keys.q !== qk) {
      keys.q = qk; keys.main = 'q'; keys.board = ''; keys.side = ''; keys.rev = ''; keys.pot = null; lastBet = [];
      $('placard').classList.remove('hidden');
      $('placard').innerHTML = qcardHtml(q);
      $('placard').classList.toggle('special', !!q.special);
      if (q.special) setTimeout(() => Sfx.play('allin'), 400);
      $('placard').classList.remove('deal'); void $('placard').offsetWidth; $('placard').classList.add('deal');
      $('felt').dataset.name = AI.NAME;
      $('felt').innerHTML = `<div id="status" class="status"></div><div class="mid"><div id="pot" class="pot"></div><div id="board" class="board"></div><div id="reveal" class="reveal hidden"></div><div id="side" class="tside"></div></div>`;
    }
    $('felt').classList.toggle('rev', showRev);
    // Hinweise als Spielkarten (Gemeinschaftskarten)
    const n = G.phase === 'result' ? 3 : q.shown;
    const bk = n + ':' + showRev;
    if (keys.board !== bk) {
      const fresh = q.hintAt && Date.now() - q.hintAt < 1500;
      const prevN = +(keys.board.split(':')[0] || 0);
      keys.board = bk;
      $('board').classList.toggle('deal', Date.now() - q.at < 1500 && n === 0);
      $('board').innerHTML = [0, 1, 2].map((k) => {
        const [s, col] = SUITS[k], open = k < n, flip = open && fresh && k >= prevN && k === n - 1;
        return `<div class="pcard ${open ? 'open' : ''} ${flip ? 'flip' : ''}" style="--i:${k}"><div class="pc-in">
          <div class="pc-back"><span>${s}</span></div>
          <div class="pc-face ${col}"><span class="pc-idx">${k + 1}<i>${s}</i></span><p>${open ? esc(q.hints[k]) : ''}</p><span class="pc-idx bot">${k + 1}<i>${s}</i></span></div></div></div>`;
      }).join('');
    }
    // Auflösung auf dem Tisch
    const rk = showRev ? G.phase + ':' + (q.truth ?? '') + ':' + (q.foldWin ?? '') : '';
    if (keys.rev !== rk) { keys.rev = rk; $('reveal').innerHTML = showRev ? revealHtml(q) : ''; }
    $('reveal').classList.toggle('hidden', !showRev);
    const pk = G.phase === 'result' && q.res ? 0 : q.pot;
    if (keys.pot !== pk) { keys.pot = pk; $('pot').innerHTML = potHtml(q); }
    const sk = JSON.stringify([G.phase, q.toAct, q.street, q.log, q.ans.map((a) => a !== null), G.note, q.sw.start, q.sw.stop, q.res && q.res.pot]);
    if (keys.side !== sk) { keys.side = sk; $('status').innerHTML = statusHtml(q); $('side').innerHTML = sideHtml(q); }
  }
  function qcardHtml(q) {
    const th = themaOf(q.c);
    const unit = q.unit === 'Jahr' ? 'Antwort: eine Jahreszahl' : q.unit ? `Antwort in ${esc(q.unit)}` : 'Antwort: eine Zahl';
    const sp = q.special ? SPECIAL[q.special] : null;
    return `${sp ? `<div class="ribbon ${q.special}">${sp.icon} ${sp.name} <small>${sp.txt}</small></div>` : ''}<div class="pl-top"><span class="theme">${th.icon} ${esc(th.name)}</span>${q.act ? '<span class="mach">Mach-Frage</span>' : ''}<span class="unit">${unit}</span></div>
      <div class="qbody">${q.img ? `<img class="qimg" src="${thumb(q.img)}" alt="">` : ''}<div class="qtxt"><h1 class="qtext">${esc(q.prompt)}</h1>${q.sub ? `<p class="qsub">${esc(q.sub)}</p>` : ''}
      ${q.act && q.act.need ? `<p class="need">🧰 Ihr braucht: ${esc(q.act.need)}</p>` : ''}</div></div>`;
  }
  // Chips als kleine Türme: je größer der Pott, desto mehr Türme
  const CHIP_COLS = ['#c0262d', '#1d4ed8', '#15803d', '#111827', '#7c3aed'];
  function chipTowers(amount, max = 5) {
    if (!amount) return '';
    const n = Math.max(1, Math.min(max * 8, Math.round(Math.sqrt(amount / 6))));
    const towers = Math.min(max, Math.ceil(n / 8));
    let h = '';
    for (let t = 0; t < towers; t++) {
      const cnt = Math.ceil(n / towers) - (t === towers - 1 ? (Math.ceil(n / towers) * towers - n) : 0);
      h += `<div class="tower" style="--t:${t}">${Array.from({ length: Math.max(1, cnt) }, (_, k) => `<i style="--k:${k};--c:${CHIP_COLS[(t + Math.floor(k / 3)) % CHIP_COLS.length]}"></i>`).join('')}</div>`;
    }
    return `<div class="towers">${h}</div>`;
  }
  function potHtml(q) {
    const pot = G.phase === 'result' && q.res ? 0 : q.pot;
    return `${chipTowers(pot)}<div class="pot-lbl">Pott</div><div class="pot-val">${money(pot)}</div>`;
  }
  function stopwatchHtml(q) {
    if (!q.act || !q.act.sw) return '';
    const st = q.sw.start ? (q.sw.stop ? 'stop' : 'run') : 'idle';
    return `<div class="sw ${st}"><small>Stoppuhr</small><span id="swVal" class="sw-val">${swText(q)}</span><small>${st === 'idle' ? 'Start am Handy' : st === 'run' ? 'läuft …' : 'gestoppt'}</small></div>`;
  }
  const swSecs = (q) => (q.sw.start ? ((q.sw.stop || Date.now()) - q.sw.start) / 1000 : 0);
  const swText = (q) => swSecs(q).toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' s';
  // Kopfzeile auf dem Tisch: was gerade passiert
  function statusHtml(q) {
    switch (G.phase) {
      case 'ask': {
        const wait = G.players.filter((p, i) => q.ans[i] === null);
        return `<div class="st-kick">Tipps abgeben</div><div class="st-main">Jeder tippt heimlich eine Zahl ins Handy</div>${wait.length ? `<div class="st-sub">Warte auf ${wait.map((p) => `<b style="color:${p.color}">${esc(p.name)}</b>`).join(', ')} …</div>` : ''}`;
      }
      case 'bet': return `<div class="st-kick">${STREET_TXT[q.street]}</div><div class="st-main">${nm(q.toAct)} ist dran</div>`;
      case 'runout': return `<div class="st-kick">Alle Einsätze stehen</div><div class="st-main">Die restlichen Hinweise kommen …</div>`;
      case 'show': return `<div class="st-kick">Showdown</div><div class="st-main">Karten auf den Tisch!</div>`;
      case 'truth': return q.foldWin !== null && q.truth === null
        ? `<div class="st-kick">Alle anderen ausgestiegen</div><div class="st-main">${nm(q.foldWin)} gewinnt den Pott</div><div class="st-sub">Trotzdem nachschauen? Dann jetzt messen und am Handy eintragen – oder überspringen.</div>`
        : `<div class="st-kick">Jetzt nachschauen</div><div class="st-main">${esc(q.act ? q.act.how : '')}</div><div class="st-sub">Ergebnis am Handy eintragen.</div>`;
      case 'result': {
        const r = q.res, pots = r.pots || [{ amt: r.pot, winners: r.winners }], w = pots[0].winners.map((i) => nm(i)).join(' und ');
        let h = `<div class="st-kick">${pots[0].winners.length > 1 ? 'Unentschieden' : q.foldWin !== null ? 'Alle anderen ausgestiegen' : 'Am nächsten dran'}</div>
          <div class="st-main win">${w} ${pots[0].winners.length > 1 ? 'teilen sich' : 'gewinnt'} ${pots.some((pt, k) => k && !pt.refund) ? 'den Hauptpott ' : ''}${money(pots[0].amt)}</div>`;
        const extra = [];
        pots.slice(1).filter((pt) => !pt.refund).forEach((pt, k, arr) => extra.push(`<span class="side-pot">${arr.length > 1 ? `Nebentopf ${k + 1}` : 'Nebentopf'} ${money(pt.amt)}: ${pt.winners.map((i) => nm(i)).join(' und ')}</span>`));
        r.bonus.forEach((b, i) => { if (b) extra.push(`<span class="bull">🎯 Volltreffer! ${nm(i)} bekommt ${money(b)} Bonus</span>`); });
        if (r.bluff !== null) extra.push(`<span class="bluff">😏 Geblufft! ${nm(r.bluff)} lag gar nicht am nächsten</span>`);
        return h + (extra.length ? `<div class="st-sub">${extra.join(' · ')}</div>` : '');
      }
    }
    return '';
  }
  // rechte Tischseite: Verlauf, Stoppuhr, Hinweise
  function sideHtml(q) {
    const note = G.note ? `<p class="note">${esc(G.note)}</p>` : '';
    const log = q.log.length && ['bet', 'runout'].includes(G.phase) ? `<ul class="log">${q.log.slice(-4).map((l, k, a) => `<li class="${k === a.length - 1 ? 'last' : ''}">${esc(l)}</li>`).join('')}</ul>` : '';
    const tip = G.phase === 'ask' && q.act ? '<p class="note muted">Fehlt etwas für diese Frage? Am Handy tauschen.</p>' : G.phase === 'result' ? '<p class="note muted">Weiter geht\'s am Handy.</p>' : '';
    return log + stopwatchHtml(q) + note + tip;
  }
  function revealHtml(q) {
    const showTruth = q.truth !== null && G.phase === 'result';
    const items = G.players.map((p, i) => ({ i, v: q.ans[i], folded: q.folded[i] })).filter((x) => x.v !== null);
    const vals = items.map((x) => x.v).concat(showTruth ? [q.truth] : []);
    const lo = Math.min(...vals), hi = Math.max(...vals);
    const useLog = lo > 0 && hi / lo > 40;
    const pos = (v) => {
      if (hi === lo) return 50;
      const t = useLog ? (Math.log(Math.max(v, 1e-9)) - Math.log(lo)) / (Math.log(hi) - Math.log(lo)) : (v - lo) / (hi - lo);
      return 8 + t * 84;
    };
    // Beschriftungen nicht übereinander legen
    const sorted = items.slice().sort((a, b) => a.v - b.v);
    let lastX = -99, lvl = 0;
    sorted.forEach((x) => { const px = pos(x.v); lvl = px - lastX < 18 ? lvl + 1 : 0; x.lvl = lvl % 3; lastX = px; });
    const r = q.res;
    const marks = items.map((x, k) => {
      const p = P(x.i), win = r && r.winners.includes(x.i);
      const d = showTruth ? Math.abs(x.v - q.truth) : null;
          const dTxt = d === null ? (x.folded ? 'ausgestiegen' : '') : d < 1e-9 ? '🎯 exakt!' : Math.abs(d - 1) < 1e-9 && q.unit !== 'Jahr' ? 'nur 1 daneben' : q.unit === 'Jahr' ? `${Math.round(d)} ${Math.round(d) === 1 ? 'Jahr' : 'Jahre'} daneben` : `${withUnit(Math.round(d * 1000) / 1000, q.unit)} daneben`;
      return `<div class="mk ${x.folded ? 'folded' : ''} ${win ? 'win' : ''}" style="--x:${pos(x.v)}%;--c:${p.color};--l:${x.lvl};--d:${0.15 + k * 0.3}s">
        <div class="mk-lbl"><b>${esc(p.name)}</b><span>${withUnit(x.v, q.unit)}</span>${dTxt ? `<small>${dTxt}</small>` : ''}</div><i></i></div>`;
    }).join('');
    const truthMk = showTruth ? `<div class="truth" style="--x:${pos(q.truth)}%"><i></i><div class="t-lbl"><small>Lösung</small><b>${withUnit(q.truth, q.unit)}</b></div></div>` : '';
    return `<div class="nline">${marks}<div class="axis"></div>${truthMk}</div>
      ${showTruth && q.info ? `<p class="info">${esc(q.info)}</p>` : G.phase === 'truth' ? '<p class="info muted">Die Lösung wird gleich eingetragen …</p>' : ''}`;
  }
  let lastBet = [];
  function renderSeats() {
    const q = G.q;
    if (G.phase === 'end') { $('seats').innerHTML = ''; keys.seats = ''; return; }
    const sk = JSON.stringify([G.phase, G.btn, G.players.map((p) => [p.name, p.color, p.stack, p.debt, online.has(p.pid)]), q && [q.key, q.toAct, q.ans.map((a) => a !== null), q.folded, q.out, q.contrib, q.tips.map(Boolean), q.res && q.res.gain]]);
    if (keys.seats === sk) return;
    keys.seats = sk;
    $('seats').classList.toggle('many', N() > 4);
    $('seats').innerHTML = G.players.map((p, i) => {
      let badge = '';
      if (q) {
        if (q.out[i]) badge = '<em class="b out">setzt aus</em>';
        else if (G.phase === 'ask') badge = q.ans[i] !== null ? '<em class="b ok">✓ getippt</em>' : online.has(p.pid) ? '<em class="b wait">tippt …</em>' : '<em class="b out">Handy weg</em>';
        else if (q.folded[i]) badge = '<em class="b out">ausgestiegen</em>';
        else if (p.stack === 0 && G.phase !== 'result') badge = '<em class="b all">ALL-IN</em>';
        else if (G.phase === 'bet' && q.toAct === i) badge = '<em class="b turn">ist dran</em>';
        if (G.phase === 'result' && q.res) { const g = q.res.gain[i] + q.res.bonus[i]; if (g) badge = `<em class="b won">+${money(g)}</em>`; }
      }
      const bet = q && q.contrib[i] && ['bet', 'runout'].includes(G.phase) ? `<div class="seatbet ${lastBet[i] === q.contrib[i] ? 'still' : ''}">${chipTowers(q.contrib[i], 2)}<span>${money(q.contrib[i])}</span></div>` : '';
      const turn = q && G.phase === 'bet' && q.toAct === i;
      const spy = q && q.tips[i] && G.phase !== 'result' ? '<span class="spyb" title="Geheimtipp">🕵️</span>' : '';
      return `<div class="seat ${turn ? 'turn' : ''} ${q && q.folded[i] ? 'folded' : ''}" style="--c:${p.color}">${bet}${spy}
        <div class="av">${esc(p.name[0] || '?')}<span class="dot ${online.has(p.pid) ? 'on' : 'off'}"></span></div>
        <div class="s-info"><div class="s-name">${esc(p.name)}${G.btn === i ? '<span class="dealer" title="Fängt an">D</span>' : ''}</div>
        <div class="s-stack">${money(p.stack)}</div>${p.debt ? `<div class="s-debt">Kredit −${money(p.debt)}</div>` : ''}</div>${badge}</div>`;
    }).join('');
    lastBet = q ? q.contrib.slice() : [];
  }
  function endHtml() {
    const rows = statRows();
    const fmtM = (n) => (n ? money(n) : '–');
    const AW = [['📏', 'Schätz-Profi', 'closest'], ['🎯', 'Scharfschütze', 'bull'], ['😏', 'Pokerface', 'bluff'], ['🔥', 'Draufgänger', 'allins'], ['🕵️', 'Detektiv', 'tips']];
    const awards = AW.map(([ic, t, k]) => { const best = Math.max(...rows.map((r) => r[k])); const w = rows.filter((r) => r[k] === best); return best > 0 && w.length === 1 ? `<span class="award" style="--c:${w[0].color}">${ic} ${t}: <b>${esc(w[0].name)}</b></span>` : ''; }).join('');
    return `<section class="end ${rows.length > 3 ? 'many' : ''}"><div class="trophy">🏆</div><h1>${esc(rows[0].name)} räumt ab!</h1>
      ${awards ? `<div class="awards">${awards}</div>` : ''}
      <div class="end-cards">${rows.map((r, k) => `<div class="ecard ${k === 0 ? 'first' : ''}" style="--c:${r.color}"><div class="ec-head"><span class="rank">${k + 1}.</span><b>${esc(r.name)}</b><span class="net">${money(r.net)}</span></div>
        <div class="ec-grid">${(rows.length > 3
          ? [['Konto', money(r.stack)], ['Kredit', r.debt ? '−' + money(r.debt) : '–'], ['Pötte', r.won], ['Größter', fmtM(r.biggest)], ['Am nächsten', r.closest + '×'], ['Volltreffer', r.bull], ['Bluffs', r.bluff], ['Zu früh raus', r.early], ['All-ins', r.allins], ['Geheimtipps', r.tips]]
          : [['Kontostand', money(r.stack)], ['Kredite', r.debt ? '−' + money(r.debt) : '–'], ['Pötte gewonnen', r.won], ['Größter Pott', fmtM(r.biggest)], ['Am nächsten dran', r.closest + '×'], ['Volltreffer 🎯', r.bull], ['Erfolgreiche Bluffs 😏', r.bluff], ['Zu früh ausgestiegen', r.early], ['All-ins', r.allins], ['Geheimtipps 🕵️', r.tips]]
        ).map(([l, v]) => `<span>${l}</span><b>${v}</b>`).join('')}</div></div>`).join('')}</div>
      <p class="muted">Nochmal? Am Handy auf „Nochmal spielen“.</p></section>`;
  }
  function confetti() {
    const box = document.createElement('div'); box.className = 'confetti';
    for (let k = 0; k < 90; k++) { const s = document.createElement('i'); s.style.cssText = `--x:${Math.random() * 100}%;--d:${Math.random() * 1.5}s;--r:${Math.random() * 720}deg;--c:${pick(['#e9c46a', '#f472b6', '#38bdf8', '#4ade80', '#fff'])}`; box.appendChild(s); }
    document.body.appendChild(box); setTimeout(() => box.remove(), 6000);
  }
  // Stoppuhr und kleine Animationen
  function frame() {
    requestAnimationFrame(frame);
    const q = G.q, el = $('swVal');
    if (el && q && q.act && q.act.sw) el.textContent = swText(q);
  }
  requestAnimationFrame(frame);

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
    Sfx.init(); AI.keepAwake(); entered = true;
    try {
      const el = document.documentElement, fs = el.requestFullscreen || el.webkitRequestFullscreen;
      if (fs && !matchMedia('(display-mode: standalone)').matches && !(document.fullscreenElement || document.webkitFullscreenElement)) { const r = fs.call(el); if (r && r.catch) r.catch(() => {}); }
    } catch (e) {}
    Sfx.startBg();
    if (G.timer) G.timer.at = Date.now() + 1500;
    refresh();
  }
  // Für automatische Tests
  window.__ai = { get G() { return G; }, refresh, act: (i, a, to) => playerAct(i, a, to), answer, setTruth, next: nextQuestion, end: endGame, tip: buyTip, canTip, swap: swapQuestion, maxFor };
  boot();
})();
