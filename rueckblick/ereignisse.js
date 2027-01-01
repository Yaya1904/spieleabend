// Rückblick 2026 – Ereignisse des Jahres mit genauem Datum.
// Nur Top-Nachrichten, die (fast) jeder kennt (Wunsch 1.1.2027). Jedes Datum ist im Web nachgeprüft, Feiertage nach dem Kalender. Bei Ereignissen in Amerika gilt das Datum vor Ort.
// d = Datum (JJJJ-MM-TT), c = Thema, t = Karte (verrät kein Datum), f = Satz zur Auflösung.
window.RB_YEAR = 2026;
window.RB_THEMEN = [
  { id: 'welt', name: 'Welt & Politik', icon: '🌍' },
  { id: 'de', name: 'Deutschland', icon: '🏠' },
  { id: 'sport', name: 'Sport', icon: '⚽' },
  { id: 'promi', name: 'Promis & TV', icon: '✨' },
  { id: 'kultur', name: 'Kino, Musik & Games', icon: '🎬' },
  { id: 'wissen', name: 'Weltall & Technik', icon: '🚀' },
  { id: 'netz', name: 'Kurioses & Netz', icon: '🤪' },
  { id: 'feste', name: 'Feste & Termine', icon: '🎉' },
];
window.RB_EVENTS = [
  // ---------- Welt & Politik ----------
  { d: '2026-01-03', c: 'welt', t: 'US-Soldaten nehmen Venezuelas Machthaber Maduro fest und fliegen ihn nach New York', f: 'Die Aktion lief in der Nacht auf den 3. Januar.' },
  { d: '2026-02-19', c: 'welt', t: 'Andrew Mountbatten-Windsor, früher Prinz Andrew, wird wegen der Epstein-Affäre festgenommen', f: 'Nach rund zehn Stunden war er wieder frei.' },
  { d: '2026-02-28', c: 'welt', t: 'Die USA und Israel greifen den Iran an', f: 'Mit diesem Samstag begann der Irankrieg 2026.' },
  { d: '2026-04-12', c: 'welt', t: 'Ungarn wählt Viktor Orbán nach 16 Jahren ab', f: 'Péter Magyars Tisza-Partei holte sogar eine Zweidrittelmehrheit.' },
  { d: '2026-11-03', c: 'welt', t: 'US-Zwischenwahlen: Die Demokraten holen sich beide Kammern des Kongresses', f: 'Gewählt wurde wie immer am Dienstag Anfang November.' },
  { d: '2026-12-10', c: 'welt', t: 'Benjamin Netanjahu ist abgelöst – Gadi Eisenkot wird Israels Regierungschef', f: 'Gewählt hatte Israel schon Ende Oktober.' },

  { d: '2026-07-04', c: 'welt', t: 'Die USA feiern ihren 250. Geburtstag', f: 'Am 4. Juli 1776 wurde die Unabhängigkeitserklärung verabschiedet.' },

  // ---------- Deutschland ----------

  { d: '2026-01-01', c: 'de', t: 'Das Deutschlandticket kostet jetzt 63 Euro im Monat', f: 'Fünf Euro mehr als vorher – ab Neujahr.' },
  { d: '2026-01-03', c: 'de', t: 'Nach einem Anschlag auf Stromkabel fällt im Südwesten Berlins tagelang der Strom aus', f: 'Zehntausende Haushalte saßen bis zum 7. Januar im Dunkeln.' },
  { d: '2026-03-23', c: 'de', t: 'Ein Buckelwal strandet vor dem Timmendorfer Strand – das Drama um „Timmy“ beginnt', f: 'Gesichtet wurde er schon am 3. März in Wismar, gestrandet ist er am 23. März.' },
  { d: '2026-06-27', c: 'de', t: 'Neuer deutscher Hitzerekord: 41,8 Grad in Möckern-Drewitz (Sachsen-Anhalt)', f: 'Gemessen an einem Samstag Ende Juni, mitten in einer Rekord-Hitzewelle.' },
  { d: '2026-09-06', c: 'de', t: 'Landtagswahl in Sachsen-Anhalt: Die AfD holt 43,8 Prozent', f: 'Im Dezember wurde dort der erste AfD-Ministerpräsident gewählt.' },
  { d: '2026-12-08', c: 'de', t: 'Ulrich Siegmund wird in Sachsen-Anhalt der erste Ministerpräsident der AfD', f: 'Gewählt wurde er vom Landtag in Magdeburg.' },

  { d: '2026-07-25', c: 'de', t: 'Anschlag auf den CSD in Berlin: Ein Auto rast in die Menschenmenge', f: 'Am späten Samstagabend im Tiergarten – eine Frau starb, fast 30 Menschen wurden verletzt.' },

  // ---------- Sport ----------
  { d: '2026-02-01', c: 'sport', t: 'Handball-EM-Finale: Deutschland verliert 27:34 gegen Dänemark', f: 'Trotzdem das beste EM-Ergebnis seit 2016: Silber.' },
  { d: '2026-02-06', c: 'sport', t: 'Die Olympischen Winterspiele in Mailand und Cortina d’Ampezzo werden eröffnet', f: 'Die Spiele liefen bis zum 22. Februar.' },
  { d: '2026-02-08', c: 'sport', t: 'Super Bowl: Die Seattle Seahawks schlagen die New England Patriots, Bad Bunny singt in der Halbzeit', f: '29:13 hieß es am Ende – in Deutschland lief das Spiel in der Nacht zum Montag.' },
  { d: '2026-04-19', c: 'sport', t: 'Der FC Bayern wird zum 35. Mal Deutscher Meister – mit einem 4:2 gegen Stuttgart', f: 'Am 30. Spieltag – vier Spieltage vor Saisonende.' },
  { d: '2026-05-30', c: 'sport', t: 'Champions-League-Finale: Paris Saint-Germain schlägt Arsenal im Elfmeterschießen', f: 'PSG verteidigte damit den Titel. Gespielt wurde in Budapest.' },
  { d: '2026-06-07', c: 'sport', t: 'Alexander Zverev gewinnt die French Open – sein erster Grand-Slam-Titel', f: 'Im Finale schlug er Flavio Cobolli in fünf Sätzen.' },
  { d: '2026-06-11', c: 'sport', t: 'Die Fußball-WM in den USA, Mexiko und Kanada beginnt', f: 'Zum ersten Mal mit 48 Mannschaften.' },
  { d: '2026-06-14', c: 'sport', t: 'WM-Auftakt der Nationalmannschaft: 7:1 gegen Curaçao', f: 'Der Start war stark …' },
  { d: '2026-06-30', c: 'sport', t: 'Deutschland scheidet im WM-Sechzehntelfinale im Elfmeterschießen gegen Paraguay aus', f: '1:1 nach Verlängerung, 3:4 im Elfmeterschießen.' },
  { d: '2026-07-19', c: 'sport', t: 'Spanien wird Fußball-Weltmeister – 1:0 nach Verlängerung gegen Argentinien', f: 'Das Siegtor schoss Ferran Torres.' },
  { d: '2026-07-24', c: 'sport', t: 'Jürgen Klopp wird als neuer Bundestrainer vorgestellt', f: 'Der Nachfolger von Julian Nagelsmann.' },
  { d: '2026-09-13', c: 'sport', t: 'Alexander Zverev gewinnt auch die US Open', f: 'Im Finale gegen Ben Shelton – sein zweiter Grand-Slam-Titel des Jahres.' },

  { d: '2026-02-08', c: 'sport', t: 'Horror-Sturz bei Olympia: Lindsey Vonn stürzt in der Abfahrt schwer', f: 'Sie brach sich das Bein – trotzdem sagte sie später, sie bereue nichts.' },

  // ---------- Promis & TV ----------
  { d: '2026-01-19', c: 'promi', t: 'Brooklyn Beckham rechnet auf Instagram öffentlich mit seinen Eltern ab', f: 'Ein langes Statement in seiner Story – inklusive Geschichte vom Hochzeitstanz.' },
  { d: '2026-02-08', c: 'promi', t: 'Gil Ofarim wird Dschungelkönig', f: 'Zweite wurde Samira Yavuz, Dritter „Hubsi“ Fella.' },
  { d: '2026-07-03', c: 'promi', t: 'Taylor Swift und Travis Kelce heiraten in New York', f: 'Adam Sandler führte die Trauung, gefeiert wurde im Madison Square Garden.' },
  { d: '2026-08-26', c: 'promi', t: 'Prinz Harry, Meghan und die Kinder ziehen zurück nach Großbritannien', f: 'Gelandet sind sie mittags in Birmingham.' },

  { d: '2026-12-05', c: 'promi', t: '„Wetten, dass..?“ ist zurück – moderiert von Tom und Bill Kaulitz', f: 'Fast 10,7 Millionen Menschen schauten zu.' },

  // ---------- Kino, Musik & Games ----------
  { d: '2026-04-01', c: 'kultur', t: '„Der Super Mario Galaxy Film“ startet in den deutschen Kinos', f: 'Er spielte weltweit über eine Milliarde Dollar ein.' },
  { d: '2026-04-30', c: 'kultur', t: '„Der Teufel trägt Prada 2“ kommt ins Kino', f: 'Fast 20 Jahre nach dem ersten Teil.' },
  { d: '2026-05-16', c: 'kultur', t: 'ESC in Wien: Dara aus Bulgarien gewinnt mit „Bangaranga“, Sarah Engels wird Drittletzte', f: 'Bulgariens erster ESC-Sieg. Für Deutschland gab es null Publikumspunkte.' },
  { d: '2026-07-29', c: 'kultur', t: '„Spider-Man: Brand New Day“ startet in Deutschland – der erfolgreichste Film des Jahres', f: 'Rund 2,5 Milliarden Dollar weltweit.' },
  { d: '2026-11-19', c: 'kultur', t: 'GTA 6 erscheint endlich', f: 'Nach 13 Jahren Warten – am ersten Tag laut Berichten 3,8 Milliarden Dollar Umsatz.' },
  { d: '2026-12-16', c: 'kultur', t: '„Avengers: Doomsday“ startet und legt den besten Kinostart aller Zeiten hin', f: 'Einen Tag später kam „Dune: Teil 3“ – zusammen ein Rekordwochenende.' },

  // ---------- Weltall & Technik ----------
  { d: '2026-04-01', c: 'wissen', t: 'Artemis II startet – zum ersten Mal seit 1972 fliegen Menschen zum Mond', f: 'Start am Abend in Florida, in Deutschland war es schon 0:35 Uhr am 2. April.' },
  { d: '2026-06-12', c: 'wissen', t: 'SpaceX geht an die Börse – Elon Musk wird der erste Billionär', f: 'Zumindest kurzzeitig war er über eine Billion Dollar schwer.' },
  { d: '2026-08-12', c: 'wissen', t: 'Totale Sonnenfinsternis über Spanien und Island – in Deutschland wird es teilweise dunkel', f: 'Die erste totale Sonnenfinsternis auf dem europäischen Festland seit 1999.' },
  { d: '2026-09-01', c: 'wissen', t: 'Tim Cook gibt die Apple-Führung an John Ternus ab', f: 'Der Wechsel galt ab dem ersten September.' },
  { d: '2026-09-09', c: 'wissen', t: 'Apple stellt das erste faltbare iPhone vor, das „iPhone Duo“', f: 'Dazu das iPhone 18 Pro – Einstiegspreis fürs Duo: 1.999 Dollar.' },

  // ---------- Kurioses & Netz ----------
  { d: '2026-03-08', c: 'netz', t: 'Ein Meteorit kracht in Koblenz durch ein Hausdach bis ins Schlafzimmer', f: 'Ein fußballgroßes Loch – verletzt wurde niemand.' },

  // ---------- Feste & Termine ----------
  { d: '2026-02-16', c: 'feste', t: 'Rosenmontag – die Karnevalszüge ziehen durch Köln, Düsseldorf und Mainz', f: 'Rosenmontag liegt immer 48 Tage vor Ostersonntag.' },
  { d: '2026-03-29', c: 'feste', t: 'Die Uhren werden auf Sommerzeit gestellt – eine Stunde weniger Schlaf', f: 'Umgestellt wird immer in der Nacht zum letzten Sonntag im März.' },
  { d: '2026-04-05', c: 'feste', t: 'Ostersonntag – Zeit für die Eiersuche', f: 'Ostern ist am ersten Sonntag nach dem ersten Vollmond im Frühling.' },
  { d: '2026-05-10', c: 'feste', t: 'Muttertag', f: 'Immer am zweiten Sonntag im Mai.' },
  { d: '2026-05-14', c: 'feste', t: 'Vatertag – Bollerwagen-Touren durchs ganze Land', f: 'Christi Himmelfahrt ist 39 Tage nach Ostersonntag, also immer an einem Donnerstag.' },
  { d: '2026-09-19', c: 'feste', t: '„O’zapft is!“ – das Oktoberfest in München beginnt', f: 'Die Wiesn lief bis zum 4. Oktober.' },
  { d: '2026-11-27', c: 'feste', t: 'Black Friday – Rabattschlacht in den Läden und im Netz', f: 'Immer am Freitag nach dem US-Feiertag Thanksgiving.' },
  { d: '2026-11-29', c: 'feste', t: 'Erster Advent – die erste Kerze am Adventskranz brennt', f: 'Der vierte Advent war in diesem Jahr am 20. Dezember.' },
];
