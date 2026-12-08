# Erklärvideos „Serverausfall an der St. Landolin“

Erklärvideos für die Scratch-Algorithmen-Kampagne (IMP Klasse 8, BaWü).
Lehrkräfte: Herr Konrad (Erzähler im Video, Avatar `assets/av_k.png`) und Herr Förderer (`assets/av_f.png`).
Die Kampagne liegt im GitHub-Repo `benedictkonrad-arch/serverausfall` (GitHub Pages, eine `index.html`).

## Was es schon gibt
- `bubble.py` rendert das Video „Bubble Sort“ (System 5, Das Sortier-Modul), etwa 87 s, 1280×720, 30 fps, **ohne Ton**.
  Jede Szene wird einzeln gezeichnet (Pillow, 2-fach supersampled) und per ffmpeg als eigene MP4 kodiert.
- `erklaervideo_bubblesort_ohne_ton.mp4` ist das fertige Ergebnis dieser Version.
- `assets/blk_*.png` sind Scratch-Blöcke, gerendert mit dem Block-Renderer der Kampagne (`assets/rblk.js`, Playwright).
- Schriften liegen in `fonts/` (Inter, DejaVu Sans Mono, freie Lizenzen).

## Benutzung
```
python bubble.py still 04_pass1@2 07_scratch@11   # Einzelbilder nach build/ zum Kontrollieren
python bubble.py render                            # alle Szenen nach build/sc_*.mp4
```
Danach die Szenen ohne Neukodierung zusammenfügen:
```
(for %f in (build\sc_0*.mp4) do @echo file '%f') > build\list.txt
ffmpeg -f concat -safe 0 -i build\list.txt -c copy -movflags +faststart build\erklaervideo_bubblesort.mp4
```
Benötigt: Python 3 mit Pillow, ffmpeg (z. B. `winget install Gyan.FFmpeg`).

## Vertonung
Herr Konrad spricht selbst. Alles läuft offline; Online-Stimmen nur nach Rückfrage bei Herrn Konrad.
- `vertonung/texte.json`: Sprechtexte (ausgeschriebene Uhrzeiten), eine ID pro Sprechblase bzw. Merksatz. Bei Textänderungen auch `caption(...)` in `bubble.py` anpassen.
- `vertonung/aufnehmen.ps1`: Aufnahmefenster, speichert nach `vertonung/aufnahme/<id>.wav` (16 Bit mono).
- `vertonung/sprechen.ps1`: Ersatzstimme von Windows (Stefan, Katja oder Hedda) nach `vertonung/windows/`. Danach `python bubble.py render --windows` und `python bubble.py ton --windows`
  (eigener Ordner `build_windows`, Ergebnis `erklaervideo_bubblesort_windows_stimme.mp4`).
- `ton.py`: schneidet Stille ab, gleicht die Lautstärke an, mischt die Tonspur.
- Szenen- und Abschnittsdauern in `bubble.py` richten sich automatisch nach den Aufnahmen (`lang(...)`); die Sprache wird nie beschleunigt.

Nach neuen Aufnahmen:
```
python bubble.py plan      # Startzeiten und Längen anzeigen
python bubble.py render    # alle Szenen neu rendern
python bubble.py ton       # Szenen zusammenfügen, Ergebnis: erklaervideo_bubblesort_mit_ton.mp4
```
KI-Stimme (Testphase, von Herrn Konrad für weitere Videos gewünscht): `python stimme.py texte.json zielordner` spricht neue Texte
mit seiner nachgebildeten Stimme, offline mit Chatterbox Multilingual (`%USERPROFILE%\Tools\chatterbox`, dazu onnxruntime, tokenizers, numpy).
Bubble Sort mit KI-Stimme: Texte nach `vertonung/ki` erzeugen, dann `python bubble.py render --ki` und `python bubble.py ton --ki`
(eigener Ordner `build_ki`, Ergebnis `erklaervideo_bubblesort_ki_stimme.mp4`, Hinweis „Stimme KI-generiert“ im Abspann).
Stimmprobe sind die Aufnahmen in `PROBE` (Ordner `vertonung/stimmprobe`, Texte in `vertonung/stimmprobe.json`). Neu aufnehmen:
`.\vertonung\aufnehmen.ps1 -Texte stimmprobe.json -Ziel stimmprobe -Titel 'Stimmprobe einsprechen'`. Uhrzeiten und Formeln ausschreiben. Jede Ausgabe vor der Verwendung anhören lassen, die Audiodateien tragen kein Wasserzeichen.

Python und ffmpeg liegen auf Herrn Konrads PC in `%USERPROFILE%\Tools` (python313, ffmpeg\bin).

Nächster Schritt: Testvideo von Herrn Konrad abnehmen lassen, dann weitere Videos (lineare Suche, Maximum/Minimum) im gleichen Stil.

## Interaktiver Avatar (Prototyp, Bubble Sort)
`avatar/index.html` per Doppelklick öffnen: Fragen mit gesprochenen Antworten und ein Quiz, ohne Server und ohne Datenspeicherung.
- Texte und Quiz stehen in `avatar/inhalt.json`. Nach Änderungen: `python stimme.py avatar/inhalt.json avatar/wav [id ...]`, dann `python avatar/bauen.py`.
- Für die Webseite nur `index.html`, `daten.js`, `av_k.png` und `audio/` veröffentlichen, nicht `wav/` und nie den Ordner `vertonung/` (Stimmproben).

## Bubble Sort mit 3D-Avatar und neuer KI-Stimme
Texte mit `python stimme.py vertonung/texte.json vertonung/ki_neu` sprechen, dann `python bubble.py avatar --3d` (Avatar-Bilder, braucht Node und NODE_PATH),
`python bubble.py render --3d` und `python bubble.py ton --3d`. Ergebnis: `erklaervideo_bubblesort_3d.mp4`.

## Lineare und binäre Suche (System 1, je genau 30 s)
`suche/texte.json` (`text` = gesprochen, `anzeige` = Sprechblase) und `suche/suche.py`. `python stimme.py suche/texte.json vertonung/suche`,
dann `python suche/suche.py alles`. Ergebnis: `suche_linear.mp4`, `suche_binaer.mp4`. Die Pausen füllen automatisch auf 30 s auf.
Die Zahlen sind absichtlich andere als im Trainingsraum der Kampagne (`A4T`). Eingebaut in System 1 ab Schritt 3 (gleiche Dateinamen in `videos/`).

## Intro zur Kampagne (Prolog)
`intro/` enthält Texte (`texte_konrad.json`, `texte_bot.json`) und `intro.py`. Herr Konrad spricht mit KI-Stimme, der Bot mit verzerrter Windows-Stimme.
Herr Förderer spricht nicht: seine Stimme nur mit seinem Einverständnis nachbilden.
`python stimme.py intro/texte_konrad.json vertonung/intro`, dann `.\vertonung\sprechen.ps1 -Quelle ..\intro\texte_bot.json -Ziel intro_bot`,
danach `python intro/intro.py alles`. Ergebnis: `intro_serverausfall.mp4`.

## 3D-Avatare (noch nicht in der Kampagne eingebaut)
`avatar3d/figur.html` enthält alle drei Figuren als 3D-Modell (ein WebGL-Shader, keine externen Dateien): `k` Herr Konrad, `f` Herr Förderer, `c` CHAOS-BOT.
Steuerbar sind `auf` (Mund), `lid` (Augen), `gier` und `nick` (Kopf). Fertige Bilder: `avatar3d/av_k_3d.png`, `av_f_3d.png`, `av_c_3d.png` (800×800, rund, transparent).
- `node avatar3d/rendern.js <bild.png> '{"figur":"f","n":800}'` rendert Einzelbilder, `node avatar3d/sprechen.js <ton> <video.mp4> [Größe] [Figur]` ein sprechendes Video mit KI-Hinweis.
- Beide nutzen Edge über Playwright; vorher `$env:NODE_PATH = "$env:USERPROFILE\Tools\node\node_modules"`.

## Einbau in die Kampagne
Eingebaut sind `intro_serverausfall.mp4` (als `videos/intro.mp4`, Prolog) und `erklaervideo_bubblesort_3d.mp4` (als `videos/bubblesort.mp4`, System 5 ab Schritt 3).
Nach neuem Rendern die Datei dorthin kopieren. Weitere Videos: Titel in `VID` und `video:{ids:[…],ab}` im Kapitel eintragen (siehe CLAUDE.md im Hauptordner).
Kurze Videos (unter ca. 20 MB) sind für GitHub problemlos.
