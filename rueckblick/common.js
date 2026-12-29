// Gemeinsame Helfer für TV (host) und Handy (play) – Rückblick
window.RB = (() => {
  const PREFIX = 'rueckblick-v1-';
  const YEAR = window.RB_YEAR || 2026;
  const NAME = 'Rückblick ' + YEAR;
  const COLORS = ['#f472b6', '#38bdf8', '#facc15', '#4ade80', '#a78bfa', '#fb923c'];
  const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  const MON3 = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
  const WTAG = ['So.', 'Mo.', 'Di.', 'Mi.', 'Do.', 'Fr.', 'Sa.'];

  function randomCode() {
    const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    let c = '';
    for (let i = 0; i < 4; i++) c += abc[Math.floor(Math.random() * abc.length)];
    return c;
  }
  function uid() { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); }
  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  // ---- Datum: alles als Tag im Jahr (0 = 1. Januar), gerechnet in UTC, damit keine Zeitzone stört ----
  const DAYS = (Date.UTC(YEAR + 1, 0, 1) - Date.UTC(YEAR, 0, 1)) / 864e5;
  function doy(iso) { const [y, m, d] = String(iso).split('-').map(Number); return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(YEAR, 0, 1)) / 864e5); }
  function isoOf(n) { const t = new Date(Date.UTC(YEAR, 0, 1) + n * 864e5); return t.toISOString().slice(0, 10); }
  function parts(n) { const t = new Date(Date.UTC(YEAR, 0, 1) + n * 864e5); return { m: t.getUTCMonth(), d: t.getUTCDate(), w: t.getUTCDay() }; }
  function monthStart(m) { return doy(`${YEAR}-${String(m + 1).padStart(2, '0')}-01`); }
  function monthLen(m) { return new Date(Date.UTC(YEAR, m + 1, 0)).getUTCDate(); }
  // „So., 8. März“ bzw. kurz „8. März“
  function fmtDay(n, withWeekday = true) { if (n === null || n === undefined) return '–'; const p = parts(n); return `${withWeekday ? WTAG[p.w] + ' ' : ''}${p.d}. ${MONATE[p.m]}`; }
  function fmtShort(n) { if (n === null || n === undefined) return '–'; const p = parts(n); return `${p.d}. ${MON3[p.m]}`; }
  function daysTxt(n) { return n === 0 ? 'genau getroffen' : n === 1 ? '1 Tag daneben' : `${n} Tage daneben`; }

  // Bildschirm wach halten
  async function keepAwake() {
    try { if ('wakeLock' in navigator && document.visibilityState === 'visible') await navigator.wakeLock.request('screen'); } catch (e) {}
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') keepAwake(); });

  // ---- Klang (Web Audio, eigene Klänge: Glöckchen, Trommelwirbel, Feuerwerk, ruhige Silvester-Musik) ----
  const Sfx = (() => {
    let ctx = null, master = null, bg = null, verbIn = null, nbuf = null, muted = localStorage.getItem('rb_muted') === '1';
    function init() {
      if (ctx) { if (ctx.state !== 'running') ctx.resume(); return; }
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = muted ? 0 : 0.6; master.connect(ctx.destination);
      const len = ctx.sampleRate * 2.4, b = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.8); }
      const cv = ctx.createConvolver(); cv.buffer = b; const vg = ctx.createGain(); vg.gain.value = 0.3; cv.connect(vg); vg.connect(master); verbIn = cv;
    }
    const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
    function tone(freq, dur, { type = 'sine', vol = 0.3, at = 0, slide = 0, attack = 0.005, verb = 0, dest = null } = {}) {
      if (!ctx) return;
      const t0 = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t0);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + attack); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(dest || master); if (verb && verbIn) { const s = ctx.createGain(); s.gain.value = verb; g.connect(s); s.connect(verbIn); }
      o.start(t0); o.stop(t0 + dur + 0.05);
    }
    function noise(dur, { at = 0, vol = 0.2, f = 3000, q = 1, type = 'bandpass', verb = 0 } = {}) {
      if (!ctx) return;
      if (!nbuf) { const len = ctx.sampleRate * 2; nbuf = ctx.createBuffer(1, len, ctx.sampleRate); const d = nbuf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; }
      const t0 = ctx.currentTime + at, s = ctx.createBufferSource(); s.buffer = nbuf;
      const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
      const g = ctx.createGain(); g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      s.connect(fl); fl.connect(g); g.connect(master); if (verb && verbIn) { const v = ctx.createGain(); v.gain.value = verb; g.connect(v); v.connect(verbIn); }
      s.start(t0, Math.random() * 1.5, dur + 0.02);
    }
    // Glöckchen: Grundton + unharmonische Obertöne, lang ausklingend
    function bell(m, at = 0, vol = 0.12) { const f = hz(m); tone(f, 1.6, { vol, at, verb: 0.5 }); tone(f * 2.76, 0.7, { vol: vol * 0.35, at, verb: 0.5 }); tone(f * 5.4, 0.3, { vol: vol * 0.15, at }); }
    function boom(at = 0, k = 1) { tone(70, 0.9, { vol: 0.4 * k, at, slide: -40 }); noise(1.1, { at, vol: 0.32 * k, f: 500, q: 0.5, type: 'lowpass', verb: 0.6 }); for (let i = 0; i < 9; i++) noise(0.05, { at: at + 0.25 + Math.random() * 0.9, vol: 0.12 * k, f: 4000 + Math.random() * 3000, q: 2 }); }
    const fx = {
      tick() { tone(1500, 0.04, { type: 'triangle', vol: 0.05 }); },
      join() { [72, 76, 79, 84].forEach((m, i) => bell(m, i * 0.08, 0.1)); },
      lock() { tone(hz(84), 0.1, { type: 'triangle', vol: 0.15 }); tone(hz(91), 0.18, { type: 'triangle', vol: 0.1, at: 0.06 }); },
      card() { noise(0.18, { vol: 0.2, f: 2200, q: 0.7 }); bell(79, 0.08, 0.09); bell(86, 0.18, 0.07); },
      whoosh() { noise(0.45, { vol: 0.16, f: 900, q: 0.6 }); },
      pin() { tone(hz(88), 0.12, { type: 'triangle', vol: 0.12 }); tone(hz(76), 0.2, { vol: 0.12, at: 0.03 }); },
      drum() { for (let i = 0; i < 18; i++) noise(0.06, { at: i * 0.06, vol: 0.08 + i * 0.012, f: 380, q: 0.8 }); tone(60, 0.6, { vol: 0.45, at: 1.1 }); },
      truth() { [72, 79, 84, 88, 91].forEach((m, i) => bell(m, i * 0.06, 0.12)); },
      win() { [67, 72, 76, 79, 84].forEach((m, i) => { tone(hz(m), 0.55, { type: 'triangle', vol: 0.15, at: i * 0.1, verb: 0.5 }); tone(hz(m - 12), 0.55, { vol: 0.09, at: i * 0.1 }); }); boom(0.55, 0.6); },
      bull() { [84, 88, 91, 96, 100].forEach((m, i) => bell(m, i * 0.05, 0.14)); boom(0.2, 0.9); boom(0.7, 0.7); },
      firework() { boom(0, 0.8); },
      bad() { tone(hz(64), 0.3, { type: 'triangle', vol: 0.15 }); tone(hz(59), 0.5, { type: 'triangle', vol: 0.15, at: 0.2, slide: -40 }); },
      end() {
        [60, 64, 67, 72, 67, 72, 76, 79, 84].forEach((m, i) => { tone(hz(m), 0.55, { type: 'triangle', vol: 0.15, at: i * 0.15, verb: 0.5 }); tone(hz(m - 12), 0.55, { vol: 0.08, at: i * 0.15 }); });
        for (let i = 0; i < 6; i++) boom(1.4 + i * 0.5, 0.7);
      },
    };
    // Ruhige Silvester-Musik: warme Akkordflächen, gezupfter Bass, Glöckchen-Melodie (kein Chiptune), ca. 84 BPM
    function startBg() {
      if (!ctx || bg) return;
      const beat = 60 / 84;
      const out = ctx.createGain(); out.gain.value = 0.0001; out.connect(master); out.gain.exponentialRampToValueAtTime(0.5, ctx.currentTime + 3);
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1700; lp.connect(out);
      const send = ctx.createGain(); send.gain.value = 0.5; lp.connect(send); if (verbIn) send.connect(verbIn);
      const CH = [[50, 57, 62, 66, 69], [47, 54, 59, 62, 66], [43, 50, 55, 59, 64], [45, 52, 57, 61, 64]]; // D  Hm  G  A
      const MEL = [[74, 76, 78, 81], [78, 76, 74, 73], [71, 74, 79, 78], [76, 73, 69, 76]];
      const env = (g, t, a, peak, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.setValueAtTime(peak, t + Math.max(a, d - 1.2)); g.gain.linearRampToValueAtTime(0.0001, t + d); };
      let bar = 0, next = ctx.currentTime + 0.2;
      const timer = setInterval(() => {
        while (next < ctx.currentTime + 1.2) {
          const t = next, ch = CH[bar % 4], len = beat * 4;
          ch.slice(1).forEach((m) => { for (const det of [-5, 6]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.value = hz(m); o.detune.value = det; env(g, t, 1.2, 0.022, len + 0.8); o.connect(g); g.connect(lp); o.start(t); o.stop(t + len + 0.9); } });
          [0, 2, 2.5].forEach((b, k) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = hz(ch[0] - 12 + (k === 2 ? 7 : 0)); g.gain.setValueAtTime(0.0001, t + b * beat); g.gain.exponentialRampToValueAtTime(0.16, t + b * beat + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + b * beat + beat * 1.4); o.connect(g); g.connect(out); o.start(t + b * beat); o.stop(t + b * beat + beat * 1.5); });
          if (bar % 8 >= 4) MEL[bar % 4].forEach((m, k) => { const at = t + k * beat - ctx.currentTime; if (at > -0.05) bell(m, Math.max(0, at), 0.045); });
          if (bar % 2 === 1) noise(0.08, { at: t + beat * 3 - ctx.currentTime, vol: 0.03, f: 7000, q: 1.5 });
          next += len; bar++;
        }
      }, 250);
      bg = { g: out, timer };
    }
    function stopBg() {
      if (!bg || !ctx) return;
      const b = bg; bg = null;
      b.g.gain.cancelScheduledValues(ctx.currentTime); b.g.gain.setValueAtTime(Math.max(b.g.gain.value, 0.0001), ctx.currentTime);
      b.g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1);
      setTimeout(() => { clearInterval(b.timer); b.g.disconnect(); }, 1200);
    }
    function setMuted(m) { muted = m; localStorage.setItem('rb_muted', m ? '1' : '0'); if (master) master.gain.value = m ? 0 : 0.6; }
    return { init, startBg, stopBg, setMuted, get muted() { return muted; }, get bgOn() { return !!bg; }, play(name) { try { init(); fx[name] && fx[name](); } catch (e) {} } };
  })();

  // Nur für lokale Tests: eigener PeerJS-Server über localStorage (wie bei den anderen Spielen)
  function peerOpts() {
    const h = localStorage.getItem('mq_peer_host');
    return h ? { host: h, port: +(localStorage.getItem('mq_peer_port') || 9000), path: '/', secure: false, debug: 1 } : { debug: 1 };
  }

  return { PREFIX, YEAR, NAME, COLORS, MONATE, MON3, WTAG, DAYS, randomCode, uid, shuffle, esc, doy, isoOf, parts, monthStart, monthLen, fmtDay, fmtShort, daysTxt, keepAwake, Sfx, peerOpts };
})();
