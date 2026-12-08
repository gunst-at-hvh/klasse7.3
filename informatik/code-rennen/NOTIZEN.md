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
- Hilfestufe = höhere Zahl aus Fehlern und Zeit (nach 20 s, 45 s, 70 s im selben Schritt).
- **Zahl ausrechnen:** ab Stufe 1 leuchten die Schalter auf I, darunter steht die Plus-Rechnung „64 + 4 = ?“ (Hinweis: die 64 zählt mit). Ab Stufe 2 steht die Summe da.
- Andere Schritte: ab Stufe 2 falsche Schalter mit ! bzw. Zeile in der Tabelle markiert bzw. Zahlenbereich; ab Stufe 3 Zeile markiert. Die Lösung wird nie direkt angezeigt.

## Sequencer
- Über jedem Code läuft ein 8-Schritt-Sequencer (Pads 128 bis 1, LED-Leiste, Pause am Ende, dann von vorn). 1 = lauter Beep, 0 = dumpfes Bub.
- Ton ist pro Kind per Knopf an/aus (Standard aus, damit im PC-Raum kein Lärm entsteht). Beim Senden spielt er die eigenen Schalter live.

## Hilfe unter Teamkameraden
- Nur wer fertig ist, nur einzeln, nur im eigenen Team, nur für Kinder, die noch rechnen.
- „👀 Helfen“ zeigt den Bildschirm des Teamkameraden live (Schalter, Eingabe, Fehler). Darunter schickt man einen **Vorschlag**: Schalter-Stellung, Rechnung (z. B. 64 + 4 mit automatischem Ergebnis), Zahl oder Buchstabe.
- Der Teamkamerad sieht ein Banner mit „Übernehmen“. Das trägt den Vorschlag ein, gedrückt werden muss „Prüfen“ trotzdem selbst.
- Optional (Lobby): kurze Nachricht dazu. Die Lehrkraft sieht alle Vorschläge unter „Details“.

## Einführung
- 6 Folien (Auftrag, 0/I-Schalter zum Ausprobieren, Rechnen mit der 64, ASCII-Tabelle, Ablauf, Teamwork).
- Kinder: öffnet sich beim ersten Beitritt automatisch, später über 📖. Lehrkraft: Knopf „📖 Einführung“ zeigt sie groß am Beamer (Pfeiltasten, Esc).

## Teams neu mischen (ab Runde 2)
- Geschwindigkeit je Kind = Zeit (mit Strafzeit), ausgeglichen nach Buchstaben-Schwierigkeit (Einsen in den 5 freien Stellen), gemittelt über Runden.
- Verteilung „Schlange“ (1.+4.+5.+8. gegen 2.+3.+6.+7.). Bei ungerader Zahl bekommt das größere Team den Schnellsten.
- Schwere Buchstaben gehen an die Schnelleren. Beide Wörter haben ähnlichen Schwierigkeitsschnitt (max. ca. 0,2 Einsen/Buchstabe Unterschied).
- Der Beamer zeigt nur Teamfortschritt, keine Einzelzeiten. Einzelheiten nur unter „Details (nur Lehrkraft)“.

## Offenes Spiel, Teamansicht, Farben
- Startseite „🎲 Offenes Spiel eröffnen“: Name und Emoji wählen, das Gerät ist Raum und Spieler zugleich, keine Lehrer-Ansicht. Runden starten automatisch (ab 4 Spielern 15 s nach dem letzten Beitritt, nach dem Ergebnis 22 s Pause, Teams werden neu gemischt). Der Spielleitungs-Knopf oben rechts öffnet die Einstellungen. Das Gerät muss offen bleiben.
- Auch im Lehrer-Raum gibt es „Rundenstart: automatisch“.
- Oben sieht jedes Kind beide Teams: unter jedem Buchstaben Emoji, Namenskürzel und Fortschrittspunkte (Schritt für Schritt). Gegner-Buchstaben erscheinen, sobald sie sitzen.
- Team Rot hat eine rote Oberfläche (Schalter, Knöpfe, Hintergrund). Zum Testen in der Lobby unter „Ich spiele in“ Blau/Rot wählen.
- Wartebildschirm: Countdown und Liste aller Mitspieler.

## Wenige Spieler und Übungsmodus
- Ab 2 Spielern. Teams mit 3 oder mehr Kindern: ein Buchstabe pro Kind. Teams mit 1 bis 2 Kindern: Wort mit 4 Buchstaben, jedes Kind bekommt mehrere nacheinander (Anzeige „Dein Buchstabe 2 von 3“). Schwere Buchstaben gehen an die Schnelleren, die Verteilung ist nach Tempo ausgeglichen.
- Ein Team gewinnt, wenn alle Buchstaben stehen. Die Teamansicht zeigt Emoji und Fortschritt pro Buchstabe.
- „🧑‍💻 Übungsmodus (allein)“ auf der Startseite: ohne Internet, Aufgabe, Wortlänge (3 bis 6) und Gegner wählbar (ohne Gegner, langsam, normal, schnell). Runden laufen automatisch weiter, „✖ Ende“ beendet.

## Notfall
- Kind fällt aus oder hängt: Details → „Buchstabe freischalten“.

## Wortpool
`codelogik.js`, Themen „Computer & Netz“ und „Schule & Alltag“ (ca. 190 Wörter, ohne Umlaute).

## Ideen
- Modus „gemischt“ (pro Kind zufällig Entschlüsseln oder Senden)
- Eigene Wörter der Lehrkraft; Raum ohne Beamer wie bei den anderen Live-Spielen
- Wenn ein Kind ausfällt: Buchstabe an einen fertigen Teamkameraden geben
