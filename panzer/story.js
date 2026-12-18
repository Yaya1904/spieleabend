// Blechpanzer – Story-Modus „Die Jagd auf Baron Krawall“: Räume, Aufrüstungen, Zwischensequenzen
// Kartenzeichen wie in levels.js, zusätzlich:
// E Tür (öffnet, wenn alle Gegner besiegt und Rätsel gelöst sind)  Z Zielflagge  z Sandsack-Wall (Schützengraben)
// 3–7 Klangsteine (Reihenfolge = seq)  U Bodenplatte (alle gleichzeitig besetzen)  Y Strom-Schalter (mit EMP treffen)
// V Gitter (geht auf, wenn das Rätsel gelöst ist)  R Felsbrocken (nur der Bohrer kommt durch)
// Gegner: n Ritter  m Plumpser  o Matrjoschka  s Schrauber  q Propeller  B Baron Krawall
// Fluss: level.raft = Panzer schwimmen als Flöße, level.current = Strömung  A Kapitänin Frostig (Raddampfer)
// Nacht: L Laterne (anschießen = Licht)  N Schattenschleicher  W Uhu Unhold
// Sumpf: " Schilf (tarnt)  % Schlamm (bremst)  J Schnappkröte  I Sumpfpumpe  M Minister Hochnase  $ Käselaib
(function () {
  'use strict';
  const ROOMS = [
    { name: 'Waldrand', theme: 'forest', cameo: { from: [15.5, 6.5], to: [22.5, 7] }, tip: 'Hier ist der Baron entlanggefahren! Schießt die drei Rostis ab – danach geht die Tür rechts auf.',
      map: [
        '######################',
        '#####.........t...####',
        '###.......#.......a.##',
        '#.1.......#..........#',
        '#.2.....t.#....tt....#',
        '#.........#..........#',
        '#....##..............E',
        '#....##......a.......E',
        '#..............t.....#',
        '##........##.........#',
        '###..t....##.....a..##',
        '#####............#####',
        '######################'] },
    { name: 'Am Bach', theme: 'forest', tip: 'Wasser hält Panzer auf, Schüsse fliegen drüber. Nutzt die schmalen Stege!',
      map: [
        '########################',
        '####.......~~.......####',
        '##.1.......~~.....g...##',
        '#..2......~~~..........#',
        '#.........~~....tt.....#',
        '#...##....~~...........E',
        '#...#..........&.......E',
        '#.........~~......a....#',
        '#....g....~~~..........#',
        '#..........~~....##....#',
        '#..t.......~~....#....g#',
        '#..tt...........t......#',
        '##.........~~.........##',
        '########################'] },
    { name: 'Pilzhain', theme: 'forest', seq: null, tip: 'Ein Felsbrocken versperrt den Weg: Spieler 2 bohrt ihn weg (△ halten). Das Gitter öffnet sich, wenn beide Strom-Schalter gleichzeitig leuchten – Spieler 1 trifft sie mit der EMP-Granate (△).',
      tip1: 'Ein Felsbrocken versperrt den Weg: Bohr ihn weg (○ halten). Das Gitter öffnet sich, wenn beide Strom-Schalter gleichzeitig leuchten – triff sie mit der EMP-Granate (△).',
      map: [
        '########################',
        '#......#.......#.......#',
        '#.1....#...y...#...g...#',
        '#.2....R.......R.......#',
        '#......#...b...#.......#',
        '##R#####..x....###R#####',
        '#..............Y...#...#',
        '#..b...............V...E',
        '#..............Y...V...E',
        '##R#####...x...###R#####',
        '#......#.......#.......#',
        '#..y...R...b...R...g...#',
        '#....j.#.......#.......#',
        '########################'] },
    { name: 'Ritterlager', theme: 'forest', newFoe: 'ritter', tip: 'Ritter halten Schüsse mit ihrem Schild ab. Einer lenkt ab, der andere trifft von der Seite – oder EMP: Betäubte Ritter lassen den Schild sinken.',
      map: [
        '##########################',
        '###..................#####',
        '#.1......#.......zz...n.##',
        '#.2......#..n....z.......#',
        '#........#...............#',
        '#....tt.....######...zz..#',
        '#.................#......E',
        '#....zz........a..#......E',
        '#....z......######...n...#',
        '#........#...............#',
        '#........#.&.....z..a....#',
        '#.a..............zz.....##',
        '###...................####',
        '##########################'] },
    { name: 'Klangtal', theme: 'forest', seq: '3546', cameo: { from: [22.7, 6], to: [27.5, 6], dur: 3.4 }, tip: 'Klangsteine! Hört gut zu, welche Steine nacheinander klingen – und schießt sie in derselben Reihenfolge ab. Dann öffnet sich das Gitter.',
      map: [
        '##########################',
        '#........................#',
        '#.1.......3......4.......#',
        '#.2..........h...........#',
        '#....................#####',
        '#....##..............V...E',
        '#....##....r....r....V...E',
        '#....................V...#',
        '#....................#####',
        '#..........5......6......#',
        '#........................#',
        '##########################'] },
    { name: 'Hügelkette', theme: 'forest', newFoe: 'plumps', tip: 'Plumpser werfen Bomben über alles hinweg – rote Kreise sofort verlassen! Hinter den Sandsäcken seid ihr vor direkten Schüssen sicher.',
      map: [
        '############################',
        '#####..................#####',
        '###.........##.......zz.m.##',
        '#.1.........##.......z.....#',
        '#.2.....t.....##...........#',
        '#.......tt....##.....tt....#',
        '#....zz......&.............E',
        '#....z.........m....##.....E',
        '#..........##.......##.....#',
        '#...g......##..........zz..#',
        '#.....t......##.......z.m..#',
        '###..tt......##...g......###',
        '#####..................#####',
        '############################'] },
    { name: 'Brombeerpfad', theme: 'forest', weather: 'leaves+drizzle', newFoe: 'flieger', tip: 'Folgt dem Pfad bis zur Flagge! Propeller fliegen über die Hecken und werfen Bomben – abschießen oder mit EMP vom Himmel holen.',
      map: [
        '############################',
        '#1.....#####################',
        '#2.....#####################',
        '#......####...........######',
        '#......####...........######',
        '##.....####...####....######',
        '##..a..####...####.....q####',
        '##..........q.####.....#####',
        '###.........######.....#####',
        '#################..&..######',
        '########...............a####',
        '########....q..........#####',
        '#######.....######......ZZ##',
        '#######..a..######......ZZ##',
        '############################'] },
    { name: 'Waldbrand!', theme: 'dusk', weather: 'embers+ash', newFoe: 'matrjoschka', doom: true, fire: { start: 7, speed: 0.36 }, tip: 'Der Baron hat den Wald angezündet! Das Feuer kommt von links – kämpft euch schnell nach rechts durch. Matrjoschkas zerfallen in zwei Minis.',
      map: [
        '##############################',
        '#......#.......#......#......#',
        '#.1....#...o...#..f...#..o...#',
        '#.2..........................#',
        '#......#...w...#......#......E',
        '#......#...w...#..zz..#......E',
        '#..........................o.#',
        '#......#...x...#......#......#',
        '#......#...o...#..w...#..f...#',
        '##############################'] },
    { name: 'Fuchsbau', theme: 'night', mice: true, mode: 'goal', newFoe: 'waechter', tip: 'Nur die Mäuse, ohne Panzer! Schleicht zur Zielflagge. Im hohen Gras seid ihr unsichtbar. Läuft eine Maus in einen Lichtkegel, füllt sich das Ausrufezeichen – ist es voll, geht es von vorne los (kostet kein Leben).',
      map: [
        '##############################',
        '#1.""".....#........b...""ZZZ#',
        '#2.""".....#...F....b...""ZZZ#',
        '#..""......#........b...""...#',
        '#....bb......""""..........#.#',
        '#....bb......""""....F.....#.#',
        '#""........b.""""b.........#.#',
        '#""........b.........bb..""..#',
        '#"""...b.............bb..""..#',
        '#"""...b.....F.....""""....F.#',
        '#....F.........#...""""....bb#',
        '#......""".....#...........bb#',
        '##############################'] },
    { name: 'Schrauberwerkstatt', theme: 'dusk', newFoe: 'schrauber', tip: 'Schrauber reparieren ihre Freunde und geben ihnen Schutzhüllen – erst die Schrauber! Das Gitter öffnet, wenn ihr beide gleichzeitig auf den gelben Platten steht. Nur: Wo sind die? Die Schrauber haben sie in ihrem Garten versteckt …',
      covers: [{ kind: 'gras', x: 2, y: 6, w: 4, h: 4 }, { kind: 'beet', x: 15, y: 1, w: 5, h: 2 }],
      map: [
        '##########################',
        '#....................#...#',
        '#.1.......s.......U..#...#',
        '#.2....##.....##.....#...#',
        '#......##.....##.....V...#',
        '#.................h..V...E',
        '#....................V...E',
        '#......##.....##.....V...#',
        '#...U..##.....##.....#...#',
        '#.........h......s..r#...#',
        '#....................#...#',
        '##########################'] },
    { name: 'Nebelwald', cliff: 'berg', theme: 'night', weather: 'mist+fireflies', tip: 'Nachts sieht man wenig – Phantome verraten sich nur durch Spuren. Zwei Strom-Schalter öffnen das Gitter, der Felsen braucht den Bohrer.',
      map: [
        '############################',
        '#.........#................#',
        '#.1.......#.....p.....Y....#',
        '#.2.......R................#',
        '#.........#.....##.....#####',
        '####R######.....##.....V...E',
        '#......................V...E',
        '#....m.....#..n........V...#',
        '#..........#.....##....#####',
        '#.....Y....#.....##..p.....#',
        '#..........................#',
        '############################'] },
    { name: 'Bergfuß', theme: 'mountain', chapter: 'Kapitel 2 · Der Bergpass', newFoe: 'ritter', tip: 'Lawinen! Ein roter Streifen warnt: Gleich rollt eine Schneekugel herunter. Ausweichen – oder mit einem Schuss zerplatzen lassen.',
      map: [
        '############################',
        '###..^.......^.......^..####',
        '##.......................###',
        '#..RR......w.......RR......#',
        '#..........w...............#',
        '#.1.....a.....g......a.....E',
        '#.2....................n...E',
        '#.........RR......w........#',
        '#....g.............w.......#',
        '##.........................#',
        '###....b.........b.......###',
        '####...................#####',
        '############################'] },
    { name: 'Lawinenhang', newFoe: 'lauerer', theme: 'mountain', weather: 'blizzard', aval: { every: [1.8, 3.2] }, tip: 'Serpentinen: Der Weg führt im Zickzack den Hang hinab. Die Schneezäune halten Lawinen nur einmal auf – und ein paar Schüsse öffnen sie auch. Lockt die Gegner unter die Lawinen: Schneekugeln zermalmen auch sie!',
      map: [
        '##############################',
        '#..^....^....^....^....^.....#',
        '#............................#',
        '#.1....o.........m...........#',
        '#.2.......................b..#',
        '#wwwwwwwwwwww##wwwwwww##.....#',
        '#............................#',
        '#..b...f..........e......o...#',
        '#.....##wwwwwwww##wwwwwwwwwww#',
        '#............................#',
        '#....RR.........RR.......RR..E',
        '#............................E',
        '##############################'] },
    { name: 'Seilbahn', theme: 'mountain', gondola: { y: 5, x0: 10, x1: 15, w: 3, h: 2, speed: 1.4, wait: 3 }, tip: 'Über die Schlucht kommt ihr nur mit der Gondel. Schüsse fliegen über die Schlucht – erledigt die Gegner drüben zuerst. Hinter den Sandsäcken an der Kante seid ihr vor ihren Schüssen sicher.',
      map: [
        '############################',
        '#.........~~~~~~~~.........#',
        '#......R.z~~~~~~~~...q..##.#',
        '#..1.....z~~~~~~~~z.....##.#',
        '#..2......~~~~~~~~z...h....#',
        '#.........~~~~~~~~.........E',
        '#.........~~~~~~~~.........E',
        '#....b....~~~~~~~~z.c......#',
        '#........z~~~~~~~~z....b...#',
        '#...RR...z~~~~~~~~....n....#',
        '#..t......~~~~~~~~...t.....#',
        '#.........~~~~~~~~......j..#',
        '############################'] },
    { name: 'Gipfel', cliff: 'sumpf', theme: 'mountain', weather: 'blizzard', midboss: true, aval: { every: [3.5, 5] }, tip: 'Graf Rotpelz ist in seinem Robo-Anzug unverwundbar. Wenn er rammt, springt zur Seite – kracht er gegen eine Wand, klappt die Kuppel auf. Dann schnell treffen! Auch EMP und Lawinen helfen.',
      map: [
        '############################',
        '#....^..............^......#',
        '#..........................#',
        '#...RR..............RR.....#',
        '#..........................#',
        '#.1........................E',
        '#.2...........Q............E',
        '#..........................#',
        '#.....##............##.....#',
        '#..........................#',
        '#...RR..............RR.....#',
        '#..........................#',
        '############################'] },
    { name: 'Sumpfrand', chapter: 'Kapitel 3 · Der Nebelsumpf', theme: 'swamp', cameo: { from: [12, 6], to: [27.5, 6.5] }, tip: 'Drei Wege führen durch den Sumpf: oben das Schilf, in der Mitte die offene Straße, unten der Schlamm. Im Schilf seid ihr getarnt, bis ihr schießt oder Gegner ganz nah sind (Blatt-Symbol über dem Panzer). Schlamm bremst – und über die Wassergräben fliegen Schüsse hinweg!',
      map: [
        '############################',
        '#......""""....""""........#',
        '#......""""..a.""""........#',
        '#........%%....~~~.....""..#',
        '#...~~~~~~~..~~~~~~~..~~~..#',
        '#.1........................E',
        '#.2......j...g.......g.....E',
        '#..........................#',
        '#...~~~~~~..~~~~~~~~..~~~..#',
        '#...%%%.....##~~..%%%...n..#',
        '#.$.%%%.a...##.b..%%%......#',
        '#..........x........""""r..#',
        '############################'] },
    { name: 'Krötenteich', theme: 'swamp', weather: 'mist+drizzle', newFoe: 'kroete', tip: 'Schnappkröten tauchen ab und an anderer Stelle wieder auf. Treffen kann man sie nur, wenn sie oben sind – die EMP-Granate holt sie sofort hoch.',
      map: [
        '############################',
        '#......~~~~~~......~~~~....#',
        '#.1...~~~J~~~~....~~~J~~~..#',
        '#.2...~~~~~~~~~..~~~~~~~~..#',
        '#......~~~~~~""..""~~~~~...#',
        '#..%%....""""..g...""......E',
        '#..%%....""""..##..........E',
        '#......~~~~..""..~~~~~~....#',
        '#.....~~~J~~~...~~~~~J~~...#',
        '#.$...~~~~~~~~..~~~~~~~~.a.#',
        '#......~~~~~.""""..~~~~....#',
        '#....a.......""""...%%%....#',
        '############################'] },
    { name: 'Schilfmeer', theme: 'swamp', mode: 'goal', tip: 'Raketenwerfer bewachen den Sumpf! Schleicht im Schilf zur Zielflagge – ohne zu schießen, bleibt ihr unsichtbar. Beide müssen ankommen.',
      map: [
        '##############################',
        '#..""""""....#....l...""""ZZ.#',
        '#.1""""""....#........""""ZZ.#',
        '#.2""""""""""""""....."""ZZ..#',
        '#....""""""""""""""....""""..#',
        '#....""""%%%%""""""c...""""..#',
        '#....""""%%%%""""""".......""#',
        '#........""""..........""""""#',
        '#..a.....""""....##....""""""#',
        '#........"""""""""""""."""".c#',
        '#.....l..""""""""""""""""""..#',
        '#$.......""""..........""""..#',
        '##############################'] },
    { name: 'Pumpwerk', cliff: 'nacht', theme: 'swamp', weather: 'mist+rain', midboss: true, tip: 'Minister Hochnase sitzt in einem Kraftfeld. Zerstört alle drei Pumpen – dann ist seine Kuppel ein paar Sekunden offen. Danach bauen sich die Pumpen neu auf.',
      map: [
        '############################',
        '#..........................#',
        '#.1....""""......I.........#',
        '#.2....""""................#',
        '#............##......%%%...#',
        '#....##..............%%%...E',
        '#....##.......M............E',
        '#.......%%%................#',
        '#.......%%%..##.....I......#',
        '#..I.......................#',
        '#......""""........""""....#',
        '#......""""........""""..$.#',
        '############################'] },
    { name: 'Mondlichtung', newFoe: 'wiesel', chapter: 'Kapitel 4 · Die finstere Nacht', theme: 'deepnight', lanternsLit: true, tip: 'Stockfinster! Eure Taschenlampen leuchten dorthin, wohin ihr zielt. Gegner sieht man nur im Licht – oder kurz, wenn sie schießen.',
      map: [
        '############################',
        '####....................####',
        '##.1....L......###....a...##',
        '#..2...........#...........#',
        '#......##..................#',
        '#......#......v......L.....E',
        '#...........tt.............E',
        '#....L......tt..#....r.....#',
        '#..............##..........#',
        '#..a.....n.................#',
        '##................g...##..##',
        '####..................#.$###',
        '############################'] },
    { name: 'Schattenhain', theme: 'deepnight', lanternsLit: true, newFoe: 'schatten', tip: 'Schattenschleicher bewegen sich nur im Dunkeln. Leuchtet sie mit der Taschenlampe an, dann erstarren sie – und schießt! Auch im Schein der Laternen erstarren sie: Die Lichtinseln sind eure sicheren Plätze. Berühren lassen kostet ein Leben.',
      map: [
        '############################',
        '#......#.........#.........#',
        '#.1....#...N.....#...a.....#',
        '#.2........##........L.##..#',
        '#....L.....##..........##..#',
        '#...##...........tt........E',
        '#...##...N.......##........E',
        '#.........##..L.........N..#',
        '#..t......##.........##....#',
        '#..a...........##....##....#',
        '#......#.......##...N......#',
        '#.$....#.j.........t.......#',
        '############################'] },
    { name: 'Laternenweg', theme: 'deepnight', tip: 'Schießt alle vier Laternen an! Brennende Laternen machen Licht, und wenn alle brennen, öffnet sich das Gitter.',
      map: [
        '############################',
        '#....L.............L....#..#',
        '#.1........#.......n....#..#',
        '#.2........#............#..#',
        '#..........#..e.........#..#',
        '#.......................V..E',
        '#.........N.............V..E',
        '#.....##.........N......#..#',
        '#.....##................#..#',
        '#..r........#.....a.....#..#',
        '#...........#...........#..#',
        '#....L.............L....#$.#',
        '############################'] },
    { name: 'Eulenturm', cliff: 'fluss', theme: 'deepnight', weather: 'fireflies+storm', midboss: true, tip: 'Uhu Unhold kreist über allem und ist in der Luft unverwundbar. Ein roter Kreis zeigt, wo er sich gleich herabstürzt – sofort raus! Danach sitzt er benommen am Boden: Jetzt treffen! Laternen anschießen bringt Licht.',
      map: [
        '############################',
        '#..........................#',
        '#.1...L............L.......#',
        '#.2........................#',
        '#.........##....##.........#',
        '#..........................E',
        '#.............W............E',
        '#..........................#',
        '#.........##....##.........#',
        '#..........................#',
        '#.....L............L.......#',
        '#..........................#',
        '############################'] },
    { name: 'Flussufer', chapter: 'Kapitel 5 · Der wilde Fluss', theme: 'river', weather: 'leaves+drizzle', raft: true, current: [0.9, 0], cameo: { from: [10, 9.5], to: [27.5, 9.5] }, tip: 'Eure Panzer schwimmen jetzt! Auf dem Wasser seid ihr Flöße: etwas langsamer, und die Strömung treibt euch mit. Die Tür ist am anderen Ufer.',
      map: [
        '############################',
        '#..........................#',
        '#.1....##......a.....##....#',
        '#.2....##..........v.......#',
        '#..........................#',
        '#~~~~~~~~~~~~~~~~~~~~~~~~~~#',
        '#~~~~~~~~~~~~~~~~~~~~~~~~~~#',
        '#~~~~~~~~~~~~~~~~~~~~~~~~~~#',
        '#..........................#',
        '#....n.................r...E',
        '#..........a...............E',
        '#..e..........##.......$...#',
        '############################'] },
    { name: 'Stromschnellen', theme: 'river', weather: 'storm', raft: true, current: [1.5, 0], mode: 'goal', tip: 'Stromschnellen! Lasst euch zur Zielflagge am anderen Ende treiben und weicht den Felsen aus. Beide müssen ankommen.',
      map: [
        '##############################',
        '#....a.......#.......l.......#',
        '#.....................g......#',
        '#~~~~~~~~~~~~~~~~~~~~~~~~~~~~#',
        '#~~~~~~~~~##~~~~~~~~~~~~~~~~~#',
        '#1.~~~~~~~##~~~~~~~##~~~~~.ZZ#',
        '#2.~~~~~~~~~~~~~~~~##~~~~~.ZZ#',
        '#..~~~~~~~~~~~~##~~~~~~~~~.ZZ#',
        '#~~~~~~~~~~~~~~##~~~~~~~~~~~~#',
        '#~~~~~~~~~~~~~~~~~~~~~~~~~~~~#',
        '#......a.........#.....h.....#',
        '#..$.........l...#...........#',
        '##############################'] },
    { name: 'Biberdamm', theme: 'river', weather: 'rain', raft: true, current: [0.8, 0], tip: 'Das Gitter vor der Tür öffnet sich, wenn ihr beide gleichzeitig auf den gelben Platten der zwei Inseln steht.',
      map: [
        '############################',
        '#.......................#..#',
        '#.1.....v.........n.....#..#',
        '#.2.....................V..E',
        '#~~~~~~~~~~~~~~~~~~~~~~~V..E',
        '#~~~~~...~~~~~~~...~~~~~#..#',
        '#~~~~~.U.~~~~~~~.U.~~~~~#..#',
        '#~~~~~...~~~~~~~...~~~~~#..#',
        '#~~~~~~~~~~~~~~~~~~~~~~~#..#',
        '#.....................a.#..#',
        '#....a......r...........#..#',
        '#.........$.........j...#..#',
        '############################'] },
    { name: 'Dampferanleger', cliff: 'burg', theme: 'river', weather: 'storm', raft: true, current: [0.6, 0], midboss: true, tip: 'Kapitänin Frostig sitzt sicher unter ihrer Kuppel. Sie wirft rot-weiße Treibminen ab: Schießt eine Mine, wenn der Dampfer gerade daneben ist – dann ist er benommen und die Kuppel offen!',
      map: [
        '############################',
        '#..........................#',
        '#.1...##.........##........E',
        '#.2........................E',
        '#~~~~~~~~~~~~~~~~~~~~~~~~~~#',
        '#~~~~~~~~~~~~~~~~~~~~~~~~~~#',
        '#~~~~~~~~~~~~~A~~~~~~~~~~~~#',
        '#~~~~~~~~~~~~~~~~~~~~~~~~~~#',
        '#~~~~~~~~~~~~~~~~~~~~~~~~~~#',
        '#..........................#',
        '#.....##.........##........#',
        '#..........................#',
        '############################'] },
    { name: 'Burgberg', chapter: 'Kapitel 6 · Die Burg', theme: 'forest', weather: 'leaves+drizzle', midboss: true, tip: 'Mama Reh hilft euch! Jäger Grimm fängt sie mit Netzen: Schießt das Netz kaputt (3 Treffer), dann rennt sie los und rammt ihn. Danach ist seine Kuppel offen!',
      map: [
        '############################',
        '#..........................#',
        '#.1.....##.........##......#',
        '#.2........................E',
        '#..........................E',
        '#..........................#',
        '#d.................H.......#',
        '#..........................#',
        '#..........................#',
        '#.......##.........##......#',
        '#..........................#',
        '#.....$....................#',
        '############################'] },
    { name: 'Vor der Burg', theme: 'castle', cameo: { from: [16, 7], to: [27.5, 7.5] }, tip: 'Da vorne ist die Burg des Barons! Er hat alles aufgeboten, was er hat.',
      map: [
        '############################',
        '#.................~~..##...#',
        '#.....zz......k...~~..##.s.#',
        '#.....z...........~~..##...#',
        '#.....z..n...zz...~~..##...#',
        '#............ze...~~.###...#',
        '#.1..##....................E',
        '#.2..##...o................E',
        '#............z....~~.###...#',
        '#.....z......zz...~~..##...#',
        '#.....z..q........~~v.##.n.#',
        '#.j...zz..........~~..##...#',
        '#.................~~..##.o.#',
        '############################'] },
    { name: 'Burghof', theme: 'castle', weather: 'embers+drizzle', seq: '36457', tip: 'Der Burghof: fünf Klangsteine öffnen das große Gitter. Erst aufräumen, dann gut zuhören!',
      map: [
        '############################',
        '#......................#...#',
        '#.1....3..........4....#...#',
        '#.2.........f.........m#...#',
        '#.....zzz.......n......#...#',
        '#.........##....##.....V...E',
        '#....5....##....##..6..V...E',
        '#.........##....##.....V...#',
        '#.....zzz.....f........#...#',
        '#.........m.........7..#...#',
        '#......................#...#',
        '############################'] },
    { name: 'Baron Krawall', theme: 'castle', weather: 'embers+storm', boss: true, tip: 'Endkampf in drei Runden! Sein Schild vorne hält Schüsse ab. EMP betäubt ihn – dann öffnet sich hinten seine Klappe: Mit dem Bohrer von hinten richtet ihr den meisten Schaden an. Lockt ihn neben die roten Fässer und schießt sie ab! Ab Runde 2 brennt sein Öl: Bleibt nicht in den Pfützen stehen.',
      map: [
        '############################',
        '#..........................#',
        '#.1....x............x......#',
        '#.2....zz..........zz......#',
        '#......z....R..R....z......#',
        '#..........................#',
        '#........R...B....R........#',
        '#........R........R........#',
        '#..........................#',
        '#......z....R..R....z......#',
        '#......zz..........zz......#',
        '#......x............x......#',
        '#..........................#',
        '############################'] },
  ];
  ROOMS.forEach((r) => { if (!r.boss && !r.mode) r.mode = 'exit'; });
  ROOMS[0].chapter = 'Kapitel 1 · Der Zauberwald';
  ROOMS[6].mode = 'goal';
  // ---------- Die zwei Mäuse ----------
  const MICE = [
    { name: 'Krümel', fur: '#cfc7cc', trait: 'Tüftlerin – baut alles aus Kronkorken und Draht', ability: 'EMP-Granate' },
    { name: 'Flocke', fur: '#dcb48e', trait: 'Draufgänger – erst fahren, dann denken', ability: 'Bohrer' },
  ];
  // Geschenke unterwegs (gratis, für beide)
  const UPGRADES = [
    { after: 1, icon: '⚡', name: 'EMP-Granate & Bohrer', desc: 'Krümel: △ wirft eine EMP-Granate – betäubt Gegner und schaltet Strom-Schalter. Flocke: △ halten = Bohrer – bohrt Felsen weg und trifft Gegner von nah.', desc1: '△ wirft eine EMP-Granate – betäubt Gegner und schaltet Strom-Schalter. ○ halten = Bohrer – bohrt Felsen weg und trifft Gegner von nah.', abil: true },
  ];
  // ---------- Käse-Werkstatt: jeder Spieler kauft dauerhaft für seinen eigenen Panzer ----------
  // lv = gekaufte Stufe (0 = nichts). Kosten je Stufe in Käse.
  const SHOP = [
    { id: 'mag', icon: '🔫', name: 'Magazin', cost: [12, 24, 40, 60], lv: ['2 Schüsse gleichzeitig', '3 Schüsse gleichzeitig', '4 Schüsse gleichzeitig', '5 Schüsse gleichzeitig'], fx: (lo, n) => { lo.maxB = 1 + n; } },
    { id: 'speed', icon: '⚙️', name: 'Motor', cost: [16, 30, 48], lv: ['8 % schneller', '16 % schneller', '24 % schneller'], fx: (lo, n) => { lo.speed = 1 + 0.08 * n; } },
    { id: 'bounce', icon: '🎾', name: 'Gummigeschosse', cost: [20, 48], lv: ['Schüsse prallen 2× ab', 'Schüsse prallen 3× ab'], fx: (lo, n) => { lo.bounces = 1 + n; } },
    { id: 'mines', icon: '💣', name: 'Minenleger', cost: [12, 24], lv: ['L2 legt Minen (2 gleichzeitig)', '3 Minen gleichzeitig'], fx: (lo, n) => { lo.mines = n + 1; } },
    { id: 'guard', icon: '🛡️', name: 'Abwehrschild', cost: [20, 44], lv: ['□: 4 s unverwundbar, Schüsse prallen zurück (1 pro Raum)', '2 Abwehrschilde pro Raum'], fx: (lo, n) => { lo.guards = n; } },
    { id: 'missile', icon: '🚀', name: 'Raketen', cost: [28, 52, 82], lv: ['L1 2 s halten: fliegt durch Wände (1 pro Raum)', '2 Raketen pro Raum', '3 Raketen pro Raum'], fx: (lo, n) => { lo.missiles = n; } },
    { id: 'mortar', icon: '☄️', name: 'Mörser', cost: [72, 64], need: ['hull', 2], lv: ['R1 halten und loslassen: schwere Granate im hohen Bogen über alle Mauern, reißt Bäume und Zäune um (1 pro Raum)', '2 Mörsergranaten pro Raum'], fx: (lo, n) => { lo.mortars = n; } },
    { id: 'homing', icon: '🎯', name: 'Zielsuchkopf', cost: [60], need: ['missile', 1], lv: ['Raketen lenken selbst zum nächsten Gegner'], fx: (lo) => { lo.homing = true; } },
    { id: 'cluster', icon: '🎆', name: 'Splitterraketen', cost: [76], need: ['missile', 1], lv: ['Raketen zerplatzen in sechs Nachexplosionen'], fx: (lo) => { lo.cluster = true; } },
    { id: 'twin', icon: '🔱', name: 'Doppelrohr', cost: [68], need: ['mag', 2], lv: ['Jeder Schuss kommt doppelt'], fx: (lo) => { lo.twin = true; lo.maxB = (lo.maxB || 1) + 1; } },
    { id: 'spec', icon: '✨', name: 'Spezialfähigkeit', cost: [36, 68], needAbil: true, lv: ['EMP: größer, 3 Sekunden früher bereit · Bohrer: schneller', 'Maximale Stufe'], fx: (lo, n) => { lo.spec = n; } },
    { id: 'hull', icon: '🔧', name: 'Panzer-Ausbau', cost: [32, 82, 164], lv: ['Panzerplatten: jeder Raum beginnt mit Schutzhülle', 'Großer Panzer: hält 2 Treffer aus', 'KAMPFROBOTER: Beine, zwei Kanonen-Arme, 3 Treffer'], fx: (lo, n) => { if (n >= 1) lo.armor = true; if (n >= 2) lo.big = true; if (n >= 3) { lo.robo = true; lo.twin = true; lo.maxB = (lo.maxB || 1) + 1; } } },
    { id: 'heli', icon: '🚁', name: 'Helikopter', cost: [260], need: ['hull', 2], lv: ['HELIKOPTER: fliegt über Mauern und Wasser · MG-Feuerstöße (3 Kugeln = 1 Treffer) · L2 wirft Bomben · hält 2 Treffer aus'], fx: (lo) => { lo.heli = true; } },
  ];
  const HULL_NAMES = ['Blechpanzer', 'Gepanzerter Blechpanzer', 'Großer Panzer', 'Kampfroboter'];
  const shopOk = (it, levels, room) => !(it.need && (levels[it.need[0]] || 0) < it.need[1]) && !(it.needAbil && room < 2);
  // Kombi-Boni: gelten für BEIDE Mäuse, wenn sich ihre Teile ergänzen (lohnt Absprache beim Einkauf)
  const COMBOS = [
    { id: 'konvoi', icon: '🚚', name: 'Konvoi', need: 'Beide: Motor Stufe 2', ok: (a, b) => (a.speed || 0) >= 2 && (b.speed || 0) >= 2, desc: 'beide +8 % schneller und mit Schutzhülle', fx: (lo) => { lo.speed = (lo.speed || 1) + 0.08; lo.armor = true; } },
    { id: 'schwarm', icon: '🚀', name: 'Raketenschwarm', need: 'Beide: Raketen', ok: (a, b) => (a.missile || 0) >= 1 && (b.missile || 0) >= 1, desc: 'jede Maus +1 Rakete pro Raum', fx: (lo) => { lo.missiles = (lo.missiles || 0) + 1; } },
    { id: 'wall', icon: '🛡️', name: 'Schutzwall', need: 'Eine: Abwehrschild · andere: Panzer-Ausbau', ok: (a, b) => ((a.guard || 0) >= 1 && (b.hull || 0) >= 1) || ((b.guard || 0) >= 1 && (a.hull || 0) >= 1), desc: 'jede Maus +1 Abwehrschild pro Raum', fx: (lo) => { lo.guards = (lo.guards || 0) + 1; } },
    { id: 'prall', icon: '🎱', name: 'Querschläger', need: 'Eine: Gummigeschosse · andere: Doppelrohr', ok: (a, b) => ((a.bounce || 0) >= 1 && (b.twin || 0) >= 1) || ((b.bounce || 0) >= 1 && (a.twin || 0) >= 1), desc: 'Schüsse beider Mäuse prallen 1× mehr ab', fx: (lo) => { lo.bounces = (lo.bounces || 1) + 1; } },
  ];
  const combosFor = (a, b) => b ? COMBOS.filter((c) => c.ok(a || {}, b || {})) : [];
  function loadoutFor(room, levels, partner) {
    const lo = { maxB: 1, bounces: 1, mines: 0, guards: 0, missiles: 0, speed: 1 }; let abil = false;
    levels = levels || {};
    for (const it of SHOP) { const n = Math.min(levels[it.id] || 0, it.cost.length); if (n) it.fx(lo, n); }
    for (const c of combosFor(levels, partner)) c.fx(lo);
    for (const u of UPGRADES) if (u.after < room) { Object.assign(lo, u.lo || {}); if (u.abil) abil = true; }
    lo.maxB = Math.min(lo.maxB, 7);
    return { lo, abil };
  }
  // ---------- Gespräche in den Räumen (Sprechblasen mit Brabbel-Stimmen) ----------
  // k = Krümel, f = Flocke, b = Baron Krawall, m = Mama Reh, p = Pünktchen
  const TALK = {
    'Waldrand': { start: [['k', 'Da! Die Kettenspuren vom Baron. Sie führen tief in den Wald.'], ['f', 'Dann nichts wie hinterher! Für Pünktchen!'], ['k', 'Und sammel unterwegs Käse ein. Daraus baue ich uns bessere Panzer.']],
      end: [['f', 'Hihi, die sind verpufft wie Seifenblasen!'], ['k', 'Vor jedem Raum öffnet △ die Käse-Werkstatt. Jeder kauft für seinen eigenen Panzer.']] },
    'Am Bach': { start: [['f', 'Wasser! Mäuse hassen nasse Pfoten.'], ['k', 'Unsere Schüsse fliegen einfach drüber. Und du nimmst die Stege.']] },
    'Pilzhain': { start: [['k', 'Schau mal, was ich aus einem Kronkorken gebastelt habe: eine EMP-Granate!'], ['f', 'Und ich hab mir einen Bohrer drangeschraubt. Brrrrrrr!'], ['k', 'Aber Vorsicht bei den roten Fässern …'], ['f', 'Rote Fässer? Klingt nach Spaß!'], ['k', 'Flocke!!']] },
    'Ritterlager': { start: [['f', 'Die haben ja Schilde vorne dran!'], ['k', 'Dann treffen wir sie von der Seite. Oder von hinten über die Bande.']] },
    'Klangtal': { start: [['k', 'Hörst du das? Die Steine singen.'], ['f', 'Ich hör nur meinen Magen knurren.'], ['k', 'Merk dir die Töne und schieß die Steine in der gleichen Reihenfolge ab.']] },
    'Hügelkette': { start: [['b', 'Hahaha! Ihr kleinen Nager kriegt mich nie!'], ['f', 'Da vorne war er! Gib Gas, Krümel!']] },
    'Brombeerpfad': { start: [['k', 'Er fährt zu seiner Burg. Wir müssen bis zur Flagge durchkommen!'], ['f', 'Autsch, Dornen. Gut, dass ich in einem Panzer sitze.']] },
    'Waldbrand!': { start: [['f', 'Riechst du das? Rauch!'], ['k', 'Der Baron hat den Wald angezündet! Schnell, nach rechts!']],
      doom: [['f', 'Unsere Panzer … völlig ausgebrannt.'], ['k', 'Zum Glück war da das Mauseloch. Das war knapp!'], ['f', 'Runter! Die Fuchs-Wächter vom Baron schleppen die Wracks weg!'], ['k', 'Hinterher. Aber leise. Ohne Panzer sind wir nur zwei kleine Mäuse.']] },
    'Fuchsbau': { start: [['k', 'Psst! Im hohen Gras sehen sie uns nicht.'], ['f', 'Und wenn doch?'], ['k', 'Dann laufen wir. Sehr schnell. Und fangen von vorne an.']],
      end: [['f', 'Da! Unsere Panzer! Die Schrauber haben sie sogar repariert.'], ['k', 'Und alles, was wir eingebaut haben, ist noch dran. Einsteigen!']] },
    'Schrauberwerkstatt': { start: [['f', 'Oha. Die Schrauber haben gemerkt, dass wir unsere Panzer zurückgeholt haben.'], ['k', 'Die reparieren sich gegenseitig. Wir schalten die Schrauber zuerst aus.']] },
    'Nebelwald': { start: [['k', 'Ich sehe kaum etwas. Achte auf die Spuren am Boden.'], ['f', 'Unsichtbare Panzer? Gruselig … Halt mal kurz meine Pfote.']] },
    'Bergfuß': { start: [['k', 'Brrr! Der Baron ist über den Bergpass geflohen.'], ['f', 'Hörst du das Grollen? Da oben löst sich Schnee!'], ['k', 'Ein roter Streifen heißt: Gleich rollt eine Lawine. Ein Schuss lässt sie zerplatzen.']] },
    'Lawinenhang': { start: [['f', 'Noch mehr Lawinen!'], ['k', 'Vielleicht können wir die Gegner da reinlocken …'], ['f', 'Du bist ganz schön gerissen, Krümel. Gefällt mir!']] },
    'Seilbahn': { start: [['k', 'Eine Schlucht! Da kommen wir nur mit der Gondel rüber.'], ['f', 'Erst die Gegner drüben erledigen. Schüsse fliegen über die Schlucht!'], ['k', 'Und dann alle beide rauf auf die Gondel.']] },
    'Gipfel': { start: [['r', 'Zwei Mäuse? Wie appetitlich! Mein Robo-Anzug zerquetscht euch!'], ['f', 'Ein Fuchs in einer Blechdose!'], ['k', 'Seine Kuppel ist zu. Aber wenn er gegen eine Wand kracht, klappt sie auf!']],
      end: [['f', 'Hihi, der schwebt am Fallschirm davon und schimpft!'], ['k', 'Von hier oben sieht man die Burg vom Baron. Da hinunter!']] },
    'Sumpfrand': { start: [['k', 'Igitt, ein Sumpf. Hier riecht es nach faulen Eiern.'], ['f', 'Aber schau mal: Im Schilf sieht uns keiner!'], ['k', 'Solange wir nicht schießen. Ein Schuss verrät uns sofort.'], ['f', 'Und der Schlamm? Der klebt an den Ketten!']] },
    'Krötenteich': { start: [['f', 'Da blubbert was im Wasser …'], ['k', 'Schnappkröten! Die tauchen ab und kommen woanders wieder hoch.'], ['k', 'Schieß, wenn sie oben sind. Oder ich hol sie mit der EMP-Granate raus.']] },
    'Schilfmeer': { start: [['k', 'Da drüben stehen Raketenwerfer. Gegen die kommen wir nicht an.'], ['f', 'Dann schleichen wir eben. Mit Panzern. Durchs Schilf. Bis zur Flagge!'], ['k', 'Und nicht schießen, Flocke.'], ['f', 'Nicht mal ein ganz kleines bisschen?'], ['k', 'Flocke!!']] },
    'Pumpwerk': { start: [['h', 'Halt! Hier wird nicht durchgefahren! Dieser Sumpf wird trockengelegt.'], ['h', 'Hier baue ich einen Parkplatz. Zwölf Spuren! Im Auftrag des Barons.'], ['f', 'Und wo sollen die Kröten wohnen?'], ['h', 'Kröten wählen nicht. Nächste Frage.'], ['k', 'Seine Pumpen geben ihm ein Kraftfeld. Erst die Pumpen kaputt machen, dann ist die Kuppel offen!']],
      end: [['h', 'Das wird ein Nachspiel haben! Ich beschwere mich beim Baron!'], ['f', 'Hihi, der schimpft sogar noch am Fallschirm.'], ['k', 'Die Kröten können bleiben. Und wir fahren weiter, dem Baron hinterher!']] },
    'Mondlichtung': { start: [['k', 'Stockfinster hier! Gut, dass ich Taschenlampen eingebaut habe.'], ['f', 'Die leuchten genau dahin, wo wir zielen!'], ['k', 'Gegner sehen wir nur im Licht. Oder kurz, wenn sie schießen.']] },
    'Schattenhain': { start: [['f', 'Krümel … da hinten leuchten Augen.'], ['k', 'Schattenschleicher! Im Licht erstarren sie.'], ['k', 'Leuchte sie an und schieß. Und lass dich bloß nicht anfassen!'], ['f', 'Mir ist ein bisschen kalt an den Pfoten.']] },
    'Laternenweg': { start: [['k', 'Ein Gitter. Und vier alte Laternen.'], ['f', 'Ich wette, wir müssen alle anzünden. Einfach draufschießen!']] },
    'Eulenturm': { start: [['u', 'Schuhuu! Wer schleicht da durch meinen Wald? Zwei kleine Mäuschen!'], ['f', 'Eine Eule im Blechanzug!'], ['u', 'Eulen fressen Mäuse. Das weiß doch jedes Kind!'], ['k', 'Wenn ein roter Kreis auftaucht, sofort weg da! Nach dem Sturzflug sitzt er benommen am Boden.']],
      end: [['u', 'Schuhu! Das war nicht fair! Zwei gegen einen!'], ['f', 'Hihi, und weg ist er am Fallschirm.'], ['k', 'Bald wird es hell. Weiter, dem Baron hinterher!']] },
    'Flussufer': { start: [['f', 'Ein Fluss! Und keine Brücke weit und breit.'], ['k', 'Kein Problem. Ich habe Schwimmkörper an unsere Panzer geschraubt!'], ['f', 'Wir sind ein Floß? Juhuu!'], ['k', 'Pass auf, die Strömung treibt uns mit.']] },
    'Stromschnellen': { start: [['k', 'Stromschnellen! Lass dich treiben und weich den Felsen aus.'], ['f', 'Bis zur Flagge am anderen Ende. Achterbahn auf dem Wasser!']] },
    'Biberdamm': { start: [['f', 'Ein Gitter vor der Tür. Und zwei gelbe Platten auf den Inseln.'], ['k', 'Wir müssen gleichzeitig draufstehen. Du links, ich rechts!']] },
    'Dampferanleger': { start: [['c', 'Halt! Dieser Fluss gehört jetzt mir. Mäuse haben hier Fahrverbot!'], ['c', 'Früher war alles besser. Vor allem ohne Mäuse.'], ['f', 'Ein Dampfer mit Glaskuppel!'], ['k', 'Ihre Treibminen! Schieß eine ab, wenn der Dampfer gerade daneben fährt.']],
      end: [['c', 'Unerhört! Mein schöner Dampfer! Das melde ich dem Baron!'], ['f', 'Hihi, die schwebt am Fallschirm davon und schimpft.'], ['k', 'Da hinten auf dem Hügel: die Burg vom Baron! Gleich haben wir ihn.']] },
    'Burgberg': { start: [['m', 'Da seid ihr ja, ihr tapferen Mäuse! Pünktchen ist beim alten Igel in Sicherheit.'], ['k', 'Mama Reh! Wie geht es ihr?'], ['m', 'Ihr Bein tut weh. Aber sie hat gesagt: Schnappt euch den Baron!'], ['j', 'Halali! Da ist ja das große Reh! Heute gehört es mir!'], ['m', 'Der schon wieder. Der Jäger vom Baron.'], ['f', 'Der hat ja ein Netz-Gewehr!'], ['k', 'Wenn sie im Netz hängt, schießen wir sie frei. Und dann: Anlauf, Mama Reh!']],
      end: [['j', 'Mein Hut! Mein schöner Hut! Das sag ich dem Baron!'], ['m', 'Danke, ihr zwei. Und jetzt: Schnappt ihn euch – für Pünktchen!'], ['f', 'Wird gemacht! Und danach Käse.'], ['k', 'Da oben ist die Burg. Gleich haben wir ihn!']] },
    'Vor der Burg': { start: [['b', 'Wer stört da meine Mittagsruhe? MÄUSE?!'], ['f', 'Wir kommen, Baron!'], ['k', 'Für Pünktchen!']] },
    'Burghof': { start: [['k', 'Nur noch der Burghof. Dann stehen wir vor ihm.'], ['f', 'Ich hab gar keine Angst. Nur ein kleines bisschen.']] },
    'Baron Krawall': { start: [['b', 'Zwei Mäuse gegen Baron Krawall? HAHAHA!'], ['k', 'Du hast Pünktchen wehgetan. Jetzt bist du dran!'], ['f', 'Und danach gibt es Käse!']] },
  };
  // Käse-Belohnungen
  const CHEESE = { room: 10, boss: 30 };
  const CHECKPOINTS = [0, 4, 9, 14, 19, 24, 29]; // Rastplätze: der Start und Raum 5, 10, 15, 20, 25, 30 (Zählung wie im Spiel angezeigt)

  // ---------- Zwischensequenzen (eigene Figuren: Rehkitz Pünktchen, Mama Reh, Baron Krawall) ----------
  const TAU = Math.PI * 2;
  const INTRO = [ // Zeiten passend zu den Einstellungen in cut3d.js (INTRO_SHOTS)
    { t: 0, d: 7, cap: 'Im Zauberwald lebt das kleine Rehkitz Pünktchen mit seiner Mama.' },
    { t: 7, d: 5.5, say: 'mama', cap: '„Ich hole uns schnell ein paar Beeren. Bleib schön hier, Pünktchen!“' },
    { t: 12.5, d: 4.5, cap: 'Pünktchen spielt mit einem Schmetterling …' },
    { t: 17, d: 3, cap: '… und der landet mitten auf ihrer Nase.' },
    { t: 20, d: 4.6, cap: 'Doch plötzlich bebt der Boden …' },
    { t: 24.6, d: 4.9, say: 'baron', cap: '„Hahaha! Ein Reh! Perfekt zum Zielüben!“' },
    { t: 29.5, d: 3.5, cap: '' },
    { t: 33, d: 3.5, say: 'baron', cap: '„HAHAHA! Baron Krawall trifft immer!“' },
    { t: 36.5, d: 5, cap: 'Hinter den Felsen haben zwei kleine Mäuse alles gesehen: Krümel und Flocke.' },
    { t: 41.5, d: 6, cap: 'Pünktchen ist verletzt! Mama Reh ist ganz traurig.' },
    { t: 47.5, d: 6.5, cap: 'Leise legt sie sich zu ihrem Kind und weicht nicht von seiner Seite.' },
    { t: 54, d: 4.5, cap: 'Das lassen Krümel und Flocke nicht zu!' },
    { t: 58.5, d: 5.5, cap: 'Schnell zu ihren Blechpanzern: Klappe auf und rein!' },
    { t: 64, d: 6.5, cap: 'Die Verfolgung beginnt!' },
  ];
  // Nur für die gezeichnete 2D-Ersatzfassung (ohne WebGL): neue Zeit -> Zeit der ursprünglichen Choreografie.
  // Dort tauchen die Mäuse erst nach Mamas Rückkehr auf, deshalb springt die Zuordnung einmal zurück.
  const INTRO_MAP = [[0, 7, 0, 5], [7, 12.5, 5, 9.5], [12.5, 20, 9.5, 13], [20, 24.6, 13, 16], [24.6, 29.5, 16, 20], [29.5, 30.9, 20, 20.6], [30.9, 33, 20.6, 22.5], [33, 36.5, 22.5, 26], [36.5, 41.5, 30.5, 32], [41.5, 47.5, 26, 30.5], [47.5, 54, 30.5, 30.5], [54, 58.5, 32, 35], [58.5, 70.5, 35, 42.5]];
  function introOld(t) { for (const [a, b, c, d] of INTRO_MAP) if (t < b) return c + (Math.max(t, a) - a) / (b - a) * (d - c); return 42.5 + (t - 70.5); }
  const OUTRO = [
    { t: 0, d: 4.5, say: 'baron', cap: '„Mein schöner Panzer! Mamaaa!“' },
    { t: 4.5, d: 5, cap: 'Baron Krawall sitzt im Matsch – und wird nie wieder auf Rehe schießen.' },
    { t: 9.5, d: 6.5, cap: 'Schnell ins Waldkrankenhaus! Pünktchen bekommt einen dicken Verband.' },
    { t: 16, d: 6, cap: 'Ein paar Tage später: Pünktchen ist wieder gesund! Danke, ihr zwei mutigen Mäuse!' },
    { t: 22, d: 7, cap: 'Und dann feiert der ganze Wald – das große Tanzfest!' },
    { t: 29, d: 5.5, cap: 'ENDE' },
  ];
  // Sammelsachen: in jedem dieser Räume liegt ein Geschenk versteckt (meist in der hintersten Ecke)
  const COLLECT = [
    { id: 'zipfel', kind: 'hat', icon: '🧶', name: 'Zipfelmütze', room: 1 },
    { id: 'snip1', kind: 'snip', icon: '📜', name: 'Tagebuch, Seite 1', room: 2, text: 'Liebes Tagebuch, heute habe ich mir einen neuen Panzer gekauft. Er ist lila. Lila ist die Farbe der Sieger.' },
    { id: 'streifen', kind: 'paint', icon: '🏁', name: 'Rennstreifen', room: 3 },
    { id: 'blumen', kind: 'hat', icon: '🌼', name: 'Blumenkranz', room: 5 },
    { id: 'punkte', kind: 'paint', icon: '🔴', name: 'Tupfen-Lack', room: 6 },
    { id: 'snip2', kind: 'snip', icon: '📜', name: 'Tagebuch, Seite 2', room: 9, text: 'Liebes Tagebuch, zwei Mäuse verfolgen mich. MÄUSE! Ich habe mich unter der Bettdecke versteckt. Nur ganz kurz.' },
    { id: 'muetze', kind: 'hat', icon: '🧢', name: 'Pudelmütze', room: 12 },
    { id: 'tarn', kind: 'paint', icon: '🌿', name: 'Tarnmuster', room: 13 },
    { id: 'snip3', kind: 'snip', icon: '📜', name: 'Tagebuch, Seite 3', room: 16, text: 'Liebes Tagebuch, der Minister will den Sumpf zubetonieren. Er sagt, Kröten seien „nicht mehr zeitgemäß“. Ich mag ihn.' },
    { id: 'pirat', kind: 'hat', icon: '🏴‍☠️', name: 'Piratenhut', room: 17 },
    { id: 'flammen', kind: 'paint', icon: '🔥', name: 'Flammen-Lack', room: 20 },
    { id: 'snip4', kind: 'snip', icon: '📜', name: 'Tagebuch, Seite 4', room: 21, text: 'Liebes Tagebuch, ich habe Angst im Dunkeln. Das darf aber niemand wissen. Auch nicht der Uhu.' },
    { id: 'krone', kind: 'hat', icon: '👑', name: 'Krönchen', room: 24 },
    { id: 'snip5', kind: 'snip', icon: '📜', name: 'Tagebuch, Seite 5', room: 25, text: 'Liebes Tagebuch, vielleicht war das mit dem Reh keine gute Idee. Mama sagt, man schießt nicht auf Tiere. Mama hat immer recht.' },
    { id: 'gold', kind: 'paint', icon: '✨', name: 'Goldlack', room: 29 },
  ];
  COLLECT.forEach((c) => { ROOMS[c.room].secret = c.id; });
  // Nebenmissionen: In diesen Räumen sitzt ein Waldtier im Käfig (Kartenzeichen 'j'). Drei Treffer der Spieler öffnen ihn.
  // Befreite Tiere warten im Tierlager und schenken bei jedem Besuch Käse. Auf den Igel schießt der Baron bei seinem Auftritt
  // (hurt): Er ist verletzt, lässt sich aber trotzdem befreien und wird im Lager gesund gepflegt.
  const ANIMALS = [
    { id: 'hase', kind: 'hare', name: 'Hoppel', art: 'der Hase', acc: 'den Hasen', icon: '🐇', room: 2 },
    { id: 'murmel', kind: 'marmot', name: 'Pfiff', art: 'das Murmeltier', acc: 'das Murmeltier', icon: '🐾', room: 13 },
    { id: 'igel', kind: 'hedgehog', name: 'Stups', art: 'der Igel', acc: 'den Igel', icon: '🦔', room: 15, hurt: true },
    { id: 'waschbaer', kind: 'raccoon', name: 'Rocco', art: 'der Waschbär', acc: 'den Waschbären', icon: '🦝', room: 20 },
    { id: 'biber', kind: 'beaver', name: 'Nager', art: 'der Biber', acc: 'den Biber', icon: '🦫', room: 25 },
    { id: 'eichhorn', kind: 'squirrel', name: 'Nussi', art: 'das Eichhörnchen', acc: 'das Eichhörnchen', icon: '🐿️', room: 28 },
  ];
  ANIMALS.forEach((a) => { ROOMS[a.room].animal = a; });
  const CAMPS = [11, 15, 19, 23, 27, 30]; // Besuch im Tierlager: vor jedem neuen Kapitel und vor dem Endkampf
  const CAMP_GIFT = 8; // Käse je befreitem Tier und Besuch, für jeden Spieler
  // Cliffhanger am Kapitelende: der Baron flieht weiter, und man sieht, was als Nächstes wartet
  const CLIFF = {
    berg: [{ t: 0, d: 3.6, cap: 'Währenddessen am Bergpass …' }, { t: 3.6, d: 2.6, say: 'baron', cap: '„Hahaha! Über den Bergpass kriegt ihr mich nie!“' }, { t: 6.2, d: 2.8, cap: 'Sein Lachen hallt durch die Berge. Hoch oben knirscht der Schnee …' }, { t: 9.0, d: 2.6, say: 'baron', cap: '„Oh, oh. Nichts wie weg!“' }, { t: 11.6, d: 3.4, cap: 'Zu spät! Die Lawine versperrt den Weg über den Pass.' }],
    sumpf: [{ t: 0, d: 3.6, cap: 'Währenddessen im Nebelsumpf …' }, { t: 3.6, d: 2.8, say: 'baron', cap: '„Im Sumpf wartet mein Freund, der Minister. Hahaha!“' }, { t: 6.4, d: 2.9, cap: 'Hinter ihm blubbert es im trüben Wasser …' }, { t: 9.3, d: 2.4, say: 'baron', cap: '„Iiih! Eine Kröte! Schnell weg hier!“' }, { t: 11.7, d: 3.3, cap: 'Im Nebel stampfen riesige Pumpen. Und im Wasser lauert etwas.' }],
    nacht: [{ t: 0, d: 3.6, cap: 'Währenddessen im finsteren Wald …' }, { t: 3.6, d: 2.8, say: 'baron', cap: '„Gleich wird es dunkel. Und im Dunkeln wartet mein gefiederter Freund!“' }, { t: 6.4, d: 2.9, cap: 'Eine Laterne nach der anderen erlischt. Im Baum öffnen sich zwei gelbe Augen …' }, { t: 9.3, d: 2.4, say: 'baron', cap: '„Uhu Unhold! Hast du mich erschreckt!“' }, { t: 11.7, d: 3.3, cap: 'Krümel und Flocke knipsen ihre Lämpchen an. Überall im Dunkeln blinzelt es.' }],
    fluss: [{ t: 0, d: 3.5, cap: 'Währenddessen am wilden Fluss …' }, { t: 3.5, d: 2.9, say: 'baron', cap: '„Ahoi! Die Kapitänin bringt mich sicher über den Fluss!“' }, { t: 6.4, d: 2.6, cap: 'Der Raddampfer wartet schon am Anleger.' }, { t: 9.0, d: 2.6, say: 'baron', cap: '„Leinen los! Hahaha!“' }, { t: 11.6, d: 3.4, cap: 'Zu spät! Aber da treibt ein altes Floß vorbei …' }],
    burg: [{ t: 0, d: 3.5, cap: 'Währenddessen an der Burg von Baron Krawall …' }, { t: 3.5, d: 3.0, say: 'baron', cap: '„Endlich zu Hause! Da kommen die Mäuse niemals rein!“' }, { t: 6.5, d: 2.7, cap: 'Das Fallgitter rasselt herunter.' }, { t: 9.2, d: 2.4, cap: 'Und die Zugbrücke geht hoch.' }, { t: 11.6, d: 3.4, cap: 'Die Burg ist riesig. Aber aufgeben? Niemals!' }],
  };
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function scene(c, W, H, t, night) {
    // Himmel, Sonne, Hügel, Bäume, Wiese
    const sky = c.createLinearGradient(0, 0, 0, H * 0.7);
    sky.addColorStop(0, night ? '#2a2f5a' : '#8fd3ff'); sky.addColorStop(1, night ? '#f7a26b' : '#fff1c9');
    c.fillStyle = sky; c.fillRect(0, 0, W, H);
    c.fillStyle = night ? '#ffd27a' : '#fff6b0'; c.beginPath(); c.arc(W * 0.8, H * 0.2, H * 0.08, 0, TAU); c.fill();
    c.globalAlpha = 0.35; c.beginPath(); c.arc(W * 0.8, H * 0.2, H * 0.14, 0, TAU); c.fill(); c.globalAlpha = 1;
    for (let i = 0; i < 4; i++) { c.fillStyle = 'rgba(255,255,255,.85)'; const cx = ((W * (0.15 + i * 0.27) + t * 12 * (i + 1)) % (W + 200)) - 100, cy = H * (0.12 + (i % 2) * 0.08); c.beginPath(); c.arc(cx, cy, H * 0.04, 0, TAU); c.arc(cx + H * 0.05, cy - H * 0.02, H * 0.05, 0, TAU); c.arc(cx + H * 0.1, cy, H * 0.035, 0, TAU); c.fill(); }
    c.fillStyle = '#8cc47a'; c.beginPath(); c.moveTo(0, H * 0.62); for (let x = 0; x <= W; x += W / 8) c.quadraticCurveTo(x + W / 16, H * (0.5 + 0.04 * Math.sin(x)), x + W / 8, H * 0.6); c.lineTo(W, H); c.lineTo(0, H); c.fill();
    for (let i = 0; i < 9; i++) { // Bäume im Hintergrund
      const x = W * (i / 8) + (i % 2) * 30, y = H * 0.6, r = H * (0.1 + (i % 3) * 0.02);
      c.fillStyle = '#7a5230'; c.fillRect(x - r * 0.12, y - r * 0.4, r * 0.24, r * 0.9);
      c.fillStyle = ['#3f8a45', '#4f9a4e', '#367a3d'][i % 3]; c.beginPath(); c.arc(x, y - r * 0.8, r, 0, TAU); c.arc(x - r * 0.6, y - r * 0.4, r * 0.7, 0, TAU); c.arc(x + r * 0.6, y - r * 0.45, r * 0.7, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,255,255,.15)'; c.beginPath(); c.arc(x - r * 0.3, y - r * 1.1, r * 0.4, 0, TAU); c.fill();
    }
    const g = c.createLinearGradient(0, H * 0.68, 0, H); g.addColorStop(0, '#6fbf4f'); g.addColorStop(1, '#4a9a3a');
    c.fillStyle = g; c.fillRect(0, H * 0.68, W, H * 0.32);
    for (let i = 0; i < 70; i++) { const x = (i * 97.3) % W, y = H * 0.7 + ((i * 53.1) % (H * 0.28)); c.fillStyle = ['#fff6d6', '#ffd34d', '#f2a7c3', '#c9b6ff'][i % 4]; c.beginPath(); c.arc(x, y, H * 0.006, 0, TAU); c.fill(); }
  }
  function deer(c, x, y, s, o) { // Seitenansicht, kindlicher Stil; o: {mama, step, look, hurt, bandage, flip, hop}
    c.save(); c.translate(x, y - (o.hop || 0) * s * 0.3); c.scale(o.flip ? -s : s, s);
    const body = o.mama ? '#a8652e' : '#c8803e', belly = '#f4dcb8';
    const leg = (lx, ph) => { const a = Math.sin(ph) * 0.35; c.save(); c.translate(lx, 0.15); c.rotate(a); c.fillStyle = shade2(body, -0.15); rr(c, -0.05, 0, 0.1, 0.5, 0.05); c.fill(); c.fillStyle = '#3a2614'; c.fillRect(-0.05, 0.45, 0.1, 0.06); c.restore(); };
    if (o.hurt) { c.rotate(0.15); c.translate(0, 0.35); }
    const st = o.step || 0;
    if (!o.hurt) { leg(-0.35, st); leg(0.3, st + Math.PI); }
    c.fillStyle = body; c.beginPath(); c.ellipse(0, 0, 0.55, 0.3, 0, 0, TAU); c.fill(); // Körper
    c.fillStyle = belly; c.beginPath(); c.ellipse(0.05, 0.12, 0.38, 0.14, 0, 0, TAU); c.fill();
    if (!o.mama) { c.fillStyle = '#fff6e6'; for (const [sx, sy] of [[-0.25, -0.12], [-0.05, -0.18], [0.15, -0.1], [-0.35, 0], [0.3, -0.15]]) { c.beginPath(); c.arc(sx, sy, 0.05, 0, TAU); c.fill(); } }
    if (!o.hurt) { leg(-0.2, st + 1); leg(0.42, st + 4); }
    c.fillStyle = belly; c.beginPath(); c.ellipse(-0.55, -0.1, 0.08, 0.06, -0.5, 0, TAU); c.fill(); // Schwänzchen
    // Hals und Kopf
    c.fillStyle = body; c.beginPath(); c.moveTo(0.35, -0.1); c.quadraticCurveTo(0.5, -0.45, 0.55, -0.55); c.lineTo(0.7, -0.45); c.quadraticCurveTo(0.6, -0.2, 0.5, 0); c.fill();
    const hy = -0.62 + (o.look || 0) * 0.05;
    c.beginPath(); c.ellipse(0.65, hy, 0.24, 0.2, 0.2, 0, TAU); c.fill();
    c.beginPath(); c.ellipse(0.86, hy + 0.06, 0.12, 0.09, 0.3, 0, TAU); c.fill();
    c.fillStyle = '#2a1a10'; c.beginPath(); c.arc(0.96, hy + 0.04, 0.035, 0, TAU); c.fill(); // Nase
    for (const ex of [0.45, 0.6]) { c.fillStyle = body; c.save(); c.translate(ex, hy - 0.15); c.rotate(-0.6 + ex); c.beginPath(); c.ellipse(0, -0.1, 0.07, 0.17, 0, 0, TAU); c.fill(); c.fillStyle = '#f2b8a0'; c.beginPath(); c.ellipse(0, -0.1, 0.035, 0.11, 0, 0, TAU); c.fill(); c.restore(); }
    if (o.hurt && !o.bandage) { c.strokeStyle = '#2a1a10'; c.lineWidth = 0.03; c.beginPath(); c.moveTo(0.64, hy - 0.06); c.lineTo(0.74, hy + 0.02); c.moveTo(0.74, hy - 0.06); c.lineTo(0.64, hy + 0.02); c.stroke(); }
    else { c.fillStyle = '#1a1010'; c.beginPath(); c.ellipse(0.7, hy - 0.02, 0.07, 0.085, 0, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(0.72, hy - 0.05, 0.025, 0, TAU); c.fill(); }
    if (o.mama && o.sad) { c.fillStyle = '#7fd0ff'; c.beginPath(); c.ellipse(0.74, hy + 0.1, 0.02, 0.04, 0, 0, TAU); c.fill(); }
    if (o.bandage) { c.fillStyle = '#ffffff'; c.save(); c.translate(0.6, hy - 0.12); c.rotate(-0.3); c.fillRect(-0.12, -0.035, 0.24, 0.07); c.fillStyle = '#e5484d'; c.fillRect(-0.02, -0.035, 0.04, 0.07); c.restore(); }
    if (!o.mama && !o.hurt) { c.fillStyle = 'rgba(240,120,130,.5)'; c.beginPath(); c.arc(0.78, hy + 0.08, 0.04, 0, TAU); c.fill(); }
    c.restore();
  }
  function shade2(hex, f) { const n = parseInt(hex.slice(1), 16); let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255; r *= 1 + f; g *= 1 + f; b *= 1 + f; return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')'; }
  function sideTank(c, x, y, s, o) { // o: {color, baron, flip, odo, aim, laugh, smoke, key}
    c.save(); c.translate(x, y); c.scale(o.flip ? -s : s, s);
    c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(0, 0.32, 0.75, 0.08, 0, 0, TAU); c.fill();
    c.fillStyle = '#2a2a2e'; rr(c, -0.65, 0.05, 1.3, 0.28, 0.14); c.fill(); // Kette
    c.fillStyle = '#55555c'; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(-0.48 + i * 0.24, 0.19, 0.08, 0, TAU); c.fill(); }
    c.strokeStyle = '#6a6a72'; c.lineWidth = 0.02; const off = ((o.odo || 0) * 0.5) % 0.12; for (let k = -0.6 + off; k < 0.6; k += 0.12) { c.beginPath(); c.moveTo(k, 0.05); c.lineTo(k, 0.09); c.stroke(); }
    const col = o.color; const g = c.createLinearGradient(0, -0.35, 0, 0.1); g.addColorStop(0, shade2(col, 0.25) === 'x' ? col : lighten(col, 0.3)); g.addColorStop(1, shade2(col, -0.3));
    c.fillStyle = g; rr(c, -0.6, -0.22, 1.2, 0.3, 0.1); c.fill();
    c.fillStyle = lighten(col, 0.15); rr(c, -0.28, -0.48, 0.56, 0.3, 0.12); c.fill(); // Turm
    c.save(); c.translate(0.2, -0.35); c.rotate(o.aim || 0); c.fillStyle = shade2(col, -0.2); rr(c, 0, -0.05, 0.55, 0.1, 0.04); c.fill(); c.fillStyle = '#1a1a1a'; c.beginPath(); c.arc(0.55, 0, 0.04, 0, TAU); c.fill(); c.restore();
    c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-0.5, -0.2, 1.0, 0.04);
    if (o.key) { c.fillStyle = '#e8c252'; c.save(); c.translate(-0.68, -0.15); c.scale(1, Math.abs(Math.sin((o.odo || 0) * 3)) + 0.2); c.beginPath(); c.ellipse(-0.06, -0.07, 0.05, 0.06, 0, 0, TAU); c.ellipse(-0.06, 0.07, 0.05, 0.06, 0, 0, TAU); c.fill(); c.restore(); }
    if (o.baron) { // Kopf aus der Luke
      c.save(); c.translate(0, -0.62);
      c.fillStyle = '#ffd9b8'; c.beginPath(); c.arc(0, 0, 0.16, 0, TAU); c.fill();
      c.fillStyle = '#3a2f55'; c.beginPath(); c.arc(0, -0.04, 0.17, Math.PI, 0); c.fill(); c.fillStyle = '#e8c252'; c.beginPath(); c.moveTo(-0.03, -0.2); c.lineTo(0, -0.33); c.lineTo(0.03, -0.2); c.fill();
      c.fillStyle = '#1a1010'; c.beginPath(); c.arc(0.06, 0.0, 0.025, 0, TAU); c.fill();
      c.strokeStyle = '#1a1010'; c.lineWidth = 0.03; c.beginPath(); c.moveTo(0.0, -0.06); c.lineTo(0.1, -0.03); c.stroke();
      c.fillStyle = '#1a1010'; c.beginPath(); c.moveTo(0.02, 0.06); c.quadraticCurveTo(0.12, 0.02, 0.22, 0.08); c.quadraticCurveTo(0.12, 0.1, 0.02, 0.09); c.quadraticCurveTo(-0.08, 0.1, -0.16, 0.08); c.quadraticCurveTo(-0.08, 0.02, 0.02, 0.06); c.fill();
      if (o.laugh) { c.fillStyle = '#6a1010'; c.beginPath(); c.ellipse(0.04, 0.12, 0.05, 0.03 + 0.02 * Math.abs(Math.sin(o.laugh * 20)), 0, 0, TAU); c.fill(); }
      if (o.cry) { c.fillStyle = '#7fd0ff'; c.beginPath(); c.arc(0.09, 0.05 + (o.cry * 2 % 0.15), 0.02, 0, TAU); c.fill(); }
      c.restore();
    }
    if (o.smoke) { for (let k = 0; k < 4; k++) { const ph = (o.smoke * 0.6 + k / 4) % 1; c.fillStyle = 'rgba(80,80,85,' + (0.5 * (1 - ph)) + ')'; c.beginPath(); c.arc(-0.2 + k * 0.1 + ph * 0.2, -0.5 - ph * 0.8, 0.08 + ph * 0.15, 0, TAU); c.fill(); } }
    c.restore();
  }
  function lighten(hex, f) { const n = parseInt(hex.slice(1), 16); let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255; r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')'; }
  function bubble(c, x, y, text, W) {
    c.save(); c.font = '800 ' + Math.round(W * 0.022) + 'px system-ui, -apple-system, sans-serif';
    const w = c.measureText(text).width + W * 0.03, h = W * 0.045;
    c.fillStyle = 'rgba(255,255,255,.95)'; rr(c, x - w / 2, y - h, w, h, h * 0.4); c.fill();
    c.beginPath(); c.moveTo(x - 10, y); c.lineTo(x, y + 16); c.lineTo(x + 10, y); c.fill();
    c.fillStyle = '#2a1a10'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, x, y - h / 2); c.restore();
  }
  function caption(c, W, H, text, k) {
    if (!text) return;
    c.save(); c.globalAlpha = Math.min(1, k * 3);
    const fs = Math.round(W * 0.024); c.font = '700 ' + fs + 'px system-ui, -apple-system, sans-serif';
    const g = c.createLinearGradient(0, H * 0.8, 0, H); g.addColorStop(0, 'rgba(10,8,20,0)'); g.addColorStop(0.4, 'rgba(10,8,20,.7)'); g.addColorStop(1, 'rgba(10,8,20,.85)');
    c.fillStyle = g; c.fillRect(0, H * 0.78, W, H * 0.22);
    c.fillStyle = '#fff8e8'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 8;
    c.fillText(text, W / 2, H * 0.9); c.restore();
  }
  function beatAt(list, t) { let b = list[0]; for (const x of list) if (t >= x.t) b = x; return b; }
  // Intro: t in Sekunden. colors = Panzerfarben der Spieler
  function drawIntro(c, W, H, tn, colors) {
    const t = introOld(tn);
    const s = H * 0.16, gy = H * 0.78;
    let shake = 0; if (t > 13 && t < 16) shake = Math.sin(t * 60) * H * 0.006 * (t - 13);
    if (t > 20.6 && t < 21.4) shake = Math.sin(t * 80) * H * 0.02;
    c.save(); c.translate(shake, 0);
    scene(c, W, H, t, false);
    // Schmetterling
    if (t > 8 && t < 16) { const bx = W * 0.62 + Math.sin(t * 1.3) * W * 0.06, by = H * 0.55 + Math.sin(t * 3) * H * 0.04, f = Math.abs(Math.sin(t * 14)); c.fillStyle = '#ff7ab8'; c.beginPath(); c.ellipse(bx - 8 * f, by, 10 * f, 7, 0, 0, TAU); c.ellipse(bx + 8 * f, by, 10 * f, 7, 0, 0, TAU); c.fill(); c.fillStyle = '#3a2030'; c.fillRect(bx - 1.5, by - 7, 3, 14); }
    // Mama
    let mx = W * 0.45, mflip = false, mstep = 0, msad = false;
    if (t > 7 && t < 26) { mx = W * 0.45 + (t - 7) * W * 0.12; mstep = t * 8; }
    if (t >= 26) { mx = Math.max(W * 0.66, W * 1.1 - (t - 26) * W * 0.25); mflip = true; mstep = mx > W * 0.66 ? t * 8 : 0; msad = mx <= W * 0.67; }
    if (mx < W * 1.1) deer(c, mx, gy - s * 0.35, s * 1.25, { mama: true, step: mstep, flip: mflip, sad: msad });
    if (t >= 26 && t < 28 && mx > W * 0.7) { c.fillStyle = '#7a3fa0'; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(mx - 40 + i * 12, gy - s * 0.3, 7, 0, TAU); c.fill(); } }
    if (t >= 27.5) { c.fillStyle = '#7a3fa0'; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(W * 0.74 + i * 14, gy + 12 + (i % 2) * 6, 7, 0, TAU); c.fill(); } }
    // Pünktchen
    const hurt = t >= 21;
    const px = W * 0.55 + (t > 9 && t < 13 ? Math.sin((t - 9) * 2) * W * 0.04 : 0), hop = t > 9 && t < 13 ? Math.abs(Math.sin(t * 5)) : 0;
    deer(c, px, gy - s * 0.2, s * 0.8, { step: t > 9 && t < 13 ? t * 10 : 0, hop, hurt, look: t > 13 && t < 21 ? -1 : 0, flip: t > 15 && t < 21 });
    if (hurt) for (let k = 0; k < 3; k++) { const a = t * 3 + k * TAU / 3; c.fillStyle = '#fff27a'; c.beginPath(); c.arc(px + s * 0.5 + Math.cos(a) * s * 0.25, gy - s * 0.6 + Math.sin(a) * s * 0.08, 6, 0, TAU); c.fill(); }
    // Baron
    if (t > 14 && t < 27) {
      const bx = t < 18 ? -W * 0.2 + (t - 14) * W * 0.12 : t < 22.5 ? W * 0.28 : W * 0.28 + (t - 22.5) * W * 0.25;
      const laugh = (t > 16 && t < 20) || t > 22.5 ? t : 0;
      sideTank(c, bx, gy - s * 0.1, s * 1.3, { color: '#4a3b6b', baron: true, odo: bx / 40, laugh, aim: t > 18 && t < 21 ? -0.05 : 0.08 });
      if (t > 16 && t < 20) bubble(c, bx + s * 0.2, gy - s * 1.35, 'Hahaha! Ein Reh!', W);
      if (t > 22.5 && t < 26) bubble(c, bx + s * 0.2, gy - s * 1.35, 'HAHAHA!', W);
      if (t > 20 && t < 20.6) { const k = (t - 20) / 0.6, sx = bx + s * 1.0 + (px - bx - s * 1.0) * k; c.fillStyle = '#1a1a1a'; c.beginPath(); c.arc(sx, gy - s * 0.55, 8, 0, TAU); c.fill(); }
      if (t > 20.6 && t < 22) { const k = (t - 20.6) / 1.4; c.fillStyle = 'rgba(255,200,80,' + (1 - k) + ')'; c.beginPath(); c.arc(px, gy - s * 0.3, s * (0.4 + k * 0.6), 0, TAU); c.fill(); c.fillStyle = 'rgba(200,200,200,' + (0.8 - k * 0.8) + ')'; c.beginPath(); c.arc(px + 20, gy - s * 0.5 - k * 40, s * (0.3 + k * 0.5), 0, TAU); c.fill(); }
    }
    // Die zwei Blechpanzer
    if (t > 30.5) {
      const k = Math.min(1, (t - 30.5) / 2.5);
      sideTank(c, -W * 0.1 + k * W * 0.22, gy + s * 0.15, s * 0.8, { color: colors[0], odo: k * 10, key: true, aim: Math.sin(t * 2) * 0.1 });
      sideTank(c, -W * 0.2 + k * W * 0.2, gy + s * 0.45, s * 0.8, { color: colors[1], odo: k * 10, key: true, aim: Math.sin(t * 2 + 1) * 0.1 });
      // Büsche vorne
      c.fillStyle = '#3f8a45'; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(W * 0.02 + i * W * 0.05, H * 0.98, H * 0.07, 0, TAU); c.fill(); }
      if (t > 33) bubble(c, W * 0.15, gy - s * 0.6, 'Los, hinterher!', W);
    }
    c.restore();
    const b = beatAt(INTRO, tn); caption(c, W, H, b.cap, tn - b.t);
  }
  function drawOutro(c, W, H, t, colors) {
    const s = H * 0.16, gy = H * 0.78;
    scene(c, W, H, t, t < 9.5);
    if (t < 9.5) {
      c.fillStyle = '#6b4a2a'; c.beginPath(); c.ellipse(W * 0.5, gy + s * 0.2, s * 1.6, s * 0.25, 0, 0, TAU); c.fill(); // Matschpfütze
      sideTank(c, W * 0.3, gy, s * 1.3, { color: '#3a3040', smoke: t, odo: 0 });
      // Baron sitzt im Matsch und weint
      c.save(); c.translate(W * 0.5, gy + s * 0.05);
      c.fillStyle = '#4a3b6b'; rr(c, -s * 0.25, -s * 0.5, s * 0.5, s * 0.5, s * 0.15); c.fill();
      c.fillStyle = '#ffd9b8'; c.beginPath(); c.arc(0, -s * 0.7, s * 0.22, 0, TAU); c.fill();
      c.fillStyle = '#1a1010'; c.beginPath(); c.ellipse(0, -s * 0.6, s * 0.18, s * 0.05, 0, 0, TAU); c.fill();
      c.strokeStyle = '#1a1010'; c.lineWidth = 3; c.beginPath(); c.arc(-s * 0.08, -s * 0.74, s * 0.04, 0, Math.PI); c.arc(s * 0.08, -s * 0.74, s * 0.04, 0, Math.PI); c.stroke();
      c.fillStyle = '#7fd0ff'; for (const sx of [-1, 1]) { const ph = (t * 2) % 1; c.beginPath(); c.arc(sx * s * 0.12, -s * 0.7 + ph * s * 0.4, 5, 0, TAU); c.fill(); }
      c.restore();
      if (t < 4.5) bubble(c, W * 0.5, gy - s * 1.05, 'Mamaaa!', W);
      sideTank(c, W * 0.75, gy + s * 0.1, s * 0.8, { color: colors[0], key: true, odo: t, flip: true });
      sideTank(c, W * 0.88, gy + s * 0.4, s * 0.8, { color: colors[1], key: true, odo: t, flip: true });
    } else if (t < 16) { // Waldkrankenhaus
      const k = t - 9.5;
      c.save(); c.translate(W * 0.36, gy);
      c.fillStyle = '#f4f1ea'; c.fillRect(-s * 1.3, -s * 1.5, s * 2.6, s * 1.5);
      c.fillStyle = '#d8352a'; c.beginPath(); c.moveTo(-s * 1.5, -s * 1.5); c.lineTo(0, -s * 2.3); c.lineTo(s * 1.5, -s * 1.5); c.closePath(); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(0, -s * 1.15, s * 0.28, 0, TAU); c.fill();
      c.fillStyle = '#d8352a'; c.fillRect(-s * 0.18, -s * 1.2, s * 0.36, s * 0.1); c.fillRect(-s * 0.05, -s * 1.33, s * 0.1, s * 0.36);
      c.fillStyle = '#6a8ab0'; c.fillRect(-s * 0.25, -s * 0.8, s * 0.5, s * 0.8);
      c.fillStyle = '#bfe4ff'; for (const wx of [-0.9, 0.55]) c.fillRect(wx * s, -s * 1.0, s * 0.35, s * 0.3);
      c.restore();
      c.fillStyle = '#8a6a4a'; c.fillRect(W * 0.55, gy - s * 0.35, s * 1.5, s * 0.1); c.fillRect(W * 0.55, gy - s * 0.35, s * 0.08, s * 0.35); c.fillRect(W * 0.55 + s * 1.42, gy - s * 0.35, s * 0.08, s * 0.35);
      c.fillStyle = '#fff'; c.fillRect(W * 0.55, gy - s * 0.45, s * 1.5, s * 0.12);
      deer(c, W * 0.55 + s * 0.75, gy - s * 0.75, s * 0.7, { bandage: true, step: 0 });
      c.fillStyle = '#7ab8ff'; rr(c, W * 0.55 + s * 0.3, gy - s * 0.58, s * 1.1, s * 0.22, s * 0.08); c.fill();
      for (let i = 0; i < 5; i++) { const q = (k * 0.4 + i / 5) % 1; c.globalAlpha = Math.sin(q * Math.PI); c.fillStyle = '#ff6f9a'; c.font = Math.round(s * 0.3) + 'px sans-serif'; c.fillText('♥', W * 0.6 + i * s * 0.25, gy - s * (1.1 + q)); } c.globalAlpha = 1;
      deer(c, W * 0.82, gy - s * 0.35, s * 1.1, { mama: true, step: 0, flip: true });
    } else if (t < 22) {
      const k = t - 16;
      deer(c, W * 0.42, gy - s * 0.35, s * 1.25, { mama: true, step: 0 });
      deer(c, W * 0.58, gy - s * 0.2, s * 0.8, { bandage: true, hop: Math.abs(Math.sin(k * 4)), step: k * 10 });
      sideTank(c, W * 0.2, gy + s * 0.2, s * 0.8, { color: colors[0], key: true, odo: k, aim: -0.3 });
      sideTank(c, W * 0.82, gy + s * 0.3, s * 0.8, { color: colors[1], key: true, odo: k, flip: true, aim: -0.3 });
      for (let i = 0; i < 12; i++) { const a = k * 0.8 + i; c.fillStyle = 'rgba(255,240,150,' + (0.5 + 0.5 * Math.sin(k * 3 + i)) + ')'; c.beginPath(); c.arc(W * (0.1 + (i * 0.077) % 0.8) + Math.sin(a) * 30, H * (0.3 + (i * 0.13) % 0.35) + Math.cos(a) * 20, 5, 0, TAU); c.fill(); }
    } else { // Tanzfest
      const k = t - 22, b = Math.abs(Math.sin(k * Math.PI * 2.1));
      deer(c, W * 0.38, gy - s * 0.35 - b * s * 0.15, s * 1.25, { mama: true, step: k * 6 });
      deer(c, W * 0.58, gy - s * 0.2 - b * s * 0.35, s * 0.8, { hop: b, step: k * 10, flip: Math.sin(k * 2) < 0 });
      sideTank(c, W * 0.18, gy + s * 0.2 - b * s * 0.2, s * 0.8, { color: colors[0], key: true, odo: k * 3, aim: Math.sin(k * 4) * 0.5 });
      sideTank(c, W * 0.82, gy + s * 0.3 - b * s * 0.2, s * 0.8, { color: colors[1], key: true, odo: k * 3, flip: true, aim: Math.sin(k * 4 + 1) * 0.5 });
      const cols = ['#ff4f9a', '#ffd34d', '#4fc3ff', '#7dff8a', '#b38cff'];
      for (let i = 0; i < 70; i++) { c.fillStyle = cols[i % 5]; const x = (i * 97.3 % W) + Math.sin(k * 2 + i) * 20, y = ((i * 53.1 + k * (60 + i % 7 * 12)) % (H * 0.9)); c.save(); c.translate(x, y); c.rotate(k * 3 + i); c.fillRect(-5, -3, 10, 6); c.restore(); }
      if (t > 29) { c.save(); c.fillStyle = 'rgba(0,0,0,' + Math.min(0.6, (t - 29) * 0.3) + ')'; c.fillRect(0, 0, W, H); c.font = '900 ' + Math.round(H * 0.14) + 'px system-ui, sans-serif'; c.textAlign = 'center'; c.fillStyle = '#fff2c0'; c.fillText('ENDE', W / 2, H * 0.45); c.restore(); }
    }
    const b = beatAt(OUTRO, t); if (b.cap !== 'ENDE') caption(c, W, H, b.cap, t - b.t);
  }
  function drawCliff(c, W, H, t, v) {
    const s = H * 0.16, gy = H * 0.78, night = v === 'nacht' || v === 'burg';
    scene(c, W, H, t, night);
    c.save();
    if (v === 'berg') { c.fillStyle = '#c9d4e2'; for (let i = 0; i < 4; i++) { const x = W * (0.15 + i * 0.25); c.beginPath(); c.moveTo(x - W * 0.2, H * 0.6); c.lineTo(x, H * (0.12 + (i % 2) * 0.08)); c.lineTo(x + W * 0.2, H * 0.6); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x - W * 0.05, H * 0.27); c.lineTo(x, H * (0.12 + (i % 2) * 0.08)); c.lineTo(x + W * 0.05, H * 0.27); c.fill(); c.fillStyle = '#c9d4e2'; } c.fillStyle = '#fff'; for (let i = 0; i < 60; i++) { c.beginPath(); c.arc((i * 97 + t * 20) % W, (i * 53 + t * 60) % H, 3, 0, TAU); c.fill(); } }
    if (v === 'sumpf') { c.fillStyle = 'rgba(150,180,140,.45)'; c.fillRect(0, 0, W, H); c.fillStyle = '#4a5a4a'; for (const x of [0.62, 0.8]) { c.fillRect(W * x, H * 0.3, W * 0.06, H * 0.35); c.fillStyle = Math.sin(t * 6) > 0 ? '#ff5040' : '#802020'; c.beginPath(); c.arc(W * x + W * 0.03, H * 0.28, 8, 0, TAU); c.fill(); c.fillStyle = '#4a5a4a'; } }
    if (v === 'nacht') { c.fillStyle = 'rgba(10,16,48,.55)'; c.fillRect(0, 0, W, H); const op = Math.sin(t * 1.5) > -0.8 ? 1 : 0.1; c.fillStyle = 'rgba(255,211,77,' + op + ')'; for (const k of [-1, 1]) { c.beginPath(); c.arc(W * 0.72 + k * 18, H * 0.35, 12, 0, TAU); c.fill(); } }
    if (v === 'fluss') { c.fillStyle = '#3f86c8'; c.fillRect(0, H * 0.6, W, H * 0.08); c.fillStyle = '#2a3550'; rr(c, W * 0.62, H * 0.5, W * 0.2, H * 0.1, 8); c.fill(); c.fillStyle = '#c0392b'; c.fillRect(W * 0.7, H * 0.38, W * 0.025, H * 0.13); }
    if (v === 'burg') { c.fillStyle = '#2a1e36'; c.fillRect(W * 0.55, H * 0.32, W * 0.3, H * 0.28); for (const x of [0.55, 0.68, 0.82]) { c.fillRect(W * x, H * 0.22, W * 0.04, H * 0.38); c.beginPath(); c.moveTo(W * x - 6, H * 0.22); c.lineTo(W * x + W * 0.02, H * 0.14); c.lineTo(W * x + W * 0.04 + 6, H * 0.22); c.fill(); } c.fillStyle = '#ffd36b'; for (let i = 0; i < 5; i++) c.fillRect(W * (0.58 + i * 0.05), H * 0.4, 8, 12); }
    c.restore();
    const bx = W * (-0.2 + Math.min(1, t / 3.5) * 0.55);
    sideTank(c, bx, gy, s * 1.6, { color: '#3a3040', baron: true, laugh: t > 3.6 && t < 6.2, odo: t < 3.5 ? t : 3.5 });
    if (t > 3.6 && t < 6.2) bubble(c, bx, gy - s * 1.9, 'Hahaha!', W);
    const b = beatAt(CLIFF[v], t); caption(c, W, H, b.cap, t - b.t);
  }
  // Geräusche und Controller-Rumpeln zu den Zwischensequenzen – ein Zeitplan für Spiel und Szenen-Studio.
  // t = Szenenzeit nach diesem Schritt, dt = Länge des Schritts; play(name) spielt einen Klang, rumble(stark, schwach, ms) ist optional.
  // Ton und Rumpeln zu den Szenen. play(name) = einzelner Klang, loop(name, stärke) = Dauergeräusch (Motoren), jedes Bild neu gesetzt.
  function cutSound(which, v, t, dt, play, rumble, loop) {
    const at = (x) => t >= x && t - dt < x, every = (a, b, step) => t > a && t < b && Math.floor(t / step) !== Math.floor((t - dt) / step), rb = rumble || (() => {});
    const ramp = (a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
    let baron = 0, mice = 0; // Motor des Barons (schwerer Diesel) und der Mäusepanzer
    if (which === 'intro') {
      if (every(8.8, 10.4, 0.3) || every(10.4, 12.7, 0.16) || every(12.9, 16.4, 0.6) || every(41.5, 44.0, 0.15)) play('huf'); // Mama geht Beeren holen, Pünktchen hüpft, Mama kommt angerannt
      if (every(12.6, 16.8, 1.3)) play('flatter'); // der Schmetterling
      if (every(18.8, 20.5, 0.2)) { const q = ramp(18.8, 20.3); rb(0.1 + 0.5 * q, 0.1, 210); } // der Boden bebt: Der Baron rollt heran, noch sieht man ihn nicht
      // Motor: erst fern im Wald, dann nah; er hält am Waldrand (20,3 s) und tuckert; als die Kamera ihn findet, gibt er einmal drohend Gas
      baron = t < 17.8 ? 0 : t < 20.3 ? 0.06 + 0.74 * ramp(17.8, 20.2) * ramp(17.8, 20.2) : t < 33.6 ? 0.28 + 0.52 * (1 - ramp(20.3, 21.2)) + 0.3 * Math.max(0, 1 - Math.abs(t - 22.9) / 0.6) : t < 37.8 ? (0.4 + 0.6 * ramp(33.6, 34.3)) * (1 - ramp(35.4, 37.8)) : 0;
      if (at(29.3)) play('clunk'); // er legt das Gewehr an
      if (at(30.9)) { play('schuss'); rb(1, 1, 260); } // der Schuss: ein lauter Knall, der durch den Wald schallt
      if (every(47.6, 49.3, 0.42)) play('huf'); if (at(49.7)) play('klage'); if (at(50.3)) play('ablegen'); if (at(52.3)) play('seufz'); // Mama tritt heran, klagt leise und legt sich zu Pünktchen
      if (at(36.7) || at(37.4) || at(54.2) || at(54.65)) play('squeak'); // die Mäuse tauchen auf, springen auf die Felsen
      if (every(58.5, 60.45, 0.11)) play('patter'); // Mäusefüßchen
      if (at(60.2) || at(60.65)) { play('clunk'); rb(0.1, 0.4, 70); } if (at(60.7) || at(61.15) || at(61.5) || at(61.95)) play('squeak');
      if (at(61.3) || at(61.75)) rb(0.35, 0.2, 110); if (at(63.1)) rb(0.1, 0.5, 900); if (at(64.2)) rb(0.5, 0.4, 500);
      mice = t < 63 ? 0 : 0.3 + 0.7 * ramp(64, 64.9); // Motoren an, dann Vollgas
    } else if (which === 'cliff') { // jede Zwischenszene hat ihren eigenen Ort und ihre eigene Handlung (cut3d-orte.js)
      if (every(0, 3.4, 0.2)) rb(0.3, 0.1, 210); // der Baron rollt heran
      baron = t < 3.5 ? 1 - 0.7 * ramp(2.9, 3.5) : 0.28; mice = t < 11.4 ? 0 : t < 12.5 ? 1 : 0.25;
      if (v === 'berg') {
        if (at(6.3) || at(7.3) || at(8.2) || at(8.75)) play('knirsch'); if (every(6.6, 8.9, 0.5)) { play('rutsch'); rb(0.2, 0.3, 120); }
        if (at(8.95)) { play('lawine'); rb(1, 0.8, 900); } if (every(9.2, 11.6, 0.3)) rb(0.6, 0.4, 250);
        if (t > 9.3) baron = (0.5 + 0.5 * ramp(9.3, 9.8)) * (1 - ramp(10.4, 11.5));
        if (at(12.0) || at(12.4)) { play('squeak'); rb(0.3, 0.5, 120); } if (at(14.15)) play('plumps');
      } else if (v === 'sumpf') {
        if (every(0.4, 15, 1.9)) play('stampf'); if (at(6.5) || at(7.2) || at(12.3)) play('blasen');
        if (at(8.5) || at(10.6)) play('platsch'); if (at(9.25)) { play('quak'); rb(0.8, 0.6, 350); } if (every(9.9, 11.5, 0.2)) rb(0.4, 0.2, 210);
        if (t > 9.8) baron = (0.5 + 0.5 * ramp(9.8, 10.2)) * (1 - ramp(10.7, 11.6)); if (at(13.8)) play('squeak');
      } else if (v === 'nacht') {
        if (at(0.9) || at(1.85) || at(2.8) || at(6.4) || at(8.9)) play('lichtaus');
        if (at(7.0)) play('uhu'); if (at(9.3)) { play('schwinge'); rb(0.5, 0.5, 300); } if (at(10.2)) play('schwinge'); if (at(11.2)) rb(0.8, 0.4, 250);
        if (t > 10.6) baron = (0.5 + 0.5 * ramp(10.6, 11.0)) * (1 - ramp(11.2, 12.2));
        if (at(11.8)) play('switchon'); if (at(13.1) || at(13.5)) play('flatter'); if (at(13.6)) play('squeak'); if (at(14.2)) play('uhu');
      } else if (v === 'fluss') {
        if (at(5.5)) play('dampf'); if (t > 6.3) baron = 0.75 * (1 - ramp(8.0, 8.5)); if (at(7.3)) { play('rumms'); rb(0.5, 0.3, 200); }
        if (at(8.5)) play('glocke'); if (at(9.0)) play('horn'); if (every(8.7, 12.6, 0.4)) play('schaufel');
        mice = t < 10.9 ? 0 : t < 12.4 ? 1 : 0.25; if (at(12.3)) { play('squeak'); rb(0.4, 0.5, 150); } if (at(14.1)) play('squeak');
      } else {
        if (at(1.4) || at(8.5) || at(13.0)) { play('donner'); rb(0.5, 0.3, 350); }
        if (t > 6.3) baron = (0.5 + 0.5 * ramp(6.3, 6.8)) * (1 - ramp(7.9, 8.4));
        if (at(8.0)) play('fallgitter'); if (at(8.36)) rb(1, 0.8, 400);
        if (every(9.2, 11.3, 0.22)) play('kette'); if (at(9.3) || at(10.4)) play('knarz'); if (at(11.3)) { play('rumms'); rb(0.5, 0.5, 200); } if (at(12.3)) play('squeak');
        if (at(8.5) || at(8.75) || at(9.0)) play('flatter'); if (at(12.4) || at(12.7)) play('clunk'); // Fledermäuse stieben auf; die Suchscheinwerfer rasten auf die Mäuse ein
      }
    } else {
      if (at(23.5) || at(25.5) || at(27.5)) { play('firework'); rb(0.3, 0.6, 180); } // die Musik kommt aus der Partitur (audio.js)
    }
    if (loop) { loop('baron', baron); loop('mice', mice); }
  }
  window.TANK_STORY = { cutSound, ANIMALS, CAMPS, CAMP_GIFT, COLLECT, CLIFF, CLIFF_LEN: 15, drawCliff, TALK, ROOMS, UPGRADES, SHOP, HULL_NAMES, MICE, CHEESE, shopOk, CHECKPOINTS, loadoutFor, COMBOS, combosFor, INTRO, OUTRO, INTRO_LEN: 70.5, introOld, OUTRO_LEN: 34.5, drawIntro, drawOutro, beatAt };
})();
