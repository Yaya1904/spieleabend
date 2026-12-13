// Klickbait – TV-Ansicht (iPad per AirPlay auf dem Fernseher). Bedient wird alles über die Handys.
(() => {
  const { COLORS, OPT_COLORS, OPT_SHAPES, Sfx, esc, fmtNum, fmtVal, thumb, shuffle, pick } = KB;
  const $ = (id) => document.getElementById(id);
  const SAVE_KEY = 'kb_game';
  const INTRO_MS = 7000, REVEAL_MS = 11000, BOARD_MS = 9000, PICK_MS = 30000;

  // ---------- Zustand ----------
  const defaultSettings = () => ({ len: 'marathon', audio: true, auto: true });
  const freshStats = () => ({ answered: 0, correct: 0, fastest: null, jokers: 0, mindHits: 0, mindTries: 0, rounds: {} });
  function newGame(keepPlayers) {
    const old = G;
    return {
      v: 1, phase: 'lobby',
      players: keepPlayers && old ? old.players.map((p) => ({ ...p, score: 0, jokers: 2, stats: freshStats() })) : [],
      settings: { ...defaultSettings(), ...((old && old.settings) || JSON.parse(localStorage.getItem('kb_settings') || 'null') || {}) },
      plan: null, qs: [], qi: 0, q: null, used: [], badAudio: [], paused: null, startedAt: null, until: 0,
    };
  }
  let G = null;
  G = newGame();
  const online = new Map(); // pid -> {conn, seen}
  function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(G)); localStorage.setItem('kb_settings', JSON.stringify(G.settings)); } catch (e) {} }
  const P = (i) => G.players[i];
  const nm = (i) => `<b style="color:${P(i).color}">${esc(P(i).name)}</b>`;
  const curQ = () => G.qs[G.qi];
  const round = () => G.plan && KBE.byId[G.plan.cur];

  let bannerT = null;
  function banner(msg, kind = 'err', ms = 6000) {
    const b = $('banner'); b.textContent = msg; b.className = 'banner' + (kind === 'info' ? ' info' : '');
    clearTimeout(bannerT); bannerT = setTimeout(() => b.classList.add('hidden'), ms);
  }

  // ---------- Verbindung ----------
  let peer = null, roomCode = localStorage.getItem('kb_room') || KB.randomCode(), idTries = 0;
  function openRoom() {
    localStorage.setItem('kb_room', roomCode);
    $('roomCode').textContent = roomCode; $('roomCode2').textContent = roomCode;
    const url = new URL('play.html', location.href); url.search = '?r=' + roomCode;
    $('joinUrl').textContent = url.href.replace(/^https?:\/\//, '');
    const qr = qrcode(0, 'M'); qr.addData(url.href); qr.make();
    $('qr').innerHTML = qr.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
    peer = new Peer(KB.PREFIX + roomCode, KB.peerOpts());
    peer.on('open', () => { idTries = 0; });
    peer.on('connection', onConn);
    peer.on('disconnected', () => setTimeout(() => { try { peer.reconnect(); } catch (e) {} }, 1500));
    peer.on('error', (e) => {
      if (e.type === 'unavailable-id') { peer.destroy(); if (++idTries > 4) { roomCode = KB.randomCode(); idTries = 0; } setTimeout(openRoom, 2500); }
      else if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) banner('Verbindungsproblem – versuche es erneut …', 'info', 3000);
    });
  }
  function onConn(conn) {
    conn.on('data', (m) => { try { handle(conn, m); } catch (e) { console.error(e); } });
    conn.on('close', () => { for (const [pid, o] of online) if (o.conn === conn) { online.delete(pid); refresh(false); } });
  }
  function send(conn, m) { try { if (conn && conn.open) conn.send(m); } catch (e) {} }
  setInterval(() => {
    let ch = false;
    for (const [pid, o] of online) if (Date.now() - o.seen > 9000) { online.delete(pid); ch = true; }
    if (ch) refresh(false);
  }, 3000);
  const playerIdx = (pid) => G.players.findIndex((p) => p.pid === pid);

  function handle(conn, m) {
    if (m.t === 'join') {
      let i = playerIdx(m.pid);
      if (i < 0 && G.phase !== 'lobby') {
        i = G.players.findIndex((p) => p.name.toLowerCase() === String(m.name || '').trim().toLowerCase());
        if (i >= 0) G.players[i].pid = m.pid;
      }
      if (i < 0) {
        if (G.phase !== 'lobby') return send(conn, { t: 'reject', msg: 'Das Spiel läuft schon. Tritt mit demselben Namen bei, um weiterzuspielen.' });
        if (G.players.length >= 4) return send(conn, { t: 'reject', msg: 'Es sind schon 4 Spieler da.' });
        const used = G.players.map((p) => p.color);
        G.players.push({ pid: m.pid, name: String(m.name || 'Spieler').slice(0, 16), color: COLORS.find((c) => !used.includes(c)) || COLORS[0], score: 0, jokers: 2, stats: freshStats() });
        Sfx.play('join');
      } else if (m.name && G.phase === 'lobby') G.players[i].name = String(m.name).slice(0, 16);
      online.set(m.pid, { conn, seen: Date.now() });
      return refresh();
    }
    const pid = [...online].find(([, o]) => o.conn === conn)?.[0];
    if (!pid) return;
    online.get(pid).seen = Date.now();
    const me = playerIdx(pid);
    if (me < 0) return;
    switch (m.t) {
      case 'ping': return;
      case 'start': if (G.phase === 'lobby') startGame(); return;
      case 'set': if (G.phase === 'lobby') setSetting(m.key, m.val); return;
      case 'leave': if (G.phase === 'lobby') { G.players.splice(me, 1); online.delete(pid); refresh(); } return;
      case 'pick': if (G.phase === 'pick' && (G.plan.chooser === me || G.plan.chooser === null)) chooseRound(m.id); return;
      case 'next': return next();
      case 'pause': return togglePause();
      case 'skip': if (G.phase === 'q') { G.q.skipped = true; doReveal(); } else next(); return;
      case 'ans': return answer(me, m);
      case 'buzz': return buzz(me);
      case 'joker': return;
      case 'end': return endGame();
      case 'finale': if (['intro', 'q', 'reveal', 'board', 'pick'].includes(G.phase) && G.plan.cur !== 'finale') { stopAudio(); G.paused = null; if (G.plan.cur && G.phase !== 'pick' && G.phase !== 'board') G.plan.played.push(G.plan.cur); beginRound('finale'); } return;
      case 'again': if (G.phase === 'end') { G = newGame(true); startGame(); } return;
    }
  }
  function setSetting(key, val) {
    const st = G.settings;
    if (key === 'len' && KBE.LENGTHS[val]) st.len = val;
    else if (key === 'audio') st.audio = !!val;
    else if (key === 'auto') st.auto = !!val;
    else return;
    refresh();
  }

  // ---------- Spielablauf ----------
  // Runden, die gespielt werden dürfen. Im Marathon darf jede Runde zweimal vorkommen (neue Fragen),
  // aber erst, wenn die meisten einmal dran waren, und nie zweimal hintereinander.
  function availRounds(all) {
    const n = G.players.length, maxPlays = G.settings.len === 'marathon' ? 2 : 1;
    const ok = KBE.ROUNDS.filter((r) => (!r.minP || n >= r.minP) && (!r.audio || (G.settings.audio && !G.noAudio)));
    if (all) return ok;
    const cnt = (id) => G.plan.played.filter((x) => x === id).length;
    const fresh = ok.filter((r) => cnt(r.id) === 0);
    if (fresh.length >= 3 || maxPlays === 1) return fresh;
    const again = shuffle(ok.filter((r) => cnt(r.id) > 0 && cnt(r.id) < maxPlays && r.id !== G.plan.played[G.plan.played.length - 1]));
    return fresh.concat(again);
  }
  function startGame() {
    if (!G.players.length) return;
    G.players.forEach((p) => { p.score = 0; p.jokers = 2; p.stats = freshStats(); });
    G.plan = { total: 0, played: [], cur: null, pickOpts: [], chooser: null };
    G.plan.total = Math.min(KBE.LENGTHS[G.settings.len] || 11, availRounds(true).length * (G.settings.len === 'marathon' ? 2 : 1));
    G.startedAt = Date.now(); G.used = []; G.noAudio = false;
    Sfx.stopBg();
    // erste Runde: ein leichter Einstieg
    const first = pick(['wer', 'klicks', 'echt', 'titel'].filter((id) => availRounds().some((r) => r.id === id)));
    beginRound(first);
  }
  function beginRound(id) {
    G.plan.cur = id;
    const ctx = { used: new Set(G.used), players: G.players.map((p) => ({ name: p.name, color: p.color })), badAudio: new Set(G.badAudio) };
    G.qs = KBE.makeQuestions(id, ctx);
    G.used = [...ctx.used];
    G.qi = 0;
    G.players.forEach((p) => { p.roundPts = 0; });
    G.phase = 'intro'; G.until = Date.now() + INTRO_MS;
    Sfx.play('intro');
    refresh();
  }
  function startQuestion() {
    const q = curQ();
    if (!q) return endRound();
    KBE.markSeen(q.key);
    const now = Date.now();
    G.q = { stage: 'ans', t0: now, deadline: now + q.time * 1000, ans: {}, res: null, buzzer: null, failed: [], clock: { acc: 0, since: now }, est: null, bets: {} };
    if (q.kind === 'konter') { G.q.stage = 'est'; }
    if (q.kind === 'buzz') { G.q.stage = 'buzz'; }
    if (q.kind === 'bet') { G.q.stage = 'bet'; G.q.deadline = now + q.betTime * 1000; }
    if (q.media.type === 'audio') { G.q.stage = 'load'; G.q.deadline = now + (yt && ytReady ? 12000 : 1500); playAudio(q); }
    G.phase = 'q';
    Sfx.play('whoosh');
    refresh();
  }
  // Wer muss in dieser Stufe antworten?
  function needs(i) {
    const q = curQ(), s = G.q.stage;
    if (q.kind === 'konter') return s === 'est' ? i === q.est : s === 'ou' ? i !== q.est : false;
    if (q.kind === 'buzz') return s === 'ans' && i === G.q.buzzer;
    if (q.kind === 'mind' && q.hot !== null && G.players.length > 2) return true;
    if (s === 'load') return false;
    return true;
  }
  function answer(i, m) {
    if (G.phase !== 'q' || G.paused) return;
    const q = curQ(), s = G.q.stage, now = Date.now();
    if (!needs(i)) return;
    if (q.kind === 'bet' && s === 'bet') {
      const max = maxBet(i), v = Math.max(0, Math.min(max, Math.round(+m.v || 0)));
      G.q.bets[i] = v; Sfx.play('lock');
      if (G.players.every((p, k) => G.q.bets[k] !== undefined)) setTimeout(() => advanceBet(), 600);
      return refresh();
    }
    if (q.kind === 'konter' && s === 'ou') {
      if (G.q.ans[i]) return;
      G.q.ans[i] = { v: m.v === 'over' ? 'over' : 'under', ms: now - G.q.t0 };
    } else if (q.kind === 'buzz') {
      return buzzAnswer(i, m.v | 0);
    } else {
      if (q.kind === 'konter') { if (G.q.est) return; G.q.est = { v: clampSlider(q, +m.v), ms: now - G.q.t0 }; Sfx.play('lock'); return toOverUnder(); }
      if (G.q.ans[i]) return; // Antworten sind endgültig
      let v = m.v;
      if (q.kind === 'slider') v = clampSlider(q, +v);
      else if (q.kind === 'order') v = (Array.isArray(v) ? v.map((x) => x | 0) : []).slice(0, 4);
      else if (q.kind === 'mind') v = { self: v && v.self | 0, guess: v && v.guess !== undefined && v.guess !== null ? v.guess | 0 : null };
      else v = v | 0;
      const joker = !!m.joker && q.joker && P(i).jokers > 0;
      if (joker) { P(i).jokers--; P(i).stats.jokers++; }
      G.q.ans[i] = { v, ms: now - G.q.t0, joker };
    }
    Sfx.play('lock');
    const all = G.players.every((p, k) => !needs(k) || !!G.q.ans[k]);
    if (all) { const t0 = G.q.t0; setTimeout(() => { if (G.phase === 'q' && G.q.t0 === t0) doReveal(); }, 700); }
    refresh();
  }
  function clampSlider(q, v) { const s = q.slider; if (isNaN(v)) v = s.start; return Math.max(s.min, Math.min(s.max, v)); }
  function toOverUnder() {
    const q = curQ();
    if (G.players.length < 2) return doReveal();
    G.q.stage = 'ou'; G.q.t0 = Date.now(); G.q.deadline = G.q.t0 + q.ouTime * 1000;
    refresh();
  }
  function maxBet(i) { return Math.max(300, P(i).score); }
  function advanceBet() {
    if (G.phase !== 'q' || G.q.stage !== 'bet') return;
    G.players.forEach((p, k) => { if (G.q.bets[k] === undefined) G.q.bets[k] = 0; });
    G.q.stage = 'ans'; G.q.t0 = Date.now(); G.q.deadline = G.q.t0 + curQ().time * 1000;
    Sfx.play('whoosh');
    refresh();
  }
  // ---- Puzzle-Buzzer ----
  function clockMs() { const c = G.q.clock; return c.acc + (c.since ? Date.now() - c.since : 0); }
  function buzz(i) {
    const q = curQ();
    if (G.phase !== 'q' || q.kind !== 'buzz' || G.q.stage !== 'buzz' || G.paused || G.q.failed.includes(i)) return;
    G.q.clock.acc = clockMs(); G.q.clock.since = null;
    G.q.buzzer = i; G.q.stage = 'ans'; G.q.buzzAt = G.q.clock.acc;
    G.q.deadline = Date.now() + q.ansTime * 1000;
    Sfx.play('buzz');
    refresh();
  }
  function buzzAnswer(i, v) {
    const q = curQ();
    if (G.q.stage !== 'ans' || G.q.buzzer !== i) return;
    const ok = v === q.correct;
    G.q.ans[i] = { v, ms: G.q.buzzAt, ok };
    if (ok) return doReveal();
    Sfx.play('bad');
    G.q.failed.push(i); G.q.buzzer = null;
    if (G.q.failed.length >= G.players.length) return doReveal();
    G.q.stage = 'buzz'; G.q.clock.since = Date.now();
    G.q.deadline = Date.now() + Math.max(4000, q.time * 1000 - G.q.clock.acc);
    refresh();
  }

  function tick() {
    const now = Date.now();
    if (G.paused) return;
    if (G.phase === 'q') {
      const q = curQ();
      if (q.media.type === 'audio') audioTick(q);
      if (now >= G.q.deadline) {
        if (G.q.stage === 'load') return audioFailed(q, G.q.ad ? 'Werbung' : 'Zeitüberschreitung');
        if (q.kind === 'bet' && G.q.stage === 'bet') return advanceBet();
        if (q.kind === 'konter' && G.q.stage === 'est') { G.q.est = { v: q.slider.start, ms: q.time * 1000, auto: true }; return toOverUnder(); }
        if (q.kind === 'buzz' && G.q.stage === 'ans') return buzzAnswer(G.q.buzzer, -1);
        if (q.kind === 'buzz' && G.q.stage === 'buzz' && now < G.q.deadline + 3000) return; // kurze Gnadenfrist nach vollem Aufdecken
        return doReveal();
      }
      const left = G.q.deadline - now;
      if (left < 5000 && Math.floor(left / 1000) !== lastTickSec) { lastTickSec = Math.floor(left / 1000); if (G.q.stage !== 'load') Sfx.play('tick'); }
    } else if (['intro', 'reveal', 'board'].includes(G.phase)) {
      if ((G.phase !== 'reveal' || G.settings.auto) && now >= G.until) next();
    } else if (G.phase === 'pick' && now >= G.until) chooseRound(pick(G.plan.pickOpts));
  }
  let lastTickSec = null;
  setInterval(tick, 200);

  let lastNextAt = 0;
  function next() {
    if (Date.now() - lastNextAt < 900) return; // Doppeltipp beider Handys abfangen
    lastNextAt = Date.now();
    if (G.paused) return togglePause();
    if (G.phase === 'intro') startQuestion();
    else if (G.phase === 'reveal') { stopAudio(); G.qi++; G.qi < G.qs.length ? startQuestion() : endRound(); }
    else if (G.phase === 'board') afterBoard();
  }
  function togglePause() {
    if (!['q', 'reveal', 'intro', 'board', 'pick'].includes(G.phase)) return;
    const now = Date.now();
    if (!G.paused) {
      G.paused = { at: now };
      if (G.phase === 'q' && G.q.clock.since) { G.q.clock.acc = clockMs(); G.q.clock.since = null; G.paused.buzzRun = true; }
      if (yt && ytReady && G.phase === 'q' && curQ().media.type === 'audio') try { yt.pauseVideo(); } catch (e) {}
    } else {
      const d = now - G.paused.at;
      if (G.phase === 'q') { G.q.deadline += d; G.q.t0 += d; if (G.paused.buzzRun) G.q.clock.since = now; }
      G.until += d;
      if (audio.clipEnd) audio.clipEnd += d;
      if (yt && ytReady && G.phase === 'q' && curQ().media.type === 'audio' && audio.playing) try { yt.playVideo(); } catch (e) {}
      G.paused = null;
    }
    refresh();
  }

  // ---------- Auswertung ----------
  function doReveal() {
    if (G.phase !== 'q') return;
    const q = curQ(), n = G.players.length;
    const res = G.players.map(() => ({ pts: 0, ok: false, label: '–', joker: false }));
    const optLabel = (v) => (q.opts && q.opts[v] ? q.opts[v].label : '–');
    if (q.kind === 'mind') revealMind(q, res);
    else if (q.kind === 'konter') revealKonter(q, res);
    else if (q.kind === 'buzz') {
      G.players.forEach((p, i) => {
        const a = G.q.ans[i]; if (!a) return;
        res[i].label = optLabel(a.v);
        if (a.ok) { res[i].ok = true; res[i].pts = Math.round(100 + 200 * Math.max(0, 1 - a.ms / (q.time * 1000))); }
        else res[i].pts = -50;
      });
    } else if (q.kind === 'bet') {
      G.players.forEach((p, i) => {
        const a = G.q.ans[i], bet = G.q.bets[i] || 0, ok = !!a && a.v === q.correct;
        res[i] = { ok, pts: ok ? bet : -Math.min(bet, Math.max(0, p.score)), label: a ? optLabel(a.v) : 'keine Antwort', bet };
      });
    } else {
      G.players.forEach((p, i) => {
        const a = G.q.ans[i];
        const sc = KBE.score(q, a, a ? a.ms : 0);
        res[i].ok = sc.ok; res[i].pts = sc.pts;
        if (a && a.joker) { res[i].joker = true; res[i].pts *= 2; }
        if (!a) res[i].label = 'keine Antwort';
        else if (q.kind === 'slider') res[i].label = fmtVal(a.v, q.slider.unit);
        else if (q.kind === 'order') res[i].label = sc.hits + '/4 richtig';
        else res[i].label = optLabel(a.v);
        if (q.kind === 'slider' && a) res[i].dist = sc.dist;
      });
      // Bonus: wer beim Schätzen am nächsten dran ist
      if (q.kind === 'slider' && n > 1) {
        const ds = res.map((r) => (r.dist === undefined ? Infinity : r.dist));
        const best = Math.min(...ds);
        if (best < Infinity && ds.filter((d) => d === best).length === 1) { const b = ds.indexOf(best); res[b].pts += 50; res[b].closest = true; }
      }
    }
    // Punkte & Statistik
    res.forEach((r, i) => {
      const p = P(i), st = p.stats, a = G.q.ans[i];
      p.score += r.pts; p.roundPts = (p.roundPts || 0) + r.pts;
      st.rounds[G.plan.cur] = (st.rounds[G.plan.cur] || 0) + r.pts;
      if (q.kind !== 'mind' && (a || q.kind === 'bet')) {
        st.answered++; if (r.ok) st.correct++;
        if (r.ok && a && ['speed', 'reveal'].includes(q.scoring) && (st.fastest === null || a.ms < st.fastest)) st.fastest = a.ms;
      }
    });
    G.q.res = res;
    G.phase = 'reveal'; G.until = Date.now() + (q.kind === 'order' || q.kind === 'mind' ? REVEAL_MS + 3000 : REVEAL_MS);
    if (res.some((r) => r.pts > 0)) Sfx.play('good'); else Sfx.play('bad');
    if (q.media.type === 'audio') resumeAudio();
    refresh();
  }
  function revealMind(q, res) {
    const n = G.players.length, A = G.q.ans;
    if (q.hot === null) { // 2 Spieler: beide antworten und tippen
      [0, 1].forEach((i) => {
        const o = 1 - i, a = A[i], b = A[o];
        res[i].label = a ? q.opts[a.v.self].label : 'keine Antwort';
        if (a && b && a.v.guess !== null) {
          P(i).stats.mindTries++;
          if (a.v.guess === b.v.self) { res[i].pts += 150; res[i].ok = true; P(i).stats.mindHits++; }
        }
        if (a && a.v.guess !== null && q.opts[a.v.guess]) res[i].label += ` · Tipp: ${q.opts[a.v.guess].label} ${res[i].ok ? '✅' : '❌'}`;
      });
      if (A[0] && A[1] && A[0].v.self === A[1].v.self) { res[0].pts += 50; res[1].pts += 50; res[0].same = res[1].same = true; }
    } else {
      const h = q.hot, ha = A[h];
      for (let i = 0; i < n; i++) {
        const a = A[i];
        if (i === h) { res[i].label = ha ? q.opts[ha.v.self].label : 'keine Antwort'; continue; }
        res[i].label = a && a.v.guess !== null ? 'tippt: ' + q.opts[a.v.guess].label : 'kein Tipp';
        if (a && ha && a.v.guess !== null) { P(i).stats.mindTries++; if (a.v.guess === ha.v.self) { res[i].pts += 150; res[i].ok = true; P(i).stats.mindHits++; res[h].pts += 50; } }
      }
    }
  }
  function revealKonter(q, res) {
    const n = G.players.length, e = q.est, est = G.q.est ? G.q.est.v : q.slider.start, truth = q.answer;
    res[e].label = 'schätzt ' + fmtVal(est, q.slider.unit) + (G.q.est && G.q.est.auto ? ' (Zeit um)' : '');
    const r = Math.max(est / truth, truth / est);
    if (r <= 1.05) { res[e].pts = 200; res[e].ok = true; res[e].bull = true; }
    const right = truth > est ? 'over' : 'under';
    for (let i = 0; i < n; i++) {
      if (i === e) continue;
      const a = G.q.ans[i];
      res[i].label = a ? (a.v === 'over' ? '⬆ drüber' : '⬇ drunter') : 'kein Konter';
      if (res[e].bull) continue;
      if (a && a.v === right) { res[i].pts = 150; res[i].ok = true; }
      else { res[e].pts += 150; res[e].ok = true; }
    }
  }

  function endRound() {
    stopAudio();
    G.plan.played.push(G.plan.cur);
    G.phase = 'board'; G.until = Date.now() + BOARD_MS;
    Sfx.play('coin');
    refresh();
  }
  function afterBoard() {
    const done = G.plan.played.length;
    if (G.plan.cur === 'finale') return finishGame();
    if (done >= G.plan.total) return beginRound('finale');
    const av = availRounds();
    if (av.length <= 1) return beginRound(av[0] ? av[0].id : 'finale');
    // Wer hinten liegt, wählt
    const min = Math.min(...G.players.map((p) => p.score));
    const low = G.players.map((p, i) => i).filter((i) => P(i).score === min);
    G.plan.chooser = pick(low);
    const fr = av.filter((r) => !G.plan.played.includes(r.id)), rest = av.filter((r) => G.plan.played.includes(r.id));
    G.plan.pickOpts = shuffle(fr.map((r) => r.id)).slice(0, 3).concat(rest.map((r) => r.id)).slice(0, 3);
    G.phase = 'pick'; G.until = Date.now() + PICK_MS;
    refresh();
  }
  function chooseRound(id) {
    if (!G.plan.pickOpts.includes(id)) return;
    beginRound(id);
  }
  function finishGame() {
    G.phase = 'end';
    setTimeout(() => { Sfx.play('win'); Sfx.startBg(); }, 600);
    refresh();
  }
  function endGame() {
    stopAudio();
    G = newGame(true);
    refresh(); Sfx.startBg();
  }

  // ---------- YouTube-Audio ----------
  let yt = null, ytReady = false, audioUnlocked = false;
  const audio = { id: null, playing: false, clipEnd: 0, failStreak: 0, unlockStep: 'idle' };
  window.onYouTubeIframeAPIReady = () => {
    yt = new YT.Player('ytPlayer', {
      width: 320, height: 180, videoId: 'GpnZcQe7Ops',
      host: 'https://www.youtube.com', // youtube.com statt nocookie: nur so greift ein YouTube-Premium-Login (keine Werbung)
      playerVars: { playsinline: 1, controls: 1, rel: 0, modestbranding: 1, disablekb: 1, fs: 0, iv_load_policy: 3, start: 60 },
      events: {
        onReady: () => { ytReady = true; renderAudioPanel(); },
        onStateChange: (e) => {
          if (e.data === 1 && !audioUnlocked && G.phase === 'lobby') lobbyPoll();
          if (e.data === 1) audio.playing = true;
          if (e.data === 2 || e.data === 0) audio.playing = false;
        },
        onError: (e) => { if (G.phase === 'q' && curQ().media.type === 'audio') audioFailed(curQ(), 'Video gesperrt (' + e.data + ')'); },
      },
    });
  };
  // Werbung: YouTube zeigt in eingebetteten Videos oft Werbung (Premium greift dort meist nicht).
  // Solange Werbung läuft, ist der Player stumm; der Song startet erst danach mit Ton.
  const LOBBY_START = 60, AD_MAX = 25000;
  const ytNow = () => { let t = 0, st = -1, muted = false; try { t = yt.getCurrentTime() || 0; st = yt.getPlayerState(); muted = yt.isMuted(); } catch (e) {} return { t, st, muted }; };
  const isAdTime = (p, start) => (p.st === 1 || p.st === 3) && p.t < start - 3;
  // Lobby: Antippen des kleinen Videos schaltet den Ton frei – erst wenn das echte Video (nicht die Werbung) läuft
  function lobbyPoll() {
    if (audioUnlocked || !yt || !ytReady || G.phase !== 'lobby') { audio.lobbyAd = false; return; }
    const p = ytNow(), now = Date.now();
    if (isAdTime(p, LOBBY_START)) {
      if (!p.muted) try { yt.mute(); } catch (e) {}
      if (!audio.lobbyAd) { audio.lobbyAd = true; renderAudioPanel(); }
      return;
    }
    if (p.st !== 1 || p.t < LOBBY_START - 1.5) return;
    if (p.muted && audio.lobbyAd) { // nach der Werbung Ton wieder an
      try { yt.unMute(); } catch (e) {}
      if (!audio.unmuteAt) audio.unmuteAt = now;
      if (now - audio.unmuteAt < 2500) return;
    }
    audio.unmuteAt = 0;
    const wasAd = audio.lobbyAd; audio.lobbyAd = false;
    if (!p.muted) {
      audioUnlocked = true; audio.unlockStep = 'done'; Sfx.play('good');
      setTimeout(() => { try { yt.pauseVideo(); } catch (e) {} }, 900);
      broadcast();
    } else { try { yt.pauseVideo(); } catch (e) {} if (wasAd) try { yt.seekTo(LOBBY_START, true); } catch (e) {} }
    renderAudioPanel();
  }
  setInterval(lobbyPoll, 300);
  function loadYT() {
    const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => renderAudioPanel(true);
    document.head.appendChild(s);
  }
  function playAudio(q) {
    audio.id = q.media.id; audio.clipEnd = 0; audio.playing = false;
    if (!yt || !ytReady) return; // tick() meldet Zeitüberschreitung
    audio.adSince = 0;
    // stumm starten: falls zuerst Werbung kommt, bleibt sie stumm; Ton geht an, sobald der Song läuft
    try { yt.mute(); yt.setVolume(100); yt.loadVideoById({ videoId: q.media.id, startSeconds: q.media.start }); } catch (e) {}
  }
  function audioTick(q) {
    if (!yt || !ytReady || G.phase !== 'q') return;
    const p = ytNow(), t = p.t, st = p.st;
    if (G.q.stage === 'load') {
      if (isAdTime(p, q.media.start)) { // Werbung läuft: stumm lassen, höchstens AD_MAX warten
        if (!p.muted) try { yt.mute(); } catch (e) {}
        audio.mutedSince = 0;
        if (!G.q.ad) { G.q.ad = true; audio.adSince = Date.now(); G.q.deadline = Math.max(G.q.deadline, audio.adSince + AD_MAX); refresh(); }
        return;
      }
      if (st === 1 && p.muted) { // Song läuft, aber stumm (unsere Werbe-Stummschaltung oder iOS ohne Freischaltung)
        try { yt.unMute(); } catch (e) {}
        if (!audio.mutedSince) audio.mutedSince = Date.now();
        else if (Date.now() - audio.mutedSince > 2500) { audio.mutedSince = 0; return audioFailed(q, 'stumm'); }
        return;
      }
      audio.mutedSince = 0;
      if (st === 1 && t >= q.media.start - 1.5) { // Song läuft mit Ton
        audio.failStreak = 0;
        const now = Date.now();
        G.q.stage = 'ans'; G.q.t0 = now; G.q.deadline = now + q.time * 1000; audio.clipEnd = now + q.media.len * 1000;
        refresh();
      }
    } else if (audio.clipEnd && Date.now() > audio.clipEnd && audio.playing) { try { yt.pauseVideo(); } catch (e) {} audio.clipEnd = 0; }
  }
  function audioFailed(q, why) {
    if (G.phase !== 'q' || G.q.stage !== 'load' && !String(why).startsWith('Video')) return;
    G.badAudio.push(q.media.id);
    stopAudio();
    if (why === 'Werbung') { // zu lange Werbung: einfach anderen Song nehmen, zählt nicht als Tonproblem
      banner('Zu lange Werbung – wir nehmen einen anderen Song.', 'info', 4000);
      const c2 = { used: new Set(G.used), players: G.players.map((p) => ({ name: p.name, color: p.color })), badAudio: new Set(G.badAudio) };
      const r2 = KBE.makeQuestions(G.plan.cur, c2)[0];
      G.used = [...c2.used]; G.qs[G.qi] = r2;
      return startQuestion();
    }
    audio.failStreak++;
    const ctx = { used: new Set(G.used), players: G.players.map((p) => ({ name: p.name, color: p.color })), badAudio: new Set(G.badAudio) };
    let rep;
    if (audio.failStreak >= 2 || (why === 'stumm' && !audioUnlocked)) {
      G.noAudio = true; // Musikrunde in diesem Spiel nicht nochmal anbieten
      banner('Ton klappt gerade nicht (Tipp: in der Lobby einmal auf ▶ tippen). Statt Songs gibt\'s Thumbnails.', 'info', 7000);
      rep = KBE.makeQuestions('wer', ctx)[0];
      // restliche Song-Fragen dieser Runde ebenfalls ersetzen
      for (let k = G.qi + 1; k < G.qs.length; k++) if (G.qs[k].media.type === 'audio') G.qs[k] = KBE.makeQuestions('wer', ctx)[0];
    } else rep = KBE.makeQuestions(G.plan.cur, ctx)[0];
    G.used = [...ctx.used];
    G.qs[G.qi] = rep;
    startQuestion();
  }
  function resumeAudio() { if (yt && ytReady) try { yt.playVideo(); } catch (e) {} }
  function stopAudio() { if (yt && ytReady) try { yt.pauseVideo(); } catch (e) {} audio.playing = false; audio.clipEnd = 0; }
  function renderAudioPanel(failed) {
    const ok = audioUnlocked;
    $('audioStatus').innerHTML = `<span class="dot ${ok ? 'on' : ''}"></span>${ok ? 'freigeschaltet' : failed ? 'YouTube nicht erreichbar' : 'noch nicht freigeschaltet'}`;
    $('audioHint').textContent = ok ? 'Passt! Die Musikrunde kann Songs abspielen.' : audio.lobbyAd ? 'Werbung läuft (stumm) – danach ist der Ton automatisch freigeschaltet.' : failed ? 'Ohne YouTube-Verbindung wird die Musikrunde übersprungen.' : 'Einmal hier unten im Video auf ▶ tippen – dann darf das iPad später Songs abspielen. Das Video stoppt sofort wieder.';
    $('audioPanel').classList.toggle('hidden', !G.settings.audio);
    $('ytBox').className = 'yt-box ' + (G.phase === 'lobby' && G.settings.audio && !ok && entered ? 'check' : 'stealth');
  }

  // ---------- Status an Handys ----------
  function qView(i) {
    const q = curQ(), s = G.q, v = { kind: q.kind, stage: s.stage, prompt: q.prompt, left: Math.max(0, s.deadline - Date.now()), total: (s.deadline - s.t0) };
    v.opts = (q.opts || []).map((o) => ({ label: o.label, sub: o.sub, img: o.img, color: o.color }));
    if (q.kind === 'order') v.items = q.items.map((o) => ({ label: o.label, sub: o.sub, img: o.img }));
    if (q.slider) v.slider = { min: q.slider.min, max: q.slider.max, log: q.slider.log, unit: q.slider.unit, start: q.slider.start };
    v.needs = needs(i);
    v.joker = q.joker && P(i).jokers > 0;
    const a = s.ans[i];
    v.done = q.kind === 'konter' ? (s.stage === 'est' ? !!s.est : !!a) : q.kind === 'bet' && s.stage === 'bet' ? s.bets[i] !== undefined : !!a;
    v.mine = a ? a.v : null;
    if (q.kind === 'konter') { v.est = q.est; v.estVal = s.est ? fmtVal(s.est.v, q.slider.unit) : null; }
    if (q.kind === 'mind') { v.hot = q.hot; v.partner = G.players.length === 2 ? P(1 - i).name : q.hot !== null ? P(q.hot).name : ''; }
    if (q.kind === 'buzz') { v.buzzer = s.buzzer; v.failed = s.failed; v.excluded = s.failed.includes(i); }
    if (q.kind === 'bet') { v.topic = q.topic; v.maxBet = maxBet(i); v.bet = s.bets[i]; v.score = P(i).score; }
    if (q.media.type === 'audio') v.audio = true;
    return v;
  }
  function revealView(i) {
    const q = curQ(), r = G.q.res;
    return {
      correct: q.correct, kind: q.kind, prompt: q.prompt,
      answer: answerText(q), info: q.info, rid: q.rid || (q.media && q.media.id) || null,
      mine: r[i], list: r.map((x, k) => ({ name: P(k).name, color: P(k).color, label: x.label, pts: x.pts, ok: x.ok })),
    };
  }
  function answerText(q) {
    if (q.kind === 'slider' || q.kind === 'konter') return fmtVal(q.answer, q.slider.unit);
    if (q.kind === 'order') return q.order.map((k) => q.items[k].val).join(' → ');
    if (q.kind === 'mind') return '';
    return q.opts[q.correct] ? q.opts[q.correct].label : '';
  }
  function viewFor(i) {
    const v = {
      t: 'state', me: i, phase: G.phase, paused: !!G.paused,
      players: G.players.map((p, k) => ({ name: p.name, color: p.color, score: p.score, jokers: p.jokers, online: online.has(p.pid) || k === i })),
    };
    if (G.phase === 'lobby') { v.settings = G.settings; v.audioOk = audioUnlocked; }
    if (G.plan && G.phase !== 'lobby') {
      const r = round();
      v.round = r ? { id: r.id, name: r.name, icon: r.icon, desc: r.desc, num: G.plan.cur === 'finale' ? G.plan.total + 1 : G.plan.played.length + (G.phase === 'board' ? 0 : 1), total: G.plan.total + 1, qi: G.qi, qn: G.qs.length } : null;
    }
    if (G.phase === 'pick') { v.pick = { chooser: G.plan.chooser, opts: G.plan.pickOpts.map((id) => { const r = KBE.byId[id]; return { id, name: r.name, icon: r.icon, desc: r.desc }; }), left: G.until - Date.now() }; }
    if (G.phase === 'q') v.q = qView(i);
    if (G.phase === 'reveal') v.reveal = revealView(i);
    if (G.phase === 'board') v.board = G.players.map((p) => ({ name: p.name, color: p.color, score: p.score, roundPts: p.roundPts || 0 }));
    if (G.phase === 'end') v.stats = statRows();
    return v;
  }
  function broadcast() { G.players.forEach((p, i) => { const o = online.get(p.pid); if (o) send(o.conn, viewFor(i)); }); }
  function refresh(doSave = true) { if (doSave) save(); render(); broadcast(); }
  function statRows() {
    return G.players.map((p) => {
      const rs = Object.entries(p.stats.rounds).sort((a, b) => b[1] - a[1]);
      const best = rs[0] ? KBE.byId[rs[0][0]] : null;
      return { name: p.name, color: p.color, score: p.score, answered: p.stats.answered, correct: p.stats.correct, fastest: p.stats.fastest, jokers: p.stats.jokers,
        mind: p.stats.mindTries ? `${p.stats.mindHits}/${p.stats.mindTries}` : '–', best: best ? best.icon + ' ' + best.name : '–' };
    }).sort((a, b) => b.score - a.score);
  }

  // ---------- Darstellung ----------
  function show(id) { ['splash', 'lobby', 'game'].forEach((s) => $(s).classList.toggle('hidden', s !== id)); }
  let entered = false, stageKey = '';
  function render() {
    if (!entered) return;
    renderAudioPanel();
    if (G.phase === 'lobby') { show('lobby'); renderLobby(); stageKey = ''; return; }
    show('game');
    renderTop(); renderStage();
  }
  function renderLobby() {
    const ps = G.players;
    $('lobbyPlayers').innerHTML = ps.length ? ps.map((p, i) => `
      <div class="lp pop" style="--c:${p.color}"><span class="dot ${online.has(p.pid) ? 'on' : 'off'}"></span><b>${esc(p.name)}</b>
      <button class="btn small secondary" data-kick="${i}">✕</button></div>`).join('') : '<p class="muted">Noch niemand da – scannt den Code mit euren Handys.</p>';
    $('lobbyPlayers').querySelectorAll('[data-kick]').forEach((b) => b.onclick = () => { G.players.splice(+b.dataset.kick, 1); refresh(); });
    const st = G.settings, lenTxt = { kurz: 'Kurz · 6 Runden · ~25 Min.', mittel: 'Mittel · 11 Runden · ~45 Min.', lang: 'Lang · alle 16 Runden · ~1¼ Std.', marathon: 'Marathon · 28 Runden · ~2 Std.' };
    $('lobbySettings').innerHTML = `<div class="set-chips"><span class="pill">⏱ ${lenTxt[st.len]}</span><span class="pill">🎧 Musikrunde ${st.audio ? 'an' : 'aus'}</span><span class="pill">⏩ Automatisch weiter ${st.auto ? 'an' : 'aus'}</span></div>
      <p class="muted small">Einstellungen ändert ihr auf dem Handy.</p>`;
    $('lobbyHint').textContent = ps.length ? 'Alle da? Dann auf einem Handy „Spiel starten“ tippen.' : 'Gestartet wird auf dem Handy.';
  }
  function renderTop() {
    const r = round();
    $('roundTag').innerHTML = r && G.phase !== 'end' ? `<span class="ri">${r.icon}</span><div><b>${esc(r.name)}</b><small>${G.phase === 'q' || G.phase === 'reveal' ? `Frage ${G.qi + 1}/${G.qs.length} · ` : ''}Runde ${G.plan.cur === 'finale' ? 'Finale' : Math.min(G.plan.total, G.plan.played.length + (G.phase === 'board' ? 0 : 1)) + '/' + G.plan.total}</small></div>` : '<div class="logo kb h2">Klickbait</div>';
    const q = G.phase === 'q' ? curQ() : null;
    $('scores').innerHTML = G.players.map((p, i) => {
      let st = '';
      if (q && G.q) {
        const done = q.kind === 'bet' && G.q.stage === 'bet' ? G.q.bets[i] !== undefined : q.kind === 'konter' && G.q.stage === 'est' ? (i === q.est ? !!G.q.est : false) : !!G.q.ans[i];
        if (needs(i) || done) st = done ? '<em class="ans-ok">✓</em>' : '<em class="ans-wait">…</em>';
        if (q.kind === 'buzz' && G.q.failed.includes(i)) st = '<em class="ans-x">✗</em>';
      }
      const res = G.phase === 'reveal' && G.q.res ? G.q.res[i] : null;
      const delta = res ? `<span class="delta ${res.pts > 0 ? 'up' : res.pts < 0 ? 'down' : ''}">${res.pts > 0 ? '+' : ''}${res.pts}${res.joker ? ' ×2' : ''}</span>` : '';
      return `<div class="score" style="--c:${p.color}"><span class="dot ${online.has(p.pid) ? 'on' : 'off'}"></span><b>${esc(p.name)}</b>
        <span class="jk">${'🃏'.repeat(p.jokers)}</span>${st}<span class="cnt">${p.score}</span>${delta}</div>`;
    }).join('');
  }
  function renderStage() {
    const q = curQ(), s = G.q;
    const key = JSON.stringify([G.phase, G.plan && G.plan.cur, G.qi, s && [s.stage, s.buzzer, s.failed && s.failed.length, !!s.est, s.ad], G.paused && 1, G.phase === 'pick' && G.plan.pickOpts]);
    const tm = $('timer');
    if (key !== stageKey) {
      stageKey = key;
      $('stage').innerHTML = stageHtml();
      afterStage();
    }
    tm.classList.toggle('hidden', !(G.phase === 'q' && s && s.stage !== 'load') && !['intro', 'reveal', 'board', 'pick'].includes(G.phase));
    if (G.paused) $('stage').insertAdjacentHTML('beforeend', $('stage').querySelector('.pause-ov') ? '' : '<div class="pause-ov"><div>⏸ Pause</div><small>Weiter auf dem Handy</small></div>');
  }
  function optGrid(q, rev) {
    const ans = G.q.ans, res = G.q.res;
    return `<div class="opts n${q.opts.length}">${q.opts.map((o, k) => {
      const pickers = rev ? G.players.map((p, i) => (ans[i] && ans[i].v === k ? `<i style="background:${p.color}" title="${esc(p.name)}">${esc(p.name[0])}</i>` : '')).join('') : '';
      const cls = rev ? (k === q.correct ? 'right' : 'wrong') : '';
      return `<div class="opt ${cls}" style="--oc:${OPT_COLORS[k]}"><span class="sh">${OPT_SHAPES[k]}</span><span class="ol">${esc(o.label)}</span><span class="pk">${pickers}</span></div>`;
    }).join('')}</div>`;
  }
  const img = (id, cls = '') => `<div class="thumb ${cls}"><img src="${thumb(id)}" alt="" referrerpolicy="strict-origin-when-cross-origin"></div>`;
  function mediaHtml(q, rev) {
    const m = q.media;
    switch (m.type) {
      case 'thumb': return img(m.id, 'big');
      case 'pixel': case 'spot': return rev ? img(m.id, 'big') : `<div class="thumb big"><canvas id="pix" width="480" height="270"></canvas></div>`;
      case 'zoom': return `<div class="thumb big zoomer"><img id="zoomImg" src="${thumb(m.id)}" style="transform-origin:${m.fx}% ${m.fy}%;${rev ? '' : 'transform:scale(10)'}" alt=""></div>`;
      case 'puzzle': return `<div class="thumb big puzzle">${`<img src="${thumb(m.id)}" alt="">`}<div class="tiles">${rev ? '' : m.tiles.map((t) => `<i data-t="${t}"></i>`).join('')}</div></div>`;
      case 'title': return `<div class="title-card glass">${m.ch ? `<div class="tc-ch">${esc(m.ch)}</div>` : ''}<div class="tc-t">${esc(m.title)}</div>${rev && q.rid ? `<img class="tc-img" src="${thumb(q.rid)}" alt="">` : ''}</div>`;
      case 'card': return `<div class="vcard">${img(m.id)}<div class="vc-t">${esc(m.title)}</div><div class="muted">${esc(m.ch)}</div></div>`;
      case 'chan': return `<div class="chcard">${m.id ? img(m.id, 'small') : ''}<div class="ch-name">${esc(m.ch)}</div></div>`;
      case 'audio': return `<div class="audio-vis ${rev ? 'rev' : ''}">${rev ? img(m.id, 'big') : `<div class="yt-logo"><span>♪</span></div><div class="eq on">${'<i></i>'.repeat(11)}</div>`}</div>`;
      case 'two': return `<div class="duel">${q.opts.map((o, k) => {
        const cls = rev ? (k === q.correct ? 'right' : 'wrong') : '';
        const pickers = rev ? G.players.map((p, i) => (G.q.ans[i] && G.q.ans[i].v === k ? `<i style="background:${p.color}">${esc(p.name[0])}</i>` : '')).join('') : '';
        return `<div class="duel-c ${cls}" style="--oc:${OPT_COLORS[k]}">${img(o.img)}<div class="dl">${OPT_SHAPES[k]} ${esc(o.label)}</div>${o.sub ? `<div class="muted">${esc(o.sub)}</div>` : ''}${rev ? `<div class="dv">${esc(o.val)}</div>` : ''}<div class="pk">${pickers}</div></div>`;
      }).join('<div class="vs">VS</div>')}</div>`;
      case 'items': return `<div class="items">${(rev ? q.order : q.items.map((x, k) => k)).map((k, pos) => { const o = q.items[k]; return `<div class="item" style="--oc:${OPT_COLORS[k]}">${img(o.img)}<div><span class="ib">${rev ? pos + 1 + '.' : OPT_SHAPES[k]}</span> ${esc(o.label)}</div><div class="muted small">${esc(o.sub)}${rev ? ' · <b class="gold">' + o.val + '</b>' : ''}</div></div>`; }).join('')}</div>`;
      case 'grid': return `<div class="vgrid">${q.opts.map((o, k) => `<div class="item" style="--oc:${OPT_COLORS[k]}">${img(o.img)}<div><span class="ib">${OPT_SHAPES[k]}</span> ${esc(o.label)}</div></div>`).join('')}</div>`;
      default: return '';
    }
  }
  function stageHtml() {
    const r = round();
    switch (G.phase) {
      case 'intro': return `<div class="intro pop"><div class="intro-ic">${r.icon}</div><div class="intro-n">${G.plan.cur === 'finale' ? 'Finale' : 'Runde ' + (G.plan.played.length + 1)}</div><h1 class="headline">${esc(r.name)}</h1><p class="intro-d">${esc(r.desc)}</p><p class="muted">${G.qs.length} Fragen · gleich geht's los</p></div>`;
      case 'pick': {
        const c = G.plan.chooser;
        return `<div class="center-col"><h1 class="headline">${c !== null ? nm(c) + ' wählt die nächste Runde' : 'Nächste Runde wählen'}</h1>
          <p class="muted">${G.players.length > 1 ? 'Wer hinten liegt, darf aussuchen – auf dem Handy.' : 'Auf dem Handy auswählen.'}</p>
          <div class="pick-grid">${G.plan.pickOpts.map((id) => { const x = KBE.byId[id]; return `<div class="pick-c glass"><div class="pc-ic">${x.icon}</div><b>${esc(x.name)}</b><p class="muted">${esc(x.desc)}</p></div>`; }).join('')}</div></div>`;
      }
      case 'q': return questionHtml(false);
      case 'reveal': return questionHtml(true);
      case 'board': {
        const rows = G.players.map((p, i) => ({ p, i })).sort((a, b) => b.p.score - a.p.score);
        const max = Math.max(1, ...G.players.map((p) => Math.abs(p.score)));
        const left = G.plan.total - G.plan.played.length;
        return `<div class="board"><h1 class="headline">${G.plan.cur === 'finale' ? 'Endstand' : 'Zwischenstand'}</h1>
          ${rows.map(({ p }, k) => `<div class="brow pop" style="--c:${p.color};animation-delay:${k * 0.12}s"><span class="bpos">${k + 1}.</span><b>${esc(p.name)}</b>
            <div class="bbar"><i style="width:${Math.max(2, (Math.max(0, p.score) / max) * 100)}%"></i></div><span class="bsc">${p.score}</span><span class="delta ${p.roundPts > 0 ? 'up' : p.roundPts < 0 ? 'down' : ''}">${p.roundPts >= 0 ? '+' : ''}${p.roundPts}</span></div>`).join('')}
          <p class="muted">${G.plan.cur === 'finale' ? '' : left > 0 ? `Noch ${left} Runde${left > 1 ? 'n' : ''} + Finale` : 'Jetzt kommt das Finale!'}</p></div>`;
      }
      case 'end': {
        const rows = statRows();
        const fmt = (ms) => (ms === null ? '–' : (ms / 1000).toFixed(1).replace('.', ',') + ' s');
        const mins = Math.max(1, Math.round((Date.now() - (G.startedAt || Date.now())) / 60000));
        return `<div class="won"><div class="trophy pop">🏆</div><h1 class="headline"><b style="color:${rows[0].color}">${esc(rows[0].name)}</b> gewinnt mit ${rows[0].score} Punkten!</h1>
          <p class="muted">${mins} Minuten · „Nochmal spielen“ auf dem Handy</p>
          <table class="stats glass"><thead><tr><th>Spieler</th><th>Punkte</th><th>Richtig</th><th>Schnellste Antwort</th><th>Gedanken gelesen</th><th>Beste Runde</th></tr></thead><tbody>
          ${rows.map((x) => `<tr><td><b style="color:${x.color}">${esc(x.name)}</b></td><td class="big">${x.score}</td><td>${x.correct}/${x.answered}</td><td>${fmt(x.fastest)}</td><td>${x.mind}</td><td>${esc(x.best)}</td></tr>`).join('')}
          </tbody></table></div>${confetti()}`;
      }
    }
    return '';
  }
  function questionHtml(rev) {
    const q = curQ(), s = G.q;
    let head = `<h1 class="qprompt">${esc(q.prompt)}</h1>`, body = mediaHtml(q, rev), foot = '';
    if (['mc', 'buzz', 'bet'].includes(q.kind) && !['two', 'list'].includes(q.media.type)) foot = optGrid(q, rev);
    if (q.media.type === 'list') foot = optGrid(q, rev);
    if (q.kind === 'duel' && q.media.type !== 'two') foot = optGrid(q, rev);
    if (q.kind === 'mind' && q.media.type !== 'grid') foot = `<div class="opts n${q.opts.length}">${q.opts.map((o, k) => `<div class="opt" style="--oc:${OPT_COLORS[k]}"><span class="sh">${OPT_SHAPES[k]}</span><span class="ol">${esc(o.label)}</span><span class="pk">${rev ? G.players.map((p, i) => (s.ans[i] && s.ans[i].v.self === k ? `<i style="background:${p.color}">${esc(p.name[0])}</i>` : '')).join('') : ''}</span></div>`).join('')}</div>`;
    let note = '';
    if (!rev) {
      if (s.stage === 'load') note = `<p class="muted">${s.ad ? 'Werbung läuft (stumm) … gleich kommt der Song' : 'Song wird geladen …'}</p>`;
      if (q.kind === 'slider') note = `<p class="muted big-note">Schieberegler auf dem Handy!</p>`;
      if (q.kind === 'order') note = `<p class="muted big-note">Auf dem Handy in die richtige Reihenfolge tippen.</p>`;
      if (q.kind === 'mind') note = q.hot === null ? `<p class="muted big-note">Erst für dich antworten – dann tippen, was dein Gegenüber gewählt hat.</p>` : `<p class="muted big-note">${nm(q.hot)} antwortet ehrlich – alle anderen tippen, was ${esc(P(q.hot).name)} wählt.</p>`;
      if (q.kind === 'konter') note = s.stage === 'est' ? `<p class="hint">${nm(q.est)} schätzt …</p>` : `<p class="hint">${nm(q.est)} sagt: <span class="gold big-num">${fmtVal(s.est.v, q.slider.unit)}</span></p><p class="muted">Jetzt kontern: drüber oder drunter?</p>`;
      if (q.kind === 'buzz') note = s.stage === 'ans' ? `<p class="hint pop">🔔 ${nm(s.buzzer)} hat gebuzzert und antwortet!</p>` : `<p class="muted">${s.failed.length ? s.failed.map(nm).join(', ') + ' lag daneben – ' : ''}Wer es erkennt: BUZZ auf dem Handy!</p>`;
      if (q.kind === 'bet') note = s.stage === 'bet' ? `<p class="hint">Setzt eure Punkte auf dem Handy! Die Frage kommt gleich …</p>` : `<p class="muted">Einsätze: ${G.players.map((p, i) => `${nm(i)} ${s.bets[i] || 0}`).join(' · ')}</p>`;
      if (q.kind === 'bet' && s.stage === 'bet') { head = `<h1 class="qprompt">Wie viel setzt ihr?</h1>`; body = `<div class="bet-ic pop">🎰</div><p class="hint">Thema: ${esc(q.topic || '')}</p>`; foot = ''; }
    } else {
      note = revealNote(q);
    }
    return `<div class="qwrap kind-${q.kind} m-${q.media.type} ${rev ? 'is-rev' : ''}">${head}<div class="qmedia">${body}</div>${note}${foot}</div>`;
  }
  function revealNote(q) {
    const res = G.q.res;
    const list = `<div class="rlist">${G.players.map((p, i) => `<div class="rchip ${res[i].pts > 0 ? 'ok' : res[i].pts < 0 ? 'neg' : ''}" style="--c:${p.color}"><b>${esc(p.name)}</b><span>${esc(res[i].label)}</span><em>${res[i].pts > 0 ? '+' : ''}${res[i].pts}${res[i].joker ? ' (×2)' : ''}${res[i].closest ? ' 🎯' : ''}${res[i].same ? ' 💞' : ''}${res[i].bull ? ' 🎯' : ''}</em></div>`).join('')}</div>`;
    let ans = '';
    if (q.kind === 'slider' || q.kind === 'konter') ans = `<p class="answer">Richtig: <span class="gold big-num">${fmtVal(q.answer, q.slider.unit)}</span></p>`;
    if (q.kind === 'mind') {
      const same = res.some((r) => r.same);
      ans = `<p class="answer">${same ? '💞 Gleiche Wellenlänge!' : q.hot !== null ? nm(q.hot) + ' hat gewählt: ' + esc(res[q.hot].label) : 'Gelesen oder verlesen?'}</p>`;
    }
    if (q.kind === 'buzz' && !res.some((r) => r.ok)) ans = `<p class="answer">Richtig war: <b>${esc(q.opts[q.correct].label)}</b></p>`;
    if (G.q.skipped) ans = `<p class="answer muted">Übersprungen</p>`;
    return `${ans}${q.info ? `<p class="info">${esc(q.info)}</p>` : ''}${list}`;
  }
  function confetti() {
    let h = '<div class="confetti">';
    for (let i = 0; i < 70; i++) h += `<i style="left:${Math.random() * 100}%;background:${COLORS[i % 4]};animation-delay:${Math.random() * 3}s;animation-duration:${3 + Math.random() * 3}s"></i>`;
    return h + '</div>';
  }

  // ---------- Animationen (Timer, Pixel, Zoom, Puzzle) ----------
  let pixImg = null, pixId = null;
  function afterStage() {
    if (G.phase === 'q' && ['pixel', 'spot'].includes(curQ().media.type)) {
      const id = curQ().media.id;
      if (pixId !== id) { pixImg = new Image(); pixImg.src = thumb(id); pixId = id; }
    }
  }
  function progress() {
    if (G.phase !== 'q') return 1;
    const q = curQ(), s = G.q, now = G.paused ? G.paused.at : Date.now();
    if (q.kind === 'buzz') { const c = s.clock; return Math.min(1, (c.acc + (c.since && !G.paused ? now - c.since : 0)) / (q.time * 1000)); }
    if (s.stage === 'load') return 0;
    return Math.min(1, Math.max(0, (now - s.t0) / Math.max(1, s.deadline - s.t0)));
  }
  function frame() {
    requestAnimationFrame(frame);
    if (!entered || G.phase === 'lobby') return;
    const now = G.paused ? G.paused.at : Date.now();
    const bar = $('timer').firstElementChild;
    let f = 0;
    if (G.phase === 'q' && G.q) f = (G.q.deadline - now) / Math.max(1, G.q.deadline - G.q.t0);
    else if (['intro', 'reveal', 'board', 'pick'].includes(G.phase)) f = G.phase === 'reveal' && !G.settings.auto ? 0 : (G.until - now) / (G.phase === 'intro' ? INTRO_MS : G.phase === 'board' ? BOARD_MS : G.phase === 'pick' ? PICK_MS : REVEAL_MS);
    if (G.phase === 'q' && curQ().kind === 'buzz' && G.q.stage === 'buzz') f = 1 - progress();
    bar.style.transform = `scaleX(${Math.max(0, Math.min(1, f))})`;
    $('timer').classList.toggle('warn', G.phase === 'q' && f < 0.25);
    if (G.phase !== 'q') return;
    const q = curQ(), p = progress();
    if (q.media.type === 'pixel') {
      const cv = $('pix');
      if (cv && pixImg && pixImg.complete && pixImg.naturalWidth) {
        const block = Math.max(1, Math.round(80 * Math.pow(1 - p, 1.5)));
        const w = Math.max(1, Math.ceil(480 / block)), h = Math.max(1, Math.ceil(270 / block));
        const c = cv.getContext('2d');
        if (!frame.tmp) frame.tmp = document.createElement('canvas');
        const t = frame.tmp; t.width = w; t.height = h;
        const tc = t.getContext('2d');
        const sh = pixImg.naturalHeight * 0.75, sy = (pixImg.naturalHeight - sh) / 2; // 4:3-Balken wegschneiden
        tc.drawImage(pixImg, 0, sy, pixImg.naturalWidth, sh, 0, 0, w, h);
        c.imageSmoothingEnabled = false;
        c.drawImage(t, 0, 0, w, h, 0, 0, 480, 270);
      }
    } else if (q.media.type === 'zoom') {
      const z = $('zoomImg');
      if (z) z.style.transform = `scale(${(1 + 9 * Math.pow(1 - p, 1.25)).toFixed(3)})`;
    } else if (q.media.type === 'spot') {
      // Taschenlampe: kleiner Lichtkegel wandert übers dunkle Thumbnail und wird langsam größer
      const cv = $('pix');
      if (cv && pixImg && pixImg.complete && pixImg.naturalWidth) {
        const c = cv.getContext('2d'), t = (now - G.q.t0) / 1000, sd = q.media.fx || 37;
        const sh = pixImg.naturalHeight * 0.75, sy = (pixImg.naturalHeight - sh) / 2;
        const cx = 240 + 190 * Math.sin(t * 0.9 + sd), cy = 135 + 105 * Math.sin(t * 1.37 + sd * 2);
        const r = 34 + 120 * Math.pow(p, 1.4);
        c.fillStyle = '#050308'; c.fillRect(0, 0, 480, 270);
        c.save(); c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.clip();
        c.drawImage(pixImg, 0, sy, pixImg.naturalWidth, sh, 0, 0, 480, 270);
        c.restore();
        const g = c.createRadialGradient(cx, cy, r * 0.7, cx, cy, r); g.addColorStop(0, 'rgba(5,3,8,0)'); g.addColorStop(1, 'rgba(5,3,8,.85)');
        c.fillStyle = g; c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fill();
      }
    } else if (q.media.type === 'puzzle') {
      const shown = Math.floor(p * 20) + 1;
      document.querySelectorAll('.tiles i').forEach((el) => { const idx = q.media.tiles.indexOf(+el.dataset.t); el.classList.toggle('off', idx < shown); });
    }
    // regelmäßig neu senden, damit die Handys die Restzeit kennen
    if (now - (frame.lastB || 0) > 2500) { frame.lastB = now; broadcast(); }
    renderTopThrottle(now);
  }
  function renderTopThrottle(now) { if (now - (frame.lastT || 0) > 500) { frame.lastT = now; renderTop(); } }
  requestAnimationFrame(frame);

  // ---------- Bedienung am iPad (nur Notfall) ----------
  const muteBtns = ['btnMute', 'btnMuteL'];
  function syncMute() { muteBtns.forEach((id) => ($(id).textContent = Sfx.muted ? '🔇' : '🔊')); }
  muteBtns.forEach((id) => ($(id).onclick = () => { Sfx.setMuted(!Sfx.muted); syncMute(); }));
  syncMute();

  function boot() {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (e) {}
    if (saved && saved.v === 1 && saved.players) { G = saved; G.settings = { ...defaultSettings(), ...G.settings }; G.paused = null; }
    if (G.phase !== 'lobby') $('btnEnter').textContent = 'Spiel fortsetzen';
    $('btnEnter').onclick = enter;
    openRoom();
    loadYT();
    show('splash');
  }
  function enter() {
    Sfx.init(); KB.keepAwake(); entered = true;
    if (yt && ytReady && !audioUnlocked && G.settings.audio) try { yt.unMute(); yt.playVideo(); } catch (e) {}
    try {
      const el = document.documentElement, fs = el.requestFullscreen || el.webkitRequestFullscreen;
      if (fs && !matchMedia('(display-mode: standalone)').matches && !(document.fullscreenElement || document.webkitFullscreenElement)) { const r = fs.call(el); if (r && r.catch) r.catch(() => {}); }
    } catch (e) {}
    // Fortsetzen: laufende Frage neu starten
    if (G.phase === 'q') startQuestion();
    else if (G.phase === 'lobby') { refresh(); Sfx.startBg(); }
    else { if (G.until) G.until = Date.now() + 4000; refresh(); }
  }
  // Für automatische Tests
  window.__kb = { get G() { return G; }, next, doReveal: () => doReveal(), begin: (id) => beginRound(id) };
  boot();
})();
