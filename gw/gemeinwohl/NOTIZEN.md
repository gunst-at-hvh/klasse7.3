# Gemeinwohl-Spiel – Notizen

Stand: 17.10.2026 · Skizzen: `skizze.html` (Storyboard, aktuell) · `skizze-v1.html` (erste Skizze)

## Bisher festgelegt
- Krakeliger Comic-Stil (rough.js, wie Excalidraw), Handschrift-Fonts
- Startgeld **100 €** pro Gruppe, Beträge in **€**
- Jede Runde geheim einzahlen (0 € bis alles, kein Höchstbetrag) → Topf ×2 → an alle gleich verteilt
- Gemeinwohl = Summe allen Geldes; Ziel ca. 10 × Startgeld aller (z. B. 8 Gruppen → 8.000 €)
- Ziel erreicht → reichste Gruppe gewinnt; Gefahr/Ende nach 15 Runden („Flut“)
- Phasen: ① Einzahlen → ② Showdown (Münzturm füllt sich, Skala „alle nichts“ bis „alle alles“) → ③ ×2 → ④ Ausschüttung (Kacheln, Ø + individuell) → ⑤ Bau-Update + Prognose → ⑥ § Regelrunde (größter Einzahler schlägt vor, geheime Abstimmung)
- Immer sichtbar: Spielstand-Leiste oben, Haus + Runden-Balken rechts, § Regeltafel links (einklappbar), Handy-Reiter 💰 Ich · § Regeln · 🏢 Stand

## Notizen von Mo (17.10.)
- **Betrags-Markierung:** statt gelbem Textmarker lieber **weiß mit Rahmen** oder **hellgrün mit Rahmen**
- **Alternativen zu „Haus vs. Flut“** sammeln (siehe unten)
- **Transparenz in zwei Regeln aufteilen:**
  - **Kontostand-Transparenz** (man sieht, wie viel Geld jede Gruppe insgesamt hat) – eher früh, evtl. schon zu Beginn eingeführt / als Startoption
  - **Einzahlungs-Transparenz** (man sieht, wer wie viel einzahlt und bekommt) – eher später
- **Reihenfolge der Regeln:** „Strafe für den Geringsten“ ergibt erst Sinn, wenn man weiß, wer das ist → erst nach Einzahlungs-Transparenz (Freischalten/Abhängigkeit im Regelkatalog?)
- **Mindesteinzahlung** ist eine eigene Regel

## Ideen: Alternativen zu „Haus vs. Flut“
Gemeinsames Projekt + Bedrohung mit Countdown – optisch könnten Projekt und Countdown in **ein** Bild (z. B. Wasser steigt jede Runde am Haus hoch):
| Projekt (wächst mit Gemeinwohl) | Bedrohung (Countdown) | Bezug |
|---|---|---|
| 🏠 Haus / 🧱 Deich | 🌊 Flut steigt | Klassiker, anschaulich |
| ⚡ Windräder / Solarpark | 🌡️ Thermometer – Klima-Kipppunkt | Klimapolitik, Gemeingut Klima |
| 🪵 Holzvorrat / Dorfhütte | ❄️ Winter kommt (Kalender) | einfach, kindgerecht |
| 🕳️ Brunnen graben | ☀️ Dürre | Wasser als Gemeingut |
| 🚀 Rakete / Schutzschild | ☄️ Asteroid kommt näher | actionreich |
| 🛶 Floß bauen | 🌋 Vulkan bricht aus | Insel-Abenteuer |
| 🚌 Klassenkasse für die Klassenfahrt | 📅 Abfahrtstag | nah an der Lebenswelt |
| 🌳 Park / Spielplatz im Kiez | 🏗️ Investor kauft die Fläche | Bezug zum Kiezprojekt |

## Offene Fragen
- Transparenz von Anfang an als Lobby-Option?
- Ziel 10× – passt die Rundenzahl?
- Bei Misserfolg: alle verlieren, oder trotzdem gewinnt der Reichste?
- Regelvorschlag jede Runde? „Regel abschaffen“ erlaubt?

## Prototyp (17.10.) – `index.html`
- Beamer- und Raum-Modus (ohne Beamer), „Spielername“, Bots (kooperativ / bedingt / geizig / schlau)
- Spiellänge (nötige Ø-Einzahlung ~50 %, Topf ×2 Standard auch bei 2–3 Spielern): ⚡ sehr kurz 5× in 4 Runden · kurz 12× in 6 · normal 25× in 8; keine Hinweise auf die nötige Quote während des Spiels – erst in der Auswertung; Prognose nur als Option
- Flut: Reichste gehen leer aus, 🥈 Trostpreis für den Zweitreichsten · 👏 Publikumspreis für die höchste Gesamteinzahlung (immer)
- Regeln: 💰 Kontostand-Transparenz (auch als Startoption), 👁️ Einzahlungs-Transparenz, 📏 Mindestbeitrag 10 %, 🧾 Grundsteuer 5 %, ⚖️ Strafe (erst nach 👁️), 🏅 Ehrenpreis, Abschaffen, Passen (📈 Leistungsprinzip gestrichen – stellt die Spielidee auf den Kopf)
- Auswertung am Ende: alles aufgedeckt + Kurve Ø-Einzahlung mit Regel-Markierungen
- Ablauf: Aufdeck-Phasen warten standardmäßig auf „Weiter ▶“ (Beamer-Knopf, Leertaste/→/Presenter; im Raum-Modus Host-Leiste) – Option „automatisch mit Pausen“; weniger Text pro Phase
- Haus-Maßstab logarithmisch: gleicher Wachstumsfaktor = gleich viel Haus (bei ~nötiger Einzahlung wächst es jede Runde gleichmäßig); Haus wächst sichtbar erst in der Bau-Phase
- Hintergrund etwas dunkler
- Animationen & Töne: Münze fällt beim Setzen, Turm wird beim Vervielfachen „geklont“ (Klammer + Ergebnis), Beträge zählen hoch, Bau mit Hämmern/Funken/„+X €“, Stempel mit Rumms, Flut mit Wellen + Platschen, Sieg mit Konfetti
- Ausschüttung: „Ø eingezahlt → jede/r bekommt“; Handy zeigt Balken du / Ø alle / zurück + „über/unter dem Durchschnitt“; beim Einzahlen „Letzte Runde: Ø … pro Kopf“
- Flut-/Runden-Balken direkt links am Haus, gleiche Höhe wie Boden…Ziel; Stockwerke wachsen linear mit dem Baufortschritt → Erwartung (Runden) vs. Stand (Haus) direkt vergleichbar
- Handy: zwei schmale Balken (🌊 Runden, 🏗️ Bau) unter der Phase; Stand-Tab scrollbar auch mit Host-Leiste; ohne Beamer am PC (ab 1000 px) dreispaltig mit Regeln und Stand
- Phasenwechsel: Stempel-Banner + altes Bild wischt weg, neues zoomt/wischt/rutscht rein
- Ausschüttung Handy: Schritte nacheinander (Ø eingezahlt → du → alle bekommen → groß: ±X € mehr/weniger als der Durchschnitt), Topf-Aufteilung aufklappbar
- Beamer: Topf-Aufteilung „rein“ (wer hat eingezahlt, mit 👁️) → ×2 → „raus“ + ±-Chips, wer gewonnen/verloren hat
- 📜 Verlauf (Handy-Tab, Beamer-Knopf, PC-Seitenleiste): Topf + Ø je Runde; Beträge pro Spieler nur für Runden mit 👁️
- ⚡ sehr kurz startet mit sichtbaren Kontoständen; größere Spieler-Emojis; kompaktere Abstimmung/Regelwahl; Knöpfe am PC begrenzt

## v2 „Drama-Version“ (`../gemeinwohl-v2/`)
- Jede Phase = wenige große Takte nacheinander; Details nur in Stand/Verlauf/Regeln
- Showdown: Topf zählt hoch, dann riesig „Ø pro Kopf“; Handy zusätzlich „du … ⬆️/⬇️ über/unter Ø“
- Ausschüttung (Beamer): Topf als Torte, ✂️ wird in Stücke geschnitten, Stücke fliegen zu den Spielern (+X €), Mitte „Ø eingezahlt“, dann 😇/😈 neben jedem (nur mit 👁️, sonst 🎭 „weiß nur dein Handy“)
- Ausschüttung (Handy): „alle bekommen +X €“ (Münzregen) → „du vs Ø“ → groß 😇 ENGEL / 😈 TEUFEL mit Ton
- „Weiter“: Host klickt · feste Zeit (schnell/mittel/langsam) · Mehrheit (mehr als die Hälfte tippt 🙋 → 3 s Countdown); Knopf oben in der Statuszeile mit Countdown-Balken; Regeltafel am Beamer eingeklappt
- v2b: Timer-Knopf im Spiel (Beamer oben, Host-Leiste): ⏸ Timer aus → 🙋 Gemeinschaftszeit (mehr als die Hälfte der Nicht-Bots tippt Weiter) → ⏱️ Autotimer; wirkt sofort
- v2b: Handy-Ausschüttung: groß „💰 diese Runde dazugewonnen +X €“ (bekommen − eingezahlt, Ø aller), dann nur Smiley: 😇 „mehr als der Durchschnitt eingezahlt (und weniger bekommen 😢)“ / 😈 „mehr als der Durchschnitt bekommen (und weniger eingezahlt 😊)“
- v2e: Handy-Sequenz in einem Bild ohne Weiter: Topf → teilt sich in zwei (×2 = …) → beide werden ein Geldberg → „÷ N“ → Berg zerfällt in Stapel, die zu jedem fliegen (+X €) → groß „jede/r bekommt“ → danach persönliche Analyse
- v2g: Analyse am Handy mit Rangliste der Runde (eingezahlt / dazugewonnen, Ø-Linie, „du“ markiert; ohne 👁️ anonym „?“); eigener Einsatz „🪙 gesetzt …“ dauerhaft oben in der Kopfzeile
- v2i: Beamer-Rangliste neben der Torten-Teilung (anonym ohne 👁️); Beamer passt sich an 16:9 an (getestet 1280×720, 1366×768, 1920×1080: nie scrollen) – Größen nach Bildschirmhöhe, Timer in der Statuszeile, Spielende zweispaltig
- v2k: Anleitung (7 Folien, groß & knapp, mit Spielbildern/Animationen) vor dem Start – Option in der Lobby, synchron auf Beamer + Handys, „Weiter“/Timer/Mehrheit, „Anleitung überspringen ⏭“ (Beamer, Ersteller-Handy, Esc), ◀ zurück; zusätzlich jederzeit in der Lobby „📖 Anleitung ansehen“ / „📖 So geht's“
- v2k: Handy-Verteil-Sequenz passt immer komplett auf den Bildschirm (Höhe wird gemessen, Kopfzeilen während der Sequenz ausgeblendet)
- v2l: ⏸ Timer aus → beim Einzahlen kein Countdown (Umschalten wirkt sofort); Zeit um → der am Schieber eingestellte Betrag wird genommen (nicht 0)
- v2l: 📏 Mindestbeitrag neu: „mindestens X % einzahlen“ (Schieber 5–50 % beim Vorschlag), später nur „⬆️ erhöhen“ möglich, nie senken/abschaffen; 🧾 Grundsteuer entfällt (steckt im Mindestbeitrag)
- v2m: Anleitung ohne Beamer: jede/r blättert selbst (wischen ⇄ oder ◀/Weiter ▶), „Fertig ✓“ → Spiel startet, wenn alle fertig sind (Ersteller kann „Spiel jetzt starten ▶“); mit Beamer synchron; Überspringen/Schließen klein mit Abstand darunter; Schrift + Bilder am Handy größer; Lobby-Anleitung auch wischbar
- v2n: Anleitung erklärt den Clou: Folie „🧮 Ein Beispiel“ (Ali setzt 100, Ben/Cem 50, Dana 0 → jede/r +100 → Dana hat am meisten 😈) und „… aber wenn alle 0 € setzen?“ (kein Haus, Flut, alle verlieren vs. alle 100 € → jede/r 200 €, Haus wächst – „Ihr seid aufeinander angewiesen“)
- v2p: Großgruppen-Modus ab 13 Spielern (getestet mit 26 Bots + Handy, 720p/1080p ohne Scrollen): Torte mit allen Emojis+Namen im Doppelkreis, Münzen in alle Richtungen, „jede/r +X €“ groß in der Mitte; Handy-Sequenz mit Avatar-Raster; Einzahl-Phase als Chip-Wand; Rangliste verdichtet (oben, Ø, du, unten); Spielende-Tabelle zweispaltig; Bots-Knopf „26 🧪 Test“; Farben über 12 hinaus berechnet
- v2q: Große Gruppen am Handy: langsamer Münzregen auf alle Spieler unten statt Münzen in alle Richtungen; Fix: Rechnung „… ÷ N = … €“ oben in der Handy-Sequenz war unsichtbar

## v3 (`../gemeinwohl-v3/`, 02.12.2026) – Kopie von v2q mit kleinen Änderungen, v2 bleibt unverändert
- 🌊 Flut → **Umkehr-Wertung** statt 🥈 Trostpreis: Rangliste nach Geld, obere Hälfte rutscht nach unten, untere nach oben → Sieger = Reichste/r der unteren Hälfte. Ungerade Zahl / Gleichstand über die Grenze: diese Mitte bleibt stehen.
  Erklärung in 4 Bildern (Beamer + Handys synchron, „Weiter“/Timer wie sonst): ① „Die Flut ist da! Sorry Leute … ihr wart zu gierig!“ (Haus geflutet, x % gebaut) → ② „Jetzt gibt es eine andere Wertung“ (Liste nach Geld, obere Hälfte rot, untere grün) → ③ „Die Umkehr!“ (Zeilen fahren animiert, neue Plätze) → ④ Sieger mit 🏆; am Handy „Du: Platz 7 → Platz 2 ⬆️“. Danach normales Spielende mit Spalte „nach Geld“.
  Lobby-Option „🌊 Umkehr-Wertung bei Flut“: 🤫 Überraschung (Anleitung sagt nur „andere Wertung … lasst euch überraschen“) oder 📖 vorher erklären.
- Fix Regeltafel links (Beamer): ließ sich nicht wieder zuklappen (Klick auf die Kopfzeile lief bis zur Tafel durch und öffnete sie gleich wieder) und wurde bei jedem Update neu gebaut → jetzt fester Klick-Handler, Neubau nur bei Änderung.
- 🏅 Ehrenpreis (Höchsteinzahler bekommt vorab 10 % vom Topf) **entfernt** – traf meist nur den, der eh am meisten Geld hat.
  Neu: **🔁 Umverteilung** – wer den kleinsten *Anteil* seines Geldes eingezahlt hat (in %), gibt nach der Ausschüttung X % seines Geldes ab (X beim Vorschlag 5–50 % wählbar), gleich verteilt an alle (auch an sich selbst). Mehrere Gleiche → alle geben ab. Haben alle den gleichen Anteil gezahlt → keine Umverteilung.
  Anzeige: Zeile unter der Beamer-Rangliste (Namen nur mit 👁️ Einzahlungs-Transparenz) und am Handy in der Rechnung („− 🔁 … abgegeben“ / „+ 🔁 …“).
- Wieder einsteigen von einem anderen Browser (Kind landet in Google-App/Kamera-App, Tab weg): Code + **gleicher Name** nochmal eingeben → automatisch zurück auf den alten Platz mit altem Geld. Anderer Name → Liste „👋 Warst du schon im Spiel? Tippe auf dich“ (offline Spieler), sonst „Nein, ich bin neu“. Spiel-Code steht oben in der Handy-Kopfzeile, Hinweis unter dem Beitreten.
  (Im selben Browser merkt sich das Handy die Spieler-ID wie bisher.)
- v3b: **☕ Pause-Knopf** für den Spielleiter (Beamer oben in der Kopfzeile, ohne Beamer in der 👑-Leiste des Ersteller-Handys): Alle Uhren stehen (Einzahl-Countdown, 30 s Regelvorschlag, 25 s Abstimmung, Auto-/Gemeinschafts-Weiter), nichts geht automatisch weiter – auch nicht, wenn alle abgestimmt haben. Handys können in der Pause weiter tippen/abstimmen; Banner „☕ Pause“ am Beamer und auf allen Handys. „▶ Weiter spielen“ (oder ⏩ / Leertaste) setzt mit der Restzeit fort.
- v3d: **🔁 Umverteilung als eigener Takt** nach der Ausschüttung (nur wenn die Regel greift): „Der/die Geizigste der Runde – nur x % eingezahlt – muss jetzt y % abgeben“, Karte(n) mit Avatar und −€ (wackeln), 🪙 fliegen zu allen (+€ unter jedem Avatar), „jede/r bekommt +…“, Stempel „😂 HAHA!“; Handy: „😬 Das bist du!“ bzw. „Du bekommst +… 😂“. Namen werden dabei immer gezeigt (die Regel macht öffentlich, wer am geizigsten war). In der Ausschüttung selbst taucht die Umverteilung nicht mehr auf.
- v3d: **Flut neu in 5 Bildern:** ① Flut ist da → ② „😢 Leider habt ihr ALLE verloren! Niemand gewinnt – ihr wart zusammen leider zu geizig“ (alle Avatare grau) → ③ „⚖️ Um fair zu sein …“ Liste nach Geld, obere Hälfte = „die Gierigsten 🤑“ (alte Plätze werden durchgestrichen) → ④ Umkehr animiert, neue Nummern + „vorher 4.“ → ⑤ „🎗️ Trostpreis für …“ (Platz 1 der ärmeren Hälfte) + „Gewonnen hat trotzdem niemand … Viel Glück beim nächsten Mal! 🍀“. Spielende/Handy entsprechend: „Alle haben verloren“, 🎗️ Trostpreis statt 🏆 Sieg.
- v3e (03.12.): **Flut-Wertung neu – 😇 Engel / 😈 Teufel** (ersetzt die Hälften-Umkehr): Engel = im Schnitt über alle eigenen Runden mindestens den nötigen Anteil eingezahlt (bei den Voreinstellungen 50 %, höchstens 50 %; „Hätten alle so gezahlt wie du, wäre das Haus fertig geworden“). Absolute Grenze mit Absicht: Waren alle geizig, gibt es eben kaum oder keine Engel.
  4 Bilder: ① „🌊 Die Flut! Oh nein – ihr seid alle ertrunken 💀“ → ② „😈 Die Teufel – weniger als 50 %“: Chips von „fast Engel“ bis zum Schluss der 👹 **Oberteufel** (Geizigster, groß, Trommelwirbel) → ③ „😇 Die Engel – ihr habt es versucht!“ **Treppchen** nach Geld (3 → 2 → 1), 🎗️ **Trostpreis** = reichster Engel → ④ „🦸 **Heldenpreis**“ = höchster Ø Anteil (ersetzt den Publikumspreis, gibt es auch bei fertigem Haus) + „Viel Glück beim nächsten Mal 🍀“.
  Sonderfälle: kein Teufel / kein Engel (dann kein Trostpreis). Spielende-Tabelle mit 😇/😈 und Spalte „Ø %“; Handy: „Du warst 😈 Teufel – im Schnitt 21 %“, ggf. 🎗️/👹/🦸.
- 03.12.: Reflexionsbogen `gemeinwohl-v3/reflexion.html` (+ PDF), eine A4-Seite: ① Ø % eingezahlt eintragen + Haus fertig/weggespült ② Welche Regeln würden helfen (mehrfach) + „weil …“ ③ „Wenn alle viel einzahlen, haben am Ende alle zusammen mehr Geld. Trotzdem zahlen viele wenig ein. Warum?“ – Satzanfang „Viele zahlen wenig ein, weil …“. Handy-Ende zeigt dafür jetzt immer „📊 Im Schnitt hast du x % eingezahlt“.
- v3f: 🔑 Code antippen (Handy oben rechts, Beamer neben der Phase) → großer QR-Code + Code + Link zum Beitreten/Wieder-Einsteigen.
- v3g: Haus fertig → „🎉 Ihr habt es geschafft – alle zusammen!“ (Beamer + Handy), dann wie gehabt Siegerehrung nach Geld; keine Engel/Teufel-Wertung (die gibt es nur bei der Flut). Runden-😇/😈 bleibt bewusst „besser/schlechter als der Durchschnitt“ (die 50 % sollen nicht sofort verraten werden).
- Reflexionsbogen: ohne Kästen um die Aufgaben (offen, nur Schreiblinien); Aufgabe 1 „Vervollständige die Sätze“: Unser Haus ist … ☐ fertig geworden, ☐ von der Flut überrollt worden, weil ____.
- v3h: Prozente schon im Spiel: Handy-Kopfzeile „🪙 gesetzt 30 € (25 %)“, nach dem Setzen „= 25 % deines Geldes“, in der Ausschüttungs-Rechnung „… eingezahlt (25 %)“. Endtabelle am Handy einzeilig (Beträge brechen nicht mehr um, kein 🤖, kürzere Spaltenköpfe).
- ✅ **Umgesetzt in v3i (03.12.):** Anteil anders rechnen = alles Eingezahlte ÷ alles Geld, das man vor den Runden hatte (Runden mit viel Geld zählen stärker). Anlass: Screenshot 03.12. – „Papi“ zahlte 337 € (mehr als Engel Bleep mit 327 €), war aber mit 49 % Teufel, weil frühe Runden mit wenig % gleich stark zählen.  Nachgerechnet aus dem Verlauf-Screenshot (7 Spieler, ×2, 4 Runden): Papi zahlte 25 / 74 / 90 / 148 € = ca. **25 % → 52 % → 52 % → 66 %** (hat dazugelernt), Ø pro Runde 49 % → 😈. Bleep 52 / 81 / 81 / 113 € = ca. 52 / 70 / 58 / 57 %, Ø 59 % → 😇.
  Mit „alles Eingezahlte ÷ alles Geld vor den Runden“ wäre Papi bei ca. **53 % → Engel** (337 € von ca. 640 €), Bleep bleibt bei ca. 59 %. In den Runden war Papi 3× blau (über Ø), am Ende trotzdem Teufel – der schwache Start zählt beim Runden-Durchschnitt voll.
- v3i: Engel/Teufel- und Heldenpreis-Anteil = **alles Eingezahlte ÷ alles Geld vor den Runden** (zusammengezählt) statt Durchschnitt pro Runde. Überall „insgesamt x %“ statt „im Schnitt“; Handy-Ende erklärt es: „Insgesamt hast du 53 % deines Geldes eingezahlt: 337 € von 640 € (dein Geld vor jeder Runde, zusammengezählt)“. Tabellenspalte „Anteil“. Reflexionsbogen: „Ich habe insgesamt etwa … %“.

