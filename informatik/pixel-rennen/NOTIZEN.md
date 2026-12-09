# Pixel-Rennen (Notizen)

Zweites Spiel neben dem Code-Rennen, gleicher Aufbau (PeerJS, Lehrkraft-Beamer ist der Host, Kinder per QR/Code). Teilt Bibliotheken und Wortlisten mit `../code-rennen/`.

- Zwei Teams (Blau ◆, Rot ▲), je ein Wort mit 8 Buchstaben, ähnliche Schwierigkeit (Wortpaar-Auswahl aus code-rennen/codelogik.js).
- Jedes Team hat ein 8×8-Raster. Jede Zeile ist ein Buchstabe als ASCII-Code (Spalten 128 64 32 16 8 4 2 1). Der Buchstabe steht links neben der Zeile. Tippen darauf zeigt die Zahl, der Knopf „📋 Tabelle“ die ganze Liste A bis Z.
- Alle Mitspieler eines Teams dürfen alle Felder des eigenen Teams schalten. Der gestrichelte Rahmen ist nur ein Vorschlag, welche Zeile man zuerst nehmen kann (verteilt reihum).
- Stimmt eine Zeile, rastet sie ein (✓, gesperrt, Buchstabe grün). Es gibt keine Strafen, jeder Treffer wird sofort geprüft.
- Beamer: Splitscreen mit beiden Rastern. Schüler: eigenes Raster groß mit Zeilensumme, Gegner klein darunter. Team Rot hat rote Oberfläche.
- Nach der Runde: „Weiter: Teams neu mischen“ (Schnelle und Langsame nach Anzahl der eingerasteten Zeilen) oder „Weiter: gleiche Teams“.
- Testmodus: Bots (Tempo, Fehler), „Selbst mitspielen“ (in Blau oder Rot wählbar), Offline-Test über `?test=1`.
- Ton: bei Kindern standardmäßig aus.
