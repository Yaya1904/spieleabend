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
