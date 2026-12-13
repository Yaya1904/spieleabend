// Fragen-Generatoren und Runden für Klickbait (läuft nur auf dem TV/iPad)
window.KBE = (() => {
  const { shuffle, pick } = KB;
  const CH = window.KB_CH;
  const V = window.KB_V.map(([id, ch, t, v, y, d, flag, old]) => ({ id, ch, t, v, y, d, flag: !!flag, old: !!old }));
  const VID = new Map(V.map((v) => [v.id, v]));
  const byCh = {};
  V.forEach((v) => (byCh[v.ch] = byCh[v.ch] || []).push(v));
  const chName = (k) => (CH[k] ? CH[k].n : k);
  const topVid = (k) => (byCh[k] || []).filter((v) => !v.flag).sort((a, b) => b.v - a.v)[0];

  // Lieblings-Creator der beiden (werden häufiger gezogen)
  const FAV = new Set(['papaplatte', 'julienbam', 'tomatolix', 'tjbeastboy', 'apored', 'ksfreak', 'viscabarca', 'miguelpablo', 'montanablack', 'rezo',
    'apecrime', 'rml', 'marcant', 'dave', 'spiegel', 'dagibee', 'bibi', 'mrtrashpack', 'julienco', 'aliciajoe', 'aljosha', 'jokoklaas', 'passmann',
    'ykollektiv', 'strgf', 'simplicissimus', 'kelly', 'shirindavid', 'unge', 'gronkh', 'lefloid', 'ytitty', 'lochis', 'simondesue', 'knossi', 'herrnewstime']);
  const weightOf = (k) => (FAV.has(k) ? 2.2 : 1);
  // Aktuelles bevorzugen: Videos der letzten Jahre kommen deutlich häufiger dran
  const recW = (v) => (v.y >= 2025 ? 3.2 : v.y >= 2023 ? 2 : v.y >= 2020 ? 1 : 0.5);
  const vW = (v) => weightOf(v.ch) * recW(v);
  // Ähnlichkeit zweier Kanäle (für schwere Falsch-Antworten)
  const lastY = {};
  V.forEach((v) => { lastY[v.ch] = Math.max(lastY[v.ch] || 0, v.y); });
  function simScore(a, b) {
    const A = CH[a], B = CH[b];
    if (!A || !B) return 0;
    let sc = A.c === B.c ? 4 : 0;
    const r = A.s && B.s ? Math.max(A.s, B.s) / Math.min(A.s, B.s) : 99;
    sc += r <= 2 ? 2.5 : r <= 4 ? 1.2 : 0;
    sc += Math.abs((lastY[a] || 2015) - (lastY[b] || 2015)) <= 1 ? 1.5 : 0;
    sc += FAV.has(a) === FAV.has(b) ? 0.7 : 0;
    return sc + Math.random() * 1.5;
  }
  function wpick(list, wf) {
    const ws = list.map(wf), sum = ws.reduce((a, b) => a + b, 0);
    let r = Math.random() * sum;
    for (let i = 0; i < list.length; i++) { r -= ws[i]; if (r <= 0) return list[i]; }
    return list[list.length - 1];
  }

  // ---------- Schon gespielt? (über Spieleabende hinweg) ----------
  let seen = {};
  try { seen = JSON.parse(localStorage.getItem('kb_seen') || '{}'); } catch (e) {}
  function markSeen(key) { seen[key] = Date.now(); try { localStorage.setItem('kb_seen', JSON.stringify(seen)); } catch (e) {} }
  // bevorzugt ungespielte, sonst die am längsten nicht gespielten
  function fresh(list, keyFn, used) {
    const avail = list.filter((x) => !used.has(keyFn(x)));
    const un = avail.filter((x) => !seen[keyFn(x)]);
    if (un.length >= Math.min(6, avail.length)) return un;
    return avail.sort((a, b) => (seen[keyFn(a)] || 0) - (seen[keyFn(b)] || 0)).slice(0, Math.max(8, Math.ceil(avail.length / 3)));
  }

  // ---------- Pools ----------
  const okVid = (v) => !v.flag && CH[v.ch] && (CH[v.ch].nv || 0) >= 4;
  const thumbPool = V.filter((v) => okVid(v) && v.v >= 150000);
  const GIVEAWAY = /wuzzup|ungeklickt|ungespielt|sallys|spiegel|halligalli|prosieben|kliemannsland|herrnewstime|bereit f|antoine|crewzember|mission erde|mehr dave|lochis|ytitty|apecrime|pietsmiet|paluten|zombey|hänno|knossi|monte\b|bibi|dagi|beautx|kelly|julien|rezo|rewi|montana|papaplatte|unge\b|gronkh|marcant|sascha|pamela|ischtar|hatice|phil laude|varion|torge|sandra|teddy|shirin|trymacs|elotrix|letshugo|hugo|duell um die welt|circus|joko|klaas|böhmermann|royale|eli\b|otto\b|mutti|edeltour|7 ?vs\.? ?wild/i;
  const titlePool = V.filter((v) => okVid(v) && v.v >= 200000 && !titleGives(v));
  function titleGives(v) {
    if (GIVEAWAY.test(v.t)) return true;
    const words = (chName(v.ch) + ' ' + (CH[v.ch].h || '')).toLowerCase().replace(/[@()]/g, ' ').split(/[\s._-]+/).filter((w) => w.length >= 4);
    const tl = v.t.toLowerCase();
    return words.some((w) => tl.includes(w));
  }
  const activeCh = Object.keys(CH).filter((k) => (CH[k].nv || 0) >= 4);
  const subsCh = Object.keys(CH).filter((k) => CH[k].s >= 100000 && topVid(k));

  function creatorOpts(correct, pool) {
    // die drei ähnlichsten Kanäle (gleiche Sparte, ähnliche Größe, ähnlich aktiv) – mit etwas Zufall
    const cands = (pool || activeCh).filter((k) => k !== correct && CH[k]);
    const ds = cands.map((k) => [k, simScore(correct, k)]).sort((x, y) => y[1] - x[1]).slice(0, 3).map((x) => x[0]);
    const keys = shuffle([correct, ...ds]);
    return { opts: keys.map((k) => ({ label: chName(k) })), correct: keys.indexOf(correct), keys };
  }
  const vidInfo = (v) => `„${v.t}“ · ${chName(v.ch)} · ${KB.fmtNum(v.v)} Aufrufe · ${v.y}`;
  const short = (t, n = 70) => (t.length > n ? t.slice(0, n - 1) + '…' : t);

  // ---------- Generatoren ----------
  function genThumb(ctx, mode = 'thumb') {
    const list = fresh(thumbPool, (v) => 'v:' + v.id, ctx.used);
    const v = wpick(list, vW);
    const co = creatorOpts(v.ch);
    return {
      key: 'v:' + v.id, kind: 'mc', prompt: 'Von wem ist dieses Video?', ...co,
      media: { type: mode, id: v.id, fx: 20 + Math.random() * 60, fy: 25 + Math.random() * 50 },
      time: mode === 'thumb' ? 12 : mode === 'spot' ? 20 : 22, scoring: mode === 'thumb' ? 'speed' : 'reveal', joker: true,
      info: vidInfo(v), rid: v.id,
    };
  }
  function genPuzzle(ctx) {
    const q = genThumb(ctx, 'puzzle');
    q.kind = 'buzz'; q.time = 24; q.ansTime = 10; q.joker = false; q.scoring = 'buzz';
    q.media.tiles = shuffle([...Array(20).keys()]);
    q.prompt = 'Puzzle: Von wem ist dieses Video?';
    return q;
  }
  function genMoreViews(ctx) {
    const pool = thumbPool.filter((v) => v.v >= 200000);
    for (let tries = 0; tries < 200; tries++) {
      const a = wpick(fresh(pool, (v) => 'mv:' + v.id, ctx.used), vW);
      const same = Math.random() < 0.5 && (byCh[a.ch] || []).length > 6;
      const lo = tries < 120 ? 1.12 : 1.05, hi = tries < 120 ? 2.2 : 4;
      const cands = pool.filter((b) => { const r = Math.max(a.v, b.v) / Math.min(a.v, b.v); return b.id !== a.id && (same ? b.ch === a.ch : b.ch !== a.ch && CH[b.ch].c === CH[a.ch].c) && r >= lo && r <= hi && !ctx.used.has('mv:' + b.id); });
      if (!cands.length) continue;
      const b = pick(cands);
      const pair = shuffle([a, b]);
      return {
        key: 'mv:' + a.id, extraKeys: ['mv:' + b.id], kind: 'duel', prompt: same ? `Duell bei ${chName(a.ch)}: Welches Video hat mehr Aufrufe?` : 'Welches Video hat mehr Aufrufe?',
        opts: pair.map((v) => ({ label: short(v.t, 60), sub: chName(v.ch), img: v.id, val: KB.fmtNum(v.v) + ' Aufrufe' })),
        correct: pair[0].v > pair[1].v ? 0 : 1, media: { type: 'two' }, time: 15, scoring: 'speed', joker: true,
        info: pair.map((v) => `${short(v.t, 40)}: ${KB.fmtNum(v.v)}`).join(' · '),
      };
    }
    return genThumb(ctx);
  }
  const fakeCh = Object.keys(window.KB_FAKES).filter((k) => CH[k] && (byCh[k] || []).some((v) => !v.flag));
  function genFake(ctx) {
    const k = wpick(fakeCh, weightOf);
    const real = Math.random() < 0.5;
    let title, key, id = null;
    if (real) {
      const v = wpick(fresh((byCh[k] || []).filter((v) => !v.flag), (v) => 'rf:' + v.id, ctx.used), recW);
      title = v.t; key = 'rf:' + v.id; id = v.id;
    } else {
      const f = pick(fresh(KB_FAKES[k].map((t, i) => ({ t, i })), (x) => 'ff:' + k + x.i, ctx.used));
      title = f.t; key = 'ff:' + k + f.i;
    }
    return {
      key, kind: 'duel', prompt: `Hat ${chName(k)} dieses Video wirklich hochgeladen?`,
      media: { type: 'title', title, ch: chName(k) },
      opts: [{ label: '✅ Echt' }, { label: '🤥 Fake' }], correct: real ? 0 : 1, time: 15, scoring: 'speed', joker: true,
      info: real ? `Echt! ${KB.fmtNum(VID.get(id).v)} Aufrufe · ${VID.get(id).y}` : 'Ausgedacht – dieses Video gibt es nicht.', rid: id,
    };
  }
  function genFindReal(ctx) {
    const ks = fakeCh.filter((k) => KB_FAKES[k].length >= 3);
    const k = wpick(ks.filter((x) => !ctx.used.has('fr:' + x)).length ? ks.filter((x) => !ctx.used.has('fr:' + x)) : ks, weightOf);
    const v = wpick(fresh((byCh[k] || []).filter((v) => !v.flag), (v) => 'rf:' + v.id, ctx.used), recW);
    const fakes = shuffle(KB_FAKES[k].slice()).slice(0, 3);
    const all = shuffle([v.t, ...fakes]);
    return {
      key: 'fr:' + k, extraKeys: ['rf:' + v.id], kind: 'mc', prompt: `Nur EIN Titel ist echt. Welches Video hat ${chName(k)} wirklich hochgeladen?`,
      opts: all.map((t) => ({ label: t })), correct: all.indexOf(v.t), media: { type: 'list' }, time: 25, scoring: 'speed', joker: true,
      info: `${KB.fmtNum(v.v)} Aufrufe · ${v.y}`, rid: v.id,
    };
  }
  function genTitleCreator(ctx) {
    const v = wpick(fresh(titlePool, (x) => 't:' + x.id, ctx.used), vW);
    const co = creatorOpts(v.ch);
    return { key: 't:' + v.id, kind: 'mc', prompt: 'Wer hat dieses Video hochgeladen?', ...co, media: { type: 'title', title: v.t }, time: 18, scoring: 'speed', joker: true, info: vidInfo(v), rid: v.id };
  }
  function genYear(ctx) {
    const pool = thumbPool;
    const v = wpick(fresh(pool, (x) => 'y:' + x.id, ctx.used), (x) => weightOf(x.ch) * (x.y >= 2026 ? 0.8 : 1));
    return {
      key: 'y:' + v.id, kind: 'slider', prompt: 'In welchem Jahr wurde dieses Video hochgeladen?', media: { type: 'card', id: v.id, title: v.t, ch: chName(v.ch) },
      slider: { min: 2006, max: 2026, log: false, unit: 'year', start: 2016 }, answer: v.y, time: 25, scoring: 'year', joker: true,
      info: `${v.y} · ${KB.fmtNum(v.v)} Aufrufe`,
    };
  }
  function genOrder(ctx) {
    for (let t = 0; t < 300; t++) {
      const cands = shuffle(thumbPool.filter((v) => !ctx.used.has('o:' + v.id))).slice(0, 40);
      const chosen = [];
      for (const v of cands) {
        if (chosen.every((c) => Math.abs(c.y - v.y) >= 1 && c.ch !== v.ch)) chosen.push(v);
        if (chosen.length === 4) break;
      }
      if (chosen.length < 4) continue;
      const order = chosen.map((v, i) => i).sort((a, b) => chosen[a].y - chosen[b].y);
      return {
        key: 'o:' + chosen[0].id, extraKeys: chosen.slice(1).map((v) => 'o:' + v.id), kind: 'order', prompt: 'Sortiere die Videos: das älteste zuerst!',
        items: chosen.map((v) => ({ label: short(v.t, 55), sub: chName(v.ch), img: v.id, val: String(v.y) })), order, media: { type: 'items' },
        time: 45, scoring: 'order', joker: true, info: order.map((i) => `${chosen[i].y}`).join(' → '),
      };
    }
    return genYear(ctx);
  }
  function genTime(ctx, i) { return i % 3 === 2 ? genOrder(ctx) : genYear(ctx); }
  function chCard(k) { const tv = topVid(k); return { type: 'chan', id: tv && tv.id, ch: chName(k) }; }
  function genSubsDuel(ctx) {
    for (let t = 0; t < 200; t++) {
      const a = wpick(subsCh, weightOf), b = pick(subsCh);
      if (a === b || ctx.used.has('sd:' + a + b) || ctx.used.has('sd:' + b + a)) continue;
      const r = Math.max(CH[a].s, CH[b].s) / Math.min(CH[a].s, CH[b].s);
      if (r < 1.04 || r > (t < 150 ? 1.6 : 3)) continue;
      const pair = shuffle([a, b]);
      return {
        key: 'sd:' + a + b, kind: 'duel', prompt: 'Welcher Kanal hat mehr Abonnenten?',
        opts: pair.map((k) => ({ label: chName(k), img: topVid(k).id, val: KB.fmtNum(CH[k].s) + ' Abos' })),
        correct: CH[pair[0]].s > CH[pair[1]].s ? 0 : 1, media: { type: 'two' }, time: 15, scoring: 'speed', joker: true,
        info: pair.map((k) => `${chName(k)}: ${KB.fmtNum(CH[k].s)}`).join(' · '),
      };
    }
    return genThumb(ctx);
  }
  function genSubsEst(ctx) {
    const k = wpick(fresh(subsCh, (x) => 'se:' + x, ctx.used), weightOf);
    return {
      key: 'se:' + k, kind: 'slider', prompt: `Wie viele Abonnenten hat ${chName(k)}?`, media: chCard(k),
      slider: { min: 10000, max: 20000000, log: true, unit: 'big', start: 1000000 }, answer: CH[k].s, time: 25, scoring: 'est', joker: true,
      info: `${KB.fmtNum(CH[k].s)} Abonnenten (Stand Dez. 2026)`,
    };
  }
  function genJoined(ctx) {
    const ks = Object.keys(CH).filter((k) => CH[k].j && CH[k].j < 2020 && topVid(k));
    const k = wpick(fresh(ks, (x) => 'j:' + x, ctx.used), weightOf);
    return {
      key: 'j:' + k, kind: 'slider', prompt: `In welchem Jahr wurde der Kanal von ${chName(k)} erstellt?`, media: chCard(k),
      slider: { min: 2005, max: 2022, log: false, unit: 'year', start: 2012 }, answer: CH[k].j, time: 25, scoring: 'year', joker: true,
      info: `Beigetreten ${CH[k].j}`,
    };
  }
  function genAbo(ctx, i) { return i === 2 ? genSubsEst(ctx) : i === 5 ? genJoined(ctx) : genSubsDuel(ctx); }

  const TRIV = window.KB_TRIVIA;
  function genTrivia(cat) {
    return (ctx) => {
      let list = TRIV.filter((x) => (!cat || x.c === cat || (cat === 'good' && x.c === 'good')));
      const isNew = (x) => +x.id.slice(1) >= ({ d: 25, g: 33, n: 22 }[x.id[0]] || 99);
      const t = wpick(fresh(list, (x) => 'q:' + x.id, ctx.used), (x) => (isNew(x) ? 2.2 : 1));
      const opts = shuffle(t.a.slice());
      return { key: 'q:' + t.id, kind: 'mc', prompt: t.q, opts: opts.map((l) => ({ label: l })), correct: opts.indexOf(t.a[0]), media: { type: 'question' }, time: 20, scoring: 'speed', joker: true, info: t.i || '', cat: t.c };
    };
  }
  function genMind(ctx, i) {
    const n = ctx.players.length;
    let list = window.KB_MIND.filter((m) => m.t !== 'players' || n <= 4);
    const m = pick(fresh(list, (x) => 'm:' + x.q, ctx.used));
    let opts;
    if (m.t === 'creators') opts = shuffle(activeCh.filter((k) => FAV.has(k) || Math.random() < 0.3)).slice(0, 4).map((k) => ({ label: chName(k), img: topVid(k) && topVid(k).id }));
    else if (m.t === 'videos') opts = shuffle(thumbPool.slice()).slice(0, 4).map((v) => ({ label: short(v.t, 50), sub: chName(v.ch), img: v.id }));
    else if (m.t === 'players') opts = ctx.players.map((p) => ({ label: p.name, color: p.color }));
    else opts = m.o.map((l) => ({ label: l }));
    const hot = n === 2 ? null : i % n;
    return { key: 'm:' + m.q, kind: 'mind', prompt: m.q, opts, hot, media: { type: m.t === 'videos' ? 'grid' : 'question' }, time: 40, scoring: 'mind', joker: false, info: '' };
  }
  function genKonter(ctx, i) {
    const n = ctx.players.length, est = i % n;
    const r = Math.random();
    let q;
    if (r < 0.45) {
      const v = wpick(fresh(thumbPool.filter((x) => x.v >= 100000), (x) => 'kv:' + x.id, ctx.used), vW);
      q = { key: 'kv:' + v.id, prompt: 'Wie viele Aufrufe hat dieses Video?', media: { type: 'card', id: v.id, title: v.t, ch: chName(v.ch) }, slider: { min: 50000, max: 200000000, log: true, unit: 'big', start: 2000000 }, answer: v.v, info: `${KB.fmtNum(v.v)} Aufrufe` };
    } else if (r < 0.75) {
      const k = wpick(fresh(subsCh, (x) => 'ks:' + x, ctx.used), weightOf);
      q = { key: 'ks:' + k, prompt: `Wie viele Abonnenten hat ${chName(k)}?`, media: chCard(k), slider: { min: 10000, max: 20000000, log: true, unit: 'big', start: 1000000 }, answer: CH[k].s, info: `${KB.fmtNum(CH[k].s)} Abonnenten` };
    } else {
      const ks = Object.keys(CH).filter((k) => CH[k].vc && CH[k].vc >= 20 && topVid(k));
      const k = wpick(fresh(ks, (x) => 'kc:' + x, ctx.used), weightOf);
      q = { key: 'kc:' + k, prompt: `Wie viele Videos sind auf dem Kanal von ${chName(k)}?`, media: chCard(k), slider: { min: 10, max: 8000, log: true, unit: 'num', start: 300 }, answer: CH[k].vc, info: `${CH[k].vc} Videos (öffentlich, Dez. 2026)` };
    }
    return { ...q, kind: 'konter', est, time: 25, ouTime: 15, scoring: 'konter', joker: false };
  }
  const audioCh = [...new Set(window.KB_AUDIO.map((a) => a[1]))].filter((k) => CH[k]);
  function genAudio(ctx) {
    const a = pick(fresh(window.KB_AUDIO.filter((x) => CH[x[1]] && !ctx.badAudio.has(x[0])), (x) => 'a:' + x[0], ctx.used));
    const v = VID.get(a[0]);
    const dur = v ? v.d : 200;
    const start = Math.round(Math.max(20, Math.min(dur * 0.3, dur - 25)));
    const co = creatorOpts(a[1], audioCh);
    return { key: 'a:' + a[0], kind: 'mc', prompt: 'Hör genau hin: Wer singt oder rappt hier?', ...co, media: { type: 'audio', id: a[0], start, len: 18 }, time: 25, scoring: 'speed', joker: true, info: `„${a[2]}“ · ${chName(a[1])}${v ? ' · ' + KB.fmtNum(v.v) + ' Aufrufe' : ''}`, rid: a[0] };
  }
  function genBet(ctx) {
    const q = genTrivia(null)(ctx);
    q.kind = 'bet'; q.topic = { drama: 'Dramen & Skandale', good: 'Schöne YouTube-Momente', names: 'Echte Namen' }[q.cat] || 'YouTube-Wissen'; q.joker = false; q.scoring = 'bet'; q.betTime = 20; q.time = 20;
    return q;
  }

  const ROUNDS = [
    { id: 'wer', name: 'Taschenlampe', icon: '🔦', desc: 'Nur ein kleiner Lichtkegel wandert übers Thumbnail. Von wem ist das Video? Früh tippen bringt mehr.', n: 8, gen: (c) => genThumb(c, 'spot') },
    { id: 'pixel', name: 'Verpixelt', icon: '👾', desc: 'Das Thumbnail wird langsam scharf. Wer früh richtig tippt, kassiert mehr.', n: 7, gen: (c) => genThumb(c, 'pixel') },
    { id: 'zoom', name: 'Ganz nah dran', icon: '🔍', desc: 'Extremer Zoom ins Thumbnail – langsam wird rausgezoomt. Früh tippen lohnt sich.', n: 7, gen: (c) => genThumb(c, 'zoom') },
    { id: 'puzzle', name: 'Puzzle-Buzzer', icon: '🧩', desc: 'Teil für Teil wird ein Thumbnail aufgedeckt. Wer zuerst buzzert, antwortet. Falsch? Dann ist der andere dran!', n: 6, gen: genPuzzle },
    { id: 'klicks', name: 'Mehr Klicks?', icon: '📈', desc: 'Zwei Videos – welches hat mehr Aufrufe?', n: 8, gen: genMoreViews },
    { id: 'echt', name: 'Echt oder Fake?', icon: '🤥', desc: 'Gibt es dieses Video wirklich – oder ist der Titel erfunden?', n: 8, gen: genFake },
    { id: 'detektiv', name: 'Titel-Detektiv', icon: '🔎', desc: 'Drei Titel sind ausgedacht, nur einer ist echt. Finde ihn!', n: 6, gen: genFindReal },
    { id: 'titel', name: 'Wer lädt so was hoch?', icon: '💬', desc: 'Nur der Videotitel – welcher Creator steckt dahinter?', n: 8, gen: genTitleCreator },
    { id: 'zeit', name: 'Zeitmaschine', icon: '⏳', desc: 'Wann wurde das hochgeladen? Jahr schätzen und Videos sortieren.', n: 6, gen: genTime },
    { id: 'abo', name: 'Abo-Duell', icon: '🔔', desc: 'Wer hat mehr Abonnenten? Und seit wann gibt es den Kanal?', n: 7, gen: genAbo },
    { id: 'drama', name: 'Drama-Akte', icon: '🍿', desc: 'Beefs, Skandale, Shitstorms – was weißt du noch?', n: 7, gen: genTrivia('drama') },
    { id: 'gut', name: 'Gute Seiten', icon: '💛', desc: 'Rekorde, Hits und schöne Momente von YouTube Deutschland.', n: 7, gen: genTrivia('good') },
    { id: 'namen', name: 'Bürgerlich', icon: '🪪', desc: 'Wie heißen die Creator eigentlich wirklich?', n: 6, gen: genTrivia('names') },
    { id: 'gedanken', name: 'Gedankenleser', icon: '🔮', desc: 'Beantworte die Frage für dich – und tippe, was dein Gegenüber wählt. Richtig getippt = Punkte!', n: 6, gen: genMind, minP: 2 },
    { id: 'konter', name: 'Konter', icon: '🥊', desc: 'Einer schätzt eine Zahl, die anderen kontern: drüber oder drunter?', n: 6, gen: genKonter, minP: 2 },
    { id: 'ohr', name: 'Ohrwurm-Tube', icon: '🎧', desc: 'Ein Song von YouTubern läuft – wer singt oder rappt da?', n: 6, gen: genAudio, audio: true },
  ];
  const FINALE = { id: 'finale', name: 'Alles oder nichts', icon: '🎰', desc: 'Setze deine Punkte! Richtig = Einsatz dazu, falsch = Einsatz weg.', n: 3, gen: genBet };
  const byId = Object.fromEntries([...ROUNDS, FINALE].map((r) => [r.id, r]));
  const LENGTHS = { kurz: 6, mittel: 11, lang: 16, marathon: 28 };

  function makeQuestions(roundId, ctx) {
    const r = byId[roundId], qs = [];
    for (let i = 0; i < r.n; i++) {
      let q = null;
      try { q = r.gen(ctx, i); } catch (e) { console.error(e); }
      if (!q) continue;
      ctx.used.add(q.key); (q.extraKeys || []).forEach((k) => ctx.used.add(k));
      qs.push(q);
    }
    return qs;
  }

  // Punkte für eine Antwort (ohne Joker)
  function score(q, a, ms) {
    if (!a) return { pts: 0, ok: false };
    const T = (q.time || 20) * 1000, f = Math.max(0, 1 - ms / T);
    switch (q.scoring) {
      case 'speed': { const ok = a.v === q.correct; return { ok, pts: ok ? Math.round(100 + 100 * f) : 0 }; }
      case 'reveal': { const ok = a.v === q.correct; return { ok, pts: ok ? Math.round(100 + 200 * f) : 0 }; }
      case 'est': {
        const r = Math.max(a.v / q.answer, q.answer / a.v);
        const pts = r <= 1.1 ? 200 : r <= 1.25 ? 150 : r <= 1.5 ? 100 : r <= 2 ? 50 : 0;
        return { ok: pts >= 100, pts, dist: r };
      }
      case 'year': {
        const d = Math.abs(a.v - q.answer), pts = d === 0 ? 200 : d === 1 ? 140 : d === 2 ? 90 : d === 3 ? 40 : 0;
        return { ok: d <= 1, pts, dist: d };
      }
      case 'order': {
        let c = 0; (a.v || []).forEach((x, i) => { if (q.order[i] === x) c++; });
        return { ok: c === 4, pts: c * 50 + (c === 4 ? 100 : 0), hits: c };
      }
    }
    return { pts: 0, ok: false };
  }

  return { ROUNDS, FINALE, byId, LENGTHS, makeQuestions, score, markSeen, chName, VID, CH, thumbPool };
})();
