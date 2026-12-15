# Mensch und Maschine (Stunde 2)

Kinder-Link: `.../informatik/mensch-maschine/` (Name eingeben, Comic-Streifen, 15 Punkte).
Beamer/Lehrkraft: `?lehrer` (Passwort `hvh73`). Test: `?test` (eigener Datenpfad, Lehrer-pw `test`), `?db=local` (nur lokal).
Daten: Firebase `bc/mm3` (Test `bc/mmtest3`): `users/<vorname>`, `live` (Spielstand), `votes/<runde>/<kind>`, `shared/<id>` (Bilder von heute).

## Kinder
Mensch (schneller Blick) -> Maschine (Nullen/Einsen, Unterschiede zählen, Probieren) -> Lernen (eigenes Beispiel geben, Vorher/Nachher) -> Spiel (Live-Panel für das Beamer-Spiel, Einzel-Raten mit 3 Motiven, Fazit).
Das Live-Panel fragt alle 2 s `live` ab: Zeichner sieht sein Motiv, Rater/Klasse tippt, nach dem Aufdecken das Ergebnis.

## Beamer (Reiter Spiel)
1. Anfangs nur "Bilder der letzten Stunde" (data.js, ohne Namen). 
2. Neues Duell: 2 zufällige Kinder (zuletzt aktiv, noch nicht dran). Runde 1: A zeichnet am Beamer (Motiv nur auf As Handy, "Motiv halten" als Notnagel), B rät gegen die Maschine. Runde 2: Seitenwechsel.
3. Klasse tippt auf dem Handy mit (Balken nach dem Aufdecken). Aufdecken -> Punkt für Mensch/Maschine.
4. Zeichnung zum Datensatz hinzufügen (Knopf mit Symbol) -> Maschine nutzt ab dann auch Bilder von heute. "Wiederholung" zeichnet dieselbe Zeichnung nochmal, Vorher/Nachher in %.
Optionen: Verschieben/Skalieren/Spiegeln (Standard aus), KI verdecken.
Reiter Klasse: Tabelle, JSON/CSV, Spiel zurücksetzen. Reiter Datensatz: Bilder von heute ansehen/löschen.
