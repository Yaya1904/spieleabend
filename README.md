# Spieleabend

Kleine Spiele-Plattform für den Fernseher: Das iPad zeigt das Spielfeld (per AirPlay auf dem TV), die Handys sind die Controller.

## Ohrwurm – das Musik-Duell
Song läuft → buzzern → ein Licht wählt die Kategorie (Titel, Interpret, Solo oder Band, Weitersingen) → die anderen bewerten per Handy → bei richtiger Antwort den Song auf dem eigenen Zeitstrahl einordnen. Wer zuerst die eingestellte Kartenzahl hat, gewinnt.

Zwei Songauswahlen im Menü: **Pärchen** (alles, mit Rap und Deutschrap) und **Familie** (Pop, große Hits und Klassiker, nur die bekanntesten Rap-Songs).

Klau-Joker: Wer bewertet, kann zu zweit bei jeder Kategorie direkt „Falsch – ich klaue!“ drücken, solange die Lösung noch nicht angesehen wurde. War die beklaute Antwort doch richtig, tippt die beklaute Person „Meine Antwort war doch richtig“: Dann zählt ihre Antwort und der Klau-Joker ist weg.

### Einrichtung (einmalig)
Die Spotify-App „Spieleabend“ ist schon angelegt, ihre Client-ID steht im Code. In der Lobby auf dem iPad einmal **Mit Spotify verbinden** tippen und erlauben.

### Spielen
1. iPad: Spotify-App kurz öffnen, dann Safari → Spieleabend → Ohrwurm → „Am Fernseher starten“ (oder als App vom Home-Bildschirm).
2. Kontrollzentrum → Bildschirmsynchronisierung → Apple TV.
3. „Los geht's“ tippen (schaltet Vollbild ein). Ab hier wird alles am Handy bedient.
4. Handys: QR-Code scannen, Namen eingeben, Einstellungen wählen, „Spiel starten“.

### Datenschutz
Im Code stehen keine Passwörter oder Schlüssel. Der Spotify-Login läuft per PKCE direkt zwischen iPad und Spotify; der Zugang wird nur im Browser des iPads gespeichert. Handys verbinden sich direkt (WebRTC) mit dem iPad, die Spielerdaten liegen nur im iPad-Browser.

### Technik
Reines HTML/JS ohne Build. Verbindung: PeerJS (WebRTC), Musik: Spotify Web API (Connect). Songliste: `ohrwurm/songs.js` (Titel, Interpret, Originaljahr, Solo/Band, deutsch, "p" = nur Pärchen-Auswahl).

## Pi mal Daumen – das Quiz-Poker
Zu jeder Frage tippt jeder heimlich eine Zahl ins Handy. Dann wird gepokert: vier Setzrunden (schieben, mitgehen, erhöhen, aussteigen, All-in), vor jeder neuen Runde deckt der Fernseher einen Hinweis auf. Wer am Ende am nächsten an der Lösung liegt, gewinnt den Pott; ein exakter Treffer bringt Bonus von der Bank. Wer den Grundeinsatz nicht mehr zahlen kann, bekommt 500 € Kredit, der am Ende abgezogen wird. Der Grundeinsatz steigt im Lauf des Abends; jede 6. Frage ist eine **High-Roller-Frage** (doppelt), die letzte die **Finalfrage** (dreifach). Wer All-in mit weniger Geld geht, spielt nur um den Hauptpott – der Rest wird als **Nebentopf** unter den anderen ausgespielt.

Fragen: rund 225 Wissensfragen in positiven Themen (Tiere, Welt, Weltall, Mensch, Film/Musik/Spiele, Zeitreise, Sport, Essen, Winter, Rekorde) und gut 35 **Mach-Fragen**, deren Lösung ihr erst am Ende selbst herausfindet: in der Wohnung zählen, wiegen/stoppen, „Handys zusammen“ und „Eure Runde“ (jeder kennt nur seinen eigenen Teil, am Ende wird addiert). Die drei Hinweise sind so gebaut, dass sie den Bereich Schritt für Schritt enger machen – sie helfen beim Setzen, die Antwort steht ja schon fest. Mach-Fragen geben niemandem einen großen Vorsprung (keine Fragen über das Handy einer einzelnen Person, nichts, was man vom Platz aus sieht). Themen lassen sich in der Lobby am Handy an- und abwählen; jede Frage kann vor dem Setzen getauscht werden. Gespielte Fragen merkt sich das iPad.

1. iPad: Spieleabend → Pi mal Daumen → „Am Fernseher starten“, per AirPlay auf den TV, „Los geht's“ tippen.
2. Handys (2–6): QR-Code scannen, Namen eingeben, Länge (10/20/30/40 Fragen), Startgeld und Themen wählen, starten. Alles Weitere am Handy (Menü ☰: Frage abbrechen, abrechnen, zurück zur Lobby).
3. Nachzügler können sich jederzeit dazusetzen. Fällt ein Handy aus, kann man beim Tippen ohne die Person weiterspielen; ist sie am Zug, wird nach 20 s automatisch geschoben bzw. ausgestiegen.

Technik: `allin/fragen.js` (Fragen mit Hinweisen), `host.js` (TV, Spiellogik), `play.js` (Handy), `common.js` (Helfer, Klang). Das alte YouTube-Quiz **Klickbait** liegt weiter unter `klickbait/host.html`, ist aber nicht mehr in der Spieleauswahl.

## Rückblick 2026 – wie gut erinnert ihr euch?
Der Fernseher zeigt ein Ereignis aus 2026, jeder tippt heimlich am Handy das Datum (erst Monat, dann Tag). Alle Tipps landen auf einem Zeitstrahl, dann fällt die goldene Nadel mit dem richtigen Tag. Unten bleibt nur das zuletzt aufgelöste Ereignis auf dem Jahresband stehen (alle zu zeigen, wäre zu leicht).

**Wertung „Tage zählen“** (Standard): Jeder Tag daneben wird addiert, wer am Ende die wenigsten Tage hat, gewinnt. Ohne Tipp zählt der weiteste Tipp der Runde. Wer später einsteigt, startet mit dem höchsten Stand. **Wertung „Punkte“**: Wer am nächsten dran ist, holt die Punkte (Werte steigen wie bei „Schlag den Star“ 1, 2, 3, 4, Finale 5), dazu Runden **Was war zuerst?** und **Reihenfolge**.

**Einzelfragen**: Bei 10 Runden stellt jede Person 1 eigene Frage, bei 15 je 2, bei 20 je 3, gleichmäßig verteilt. Wer dran ist, fragt laut („Wann war …?“) und trägt im Spiel am Handy das richtige Datum ein (Text freiwillig, steht dann am Fernseher). Geraten wird nur von den anderen; bei „Tage zählen“ zählt die Runde für den Fragenden nicht. Nichts davon wird gespeichert oder geht online. **Tipp-Joker**: zweimal pro Spiel verrät das Handy heimlich drei Monate, in denen es war.

Länge 10/15/20 Runden (ca. 20 bis 40 Minuten), Themen und Zeitdruck (ohne/30 s/60 s) am Handy wählbar. 52 Top-Nachrichten und Feste aus 8 Themen (nur, was fast jeder kennt), jedes Datum im Web nachgeprüft (`rueckblick/ereignisse.js`; wer mitspielt, schaut da besser nicht hinein). Für ein neues Jahr reicht eine neue Ereignisliste mit `RB_YEAR`.

Technik: `rueckblick/host.js` (TV, Spiellogik, Feuerwerk), `play.js` (Handy mit Kalender), `common.js` (Datum, Klang, Verbindung).

## Blechpanzer – Koop-Panzerschlacht
Zwei Spielzeugpanzer, gesteuert nur mit zwei Controllern (PS5 DualSense, Xbox u. a. per Bluetooth am iPad/Mac). Das Hauptmenü wird komplett mit dem Controller bedient.

**Story-Modus „Die Jagd auf Baron Krawall“** (ca. 20 Minuten, 13 Räume): Nach einer Zwischensequenz im Wald – der fiese Baron Krawall verletzt das Rehkitz Pünktchen – jagt ihr ihn Raum für Raum bis zu seiner Burg. Jeder Raum öffnet seine Tür, wenn alle Gegner besiegt und die Rätsel gelöst sind (Klangsteine in der richtigen Reihenfolge abschießen, beide gleichzeitig auf Druckplatten, Strom-Schalter mit EMP). Ihr startet mit nur einem Schuss und bekommt nach fast jedem Raum neue Ausrüstung (mehr Schüsse, Minen, Schild, Rakete, Zwillingsrohr, Lenkraketen, Streurakete, am Ende ein großer Panzer). Spieler 1 hat eine EMP-Granate (betäubt, schaltet Schalter, holt Flieger runter), Spieler 2 einen Bohrer (bricht Felsen, trifft den Baron von hinten). Dazu Waldbrand-Flucht, Zielflaggen-Pfad, Flieger und neue Gegner (Ritter mit Frontschild, Mörser, Matrjoschka, Schrauber). Gespeichert wird nach jedem Raum, der Spielstand steht im Menü.

**Arcade**: 40 Missionen in 8 Welten (Sandkasten, Kinderzimmer, Hörsaal, Fußballstadion, Altstadt im Winter, Bergwerk, Strand im Sturm, Jahrmarkt bei Nacht – jede 5. Mission ist ein Endboss; die Gegner werden über die Kampagne stärker). Schüsse prallen ab, Minen sprengen Kartons, Holzlatten-Wände lassen sich zerschießen, Sprengfässer reißen alles in der Nähe mit. Jede Welt hat eigenes Wetter und Licht.

- **Leben**: Arcade 3 von 5 (Leicht: 5), +1 nach jeder Welt; bei 0 Leben zurück auf Mission 1 (Leicht: Weltbeginn). Story: Rastplätze nach Raum 4, 8 und 12.
- **Koop**: zerstörten Partner am Wrack wiederbeleben (daneben stehen bleiben – der Werkzeugarm repariert).
- **Extras**: in goldenen ?-Kisten oder von Gegnern: Abwehrschild, Rakete, Schnellfeuer, Gummigeschosse, Turbo, Extra-Leben.
- **Team-Combo**: Rakete in die Glut der Partner-Rakete = Mega-Explosion.

Steuerung: ✕ mitspielen/bestätigen, ○ zurück, linker Stick fahren, rechter Stick zielen, R2/R1 schießen, L2 Mine, L1 2 s halten Rakete, □ Abwehrschild, △ Spezialfähigkeit (Story), Options Pause.

Technik: `panzer/engine.js` (Spiellogik + KI, läuft auch in Node), `levels.js` (Arcade-Karten als Text), `story.js` (Story-Räume, Ausrüstung, Zwischensequenzen), `render.js` (Canvas mit Licht, Schatten und Leuchten), `audio.js` (Geräusche synthetisch; Musik als eigene Marsch-Kompositionen mit echten Instrumenten-Samples), `samples.js` + `sounds/` (Samples), `host.js` (Menü und Ablauf). Testmodus am Rechner: `host.html?debug`. Soundtrack zum Anhören: `panzer/musik.html`.

Instrumenten-Samples in `panzer/sounds/`: aus der *VS Chamber Orchestra: Community Edition* von Versilian Studios (Sam Gossner, Simon Dalzell, Elan Hickler), Lizenz **CC0 1.0** (gemeinfrei), Quelle: github.com/sgossner/VSCO-2-CE. Für das Spiel gekürzt, gestimmt und als MP3 kodiert.
