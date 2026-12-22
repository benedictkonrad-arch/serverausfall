# Server für die Live-Übersicht

Ein kleiner Cloudflare Worker mit D1-Datenbank (Daten in der EU). Er nimmt den Fortschritt aus der Kampagne entgegen
und liefert ihn an die Lehrerseite `lehrer.html`. Die Kampagne selbst bleibt auf GitHub Pages.
Er ist ein eigener Server, getrennt von dem für „Fall 0.12“.

- `worker.js` – der Server (Schnittstellen stehen oben in der Datei)
- `schema.sql` – Tabellen
- `migration-1-sterne.sql` – Spalte `sterne` für den Spielstand-Code (für die schon bestehende Datenbank, einmalig)
- `migration-2-projekt.sql` – Tabelle `projekt` für das Abschlussprojekt (für die schon bestehende Datenbank, einmalig)
- `wrangler.toml` – Einstellungen (erlaubte Seiten, Aufbewahrungsdauer, Datenbank)
- `DATENSCHUTZ.md` – Beschreibung für Schulleitung und Datenschutzbeauftragte

Für alle Lernspiele ist ein gemeinsamer Server geplant, aber noch nicht gebaut (`docs/TELEMETRIE-PLAN.md` im Projekt `landolin-herde`).
Bis zu einer Entscheidung bleibt dieser Server in Betrieb.

Auf diesem PC: `wrangler` = `node --use-system-ca %USERPROFILE%\Tools\wrangler\node_modules\wrangler\bin\wrangler.js`
(`--use-system-ca`: Node nutzt die Zertifikate von Windows. Die TLS-Prüfung nie abschalten.)

## Einmalig einrichten

Alle Befehle im Ordner `server/`:

```
wrangler login                                        # Browser öffnet sich, bei Cloudflare auf "Allow" klicken
wrangler d1 create serverausfall --jurisdiction eu    # gibt eine database_id aus -> in wrangler.toml eintragen
wrangler d1 execute serverausfall --remote --file schema.sql
wrangler deploy                                       # Adresse: https://serverausfall.konbe.workers.dev
wrangler secret put LEHRER_SCHLUESSEL                 # eigenen Lehrerschlüssel eintippen (mind. 12 Zeichen)
```

Eine neue workers.dev-Adresse braucht nach dem Anlegen einige Minuten, bis ihr Zertifikat fertig ist.

Danach die Adresse in `entwicklung/config.js` bei `LIVE_URL` eintragen, bauen und veröffentlichen.
Erst ab dann fragt die Kampagne nach Klassencode und Deckname.

## Benutzen

1. `https://benedictkonrad-arch.github.io/serverausfall/lehrer.html` öffnen (oder in der Kampagne Strg+Alt+L → „Live-Übersicht“),
   mit dem Lehrerschlüssel anmelden.
2. **Neue Klasse** anlegen. Den Klassencode an die Tafel schreiben oder mit „Code groß zeigen“ projizieren.
3. Die SuS geben in der Kampagne den Klassencode und ihren **Decknamen** ein. Spielstände von vorher bleiben erhalten.
4. Optional unter „Zuordnung“ eintragen, wer welcher Deckname ist (`Falke 27 = Kim Muster`).
   Diese Liste bleibt nur im eigenen Browser und wird nie zum Server geschickt.
5. Code verloren? Beim Decknamen auf **🔑** klicken: Die Lehrerseite rechnet den kurzen Spielstand-Code aus dem zuletzt
   übertragenen Stand aus. Notizen in den Arbeitsblättern und geprüfte Scratch-Dateien stecken nicht darin.
6. Abschlussprojekt: Ansicht **🏆 Abschlussprojekt** → „Ansehen und bewerten“. Programmpunkte sind vorgeschlagen, den Rest
   trägt die Lehrkraft ein. Texte kommen beim Schreiben höchstens einmal pro Minute an, dazu beim Verlassen der Seite. Punkte und Noten liegen nur in diesem Browser, sichern mit „Tabelle kopieren“.
7. Am Schuljahresende: **Klasse löschen** (löscht auch Projekte und die Punkte in diesem Browser).

## Ändern

- Server ändern: `worker.js` bearbeiten, dann `wrangler deploy`.
- Neue Spalten: `schema.sql` ändern UND eine `migration-N-….sql` für die bestehende Datenbank anlegen
  (`wrangler d1 execute serverausfall --remote --file …`), erst dann `wrangler deploy`.
- Lokal testen: `.dev.vars` mit `LEHRER_SCHLUESSEL=...` und `ERLAUBT=http://localhost:8716,http://127.0.0.1:8716`
  anlegen (wird nie eingecheckt; der echte Server erlaubt nur GitHub Pages), dann
  `wrangler dev --local --port 8787 --persist-to %USERPROFILE%\Tools\wrangler\state-sa` (kurzer Pfad, sonst wird der
  Dateipfad der Testdatenbank zu lang). Kampagne mit Testadresse bauen: `python entwicklung/build.py --live http://127.0.0.1:8787 <ziel>`.
  Der ganze Ablauf steckt in `entwicklung/tests/test_live.js`.
- Die Liste der Systeme und Schritte für die Lehrerseite liest `build.py` aus `src.html`: Schritte sind Zeilen, die mit
  ` { t:'…'` oder ` logStep(` beginnen. Wer Schritte anders schreibt, prüft mit `test_live.js` (Test 0), ob die Liste noch stimmt.
- Lehrerschlüssel ändern: `wrangler secret put LEHRER_SCHLUESSEL` erneut ausführen.
- Alles abschalten: `LIVE_URL` in `entwicklung/config.js` leeren und veröffentlichen, dann `wrangler delete`
  und `wrangler d1 delete serverausfall`.

## Grenzen des Gratis-Tarifs

100 000 Anfragen und 100 000 Datenbank-Schreibvorgänge pro Tag. Die Kampagne meldet sich bei Fortschritt und
höchstens alle 2 Minuten mit einem Lebenszeichen, solange jemand aktiv spielt. 30 SuS in einer Doppelstunde ergeben grob 3 000 Anfragen.
