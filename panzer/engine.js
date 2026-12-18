// Blechpanzer – Spiellogik (ohne DOM, läuft auch in Node für Tests)
(function (root) {
  'use strict';
  // Kartengröße kommt aus der Mission (Standard 22×15, größere Karten möglich)
  let W = 22, H = 15;
  // fliegt über dem Boden (feindliche Flieger, Spieler-Helikopter): keine Minen, kein Feuer, kein Schlamm
  const flying = (t) => !!((t.T && t.T.fly) || t.heli);
  const TANK_R = 0.36, BULLET_R = 0.09, MINE_R = 0.24, BARREL = 0.62;
  const MINE_BLAST = 1.6, MINE_FUSE = 10, MINE_TRIGGER = 1.05, MINE_ARM = 0.6;
  const SPD_N = 4.3, SPD_F = 8.0;
  const P_SPEED = 2.2, P_TURN = 9, P_MAXB = 5, P_MINES = 2, P_CD = 0.14;
  const REVIVE_R = 1.2, BUFF_TIME = 15, PICK_R = 0.6;
  // Rakete: 2 s aufladen, fliegt durch Wände, großer Explosionsradius, 6 Schaden
  const MORTAR_MIN = 3.5, MORTAR_MAX = 15, MORTAR_SWEEP = 2.2, MORTAR_R = 1.75, MORTAR_FLIGHT = 1.45, MORTAR_MAXN = 2; // Mörser: Reichweite pendelt beim Halten zwischen MIN und MAX (eine Strecke in SWEEP Sekunden)
  const CAGE_HP = 3; // Treffer, bis der Käfig eines gefangenen Tiers aufbricht
  const MISSILE_CHARGE = 2, MISSILE_SPEED = 6.5, MISSILE_BLAST = 2.3, MISSILE_DMG = 6, MISSILE_MAX = 3;
  // Team-Combo: berühren sich die Explosionsflächen beider Spieler (Glut bleibt 2,5 s liegen) -> Mega-Explosion
  const COMBO_WIN = 3, MEGA_R = 4.3, MEGA_DMG = 8;
  // Abwehrschild (Item, □ / Schild-Knopf): 4 s unverwundbar, fremde Schüsse prallen zurück
  const GUARD_TIME = 4, GUARD_R = 0.72, GUARD_MAX = 2;
  // Zielen: Turm folgt dem Stick weich (Trägheit), leichte Zielhilfe zu sichtbaren Gegnern in der Nähe der Zielrichtung
  const AIM_K = 13, AIM_MAX = 8.5, ASSIST_PULL = 0.7;
  // Goldenes Bienennest '&': Wer es trifft, hat die Bienen am Hals. Treffen es die Spieler, sind beide 5 s ohne Schild und können nicht schießen;
  // trifft es ein Gegner, stürzen sich die Bienen auf etwa die Hälfte der Gegner: 5 s kein Fahren, kein Schießen (Bosse lassen sie in Ruhe).
  const BEE_T = 5;
  // Waldbrand-Ende: Zeitplan der Szene (Sekunden ab Beginn), gemeinsam für Regeln, Bild und Ton
  const DOOM = { hatch: 0.45, hop: 0.7, run: 1.2, dive: 2.3, boom: 2.9, close: 3.3, dark: 4.5, after: 5.2, peek: 6.2, out: 6.9, talk: 7.6 };
  // Sprengfass 'x': explodiert bei Treffer, trifft alle Panzer im Umkreis, löst Kettenreaktionen aus
  const BARREL_BLAST = 1.75;
  // Bomben (Plumpser, Propeller, Baron): fliegen im Bogen, Landeplatz rot markiert
  const SHELL_R = 0.95, FRONT_ARC = 1.05;
  // Sumpf: Schlamm bremst, Schilf tarnt (bis man schießt oder ein Gegner ganz nah ist); Hochnase-Kuppel offen nach Pumpen-Ausfall
  const MUD_SLOW = 0.55, CAMO_NEAR = 2.3, REVEAL_T = 1.4, PUMP_OPEN = 7;
  // Nacht: Taschenlampen-Kegel, Laternen, Uhu-Sturzflug
  const ULT_KILL = 9; // Mausfreunde-Leiste: Füllung pro Abschuss
  const BOOST_T = 2.6, BOOST_K = 1.75; // Ausweich-Boost (L3): eine Ladung pro Raum, kurz viel schneller
  const EMP_CD = 20, EMP_CD_SWITCH = 4; // Sekunden bis zur nächsten EMP-Granate; nach einem reinen Schaltertreffer
  const ULT_HALF = 2.2, ULT_DEPTH = 7, ULT_SPEED = 6.2, ULT_HOLD = 1.5, ULT_BACK = 3.2; // Bahn: halbe Breite, Länge des Mäusezugs, Tempo, Pause beim Auslösen, Anlauf hinter dem Panzer
  // Burgberg: Jäger Grimm fängt Mama Reh mit Netzen, freigeschossen rammt sie ihn
  const NET_HP = 3, DEER_RAM = 4.5, DEER_SPD = 5.2, NET_R = 1.05;
  const OIL_R = 1.2, OIL_T = 6, OIL_ARM = 0.6, OIL_BURN = 0.55; // Ölbrand des Barons: Radius, Dauer, Zündzeit, so lange hält ein Panzer es darin aus
  const RAFT_SLOW = 0.8, BUOY_R = 0.3, BUOY_BLAST = 1.5, BOAT_STUN = 4.5;
  const BEAM_LEN = 6.4, BEAM_ARC = 0.44, GLOW_R = 1.8, LANTERN_R = 3.6, OWL_HIT = 1.05, OWL_REST = 3.4;
  // Extras (versteckt in Kartons oder von Gegnern fallen gelassen)
  // kind 'item' = kommt ins Inventar und wird per Taste ausgelöst, 'buff' = wirkt sofort 15 s
  const PICKUPS = {
    guard: { name: 'Abwehrschild', label: 'SCHILD', desc: '□ bzw. Schild-Knopf: 4 s unverwundbar, Schüsse prallen zurück', icon: '🛡️', color: '#2f9bff', kind: 'item', w: 3 },
    missile: { name: 'Rakete', label: 'RAKETE', desc: 'L1 bzw. Raketen-Knopf 2 s halten', icon: '🚀', color: '#ff5a2e', kind: 'item', w: 1.8 },
    rapid: { name: 'Schnellfeuer', label: 'SCHNELL', desc: '15 s schnellere Schüsse, +2 Munition', icon: '⚡', color: '#ffc21a', kind: 'buff', w: 2.5 },
    rubber: { name: 'Gummigeschosse', label: 'GUMMI', desc: '15 s: Schüsse prallen 1× öfter ab', icon: '🎾', color: '#35c45a', kind: 'buff', w: 2.5 },
    turbo: { name: 'Turbo', label: 'TURBO', desc: '15 s schneller fahren', icon: '💨', color: '#a46bff', kind: 'buff', w: 2 },
    life: { name: 'Extra-Leben', label: 'LEBEN', desc: '+1 Leben fürs Team', icon: '❤️', color: '#ff3d63', kind: 'life', w: 0.7 },
  };
  // Freispielbare Fähigkeiten (Abzeichen), Fortschritt über die ganze Kampagne
  const PERKS = {
    banden: { name: 'Bandenkönig', desc: 'Schüsse prallen 2× ab', icon: '🎱', hint: '5 Abschüsse mit Abprallern', need: (s) => s.bounceKills >= 5 },
    minen: { name: 'Minenmeister', desc: '3 Minen gleichzeitig', icon: '💣', hint: '3 Gegner mit Minen erwischen', need: (s) => s.mineKills >= 3 },
    sani: { name: 'Sanitäter', desc: 'Wiederbeleben doppelt so schnell', icon: '⛑️', hint: 'Partner 2× wiederbeleben', need: (s) => s.revives >= 2 },
    knacker: { name: 'Panzerknacker', desc: '7 Schüsse gleichzeitig', icon: '🎯', hint: '20 Abschüsse', need: (s) => s.kills >= 20 },
    flitzer: { name: 'Flitzer', desc: '15 % schneller', icon: '🏎️', hint: '4 Extras einsammeln', need: (s) => s.pickups >= 4 },
    eisern: { name: 'Eiserner Panzer', desc: 'startet jede Mission mit Schild', icon: '🔰', hint: '3 Missionen am Stück ohne Treffer', need: (s) => s.bestStreak >= 3 },
  };
  function modsFor(perks, lo) {
    // Story-Modus: Ausrüstung statt Abzeichen
    if (lo) return { bounces: lo.bounces ?? 1, maxB: lo.maxB ?? P_MAXB, mines: lo.mines ?? 0, speed: P_SPEED * (lo.speed || 1), revive: lo.revive || 2.5, shieldStart: !!lo.armor, twin: !!lo.twin, homing: !!lo.homing, cluster: !!lo.cluster, big: !!lo.big, robo: !!lo.robo, heli: !!lo.heli };
    const has = (k) => perks && perks.includes(k);
    return { bounces: has('banden') ? 2 : 1, maxB: has('knacker') ? 7 : P_MAXB, mines: has('minen') ? 3 : P_MINES, speed: P_SPEED * (has('flitzer') ? 1.15 : 1), revive: has('sani') ? 1.25 : 2.5, shieldStart: has('eisern') };
  }
  function fillStats(st) { st = st || {}; const d = newStats(); for (const k in d) if (st[k] === undefined) st[k] = d[k]; return st; }
  function newStats() { return { shots: 0, kills: 0, team: 0, deaths: 0, mines: 0, byType: {}, bounceKills: 0, mineKills: 0, revives: 0, pickups: 0, streak: 0, bestStreak: 0, deflects: 0, combos: 0, guards: 0, missiles: 0 }; }

  // Gegnertypen (eigene Namen und Farben)
  const TYPES = {
    rost: { name: 'Rosti', desc: 'Steht still, zielt ungenau', color: '#b8683f', speed: 0, turretSpeed: 1.5, maxB: 1, bounces: 1, bSpeed: SPD_N, cd: [2.4, 4.0], aim: 'direct', jitter: 0.22, blind: 0.35, mines: 0, dodge: 0 },
    kiesel: { name: 'Kiesel', desc: 'Fährt langsam umher', color: '#8d939c', speed: 1.0, turretSpeed: 2.2, maxB: 1, bounces: 1, bSpeed: SPD_N, cd: [1.6, 2.8], aim: 'direct', jitter: 0.1, bankTries: 4, mines: 0, dodge: 0.35, wander: 'random' },
    blitz: { name: 'Blitz', desc: 'Raketen, sehr schnell', color: '#17b3c4', speed: 0, turretSpeed: 2.4, maxB: 1, bounces: 0, bSpeed: SPD_F, rocket: true, cd: [2.0, 3.0], aim: 'direct', jitter: 0.03, mines: 0, dodge: 0 },
    maulwurf: { name: 'Maulwurf', desc: 'Legt Minen', color: '#d6ab2e', speed: 1.7, turretSpeed: 2.4, maxB: 1, bounces: 1, bSpeed: SPD_N, cd: [1.8, 3.2], aim: 'direct', jitter: 0.12, bankTries: 3, mines: 3, mineRate: 0.3, dodge: 0.5, wander: 'roam' },
    hornisse: { name: 'Hornisse', desc: 'Feuert Dreier-Salven', color: '#e0503a', speed: 1.3, turretSpeed: 3.0, maxB: 3, burst: 3, burstGap: 0.16, bounces: 1, bSpeed: SPD_N * 1.08, cd: [2.2, 3.2], aim: 'direct', jitter: 0.05, bankTries: 4, mines: 0, dodge: 0.55, wander: 'hunt' },
    quer: { name: 'Querschläger', desc: 'Trifft über Banden', color: '#78a83a', speed: 0, turretSpeed: 2.0, maxB: 2, bounces: 2, bSpeed: SPD_N * 1.3, cd: [1.3, 2.2], aim: 'bank', jitter: 0, mines: 0, dodge: 0 },
    phantom: { name: 'Phantom', desc: 'Unsichtbar – achtet auf Spuren', color: '#a77be0', speed: 1.4, turretSpeed: 2.6, maxB: 3, bounces: 1, bSpeed: SPD_N * 1.1, cd: [1.3, 2.2], aim: 'bank', jitter: 0.02, mines: 2, mineRate: 0.12, invisible: true, dodge: 0.7, wander: 'roam' },
    brummer: { name: 'Brummer', desc: 'Gepanzert – braucht 2 Treffer', color: '#5f6b45', accent: '#c8c27a', hp: 2, r: 0.42, speed: 0.8, turretSpeed: 1.8, maxB: 2, bounces: 1, bSpeed: SPD_N, cd: [1.6, 2.6], aim: 'direct', jitter: 0.08, bankTries: 3, mines: 0, dodge: 0.2, wander: 'hunt' },
    funke: { name: 'Funke', desc: 'Flink, Doppel-Salven über Banden', color: '#ff6a2b', accent: '#ffd34d', speed: 2.0, turretSpeed: 3.2, maxB: 3, burst: 2, burstGap: 0.18, bounces: 2, bSpeed: SPD_N * 1.15, cd: [1.4, 2.2], aim: 'bank', jitter: 0.02, mines: 0, dodge: 0.8, wander: 'hunt' },
    kommandant: { name: 'Kommandant', desc: 'Schnell, weicht aus, Raketen', color: '#2b2d36', accent: '#f2c14e', speed: 2.3, turretSpeed: 3.4, maxB: 2, bounces: 0, bSpeed: SPD_F, rocket: true, cd: [0.8, 1.5], aim: 'lead', jitter: 0.02, mines: 2, mineRate: 0.15, dodge: 0.95, wander: 'hunt' },
  };
  // Neue Gegner (ab Welt 5 und im Story-Modus)
  Object.assign(TYPES, {
    ritter: { name: 'Ritter', desc: 'Schild vorne – von der Seite, von hinten oder über Bande treffen', color: '#7d8796', accent: '#e8c252', front: true, speed: 0.9, turretSpeed: 1.25, maxB: 1, bounces: 1, bSpeed: SPD_N, cd: [1.8, 3.0], aim: 'direct', jitter: 0.06, bankTries: 2, mines: 0, dodge: 0.1, wander: 'hunt' },
    plumps: { name: 'Plumpser', desc: 'Wirft Bomben über Mauern – rote Kreise meiden!', color: '#6f8f3a', accent: '#2a2a2e', lob: true, speed: 0, turretSpeed: 2.0, maxB: 0, bounces: 0, bSpeed: SPD_N, cd: [2.6, 3.8], aim: 'direct', jitter: 0, mines: 0, dodge: 0 },
    matrjoschka: { name: 'Matrjoschka', desc: 'Zerfällt in zwei flinke Minis', color: '#d4483b', accent: '#f6d36b', split: 'mini', speed: 1.1, turretSpeed: 2.4, maxB: 2, bounces: 1, bSpeed: SPD_N, cd: [1.6, 2.6], aim: 'direct', jitter: 0.08, bankTries: 3, mines: 0, dodge: 0.4, wander: 'roam' },
    mini: { name: 'Mini', desc: 'Klein und flink', color: '#f07a5c', accent: '#f6d36b', r: 0.25, speed: 2.3, turretSpeed: 3.6, maxB: 1, bounces: 0, bSpeed: SPD_N * 1.1, cd: [1.1, 1.9], aim: 'direct', jitter: 0.1, mines: 0, dodge: 0.6, wander: 'hunt', noDrop: true },
    schrauber: { name: 'Schrauber', desc: 'Repariert Gegner und gibt ihnen Schutzhüllen – zuerst ausschalten!', color: '#3f7fbf', accent: '#ffd34d', repair: true, speed: 1.2, turretSpeed: 2.0, maxB: 1, bounces: 1, bSpeed: SPD_N, cd: [2.0, 3.2], aim: 'direct', jitter: 0.1, bankTries: 2, mines: 0, dodge: 0.5, wander: 'roam' },
    rotpelz: { boss: true, name: 'Graf Rotpelz', desc: 'Fuchs im Kampfroboter · rammt alles – lockt ihn gegen eine Wand, dann ist die Kuppel offen', color: '#d9642a', accent: '#fff1dc', dome: true, pilot: 'fuchs', dash: true, hp: 16, r: 0.66, speed: 1.1, turretSpeed: 2.4, maxB: 6, bounces: 1, bSpeed: SPD_N, cd: [1.8, 2.6], aim: 'direct', jitter: 0.05, bankTries: 2, mines: 0, dodge: 0, wander: 'hunt', special: { kind: 'spread', n: 3, every: 3 } },
    waechter: { name: 'Fuchs-Wächter', desc: 'Patrouilliert und späht – nicht in seinen Lichtkegel laufen!', color: '#e07a2e', accent: '#fff1dc', guard: true, view: 4.6, fov: 0.6, speed: 1.15, turretSpeed: 2, maxB: 0, bounces: 0, bSpeed: SPD_N, cd: [9, 9], mines: 0, dodge: 0, wander: 'roam', noDrop: true },
    kroete: { name: 'Schnappkröte', desc: 'Taucht im Wasser ab – nur treffbar, wenn sie auftaucht (EMP holt sie hoch)', color: '#5f8f3a', accent: '#e8d36b', swim: true, r: 0.36, speed: 0, turretSpeed: 3.2, maxB: 2, burst: 2, burstGap: 0.2, bounces: 1, bSpeed: SPD_N, cd: [0.5, 0.9], aim: 'direct', jitter: 0.06, bankTries: 2, mines: 0, dodge: 0 },
    pumpe: { name: 'Sumpfpumpe', desc: 'Schützt Minister Hochnase mit ihrem Kraftfeld', color: '#6b7a5a', accent: '#c9d2e0', pumpe: true, hp: 2, r: 0.4, speed: 0, turretSpeed: 1.4, maxB: 1, bounces: 1, bSpeed: SPD_N, cd: [3.2, 4.6], aim: 'direct', jitter: 0.12, mines: 0, dodge: 0, noDrop: true },
    hochnase: { boss: true, name: 'Minister Hochnase', desc: 'Im Stelzen-Roboter · drei Pumpen geben ihm ein Kraftfeld – Pumpen zerstören, dann ist die Kuppel offen', color: '#2c3a5a', accent: '#c9d2e0', dome: true, pilot: 'hochnase', pumps: true, hp: 18, r: 0.7, speed: 0.75, turretSpeed: 2.2, maxB: 8, bounces: 1, bSpeed: SPD_N, cd: [1.5, 2.3], aim: 'bank', jitter: 0.04, bankTries: 3, mines: 0, dodge: 0, wander: 'roam', lobEvery: [4.5, 6.5], special: { kind: 'spread', n: 3, every: 3 } },
    schatten: { name: 'Schattenschleicher', desc: 'Schleicht nur im Dunkeln – Taschenlampe drauf, dann erstarrt er. Nicht berühren lassen!', color: '#3b2f5c', accent: '#c9a6ff', shade: true, r: 0.32, speed: 2.2, turretSpeed: 3, maxB: 0, bounces: 0, bSpeed: SPD_N, cd: [9, 9], aim: 'direct', jitter: 0, mines: 0, dodge: 0, wander: 'hunt' },
    uhu: { boss: true, name: 'Uhu Unhold', desc: 'Eulen-Roboter · kreist über allem und stürzt sich herab – danach sitzt er benommen am Boden, dann ist die Kuppel offen', color: '#5a4a3a', accent: '#ffd34d', dome: true, pilot: 'eule', owl: true, hp: 18, r: 0.7, speed: 0, turretSpeed: 3, maxB: 9, bounces: 0, bSpeed: SPD_N * 1.1, cd: [1.4, 2.1], aim: 'direct', jitter: 0.05, mines: 0, dodge: 0, special: { kind: 'spread', n: 5, every: 2 } },
    grimm: { boss: true, name: 'Jäger Grimm', desc: 'Im Jagd-Roboter · fängt Mama Reh mit Netzen – schießt das Netz kaputt, dann rammt sie ihn: Die Kuppel ist offen', color: '#4a5a32', accent: '#d9b35a', dome: true, pilot: 'jaeger', hunter: true, hp: 16, r: 0.68, speed: 0.95, turretSpeed: 2.4, maxB: 7, bounces: 1, bSpeed: SPD_N, cd: [1.6, 2.4], aim: 'bank', jitter: 0.05, bankTries: 2, mines: 0, dodge: 0, wander: 'roam', special: { kind: 'spread', n: 3, every: 3 } },
    frostig: { boss: true, name: 'Kapitänin Frostig', desc: 'Im Robo-Raddampfer · wirft Treibminen ab – schießt eine Mine, wenn der Dampfer daneben ist: Dann ist die Kuppel offen', color: '#2a3550', accent: '#e8d36b', dome: true, pilot: 'frostig', boat: true, hp: 18, r: 0.72, speed: 1.3, turretSpeed: 2.6, maxB: 9, bounces: 1, bSpeed: SPD_N * 1.05, cd: [1.4, 2.1], aim: 'direct', jitter: 0.05, mines: 0, dodge: 0 },
    lauerer: { name: 'Lauerer', desc: 'Schießt aus der Deckung und duckt sich wieder weg – von der Seite überraschen, dann flieht er!', color: '#6b7b4a', accent: '#d9c98a', cover: true, speed: 1.35, turretSpeed: 2.8, maxB: 2, bounces: 1, bSpeed: SPD_N * 1.12, cd: [0.9, 1.5], aim: 'direct', jitter: 0.04, mines: 0, dodge: 0.45, wander: 'cover' },
    wiesel: { name: 'Wiesel', desc: 'Schleicht sich in euren Rücken – immer wieder umdrehen!', color: '#b9824a', accent: '#f3e6cf', speed: 2.05, turretSpeed: 3.0, maxB: 1, bounces: 1, bSpeed: SPD_N * 1.05, cd: [1.3, 2.1], aim: 'lead', jitter: 0.05, bankTries: 2, mines: 0, dodge: 0.75, wander: 'flank' },
    flieger: { name: 'Propeller', desc: 'Fliegt über Mauern und wirft Bomben ab', color: '#ece4cf', accent: '#d6452f', fly: true, r: 0.4, speed: 2.3, turretSpeed: 0, maxB: 0, bounces: 0, bSpeed: SPD_N, cd: [2.2, 3.4], mines: 0, dodge: 0 },
  });
  // Endbosse: mehr Leben, größer, Spezialangriffe
  Object.assign(TYPES, {
    sandbaron: { boss: true, name: 'Sandbaron', desc: 'Endboss · Fächerschüsse', color: '#c9a24a', accent: '#7a4a1c', hp: 8, r: 0.62, speed: 0.75, turretSpeed: 1.6, maxB: 9, bounces: 1, bSpeed: SPD_N, cd: [1.5, 2.3], aim: 'direct', jitter: 0.05, bankTries: 4, mines: 0, dodge: 0.15, wander: 'hunt', special: { kind: 'spread', n: 3, every: 2 } },
    kuschel: { boss: true, name: 'Kuschelkoloss', desc: 'Endboss · Salven & Minen', color: '#d98bb3', accent: '#ffffff', hp: 10, r: 0.62, speed: 1.0, turretSpeed: 2.2, maxB: 8, bounces: 1, bSpeed: SPD_N, cd: [1.8, 2.6], aim: 'direct', jitter: 0.05, bankTries: 4, burst: 4, burstGap: 0.14, mines: 4, mineRate: 0.6, dodge: 0.3, wander: 'roam' },
    professor: { boss: true, name: 'Professor Panzer', desc: 'Endboss · berechnet Doppel-Banden', color: '#56688f', accent: '#f2c14e', hp: 12, r: 0.62, speed: 0.9, turretSpeed: 2.2, maxB: 10, bounces: 2, bSpeed: SPD_N * 1.2, cd: [1.3, 2.0], aim: 'bank', jitter: 0, mines: 0, dodge: 0.35, wander: 'roam', special: { kind: 'spread', n: 5, every: 3 } },
    titan: { boss: true, name: 'Torwart-Titan', desc: 'Endboss · Raketen & Rundumschlag', color: '#2d6cdf', accent: '#ffffff', hp: 14, r: 0.62, speed: 1.5, turretSpeed: 2.8, maxB: 12, bounces: 0, bSpeed: SPD_F * 0.85, rocket: true, cd: [1.2, 1.9], aim: 'lead', jitter: 0.03, mines: 2, mineRate: 0.2, dodge: 0.5, wander: 'hunt', special: { kind: 'ring', n: 8, every: 3, bounces: 1, speed: SPD_N } },
    koenig: { boss: true, name: 'Blechkönig', desc: 'Endboss · alles auf einmal', color: '#9aa0aa', accent: '#f2c14e', crown: true, hp: 20, r: 0.66, speed: 1.3, turretSpeed: 3.0, maxB: 14, bounces: 1, bSpeed: SPD_N * 1.25, cd: [1.0, 1.6], aim: 'bank', jitter: 0.02, mines: 3, mineRate: 0.3, dodge: 0.6, wander: 'hunt', special: { kind: 'ring', n: 10, every: 3, bounces: 1, speed: SPD_N }, special2: { kind: 'spread', n: 3, every: 2 } },
    grube: { boss: true, name: 'Grubenkoloss', desc: 'Endboss · Minenteppich & Rundumschlag', color: '#5a4e44', accent: '#ffc56b', hp: 16, r: 0.64, speed: 1.1, turretSpeed: 2.4, maxB: 12, bounces: 1, bSpeed: SPD_N * 1.15, cd: [1.2, 1.8], aim: 'bank', jitter: 0.02, mines: 6, mineRate: 0.7, dodge: 0.4, wander: 'roam', special: { kind: 'ring', n: 8, every: 3, bounces: 1, speed: SPD_N } },
    krabbe: { boss: true, name: 'Kapitän Krabbe', desc: 'Endboss · Breitseiten & Salven', color: '#e0503a', accent: '#f6f1e7', hp: 18, r: 0.64, speed: 1.7, turretSpeed: 3.2, maxB: 14, burst: 3, burstGap: 0.12, bounces: 1, bSpeed: SPD_N * 1.25, cd: [1.1, 1.7], aim: 'lead', jitter: 0.02, mines: 2, mineRate: 0.2, dodge: 0.7, wander: 'hunt', special: { kind: 'spread', n: 5, every: 2 } },
    baron: { boss: true, name: 'Baron Krawall', desc: 'Der Bösewicht · Bomben, Flieger, Fächer & Feuerringe', color: '#4a3b6b', accent: '#e5484d', baron: true, hp: 30, r: 0.8, speed: 0.95, turretSpeed: 2.6, maxB: 14, bounces: 1, bSpeed: SPD_N * 1.15, cd: [1.1, 1.7], aim: 'bank', jitter: 0.02, mines: 2, mineRate: 0.2, dodge: 0.3, wander: 'hunt', lobEvery: [3.5, 5], special: { kind: 'spread', n: 5, every: 2 }, special2: { kind: 'ring', n: 10, every: 4, bounces: 1, speed: SPD_N }, summon: [['flieger', 'flieger'], ['mini', 'mini', 'flieger']] },
    drache: { boss: true, name: 'Blechdrache', desc: 'Großer Endboss · Feuerringe, Fächer, Minen', color: '#3f8f5a', accent: '#ffd34d', crown: true, hp: 22, r: 0.72, speed: 1.3, turretSpeed: 3.2, maxB: 18, bounces: 1, bSpeed: SPD_N * 1.3, cd: [0.9, 1.4], aim: 'bank', jitter: 0.01, mines: 3, mineRate: 0.3, dodge: 0.6, wander: 'hunt', special: { kind: 'ring', n: 12, every: 3, bounces: 1, speed: SPD_N * 1.1 }, special2: { kind: 'spread', n: 5, every: 2 } },
  });
  const LETTER = { e: 'lauerer', v: 'wiesel', H: 'grimm', A: 'frostig', N: 'schatten', W: 'uhu', J: 'kroete', I: 'pumpe', M: 'hochnase', Q: 'rotpelz', F: 'waechter', n: 'ritter', m: 'plumps', o: 'matrjoschka', u: 'mini', s: 'schrauber', q: 'flieger', B: 'baron', f: 'funke', G: 'grube', C: 'krabbe', D: 'drache', a: 'rost', g: 'kiesel', c: 'blitz', y: 'maulwurf', r: 'hornisse', l: 'quer', p: 'phantom', k: 'kommandant', h: 'brummer', S: 'sandbaron', K: 'kuschel', P: 'professor', T: 'titan', X: 'koenig' };

  const DIFF = {
    leicht: { cap: 9, cd: 1.55, bs: 0.85, jit: 0.1, dodge: 0.5, speed: 0.85, lives: 5, respawn: 8, bossHp: 0.75 },
    normal: { cap: 12, cd: 1.0, bs: 1.0, jit: 0.0, dodge: 1.0, speed: 1.0, lives: 3, respawn: 0, bossHp: 1 },
    schwer: { cap: 15, cd: 0.75, bs: 1.1, jit: 0.0, dodge: 1.25, speed: 1.12, lives: 2, respawn: 0, bossHp: 1.25 },
  };
  const PLAYER_COLORS = ['#2f6fe4', '#ef4f9a'];
  // Wählbare Panzerfarben
  const COLOR_CHOICES = [['#2f6fe4', 'Blau'], ['#ef4f9a', 'Pink'], ['#ff8f1f', 'Orange'], ['#62d42f', 'Neongrün'], ['#eef0f3', 'Weiß'], ['#5b3fd9', 'Indigo'], ['#e8283c', 'Rot'], ['#1fc7a0', 'Mint']];

  function mulberry(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const TAU = Math.PI * 2;
  function adiff(a, b) { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; }
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

  class Game {
    constructor(opts) {
      this.opts = Object.assign({ difficulty: 'normal', friendlyFire: true, seed: (Math.random() * 1e9) | 0 }, opts || {});
      // Schwierigkeit steigt über die Kampagne: späte Missionen schießen schneller, präziser und flinker
      const base = DIFF[this.opts.difficulty] || DIFF.normal, r = Math.max(0, Math.min(1, (this.opts.stage || 0) / 39));
      this.stageRamp = r;
      this.D = Object.assign({}, base, { cd: base.cd * (1 - 0.28 * r), bs: base.bs * (1 + 0.14 * r), speed: base.speed * (1 + 0.15 * r), dodge: base.dodge * (1 + 0.35 * r), bossHp: (base.bossHp || 1) * (1 + 0.35 * r) });
      this.rand = mulberry(this.opts.seed);
      this.events = [];
      this.nid = 1;
      this.players = (this.opts.players || [{ name: 'P1' }]).map((p, i) => ({
        name: p.name, idx: i, hat: p.hat || null, paint: p.paint || null, color: p.color || PLAYER_COLORS[i % 2], missiles: Math.max(0, Math.min(MISSILE_MAX, p.missiles | 0)), guards: Math.max(0, Math.min(GUARD_MAX, p.guards | 0)), charging: false, charge: 0, boosts: 1, boostT: 0, mortars: Math.max(0, Math.min(MORTAR_MAXN, p.mortars | 0)), mortMax: Math.max(0, Math.min(MORTAR_MAXN, p.mortars | 0)), mortOn: false, mortT: 0,
        input: { mx: 0, my: 0 }, aim: -Math.PI / 2,
        stats: fillStats(p.stats), mods: modsFor(p.perks, p.loadout || this.opts.loadout), lo: p.loadout || this.opts.loadout || null, buffs: {}, down: null, reviveP: 0, abilities: p.abilities || [], empCd: 0, drill: false, cheese: 0, spec: (p.loadout && p.loadout.spec) || 0,
      }));
    }
    r(a, b) { return a + (b - a) * this.rand(); }

    load(level) {
      this.level = level;
      const rows = level.map;
      this.grid = [];
      this.tanks = []; this.bullets = []; this.missiles = []; this.mines = []; this.wrecks = []; this.pickups = []; this.cheeses = []; this.blasts = []; this.hidden = new Map(); this.whp = new Map();
      this.time = 0; this.state = 'play'; this.endT = 0; this.barrelQ = []; this.shells = []; this.clusterQ = []; this.pools = []; this.helps = []; this.helpN = 0; this.helpers = (level.helpers || []).slice();
      this.ownerP = new Map(); this.otherKills = 0; this.players.forEach((p) => { p.lk = 0; }); // wem gehört welcher Panzer (auch nach Zerstörung) -> Abschüsse zählen richtig
      this.spawns = [];
      // Kartengröße aus der Mission
      this.H = H = rows.length; this.W = W = Math.max(...rows.map((r) => r.length));
      if (this.ult === undefined) this.ult = this.opts.ult || 0;
      this.goal = new Set(); this.grass = new Set(); this.mud = new Set(); this.lanterns = []; this.raft = !!level.raft; this.current = level.current || [0, 0]; this.buoys = []; this.avalSrc = []; this.balls = []; this.doors = []; this.mice = !!level.mice; this.doom = level.doom ? { on: false, t: 0 } : null; this.caught = null; this.doorsOpen = false; this.deer = null;
      this.tones = new Map(); this.plates = []; this.switches = []; this.gates = []; this.toneFx = []; this.hives = []; this.cage = null;
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          let c = (rows[y] || '')[x] || '.';
          if (c === '1' || c === '2') { this.spawns[+c - 1] = { x: x + 0.5, y: y + 0.5 }; c = '.'; }
          else if (c === 'Z') { this.goal.add(y * W + x); c = '.'; }
          else if (c === 'E') { this.doors.push(y * W + x); }
          else if (c >= '3' && c <= '7') { this.tones.set(y * W + x, +c); c = 'T'; }
          else if (c === 'U') { this.plates.push(y * W + x); c = '.'; }
          else if (c === '^') { this.avalSrc.push({ x: x + 0.5, y: y + 0.5 }); c = '.'; } // Lawine startet hier
          else if (c === '"') { this.grass.add(y * W + x); c = '.'; } // hohes Gras: Mäuse sind darin unsichtbar
          else if (c === 'L') { this.lanterns.push({ i: y * W + x, x: x + 0.5, y: y + 0.5, lit: !!level.lanternsLit }); } // Laterne: anschießen = Licht
          else if (c === '%') { this.mud.add(y * W + x); c = '.'; } // Schlamm: bremst
          else if (c === '$') { this.cheeses.push({ id: this.nid++, x: x + 0.5, y: y + 0.5, v: 10, big: true, t: 0, life: 1e9, vx: 0, vy: 0 }); c = '.'; } // versteckter Käselaib
          else if (c === 'd') { this.deer = { x: x + 0.5, y: y + 0.5, hx: x + 0.5, hy: y + 0.5, a: 0, st: 'idle', t: 0, net: 0, wait: 6 }; c = '.'; } // Mama Reh (Verbündete)
          else if (c === 'Y') { this.switches.push({ i: y * W + x, x: x + 0.5, y: y + 0.5, on: 0 }); }
          else if (c === 'V') { this.gates.push(y * W + x); }
          else if (c === '&') { this.hives.push({ i: y * W + x, x: x + 0.5, y: y + 0.5, gone: false }); }
          else if (c === 'j') { // Käfig mit gefangenem Tier (Nebenmission); ist das Tier schon frei, bleibt der Platz leer
            if (level.animal && !this.cage) this.cage = { i: y * W + x, x: x + 0.5, y: y + 0.5, hp: CAGE_HP, id: level.animal.id, kind: level.animal.kind, hurt: !!level.animal.hurt, shot: false, gone: false, hitT: 0 };
            else c = '.';
          }
          else if (LETTER[c]) { this.addEnemy(LETTER[c], x + 0.5, y + 0.5); c = TYPES[LETTER[c]].swim || TYPES[LETTER[c]].boat ? '~' : '.'; } // Kröten sitzen im Wasser
          this.grid.push('#b~wxETYVRzL&tj'.includes(c) ? c : '.'); // t = junger Baum: hält Schüsse und Panzer auf, fällt aber bei jeder Explosion
        }
      }
      // Missionsziel: alle besiegen (clear), Flagge erreichen (goal) oder durch die Tür (exit)
      this.mode = level.mode || (this.doors.length ? 'exit' : this.goal.size ? 'goal' : 'clear');
      if (level.open) this.openDoors(true);
      // Rätsel: Klangsteine (Reihenfolge nachschießen), Bodenplatten (gleichzeitig besetzen), Strom-Schalter (mit EMP)
      // Verstecke: hohes Wiesengras oder ein Gemüsebeet verdeckt den Boden, bis ein Panzer darüberfährt
      this.cover = new Map(); this.coverHintT = 0;
      for (const cv of level.covers || []) for (let y = cv.y; y < cv.y + cv.h; y++) for (let x = cv.x; x < cv.x + cv.w; x++) if (this.grid[y * W + x] === '.') this.cover.set(y * W + x, { kind: cv.kind, gone: false });
      this.puzzles = [];
      if (this.tones.size && level.seq) this.puzzles.push({ kind: 'tones', seq: String(level.seq).split('').map(Number), pos: 0, demoT: 2.2, demo: -1, idle: 0, solved: false });
      if (this.plates.length) this.puzzles.push({ kind: 'plates', hold: 0, solved: false });
      if (this.switches.length) this.puzzles.push({ kind: 'switches', solved: false });
      if (this.gates.length && this.lanterns.some((l) => !l.lit)) this.puzzles.push({ kind: 'lamps', solved: false });
      this.solvedAll = !this.puzzles.length;
      this.aval = this.avalSrc.length ? { srcs: this.avalSrc, every: (level.aval && level.aval.every) || [2.6, 4.2], t: 3 } : null;
      // Seilbahn: Gondel pendelt über die Schlucht, wer drauf steht, fährt mit
      this.gondolas = (level.gondola ? [].concat(level.gondola) : []).map((g) => ({ x: g.x0, y: g.y, w: g.w || 3, h: g.h || 2, x0: g.x0, x1: g.x1, sp: g.speed || 1.6, dir: 1, wait: g.wait || 2.5, waitMax: g.wait || 2.5 }));
      // Waldbrand: Feuerwand rückt von links vor -> Zeitdruck
      this.blaze = level.fire ? { x: -1, start: level.fire.start || 8, speed: level.fire.speed || 0.4, on: false } : null;
      if (!this.spawns[0]) this.spawns[0] = { x: 2.5, y: H - 2.5 };
      if (!this.spawns[1]) this.spawns[1] = { x: this.spawns[0].x + 1.5, y: this.spawns[0].y };
      this.players.forEach((p, i) => {
        p.tank = null; p.respawnT = 0; p.down = null; p.reviveP = 0; p.buffs = {};
        const t = this.spawnPlayer(i);
        t.shield = !!p.mods.shieldStart && !this.mice;
      });
      this.enemyCount = this.tanks.filter((t) => t.team === 'e').length;
      this.secret = level.secret ? this.placeSecret(level.secret) : null;
      // Extras in zufälligen Kartons verstecken
      const crates = [];
      this.grid.forEach((c, i) => { if (c === 'b') crates.push(i); });
      const nHide = this.mice ? 0 : Math.min(crates.length, crates.length > 6 ? 2 + (this.rand() < 0.5 ? 1 : 0) : crates.length ? 1 : 0);
      for (let k = 0; k < nHide; k++) {
        const j = Math.floor(this.rand() * crates.length);
        this.hidden.set(crates.splice(j, 1)[0], this.rollPickup(true));
      }
      this.lifeDropped = false;
    }
    rollPickup(allowLife) {
      const ks = Object.keys(PICKUPS).filter((k) => k !== 'life' || allowLife);
      let tot = ks.reduce((a, k) => a + PICKUPS[k].w, 0), r = this.rand() * tot;
      for (const k of ks) { r -= PICKUPS[k].w; if (r <= 0) return k; }
      return ks[0];
    }
    // Käse (Story): springt aus besiegten Gegnern und Kisten, wird vom Panzer angezogen
    dropCheese(x, y, n, v) {
      if (!this.opts.cheese) return;
      for (let i = 0; i < n; i++) { const a = this.rand() * Math.PI * 2, sp = 1.2 + this.rand() * 1.8; this.cheeses.push({ id: this.nid++, x, y, v: v || 1, t: 0, life: 22, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp }); }
    }
    updateCheese(dt) {
      for (const k of this.cheeses) {
        k.t += dt; if (k.t > k.life) { k.gone = true; continue; }
        if (k.vx || k.vy) { const nx = k.x + k.vx * dt, ny = k.y + k.vy * dt; if (!this.solidT(Math.floor(nx), Math.floor(ny))) { k.x = nx; k.y = ny; } else { k.vx = k.vy = 0; } const f = Math.exp(-dt * 4); k.vx *= f; k.vy *= f; if (Math.abs(k.vx) + Math.abs(k.vy) < 0.05) k.vx = k.vy = 0; }
        let best = null, bd = 1.7;
        for (const p of this.players) { const t = p.tank; if (!t || !t.alive) continue; const d = Math.hypot(t.x - k.x, t.y - k.y); if (d < bd) { bd = d; best = p; } }
        if (best && k.t > 0.35) {
          const t = best.tank;
          if (bd < 0.45) { k.gone = true; best.cheese += k.v; best.stats.cheese = (best.stats.cheese || 0) + k.v; this.events.push({ e: 'cheese', p: best.idx, v: k.v, x: k.x, y: k.y, big: !!k.big }); continue; }
          const sp = 7 * dt; k.x += (t.x - k.x) / bd * sp; k.y += (t.y - k.y) / bd * sp;
        }
      }
      this.cheeses = this.cheeses.filter((k) => !k.gone);
    }
    // Bienennest getroffen: Die Bienen merken sich, wer es war
    hiveHit(tx, ty, owner) {
      const i = ty * W + tx; if (this.grid[i] !== '&') return;
      this.grid[i] = '.'; const hv = this.hives.find((h) => h.i === i); if (hv) hv.gone = true;
      const own = this.tanks.find((o) => o.id === owner), byP = own ? own.team === 'p' : this.ownerP.has(owner);
      let hit;
      if (byP) { hit = this.tanks.filter((t) => t.alive && t.team === 'p' && !t.mouse); hit.forEach((t) => { if (t.shield) { t.shield = false; t.shieldHit = 1; } t.guardT = 0; }); }
      else { // etwa die Hälfte der Gegner, die nächsten zuerst; Bosse und alles unter Wasser lassen die Bienen in Ruhe
        const foes = this.tanks.filter((t) => t.alive && t.team === 'e' && !(t.T && (t.T.boss || t.T.pump)) && !t.sub).sort((a, b) => Math.hypot(a.x - tx, a.y - ty) - Math.hypot(b.x - tx, b.y - ty));
        hit = foes.slice(0, Math.ceil(foes.length / 2));
      }
      hit.forEach((t) => { t.beeT = BEE_T; if (t.ai) t.ai.burst = 0; });
      this.players.forEach((p) => { if (byP && p.charging) { p.charging = false; p.charge = 0; } if (byP && p.mortOn) { p.mortOn = false; p.mortT = 0; } });
      this.events.push({ e: 'bees', x: tx + 0.5, y: ty + 0.5, byP, ids: hit.map((t) => t.id), n: hit.length });
    }
    byPlayer(owner) { const own = this.tanks.find((o) => o.id === owner); return own ? own.team === 'p' : this.ownerP.has(owner); }
    // Käfig eines gefangenen Tiers: drei Treffer der Spieler (oder eine ihrer Explosionen) brechen ihn auf
    cageHit(tx, ty, n) {
      const k = this.cage; if (!k || k.gone || k.i !== ty * W + tx) return;
      k.hp -= n; k.hitT = 0.35;
      if (k.hp > 0) { this.events.push({ e: 'cagehit', x: k.x, y: k.y, hp: k.hp }); return; }
      k.gone = true; this.grid[k.i] = '.';
      this.events.push({ e: 'freed', id: k.id, kind: k.kind, x: k.x, y: k.y, hurt: k.hurt && k.shot });
    }
    cageBlast(tx, ty, owner) { if (this.byPlayer(owner)) this.cageHit(tx, ty, 9); }
    crateBroken(x, y) { this.events.push({ e: 'crate', x, y }); this.dropCheese(x, y, 3); }
    dropPickup(kind, x, y, life) {
      if (kind === 'life') { if (this.lifeDropped) kind = 'guard'; else this.lifeDropped = true; }
      this.pickups.push({ id: this.nid++, kind, x, y, t: 0, life: life || 14 });
      this.events.push({ e: 'drop', x, y, kind });
    }
    applyMods(p) {
      const t = p.tank; if (!t) return;
      const b = p.buffs, M = p.mods;
      t.speed = M.speed * (b.turbo > 0 ? 1.35 : 1);
      t.mort = p.mortMax > 0;
      t.maxB = M.maxB + (b.rapid > 0 ? 2 : 0);
      t.bounces = M.bounces + (b.rubber > 0 ? 1 : 0);
      t.bSpeed = SPD_N * (b.rapid > 0 ? 1.45 : 1);
      t.mineMax = t.heli ? Math.max(2, M.mines) : M.mines;
      t.cdMax = P_CD * (b.rapid > 0 ? 0.5 : 1);
    }
    spawnPlayer(i, pos) {
      const p = this.players[i], s = pos || this.spawns[i];
      const t = this.makeTank('p', s.x, s.y, p.color);
      t.pIdx = i; this.ownerP.set(t.id, i); t.hat = p.hat; t.paint = p.paint;
      p.tank = t; this.applyMods(p);
      if (this.mice) { t.mouse = true; t.r = 0.2; t.speed = 3.3; t.maxB = 0; t.mineMax = 0; }
      else if (p.mods.heli) { t.r = 0.42; t.hp = t.maxHp = 2; t.heli = true; t.air = true; t.mineMax = Math.max(2, t.mineMax || 0); }
      else if (p.mods.robo) { t.r = 0.46; t.hp = t.maxHp = 3; t.robo = true; }
      else if (p.mods.big) { t.r = 0.44; t.hp = t.maxHp = 2; }
      this.collideWalls(t);
      const e = this.tanks.find((o) => o.team === 'e');
      t.a = t.ta = e ? Math.atan2(e.y - t.y, e.x - t.x) : -Math.PI / 2;
      t.a = Math.round(t.a / (Math.PI / 2)) * (Math.PI / 2);
      if (pos) { t.a = pos.a || 0; t.ta = p.aim; }
      p.aim = t.ta; p.input = { mx: 0, my: 0 };
      this.tanks.push(t);
      return t;
    }
    makeTank(team, x, y, color) {
      return { id: this.nid++, team, x, y, a: 0, ta: 0, vx: 0, vy: 0, alive: true, color, cd: 0, odo: 0, spin: 0, moving: 0, r: TANK_R, hp: 1 };
    }
    openDoors(quiet) {
      if (this.doorsOpen) return;
      this.doorsOpen = true;
      for (const i of this.doors) this.grid[i] = 'O';
      if (!quiet) this.events.push({ e: 'door', x: (this.doors[0] % W) + 0.5, y: ((this.doors[0] / W) | 0) + 0.5 });
    }
    inCells(t, set) { const i = Math.floor(t.y) * W + Math.floor(t.x); return set.has ? set.has(i) : set.includes(i); }
    addEnemy(type, x, y) {
      const T = TYPES[type], D = this.D;
      const t = this.makeTank('e', x, y, T.color);
      t.type = type; t.T = T; t.r = T.r || TANK_R; t.hp = t.maxHp = T.boss ? Math.round(T.hp * (D.bossHp || 1)) : (T.hp || 1); t.shots = 0;
      t.speed = T.speed * D.speed; t.maxB = T.maxB; t.bounces = T.bounces; t.bSpeed = T.bSpeed * D.bs; t.mineMax = T.mines;
      t.a = t.ta = this.r(0, TAU);
      t.cd = this.r(1.2, 2.6) * D.cd; // Startverzögerung
      if (T.fly) { t.a = Math.atan2(H / 2 - y, W / 2 - x); t.alt = 1; }
      t.ai = { lobT: this.r(2, 4), repT: this.r(2, 4), think: this.r(0, 0.3), goal: null, path: null, repath: 0, desired: null, jit: 0, burst: 0, burstT: 0, mineT: this.r(2, 5), idle: this.r(0, TAU), stuckT: 0, lastX: x, lastY: y, dodgeT: 0, dodgeOn: false, scan: this.r(0, TAU) };
      this.tanks.push(t);
      return t;
    }

    // ---------- Gitter ----------
    cell(tx, ty) { return tx < 0 || ty < 0 || tx >= W || ty >= H ? '#' : this.grid[ty * W + tx]; }
    solidT(tx, ty) { const c = this.cell(tx, ty); if (c === '~' && this.gondolas && this.gondolas.length && this.gondolaCover(tx, ty)) return false; return c !== '.' && c !== 'O'; }
    gondolaCover(tx, ty) { for (const g of this.gondolas) if (g.wait > 0 && tx >= Math.round(g.x) && tx < Math.round(g.x) + g.w && ty >= g.y && ty < g.y + g.h) return g; return null; }
    gondolaAt(x, y) { for (const g of this.gondolas) if (x > g.x && x < g.x + g.w && y > g.y && y < g.y + g.h) return g; return null; }
    solidB(tx, ty) { const c = this.cell(tx, ty); return c === '#' || c === 'b' || c === 'w' || c === 'x' || c === 'E' || c === 'T' || c === 'Y' || c === 'V' || c === 'R' || c === 'z' || c === 'L' || c === '&' || c === 't' || c === 'j'; }
    // Explosion wirft einen jungen Baum um (fx, fy = Ort der Explosion, bestimmt die Fallrichtung)
    fell(tx, ty, fx, fy, burn) {
      if (this.cell(tx, ty) !== 't') return;
      this.grid[ty * W + tx] = '.';
      let dx = tx + 0.5 - fx, dy = ty + 0.5 - fy; const d = Math.hypot(dx, dy); if (d < 0.05) { dx = 1; dy = 0; } else { dx /= d; dy /= d; }
      this.events.push({ e: 'sapfall', x: tx + 0.5, y: ty + 0.5, dx, dy, burn: !!burn });
    }
    // Schuss bleibt stecken und löst etwas aus (Klangstein, Schalter)
    sticky(tx, ty) { const c = this.cell(tx, ty); return c === 'T' || c === 'Y' || c === 'L'; }
    // Zerbrechlich: Holzzaun oder goldene Extra-Kiste (je 2 Treffer)
    breakable(tx, ty) { const c = this.cell(tx, ty); return c === 'w' || c === 'x' || c === '&' || (c === 'b' && this.hidden.has(ty * W + tx)); }
    hitWall(x, y, owner) {
      // Zerbrechliche Wand an Stelle (x,y)? -> Schaden
      const tx = Math.floor(x), ty = Math.floor(y);
      if (this.cell(tx, ty) === 'T') { const own = this.tanks.find((o) => o.id === owner); if (own && own.team === 'p') this.toneHit(ty * W + tx); return true; }
      if (this.cell(tx, ty) === 'Y') { this.events.push({ e: 'zap', x: tx + 0.5, y: ty + 0.5 }); return true; }
      if (this.cell(tx, ty) === 'L') {
        const ln = this.lanterns.find((l) => l.i === ty * W + tx), own = this.tanks.find((o) => o.id === owner) || (this.ownerP.has(owner) ? { team: 'p' } : null);
        if (ln && !ln.lit && own && own.team === 'p') { ln.lit = true; this.events.push({ e: 'lantern', x: ln.x, y: ln.y }); }
        else this.events.push({ e: 'wallhit', x: tx + 0.5, y: ty + 0.5 });
        return true;
      }
      if (this.cell(tx, ty) === 'j') { if (!this.byPlayer(owner)) return false; this.cageHit(tx, ty, 1); return true; } // nur die Spieler können den Käfig öffnen
      if (!this.breakable(tx, ty)) return false;
      if (this.cell(tx, ty) === 'x') { this.explodeBarrel(tx, ty, owner); return true; }
      if (this.cell(tx, ty) === '&') { this.hiveHit(tx, ty, owner); return true; }
      const i = ty * W + tx, hp = (this.whp.get(i) ?? 2) - 1;
      if (this.grid[i] === 'b') {
        if (hp <= 0) {
          this.grid[i] = '.'; this.whp.delete(i);
          this.crateBroken(tx + 0.5, ty + 0.5);
          const hk = this.hidden.get(i); this.hidden.delete(i); this.dropPickup(hk, tx + 0.5, ty + 0.5, 20);
        } else { this.whp.set(i, hp); this.events.push({ e: 'cratehit', x: tx + 0.5, y: ty + 0.5 }); }
        return true;
      }
      if (hp <= 0) { this.grid[i] = '.'; this.whp.delete(i); this.events.push({ e: 'wallbreak', x: tx + 0.5, y: ty + 0.5 }); }
      else { this.whp.set(i, hp); this.events.push({ e: 'wallhit', x: tx + 0.5, y: ty + 0.5 }); }
      return true;
    }
    solidBAt(x, y) { return this.solidB(Math.floor(x), Math.floor(y)); }

    // ---------- Eingaben ----------
    setInput(i, mx, my, aim) {
      const p = this.players[i]; if (!p) return;
      const m = Math.hypot(mx, my);
      if (m > 1) { mx /= m; my /= m; }
      p.input.mx = mx || 0; p.input.my = my || 0;
      if (typeof aim === 'number' && isFinite(aim)) p.aim = aim;
    }
    fire(i, aim) {
      const p = this.players[i]; if (!p || this.state !== 'play') return false;
      const t = p.tank; if (!t || !t.alive || t.mouse) return false;
      if (typeof aim === 'number' && isFinite(aim)) { p.aim = aim; t.ta = this.assistAim(t, aim); } // Handy: Schuss genau dorthin, wo der Finger zielte
      if (t.cd > 0) return false;
      if (t.beeT > 0) { if (!(t.beeNo > 0)) { t.beeNo = 0.5; this.events.push({ e: 'beeno', p: i }); } return false; } // Bienen im Rohr: kein Schuss
      if (t.heli) { // Maschinengewehr: Feuerstoß aus drei kleinen Kugeln (drei Treffer = ein Panzerschuss)
        const rounds = this.bullets.filter((b) => b.owner === t.id).length + (p.burst ? p.burst.n : 0);
        if (rounds + 3 > t.maxB * 3) { this.events.push({ e: 'empty', p: i }); return false; }
        p.burst = { n: 3, t: 0 }; p.stats.shots++; t.cd = (t.cdMax || P_CD) * 2.4;
        return true;
      }
      const have = this.bullets.filter((b) => b.owner === t.id).length;
      if (have >= t.maxB) { this.events.push({ e: 'empty', p: i }); return false; }
      let ok;
      if (p.mods.twin && have + 2 <= t.maxB) { // Doppelrohr: zwei parallele Schüsse
        const a = t.ta, ox = -Math.sin(a) * 0.13, oy = Math.cos(a) * 0.13, x0 = t.x, y0 = t.y;
        t.x = x0 + ox; t.y = y0 + oy; const a1 = this.shoot(t, a);
        t.x = x0 - ox; t.y = y0 - oy; const a2 = this.shoot(t, a, true);
        t.x = x0; t.y = y0; ok = a1 || a2;
      } else ok = this.shoot(t, t.ta);
      if (ok) p.stats.shots++;
      t.cd = t.cdMax || P_CD;
      return ok;
    }
    // Rakete aufladen (Taste halten); loslassen vor 2 s bricht ab
    chargeMissile(i, on) {
      const p = this.players[i]; if (!p) return;
      if (on && (!p.missiles || !p.tank || !p.tank.alive || this.state !== 'play')) { if (on && !p.charging) this.events.push({ e: 'nomissile', p: i }); return; }
      if (on && p.tank && p.tank.beeT > 0) return; // Bienen: auch keine Rakete
      if (on && !p.charging) { p.charging = true; p.charge = 0; this.events.push({ e: 'charge', p: i }); }
      if (!on && p.charging) { p.charging = false; p.charge = 0; this.events.push({ e: 'chargeoff', p: i }); }
    }
    // Mörser: Taste halten = Zielkreis wandert die Turmrichtung entlang (hin und zurück), loslassen = Granate im hohen Bogen
    mortarDist(p) { const u = (p.mortT / MORTAR_SWEEP) % 2, k = u < 1 ? u : 2 - u; return MORTAR_MIN + (MORTAR_MAX - MORTAR_MIN) * k; }
    mortarTarget(p) {
      const t = p.tank; if (!t || !p.mortOn) return null;
      let d = this.mortarDist(p); const ca = Math.cos(t.ta), sa = Math.sin(t.ta);
      // am Spielfeldrand endet der Wurf (Richtung bleibt erhalten)
      if (ca > 1e-6) d = Math.min(d, (W - 0.6 - t.x) / ca); else if (ca < -1e-6) d = Math.min(d, (0.6 - t.x) / ca);
      if (sa > 1e-6) d = Math.min(d, (H - 0.6 - t.y) / sa); else if (sa < -1e-6) d = Math.min(d, (0.6 - t.y) / sa);
      d = Math.max(0.5, d);
      return { x: t.x + ca * d, y: t.y + sa * d, d, r: MORTAR_R };
    }
    mortarAim(i, on) {
      const p = this.players[i]; if (!p || !p.mortMax) return;
      const t = p.tank;
      if (on) {
        if (p.mortOn || !t || !t.alive || this.state !== 'play' || this.mice) return;
        if (!p.mortars) { this.events.push({ e: 'nomortar', p: i }); return; }
        if (t.beeT > 0) return; // Bienen: auch kein Mörser
        p.mortOn = true; p.mortT = 0; this.events.push({ e: 'mortaim', p: i });
        return;
      }
      if (!p.mortOn) return;
      const tg = this.mortarTarget(p); p.mortOn = false; p.mortT = 0;
      if (!tg || !t || !t.alive || this.state !== 'play' || !p.mortars) return;
      p.mortars--;
      this.lob(t.id, t.x, t.y, tg.x, tg.y, MORTAR_FLIGHT * (0.75 + 0.25 * tg.d / MORTAR_MAX), 'mortar', MORTAR_R);
      t.recoil = 1.4;
      p.stats.mortars = (p.stats.mortars || 0) + 1;
    }
    // Abwehrschild auslösen (Item aus dem Inventar)
    // Ausweich-Boost: ein paar Sekunden deutlich schneller, eine Ladung pro Raum (Mäuse zu Fuß haben keinen)
    boost(i) {
      const p = this.players[i]; if (!p || this.state !== 'play' || this.mice) return false;
      const t = p.tank; if (!t || !t.alive || p.boostT > 0) return false;
      if (!p.boosts) { this.events.push({ e: 'noboost', p: i }); return false; }
      p.boosts--; p.boostT = BOOST_T;
      this.events.push({ e: 'boost', p: i, x: t.x, y: t.y });
      return true;
    }
    activateGuard(i) {
      const p = this.players[i]; if (!p || this.state !== 'play') return false;
      const t = p.tank; if (!t || !t.alive || t.guardT > 0) return false;
      if (!p.guards) { this.events.push({ e: 'noguard', p: i }); return false; }
      p.guards--; t.guardT = GUARD_TIME;
      p.stats.guards = (p.stats.guards || 0) + 1;
      this.events.push({ e: 'guard', p: i, x: t.x, y: t.y });
      return true;
    }
    launchMissile(p) {
      const t = p.tank; p.charging = false; p.charge = 0;
      if (!t || !t.alive || !p.missiles) return;
      p.missiles--;
      const a = t.ta, br = BARREL * 1.1;
      this.missiles.push({ id: this.nid++, x: t.x + Math.cos(a) * br, y: t.y + Math.sin(a) * br, vx: Math.cos(a) * MISSILE_SPEED, vy: Math.sin(a) * MISSILE_SPEED, a, owner: t.id, p: p.idx, age: 0, homing: !!p.mods.homing, cluster: !!p.mods.cluster });
      t.recoil = 1.6;
      p.stats.missiles = (p.stats.missiles || 0) + 1;
      this.events.push({ e: 'mlaunch', p: p.idx, x: t.x, y: t.y, a });
    }
    explodeMissile(m) {
      if (m.gone) return; m.gone = true;
      const R = MISSILE_BLAST;
      this.events.push({ e: 'mboom', x: m.x, y: m.y, r: R, p: m.p });
      this.areaBlast(m.x, m.y, R, m.owner, 'missile');
      if (m.cluster) for (let k = 0; k < 6; k++) { // Splitterrakete: sechs Nachexplosionen rundherum
        const a = m.a + k * TAU / 6, d = R + 0.6;
        this.clusterQ.push({ x: clamp(m.x + Math.cos(a) * d, 0.3, W - 0.3), y: clamp(m.y + Math.sin(a) * d, 0.3, H - 0.3), t: 0.16 + k * 0.05, owner: m.owner });
      }
      // Team-Combo: berührt diese Explosion die noch glühende Fläche des Partners?
      const other = this.blasts.find((o) => !o.used && o.p !== m.p && Math.hypot(o.x - m.x, o.y - m.y) <= o.r + R);
      if (other) {
        other.used = true;
        this.megaBlast((other.x + m.x) / 2, (other.y + m.y) / 2, m.owner, [other.p, m.p]);
      } else this.blasts.push({ x: m.x, y: m.y, r: R, p: m.p, t: 0, life: COMBO_WIN });
    }
    megaBlast(x, y, owner, ps) {
      this.events.push({ e: 'mega', x, y, r: MEGA_R, ps });
      ps.forEach((i) => { const p = this.players[i]; if (p) p.stats.combos = (p.stats.combos || 0) + 1; });
      this.areaBlast(x, y, MEGA_R, owner, 'mega');
    }
    // Flächenschaden von Rakete/Combo: nur Gegner, räumt Gegnerschüsse, Zäune, Kartons, Minen
    areaBlast(x, y, R, owner, via) {
      for (const t of this.tanks) {
        if (!t.alive || t.team !== 'e') continue;
        if (Math.hypot(t.x - x, t.y - y) < R + t.r * 0.5) this.kill(t, owner, via);
      }
      for (const b of this.bullets) if (b.team === 'e' && Math.hypot(b.x - x, b.y - y) < R) b.dead = true;
      const r = Math.ceil(R);
      for (let ty = Math.floor(y) - r; ty <= Math.floor(y) + r; ty++) for (let tx = Math.floor(x) - r; tx <= Math.floor(x) + r; tx++) {
        if (Math.hypot(tx + 0.5 - x, ty + 0.5 - y) >= R + 0.3) continue;
        const k = this.cell(tx, ty);
        if (k === 'w') { this.grid[ty * W + tx] = '.'; this.whp.delete(ty * W + tx); this.events.push({ e: 'wallbreak', x: tx + 0.5, y: ty + 0.5 }); }
        if (k === 't') this.fell(tx, ty, x, y);
        if (k === 'x') this.queueBarrel(tx, ty, owner);
        if (k === '&') this.hiveHit(tx, ty, owner);
        if (k === 'j') this.cageBlast(tx, ty, owner);
        if (k === 'b') {
          this.grid[ty * W + tx] = '.';
          this.crateBroken(tx + 0.5, ty + 0.5);
          const hk = this.hidden.get(ty * W + tx);
          if (hk) { this.hidden.delete(ty * W + tx); this.dropPickup(hk, tx + 0.5, ty + 0.5, 20); }
        }
      }
      for (const o of this.mines) if (!o.gone && o.team === 'e' && Math.hypot(o.x - x, o.y - y) < R + 0.3) o.trig = 0.12;
    }
    updateMissiles(dt) {
      for (const m of this.missiles) {
        if (m.gone) continue;
        m.age += dt;
        if (m.homing && m.age > 0.15) { // Zielsuchkopf: lenkt sanft zum nächsten Gegner
          let best = null, bd = 1e9;
          for (const t of this.tanks) if (t.alive && t.team === 'e') { const d = Math.hypot(t.x - m.x, t.y - m.y); if (d < bd) { bd = d; best = t; } }
          if (best) m.a += clamp(adiff(Math.atan2(best.y - m.y, best.x - m.x), m.a), -2.6 * dt, 2.6 * dt);
        }
        let left = MISSILE_SPEED * dt;
        while (left > 0 && !m.gone) {
          const st = Math.min(0.06, left); left -= st;
          m.x += Math.cos(m.a) * st; m.y += Math.sin(m.a) * st;
          if (m.x < 0.15 || m.y < 0.15 || m.x > W - 0.15 || m.y > H - 0.15) { m.x = clamp(m.x, 0.15, W - 0.15); m.y = clamp(m.y, 0.15, H - 0.15); this.explodeMissile(m); break; }
          for (const t of this.tanks) if (t.alive && !t.sub && t.team === 'e' && Math.hypot(t.x - m.x, t.y - m.y) < t.r + 0.2) { this.explodeMissile(m); break; }
          if (!m.gone && this.blasts.some((o) => !o.used && o.p !== m.p && Math.hypot(o.x - m.x, o.y - m.y) < o.r)) this.explodeMissile(m);
        }
      }
      this.missiles = this.missiles.filter((m) => !m.gone);
    }
    // Mausfreunde rufen: Leiste voll -> kurze Pause (Bahn lässt sich noch drehen), dann stürmt eine breite Bahn Mäuse in Zielrichtung los.
    // Nur was in der Bahn steht, verpufft – und erst, wenn die Mäuse dort ankommen. Bosse bekommen ordentlich ab.
    ultLen(x, y, a) { const dx = Math.cos(a), dy = Math.sin(a); let l = 0; while (l < 60 && x + dx * l > 0 && x + dx * l < this.W && y + dy * l > 0 && y + dy * l < this.H) l += 0.25; return l; }
    ultimate(i) {
      const p = this.players[i]; if (!p || !this.opts.ultimate || this.state !== 'play' || this.mice || this.ultRun || (this.ult || 0) < 100) return false;
      const t = p.tank; if (!t || !t.alive) return false;
      this.ult = 0;
      const a = t.ta;
      this.ultRun = { p: i, by: t.id, x: t.x, y: t.y, a, half: ULT_HALF, depth: ULT_DEPTH, hold: ULT_HOLD, hold0: ULT_HOLD, len: this.ultLen(t.x, t.y, a), back: Math.min(ULT_BACK, Math.max(0.7, this.ultLen(t.x, t.y, a + Math.PI) - 1.3)), s: 0, hit: new Set() };
      this.ultRun.s = -this.ultRun.back;
      this.events.push({ e: 'ultimate', p: i });
      return true;
    }
    updateUlt(dt) {
      const u = this.ultRun, p = this.players[u.p], t = p && p.tank;
      if (u.hold > 0) { // Pause: die Bahn folgt noch dem Zielstick
        u.hold -= dt;
        if (t && t.alive) { u.a += clamp(adiff(p.aim, u.a), -4.5 * dt, 4.5 * dt); t.ta = u.a; u.x = t.x; u.y = t.y; }
        u.len = this.ultLen(u.x, u.y, u.a); u.back = Math.min(ULT_BACK, Math.max(0.7, this.ultLen(u.x, u.y, u.a + Math.PI) - 1.3)); u.s = -u.back;
        if (u.hold <= 0) this.events.push({ e: 'ultgo', p: u.p, x: u.x, y: u.y });
        return true;
      }
      u.s += ULT_SPEED * dt;
      const dx = Math.cos(u.a), dy = Math.sin(u.a);
      const inLane = (o, pad) => { const rx = o.x - u.x, ry = o.y - u.y, al = rx * dx + ry * dy, la = Math.abs(rx * dy - ry * dx); return la <= u.half + (pad || 0) && al >= -0.5 && al <= u.s && al >= u.s - u.depth - 1 ? al : null; };
      if (this.state === 'play') {
        for (const o of this.tanks.slice().sort((a, b) => (a.T && a.T.boss ? 1 : 0) - (b.T && b.T.boss ? 1 : 0))) { // Bosse zuletzt (Pumpen zuerst weg)
          if (!o.alive || o.team !== 'e' || u.hit.has(o.id) || inLane(o, (o.r || 0.3) * 0.6) === null) continue;
          u.hit.add(o.id);
          if (o.T.boss) {
            o.stunT = Math.max(o.stunT || 0, 3); o.dizzy = 3; o.sub = false;
            // Bosse verlieren die Hälfte ihrer verbliebenen Leben, sterben daran aber nie
            if (o.hp > 1) { o.hp -= Math.floor(o.hp / 2); o.hurt = 1; this.events.push({ e: 'hurt', x: o.x, y: o.y, boss: true, hp: o.hp, max: o.maxHp }); }
          } else { o.shield = false; o.sub = false; o.hp = 1; o.stunT = 1; this.events.push({ e: 'poof', x: o.x, y: o.y }); this.kill(o, u.by, 'ult'); }
        }
        for (const b of this.bullets) if (b.team === 'e' && inLane(b) !== null) b.dead = true;
        for (const m of this.buoys) if (!m.gone && inLane(m) !== null) m.gone = true;
      }
      if (u.s - u.depth > u.len + 1.5) this.ultRun = null;
      return false;
    }
    layMine(i) {
      const p = this.players[i]; if (!p || this.state !== 'play') return false;
      const t = p.tank; if (!t || !t.alive) return false;
      let ok;
      if (t.heli) { // Bombe: fällt unter den Helikopter und zündet kurz danach
        ok = this.mines.filter((m) => m.owner === t.id).length < (t.mineMax || 2);
        if (ok) { this.mines.push({ id: this.nid++, x: t.x, y: t.y, owner: t.id, team: t.team, t: 0, trig: 0.75, bomb: true }); this.events.push({ e: 'bomb', x: t.x, y: t.y, p: t.pIdx }); }
      } else ok = this.placeMine(t);
      if (ok) p.stats.mines++;
      return ok;
    }

    mgRound(t, p, k) {
      const ang = t.ta + (this.rand() - 0.5) * 0.07, side = p.mods.twin ? (k % 2 ? 0.12 : -0.12) : 0;
      const x = t.x + Math.cos(ang) * 0.42 - Math.sin(ang) * side, y = t.y + Math.sin(ang) * 0.42 + Math.cos(ang) * side, sp = SPD_N * 1.75;
      const b = { id: this.nid++, x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, b: 0, owner: t.id, team: t.team, dist: 0, age: 0, fast: true, mg: true, ghost: this.solidBAt(x, y), color: t.color };
      this.bullets.push(b); t.recoil = 0.6; t.revealT = REVEAL_T;
      this.events.push({ e: 'mg', x, y, a: ang, p: t.pIdx, hx: t.x, hy: t.y });
    }
    // Welcher Schussklang gehört zu diesem Panzer? (Plätze siehe audio.js GUNS)
    gunOf(t) {
      const T = t.T || {};
      if (t.team === 'p') { const p = this.players[t.pIdx]; return t.r > 0.4 ? 'gross' : p && p.mods && p.mods.twin ? 'doppel' : 'maus'; }
      return T.boss ? 'boss' : T.rocket ? 'rakete' : T.swim ? 'kroete' : T.burst ? 'salve' : T.hp > 1 || T.front ? 'schwer' : T.aim === 'bank' ? 'quer' : 'leicht';
    }
    shoot(t, ang, quiet) {
      const br = BARREL * (t.r / TANK_R);
      const tx = t.x + Math.cos(ang) * br, ty = t.y + Math.sin(ang) * br;
      // Rohr steckt in der Wand -> verpufft
      const mx = t.x + Math.cos(ang) * br * 0.5, my = t.y + Math.sin(ang) * br * 0.5;
      if (this.solidBAt(tx, ty) || this.solidBAt(mx, my)) { if (!quiet) this.events.push({ e: 'fizzle', x: tx, y: ty }); return false; }
      const b = { id: this.nid++, x: tx, y: ty, vx: Math.cos(ang) * t.bSpeed, vy: Math.sin(ang) * t.bSpeed, b: t.bounces, owner: t.id, team: t.team, rocket: !!(t.T && t.T.rocket), dist: 0, age: 0, fast: t.bSpeed > 6, rubber: t.bounces > 1 && t.team === 'p', color: t.team === 'p' ? t.color : null };
      this.bullets.push(b);
      t.recoil = 1;
      if (t.team === 'p') t.revealT = REVEAL_T; // Schießen verrät die Tarnung
      if (!quiet) this.events.push({ e: 'shot', x: tx, y: ty, a: ang, rocket: b.rocket, team: t.team, k: this.gunOf(t) });
      return true;
    }
    placeMine(t) {
      if (this.mines.filter((m) => m.owner === t.id).length >= (t.mineMax || 0)) return false;
      if (this.mines.some((m) => Math.hypot(m.x - t.x, m.y - t.y) < 0.6)) return false;
      this.mines.push({ id: this.nid++, x: t.x, y: t.y, owner: t.id, team: t.team, t: 0, trig: -1 });
      this.events.push({ e: 'mine', x: t.x, y: t.y });
      return true;
    }

    // ---------- Bewegung ----------
    drive(t, mx, my, speed, dt) {
      const m = Math.hypot(mx, my);
      t.moving = 0; t.vx = 0; t.vy = 0;
      if (m < 0.15) return;
      const target = Math.atan2(my, mx);
      let d = adiff(target, t.a), dir = 1;
      if (Math.abs(d) > Math.PI / 2 + 0.15) { d = adiff(target + Math.PI, t.a); dir = -1; }
      if (t.mouse && Math.abs(d) > 0.01 && dir < 0) { d = adiff(target, t.a); dir = 1; } // Mäuse laufen nie rückwärts
      const turn = (t.mouse ? 16 : t.team === 'p' ? P_TURN : 6) * dt;
      t.a += clamp(d, -turn, turn);
      const rem = Math.abs(adiff(dir > 0 ? target : target + Math.PI, t.a));
      const f = rem < 0.3 ? 1 : Math.max(0, (Math.cos(rem) - 0.2) / 0.8);
      const inMud = this.mud.size && !flying(t) && this.mud.has(Math.floor(t.y) * W + Math.floor(t.x));
      const s = speed * Math.min(1, m) * f * dir * (inMud ? MUD_SLOW : 1) * (t.onWater ? RAFT_SLOW : 1);
      const ox = t.x, oy = t.y;
      t.x += Math.cos(t.a) * s * dt; t.y += Math.sin(t.a) * s * dt;
      this.collideWalls(t);
      const moved = Math.hypot(t.x - ox, t.y - oy);
      t.odo += moved; t.moving = moved / dt;
      if (t.mouse) { t.stepD = (t.stepD || 0) + moved; if (t.stepD > 0.32) { t.stepD = 0; t.steps = (t.steps || 0) + 1; this.events.push({ e: 'step', p: t.pIdx, n: t.steps }); } }
      t.vx = (t.x - ox) / dt; t.vy = (t.y - oy) / dt;
    }
    collideWalls(t) {
      const r = t.r || TANK_R;
      if (this.gondolas && this.gondolas.length && !flying(t)) {
        const g = this.gondolaAt(t.x, t.y);
        if (g && g.wait <= 0) { t.x = clamp(t.x, g.x + r, g.x + g.w - r); t.y = clamp(t.y, g.y + r, g.y + g.h - r); return; }
      }
      for (let it = 0; it < 2; it++) {
        const x0 = Math.floor(t.x - r), x1 = Math.floor(t.x + r), y0 = Math.floor(t.y - r), y1 = Math.floor(t.y + r);
        for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
          if (!this.blockFor(t, tx, ty)) continue;
          const cx = clamp(t.x, tx, tx + 1), cy = clamp(t.y, ty, ty + 1);
          let dx = t.x - cx, dy = t.y - cy;
          const d2 = dx * dx + dy * dy;
          if (d2 >= r * r) continue;
          if (d2 < 1e-9) {
            // Mittelpunkt in der Kachel: kürzester Weg raus
            const l = t.x - tx, rr = tx + 1 - t.x, u = t.y - ty, dn = ty + 1 - t.y;
            const mn = Math.min(l, rr, u, dn);
            if (mn === l) t.x = tx - r; else if (mn === rr) t.x = tx + 1 + r; else if (mn === u) t.y = ty - r; else t.y = ty + 1 + r;
          } else {
            const d = Math.sqrt(d2), push = r - d;
            t.x += dx / d * push; t.y += dy / d * push;
          }
        }
      }
    }
    collideTanks() {
      const ts = this.tanks;
      for (let i = 0; i < ts.length; i++) {
        const a = ts[i]; if (!a.alive) continue;
        for (let j = i + 1; j < ts.length; j++) {
          const b = ts[j]; if (!b.alive || a.T && a.T.fly || b.T && b.T.fly || a.air || b.air) continue;
          const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), min = a.r + b.r;
          if (d >= min || d < 1e-6) continue;
          const push = (min - d);
          const am = a.speed ? 1 : 0, bm = b.speed ? 1 : 0, s = am + bm || 1;
          a.x -= dx / d * push * (am / s); a.y -= dy / d * push * (am / s);
          b.x += dx / d * push * (bm / s); b.y += dy / d * push * (bm / s);
          this.collideWalls(a); this.collideWalls(b);
        }
      }
    }

    // ---------- Geschosse ----------
    stepBullet(b, dist) {
      // gibt 'bounce' | 'dead' | null zurück
      const sp = Math.hypot(b.vx, b.vy), ux = b.vx / sp, uy = b.vy / sp;
      const nx = b.x + ux * dist, ny = b.y + uy * dist;
      const sx = Math.sign(ux), sy = Math.sign(uy);
      let bx = false, by = false;
      b.hit = null;
      if (b.ghost) { b.x = nx; b.y = ny; b.dist += dist; if (!this.solidBAt(nx, ny)) b.ghost = false; return null; } // aus der Luft abgefeuert, über der Mauer
      if (sx && this.solidBAt(nx + sx * BULLET_R, b.y)) { bx = true; b.hit = [nx + sx * BULLET_R, b.y]; }
      if (sy && this.solidBAt(b.x, ny + sy * BULLET_R)) { by = true; b.hit = b.hit || [b.x, ny + sy * BULLET_R]; }
      if (!bx && !by && sx && sy && this.solidBAt(nx + sx * BULLET_R, ny + sy * BULLET_R)) { bx = by = true; b.hit = [nx + sx * BULLET_R, ny + sy * BULLET_R]; }
      b.dist += dist;
      if (bx || by) {
        if (b.b <= 0 || (b.hit && (this.breakable(Math.floor(b.hit[0]), Math.floor(b.hit[1])) || this.sticky(Math.floor(b.hit[0]), Math.floor(b.hit[1])) || (b.team === 'p' && this.cell(Math.floor(b.hit[0]), Math.floor(b.hit[1])) === 'j')))) return 'dead'; // Spielerschüsse bleiben im Käfiggitter stecken
        b.b--;
        if (bx) b.vx = -b.vx; else b.x = nx;
        if (by) b.vy = -b.vy; else b.y = ny;
        b.bounced = true;
        return 'bounce';
      }
      b.x = nx; b.y = ny;
      return null;
    }
    // Flugbahn vorausberechnen (für KI und Ziellinie)
    trace(x, y, ang, bounces, maxLen, shooterId, opts) {
      const b = { x, y, vx: Math.cos(ang), vy: Math.sin(ang), b: bounces, dist: 0 };
      const pts = [[x, y]];
      const step = 0.1;
      const tanks = opts && opts.noTanks ? [] : this.tanks;
      let hit = null;
      while (b.dist < maxLen) {
        const r = this.stepBullet(b, step);
        if (r === 'dead') { pts.push([b.x, b.y]); break; }
        if (r === 'bounce' && b.hit && this.breakable(Math.floor(b.hit[0]), Math.floor(b.hit[1]))) { pts.push([b.x, b.y]); break; }
        if (r === 'bounce') pts.push([b.x, b.y]);
        for (let i = 0; i < tanks.length; i++) {
          const t = tanks[i]; if (!t.alive) continue;
          if (t.id === shooterId && b.dist < 0.7 && !b.bounced) continue;
          const dx = t.x - b.x, dy = t.y - b.y;
          if (dx * dx + dy * dy < (t.r + BULLET_R + 0.04) ** 2) { hit = t; break; }
        }
        if (hit) break;
      }
      if (pts[pts.length - 1][0] !== b.x) pts.push([b.x, b.y]);
      return { hit, pts, len: b.dist, end: [b.x, b.y] };
    }

    kill(t, by, via) {
      if (!t.alive) return false;
      if (this.god && t.team === 'p') return false; // Testmodus: Spieler unverwundbar
      if (t.sub) return false; // abgetaucht
      if (t.guardT > 0) return false;
      if (t.shield) { t.shield = false; t.shieldHit = 1; this.events.push({ e: 'shield', x: t.x, y: t.y, p: t.pIdx }); return false; }
      if (t.T && t.T.pumps && this.tanks.some((o) => o.alive && o.T && o.T.pumpe)) { this.events.push({ e: 'clang', x: t.x, y: t.y, dome: true }); return false; } // Kraftfeld der Pumpen
      if (t.T && t.T.dome && !(t.stunT > 0) && via !== 'aval') { this.events.push({ e: 'clang', x: t.x, y: t.y, dome: true }); return false; } // Kuppel zu: nichts geht durch
      if (t.hp > 1) {
        t.hp -= via === 'mine' || via === 'barrel' || via === 'shell' ? 3 : via === 'missile' ? MISSILE_DMG : via === 'mega' ? MEGA_DMG : via === 'drill' ? (t.stunT > 0 ? 2 : 1) : 1;
        if (t.hp > 0) {
          t.hurt = 1; this.events.push({ e: 'hurt', x: t.x, y: t.y, boss: !!(t.T && t.T.boss), hp: t.hp, max: t.maxHp, p: t.pIdx });
          // Baron ruft Verstärkung, wenn er schwächer wird
          const sm = t.T && t.T.summon;
          if (sm) for (let k = 0; k < sm.length; k++) {
            if ((t.sumDone || 0) > k || t.hp > t.maxHp * (1 - (k + 1) / (sm.length + 1))) continue;
            t.sumDone = k + 1;
            if (t.T.baron) this.baronPhase(t, k + 2);
            sm[k].forEach((ty, j) => { const a = j * TAU / sm[k].length, n = this.addEnemy(ty, clamp(t.x + Math.cos(a) * 1.6, 1, W - 1), clamp(t.y + Math.sin(a) * 1.6, 1, H - 1)); n.cd = 1.2; if (!n.T.fly) this.collideWalls(n); this.enemyCount++; });
            this.events.push({ e: 'summon', x: t.x, y: t.y });
          }
          return false;
        }
      }
      t.alive = false;
      this.wrecks.push({ x: t.x, y: t.y, a: t.a, color: t.color, team: t.team, type: t.type });
      const bev = { e: 'boom', x: t.x, y: t.y, color: t.color, team: t.team, p: t.pIdx, boss: !!(t.T && t.T.boss), name: t.T && t.T.name };
      if (bev.boss && t.team === 'e' && this.opts.finale && !this.tanks.some((o) => o.alive && o.T && o.T.boss)) this.hold = true; // Siegesfeier: Tür und Sieg warten, bis der Host hold löst
      this.events.push(bev);
      if (t.T && t.T.pilot) this.events.push({ e: 'eject', x: t.x, y: t.y, pilot: t.T.pilot }); // Pilot schwebt am Fallschirm davon
      if (t.T && t.T.pumps) for (const o of this.tanks) if (o.alive && o.T && o.T.pumpe) { o.alive = false; this.events.push({ e: 'boom', x: o.x, y: o.y, color: o.color, team: 'e' }); }
      const kp = by != null ? this.ownerP.get(by) : undefined; // Schütze, auch wenn sein Panzer schon zerstört ist
      bev.kp = kp; bev.via = via;
      const killer = kp !== undefined ? { team: 'p', pIdx: kp } : by && this.tanks.find((o) => o.id === by);
      if (t.team === 'e') {
        if (killer && killer.team === 'p') {
          if (this.opts.ultimate && via !== 'ult') this.ult = Math.min(100, (this.ult || 0) + (t.T.boss ? 30 : ULT_KILL));
          const st = this.players[killer.pIdx].stats; this.players[killer.pIdx].lk++;
          st.kills++; st.byType[t.type] = (st.byType[t.type] || 0) + 1;
          if (via === 'bounce') st.bounceKills++;
          if (via === 'mine') st.mineKills++;
        } else this.otherKills++;
        if (t.T.split) { // Matrjoschka: zwei Minis springen heraus
          for (const k of [-1, 1]) {
            const n = this.addEnemy(t.T.split, t.x + Math.cos(t.a + Math.PI / 2) * 0.32 * k, t.y + Math.sin(t.a + Math.PI / 2) * 0.32 * k);
            n.cd = 0.9; n.a = n.ta = t.a + k * 0.6; this.collideWalls(n); this.enemyCount++;
          }
          this.events.push({ e: 'split', x: t.x, y: t.y, color: t.color });
        }
        if (t.T.boss) this.dropCheese(t.x, t.y, 15, 2); else this.dropCheese(t.x, t.y, t.T.noDrop ? 2 : (t.maxHp || 1) > 1 ? 7 : 5);
        // Extras fallen lassen
        if (t.T.noDrop) return true;
        const ch = t.T.boss ? 1 : t.type === 'kommandant' || t.type === 'brummer' ? 0.5 : t.type === 'phantom' ? 0.3 : 0.12;
        if (this.rand() < ch) this.dropPickup(this.rollPickup(this.rand() < 0.3), t.x, t.y);
      } else {
        const p = this.players[t.pIdx];
        p.stats.deaths++; p.hitThisLevel = true;
        p.buffs = {};
        p.down = { x: t.x, y: t.y, a: t.a }; p.reviveP = 0;
        if (this.D.respawn) p.respawnT = this.D.respawn;
        if (killer && killer.team === 'p' && killer.pIdx !== t.pIdx) this.players[killer.pIdx].stats.team++;
        this.events.push({ e: 'pdead', p: t.pIdx, by: via === 'fire' ? 'fire' : via === 'shell' ? 'shell' : via === 'barrel' ? 'barrel' : killer ? (killer.team === 'p' ? (killer.pIdx === t.pIdx ? 'self' : 'mate') : 'enemy') : 'mine' });
      }
      return true;
    }
    canHurt(b, t) {
      if (this.opts.friendlyFire) return true;
      return !(b.team === 'p' && t.team === 'p');
    }
    queueBarrel(tx, ty, owner) {
      const i = ty * W + tx;
      if (this.grid[i] === 'x' && !this.barrelQ.some((q) => q.i === i)) this.barrelQ.push({ i, tx, ty, owner, t: 0.14 });
    }
    explodeBarrel(tx, ty, owner) {
      const i = ty * W + tx; if (this.grid[i] !== 'x') return;
      this.grid[i] = '.';
      const x = tx + 0.5, y = ty + 0.5, R = BARREL_BLAST;
      this.events.push({ e: 'barrel', x, y, r: R });
      for (const t of this.tanks) if (t.alive && Math.hypot(t.x - x, t.y - y) < R + t.r * 0.4) this.kill(t, owner, 'barrel');
      for (const b of this.bullets) if (Math.hypot(b.x - x, b.y - y) < R) b.dead = true;
      const r = Math.ceil(R);
      for (let yy = ty - r; yy <= ty + r; yy++) for (let xx = tx - r; xx <= tx + r; xx++) {
        if (Math.hypot(xx - tx, yy - ty) > R + 0.2) continue;
        const k = this.cell(xx, yy), j = yy * W + xx;
        if (k === 'x') this.queueBarrel(xx, yy, owner);
        if (k === '&') this.hiveHit(xx, yy, owner);
        if (k === 'j') this.cageBlast(xx, yy, owner);
        if (k === 'w') { this.grid[j] = '.'; this.whp.delete(j); this.events.push({ e: 'wallbreak', x: xx + 0.5, y: yy + 0.5 }); }
        if (k === 't') this.fell(xx, yy, tx + 0.5, ty + 0.5);
        if (k === 'b') {
          this.grid[j] = '.'; this.crateBroken(xx + 0.5, yy + 0.5);
          const hk = this.hidden.get(j); if (hk) { this.hidden.delete(j); this.dropPickup(hk, xx + 0.5, yy + 0.5, 20); }
        }
      }
      for (const o of this.mines) if (!o.gone && Math.hypot(o.x - x, o.y - y) < R + 0.3) o.trig = 0.12;
    }
    // Zielhilfe: sichtbarer Gegner knapp neben der Zielrichtung und freie Schusslinie -> Ziel wird sanft dorthin gezogen
    assistAim(t, raw) {
      let best = null, bd = 1;
      for (const e of this.tanks) {
        if (!e.alive || e.team === t.team || (e.T && e.T.invisible) || e.sub) continue;
        const dx = e.x - t.x, dy = e.y - t.y, dist = Math.hypot(dx, dy);
        if (dist < 1.2) continue;
        const a = Math.atan2(dy, dx), d = Math.abs(adiff(a, raw)), cone = clamp(1.1 / dist, 0.06, 0.13);
        if (d < cone && d / cone < bd) { bd = d / cone; best = { e, a, dist }; }
      }
      if (!best) return raw;
      const br = BARREL * (t.r / TANK_R), sx = t.x + Math.cos(best.a) * br, sy = t.y + Math.sin(best.a) * br;
      if (this.solidBAt(sx, sy)) return raw;
      const tr = this.trace(sx, sy, best.a, 0, best.dist + 1, t.id);
      if (tr.hit !== best.e) return raw;
      return raw + adiff(best.a, raw) * ASSIST_PULL;
    }
    explodeMine(m) {
      if (m.gone) return;
      m.gone = true;
      this.events.push({ e: 'blast', x: m.x, y: m.y, r: MINE_BLAST });
      for (const t of this.tanks) {
        if (t.alive && Math.hypot(t.x - m.x, t.y - m.y) < MINE_BLAST + t.r * 0.4) {
          const own = this.tanks.find((o) => o.id === m.owner);
          if (!this.opts.friendlyFire && t.team === 'p' && own && own.team === 'p') continue;
          if (m.bomb && flying(t)) continue; // eigene Bomben treffen nur den Boden
          this.kill(t, m.owner, 'mine');
        }
      }
      for (const b of this.bullets) if (Math.hypot(b.x - m.x, b.y - m.y) < MINE_BLAST) b.dead = true;
      const r = Math.ceil(MINE_BLAST);
      for (let ty = Math.floor(m.y) - r; ty <= Math.floor(m.y) + r; ty++) for (let tx = Math.floor(m.x) - r; tx <= Math.floor(m.x) + r; tx++) {
        if (this.cell(tx, ty) === 'x' && Math.hypot(tx + 0.5 - m.x, ty + 0.5 - m.y) < MINE_BLAST + 0.35) this.queueBarrel(tx, ty, m.owner);
        if (this.cell(tx, ty) === '&' && Math.hypot(tx + 0.5 - m.x, ty + 0.5 - m.y) < MINE_BLAST + 0.35) this.hiveHit(tx, ty, m.owner);
        if (this.cell(tx, ty) === 'j' && Math.hypot(tx + 0.5 - m.x, ty + 0.5 - m.y) < MINE_BLAST + 0.35) this.cageBlast(tx, ty, m.owner);
        if (this.cell(tx, ty) === 't' && Math.hypot(tx + 0.5 - m.x, ty + 0.5 - m.y) < MINE_BLAST + 0.35) this.fell(tx, ty, m.x, m.y);
        if (this.cell(tx, ty) === 'w' && Math.hypot(tx + 0.5 - m.x, ty + 0.5 - m.y) < MINE_BLAST + 0.35) { this.grid[ty * W + tx] = '.'; this.events.push({ e: 'wallbreak', x: tx + 0.5, y: ty + 0.5 }); }
        if (this.cell(tx, ty) === 'b' && Math.hypot(tx + 0.5 - m.x, ty + 0.5 - m.y) < MINE_BLAST + 0.35) {
          this.grid[ty * W + tx] = '.';
          this.crateBroken(tx + 0.5, ty + 0.5);
          const hk = this.hidden.get(ty * W + tx);
          if (hk) { this.hidden.delete(ty * W + tx); this.dropPickup(hk, tx + 0.5, ty + 0.5, 20); }
        }
      }
      for (const o of this.mines) if (!o.gone && Math.hypot(o.x - m.x, o.y - m.y) < MINE_BLAST + 0.3) { o.trig = 0.12; }
    }

    // ---------- Hauptschleife ----------
    update(dt) {
      W = this.W; H = this.H;
      if (this.state === 'doom') { this.endT += dt; this.time += dt; return; }
      if (this.ultRun && this.updateUlt(dt)) return; // Mausfreunde: kurze Pause, alles steht
      if (this.state === 'won' || this.state === 'lost') { this.endT += dt; this.updateBullets(dt); this.updateMissiles(dt); this.players.forEach((p) => { p.charging = false; p.charge = 0; }); this.time += dt; return; }
      this.time += dt;
      for (const t of this.tanks) { if (t.beeT > 0) t.beeT = Math.max(0, t.beeT - dt); if (t.beeNo > 0) t.beeNo -= dt; }
      // Spieler
      for (const p of this.players) {
        const t = p.tank;
        for (const k in p.buffs) { if (p.buffs[k] > 0) { p.buffs[k] -= dt; if (p.buffs[k] <= 0) { delete p.buffs[k]; this.applyMods(p); this.events.push({ e: 'buffend', p: p.idx, kind: k }); } } }
        if ((!t || !t.alive) && p.charging) { p.charging = false; p.charge = 0; }
        if (p.mortOn) { if (!t || !t.alive) { p.mortOn = false; p.mortT = 0; } else p.mortT += dt; }
        if (t && t.shieldHit) t.shieldHit = Math.max(0, t.shieldHit - dt * 2);
        if (t && t.guardT > 0) { t.guardT -= dt; if (t.guardT <= 0) { t.guardT = 0; this.events.push({ e: 'guardend', p: p.idx }); } }
        if (p.burst) { if (!t || !t.alive) p.burst = null; else { p.burst.t -= dt; while (p.burst && p.burst.t <= 0) { this.mgRound(t, p, p.burst.n); p.burst.n--; p.burst.t += 0.065; if (p.burst.n <= 0) p.burst = null; } } }
        if (t && t.alive) {
          t.cd = Math.max(0, t.cd - dt);
          if (t.revealT > 0) t.revealT -= dt;
          t.camo = !this.mice && this.grass.size > 0 && this.grass.has(Math.floor(t.y) * W + Math.floor(t.x)) && !(t.revealT > 0);
          t.onWater = this.raft && !t.heli && this.cell(Math.floor(t.x), Math.floor(t.y)) === '~';
          this.drive(t, p.input.mx, p.input.my, t.speed * (p.charging ? 0.45 : p.mortOn ? 0.6 : 1) * (p.boostT > 0 ? BOOST_K : 1), dt);
          if (t.onWater && (this.current[0] || this.current[1])) { t.x += this.current[0] * dt; t.y += this.current[1] * dt; this.collideWalls(t); t.drift = 1; } else t.drift = 0; // Strömung
          // Turm dreht weich zur (unterstützten) Zielrichtung
          const tgt = this.assistAim(t, p.aim), d = adiff(tgt, t.ta), mx = AIM_MAX * dt;
          t.ta += clamp(d * (1 - Math.exp(-dt * AIM_K)), -mx, mx);
          if (p.charging) { p.charge += dt / MISSILE_CHARGE; if (p.charge >= 1) this.launchMissile(p); }
        } else if (p.respawnT > 0) {
          p.respawnT -= dt;
          if (p.respawnT <= 0 && this.players.some((o) => o.tank && o.tank.alive)) {
            const s = this.spawns[p.idx];
            const free = !this.tanks.some((o) => o.alive && Math.hypot(o.x - s.x, o.y - s.y) < 1.2);
            if (free) { this.spawnPlayer(p.idx); p.down = null; this.events.push({ e: 'respawn', p: p.idx }); } else p.respawnT = 0.5;
          }
        }
        // Wiederbeleben: Partner steht neben dem Wrack
        if ((!t || !t.alive) && p.down) {
          const helper = this.players.find((o) => o !== p && o.tank && o.tank.alive && Math.hypot(o.tank.x - p.down.x, o.tank.y - p.down.y) < REVIVE_R);
          if (helper) {
            p.reviveP += dt / helper.mods.revive; p.reviver = helper.idx;
            if (p.reviveP >= 1) {
              const nt = this.spawnPlayer(p.idx, p.down);
              nt.shield = false; nt.spawnFx = 1;
              p.down = null; p.reviveP = 0; p.respawnT = 0;
              helper.stats.revives++;
              this.events.push({ e: 'revive', p: p.idx, by: helper.idx, x: nt.x, y: nt.y });
            }
          } else p.reviveP = Math.max(0, p.reviveP - dt * 0.6);
        }
        if (t && t.spawnFx) t.spawnFx = Math.max(0, t.spawnFx - dt);
      }
      for (const o of this.blasts) o.t += dt;
      this.blasts = this.blasts.filter((o) => !o.used && o.t < o.life);
      // Extras einsammeln
      for (const k of this.pickups) {
        k.t += dt;
        if (k.t > k.life) { k.gone = true; continue; }
        for (const p of this.players) {
          const t = p.tank; if (!t || !t.alive || k.gone) continue;
          if (Math.hypot(t.x - k.x, t.y - k.y) < PICK_R) {
            k.gone = true; p.stats.pickups++;
            let full = false;
            if (k.kind === 'guard') { full = p.guards >= GUARD_MAX; p.guards = Math.min(GUARD_MAX, p.guards + 1); }
            else if (k.kind === 'missile') { full = p.missiles >= MISSILE_MAX; p.missiles = Math.min(MISSILE_MAX, p.missiles + 1); }
            else if (k.kind !== 'life') { p.buffs[k.kind] = BUFF_TIME; this.applyMods(p); }
            this.events.push({ e: 'pickup', p: p.idx, kind: k.kind, x: k.x, y: k.y, full });
          }
        }
      }
      this.pickups = this.pickups.filter((k) => !k.gone);
      this.updateCheese(dt);
      if (this.buoys.length) this.updateBuoys(dt);
      if (this.deer) this.updateDeer(dt);
      if (this.secret) this.updateSecret(dt);
      if (this.cover.size) this.updateCover(dt);
      // Gegner
      for (const t of this.tanks) if (t.alive && t.team === 'e') {
        if (t.stunT > 0) { t.stunT -= dt; t.moving = 0; if (t.T.shade) t.lit = this.litAt(t.x, t.y, true); continue; } // vom EMP betäubt
        if (t.beeT > 0) { t.moving = 0; continue; } // Bienen: kein Fahren, kein Schießen
        if (t.T.fly) this.aiFly(t, dt); else if (t.T.guard) this.aiGuard(t, dt); else if (t.T.swim) this.aiSwim(t, dt); else if (t.T.shade) this.aiShade(t, dt); else if (t.T.owl) this.aiOwl(t, dt); else if (t.T.boat) this.aiBoat(t, dt); else { if (t.T.hunter) this.aiHunter(t, dt); this.ai(t, dt); }
      }
      this.updateShells(dt);
      this.updatePools(dt);
      for (const q of this.clusterQ) { q.t -= dt; if (q.t <= 0) { this.events.push({ e: 'blast', x: q.x, y: q.y, r: 1.15, small: true }); this.areaBlast(q.x, q.y, 1.15, q.owner, 'missile'); } }
      this.clusterQ = this.clusterQ.filter((q) => q.t > 0);
      this.updatePuzzles(dt);
      this.updateDrills(dt);
      if (this.aval) this.updateAval(dt);
      if (this.gondolas.length) this.updateGondolas(dt);
      if (this.blaze && this.time > this.blaze.start) {
        if (!this.blaze.on) { this.blaze.on = true; this.events.push({ e: 'fire' }); }
        this.blaze.x = Math.min(W + 1, this.blaze.x + this.blaze.speed * dt);
        for (const t of this.tanks) if (t.alive && !flying(t) && t.x < this.blaze.x - 0.15) this.kill(t, null, 'fire');
        for (const b of this.bullets) if (b.x < this.blaze.x - 0.3) b.dead = true;
        const fx = Math.floor(this.blaze.x - 0.5);
        if (fx >= 0 && fx < W) for (let y = 0; y < H; y++) { const k = this.grid[y * W + fx]; if (k === 'w' || k === 'b') { this.grid[y * W + fx] = '.'; this.events.push({ e: 'wallbreak', x: fx + 0.5, y: y + 0.5, burn: true }); } if (k === 't') this.fell(fx, y, fx - 0.5, y + 0.5, true); if (k === 'x') this.queueBarrel(fx, y, null); }
      }
      if (this.doom) this.updateDoom(dt);
      if (this.state === 'doom') return;
      for (const t of this.tanks) if (t.recoil) t.recoil = Math.max(0, t.recoil - dt * 6);
      for (const t of this.tanks) if (t.hurt) t.hurt = Math.max(0, t.hurt - dt * 4);
      this.collideTanks();
      this.updateBullets(dt);
      this.updateMissiles(dt);
      for (const q of this.barrelQ) { q.t -= dt; if (q.t <= 0) this.explodeBarrel(q.tx, q.ty, q.owner); }
      this.barrelQ = this.barrelQ.filter((q) => q.t > 0);
      this.updateMines(dt);
      this.tanks = this.tanks.filter((t) => t.alive);
      // Ende?
      const enemies = this.tanks.some((t) => t.alive && t.team === 'e');
      const players = this.players.some((p) => p.tank && p.tank.alive) || this.players.some((p) => p.respawnT > 0 && this.players.some((o) => o.tank && o.tank.alive));
      const live = this.players.filter((p) => p.tank && p.tank.alive).map((p) => p.tank);
      let won = false;
      if (this.mode === 'goal') won = live.length > 0 && live.every((t) => this.inCells(t, this.goal)) && !this.players.some((p) => p.respawnT > 0);
      else if (this.mode === 'exit') {
        if (!enemies && this.solvedAll && !this.doorsOpen && !this.doom && !this.hold) this.openDoors();
        won = this.doorsOpen && live.some((t) => this.grid[Math.floor(t.y) * W + Math.floor(t.x)] === 'O');
      } else won = !enemies;
      if (this.caught) { this.state = 'lost'; return; }
      if (won && !this.hold) { this.state = 'won'; this.events.push({ e: 'won' }); } // hold: Die Siegesfeier nach einem Boss läuft noch, Tür und Sieg warten
      else if (!players) { this.state = 'lost'; this.events.push({ e: 'lost' }); }
    }
    updateBullets(dt) {
      for (const b of this.bullets) {
        if (b.dead) continue;
        b.age += dt;
        const sp = Math.hypot(b.vx, b.vy);
        let left = sp * dt;
        while (left > 0 && !b.dead) {
          const st = Math.min(0.05, left); left -= st;
          const r = this.stepBullet(b, st);
          if (r === 'dead') { b.dead = true; if (!(b.hit && this.hitWall(b.hit[0], b.hit[1], b.owner))) this.events.push({ e: 'fizzle', x: b.x, y: b.y, wall: true }); break; }
          if (r === 'bounce') this.events.push({ e: 'bounce', x: b.x, y: b.y });
          // Abwehrschild: fremde Schüsse prallen am Schild ab und gehören danach dem Schildträger
          for (const t of this.tanks) {
            if (!t.alive || !(t.guardT > 0) || t.id === b.owner) continue;
            const dx = b.x - t.x, dy = b.y - t.y, d = Math.hypot(dx, dy);
            if (d >= GUARD_R + BULLET_R || d < 1e-6) continue;
            const nx = dx / d, ny = dy / d, vn = b.vx * nx + b.vy * ny;
            if (vn >= 0) continue;
            b.vx -= 2 * vn * nx; b.vy -= 2 * vn * ny;
            b.x = t.x + nx * (GUARD_R + BULLET_R + 0.01); b.y = t.y + ny * (GUARD_R + BULLET_R + 0.01);
            b.owner = t.id; b.team = t.team; b.color = t.color; b.rocket = false; b.bounced = true; b.b = Math.max(b.b, 1); b.dist = 0;
            const p = this.players[t.pIdx]; if (p) p.stats.deflects = (p.stats.deflects || 0) + 1;
            this.events.push({ e: 'deflect', x: b.x, y: b.y, p: t.pIdx });
          }
          // Panzer
          for (const t of this.tanks) {
            if (!t.alive || t.sub) continue;
            if (t.id === b.owner && b.dist < 0.7 && !b.bounced) continue;
            if ((t.x - b.x) ** 2 + (t.y - b.y) ** 2 < (t.r + BULLET_R) ** 2) {
              if (!this.canHurt(b, t)) continue;
              if (t.T && (t.T.front || t.T.baron) && b.team !== t.team && !(t.stunT > 0)) { // Schild vorne: Schuss prallt ab
                const dx = b.x - t.x, dy = b.y - t.y, d = Math.hypot(dx, dy) || 1;
                if (Math.abs(adiff(Math.atan2(dy, dx), t.ta)) < (t.T.baron ? 0.8 : FRONT_ARC)) {
                  const nx = dx / d, ny = dy / d, vn = b.vx * nx + b.vy * ny;
                  if (vn < 0) { b.vx -= 2 * vn * nx; b.vy -= 2 * vn * ny; }
                  b.x = t.x + nx * (t.r + BULLET_R + 0.02); b.y = t.y + ny * (t.r + BULLET_R + 0.02); b.bounced = true;
                  this.events.push({ e: 'clang', x: b.x, y: b.y });
                  continue;
                }
              }
              b.dead = true;
              if (b.mg) { // MG-Kugel: erst die dritte zählt als Treffer
                if (this.time - (t.mgT || 0) > 1.4) t.mgAcc = 0;
                t.mgT = this.time; t.mgAcc = (t.mgAcc || 0) + 1;
                if (t.mgAcc < 3) { t.hurt = Math.max(t.hurt || 0, 0.35); this.events.push({ e: 'mghit', x: b.x, y: b.y }); break; }
                t.mgAcc = 0;
              }
              this.kill(t, b.owner, b.bounced ? 'bounce' : 'bullet'); break;
            }
          }
          if (b.dead) break;
          // Minen
          for (const m of this.mines) {
            if (!m.gone && (m.x - b.x) ** 2 + (m.y - b.y) ** 2 < (MINE_R + BULLET_R) ** 2) { b.dead = true; this.explodeMine(m); break; }
          }
        }
      }
      // Geschoss gegen Geschoss
      const bs = this.bullets;
      for (let i = 0; i < bs.length; i++) {
        const a = bs[i]; if (a.dead) continue;
        for (let j = i + 1; j < bs.length; j++) {
          const c = bs[j]; if (c.dead) continue;
          if ((a.x - c.x) ** 2 + (a.y - c.y) ** 2 < (BULLET_R * 2 + 0.07) ** 2) {
            a.dead = c.dead = true;
            this.events.push({ e: 'clash', x: (a.x + c.x) / 2, y: (a.y + c.y) / 2 });
            break;
          }
        }
      }
      this.bullets = bs.filter((b) => !b.dead);
    }
    updateMines(dt) {
      for (const m of this.mines) {
        if (m.gone) continue;
        m.t += dt;
        if (m.trig >= 0) { m.trig -= dt; if (m.trig <= 0) this.explodeMine(m); continue; }
        if (m.t >= MINE_FUSE) { this.explodeMine(m); continue; }
        if (m.t > MINE_ARM) {
          for (const t of this.tanks) {
            if (t.alive && t.team !== m.team && !flying(t) && Math.hypot(t.x - m.x, t.y - m.y) < MINE_TRIGGER + t.r) { m.trig = 0.18; this.events.push({ e: 'armed', x: m.x, y: m.y }); break; }
          }
        }
      }
      this.mines = this.mines.filter((m) => !m.gone);
    }

    // ---------- Bomben (Bogenwurf) und EMP ----------
    lob(owner, x0, y0, x, y, flight, kind, r) {
      x = clamp(x, 0.4, W - 0.4); y = clamp(y, 0.4, H - 0.4);
      const o = this.tanks.find((t) => t.id === owner);
      this.shells.push({ id: this.nid++, x0, y0, x, y, t: 0, T: flight, owner, kind: kind || 'bomb', r: r || SHELL_R, team: o ? o.team : 'e' });
      this.events.push({ e: kind === 'emp' ? 'empthrow' : 'lob', x: x0, y: y0, drop: flight < 1, mortar: kind === 'mortar', T: flight });
    }
    // Baron Krawall, Endkampf in drei Runden: ab Runde 2 hinterlassen seine Bomben brennende Ölpfützen,
    // in Runde 3 wird er schneller und seine Wut zersprengt die Felsen. Befreite Tiere bringen dazu Hilfe.
    baronPhase(t, n) {
      t.phase = n; this.events.push({ e: 'bossphase', n, x: t.x, y: t.y });
      if (n >= 2) t.oil = true;
      if (n >= 3 && !t.rageOn) {
        t.rageOn = true; t.speed *= 1.3;
        for (let i = 0; i < this.grid.length; i++) if (this.grid[i] === 'R') { this.grid[i] = '.'; this.whp.delete(i); this.events.push({ e: 'rockbreak', x: (i % W) + 0.5, y: Math.floor(i / W) + 0.5, rock: true }); }
      }
      const hs = this.helpers, take = n >= 3 ? hs.length : Math.ceil(hs.length / 2);
      const picks = ['guard', 'missile', 'rapid', 'life', 'turbo', 'guard'];
      const alive = this.players.map((p) => p.tank).filter((q) => q && q.alive);
      for (let k = 0; k < take && alive.length; k++) {
        const kind = hs.shift(), pl = alive[k % alive.length];
        let x = pl.x, y = pl.y;
        for (let n2 = 0; n2 < 14; n2++) {
          const a = this.r(0, TAU), d = this.r(1.4, 2.4), cx = pl.x + Math.cos(a) * d, cy = pl.y + Math.sin(a) * d;
          if (this.cell(Math.floor(cx), Math.floor(cy)) !== '.' || this.pools.some((q) => Math.hypot(q.x - cx, q.y - cy) < q.r + 0.4) || this.helps.some((h) => Math.hypot(h.x - cx, h.y - cy) < 1)) continue;
          x = cx; y = cy; break;
        }
        const T = 1.5 + k * 0.6, pick = picks[this.helpN++ % picks.length];
        this.helps.push({ kind, x, y, t: 0, T, pick, done: false });
        this.events.push({ e: 'helper', kind, x, y, T, pick });
      }
    }
    updatePools(dt) {
      for (const h of this.helps) { h.t += dt; if (!h.done && h.t >= h.T) { h.done = true; this.dropPickup(h.pick, h.x, h.y, 25); } }
      if (this.helps.length) this.helps = this.helps.filter((h) => h.t < h.T + 3);
      if (!this.pools.length) return;
      for (const q of this.pools) q.t += dt;
      this.pools = this.pools.filter((q) => q.t < q.life);
      for (const p of this.players) {
        const t = p.tank; if (!t || !t.alive || flying(t)) continue;
        const hot = this.pools.some((q) => q.t > OIL_ARM && q.t < q.life - 0.4 && Math.hypot(t.x - q.x, t.y - q.y) < q.r * 0.8);
        if (!hot) { t.burnT = Math.max(0, (t.burnT || 0) - dt * 2); continue; }
        t.burnT = (t.burnT || 0) + dt;
        if (t.burnT > OIL_BURN) { t.burnT = 0; this.kill(t, null, 'fire'); }
      }
    }
    updateShells(dt) {
      for (const s of this.shells) { s.t += dt; if (s.t >= s.T && !s.gone) { s.gone = true; this.explodeShell(s); } }
      this.shells = this.shells.filter((s) => !s.gone);
    }
    explodeShell(s) {
      const { x, y, r } = s;
      if (s.kind === 'emp') {
        this.events.push({ e: 'emp', x, y, r });
        let stunned = 0, sws = 0;
        for (const t of this.tanks) {
          if (!t.alive || t.team !== 'e' || Math.hypot(t.x - x, t.y - y) > r + t.r * 0.5) continue;
          if (t.T.fly) { this.kill(t, s.owner, 'emp'); continue; } // Propeller stürzen ab
          if (t.sub) { t.sub = false; t.ai.upT = 0.5; this.events.push({ e: 'splash', x: t.x, y: t.y, up: true }); } // EMP holt Kröten hoch
          t.stunT = t.T.boss ? 5 : 4; t.ai.burst = 0; stunned++;
          this.events.push({ e: 'stun', x: t.x, y: t.y, boss: !!t.T.boss });
        }
        for (const sw of this.switches) if (Math.hypot(sw.x - x, sw.y - y) < r + 0.6) { if (!(sw.on > 0)) this.events.push({ e: 'switch', x: sw.x, y: sw.y }); sw.on = 7; sws++; }
        if (sws && !stunned) { const pl = this.players.find((q) => q.tank && q.tank.id === s.owner); if (pl) pl.empCd = Math.min(pl.empCd, EMP_CD_SWITCH); } // nur Schalter getroffen (Rätsel, kein Kampf): schnell wieder bereit
        for (const b of this.bullets) if (b.team === 'e' && Math.hypot(b.x - x, b.y - y) < r) b.dead = true;
        return;
      }
      if (s.kind === 'net') { const d = this.deer; if (d && d.st !== 'happy' && Math.hypot(d.x - x, d.y - y) < NET_R) { d.st = 'net'; d.net = NET_HP; d.t = 0; this.events.push({ e: 'netted', x: d.x, y: d.y }); } else this.events.push({ e: 'netmiss', x, y }); return; }
      this.events.push({ e: 'shellboom', x, y, r, big: s.kind === 'mortar' });
      if (s.kind === 'oil') { this.pools.push({ id: this.nid++, x, y, r: OIL_R, t: 0, life: OIL_T }); this.events.push({ e: 'oilfire', x, y, r: OIL_R }); }
      for (const t of this.tanks) if (t.alive && !flying(t) && Math.hypot(t.x - x, t.y - y) < r + t.r * 0.4 && (t.team === 'p' || s.team === 'p')) this.kill(t, s.owner, 'shell');
      const rr = Math.ceil(r);
      for (let ty = Math.floor(y) - rr; ty <= Math.floor(y) + rr; ty++) for (let tx = Math.floor(x) - rr; tx <= Math.floor(x) + rr; tx++) {
        if (Math.hypot(tx + 0.5 - x, ty + 0.5 - y) >= r + 0.3) continue;
        const k = this.cell(tx, ty);
        if (k === 'w') { this.grid[ty * W + tx] = '.'; this.whp.delete(ty * W + tx); this.events.push({ e: 'wallbreak', x: tx + 0.5, y: ty + 0.5 }); }
        if (k === 't') this.fell(tx, ty, x, y);
        if (k === 'x') this.queueBarrel(tx, ty, s.owner);
        if (k === '&') this.hiveHit(tx, ty, s.owner);
        if (k === 'j') this.cageBlast(tx, ty, s.owner);
      }
      for (const o of this.mines) if (!o.gone && Math.hypot(o.x - x, o.y - y) < r + 0.3) o.trig = 0.12;
    }
    // ---------- Fähigkeiten im Story-Modus: EMP-Granate und Bohrer ----------
    useAbility(i, kind) {
      const p = this.players[i]; if (!p || this.state !== 'play') return false;
      const t = p.tank; if (!t || !t.alive || !(p.abilities || []).includes(kind)) return false;
      if (kind === 'emp') {
        if (p.empCd > 0) { this.events.push({ e: 'empty', p: i }); return false; }
        p.empCd = EMP_CD - 3 * (p.spec || 0); // starke Fähigkeit: lange Pause (Yannik 17.12.), der Ausbau verkürzt sie
        const d = 4.2, tx = t.x + Math.cos(t.ta) * d, ty = t.y + Math.sin(t.ta) * d;
        this.lob(t.id, t.x, t.y, tx, ty, 0.7, 'emp', 1.7 + 0.4 * (p.spec || 0));
        return true;
      }
      return false;
    }
    setDrill(i, on) {
      const p = this.players[i]; if (!p) return;
      const ok = on && (p.abilities || []).includes('drill') && p.tank && p.tank.alive && this.state === 'play';
      if (ok && !p.drill) { p.drill = true; p.drillT = 0; this.events.push({ e: 'drillon', p: i }); }
      if (!ok && p.drill) { p.drill = false; this.events.push({ e: 'drilloff', p: i }); }
    }
    updateDrills(dt) {
      for (const p of this.players) {
        if (p.empCd > 0) p.empCd = Math.max(0, p.empCd - dt);
        if (p.boostT > 0) p.boostT = Math.max(0, p.boostT - dt);
        const t = p.tank;
        if (!p.drill) continue;
        if (!t || !t.alive) { p.drill = false; continue; }
        p.drillT -= dt; t.drillSpin = (t.drillSpin || 0) + dt * 30;
        if (p.drillT > 0) continue;
        p.drillT = 0.3 - 0.06 * (p.spec || 0);
        const fx = t.x + Math.cos(t.a) * (t.r + 0.32), fy = t.y + Math.sin(t.a) * (t.r + 0.32);
        // Fels, Zaun, Kiste vor dem Bohrer
        const tx = Math.floor(fx), ty = Math.floor(fy), k = this.cell(tx, ty);
        if (k === 'R' || k === 'w') { this.grid[ty * W + tx] = '.'; this.whp.delete(ty * W + tx); this.events.push({ e: 'rockbreak', x: tx + 0.5, y: ty + 0.5, rock: k === 'R' }); }
        else if (k === 't') this.fell(tx, ty, t.x, t.y);
        else if (k === 'b' || k === 'j') this.hitWall(tx + 0.5, ty + 0.5, t.id);
        for (const e of this.tanks) {
          if (!e.alive || e.team !== 'e' || (e.T.fly)) continue;
          if (Math.hypot(e.x - fx, e.y - fy) > e.r + 0.25) continue;
          if (e.T.baron) { // nur von hinten (Rückenklappe), betäubt richtig wirksam
            const behind = Math.abs(adiff(Math.atan2(t.y - e.y, t.x - e.x), e.ta)) > 1.9;
            if (!behind) { this.events.push({ e: 'clang', x: fx, y: fy }); continue; }
          }
          this.events.push({ e: 'drillhit', x: fx, y: fy });
          this.kill(e, t.id, 'drill');
        }
      }
    }
    // ---------- Rätsel ----------
    toneHit(i) {
      const n = this.tones.get(i); if (n === undefined) return;
      const pz = this.puzzles.find((q) => q.kind === 'tones'); if (!pz) return;
      const x = (i % W) + 0.5, y = ((i / W) | 0) + 0.5;
      this.events.push({ e: 'tone', note: n, x, y });
      this.toneFx.push({ i, t: 0.5, ok: true });
      if (pz.solved || pz.demo >= 0) return;
      pz.idle = 0;
      if (pz.seq[pz.pos] === n) {
        pz.pos++;
        if (pz.pos >= pz.seq.length) { pz.solved = true; this.events.push({ e: 'solved', x, y }); this.checkSolved(); }
      } else { pz.pos = 0; pz.demoT = 1.4; this.events.push({ e: 'wrong', x, y }); this.toneFx[this.toneFx.length - 1].ok = false; }
    }
    // Wer über Wiese oder Beet fährt, walzt es platt: Darunter kommt zum Vorschein, was versteckt war
    updateCover(dt) {
      for (const t of this.tanks) {
        if (!t.alive || flying(t) || t.sub) continue;
        for (const [ox, oy] of [[0, 0], [0.26, 0.26], [-0.26, 0.26], [0.26, -0.26], [-0.26, -0.26]]) {
          const x = Math.floor(t.x + ox), y = Math.floor(t.y + oy), i = y * W + x, cv = this.cover.get(i);
          if (cv && !cv.gone) { cv.gone = true; this.events.push({ e: 'uncover', x: x + 0.5, y: y + 0.5, kind: cv.kind, plate: this.plates.includes(i), byP: t.team === 'p' }); }
        }
      }
      // Sind alle Gegner weg und eine Platte liegt noch versteckt, blitzt es dort ab und zu verräterisch
      const hidden = this.plates.filter((i) => { const cv = this.cover.get(i); return cv && !cv.gone; });
      if (hidden.length && !this.tanks.some((t) => t.alive && t.team === 'e')) {
        this.coverHintT += dt;
        if (this.coverHintT > 9) { this.coverHintT = 3; for (const i of hidden) this.events.push({ e: 'coverhint', x: (i % W) + 0.5, y: ((i / W) | 0) + 0.5 }); }
      }
    }
    checkSolved() {
      if (this.puzzles.every((q) => q.solved) && !this.solvedAll) {
        this.solvedAll = true;
        for (const i of this.gates) this.grid[i] = '.';
        if (this.gates.length) this.events.push({ e: 'gate', x: (this.gates[0] % W) + 0.5, y: ((this.gates[0] / W) | 0) + 0.5 });
      }
    }
    updatePuzzles(dt) {
      for (const f of this.toneFx) f.t -= dt;
      this.toneFx = this.toneFx.filter((f) => f.t > 0);
      for (const sw of this.switches) if (sw.on > 0 && !this.solvedAll) sw.on -= dt;
      for (const pz of this.puzzles) {
        if (pz.solved) continue;
        if (pz.kind === 'tones') {
          pz.idle += dt;
          if (pz.demo < 0 && pz.idle > 16 && pz.pos === 0) { pz.demoT = 0.01; pz.idle = 0; }
          if (pz.demoT > 0) { pz.demoT -= dt; if (pz.demoT <= 0) { pz.demo = 0; pz.demoStep = 0; } }
          if (pz.demo >= 0) {
            pz.demoStep -= dt;
            if (pz.demoStep <= 0) {
              if (pz.demo >= pz.seq.length) { pz.demo = -1; pz.idle = 0; continue; }
              const n = pz.seq[pz.demo++];
              for (const [i, v] of this.tones) if (v === n) { this.toneFx.push({ i, t: 0.55, ok: true, demo: true }); this.events.push({ e: 'tone', note: n, x: (i % W) + 0.5, y: ((i / W) | 0) + 0.5, demo: true }); }
              pz.demoStep = 0.7;
            }
          }
        } else if (pz.kind === 'plates') {
          const live = this.players.filter((p) => p.tank && p.tank.alive).map((p) => p.tank);
          const need = Math.min(this.plates.length, live.length);
          const on = this.plates.filter((i) => live.some((t) => Math.floor(t.x) === i % W && Math.floor(t.y) === ((i / W) | 0))).length;
          pz.on = on;
          if (need > 0 && on >= need) { pz.hold += dt; if (pz.hold > 0.6) { pz.solved = true; this.events.push({ e: 'solved', x: live[0].x, y: live[0].y }); this.checkSolved(); } }
          else pz.hold = 0;
        } else if (pz.kind === 'lamps') {
          if (this.lanterns.every((l) => l.lit)) { pz.solved = true; this.events.push({ e: 'solved', x: this.lanterns[0].x, y: this.lanterns[0].y }); this.checkSolved(); }
        } else if (pz.kind === 'switches') {
          if (this.switches.every((sw) => sw.on > 0)) { pz.solved = true; this.events.push({ e: 'solved', x: this.switches[0].x, y: this.switches[0].y }); this.checkSolved(); }
        }
      }
    }
    // ---------- Flieger ----------
    aiFly(t, dt) {
      const ai = t.ai, D = this.D;
      const pl = this.nearestPlayer(t);
      if (!ai.wp || Math.hypot(ai.wp[0] - t.x, ai.wp[1] - t.y) < 1.2 || (ai.wpT -= dt) < 0) {
        ai.wpT = this.r(3, 6);
        ai.wp = pl && this.rand() < 0.6 ? [clamp(pl.x + this.r(-2, 2), 1, W - 1), clamp(pl.y + this.r(-2, 2), 1, H - 1)] : [this.r(1.5, W - 1.5), this.r(1.5, H - 1.5)];
      }
      const want = Math.atan2(ai.wp[1] - t.y, ai.wp[0] - t.x);
      t.a += clamp(adiff(want, t.a), -1.7 * dt, 1.7 * dt); t.ta = t.a;
      const sp = t.speed;
      t.x = clamp(t.x + Math.cos(t.a) * sp * dt, 0.4, W - 0.4); t.y = clamp(t.y + Math.sin(t.a) * sp * dt, 0.4, H - 0.4);
      t.moving = sp; t.vx = Math.cos(t.a) * sp; t.vy = Math.sin(t.a) * sp; t.odo += sp * dt;
      t.cd -= dt;
      if (t.cd <= 0 && pl) {
        const fx = t.x + Math.cos(t.a) * 1.3, fy = t.y + Math.sin(t.a) * 1.3;
        if (Math.hypot(pl.x - fx, pl.y - fy) < 2.2) { this.lob(t.id, t.x, t.y, fx, fy, 0.9, 'bomb', 0.85); t.cd = this.r(t.T.cd[0], t.T.cd[1]) * D.cd; }
      }
    }

    // ---------- KI ----------
    // Tarnung: Im Schilf sehen Gegner einen Panzer erst, wenn er schießt oder sie ganz nah sind
    visiblePlayers(from) { return this.players.map((p) => p.tank).filter((t) => t && t.alive && !(t.camo && (!from || Math.hypot(t.x - from.x, t.y - from.y) > CAMO_NEAR))); }
    // Schnappkröte: taucht ab, schwimmt unter Wasser zu einer neuen Stelle, taucht auf, schießt, taucht wieder ab
    aiSwim(t, dt) {
      const ai = t.ai;
      if (ai.subT === undefined) { ai.subT = this.r(1.2, 3); t.sub = true; }
      t.cd -= dt;
      if (t.sub) {
        ai.subT -= dt; t.moving = 0;
        if (ai.subT <= 0) {
          const pl = this.nearestPlayer(t), cands = [];
          for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
            if (this.grid[y * W + x] !== '~') continue;
            const d = Math.hypot(x + 0.5 - t.x, y + 0.5 - t.y); if (d > 6) continue;
            if (this.tanks.some((o) => o !== t && o.alive && o.T && o.T.swim && Math.hypot(o.x - x - 0.5, o.y - y - 0.5) < 1.5)) continue;
            cands.push([x + 0.5, y + 0.5, pl ? Math.hypot(pl.x - x - 0.5, pl.y - y - 0.5) : 0]);
          }
          if (cands.length) { cands.sort((a, b) => a[2] - b[2]); const k = cands[Math.floor(this.rand() * Math.min(4, cands.length))]; t.x = k[0]; t.y = k[1]; }
          t.sub = false; ai.upT = this.r(2.4, 3.2) * this.D.cd; t.cd = this.r(0.45, 0.8);
          if (pl) t.ta = Math.atan2(pl.y - t.y, pl.x - t.x) + this.r(-0.6, 0.6);
          this.events.push({ e: 'splash', x: t.x, y: t.y, up: true });
        }
        return;
      }
      ai.upT -= dt;
      if (ai.upT <= 0 && !(ai.burst > 0)) { t.sub = true; ai.subT = this.r(2.2, 3.6); this.events.push({ e: 'splash', x: t.x, y: t.y }); return; }
      this.ai(t, dt);
    }
    // Taschenlampen: Steht (x,y) im Licht eines Spielers oder einer brennenden Laterne?
    litAt(x, y, beamOnly) {
      for (const l of this.lanterns) if (l.lit && Math.hypot(l.x - x, l.y - y) < LANTERN_R) return true;
      for (const p of this.players) {
        const t = p.tank; if (!t || !t.alive || t.mouse) continue;
        const d = Math.hypot(x - t.x, y - t.y);
        if (d < GLOW_R && !beamOnly) return true;
        if (d < BEAM_LEN && Math.abs(adiff(Math.atan2(y - t.y, x - t.x), t.ta)) < BEAM_ARC) {
          let clear = true; const n = Math.ceil(d / 0.25);
          for (let k = 1; k < n; k++) { const f = k / n; if (this.solidBAt(t.x + (x - t.x) * f, t.y + (y - t.y) * f)) { clear = false; break; } }
          if (clear) return true;
        }
      }
      return false;
    }
    // Schattenschleicher: erstarrt im Licht, schleicht im Dunkeln auf die Spieler zu – Berührung kostet ein Leben
    aiShade(t, dt) {
      t.lit = this.litAt(t.x, t.y, true); // nur der Lichtkegel (und Laternen) hält ihn auf
      if (this.time < 3 + (t.id % 3)) { t.moving = 0; return; } // kurz Zeit zum Umschauen am Anfang
      if (t.lit) { t.moving = 0; t.vx = 0; t.vy = 0; return; }
      this.ai(t, dt);
      for (const o of this.tanks) if (o.alive && o.team === 'p' && Math.hypot(o.x - t.x, o.y - t.y) < o.r + t.r + 0.1) { this.kill(o, t.id, 'ram'); this.events.push({ e: 'shadegrab', x: t.x, y: t.y }); }
    }
    // Uhu Unhold: kreist über der Karte, markiert ein Ziel, stürzt herab und sitzt dann benommen am Boden (Kuppel offen)
    aiOwl(t, dt) {
      const ai = t.ai, D = this.D;
      if (!ai.mode) { ai.mode = 'circle'; ai.ph = 0; ai.next = 5; t.air = true; }
      t.air = true; t.cd -= dt;
      const pl = this.nearestPlayer(t);
      if (pl) { const a = Math.atan2(pl.y - t.y, pl.x - t.x); t.ta += clamp(adiff(a, t.ta), -t.T.turretSpeed * dt, t.T.turretSpeed * dt); }
      const fly = (tx, ty, sp) => { const dx = tx - t.x, dy = ty - t.y, d = Math.hypot(dx, dy); if (d > 0.01) { const st = Math.min(d, sp * dt); t.x += dx / d * st; t.y += dy / d * st; t.a = Math.atan2(dy, dx); t.moving = st / dt; t.odo += st; } return d; };
      if (ai.mode === 'circle') {
        ai.ph += dt * 0.5;
        fly(W / 2 + Math.cos(ai.ph) * (W * 0.34), H / 2 + Math.sin(ai.ph * 1.3) * (H * 0.3), 3.4 * D.speed);
        if (pl && t.cd <= 0) { // Federfächer
          const n = 3, a0 = t.ta;
          for (let k = 0; k < n; k++) this.shoot(t, a0 + (k - (n - 1) / 2) * 0.28, k > 0);
          t.cd = this.r(t.T.cd[0], t.T.cd[1]) * D.cd;
        }
        ai.next -= dt;
        if (ai.next <= 0 && pl) { ai.mode = 'warn'; ai.warnT = 1.3; ai.tx = pl.x; ai.ty = pl.y; this.events.push({ e: 'owlwarn', x: pl.x, y: pl.y }); }
      } else if (ai.mode === 'warn') {
        ai.warnT -= dt; t.moving = 0;
        if (ai.warnT <= 0) { ai.mode = 'dive'; this.events.push({ e: 'dash', x: t.x, y: t.y }); }
      } else if (ai.mode === 'dive') {
        if (fly(ai.tx, ai.ty, 9 * D.speed) < 0.15) {
          ai.mode = 'circle'; ai.next = this.r(4.5, 6.5); t.air = false;
          for (const o of this.tanks) if (o.alive && o.team === 'p' && Math.hypot(o.x - t.x, o.y - t.y) < OWL_HIT) this.kill(o, t.id, 'ram');
          t.stunT = OWL_REST; t.dizzy = OWL_REST; ai.burst = 0;
          this.events.push({ e: 'owlland', x: t.x, y: t.y });
        }
      }
    }
    // Kapitänin Frostig: Raddampfer fährt im Fluss hin und her, schießt Fächer und wirft Treibminen ab
    aiBoat(t, dt) {
      const ai = t.ai, D = this.D;
      if (ai.dir === undefined) { ai.dir = -1; ai.y0 = t.y; ai.mineT = 3; }
      t.cd -= dt;
      const ox = t.x, oy = t.y, ty = ai.y0 + Math.sin(this.time * 0.5) * 1.2;
      t.x += ai.dir * t.speed * dt; t.y += clamp(ty - t.y, -1, 1) * dt;
      this.collideWalls(t);
      if (Math.abs(t.x - ox) < t.speed * dt * 0.3) ai.dir = -ai.dir; // Ufer oder Fels: wenden
      t.a = ai.dir > 0 ? 0 : Math.PI; const mv = Math.hypot(t.x - ox, t.y - oy); t.moving = mv / dt; t.odo += mv;
      const pl = this.nearestPlayer(t);
      if (pl) { const a = Math.atan2(pl.y - t.y, pl.x - t.x); t.ta += clamp(adiff(a, t.ta), -t.T.turretSpeed * dt, t.T.turretSpeed * dt); }
      if (pl && t.cd <= 0) { for (let k = -1; k <= 1; k++) this.shoot(t, t.ta + k * 0.22, k !== 0); t.cd = this.r(t.T.cd[0], t.T.cd[1]) * D.cd; }
      ai.mineT -= dt;
      if (ai.mineT <= 0 && this.buoys.length < 6) {
        ai.mineT = this.r(3.2, 4.6) * D.cd;
        const bx = t.x - Math.cos(t.a) * (t.r + 0.45), by = t.y;
        if (this.cell(Math.floor(bx), Math.floor(by)) === '~') { this.buoys.push({ id: this.nid++, x: bx, y: by, t: 0, life: 18 }); this.events.push({ e: 'buoydrop', x: bx, y: by }); }
      }
    }
    // Treibminen: treiben mit der Strömung; Berührung oder ein Schuss lässt sie hochgehen
    // Sammelsache: auf das freie Feld legen, das vom Start am weitesten weg (und nicht direkt an der Tür) liegt
    placeSecret(id) {
      const s0 = this.spawns[0], start = Math.floor(s0.y) * W + Math.floor(s0.x), dist = new Map([[start, 0]]), q = [start];
      const pass = (x, y) => x >= 0 && y >= 0 && x < W && y < H && (!this.solidT(x, y) || (this.raft && this.cell(x, y) === '~'));
      while (q.length) { const i = q.shift(), x = i % W, y = (i / W) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, j = ny * W + nx; if (!dist.has(j) && pass(nx, ny)) { dist.set(j, dist.get(i) + 1); q.push(j); } } }
      let best = null, bs = -1;
      for (const [i, d] of dist) {
        const x = i % W, y = (i / W) | 0;
        if (this.cell(x, y) !== '.' || this.goal.has(i) || this.plates.includes(i) || this.cover.has(i)) continue;
        const nearDoor = this.doors.some((di) => Math.abs(di % W - x) + Math.abs(((di / W) | 0) - y) < 3);
        const walls = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => this.solidT(x + dx, y + dy)).length; // Ecken bevorzugen
        const sc = d + walls * 2 - (nearDoor ? 12 : 0) - (this.tanks.some((t) => t.team === 'e' && Math.hypot(t.x - x - 0.5, t.y - y - 0.5) < 1.2) ? 6 : 0);
        if (sc > bs) { bs = sc; best = { id, x: x + 0.5, y: y + 0.5, t: 0 }; }
      }
      return best;
    }
    updateSecret(dt) {
      const k = this.secret; k.t += dt;
      for (const p of this.players) { const t = p.tank; if (t && t.alive && Math.hypot(t.x - k.x, t.y - k.y) < 0.6) { this.events.push({ e: 'secret', id: k.id, p: p.idx, x: k.x, y: k.y }); this.secret = null; return; } }
    }
    // Jäger Grimm: wirft Netze nach Mama Reh, solange sie frei herumsteht
    aiHunter(t, dt) {
      const d = this.deer, ai = t.ai; if (!d) return;
      if (ai.netT === undefined) ai.netT = 1.4;
      if (d.st !== 'idle' || this.shells.some((s) => s.owner === t.id)) return;
      ai.netT -= dt;
      if (ai.netT <= 0) { this.lob(t.id, t.x, t.y, d.x, d.y, 1.1, 'net', NET_R); ai.netT = this.r(7, 9); }
    }
    // Mama Reh: steht am Waldrand, gefangen im Netz, freigeschossen rennt sie los und rammt den Jäger
    updateDeer(dt) {
      const d = this.deer; d.t += dt;
      const boss = this.tanks.find((o) => o.alive && o.T && o.T.hunter);
      if (!boss && d.st !== 'happy') { d.st = 'happy'; d.t = 0; }
      if (d.st === 'idle' && boss) {
        d.a = Math.atan2(boss.y - d.y, boss.x - d.x);
        d.wait -= dt;
        if (d.wait <= 0 && !(boss.stunT > 0) && !this.shells.some((s) => s.kind === 'net')) { d.st = 'charge'; d.t = 0; this.events.push({ e: 'deercharge', x: d.x, y: d.y }); }
      } else if (d.st === 'charge') {
        if (!boss || d.t > 3.2) { d.st = 'back'; d.t = 0; return; }
        const ta = Math.atan2(boss.y - d.y, boss.x - d.x); d.a += clamp(adiff(ta, d.a), -5 * dt, 5 * dt);
        const nx = d.x + Math.cos(d.a) * DEER_SPD * dt, ny = d.y + Math.sin(d.a) * DEER_SPD * dt;
        if (this.solidT(Math.floor(nx), Math.floor(ny))) { d.st = 'back'; d.t = 0; return; }
        d.x = nx; d.y = ny;
        if (Math.hypot(boss.x - d.x, boss.y - d.y) < boss.r + 0.45) {
          boss.stunT = Math.max(boss.stunT || 0, DEER_RAM); boss.ai.burst = 0; boss.hurt = 1;
          this.events.push({ e: 'deerram', x: boss.x, y: boss.y }); this.events.push({ e: 'stun', x: boss.x, y: boss.y, boss: true });
          d.st = 'back'; d.t = 0;
        }
      } else if (d.st === 'back') {
        const dx = d.hx - d.x, dy = d.hy - d.y, L = Math.hypot(dx, dy);
        if (L < 0.1) { d.x = d.hx; d.y = d.hy; d.st = 'idle'; d.wait = 12; return; }
        d.a = Math.atan2(dy, dx); const st = Math.min(L, 3 * dt); d.x += dx / L * st; d.y += dy / L * st;
      } else if (d.st === 'net') {
        for (const b of this.bullets) if (!b.dead && b.team === 'p' && Math.hypot(b.x - d.x, b.y - d.y) < 0.5 + BULLET_R) {
          b.dead = true; d.net--; this.events.push({ e: 'nethit', x: d.x, y: d.y, left: d.net });
          if (d.net <= 0) { d.st = 'idle'; d.wait = 0.9; d.t = 0; this.events.push({ e: 'netfree', x: d.x, y: d.y }); break; }
        }
      }
    }
    updateBuoys(dt) {
      for (const m of this.buoys) {
        if (m.gone) continue;
        m.t += dt;
        const nx = m.x + this.current[0] * 0.55 * dt, ny = m.y + this.current[1] * 0.55 * dt;
        if (this.cell(Math.floor(nx), Math.floor(ny)) === '~') { m.x = nx; m.y = ny; }
        if (m.t > m.life) { this.explodeBuoy(m, null); continue; }
        if (m.t > 0.8) for (const t of this.tanks) if (t.alive && t.team === 'p' && Math.hypot(t.x - m.x, t.y - m.y) < t.r + BUOY_R) { this.explodeBuoy(m, null); break; }
        if (m.gone) continue;
        for (const b of this.bullets) if (!b.dead && Math.hypot(b.x - m.x, b.y - m.y) < BUOY_R + BULLET_R) { b.dead = true; this.explodeBuoy(m, b.owner); break; }
      }
      this.buoys = this.buoys.filter((m) => !m.gone);
    }
    explodeBuoy(m, owner) {
      if (m.gone) return; m.gone = true;
      this.events.push({ e: 'blast', x: m.x, y: m.y, r: BUOY_BLAST });
      for (const t of this.tanks) {
        if (!t.alive || Math.hypot(t.x - m.x, t.y - m.y) > BUOY_BLAST + t.r * 0.5) continue;
        if (t.T && t.T.boat) { t.stunT = Math.max(t.stunT || 0, BOAT_STUN); t.dizzy = BOAT_STUN; this.kill(t, owner, 'barrel'); this.events.push({ e: 'stun', x: t.x, y: t.y, boss: true }); }
        else this.kill(t, owner, 'barrel');
      }
      for (const o of this.buoys) if (!o.gone && o !== m && Math.hypot(o.x - m.x, o.y - m.y) < BUOY_BLAST) this.explodeBuoy(o, owner);
    }
    // Minister Hochnase: Pumpen halten das Kraftfeld – alle kaputt = Kuppel offen, danach bauen sie sich neu auf
    aiPumps(t) {
      const ai = t.ai;
      if (!ai.pumpPos) ai.pumpPos = this.tanks.filter((o) => o.alive && o.T && o.T.pumpe).map((o) => [o.x, o.y]);
      if (ai.open) { // Kraftfeld kommt zurück
        ai.open = false;
        for (const [x, y] of ai.pumpPos) { const n = this.addEnemy('pumpe', x, y); n.cd = 2; n.spawnFx = 1; this.enemyCount++; }
        this.events.push({ e: 'pumpsup', x: t.x, y: t.y });
        return;
      }
      if (ai.pumpPos.length && !this.tanks.some((o) => o.alive && o.T && o.T.pumpe)) {
        ai.open = true; t.stunT = PUMP_OPEN; t.dizzy = PUMP_OPEN; t.ai.burst = 0;
        this.events.push({ e: 'pumpsdown', x: t.x, y: t.y });
      }
    }
    // Graf Rotpelz: zielt kurz (rote Linie), rammt dann geradeaus – gegen eine Wand = benommen, Kuppel offen
    aiDash(t, dt) {
      const ai = t.ai;
      if (ai.dashCd === undefined) ai.dashCd = 2.5;
      if (ai.dashing) {
        const sp = 7.2 * this.D.speed, ox = t.x, oy = t.y;
        t.a = ai.dashA; t.x += Math.cos(ai.dashA) * sp * dt; t.y += Math.sin(ai.dashA) * sp * dt; this.collideWalls(t);
        const moved = Math.hypot(t.x - ox, t.y - oy); t.moving = moved / dt; t.odo += moved; ai.dashT -= dt;
        for (const o of this.tanks) if (o.alive && o.team === 'p' && Math.hypot(o.x - t.x, o.y - t.y) < o.r + t.r) this.kill(o, t.id, 'ram');
        if (moved < sp * dt * 0.35 || ai.dashT <= 0) {
          ai.dashing = false; ai.dashCd = this.r(2.6, 4) * this.D.cd;
          if (ai.dashT > 0) { t.stunT = 2.6; t.dizzy = 2.6; this.events.push({ e: 'bonk', x: t.x, y: t.y }); }
        }
        return true;
      }
      if (ai.warnT > 0) { ai.warnT -= dt; t.moving = 0; t.ta = t.a = ai.dashA; if (ai.warnT <= 0) { ai.dashing = true; ai.dashT = 2.4; this.events.push({ e: 'dash', x: t.x, y: t.y }); } return true; }
      ai.dashCd -= dt;
      const pl = this.nearestPlayer(t);
      if (ai.dashCd <= 0 && pl) {
        const dx = pl.x - t.x, dy = pl.y - t.y, d = Math.hypot(dx, dy);
        if (d < 11) { ai.dashA = Math.atan2(dy, dx); ai.warnT = 0.85; t.warnA = ai.dashA; this.events.push({ e: 'dashwarn', x: t.x, y: t.y }); return true; }
      }
      return false;
    }
    // Lawinen: Schneekugeln rollen von '^' nach unten, zermalmen Holz und Panzer, ein Schuss zerplatzt sie
    updateAval(dt) {
      const A = this.aval;
      A.t -= dt;
      if (A.t <= 0) {
        A.t = this.r(A.every[0], A.every[1]) * (1 - 0.2 * this.stageRamp);
        const s = A.srcs[Math.floor(this.rand() * A.srcs.length)];
        this.balls.push({ id: this.nid++, x: s.x, y: s.y, r: 0.22, vy: 0, warn: 1.1, rot: 0 });
        this.events.push({ e: 'avwarn', x: s.x, y: s.y });
      }
      for (const b of this.balls) {
        if (b.warn > 0) { b.warn -= dt; continue; }
        b.vy = Math.min(3.4, b.vy + 5 * dt); b.y += b.vy * dt; b.r = Math.min(0.5, b.r + dt * 0.12); b.rot += b.vy * dt / b.r;
        const tx = Math.floor(b.x), ty = Math.floor(b.y + b.r * 0.7);
        if (this.breakable(tx, ty)) { this.hitWall(tx + 0.5, ty + 0.5, null); if (this.breakable(tx, ty)) this.hitWall(tx + 0.5, ty + 0.5, null); b.gone = true; }
        else if (this.solidB(tx, ty) || this.cell(tx, ty) === '~' || ty >= H - 1) b.gone = true;
        for (const t of this.tanks) if (!b.gone && t.alive && !flying(t) && Math.hypot(t.x - b.x, t.y - b.y) < b.r + t.r * 0.85) { this.kill(t, null, 'aval'); b.gone = true; }
        for (const u of this.bullets) if (!b.gone && !u.dead && Math.hypot(u.x - b.x, u.y - b.y) < b.r + BULLET_R) { u.dead = true; b.gone = true; }
        if (b.gone) this.events.push({ e: 'snowpuff', x: b.x, y: b.y, r: b.r });
      }
      this.balls = this.balls.filter((b) => !b.gone);
    }
    updateGondolas(dt) {
      for (const g of this.gondolas) {
        const was = g.wait > 0;
        if (g.wait > 0) { g.wait -= dt; if (g.wait <= 0) this.events.push({ e: 'gondola', x: g.x + g.w / 2, y: g.y + g.h / 2 }); continue; }
        const tgt = g.dir > 0 ? g.x1 : g.x0, ox = g.x;
        g.x += clamp(tgt - g.x, -g.sp * dt, g.sp * dt);
        const dx = g.x - ox;
        for (const t of this.tanks) if (t.alive && !flying(t) && t.x > ox && t.x < ox + g.w && t.y > g.y && t.y < g.y + g.h) t.x += dx;
        for (const m of this.mines) if (m.x > ox && m.x < ox + g.w && m.y > g.y && m.y < g.y + g.h) m.x += dx;
        if (Math.abs(g.x - tgt) < 1e-4) { g.x = tgt; g.dir = -g.dir; g.wait = g.waitMax; this.events.push({ e: 'gondolastop', x: g.x + g.w / 2, y: g.y + g.h / 2 }); }
        void was;
      }
    }
    // Schleich-Level: Wächter patrouillieren, ihr Blick schwenkt hin und her
    aiGuard(t, dt) {
      const T = t.T, ai = t.ai;
      ai.repath -= dt;
      if (!ai.path || !ai.path.length || ai.repath <= 0) { const gx = Math.floor(this.r(1, W - 1)), gy = Math.floor(this.r(1, H - 1)); ai.path = this.bfs(Math.floor(t.x), Math.floor(t.y), (x, y) => Math.abs(x - gx) + Math.abs(y - gy) < 3, 500); ai.repath = this.r(5, 9); ai.wait = this.r(0.6, 1.6); }
      let mx = 0, my = 0;
      if (ai.wait > 0) ai.wait -= dt;
      else if (ai.path && ai.path.length) { const [wx, wy] = ai.path[0]; mx = wx - t.x; my = wy - t.y; if (Math.hypot(mx, my) < 0.25) { ai.path.shift(); if (!ai.path.length) ai.wait = this.r(1.2, 2.4); } }
      // hat er etwas gesehen? -> stehen bleiben und hinschauen
      const sus = t.alarm > 0.25 && t.seen;
      if (!sus) this.drive(t, mx, my, T.speed * this.D.speed, dt);
      const look = sus ? Math.atan2(t.seen.y - t.y, t.seen.x - t.x) : t.a + Math.sin(this.time * 1.3 + t.id) * 0.75;
      t.ta += clamp(adiff(look, t.ta), -T.turretSpeed * dt, T.turretSpeed * dt);
      // Sicht prüfen
      let seen = null, best = 0;
      for (const p of this.players) {
        const m = p.tank; if (!m || !m.alive) continue;
        if (this.grass.has(Math.floor(m.y) * W + Math.floor(m.x))) continue;
        const dx = m.x - t.x, dy = m.y - t.y, d = Math.hypot(dx, dy);
        if (d > T.view + 0.2 || (d > 0.9 && Math.abs(adiff(Math.atan2(dy, dx), t.ta)) > T.fov)) continue;
        let clear = true; for (let k = 0.3; k < d; k += 0.2) if (this.solidB(Math.floor(t.x + dx / d * k), Math.floor(t.y + dy / d * k))) { clear = false; break; }
        if (!clear) continue;
        const w = 1.25 - d / (T.view * 1.4); if (w > best) { best = w; seen = m; }
      }
      t.alarm = Math.max(0, Math.min(1, (t.alarm || 0) + (seen ? dt * best * 2.1 * (this.D.dodge > 0.6 ? 1.15 : 1) : -dt * 0.5)));
      if (seen) t.seen = { x: seen.x, y: seen.y };
      if (!seen && t.alarm < 0.05) t.seen = null;
      if (t.alarm >= 1 && !this.caught) { this.caught = { x: t.x, y: t.y, p: seen ? seen.pIdx : 0 }; this.events.push({ e: 'caught', x: t.x, y: t.y }); }
    }
    // Unschaffbare Mission: Feuer kommt auch von rechts, dann explodieren die Panzer (Mäuse springen raus)
    updateDoom(dt) {
      const d = this.doom, live = this.players.filter((p) => p.tank && p.tank.alive).map((p) => p.tank);
      if (!d.on && live.length && this.blaze && this.blaze.on && (live.some((t) => t.x > W - 9) || this.time > this.blaze.start + 34)) { d.on = true; d.x2 = W + 1; this.events.push({ e: 'treefall', x: W - 2, y: H / 2 }); }
      if (!d.on) return;
      d.t += dt;
      // beide Feuerwände rücken bis kurz vor die Panzer heran
      const minX = Math.min(...live.map((t) => t.x), W - 4), maxX = Math.max(...live.map((t) => t.x), 4);
      const tl = minX - 1.6, tr = Math.max(maxX + 1.6, tl + 3.4);
      this.blaze.x = Math.min(tl, this.blaze.x + Math.max(this.blaze.speed, 2.4) * dt);
      d.x2 = Math.max(tr, d.x2 - 3.2 * dt);
      for (const t of this.tanks) if (t.alive && t.team === 'e' && (t.x > d.x2 + 0.15 || t.x < this.blaze.x - 0.15)) this.kill(t, null, 'fire');
      for (const b of this.bullets) if (b.x > d.x2 + 0.3) b.dead = true;
      for (const t of live) t.x = clamp(t.x, this.blaze.x + 0.5, d.x2 - 0.5);
      if ((d.x2 - tr < 0.05 && tl - this.blaze.x < 0.05 && d.t > 2.2) || d.t > 7) {
        this.state = 'doom'; this.endT = 0;
        this.doomTanks = live.map((t) => ({ x: t.x, y: t.y, a: t.a, ta: t.ta, color: t.color, p: t.pIdx }));
        // Liegt ein Panzer schon als Wrack da, flieht seine Maus mit: aus dem Wrack, wenn es im sicheren Streifen liegt, sonst war sie schon voraus
        this.players.forEach((p, i) => {
          if (!p || !p.down || (p.tank && p.tank.alive)) return;
          const inside = p.down.x > this.blaze.x + 0.6 && p.down.x < d.x2 - 0.6;
          this.doomTanks.push(inside ? { x: p.down.x, y: p.down.y, a: p.down.a || 0, ta: (p.down.a || 0) + 0.5, color: p.color, p: i, wreck: true } : { x: 0, y: 0, a: 0, ta: 0, color: p.color, p: i, ghost: true });
          p.down = null;
        });
        this.doomTanks.sort((a, b) => a.p - b.p);
        for (const t of live) t.alive = false; // ab jetzt zeichnet die Szene die Panzer
        this.bullets = []; this.missiles = [];
        d.mid = (this.blaze.x + d.x2) / 2; d.x0 = this.blaze.x; d.x20 = d.x2;
        this.doomPlan();
        this.events.push({ e: 'doom' });
      }
    }
    // kürzester Weg über freie Felder (Breitensuche), als Liste von Feldmitten; ok(x, y) begrenzt das Gebiet
    gridPath(x0, y0, x1, y1, ok) {
      const sx = Math.floor(x0), sy = Math.floor(y0), tx = Math.floor(x1), ty = Math.floor(y1), prev = new Map([[sy * W + sx, -1]]), q = [sy * W + sx];
      for (let h = 0; h < q.length; h++) {
        const i = q[h], x = i % W, y = (i / W) | 0;
        if (x === tx && y === ty) { const out = []; for (let k = i; k >= 0; k = prev.get(k)) out.unshift([k % W + 0.5, ((k / W) | 0) + 0.5]); return out; }
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx, ny = y + dy, n = ny * W + nx;
          if (nx < 0 || ny < 0 || nx >= W || ny >= H || prev.has(n) || !this.walkable(nx, ny) || (ok && !ok(nx, ny))) continue;
          prev.set(n, i); q.push(n);
        }
      }
      return null;
    }
    // Wohin flüchten die Mäuse? Ein Mauseloch im sicheren Streifen, das beide zu Fuß erreichen
    doomPlan() {
      const d = this.doom, all = this.doomTanks, list = all.filter((q) => !q.ghost), inStrip = (x, y) => x + 0.5 > d.x0 + 0.7 && x + 0.5 < d.x20 - 0.7;
      let best = null;
      for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
        if (!inStrip(x, y) || !this.walkable(x, y) || this.cell(x, y) !== '.') continue;
        const near = Math.min(...list.map((q) => Math.hypot(q.x - x - 0.5, q.y - y - 0.5))); if (near < 1.35) continue;
        const ps = list.map((q) => this.gridPath(q.x, q.y, x, y, inStrip)); if (ps.some((p) => !p)) continue;
        const len = Math.max(...ps.map((p) => p.length)), sc = Math.abs(len - 4) + Math.abs(x + 0.5 - d.mid) * 0.3 + Math.abs(near - 1.9) * 0.5;
        if (!best || sc < best.sc) best = { sc, x: x + 0.5, y: y + 0.5, ps };
      }
      if (!best) { // Notfall: direkt neben dem ersten Panzer
        const q = list[0] || { x: d.mid, y: H / 2 }, x = clamp(q.x, d.x0 + 1, d.x20 - 1), y = clamp(q.y + (q.y < H / 2 ? 1.5 : -1.5), 1.5, H - 1.5);
        best = { x, y, ps: list.map((t) => [[t.x, t.y], [x, y]]) };
      }
      this.doomHole = { x: best.x, y: best.y };
      list.forEach((q, k) => { const p = best.ps[k].slice(); p[0] = [q.x, q.y]; q.path = p; });
      all.forEach((q) => { if (q.ghost) { q.x = best.x; q.y = best.y; } });
    }
    // Die Szene läuft: Die Feuerwände schlagen über den Panzern zusammen, danach ist alles verkohlt
    doomTick(T) { // T = Sekunden seit Beginn der Szene (die Regie des Spiels zählt mit)
      const d = this.doom; if (!d || this.doomAfter || this.state !== 'doom') return;
      if (T > DOOM.close) {
        const k = Math.min(1, (T - DOOM.close) / (DOOM.dark - DOOM.close)), e = k * k;
        this.blaze.x = d.x0 + (d.mid + 0.3 - d.x0) * e; d.x2 = d.x20 + (d.mid - 0.3 - d.x20) * e;
        for (let n = 0; n < 3; n++) for (const t of this.tanks) if (t.alive && t.team === 'e' && (t.x > d.x2 - 0.3 || t.x < this.blaze.x + 0.3)) this.kill(t, null, 'fire');
      }
      if (T > DOOM.after) {
        this.doomAfter = true; this.blaze.on = false; d.on = false;
        for (let n = 0; n < 3; n++) for (const t of this.tanks) if (t.alive && t.team === 'e') this.kill(t, null, 'fire');
        for (let i = 0; i < this.grid.length; i++) { const k = this.grid[i]; if (k === 'w' || k === 'b' || k === 'x' || k === '&' || k === 't') this.grid[i] = '.'; }
        // Die Fuchs-Wächter kommen durch das Tor und holen die Wracks: Weg vom Tor zu jedem Wrack
        const gates = []; for (let y = 0; y < H; y++) if ('EO'.includes(this.grid[y * W + W - 1])) gates.push(y);
        this.doomTanks.filter((q) => !q.ghost).forEach((q, k) => {
          const gy = gates.length ? gates[Math.min(gates.length - 1, k)] : Math.floor(q.y);
          const p = this.walkable(W - 2, gy) ? this.gridPath(W - 2, gy, q.x, q.y) : null;
          q.drag = p ? [[W + 1.6, gy + 0.5], [W - 0.5, gy + 0.5]].concat(p.slice(0, -1), [[q.x, q.y]]) : [[W + 1.6, q.y], [q.x, q.y]];
        });
        this.events.push({ e: 'burnt' });
      }
    }
    nearestPlayer(t) {
      let best = null, bd = 1e9;
      for (const p of this.visiblePlayers(t)) { const d = Math.hypot(p.x - t.x, p.y - t.y); if (d < bd) { bd = d; best = p; } }
      return best;
    }
    // Fluss: Spielerpanzer werden auf dem Wasser zu Flößen; der Raddampfer bleibt im Wasser
    blockFor(t, tx, ty) {
      if (t.heli) return tx <= 0 || ty <= 0 || tx >= W - 1 || ty >= H - 1;
      const c = this.cell(tx, ty);
      if (t.T && t.T.boat) return c !== '~';
      if (c === '~' && this.raft && t.team === 'p' && !t.mouse) return false;
      return this.solidT(tx, ty);
    }
    walkable(tx, ty) { return !this.solidT(tx, ty) && this.cell(tx, ty) !== '~'; }
    bfs(sx, sy, goalFn, maxNodes) {
      const start = sy * W + sx;
      const prev = new Int32Array(W * H).fill(-1);
      const q = [start]; prev[start] = start;
      const avoid = this.mines.map((m) => [m.x, m.y]);
      let head = 0, n = 0;
      while (head < q.length) {
        const cur = q[head++]; n++;
        const cx = cur % W, cy = (cur / W) | 0;
        if (cur !== start && goalFn(cx, cy)) {
          const path = []; let c = cur;
          while (c !== start) { path.push([c % W + 0.5, ((c / W) | 0) + 0.5]); c = prev[c]; }
          return path.reverse();
        }
        if (maxNodes && n > maxNodes) break;
        const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]];
        for (let k = 0; k < 4; k++) {
          const i = (k + ((cx + cy) & 3)) & 3;
          const nx = cx + nb[i][0], ny = cy + nb[i][1];
          if (!this.walkable(nx, ny)) continue;
          const ni = ny * W + nx; if (prev[ni] !== -1) continue;
          if (avoid.some(([mx, my]) => Math.hypot(nx + 0.5 - mx, ny + 0.5 - my) < MINE_BLAST + 0.3)) continue;
          prev[ni] = cur; q.push(ni);
        }
      }
      return null;
    }
    // freie Sichtlinie (nur Mauern/Kisten blockieren, Wasser nicht)
    los(ax, ay, bx, by) {
      const d = Math.hypot(bx - ax, by - ay), n = Math.ceil(d / 0.2);
      for (let i = 1; i < n; i++) { const k = i / n, x = ax + (bx - ax) * k, y = ay + (by - ay) * k; if (this.solidBAt(x, y) && this.cell(Math.floor(x), Math.floor(y)) !== '&') return false; } // das Bienennest verdeckt nichts: Gegner schießen hindurch – und treffen es
      return true;
    }
    seenBy(x, y) { return this.tanks.find((p) => p.team === 'p' && p.alive && !p.mouse && this.los(p.x, p.y, x, y)) || null; }
    // Lauerer: Deckung suchen -> warten -> kurz hervorkommen und schießen -> zurück. Flankiert = Deckung verloren, er flieht schnell.
    coverTick(t, dt) {
      const ai = t.ai;
      if (!ai.cv) { ai.cv = 'seek'; ai.cvT = 0; ai.hold = false; }
      ai.cvT -= dt; ai.boostT = Math.max(0, (ai.boostT || 0) - dt);
      if (ai.cv === 'hide' && ai.hold) {
        const spot = this.seenBy(t.x, t.y), pl = this.nearestPlayer(t);
        if ((spot && ai.cvT < ai.hideFor - 0.35) || (pl && Math.hypot(pl.x - t.x, pl.y - t.y) < 1.8)) {
          ai.cv = 'seek'; ai.hold = false; ai.path = null; ai.repath = 0; ai.boostT = 1.7; ai.threat = (spot || pl).id;
          this.events.push({ e: 'alarm', x: t.x, y: t.y, id: t.id }); t.surprise = 1.2;
        } else if (ai.cvT <= 0) { ai.cv = 'peek'; ai.hold = false; ai.path = null; ai.repath = 0; ai.cvT = 3; }
      } else if (ai.cv === 'peek') {
        if (ai.hold && ai.cvT <= 0) { ai.cv = 'seek'; ai.hold = false; ai.path = null; ai.repath = 0; }
        if (!ai.hold && ai.cvT <= 0) { ai.cv = 'seek'; ai.path = null; ai.repath = 0; }
      }
      if (t.surprise) t.surprise = Math.max(0, t.surprise - dt);
    }
    coverArrived(t) {
      const ai = t.ai;
      if (ai.cv === 'seek') { ai.cv = 'hide'; ai.hold = true; ai.hideFor = ai.cvT = this.r(1.3, 2.4) * this.D.cd; }
      else if (ai.cv === 'peek') { ai.hold = true; ai.cvT = this.r(1.3, 1.9); }
    }
    pickGoal(t) {
      const T = t.T, ai = t.ai;
      const tx = Math.floor(t.x), ty = Math.floor(t.y);
      const pl = this.nearestPlayer(t);
      let fn;
      if (T.wander === 'cover' && pl) {
        const ps = this.tanks.filter((p) => p.team === 'p' && p.alive && !p.mouse), nb = [[1, 0], [-1, 0], [0, 1], [0, -1]];
        const th = ai.threat != null && ai.boostT > 0 ? this.tanks.find((p) => p.id === ai.threat) || pl : pl;
        if (ai.cv === 'peek') { // ein Feld daneben, von dem aus man schießen kann
          ai.path = this.bfs(tx, ty, (x, y) => this.los(x + 0.5, y + 0.5, pl.x, pl.y), 30);
          if (!ai.path) { ai.cv = 'seek'; }
          else { ai.repath = 9; return; }
        }
        ai.path = this.bfs(tx, ty, (x, y) => {
          const cx = x + 0.5, cy = y + 0.5, d = Math.hypot(cx - th.x, cy - th.y);
          if (d < 2.6 || d > 9) return false;
          if (ps.some((p) => this.los(p.x, p.y, cx, cy))) return false; // muss verdeckt sein
          return nb.some(([dx, dy]) => this.walkable(x + dx, y + dy) && this.los(x + dx + 0.5, y + dy + 0.5, th.x, th.y)); // daneben gibt es eine Schussposition
        }, 500);
        if (ai.path) { ai.repath = 9; return; }
        ai.cv = 'seek'; // keine Deckung auf der Karte: wie ein Jäger
      }
      if (T.wander === 'flank' && pl) { // in den Rücken des Spielers schleichen (gegenüber seinem Turm)
        const back = pl.ta + Math.PI, want = this.r(3, 5);
        fn = (x, y) => { const dx = x + 0.5 - pl.x, dy = y + 0.5 - pl.y, d = Math.hypot(dx, dy); return Math.abs(d - want) < 0.9 && Math.abs(adiff(Math.atan2(dy, dx), back)) < 1.0 && this.rand() < 0.5; };
        ai.path = this.bfs(tx, ty, fn, 600) || this.bfs(tx, ty, (x, y) => Math.abs(Math.hypot(x + 0.5 - pl.x, y + 0.5 - pl.y) - want) < 0.8 && this.rand() < 0.3, 400) || this.bfs(tx, ty, (x, y) => this.rand() < 0.1, 60);
        ai.repath = this.r(1.2, 2.0);
        return;
      }
      if (T.shade && pl) { // Schattenschleicher will direkt hin
        fn = (x, y) => Math.hypot(x + 0.5 - pl.x, y + 0.5 - pl.y) < 0.9;
      } else if (T.wander === 'hunt' && pl) {
        const want = this.r(3.5, 6.5);
        fn = (x, y) => { const d = Math.hypot(x + 0.5 - pl.x, y + 0.5 - pl.y); return Math.abs(d - want) < 0.8 && this.rand() < 0.3; };
      } else if (T.wander === 'roam') {
        const gx = Math.floor(this.r(0, W)), gy = Math.floor(this.r(0, H));
        const near = pl && this.rand() < 0.5;
        fn = near ? (x, y) => Math.hypot(x + 0.5 - pl.x, y + 0.5 - pl.y) < this.r(3, 6) && this.rand() < 0.25
          : (x, y) => Math.abs(x - gx) + Math.abs(y - gy) < 3 && this.rand() < 0.4;
      } else {
        const want = this.r(2, 6);
        fn = (x, y) => Math.hypot(x - tx, y - ty) > want && this.rand() < 0.15;
      }
      ai.path = this.bfs(tx, ty, fn, 400) || this.bfs(tx, ty, (x, y) => this.rand() < 0.1, 60);
      ai.repath = T.shade ? 0.8 : this.r(2.5, 4.5);
    }
    danger(t) {
      // Ausweichrichtung vor Geschossen und Minen
      let vx = 0, vy = 0, any = false;
      for (const b of this.bullets) {
        if (b.owner === t.id && b.dist < 1) continue;
        const rx = t.x - b.x, ry = t.y - b.y;
        if (rx * rx + ry * ry > 25) continue;
        const v2 = b.vx * b.vx + b.vy * b.vy;
        const tc = (rx * b.vx + ry * b.vy) / v2;
        if (tc < 0 || tc > 1.1) continue;
        const px = b.x + b.vx * tc, py = b.y + b.vy * tc;
        let dx = t.x - px, dy = t.y - py, d = Math.hypot(dx, dy);
        if (d > 0.95) continue;
        if (d < 0.05) { dx = -b.vy; dy = b.vx; d = Math.hypot(dx, dy); }
        const w = (1.2 - tc) * 2;
        vx += dx / d * w; vy += dy / d * w; any = true;
      }
      for (const m of this.mines) {
        const dx = t.x - m.x, dy = t.y - m.y, d = Math.hypot(dx, dy);
        if (d < MINE_BLAST + 0.7 && (m.owner !== t.id || m.t > 0.3)) { vx += dx / (d + 0.01) * 1.5; vy += dy / (d + 0.01) * 1.5; any = true; }
      }
      return any ? [vx, vy] : null;
    }
    // Prüft, ob eine Flugbahn einen Spieler trifft (und keinen Verbündeten / sich selbst)
    goodShot(t, ang, bounces) {
      const br = BARREL * (t.r / TANK_R);
      const sx = t.x + Math.cos(ang) * br, sy = t.y + Math.sin(ang) * br;
      if (this.solidBAt(sx, sy)) return null;
      const res = this.trace(sx, sy, ang, bounces, 26, t.id);
      if (res.hit && res.hit.team === 'p') return res;
      return null;
    }
    ai(t, dt) {
      const T = t.T, ai = t.ai, D = this.D;
      t.cd -= dt;
      if (T.dash && this.aiDash(t, dt)) return;
      if (T.pumps) { this.aiPumps(t); if (t.stunT > 0) return; }
      // Bombenwerfer: zielt auf die Stelle, an der der Spieler gleich sein wird
      if (T.lob || T.lobEvery) {
        const pl = this.nearestPlayer(t);
        if (T.lob && pl) { const a = Math.atan2(pl.y - t.y, pl.x - t.x); t.ta += clamp(adiff(a, t.ta), -T.turretSpeed * dt, T.turretSpeed * dt); }
        ai.lobT -= dt;
        const ready = T.lob ? t.cd <= 0 : ai.lobT <= 0;
        if (ready && pl && Math.hypot(pl.x - t.x, pl.y - t.y) < 13 && !this.shells.some((s) => s.owner === t.id)) {
          const d = Math.hypot(pl.x - t.x, pl.y - t.y), fl = 1.25 + d * 0.035, sp = 0.6 * (1 - 0.4 * this.stageRamp);
          this.lob(t.id, t.x, t.y, pl.x + pl.vx * fl * 0.7 + this.r(-sp, sp), pl.y + pl.vy * fl * 0.7 + this.r(-sp, sp), fl, t.oil ? 'oil' : 'bomb', T.boss ? 1.25 : SHELL_R);
          t.recoil = 1.3;
          if (T.lob) t.cd = this.r(T.cd[0], T.cd[1]) * D.cd; else ai.lobT = this.r(T.lobEvery[0], T.lobEvery[1]) * D.cd * (t.rageOn ? 0.65 : 1);
        }
        if (T.lob) return;
      }
      // Schrauber: repariert Verbündete und gibt ihnen eine Schutzhülle
      if (T.repair) {
        ai.repT -= dt;
        if (ai.repT <= 0) {
          ai.repT = 5.5 * D.cd;
          const near = this.tanks.filter((o) => o !== t && o.alive && o.team === 'e' && !o.T.fly && (!o.shield || o.hp < o.maxHp) && Math.hypot(o.x - t.x, o.y - t.y) < 6.5)
            .sort((a, b) => Math.hypot(a.x - t.x, a.y - t.y) - Math.hypot(b.x - t.x, b.y - t.y)).slice(0, 2);
          for (const o of near) { o.shield = true; if (o.hp < o.maxHp) o.hp++; this.events.push({ e: 'repair', x: t.x, y: t.y, tx: o.x, ty: o.y }); }
        }
      }
      // ---- Fahren
      if (t.speed > 0) {
        ai.repath -= dt;
        let mx = 0, my = 0;
        ai.dodgeT -= dt;
        if (ai.dodgeT <= 0) { ai.dodgeT = 0.25; ai.dodgeOn = this.rand() < T.dodge * D.dodge; }
        const dg = this.danger(t);
        if (dg && ai.dodgeOn) {
          [mx, my] = dg;
          ai.path = null; ai.repath = Math.min(ai.repath, 0.4);
        } else {
          const cover = T.wander === 'cover';
          if (cover) this.coverTick(t, dt);
          if (!(cover && ai.hold) && (!ai.path || !ai.path.length || ai.repath <= 0)) this.pickGoal(t);
          const path = cover && ai.hold ? null : ai.path;
          if (path && path.length) {
            const [wx, wy] = path[0];
            mx = wx - t.x; my = wy - t.y;
            if (Math.hypot(mx, my) < 0.22) { path.shift(); if (cover && !path.length) this.coverArrived(t); }
          }
          if (dg) { mx += dg[0] * 0.5; my += dg[1] * 0.5; }
        }
        // Minen legen
        if (T.mines) {
          ai.mineT -= dt;
          const pl = this.nearestPlayer(t);
          if (ai.mineT <= 0) {
            ai.mineT = this.r(1.5, 4);
            const allyNear = this.tanks.some((o) => o !== t && o.alive && o.team === 'e' && Math.hypot(o.x - t.x, o.y - t.y) < MINE_BLAST + 0.8);
            if (!allyNear && pl && Math.hypot(pl.x - t.x, pl.y - t.y) < 9 && this.rand() < T.mineRate * 3) {
              if (this.placeMine(t)) { ai.path = null; ai.repath = 0; }
            }
          }
        }
        const len = Math.hypot(mx, my);
        if (len > 0.01) { mx /= len; my /= len; }
        this.drive(t, mx, my, t.speed * (ai.boostT > 0 ? 1.4 : 1), dt);
        // festgefahren?
        ai.stuckT += dt;
        if (ai.stuckT > 1.2) {
          if (Math.hypot(t.x - ai.lastX, t.y - ai.lastY) < 0.15 && len > 0.01) { ai.path = null; ai.repath = 0; }
          ai.stuckT = 0; ai.lastX = t.x; ai.lastY = t.y;
        }
      }
      // ---- Zielen
      ai.think -= dt;
      const pl = this.nearestPlayer(t);
      if (ai.think <= 0) {
        ai.think = 0.12 + this.rand() * 0.1;
        ai.desired = null;
        if (pl) {
          let ang = Math.atan2(pl.y - t.y, pl.x - t.x);
          if (T.aim === 'lead') {
            const d = Math.hypot(pl.x - t.x, pl.y - t.y), tt = d / t.bSpeed;
            ang = Math.atan2(pl.y + pl.vy * tt - t.y, pl.x + pl.vx * tt - t.x);
          }
          const jit = (T.jitter + D.jit) * ai.jit;
          if (this.goodShot(t, ang, 0)) ai.desired = ang + jit;
          else {
            // Bandenschüsse suchen
            const tries = T.aim === 'bank' ? 20 : (T.bankTries || 0);
            if (tries && t.bounces > 0) {
              let best = null, bd = 9;
              if (ai.bank && this.goodShot(t, ai.bank, t.bounces)) { best = ai.bank; bd = 0; }
              for (let k = 0; k < tries && bd > 0; k++) {
                ai.scan += TAU / 61 * 7;
                const a = ai.scan + this.r(-0.05, 0.05);
                if (this.goodShot(t, a, t.bounces)) {
                  const dd = Math.abs(adiff(a, t.ta));
                  if (dd < bd) { bd = dd; best = a; }
                }
              }
              ai.bank = best;
              if (best !== null) ai.desired = best + jit * 0.3;
            }
            if (ai.desired === null && T.blind && this.rand() < 0.08) ai.desired = ang + jit; // Rosti ballert manchmal blind
          }
          if (ai.desired === null) ai.track = ang;
        }
      }
      // Turm drehen
      const goal = ai.desired !== null && ai.desired !== undefined ? ai.desired : (ai.track !== undefined ? ai.track + Math.sin(this.time * 0.7 + t.id) * 0.6 : ai.idle);
      const d = adiff(goal, t.ta), ts = T.turretSpeed * dt;
      t.ta += clamp(d, -ts, ts);
      // Schießen
      // Obergrenze für Gegnerschüsse auf dem Feld (Übersicht); Bosse dürfen etwas mehr
      const eB = this.bullets.reduce((n, b) => n + (b.team === 'e' ? 1 : 0), 0), cap = (this.D.cap || 12) + (T.boss ? 6 : 0);
      const myB = eB >= cap ? 99 : this.bullets.filter((b) => b.owner === t.id).length;
      if (ai.burst > 0) {
        ai.burstT -= dt;
        if (ai.burstT <= 0 && myB < t.maxB) { this.shoot(t, t.ta + this.r(-0.03, 0.03)); ai.burst--; ai.burstT = T.burstGap; }
        return;
      }
      if (ai.desired !== null && ai.desired !== undefined && t.cd <= 0 && myB < t.maxB && Math.abs(adiff(ai.desired, t.ta)) < 0.06) {
        // letzte Kontrolle mit tatsächlichem Winkel: nicht sich selbst oder Verbündete treffen
        const br = BARREL * (t.r / TANK_R);
        const sx = t.x + Math.cos(t.ta) * br, sy = t.y + Math.sin(t.ta) * br;
        const res = this.trace(sx, sy, t.ta, t.bounces, 26, t.id);
        const bad = res.hit && (res.hit.team === 'e');
        const good = res.hit && res.hit.team === 'p';
        if (!bad && (good || T.blind || this.rand() < 0.25)) {
          if (this.shoot(t, t.ta)) {
            if (T.burst) { ai.burst = T.burst - 1; ai.burstT = T.burstGap; }
            t.shots++;
            for (const sp of [T.special, T.special2]) if (sp && t.shots % sp.every === 0) this.special(t, sp);
          }
          t.cd = this.r(T.cd[0], T.cd[1]) * D.cd * (this.level && this.level.theme === 'deepnight' ? 1.35 : 1); // nachts schießen Gegner seltener (man sieht sie ja kaum)
          ai.jit = this.r(-1, 1);
          ai.desired = null; ai.think = 0.15;
        }
      }
    }

    special(t, sp) {
      const ob = t.bounces, os = t.bSpeed;
      if (sp.bounces !== undefined) t.bounces = sp.bounces;
      if (sp.speed) t.bSpeed = sp.speed * this.D.bs;
      if (sp.kind === 'spread') {
        for (let k = 0; k < sp.n; k++) { const off = (k - (sp.n - 1) / 2) * 0.28; if (off) this.shoot(t, t.ta + off); }
      } else if (sp.kind === 'ring') {
        const r0 = t.ta + Math.PI / sp.n;
        for (let k = 0; k < sp.n; k++) this.shoot(t, r0 + k * TAU / sp.n, true);
        this.events.push({ e: 'ring', x: t.x, y: t.y });
      }
      t.bounces = ob; t.bSpeed = os;
    }
    // Der Boss ist gefallen: Seine übrigen Helfer geben auf und verpuffen – einer pro Aufruf, so wird es eine Kette.
    routOne() {
      const t = this.tanks.find((o) => o.alive && o.team === 'e'); if (!t) return false;
      t.alive = false; this.wrecks.push({ x: t.x, y: t.y, a: t.a, color: t.color, team: t.team, type: t.type });
      this.events.push({ e: 'boom', x: t.x, y: t.y, color: t.color, team: 'e', rout: true });
      return true;
    }
    // Für die Handys / HUD
    summary() {
      return {
        enemies: this.tanks.filter((t) => t.team === 'e' && t.alive).length,
        boss: (() => { const b = this.tanks.find((t) => t.alive && t.T && t.T.boss); return b ? { name: b.T.name, hp: b.hp, max: b.maxHp, rounds: b.T.baron ? 3 : 0, round: b.phase || 1 } : null; })(),
        fire: this.blaze && this.blaze.on, total: this.enemyCount, mode: this.mode, doorsOpen: this.doorsOpen, solved: this.solvedAll,
        players: this.players.map((p) => ({
          alive: !!(p.tank && p.tank.alive),
          bullets: p.tank ? p.tank.maxB - this.bullets.filter((b) => b.owner === p.tank.id).length : 0,
          mines: p.tank ? p.mods.mines - this.mines.filter((m) => m.owner === p.tank.id).length : 0,
          respawn: p.respawnT > 0 ? Math.ceil(p.respawnT) : 0,
          maxB: p.tank ? p.tank.maxB : P_MAXB, maxM: p.mods.mines,
          down: !!p.down, revive: Math.round(p.reviveP * 100), cheese: p.cheese,
          shield: !!(p.tank && p.tank.alive && p.tank.shield),
          bees: p.tank && p.tank.alive && p.tank.beeT > 0 ? Math.ceil(p.tank.beeT) : 0,
          missiles: p.missiles, charge: p.charging ? Math.round(p.charge * 100) : 0,
          emp: p.abilities.includes('emp') ? Math.ceil(p.empCd) : null, drill: p.abilities.includes('drill') ? p.drill : null,
          boosts: p.boosts, boost: p.boostT > 0 ? Math.ceil(p.boostT) : 0, mortars: p.mortars, mortMax: p.mortMax, mortAim: p.mortOn,
          guards: p.guards, guard: p.tank && p.tank.alive && p.tank.guardT > 0 ? Math.ceil(p.tank.guardT) : 0,
          buffs: Object.keys(p.buffs).filter((k) => p.buffs[k] > 0).map((k) => [k, Math.ceil(p.buffs[k])]),
        })),
      };
    }
  }

  const API = { BOOST_T, MORTAR_R, DOOM, OWL_HIT, BEAM_LEN, BEAM_ARC, GLOW_R, LANTERN_R, Game, TYPES, PICKUPS, PERKS, newStats, modsFor, REVIVE_R, LETTER, DIFF, TANK_R, SHELL_R, BULLET_R, MINE_R, MINE_BLAST, MINE_FUSE, BARREL, P_MAXB, P_MINES, PLAYER_COLORS, COLOR_CHOICES, MISSILE_BLAST, MISSILE_CHARGE, MISSILE_MAX, GUARD_TIME, GUARD_R, GUARD_MAX, COMBO_WIN, MEGA_R, BARREL_BLAST, adiff };
  Object.defineProperty(API, 'W', { get: () => W, enumerable: true });
  Object.defineProperty(API, 'H', { get: () => H, enumerable: true });
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.TankEngine = API;
})(typeof window !== 'undefined' ? window : globalThis);
