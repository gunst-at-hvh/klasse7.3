# Pixel-Rennen 2 – Nachtstadt

Gleiche Regeln und Technik wie `../pixel-rennen/` (Kopie, eigener PeerJS-Präfix `hvh-pixelrennen2-`), nur neues Design:
- Nachthimmel mit Mond, Sternen und Skyline (flackernde Fenster) statt Schaltkreisen.
- Jedes Team hat ein Haus (Blau/Rot) mit Dach und Schornstein; die 8×8 Bits sind Fenster (dunkel = 0, gelb erleuchtet = 1). Kein Türbereich, unten nur Rasen.
- Das Passwort steht groß auf einem Leuchtschild über dem Dach (Beamer und Handy); eingerastete Buchstaben leuchten grün.
- Buchstabenschilder links neben den Zeilen (Antippen zeigt die Zahl), Stellenwerte über den Fenstern.
Änderungen an der Spiellogik bitte in beiden Spielen nachziehen.

## Auflösung am Beamer
Nach dem Sieg baut sich das Haus des Siegerteams Zeile für Zeile auf (ca. 1 s pro Zeile): Fenster gehen nacheinander an, Buchstabe erscheint auf dem Schild und im Wort, Ton steigt an (wenn Ton an), am Ende Fanfare. „🔁 Auflösung nochmal“ spielt es erneut ab.

## Beamer ohne Scrollen
`fitBeamer()` skaliert die beiden Häuser so, dass der Splitscreen (Spiel und Ergebnis) genau ins Fenster passt (Haus bleibt ca. quadratisch; Schilder und Dächer skalieren mit). Läuft nach jedem Rendern und beim Ändern der Fenstergröße. Unter 800 px Breite (Handy als Beamer) stehen die Häuser untereinander und es wird gescrollt.
Knopf „📲 Beitreten (QR)“ im Spiel und im Ergebnis zeigt Code, Link, Kopier-Knopf und QR in groß. Test: „⚔️ 1 gegen 1 sofort“ (du gegen einen Bot).

## Free-Modus (🤝)
Lobby → Spielmodus „Free-Modus“: Alle Spieler bauen zusammen EIN Haus (Team „Alle zusammen“, kein Gegner, ab 1 Spieler). Wort: 🧑‍🏫 Lehrkraft gibt es vor (Feld in der Lobby oder oben im Spiel), ✍️ alle geben es gemeinsam oben ein (Eingabefeld auf jedem Gerät) oder 🎲 Zufallswort. Erlaubt sind alle druckbaren ASCII-Zeichen (32–126, auch Kleinbuchstaben, Ziffern, Leerzeichen), 1–8 Zeichen; nicht genutzte Zeilen bleiben dunkel. Das Wort kann jederzeit geändert werden, Zeilen, die schon passen, rasten sofort ein. Sind alle Zeilen richtig, wird die Zeit gestoppt (Auflösung wie im Duell). Tabelle = komplette ASCII-Tabelle mit Zahl und 8 Bits. Intern: unbenutzte Zeilen = Zeichen `\0` im Wort und gesperrt.
