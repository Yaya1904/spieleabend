# Spieleabend

Kleine Spiele-Plattform für den Fernseher: Das iPad zeigt das Spielfeld (per AirPlay auf dem TV), die Handys sind die Controller.

## Ohrwurm – das Musik-Duell
Song läuft → buzzern → ein Licht wählt die Kategorie (Titel, Interpret, Solo oder Band, Weitersingen) → die anderen bewerten per Handy → bei richtiger Antwort den Song auf dem eigenen Zeitstrahl einordnen. Wer zuerst die eingestellte Kartenzahl hat, gewinnt.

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
Reines HTML/JS ohne Build. Verbindung: PeerJS (WebRTC), Musik: Spotify Web API (Connect). Songliste: `ohrwurm/songs.js` (Titel, Interpret, Originaljahr, Solo/Band, deutsch).

## Klickbait – das YouTube-Deutschland-Quiz
Quiz über deutsches YouTube von 2010 bis heute, mit Schwerpunkt auf den letzten Jahren: über 100 Kanäle, rund 4.500 echte Videos (Titel, Aufrufe, Jahr; gut die Hälfte aus 2024–2026) plus über 100 Trivia-Fragen zu Dramen, schönen Momenten und bürgerlichen Namen. Falsche Antworten sind bewusst ähnliche Creator (gleiche Sparte, ähnliche Größe). 16 Rundenarten (Taschenlampe, verpixelt, Zoom, Puzzle-Buzzer, Mehr Klicks?, Echt oder Fake, Titel-Detektiv, Zeitmaschine/Zeitstrahl, Abo-Duell, Drama-Akte, Gute Momente, Bürgerlich, Gedankenleser, Konter, YouTuber-Songs) und ein Finale mit Einsätzen. Wer hinten liegt, wählt die nächste Runde; jeder hat zwei ×2-Joker. Länge: kurz (5), mittel (9) oder lang (alle 16 Runden, ca. 2 Std.).

1. iPad: Spieleabend → Klickbait → „Am Fernseher starten“, per AirPlay auf den TV, „Los geht's“ tippen.
2. Für die Musikrunde einmal im kleinen Video in der Lobby auf ▶ tippen (iOS erlaubt Ton sonst nicht). Ohne das ersetzt das Spiel die Songs automatisch durch Thumbnail-Fragen.
   Keine Werbung mit YouTube Premium: Klickbait im Safari-Tab öffnen (nicht über das Home-Bildschirm-Symbol), in Safari auf youtube.com mit dem Premium-Konto anmelden und unter Einstellungen → Apps → Safari „Websiteübergreifendes Tracking verhindern“ ausschalten. Sonst darf das eingebettete Video den Login nicht sehen.
3. Handys: QR-Code scannen, Namen eingeben, Länge wählen, starten. Alles Weitere am Handy (Menü ☰: Pause, Frage überspringen, beenden).

Thumbnails und Songs kommen zur Laufzeit direkt von YouTube, es gibt keinen API-Schlüssel. Bereits gespielte Videos merkt sich das iPad, damit sich Fragen an späteren Abenden kaum wiederholen. Technik: `klickbait/data.js` (Kanäle + Videos), `questions.js` (Trivia, Fake-Titel, Gedankenleser, Songs), `engine.js` (Fragen-Generatoren + Punkte), `host.js` (TV), `play.js` (Handy).

## Blechpanzer – Koop-Panzerschlacht
Zwei Spielzeugpanzer gegen 10 KI-Gegnertypen und 8 Endbosse in 40 Missionen (8 Welten: Sandkasten, Kinderzimmer, Hörsaal, Fußballstadion, Altstadt im Winter, Bergwerk, Strand im Sturm, Jahrmarkt bei Nacht – jede 5. Mission ist ein Endboss; die Gegner werden über die Kampagne stärker). Schüsse prallen ab, Minen sprengen Kartons, Holzlatten-Wände lassen sich zerschießen, Sprengfässer reißen alles in der Nähe mit. Jede Welt hat eigenes Wetter und Licht (Staub, Sonnenlicht, Beamer, Nieselregen, Schnee, Dunkelheit mit Scheinwerfern, Gewitter, Feuerwerk). Der Turm folgt dem Zielen weich, eine leichte Zielhilfe hilft auf große Entfernung.

- **Leben**: 3 von 5 (Leicht: 5). +1 nach jeder Welt, für 3 Missionen am Stück ohne Verlust und als seltenes Extra. Bei 0 Leben geht es zurück auf Mission 1 (nur auf Leicht ab Weltbeginn).
- **Koop**: zerstörten Partner am Wrack wiederbeleben (kurz daneben stehen bleiben).
- **Extras**: in goldenen ?-Kisten (2 Treffer, Mine oder Rakete) oder von Gegnern fallen gelassen: Abwehrschild (□ bzw. Schild-Knopf: 4 s unverwundbar, Schüsse prallen zurück), Rakete, Schnellfeuer, Gummigeschosse, Turbo, Extra-Leben.
- **Team-Combo**: Nach einer Rakete glüht die Explosionsfläche 3 s; trifft die Rakete des Partners hinein, gibt es eine Mega-Explosion.
- **Geheime Abzeichen**: dauerhafte Fähigkeiten für die ganze Kampagne (z. B. Bandenkönig: Schüsse prallen 2× ab).

1. iPad: Spieleabend → Blechpanzer → „Am Fernseher starten“, per AirPlay auf den TV.
2. Handys: QR-Code scannen, Namen eingeben. Am Handy Schwierigkeit/Eigenbeschuss wählen und starten.
3. Steuerung (Handy quer): linker Daumen fährt, rechter Daumen zielt – loslassen oder kurz tippen schießt, Daumen zurück zur Mitte bricht ab. Gelber Knopf = Mine, ❚❚ = Pause.

Technik: `panzer/engine.js` (Spiellogik + KI, läuft auch in Node), `levels.js` (Karten als Text), `render.js` (Canvas), `audio.js` (Geräusche synthetisch; Musik und Jingles als eigene Marsch-Kompositionen, gespielt mit echten Instrumenten-Samples), `samples.js` + `sounds/` (Samples). Steuerung alternativ mit zwei Controllern (PS5 DualSense, Xbox u. a.) per Bluetooth direkt am iPad/Mac: ✕ beitreten, linker Stick fahren, rechter Stick zielen, R2/R1 schießen, L2 Mine, Options Pause bzw. Start. Handy und Controller lassen sich mischen. Rakete: L1 (bzw. 🚀-Knopf am Handy) 2 s halten – fliegt durch Wände, großer Explosionsradius, eine neue pro Welt, weitere als Extra (max. 3). □ = Abwehrschild. Panzerfarbe in der Lobby wählbar. Testmodus am Rechner: `host.html?debug` (WASD + Maus). Soundtrack zum Anhören: `panzer/musik.html`.

Instrumenten-Samples in `panzer/sounds/`: aus der *VS Chamber Orchestra: Community Edition* von Versilian Studios (Sam Gossner, Simon Dalzell, Elan Hickler), Lizenz **CC0 1.0** (gemeinfrei), Quelle: github.com/sgossner/VSCO-2-CE. Für das Spiel gekürzt, gestimmt und als MP3 kodiert.
