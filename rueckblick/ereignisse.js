// Rückblick 2026 – Ereignisse des Jahres mit genauem Datum.
// Jedes Datum ist im Web nachgeprüft (Stand 29.12.2026), Feiertage nach dem Kalender. Bei Ereignissen in Amerika gilt das Datum vor Ort.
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
  { d: '2026-01-01', c: 'welt', t: 'Bulgarien bezahlt ab jetzt mit dem Euro', f: 'Bulgarien ist das 21. Land der Eurozone – Start war Neujahr.' },
  { d: '2026-01-01', c: 'welt', t: 'Zohran Mamdani wird Bürgermeister von New York', f: 'Sein Amt trat er gleich am ersten Tag des Jahres an.' },
  { d: '2026-01-03', c: 'welt', t: 'US-Soldaten nehmen Venezuelas Machthaber Maduro fest und fliegen ihn nach New York', f: 'Die Aktion lief in der Nacht auf den 3. Januar.' },
  { d: '2026-02-19', c: 'welt', t: 'Andrew Mountbatten-Windsor, früher Prinz Andrew, wird wegen der Epstein-Affäre festgenommen', f: 'Nach rund zehn Stunden war er wieder frei.' },
  { d: '2026-02-20', c: 'welt', t: 'Das oberste US-Gericht kippt Trumps weltweite Zölle', f: 'Der Supreme Court entschied: Die Zölle verstießen gegen US-Recht.' },
  { d: '2026-02-28', c: 'welt', t: 'Die USA und Israel greifen den Iran an', f: 'Mit diesem Samstag begann der Irankrieg 2026.' },
  { d: '2026-04-12', c: 'welt', t: 'Ungarn wählt Viktor Orbán nach 16 Jahren ab', f: 'Péter Magyars Tisza-Partei holte sogar eine Zweidrittelmehrheit.' },
  { d: '2026-07-20', c: 'welt', t: 'Andy Burnham wird britischer Premierminister', f: 'Keir Starmer hatte seinen Rücktritt vier Wochen vorher angekündigt.' },
  { d: '2026-10-25', c: 'welt', t: 'Lula gewinnt in Brasilien seine vierte Amtszeit', f: 'Er setzte sich in der Stichwahl gegen Flávio Bolsonaro durch.' },
  { d: '2026-11-03', c: 'welt', t: 'US-Zwischenwahlen: Die Demokraten holen sich beide Kammern des Kongresses', f: 'Gewählt wurde wie immer am Dienstag Anfang November.' },
  { d: '2026-12-10', c: 'welt', t: 'Benjamin Netanjahu ist abgelöst – Gadi Eisenkot wird Israels Regierungschef', f: 'Gewählt hatte Israel schon Ende Oktober.' },

  { d: '2026-06-10', c: 'welt', t: 'Papst Leo XIV. weiht in Barcelona den höchsten Turm der Sagrada Família ein', f: 'Damit ist sie jetzt die höchste Kirche der Welt.' },
  { d: '2026-07-04', c: 'welt', t: 'Die USA feiern ihren 250. Geburtstag', f: 'Am 4. Juli 1776 wurde die Unabhängigkeitserklärung verabschiedet.' },

  // ---------- Deutschland ----------

  { d: '2026-01-01', c: 'de', t: 'Das Deutschlandticket kostet jetzt 63 Euro im Monat', f: 'Fünf Euro mehr als vorher – ab Neujahr.' },
  { d: '2026-01-01', c: 'de', t: 'Neuer Wehrdienst: Alle 18-Jährigen bekommen einen Fragebogen zu Motivation und Eignung', f: 'Die Wehrdienstreform galt ab dem ersten Tag des Jahres.' },
  { d: '2026-01-03', c: 'de', t: 'Nach einem Anschlag auf Stromkabel fällt im Südwesten Berlins tagelang der Strom aus', f: 'Zehntausende Haushalte saßen bis zum 7. Januar im Dunkeln.' },
  { d: '2026-01-08', c: 'de', t: 'Sturmtief „Elli“ bringt Schnee, Sturm und Glätte nach Deutschland', f: 'Elli zog Anfang Januar über das Land.' },
  { d: '2026-03-08', c: 'de', t: 'Landtagswahl in Baden-Württemberg: Die Grünen liegen knapp vor der CDU', f: 'Cem Özdemir wurde danach Ministerpräsident. Am selben Abend fiel ein Meteorit auf Koblenz.' },
  { d: '2026-03-23', c: 'de', t: 'Ein Buckelwal strandet vor dem Timmendorfer Strand – das Drama um „Timmy“ beginnt', f: 'Gesichtet wurde er schon am 3. März in Wismar, gestrandet ist er am 23. März.' },
  { d: '2026-06-27', c: 'de', t: 'Neuer deutscher Hitzerekord: 41,8 Grad in Möckern-Drewitz (Sachsen-Anhalt)', f: 'Gemessen an einem Samstag Ende Juni, mitten in einer Rekord-Hitzewelle.' },
  { d: '2026-09-06', c: 'de', t: 'Landtagswahl in Sachsen-Anhalt: Die AfD holt 43,8 Prozent', f: 'Im Dezember wurde dort der erste AfD-Ministerpräsident gewählt.' },
  { d: '2026-09-20', c: 'de', t: 'Berlin wählt: Die Linke wird zum ersten Mal stärkste Partei', f: 'Am selben Tag wählte auch Mecklenburg-Vorpommern.' },
  { d: '2026-12-08', c: 'de', t: 'Ulrich Siegmund wird in Sachsen-Anhalt der erste Ministerpräsident der AfD', f: 'Gewählt wurde er vom Landtag in Magdeburg.' },
  { d: '2026-12-11', c: 'de', t: '„Anpassungskrise“ wird zum Wort des Jahres gekürt', f: 'Platz 2 und 3: „digitale Gewalt“ und „Brandmauer“.' },

  { d: '2026-01-01', c: 'de', t: 'Der Mindestlohn steigt auf 13,90 Euro pro Stunde', f: 'Ein Jahr später geht es weiter auf 14,60 Euro.' },

  // ---------- Sport ----------
  { d: '2026-02-01', c: 'sport', t: 'Handball-EM-Finale: Deutschland verliert 27:34 gegen Dänemark', f: 'Trotzdem das beste EM-Ergebnis seit 2016: Silber.' },
  { d: '2026-02-06', c: 'sport', t: 'Die Olympischen Winterspiele in Mailand und Cortina d’Ampezzo werden eröffnet', f: 'Die Spiele liefen bis zum 22. Februar.' },
  { d: '2026-02-08', c: 'sport', t: 'Rodler Max Langenhan holt das erste deutsche Olympia-Gold', f: 'Gold im Einsitzer – zwei Tage nach der Eröffnung.' },
  { d: '2026-02-08', c: 'sport', t: 'Super Bowl: Die Seattle Seahawks schlagen die New England Patriots, Bad Bunny singt in der Halbzeit', f: '29:13 hieß es am Ende – in Deutschland lief das Spiel in der Nacht zum Montag.' },
  { d: '2026-02-09', c: 'sport', t: 'Skispringer Philipp Raimund wird Olympiasieger von der Normalschanze', f: 'Das zweite deutsche Gold der Spiele.' },
  { d: '2026-02-22', c: 'sport', t: 'Johannes Lochner holt mit dem Viererbob das letzte deutsche Gold der Winterspiele', f: 'Am Schlusstag – sein zweites Gold nach dem Zweierbob.' },
  { d: '2026-04-19', c: 'sport', t: 'Der FC Bayern wird zum 35. Mal Deutscher Meister – mit einem 4:2 gegen Stuttgart', f: 'Am 30. Spieltag – vier Spieltage vor Saisonende.' },
  { d: '2026-04-26', c: 'sport', t: 'Sabastian Sawe läuft als erster Mensch einen Marathon im Rennen unter zwei Stunden', f: '1:59:30 Stunden beim London-Marathon.' },
  { d: '2026-05-20', c: 'sport', t: 'Europa-League-Finale: Der SC Freiburg verliert 0:3 gegen Aston Villa', f: 'Gespielt wurde in Istanbul.' },
  { d: '2026-05-23', c: 'sport', t: 'DFB-Pokalfinale: Bayern schlägt Stuttgart 3:0, Harry Kane trifft dreimal', f: 'Der erste Pokalsieg der Bayern seit 2020 – das Double.' },
  { d: '2026-05-30', c: 'sport', t: 'Champions-League-Finale: Paris Saint-Germain schlägt Arsenal im Elfmeterschießen', f: 'PSG verteidigte damit den Titel. Gespielt wurde in Budapest.' },
  { d: '2026-06-07', c: 'sport', t: 'Alexander Zverev gewinnt die French Open – sein erster Grand-Slam-Titel', f: 'Im Finale schlug er Flavio Cobolli in fünf Sätzen.' },
  { d: '2026-06-11', c: 'sport', t: 'Die Fußball-WM in den USA, Mexiko und Kanada beginnt', f: 'Zum ersten Mal mit 48 Mannschaften.' },
  { d: '2026-06-14', c: 'sport', t: 'WM-Auftakt der Nationalmannschaft: 7:1 gegen Curaçao', f: 'Der Start war stark …' },
  { d: '2026-06-30', c: 'sport', t: 'Deutschland scheidet im WM-Sechzehntelfinale im Elfmeterschießen gegen Paraguay aus', f: '1:1 nach Verlängerung, 3:4 im Elfmeterschießen.' },
  { d: '2026-07-12', c: 'sport', t: 'Wimbledon-Finale: Jannik Sinner schlägt Alexander Zverev', f: 'Bei den Frauen gewann Linda Nosková.' },
  { d: '2026-07-19', c: 'sport', t: 'Spanien wird Fußball-Weltmeister – 1:0 nach Verlängerung gegen Argentinien', f: 'Das Siegtor schoss Ferran Torres.' },
  { d: '2026-07-24', c: 'sport', t: 'Jürgen Klopp wird als neuer Bundestrainer vorgestellt', f: 'Der Nachfolger von Julian Nagelsmann.' },
  { d: '2026-07-26', c: 'sport', t: 'Tadej Pogačar gewinnt die Tour de France zum fünften Mal', f: 'Die Tour endete wie immer in Paris.' },
  { d: '2026-09-13', c: 'sport', t: 'Alexander Zverev gewinnt auch die US Open', f: 'Im Finale gegen Ben Shelton – sein zweiter Grand-Slam-Titel des Jahres.' },
  { d: '2026-09-24', c: 'sport', t: 'Klopps erstes Spiel als Bundestrainer: 1:1 gegen die Niederlande', f: 'In der Nations League. Im November gab es dann ein 5:0 gegen dieselben Niederländer.' },
  { d: '2026-11-01', c: 'sport', t: 'Kimi Antonelli wird mit 20 Jahren jüngster Formel-1-Weltmeister aller Zeiten', f: 'Entschieden beim Großen Preis von Mexiko. Er löste Sebastian Vettel als Rekordhalter ab.' },
  { d: '2026-11-29', c: 'sport', t: 'Martin Schindler gewinnt als erster Deutscher ein großes PDC-Darts-Turnier', f: 'Die Players Championship Finals – im Finale gegen Kevin Doets.' },

  { d: '2026-01-03', c: 'sport', t: 'Luke Littler wird wieder Darts-Weltmeister', f: '7:1 im Finale gegen Gian van Veen – der erste, der seinen Titel verteidigt, seit zehn Jahren.' },
  { d: '2026-02-01', c: 'sport', t: 'Carlos Alcaraz gewinnt die Australian Open – jetzt hat er alle vier Grand Slams', f: 'Im Finale schlug er Novak Djoković. Am selben Tag verloren die deutschen Handballer das EM-Finale.' },
  { d: '2026-04-11', c: 'sport', t: 'Der FC Bayern knackt den ewigen Torrekord der Bundesliga: 102 Saisontore', f: 'Das Rekordtor schoss Leon Goretzka bei St. Pauli – der alte Rekord stammte aus der Saison 1971/72.' },
  { d: '2026-05-02', c: 'sport', t: 'Schalke 04 steigt zurück in die Bundesliga auf', f: '1:0 gegen Fortuna Düsseldorf – nach 1071 Tagen in der 2. Liga.' },
  { d: '2026-06-20', c: 'sport', t: 'WM: Deniz Undav schießt Deutschland mit zwei Toren zum 2:1 gegen die Elfenbeinküste', f: 'Das Siegtor fiel in der Nachspielzeit, gespielt wurde in Toronto.' },

  // ---------- Promis & TV ----------
  { d: '2026-01-12', c: 'promi', t: 'Dieter Bohlen und Carina Walz heiraten standesamtlich', f: 'Gefeiert hatten sie schon an Silvester auf den Malediven, im Januar ging es aufs Standesamt.' },
  { d: '2026-01-19', c: 'promi', t: 'Brooklyn Beckham rechnet auf Instagram öffentlich mit seinen Eltern ab', f: 'Ein langes Statement in seiner Story – inklusive Geschichte vom Hochzeitstanz.' },
  { d: '2026-02-08', c: 'promi', t: 'Gil Ofarim wird Dschungelkönig', f: 'Zweite wurde Samira Yavuz, Dritter „Hubsi“ Fella.' },
  { d: '2026-05-10', c: 'promi', t: 'Arda Saatçi kommt nach über 600 Kilometern vom Death Valley am Santa-Monica-Pier an', f: '123 Stunden war er unterwegs – live gestreamt.' },
  { d: '2026-05-28', c: 'promi', t: 'Aurélie und Ibo gewinnen Germany’s Next Topmodel', f: 'Das Finale lief an einem Donnerstag, die Feier war im Berliner Zoo Palast.' },
  { d: '2026-05-29', c: 'promi', t: 'Schlagersängerin Anna-Carina Woitschack gewinnt Let’s Dance', f: 'Ihr Profi-Partner war Evgeny Vinokurov.' },
  { d: '2026-05-31', c: 'promi', t: 'Dua Lipa und Callum Turner heiraten standesamtlich in London', f: 'Die große Feier folgte eine Woche später auf Sizilien.' },
  { d: '2026-07-03', c: 'promi', t: 'Taylor Swift und Travis Kelce heiraten in New York', f: 'Adam Sandler führte die Trauung, gefeiert wurde im Madison Square Garden.' },
  { d: '2026-08-26', c: 'promi', t: 'Prinz Harry, Meghan und die Kinder ziehen zurück nach Großbritannien', f: 'Gelandet sind sie mittags in Birmingham.' },
  { d: '2026-10-19', c: 'promi', t: 'Maurice Dziwak gewinnt Promi Big Brother', f: 'Im Finale gegen Axel Schulz – 100.000 Euro Preisgeld.' },

  { d: '2026-04-24', c: 'promi', t: 'Bibi (BibisBeautyPalace) fliegt bei Let’s Dance raus – zum zweiten Mal in derselben Staffel', f: 'Zwei Wochen vorher war sie schon ausgeschieden, kam dann aber als Ersatz für die verletzte Esther Schweins zurück.' },
  { d: '2026-06-10', c: 'promi', t: 'Sam Dylan gewinnt „Kampf der RealityAllstars“', f: '40.000 Euro – das Finale lief an einem Mittwochabend bei RTLZWEI.' },
  { d: '2026-06-20', c: 'promi', t: 'GZSZ-Star Felix von Jascheroff feiert in Berlin seine große Hochzeit', f: 'Standesamtlich hatte er seine Alexandra schon im Dezember davor geheiratet.' },
  { d: '2026-08-04', c: 'promi', t: 'Zendaya und Tom Holland feiern ihre Hochzeit in England', f: 'Gefeiert wurde in einem Hotel in Surrey – verheiratet waren die beiden da wohl schon heimlich.' },
  { d: '2026-09-24', c: 'promi', t: 'Dove Cameron und Måneskin-Sänger Damiano David heiraten in der Toskana', f: 'Gefeiert wurde drei Tage lang in Montalcino.' },
  { d: '2026-10-21', c: 'promi', t: 'Schlagersänger Vincent Gross gewinnt als Stier „Fernando El Toro“ The Masked Singer', f: 'Zweite wurde Anna-Carina Woitschack, die Let’s-Dance-Siegerin des Jahres.' },
  { d: '2026-11-03', c: 'promi', t: 'Ginger Wollersheim und Lukas Reiter gewinnen das Sommerhaus der Stars', f: 'So lief das Finale im Fernsehen bei RTL – auf RTL+ war es schon vorher zu sehen.' },
  { d: '2026-11-21', c: 'promi', t: 'Miley Cyrus heiratet Maxx Morando in Palm Springs', f: 'Eine kleine Feier auf einem Anwesen in der Wüste Kaliforniens.' },
  { d: '2026-12-05', c: 'promi', t: '„Wetten, dass..?“ ist zurück – moderiert von Tom und Bill Kaulitz', f: 'Fast 10,7 Millionen Menschen schauten zu.' },

  // ---------- Kino, Musik & Games ----------
  { d: '2026-02-01', c: 'kultur', t: 'Bad Bunny gewinnt den Grammy für das Album des Jahres – als erstes spanischsprachiges Album', f: 'Eine Woche später sang er in der Super-Bowl-Halbzeitshow.' },
  { d: '2026-03-15', c: 'kultur', t: '„One Battle After Another“ gewinnt den Oscar als bester Film', f: 'Insgesamt sechs Oscars für Paul Thomas Andersons Film.' },
  { d: '2026-04-01', c: 'kultur', t: '„Der Super Mario Galaxy Film“ startet in den deutschen Kinos', f: 'Er spielte weltweit über eine Milliarde Dollar ein.' },
  { d: '2026-04-22', c: 'kultur', t: 'Das Michael-Jackson-Biopic „Michael“ läuft in Deutschland an', f: 'Auch über eine Milliarde Dollar weltweit.' },
  { d: '2026-04-30', c: 'kultur', t: '„Der Teufel trägt Prada 2“ kommt ins Kino', f: 'Fast 20 Jahre nach dem ersten Teil.' },
  { d: '2026-05-16', c: 'kultur', t: 'ESC in Wien: Dara aus Bulgarien gewinnt mit „Bangaranga“, Sarah Engels wird Drittletzte', f: 'Bulgariens erster ESC-Sieg. Für Deutschland gab es null Publikumspunkte.' },
  { d: '2026-07-16', c: 'kultur', t: 'Christopher Nolans „Die Odyssee“ startet im Kino', f: 'Mit Matt Damon, Tom Holland und Anne Hathaway.' },
  { d: '2026-07-23', c: 'kultur', t: '„Toy Story 5“ läuft in Deutschland an', f: 'Er spielte weltweit über 1,1 Milliarden Dollar ein.' },
  { d: '2026-07-29', c: 'kultur', t: '„Spider-Man: Brand New Day“ startet in Deutschland – der erfolgreichste Film des Jahres', f: 'Rund 2,5 Milliarden Dollar weltweit.' },
  { d: '2026-11-19', c: 'kultur', t: 'GTA 6 erscheint endlich', f: 'Nach 13 Jahren Warten – am ersten Tag laut Berichten 3,8 Milliarden Dollar Umsatz.' },
  { d: '2026-12-16', c: 'kultur', t: '„Avengers: Doomsday“ startet und legt den besten Kinostart aller Zeiten hin', f: 'Einen Tag später kam „Dune: Teil 3“ – zusammen ein Rekordwochenende.' },

  { d: '2026-01-29', c: 'kultur', t: '„Bridgerton“ Staffel 4 startet bei Netflix', f: 'Teil 2 folgte genau vier Wochen später.' },
  { d: '2026-02-27', c: 'kultur', t: 'Pokémon feiert 30. Geburtstag', f: 'Die ersten Spiele erschienen am 27. Februar 1996 in Japan.' },
  { d: '2026-03-06', c: 'kultur', t: 'Harry Styles bringt sein Album „Kiss All the Time. Disco, Occasionally.“ heraus', f: 'Sein erstes Album seit „Harry’s House“ 2022.' },
  { d: '2026-03-20', c: 'kultur', t: 'BTS melden sich mit dem Album „Arirang“ zurück', f: 'Das erste gemeinsame Album, seit alle sieben ihren Militärdienst hinter sich haben.' },
  { d: '2026-03-26', c: 'kultur', t: 'Hape Kerkeling ist zurück: „Horst Schlämmer sucht das Glück“ läuft im Kino an', f: 'Über eine halbe Million Menschen sahen den Film im Kino.' },
  { d: '2026-05-20', c: 'kultur', t: '„The Mandalorian & Grogu“ – Star Wars ist zurück im Kino', f: 'In Deutschland lief der Film zwei Tage vor den USA an.' },
  { d: '2026-07-09', c: 'kultur', t: 'Disneys „Vaiana“ kommt als Realfilm ins Kino, mit Dwayne Johnson als Maui', f: 'An den Kinokassen blieb er hinter den Erwartungen zurück.' },
  { d: '2026-11-19', c: 'kultur', t: '„Die Tribute von Panem: Der Tag bricht an“ startet im Kino', f: 'Am selben Tag erschien auch GTA 6!' },

  // ---------- Weltall & Technik ----------
  { d: '2026-04-01', c: 'wissen', t: 'Artemis II startet – zum ersten Mal seit 1972 fliegen Menschen zum Mond', f: 'Start am Abend in Florida, in Deutschland war es schon 0:35 Uhr am 2. April.' },
  { d: '2026-04-10', c: 'wissen', t: 'Die Artemis-II-Astronauten landen sicher im Pazifik', f: 'Vor San Diego, nach neun Tagen im All.' },
  { d: '2026-06-12', c: 'wissen', t: 'SpaceX geht an die Börse – Elon Musk wird der erste Billionär', f: 'Zumindest kurzzeitig war er über eine Billion Dollar schwer.' },
  { d: '2026-08-12', c: 'wissen', t: 'Totale Sonnenfinsternis über Spanien und Island – in Deutschland wird es teilweise dunkel', f: 'Die erste totale Sonnenfinsternis auf dem europäischen Festland seit 1999.' },
  { d: '2026-09-01', c: 'wissen', t: 'Tim Cook gibt die Apple-Führung an John Ternus ab', f: 'Der Wechsel galt ab dem ersten September.' },
  { d: '2026-09-09', c: 'wissen', t: 'Apple stellt das erste faltbare iPhone vor, das „iPhone Duo“', f: 'Dazu das iPhone 18 Pro – Einstiegspreis fürs Duo: 1.999 Dollar.' },
  { d: '2026-09-28', c: 'wissen', t: 'SpaceX’ Starship erreicht zum ersten Mal die Erdumlaufbahn und setzt Satelliten aus', f: 'Auf dem 14. Testflug – mit 26 Starlink-Satelliten an Bord.' },

  { d: '2026-02-25', c: 'wissen', t: 'Samsung stellt das Galaxy S26 vor', f: 'Das Ultra-Modell hat ein eingebautes Sichtschutz-Display.' },

  // ---------- Kurioses & Netz ----------
  { d: '2026-03-08', c: 'netz', t: 'Ein Meteorit kracht in Koblenz durch ein Hausdach bis ins Schlafzimmer', f: 'Ein fußballgroßes Loch – verletzt wurde niemand.' },
  { d: '2026-07-06', c: 'netz', t: 'Rapperin Ikkimel sorgt mit ihrem Auftritt im ZDF-Morgenmagazin für Aufregung', f: 'Der Auftritt wurde als verstörend-absurd beschrieben – und ging viral.' },
  { d: '2026-10-10', c: 'netz', t: '„Ragebait“ wird Jugendwort des Jahres', f: 'Verkündet auf der Frankfurter Buchmesse, knapp vor „Peak“ und „Crashout“.' },
  { d: '2026-12-02', c: 'netz', t: 'YouTube veröffentlicht den Jahresrückblick: Arda Saatçi ist der Creator des Jahres in Deutschland', f: 'Er gewann die meisten Abonnenten dazu, vor {ungeskriptet} und Omid Mouazzen.' },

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
