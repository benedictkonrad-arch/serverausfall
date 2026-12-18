# Scratch-Editor für die Werkbank

Unveränderter Scratch-Editor der Scratch Foundation (`scratch-gui` 5.3.0, npm, Lizenz AGPL-3.0,
Quelltext: https://github.com/scratchfoundation/scratch-editor) mit React 16.14.0 (MIT).
Die Kampagne bettet `editor.html` in der Werkbank ein (gleicher Ursprung auf GitHub Pages) und liest das Projekt
direkt aus dem Editor, um die Arbeitsblätter zu prüfen. Nichts davon wird an fremde Server geschickt;
nur Figuren/Klänge aus der Scratch-Bibliothek („Figur wählen“) lädt der Editor von (cdn.)assets.scratch.mit.edu.

Scratch ist ein Projekt der Scratch Foundation. Name und Logo sind Marken des MIT (siehe TRADEMARK-scratch.txt);
diese Seite ist kein Angebot der Scratch Foundation.

Bilder der Tutorials in anderen Sprachen als Englisch sind weggelassen (Deutsch gibt es dort nicht).

Aktualisieren: `npm pack scratch-gui@<Version>` und `react@16`/`react-dom@16`, `dist/` (ohne .map) und die
UMD-Dateien hierher kopieren, `editor.html` behalten.
