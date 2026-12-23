# Serverausfall an der St. Landolin – Escape-Kampagne Algorithmen (IMP Klasse 8)

Interaktive Lernkampagne für IMP Klasse 8 (Baden-Württemberg, EMS-Skript Dr. Kraus, Einheit Algorithmen mit Scratch).
Lehrkräfte: Herr Konrad und Herr Förderer. Sprache von Oberfläche und Material: Deutsch, Zielgruppe 13–14 Jahre.
Online über GitHub Pages: https://benedictkonrad-arch.github.io/serverausfall/ – jede Änderung an `index.html` auf `main` ist nach 1–2 Minuten live.

## Aufbau
- `index.html` – die fertige Kampagne (eine Datei, ca. 6 MB). **Nie direkt bearbeiten**, sie wird gebaut.
- `entwicklung/src.html` – der Quellcode (HTML/CSS/Vanilla-JS). Hier wird gearbeitet.
- `entwicklung/data198.txt`, `data202.txt`, `data203.txt` – große Datenzeilen (Arbeitsblätter als HTML mit Bildern, Avatare, Scratch-Startprojekte und Lösungen als Base64). Sie werden über die Platzhalter `@@DATA198@@` usw. eingesetzt.
- `entwicklung/build.py` – baut `index.html` und `lehrer.html`: `python entwicklung/build.py`
- `entwicklung/config.js` – `LIVE_URL`, die Server-Adresse der Live-Übersicht (leer = aus). Wird über `@@CONFIG@@` eingesetzt. Nie localhost eintragen (build.py bricht dann ab).
- `lehrer.html` – Lehrerseite der Live-Übersicht, **gebaut** aus `entwicklung/lehrer.html` (`/*CONFIG*/`, `/*KAPITEL*/` = Systeme und Schritte aus `CH`).
- `server/` – Cloudflare Worker + D1 (EU) für die Live-Übersicht, eigene README und DATENSCHUTZ.md. `server/.dev.vars` (Testschlüssel) wird nie eingecheckt.
- `entwicklung/tests/` – Playwright-Tests (Node). `test_full.js` spielt die ganze Kampagne durch, `test_sync.js` und `test_short.js` prüfen die Spielstand-Übergabe (brauchen `python -m http.server 8765` im Repo-Ordner). `test_video.js` prüft die Erklärvideos (mit Edge). `test_live.js` spielt die Live-Übersicht mit lokalem Server und Test-Decknamen durch (Vorbereitung steht oben in der Datei).
- `entwicklung/dokumente/` – Generatoren (docx-js) für Lösungsbuch und SuS-Begleitheft. Lösungsbuch: erst `node entwicklung/dokumente/daten_holen.js <ordner>`
  (liest Codes, Tipps, Logbuch-Lösungen, Prüfregeln und Bildschirmfotos aus `index.html`), dann `LB_DATEN=<ordner> node entwicklung/dokumente/loesungsbuch.js <datei.docx>`
  (braucht das npm-Paket `docx` im NODE_PATH). Die Lösungstexte je Schritt stehen in `entwicklung/loesungen.json` – bei geänderten Aufgaben dort mitändern.
  Dieselbe Datei zeigt die Kampagne im Lehrkraft-Bereich (Strg+Alt+L, `lsZeig`), build.py setzt sie über `@@LOESUNGEN@@` ein.
  `begleitheft.js` hat noch Pfade aus der alten Arbeitsumgebung.

- `scratch/` – selbst gehosteter Scratch-Editor (48 MB), nicht von Hand ändern außer `editor.html`.
- `videos/` – Erklärvideos als MP4 (`intro.mp4`, `bubblesort.mp4`, `suche_linear.mp4`, `suche_binaer.mp4`), werden erst beim Klick geladen. Erstellt werden sie in `entwicklung/videos/` (eigene CLAUDE.md).

## Wichtige Konzepte in src.html
- Videos: Titel in `VID`, öffnen mit `video(id)`. Ein Kapitel bekommt seine Knöpfe über `video:{ids:[…],ab}`; `ab` ist der erste Schritt (ab 0 gezählt), bei dem sie erscheinen, damit die Videos nichts vorwegnehmen.
- Spielstand in `localStorage` unter `serverausfall_kampagne_v1` (Objekt `S`).
- Kapitel in `CH`, jedes mit `steps: [{t, kann, hints, html(), init()}]`. `kann:true` = freiwillige Zusatzaufgabe, zählt nicht für den Kapitelabschluss.
- Jeder Pflicht-Schritt gibt einen Buchstaben des nächsten Kapitelcodes frei (`codeMap`). Der Schlusscode ist Cäsar-verschlüsselt (`WORD='REBOOTEN'`, `SHIFT=8`).
- Scratch-Blöcke werden mit einem eigenen Renderer gezeichnet (`sbScript`, Mini-Syntax: `(x)` Eingabe, `[x]` Dropdown, `{cat:x}` Reporter, `⟨cat:x⟩` Bedingung).
- .sb3-Abgaben werden im Browser geprüft (`checkSb3`, Prüfregeln in `CHECKS`).
- Scratch-Editor in der Werkbank (`EDITOR`, nur über http/https): `scratch/editor.html` (Scratch-GUI, AGPL, siehe `scratch/LIESMICH.md`) im iframe.
  Projekte je Arbeitsblatt in IndexedDB, Prüfung je Teilschritt in `TEIL`, passende Blöcke in `TEILBLK`. Offline als Datei: Download/Upload.
- Arbeitsblätter heißen wie ihr System (`ABN`), intern bleiben die Schlüssel B3–B10.
- Lehrermodus nur über Strg+Alt+L.
- Spielstand-Übergabe: kurzer Code `Teamname_1234-5678-9012` (`shortCode`/`readShort`) und QR-Code mit vollem Stand (`#s=`-Link).
  Die Lehrerseite rechnet denselben kurzen Code nach (`spielCode` in `entwicklung/lehrer.html`, Knopf 🔑, Sterne aus `liveSnap().s`).
  Wird `shortCode` geändert, `spielCode` genauso ändern – `test_live.js` vergleicht beide.
  **Achtung:** Ändert sich die Anzahl oder Reihenfolge der Schritte, passen alte kurze Codes nicht mehr. Solche Änderungen vorher mit Herrn Konrad absprechen.
- Live-Übersicht (Abschnitt `LIVE-ÜBERSICHT` am Ende von src.html): nur aktiv, wenn `LIVE_URL` gesetzt ist und die Seite über http(s) läuft.
  Jede/r spielt einzeln, **Deckname = Teamname** (`S.team`, 2–20 Zeichen, 🎲). Klasse in `S.klasse`, „Ohne Klasse spielen“ setzt `S.ohneKlasse`.
  Wer mitten im Spiel ist, wird beim Start einmal gefragt (`liveStart`). Gesendet wird nur `liveSnap()` (System, Schritt, Schrittname,
  erledigte Pflicht-/Kann-Schritte, Finale) als text/plain, 1,5 s verzögert, Lebenszeichen höchstens alle 2 min bei Aktivität.
  **Nie Logbuch, Notizen, Antworten oder Scratch-Projekte senden.** Einzige Ausnahme, von Herrn Konrad entschieden: Im Abschlussprojekt
  sendet `pjSnap()` Storyboard, Tagebuch, Testprotokoll und erfüllte Bausteine (`/api/projekt`, Tabelle `projekt`, Feld für Feld gemischt),
  höchstens alle 60 s (`PJTAKT`) und beim Verlassen der Seite.
- Gemeinsame Telemetrie für alle Lernspiele: Es gibt einen Plan (`docs/TELEMETRIE-PLAN.md` im Projekt `landolin-herde`), der gemeinsame Server
  ist noch nicht gebaut. Serverausfall behält bis dahin seine eigene Live-Übersicht, **kein zweites Meldesystem daneben einbauen**.
  Ob umgezogen wird, entscheidet Herr Konrad. Der Plan deckt Spielstand-Codes (🔑) und die Bewertung des Abschlussprojekts nicht ab.
- Weiter zur Live-Übersicht:
  **Punkte und Noten nie senden**, sie bleiben im Browser der Lehrkraft. `pjPunkte` steht in src.html und lehrer.html gleich.
  Geladene Spielstände (`liveMerge`) behalten die Klasse des Geräts.
  Neues Gerät mit schon vergebenem Decknamen: `S.liveWarte` hält das Senden an, bis der Code geladen ist.
  Die Lehrerseite liest Schritte aus Zeilen ` { t:'…'` und ` logStep(` in src.html – neue Schritte so schreiben, `test_live.js` prüft es.

## Arbeitsweise
1. In `entwicklung/src.html` (oder den Datendateien) ändern.
2. `python entwicklung/build.py`
3. Tests laufen lassen, mindestens `node entwicklung/tests/test_full.js` (Playwright nötig; Chrome-Pfad optional über Umgebungsvariable `CHROME`).
4. Erst wenn alles grün ist: commit und push auf `main`. Vor dem Push kurz zusammenfassen, was sich für die SuS ändert.

Keine fremden Online-Dienste, kein Tracking und keine externen Skripte einbauen (Datenschutz, Minderjährige). Einzige Ausnahme ist der
eigene Server der Live-Übersicht (`server/`): nur mit Klassencode und Decknamen, „Ohne Klasse spielen“ bleibt immer möglich.
Die Kampagne muss auch offline als einzelne Datei funktionieren (dann ist die Live-Übersicht aus).
Vor jedem Push nach `main` und vor jedem `wrangler deploy` Herrn Konrad fragen. Den Lehrerschlüssel setzt nur er selbst (`wrangler secret put`), nie danach fragen.
