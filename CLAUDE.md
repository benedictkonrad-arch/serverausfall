# Serverausfall an der St. Landolin – Escape-Kampagne Algorithmen (IMP Klasse 8)

Interaktive Lernkampagne für IMP Klasse 8 (Baden-Württemberg, EMS-Skript Dr. Kraus, Einheit Algorithmen mit Scratch).
Lehrkräfte: Herr Konrad und Herr Förderer. Sprache von Oberfläche und Material: Deutsch, Zielgruppe 13–14 Jahre.
Online über GitHub Pages: https://benedictkonrad-arch.github.io/serverausfall/ – jede Änderung an `index.html` auf `main` ist nach 1–2 Minuten live.

## Aufbau
- `index.html` – die fertige Kampagne (eine Datei, ca. 6 MB). **Nie direkt bearbeiten**, sie wird gebaut.
- `entwicklung/src.html` – der Quellcode (HTML/CSS/Vanilla-JS). Hier wird gearbeitet.
- `entwicklung/data198.txt`, `data202.txt`, `data203.txt` – große Datenzeilen (Arbeitsblätter als HTML mit Bildern, Avatare, Scratch-Startprojekte und Lösungen als Base64). Sie werden über die Platzhalter `@@DATA198@@` usw. eingesetzt.
- `entwicklung/build.py` – baut `index.html`: `python entwicklung/build.py`
- `entwicklung/tests/` – Playwright-Tests (Node). `test_full.js` spielt die ganze Kampagne durch, `test_sync.js` und `test_short.js` prüfen die Spielstand-Übergabe (brauchen `python -m http.server 8765` im Repo-Ordner). `test_video.js` prüft die Erklärvideos (mit Edge).
- `entwicklung/dokumente/` – Generatoren (docx-js) für Lösungsbuch und SuS-Begleitheft. Pfade darin stammen aus der alten Arbeitsumgebung und müssen vor Benutzung angepasst werden.

- `videos/` – Erklärvideos als MP4 (`intro.mp4`, `bubblesort.mp4`, `suche_linear.mp4`, `suche_binaer.mp4`), werden erst beim Klick geladen. Erstellt werden sie in `entwicklung/videos/` (eigene CLAUDE.md).

## Wichtige Konzepte in src.html
- Videos: Titel in `VID`, öffnen mit `video(id)`. Ein Kapitel bekommt seine Knöpfe über `video:{ids:[…],ab}`; `ab` ist der erste Schritt (ab 0 gezählt), bei dem sie erscheinen, damit die Videos nichts vorwegnehmen.
- Spielstand in `localStorage` unter `serverausfall_kampagne_v1` (Objekt `S`).
- Kapitel in `CH`, jedes mit `steps: [{t, kann, hints, html(), init()}]`. `kann:true` = freiwillige Zusatzaufgabe, zählt nicht für den Kapitelabschluss.
- Jeder Pflicht-Schritt gibt einen Buchstaben des nächsten Kapitelcodes frei (`codeMap`). Der Schlusscode ist Cäsar-verschlüsselt (`WORD='REBOOTEN'`, `SHIFT=8`).
- Scratch-Blöcke werden mit einem eigenen Renderer gezeichnet (`sbScript`, Mini-Syntax: `(x)` Eingabe, `[x]` Dropdown, `{cat:x}` Reporter, `⟨cat:x⟩` Bedingung).
- .sb3-Abgaben werden im Browser geprüft (`checkSb3`, Prüfregeln in `CHECKS`).
- Lehrermodus nur über Strg+Alt+L.
- Spielstand-Übergabe: kurzer Code `Teamname_1234-5678-9012` (`shortCode`/`readShort`) und QR-Code mit vollem Stand (`#s=`-Link).
  **Achtung:** Ändert sich die Anzahl oder Reihenfolge der Schritte, passen alte kurze Codes nicht mehr. Solche Änderungen vorher mit Herrn Konrad absprechen.

## Arbeitsweise
1. In `entwicklung/src.html` (oder den Datendateien) ändern.
2. `python entwicklung/build.py`
3. Tests laufen lassen, mindestens `node entwicklung/tests/test_full.js` (Playwright nötig; Chrome-Pfad optional über Umgebungsvariable `CHROME`).
4. Erst wenn alles grün ist: commit und push auf `main`. Vor dem Push kurz zusammenfassen, was sich für die SuS ändert.

Keine Online-Dienste, Tracking oder externen Skripte einbauen (Datenschutz, Minderjährige). Die Kampagne muss auch offline als einzelne Datei funktionieren.
