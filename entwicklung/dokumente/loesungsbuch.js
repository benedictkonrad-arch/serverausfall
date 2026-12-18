const L = require('./lib');
const fs = require('fs');
const path = require('path');
// Eingangsdaten von daten_holen.js; Ordner über LB_DATEN, Ausgabedatei als Argument
const DIR = process.env.LB_DATEN || path.join(__dirname, 'daten');
const OUT = process.argv[2] || path.join(DIR, 'Serverausfall_Loesungsbuch.docx');
const { p, small, bullets, h1, h1np, h2, h3, table, info, merk, makeDoc, save, CW, AlignmentType, code } = L;
const D = JSON.parse(fs.readFileSync(path.join(DIR, 'dump.json')));
const SOL = JSON.parse(fs.readFileSync(path.join(DIR, 'sol.json')));
const Q = SOL.Q, M = SOL.M, LOG = SOL.L, CHK = SOL.chk;
const c = [];
// Arbeitsblätter heißen in der Kampagne wie das System; die Skript-Nummer steht für die Lehrkraft in Klammern
const AB_NAME = { B3: 'Kühlung 1 + 2 (B3, B4)', B5: 'Ortsdatenbank (B5)', B6: 'Sortier-Modul (B6)', B7: 'Türsteuerung (B7)', B8: 'Zufallsgenerator (B8)', B9: 'Wartungsroboter (B9)' };
const abName = k => AB_NAME[k] || k;
const CODE='ZMJWWBMV', WORD='REBOOTEN';
const qa = id => Q[id].map((x, i) => `${i + 1}) ${x.a}`).join(' · ');
const ka = id => M[id].keys.map(k => k.a).join(' · ');
const W = [450, 1550, 850, 3316, 2700, 1000]; // Nr, Schritt, Art, Was tun, Lösung, Code
const HEAD = ['Nr.', 'Schritt', 'Art', 'Was die Schüler tun', 'Lösung / Erwartung', 'Code'];
function stepTable(ci, rows) {
  const ch = D.res[ci];
  const data = rows.map((r, i) => { const st = ch.steps[i]; return [String(i + 1), st.t, st.kann ? '⭐ Kann' : 'Pflicht', r[0], r[1], (st.letters || []).join(' ') || '–']; });
  const fills = {}; ch.steps.forEach((st, i) => { if (st.kann) fills['r' + (i + 1)] = 'FFF4D6'; });
  return table([HEAD, ...data], W, { size: 18, fills });
}
function logbuch(ci) { return merk('Logbuch – Lösung', LOG[ci].map(t => t.replace(/«([^»]+)»/g, '**$1**'))); }
function checks(keys) {
  const out = [h3('Automatische Projektprüfung (Upload der .sb3-Datei im Arbeitsblatt)')];
  keys.forEach(k => { out.push(p(`**${{ B3: 'B3 Meine Städte', B4: 'B4 Listen anwenden', B5: 'B5 Gemeinden finden', B6: 'B6 Bubble Sort', B7: 'B7 Farbbalken-Spiel', B7S: 'B7 Schaltjahr-Challenge', B8: 'B8 Würfelspiel', B9: 'B9 Memory' }[k]}** – Prüfpunkte und Tipp, den die Schüler bei ❌ sehen:`));
    out.push(table([['Prüfpunkt', 'Tipp bei ❌'], ...CHK[k].map(x => [x.label, x.tip])], [4600, CW - 4600], { size: 17 })); });
  return out;
}
function hints(ci) {
  const ch = D.res[ci]; const rows = ch.steps.filter(s => s.hints.length).map(s => [s.t + (s.kann ? ' ⭐' : ''), s.hints.join(' → ')]);
  return [h3('Tipps im Spiel (Herr Konrad)'), small('Der erste Tipp pro Schritt ist gratis, jeder weitere kostet einen Stern. Nach zwei Fehlversuchen weist das Spiel auf die Tipps hin.'), table([['Schritt', 'Tipps (in dieser Reihenfolge)'], ...rows], [2200, CW - 2200], { size: 17 })];
}

// ---------- Titel ----------
c.push(new L.D.Paragraph({ style: 'Title', children: [new L.D.TextRun('Serverausfall an der St. Landolin')] }));
c.push(p('**Begleitheft und Lösungsbuch zur Algorithmen-Kampagne · IMP Klasse 8**', { size: 28, color: '2E75B6' }));
c.push(p('Für die Lehrkraft. Enthält Ablauf, Organisation, alle Codes und die Lösungen aller Pflicht- und Kann-Aufgaben der Kampagne (online: benedictkonrad-arch.github.io/serverausfall).', { color: '595959' }));
c.push(info('Die Kampagne in einem Satz', ['CHAOS-BOT hat acht Systeme des Schulnetzes übernommen. In acht Kapiteln (je etwa eine Doppelstunde) erarbeiten die Schüler Suchen, Sortieren, Listen, Logik, Zufall und Unterprogramme – interaktiv in der Geschichte und mit den Scratch-Arbeitsblättern B3–B9. Am Ende steht der verschlüsselte Neustart-Code (Cäsar) und der Übergang zum Abschlussprojekt (B10).']));

c.push(h2('Überblick: Kapitel, Stunden und Codes'));
c.push(table([['System', 'Thema', 'Arbeitsblatt / Startprojekt', 'Zugangscode', 'Buchstabe'],
  ...D.res.map((ch, i) => [`${i + 1} ${ch.title}`, ch.theme, ch.ab ? abName(ch.ab) : '– (unplugged, interaktiv)', ch.code || 'frei', CODE[i]])],
  [2300, 2500, 1900, 1500, CW - 8200], { size: 18 }));
c.push(small('Zeitbedarf: je Kapitel etwa eine Doppelstunde (Kapitel 1 und 2 eher kürzer, Kapitel 3, 5 und 6 wegen der Scratch-Missionen eher länger). Kann-Aufgaben füllen die Zeit für schnelle Gruppen.'));

c.push(h2('So funktioniert die Kampagne'));
c.push(h3('Freischalten im eigenen Tempo'));
c.push(bullets(['System 1 ist offen. Jeder erledigte **Pflicht**-Schritt verrät einen oder zwei Buchstaben des Zugangscodes für das nächste System (in diesem Heft steht bei jedem Schritt, welchen Buchstaben er freigibt).',
  'Hat eine Gruppe alle Buchstaben, tippt sie den Code auf der Übersicht ein und macht direkt weiter. Sie können einen Code auch an die Tafel schreiben, um eine Gruppe weiterzulassen.',
  'Schritte lassen sich nur der Reihe nach bearbeiten. Den letzten Buchstaben gibt es erst, wenn das ganze Kapitel inklusive Scratch-Mission fertig ist.',
  'Jedes fertige Kapitel liefert einen Buchstaben des Neustart-Codes (Leiste oben). Die Buchstaben sind Cäsar-verschlüsselt: Die Schüler sammeln **ZMJWWBMV**. Im Finale entschlüsseln sie mit der Cäsar-Scheibe (Verschiebung 8 = Anzahl der Systeme, drei gestufte Tipps) und erhalten **REBOOTEN**.']));
c.push(h3('Pflicht und ⭐ Kann'));
c.push(bullets(['**Pflicht**-Schritte sind nötig für den Code. Sie steigen im Niveau: von Karten zum Anfassen (Kapitel 1–2) über einen Zähler Schritt für Schritt (Kapitel 3) bis zu Index i, i + 1 und Zwischenspeicher wie in Scratch (Kapitel 4–5), zusammengesetzten Bedingungen (6) und Unterprogrammen (8).',
  '**⭐ Kann**-Aufgaben (eine pro Kapitel, gestrichelt gold) sind freiwillig, schwerer und bringen einen Bonusstern auf der Urkunde. In diesem Heft sind sie gelb hinterlegt.']));
c.push(h3('Sterne, Tipps, Hilfen'));
c.push(bullets(['Pro Kapitel 3 Sterne. Der erste Tipp pro Schritt ist gratis, jeder weitere kostet einen Stern (höchstens 24 Sterne + Bonussterne).',
  'Die Rückmeldungen sind gestuft: Beim ersten Fehler kommt ein Denkanstoß, beim zweiten die Lösung bzw. mehr Hilfe (z. B. Vergleichshilfe bei der Sortiermaschine, Rechenhilfe bei der binären Suche).']));
c.push(h3('Werkbank: Arbeitsblatt + Scratch'));
c.push(bullets(['In jeder Scratch-Mission öffnet „📄 Arbeitsblatt + Scratch öffnen“ die Werkbank: links das Arbeitsblatt (B3–B10, mit Häkchen und Notizfeldern), rechts die Schritte.',
  '„Scratch rechts daneben öffnen“ öffnet scratch.mit.edu (oder TurboWarp) als eigenes Fenster rechts; die Kampagne mit Win + ← nach links schieben. Internet nötig.',
  '„⬇ Startprojekt“ lädt die .sb3-Datei mit Bühnenbild und Figuren (ohne Skripte). Im Editor: Datei → Von deinem Computer laden.',
  'Speichern: Datei → Auf deinem Computer speichern. Danach im Arbeitsblatt unter der Aufgabe „📤 Aufgabe prüfen“ – die Prüfung zeigt pro Teilaufgabe ✅/❌ mit Tipp und hakt bestandene Teilschritte ab.',
  'Der Prüfer kontrolliert die Programmstruktur (welche Blöcke wo stecken), führt das Programm aber nicht aus. Ob es richtig rechnet, zeigen die Schlüsselfragen der Mission.']));
c.push(h3('Freigaben bei den Spielen'));
c.push(p('Farbbalken-Spiel (Kap. 6), Würfelspiel (Kap. 7) und Memory (Kap. 8) brauchen entweder Ihren Freigabecode nach Sichtprüfung – **BALKEN**, **FAIR**, **MEMORY** – oder eine vollständig bestandene Projektprüfung im Arbeitsblatt.'));
c.push(h3('Lehrkraft-Bereich: Strg + Alt + L'));
c.push(bullets(['Unsichtbar für Schüler, öffnet mit Strg + Alt + L (Esc schließt).', 'Enthält alle Codes, eine Kurzlösung, die Lösungsprojekte (.sb3) zum Herunterladen und Knöpfe: Kapitel öffnen, alle Kapitel freischalten, **alle Kapitel + alle Schritte freischalten** (frei springen, z. B. zum Vorführen – erledigt wird dabei nichts), Schritt als erledigt markieren, Spielstand löschen.']));
c.push(h3('Begleitheft für die Schüler'));
c.push(p('Zu jedem System gibt es eine Seite im Begleitheft (Word, auch in der Kampagne auf der Übersicht und in jedem Logbuch-Schritt zum Herunterladen). Das **Logbuch ist in jedem Kapitel der letzte Pflichtschritt**: erst der Lückentext im Spiel, dann die Seite „System N“ im Begleitheft. Das Kapitel ist erst repariert, wenn die Schüler bestätigen, dass die Heftseite ausgefüllt ist. Dazu gibt es eine kostenlose aufklappbare „Hilfe zum Begleitheft“ (Hinweise, wo etwas steht – keine Lösungen) und gestufte Tipps von Herrn Konrad zum Lückentext. Die Lösung mit rot eingetragenen Antworten liegt als eigene Datei bei.'));
c.push(h3('Spielstand'));
c.push(bullets(['Gespeichert im Browser des Rechners. Bei Rechnerwechsel: „📲 Spielstand mitnehmen (QR + Code)“ – der kurze Code (Name_1234-5678-9012) oder der QR-Code mit vollem Stand inkl. Notizen – oder „💾 Spielstand als Datei sichern“.',
  'Live-Übersicht: Mit Klassencode erscheint der Fortschritt auf der Lehrerseite (lehrer.html). Verlorene kurze Codes zeigt dort der Knopf 🔑 beim Decknamen.', '„🗑️ Alles zurücksetzen“ (Übersicht) löscht nach Rückfrage alles auf diesem Rechner – z. B. für die nächste Klasse.', 'Am Ende: Urkunde und Logbuch drucken. Das Logbuch ist die Zusammenfassung der Merksätze (Lösungen unten je Kapitel).']));

// ---------- Kapitel ----------
const DIMS = JSON.parse(fs.readFileSync(path.join(DIR, 'dims.json')));
function shot(ci, si) { const f = `s_${ci}_${si}.jpg`; const [w, h] = DIMS[f]; const maxH = 470, maxW = 560; const width = Math.round(Math.min(maxW, maxW * maxH / (h * maxW / w))); return L.img(path.join(DIR, f), width, { keepNext: true }); }
// je Schritt: [So wird's gelöst, Lösung]
// Lösungstexte je Schritt: entwicklung/loesungen.json (auch im Lehrkraft-Bereich der Kampagne)
const LS = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'loesungen.json'), 'utf8'));
const CH = LS.systeme.map(s => s.schritte);
const CHKMAP = [[], [], ['B3', 'B4'], ['B5'], ['B6'], ['B7', 'B7S'], ['B8'], ['B9']];
const NOTES = LS.systeme.map(s => s.hinweis);
D.res.forEach((ch, ci) => {
  c.push(h1(`System ${ci + 1}: ${ch.title}`));
  c.push(p(`**Thema:** ${ch.theme} · **Zugangscode:** ${ch.code || 'frei (erstes System)'} · **Buchstabe (verschlüsselt):** ${CODE[ci]} (= ${WORD[ci]})${ch.ab ? ` · **Arbeitsblatt:** ${abName(ch.ab)}` : ''}`));
  c.push(info('Hinweis für den Unterricht', [NOTES[ci]]));
  ch.steps.forEach((st, si) => {
    const r = CH[ci][si] || ['', ''];
    const let_ = (st.letters || []).join(' ');
    c.push(h3(`${si + 1}. ${st.t} · ${st.kann ? '⭐ Kann' : 'Pflicht'}${let_ ? ` · gibt Codebuchstabe ${let_}` : ''}`));
    c.push(shot(ci, si));
    c.push(table([["So wird's gelöst", 'Lösung'], [r[0], r[1]]], [Math.round(CW * 0.55), CW - Math.round(CW * 0.55)], { size: 19, fills: st.kann ? { r1: 'FFF4D6' } : {} }));
  });
  c.push(logbuch(ci));
  if (CHKMAP[ci].length) c.push(...checks(CHKMAP[ci]));
  c.push(...hints(ci));
});

c.push(h1('Finale: Der verschlüsselte Neustart-Code'));
c.push(p('Nach allen acht Systemen stehen in der Leiste die Buchstaben **ZMJWWBMV**. CHAOS-BOT verrät, dass sie verschlüsselt sind („mein Lieblings-Römer“). Mit der Cäsar-Scheibe probieren die Schüler Verschiebungen aus.'));
c.push(L.img(path.join(DIR, 'finale.jpg'), 520, { keepNext: true }));
c.push(table([["So wird's gelöst", 'Lösung'], [LS.finale.so, LS.finale.loesung]], [Math.round(CW * 0.55), CW - Math.round(CW * 0.55)], { size: 19 }));
c.push(small('Wird der verschlüsselte Code ZMJWWBMV eingetippt, weist das Spiel darauf hin, dass er erst entschlüsselt werden muss.'));
// ---------- Anhang ----------
c.push(h1('Anhang: Alle Codes auf einen Blick'));
c.push(table([['Wofür', 'Code'], ...D.res.slice(1).map((ch, i) => [`Zugang System ${i + 2}: ${ch.title}`, ch.code]),
  ['Freigabe Farbbalken-Spiel (Kap. 6)', 'BALKEN'], ['Freigabe Würfelspiel (Kap. 7)', 'FAIR'], ['Freigabe Memory (Kap. 8)', 'MEMORY'], ['Neustart-Code (gesammelt, verschlüsselt)', 'ZMJWWBMV'], ['Neustart-Code (entschlüsselt, Cäsar −8)', 'REBOOTEN'], ['Lehrkraft-Bereich', 'Strg + Alt + L']], [6000, CW - 6000], { size: 20 }));
c.push(h2('Häufige Fragen'));
c.push(bullets(['**Eine Gruppe kommt nicht weiter.** Lehrkraft-Bereich → Kapitel öffnen oder „Aktuellen Schritt als erledigt markieren“. Oder den Zugangscode nennen.',
  '**Scratch öffnet sich nicht.** Pop-ups für die Seite erlauben oder den Link unter den Schritten in der Werkbank nutzen. Internet ist nötig.',
  '**Der Prüfer meldet „Keine gültige .sb3-Datei“.** Es wurde vermutlich eine andere Datei gewählt. Im Editor: Datei → Auf deinem Computer speichern, dann diese Datei hochladen.',
  '**Liste hat nach dem Import mehr als 1101 Einträge.** Liste vor dem Import leeren (lösche alles aus …).',
  '**Neue Klasse am selben Rechner.** Übersicht → „🗑️ Alles zurücksetzen“.']));

save(makeDoc({ title: 'Serverausfall – Begleitheft und Lösungsbuch', short: 'Serverausfall – Lösungsbuch', children: c.flat(5) }), OUT);
