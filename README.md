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

## Blechpanzer – Koop-Panzerschlacht
Zwei Spielzeugpanzer gegen 9 KI-Gegnertypen und 5 Endbosse in 25 Missionen (5 Welten: Sandkasten, Kinderzimmer, Hörsaal, Fußballstadion, Altstadt im Winter – jede 5. Mission ist ein Endboss). Schüsse prallen ab, Minen sprengen Kartons, Holzlatten-Wände lassen sich zerschießen.

- **Leben**: 3 von 5 (Leicht: 5). +1 nach jeder Welt, für 3 Missionen am Stück ohne Verlust und als seltenes Extra. Bei 0 Leben geht es zurück auf Mission 1 (nur auf Leicht ab Weltbeginn).
- **Koop**: zerstörten Partner am Wrack wiederbeleben (kurz daneben stehen bleiben).
- **Extras**: in Kartons versteckt (mit Minen sprengen) oder von Gegnern fallen gelassen: Schutzschild, Schnellfeuer, Gummigeschosse, Turbo, Extra-Leben.
- **Geheime Abzeichen**: dauerhafte Fähigkeiten für die ganze Kampagne (z. B. Bandenkönig: Schüsse prallen 2× ab).

1. iPad: Spieleabend → Blechpanzer → „Am Fernseher starten“, per AirPlay auf den TV.
2. Handys: QR-Code scannen, Namen eingeben. Am Handy Schwierigkeit/Eigenbeschuss wählen und starten.
3. Steuerung (Handy quer): linker Daumen fährt, rechter Daumen zielt – loslassen oder kurz tippen schießt, Daumen zurück zur Mitte bricht ab. Gelber Knopf = Mine, ❚❚ = Pause.

Technik: `panzer/engine.js` (Spiellogik + KI, läuft auch in Node), `levels.js` (Karten als Text), `render.js` (Canvas), `audio.js` (Geräusche synthetisch; Musik und Jingles als eigene Marsch-Kompositionen, gespielt mit echten Instrumenten-Samples), `samples.js` + `sounds/` (Samples). Testmodus am Rechner: `host.html?debug` (WASD + Maus). Soundtrack zum Anhören: `panzer/musik.html`.

Instrumenten-Samples in `panzer/sounds/`: aus der *VS Chamber Orchestra: Community Edition* von Versilian Studios (Sam Gossner, Simon Dalzell, Elan Hickler), Lizenz **CC0 1.0** (gemeinfrei), Quelle: github.com/sgossner/VSCO-2-CE. Für das Spiel gekürzt, gestimmt und als MP3 kodiert.
