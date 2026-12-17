// Blechpanzer – aufgenommene Geräusche aus CC0-Paketen (Dateien in sounds/sfx/, Quellen in sounds/sfx/LIZENZ.md).
// Platz -> { f: [Dateien], vol, rate: [min, max], wet: Hall-Anteil, de: Name im Klang-Studio,
//   use: was im Spiel läuft – 'rec' = Aufnahme, 'both' = Aufnahme + bisheriger Klang, ohne Angabe = bisheriger Klang (Yanniks Auswahl vom 17.12., abends bestätigt),
//   pick: [Dateien] = nur diese Varianten spielen, also: nur noch fürs Klang-Studio („Beides“ zum Vergleich) }
// Fehlt eine Datei, spielt automatisch der bisherige Klang.
(() => {
  const v = (p, n) => Array.from({ length: n }, (_, i) => p + '_' + (i + 1));
  window.TANK_SFX = {
    // Waffen
    shot: { de: 'Panzerschuss', f: v('shot', 4), vol: 0.75, rate: [0.94, 1.06] },
    rocket: { de: 'Rakete (Schuss)', f: v('rocket', 2), vol: 0.5, also: true },
    mlaunch: { de: 'Lenkrakete / Ansturm', f: v('rocket', 2), vol: 0.45, rate: [1.1, 1.25], also: true },
    boom: { de: 'Panzer verpufft', f: v('boom', 3), vol: 0.6, also: true, wet: 0.2 },
    blast: { de: 'Große Explosion', f: v('blast', 2), vol: 0.6, also: true, wet: 0.25 },
    mboom: { de: 'Raketeneinschlag', f: v('blast', 2), vol: 0.7, rate: [0.86, 0.94], also: true, wet: 0.3 },
    shellboom: { de: 'Granate schlägt ein', f: ['shellboom_1'], vol: 0.55, also: true, wet: 0.2 },
    barrel: { de: 'Fass explodiert', f: ['shellboom_1', 'boom_2'], vol: 0.55, also: true, wet: 0.2 },
    bounce: { de: 'Abpraller an der Wand', f: v('bounce', 5), vol: 0.45, rate: [0.92, 1.1] },
    wallhit: { de: 'Schuss trifft Wand', f: v('wallhit', 4), vol: 0.6 },
    mghit: { de: 'MG-Treffer', use: 'rec', pick: ['mghit_1'], f: v('mghit', 5), vol: 0.4, rate: [1.1, 1.4] },
    hurt: { de: 'Treffer auf Panzerung', use: 'rec', pick: ['hurt_2'], f: v('hurt', 5), vol: 0.7, also: true },
    bosshit: { de: 'Treffer auf Boss', use: 'rec', pick: ['hurt_5'], f: v('hurt', 5), vol: 0.8, rate: [0.74, 0.84], also: true },
    clang: { de: 'Blech scheppert', use: 'rec', pick: ['clang_2'], f: v('clang', 5), vol: 0.6, also: true },
    crate: { de: 'Kiste zerbricht', use: 'rec', pick: ['crate_1'], f: v('crate', 3), vol: 0.8 },
    rockbreak: { de: 'Fels bricht', use: 'rec', f: v('rockbreak', 3), vol: 0.8, also: true },
    shieldbreak: { de: 'Schild zerspringt', use: 'rec', pick: ['glass_2'], f: v('glass', 3), vol: 0.6, also: true },
    guard: { de: 'Schutzschild an', use: 'rec', pick: ['guard_1'], f: v('guard', 2), vol: 0.4, also: true },
    // Menü
    nav: { de: 'Menü: bewegen', f: v('nav', 3), vol: 0.6, also: true },
    select: { de: 'Menü: auswählen', use: 'both', f: v('select', 2), vol: 0.4, also: true },
    back: { de: 'Menü: zurück', f: v('back', 2), vol: 0.5, also: true },
    nope: { de: 'Geht nicht', f: v('nope', 2), vol: 0.5 },
    pauseon: { de: 'Pause', use: 'both', f: ['pause_1'], vol: 0.35, also: true },
    switchon: { de: 'Schalter', use: 'rec', pick: ['switch_2'], f: v('switch', 2), vol: 0.7, also: true },
    // Werkstatt und Story
    reload: { de: 'Werkstatt: Munition', use: 'rec', pick: ['reload_1'], f: ['reload_1'], vol: 0.7, also: true },
    armor: { de: 'Werkstatt: Panzerung', use: 'both', f: ['armor_1'], vol: 0.7, also: true },
    clunk: { de: 'Luke klappt', use: 'rec', pick: ['clunk_2'], f: v('clunk', 2), vol: 0.8, also: true },
    door: { de: 'Tor öffnet sich', use: 'rec', f: v('door', 2), vol: 0.6, also: true, wet: 0.2 },
    gate: { de: 'Gitter quietscht', use: 'rec', pick: ['gate_1'], f: v('gate', 2), vol: 0.6, also: true },
  };
})();
