# Code-Rennen – Notizen

Live-Teamspiel zu Binärzahlen und ASCII. Lehrkraft = Host (Beamer/Laptop), Kinder per Code oder QR.
Technik wie die anderen Live-Spiele (PeerJS, kein eigener Server). Teststart ohne Internet: `index.html?test=1`.

## Ablauf
- 2 Teams (Blau ◆ / Rot ▲), abwechselnd nach Beitritts-Reihenfolge, in der Lobby per Antippen tauschbar.
- Wortlänge = Teamgröße, jedes Kind genau ein Buchstabe. 4 bis 16 Spieler. Bei ungerader Zahl hat jedes Team ein eigenes Wort (Länge = Teamgröße).
- 8 Bit, die ersten drei Stellen sind fest 0·1·0 (Großbuchstaben = 64 + Alphabetposition).
- **Modus Entschlüsseln:** Code mit 0/I-Schaltern eintragen → Zahl selbst ausrechnen → erst dann Tabelle (mit Binärspalte) → Buchstabe.
- **Modus Senden:** Buchstabe → Zahl in der Tabelle (ohne Binärspalte) finden → Zahl mit Schaltern einstellen (Live-Summe als Hilfe).
- Sieg: Das erste Team, dessen letzter Buchstabe stimmt, „bootet“ (kein extra Tippen).

## Fehler und Hilfen (pro Schritt)
- Falsch: wackelt, 2 s Sperre, +5 s Strafzeit (nur intern für die Team-Mischung).
- 2. Fehler: Live-Summe bzw. falsche Schalter mit ! markiert bzw. Zahlenbereich / Zeile in der Tabelle markiert.
- 3. Fehler: Rechenhinweis (z. B. 64 + 4) bzw. Zeile markiert. Die Lösung wird nie direkt angezeigt.

## Chat
- Nur wer fertig ist, nur an einzelne Teamkameraden, die noch rechnen. Standard: Hinweis-Knöpfe; Freitext optional (Lobby-Schalter).
- 👀 Zuschauen: Fertige sehen lesend die Schalter eines Teamkameraden.
- Lehrkraft sieht das Protokoll unter „Details“.

## Teams neu mischen (ab Runde 2)
- Geschwindigkeit je Kind = Zeit (mit Strafzeit), ausgeglichen nach Buchstaben-Schwierigkeit (Einsen in den 5 freien Stellen), gemittelt über Runden.
- Verteilung „Schlange“ (1.+4.+5.+8. gegen 2.+3.+6.+7.). Bei ungerader Zahl bekommt das größere Team den Schnellsten.
- Schwere Buchstaben gehen an die Schnelleren. Beide Wörter haben ähnlichen Schwierigkeitsschnitt (max. ca. 0,2 Einsen/Buchstabe Unterschied).
- Der Beamer zeigt nur Teamfortschritt, keine Einzelzeiten. Einzelheiten nur unter „Details (nur Lehrkraft)“.

## Notfall
- Kind fällt aus oder hängt: Details → „Buchstabe freischalten“.

## Wortpool
`codelogik.js`, Themen „Computer & Netz“ und „Schule & Alltag“ (ca. 190 Wörter, ohne Umlaute).

## Ideen
- Modus „gemischt“ (pro Kind zufällig Entschlüsseln oder Senden)
- Eigene Wörter der Lehrkraft; Raum ohne Beamer wie bei den anderen Live-Spielen
- Wenn ein Kind ausfällt: Buchstabe an einen fertigen Teamkameraden geben
