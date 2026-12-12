# Spieleabend

Kleine Spiele-Plattform für den Fernseher: Das iPad zeigt das Spielfeld (per AirPlay auf dem TV), die Handys sind die Controller.

## Ohrwurm – das Musik-Duell
Song läuft → buzzern → ein Licht wählt die Kategorie (Titel, Interpret, Solo oder Band, Weitersingen) → die anderen bewerten per Handy → bei richtiger Antwort den Song auf dem eigenen Zeitstrahl einordnen. Wer zuerst die eingestellte Kartenzahl hat, gewinnt.

### Einrichtung (einmalig)
1. https://developer.spotify.com/dashboard öffnen, mit dem Spotify-Premium-Konto anmelden, **Create app**.
2. Name/Beschreibung beliebig. **Redirect URI**: die Adresse, die in der Lobby unter „Spotify“ angezeigt wird (endet auf `/ohrwurm/host.html`). Bei „Which API/SDKs“ **Web API** ankreuzen. Speichern.
3. In der App-Übersicht die **Client ID** kopieren und in der Lobby eintragen → **Verbinden**.

### Spielen
1. iPad: Spotify-App öffnen (kurz einen Song anspielen, dann pausieren), danach Safari → Spieleabend → Ohrwurm → „Am Fernseher starten“.
2. Kontrollzentrum → Bildschirmsynchronisierung → Apple TV.
3. Handys: QR-Code scannen, Namen eingeben.
4. In der Lobby unter Spotify das iPad als Gerät wählen, „Spiel starten“.

### Datenschutz
Im Code stehen keine Passwörter oder Schlüssel. Der Spotify-Login läuft per PKCE direkt zwischen iPad und Spotify; der Zugang wird nur im Browser des iPads gespeichert. Handys verbinden sich direkt (WebRTC) mit dem iPad, die Spielerdaten liegen nur im iPad-Browser.

### Technik
Reines HTML/JS ohne Build. Verbindung: PeerJS (WebRTC), Musik: Spotify Web API (Connect). Songliste: `ohrwurm/songs.js` (Titel, Interpret, Originaljahr, Solo/Band, deutsch).
