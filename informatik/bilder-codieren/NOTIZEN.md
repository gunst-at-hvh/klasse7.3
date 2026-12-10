# Bilder aus 0 und 1 (Schulstunde, 1 Bit pro Pixel)

Eine Seite, eine Stunde. Kurzfassung von inf-schule.de (Schwarz-Weiß-Bilder, **1 = schwarz, 0 = weiß**), aber mit besserem Editor.

## Ablauf der Stunde (auch für die Vertretung)
1. Schüler öffnen den Link (Lehreransicht -> "Kopieren" oder QR), tragen ihren Namen ein.
2. **Einführung** (2 Min.): Kästchen antippen, Zeile aus 8 Bit.
3. **Teil 1 – Nachbauen:** Herz, Geist, Haken. Vorlage absichtlich winzig (56 px). "Prüfen" markiert falsche Pixel mit ✕.
4. **Teil 2 – Erfinden:** nur ein Wort (lachender/weinender Smiley, Auto, Haus, Baum, Stern, Rakete, Eigenes), keine Vorlage.
5. **Teil 3 – Bilderpost:** Bild senden -> Animation (8 Zeilen werden zu einer 64-Bit-Kette) -> im Chat steht nur 0/1, Tippen decodiert.

Wer sich mit demselben Namen wieder anmeldet, kann dort weitermachen (Rückfrage "Bist du das?"). Fortschritt wird automatisch gespeichert.

## Lehreransicht
`.../bilder-codieren/?lehrer` oder unten auf der Startseite "Lehrkraft". Passwort steht in `config.js` (`teacherPw`, Standard `hvh73`).
Tabs: Klasse (Tabelle mit Mini-Bildern, ✔ fertig / … angefangen, Klick = groß), Chat live (Bilder schon decodiert), Mehr (JSON-Export, Chat leeren).
Das Passwort schützt nur die Ansicht im Browser, nicht die Datenbank. Für eine Klasse ausreichend, nichts Vertrauliches speichern (nur Vornamen).

## Speicherung (damit du später alles siehst, ohne angemeldet zu sein)
Die Schüler schreiben direkt in eine **Firebase Realtime Database** (kostenlos, nur REST, keine Bibliothek).
Einmal einrichten:
1. https://console.firebase.google.com -> Projekt erstellen (Analytics aus).
2. Build -> **Realtime Database** -> Datenbank erstellen (Region Europa), "Im gesperrten Modus starten".
3. Reiter **Regeln**, ersetzen durch:
```
{ "rules": { "bc": { ".read": true, ".write": true } } }
```
   -> Veröffentlichen.
4. Oben im Reiter "Daten" die URL kopieren (`https://…firebasedatabase.app`) und in `config.js` bei `dbUrl` eintragen. Committen/pushen.
Ohne `dbUrl` läuft die Seite im **Testmodus** (Daten nur im eigenen Browser). Zum Ausprobieren geht auch `?db=<URL>` am Link.

Datenstruktur: `bc/users/<name>/{name,seen,prog/<aufgabe>:{b:64 Bit,d:0|1,t}}`, `bc/chat/<id>:{n,k,b,t}`.
Technik: Polling (Chat alle 2 s, Lehrer-Tabelle alle 5 s); bei Offline werden Speicherungen nachgeholt.

## Testversion für Kollegen
Feste Adresse: `.../bilder-codieren-test/` (alter Link `.../bilder-codieren/?test=1` leitet dorthin um) – gleiche Seite, aber komplett getrennte Daten (Datenbank-Pfad `bc/test`, eigene Browser-Speicherung). Gelbes Banner oben. Lehreransicht in der Testversion: Passwort `test` (oder `teacherPwTest` in `config.js`). Aufräumen: in der Testversion Lehreransicht -> Mehr -> "Alle Schüler und Chat löschen". Die Klassendaten bleiben davon unberührt; die Firebase-Regel für `bc` deckt `bc/test` mit ab.

Code liegt einmal in `bilder-codieren/` (app.js, style.css, config.js); `bilder-codieren-test/index.html` ist nur ein Stub mit `window.BC_FORCE_TEST = true`.
