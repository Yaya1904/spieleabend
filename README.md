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
Zwei Spielzeugpanzer gegen 8 KI-Gegnertypen in 20 Missionen (4 Welten: Sandkasten, Kinderzimmer, Küchentisch, Wintergarten). Schüsse prallen einmal ab, Minen sprengen Kartons und Panzer. 3 Leben (+1 nach jeder Welt), nach Game Over geht es ab Beginn der Welt weiter.

1. iPad: Spieleabend → Blechpanzer → „Am Fernseher starten“, per AirPlay auf den TV.
2. Handys: QR-Code scannen, Namen eingeben. Am Handy Schwierigkeit/Eigenbeschuss wählen und starten.
3. Steuerung (Handy quer): linker Daumen fährt, rechter Daumen zielt – loslassen oder kurz tippen schießt, Daumen zurück zur Mitte bricht ab. Gelber Knopf = Mine, ❚❚ = Pause.

Technik: `panzer/engine.js` (Spiellogik + KI, läuft auch in Node), `levels.js` (Karten als Text), `render.js` (Canvas), `audio.js` (eigene Sounds/Musik, synthetisch). Testmodus am Rechner: `host.html?debug` (WASD + Maus).
