const L = require('./lib');
const { SOL, p, small, bullets, h1, h1np, h2, h3, table, info, merk, makeDoc, save, CW, AlignmentType, code, gap } = L;
const c = [];
const CEN = n => Array(n).fill(AlignmentType.CENTER);
const box = (title, lines) => merk(title, lines);
const head = (n, title, theme, when) => { c.push(h1(`System ${n}: ${title}`)); c.push(small(`Thema: ${theme} · Ausfüllen: ${when}`)); };

// Deckblatt
c.push(new L.D.Paragraph({ style: 'Title', children: [new L.D.TextRun('Serverausfall – Begleitheft')] }));
c.push(p('Algorithmen · IMP Klasse 8', { size: 28, color: '2E75B6' }));
c.push(p('Haltet hier die wichtigsten Dinge aus jedem System fest. Füllt die Lücken aus, sobald ihr im Spiel beim **Logbuch** angekommen seid – oder direkt, wenn ihr etwas Neues herausgefunden habt. Das Heft ist eure Zusammenfassung für das Abschlussprojekt.'));
c.push(table([['Team', SOL ? '' : ' '], ['Namen', ' ']], [2000, CW - 2000], { header: false, size: 22, rowHeight: 520, fills: { c0: 'DEEAF6' } }));
c.push(h2('Unsere Codes'));
c.push(table([['System', 'Zugangscode', 'Buchstabe (verschlüsselt)', 'Sterne ★', 'Kann ⭐'],
  ...['1 Archiv', '2 Stundenplan', '3 Kühlung', '4 Ortsdatenbank', '5 Sortier-Modul', '6 Türsteuerung', '7 Zufall', '8 Roboter'].map((s, i) => [s, i === 0 ? 'frei' : SOL ? `{{${['', 'BLASE', 'LISTE', 'SUCHE', 'TAUSCH', 'WAHR', 'WUERFEL', 'ROBOTER'][i]}}}` : '', SOL ? `{{${'ZMJWWBMV'[i]}}}` : '', '', ''])],
  [2600, 2200, 2200, 1400, CW - 8400], { size: 20, rowHeight: 460, align: [AlignmentType.LEFT, ...CEN(4)] }));
c.push(p('Verschlüsselter Neustart-Code: ' + (SOL ? '{{Z M J W W B M V}}' : '__  __  __  __  __  __  __  __'), { size: 24 }));
c.push(p('Entschlüsselt (im Finale mit der Cäsar-Scheibe): ' + (SOL ? '{{R E B O O T E N}}' : '__  __  __  __  __  __  __  __') + '   Verschiebung: ' + (SOL ? '{{8}}' : '____'), { size: 24 }));

// 1
head(1, 'Das Schülerakten-Archiv', 'Lineare und binäre Suche', 'nach „Wissen“ und „Üben“');
c.push(box('Zwei Suchverfahren', [
  'Die **lineare Suche** prüft die Werte einer Liste {{nacheinander}}, bis der gesuchte Wert gefunden ist. Sie funktioniert auch bei {{unsortierten}} Listen. Im schlechtesten Fall muss man {{alle}} Werte prüfen.',
  'Die **binäre Suche** funktioniert nur bei {{sortierten}} Listen. Sie prüft immer die {{Mitte}} des Suchbereichs. Ist der Wert dort zu klein, sucht sie {{rechts}} weiter, sonst {{links}}. In jedem Schritt wird der Suchbereich {{halbiert}}.',
  'Mitte = (linke Grenze + rechte Grenze) : 2, {{abgerundet}}.']));
c.push(p('**Beispiel:** Gesucht ist 34 in der Liste (Positionen 0 bis 9):'));
c.push(table([['Pos.', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9'], ['Wert', '3', '8', '12', '15', '21', '27', '30', '34', '41', '46']], [1000, ...Array(10).fill(Math.floor((CW - 1000) / 10))], { size: 20, align: CEN(11) }));
c.push(p('1. Schritt: Mitte = (0 + 9) : 2 = 4,5 → Position {{4}}, Wert {{21}} → zu {{klein}} → rechts weiter.'));
c.push(p('2. Schritt: Mitte = ({{5}} + 9) : 2 = {{7}} → Wert 34 → gefunden nach {{2}} Schritten.'));
c.push(table([['Anzahl Werte', '10', '100', '1000', '1 000 000'], ['lineare Suche (höchstens)', '10', '{{100}}', '{{1000}}', '{{1 000 000}}'], ['binäre Suche (höchstens)', '4', '{{7}}', '{{10}}', '{{20}}']], [3000, 1700, 1700, 1700, CW - 8100], { size: 20, align: [AlignmentType.LEFT, ...CEN(4)] }));
c.push(small('Die Spalte 1 000 000 ist ⭐ Kann (Profi-Archiv).'));

// 2
head(2, 'Der Stundenplan-Server', 'Sortieren mit Bubble Sort', 'nach „Üben“');
c.push(box('Bubble Sort (Sortieren durch Vertauschen)', [
  'Bubble Sort vergleicht immer zwei {{benachbarte}} Elemente. Ist das linke {{größer}}, werden sie {{getauscht}}.',
  'Nach jedem **Durchlauf** steht das {{größte}} noch unsortierte Element ganz {{rechts}} – es steigt auf wie eine {{Luftblase}}.',
  'Bei n Elementen braucht man {{n − 1}} Durchläufe.',
  'Absteigend sortieren: tauschen, wenn das linke Element {{kleiner}} ist.']));
c.push(p('**Beispiel – erster Durchlauf** von 5 1 4 2 8. Tragt nach jedem Vergleich die Liste ein:'));
c.push(table([['Vergleich', 'tauschen?', 'Liste danach'], ['5 und 1', '{{ja}}', '{{1 5 4 2 8}}'], ['5 und 4', '{{ja}}', '{{1 4 5 2 8}}'], ['5 und 2', '{{ja}}', '{{1 4 2 5 8}}'], ['5 und 8', '{{nein}}', '{{1 4 2 5 8}}']], [2400, 2000, CW - 4400], { size: 20, rowHeight: 420 }));
c.push(p('⭐ Kann: Höchstens nötige Tausche bei n Elementen: {{n · (n − 1) : 2}}. Bei 20 Elementen: {{190}}.'));

// 3
head(3, 'Die Kühlung des Serverraums', 'Listen in Scratch: Summe, Maximum, Minimum', 'nach „Spiel Computer“ und den Missionen (AB B3, B4)');
c.push(box('Variable und Liste', [
  'Eine **Variable** speichert {{einen}} Wert. Eine **Liste** speichert {{beliebig viele}} Werte an nummerierten Positionen. In Scratch beginnt die Nummerierung bei {{1}}.',
  'Um alle Einträge nacheinander zu bearbeiten, braucht man eine Variable als {{Zähler}}. Sie wird nach jedem Durchgang um {{1}} erhöht.']));
c.push(table([['Scratch-Block', 'Was er tut'], ['füge (Ding) zu [Liste] hinzu', '{{hängt einen Eintrag hinten an}}'], ['lösche alles aus [Liste]', '{{leert die Liste}}'], ['Länge von [Liste]', '{{Anzahl der Einträge}}'], ['Element (3) von [Liste]', '{{liefert den 3. Eintrag}}'], ['ersetze Element (2) von [Liste] durch (Ding)', '{{überschreibt den 2. Eintrag}}']], [4600, CW - 4600], { size: 20, rowHeight: 400 }));
c.push(p('**So findet das Programm das Maximum:**'));
c.push(code(['setze [Zähler] auf 1', 'setze [Maximum] auf (Element ____ von [Messwerte])', 'wiederhole (Länge von [Messwerte]) mal', '    falls (Element (Zähler) von [Messwerte]) ____ (Maximum) dann', '        setze [Maximum] auf (Element (Zähler) von [Messwerte])', '    ändere [Zähler] um 1'].map(l => SOL ? l.replace('Element ____', 'Element 1').replace(') ____ (', ') > (') : l)));
c.push(box('Merke', ['Die Summe startet bei {{0}}. Maximum und Minimum starten bei {{Element 1}} – nicht bei 0, sonst findet das Minimum nie einen kleineren Wert.',
  'Beim Minimum wird „>“ ersetzt durch {{<}}.',
  'Unsere Ergebnisse für 41 47 39 52 48 55 44: Summe {{326}}, Maximum {{55}}, Minimum {{39}}.']));

// 4
head(4, 'Die Ortsdatenbank', 'Lineare Suche in Scratch', 'nach „Skript-Puzzle“ und der Mission (AB B5)');
c.push(box('Lineare Suche mit Index i', [
  'Der Zähler heißt **Index i** und startet bei {{1}}. Die Suche vergleicht Element i mit dem gesuchten Wert. Stimmen sie überein, gibt sie {{i}} aus und {{stoppt}}. Sonst wird i um {{1}} erhöht.',
  'Die Meldung „nicht in Liste“ steht {{nach}} der Schleife, denn erst nach dem {{letzten}} Vergleich ist sicher, dass der Wert fehlt.',
  'Fertige Suchblöcke in Scratch: <[Liste] {{enthält}} (Ding)?> und ({{Nummer}} von (Ding) in [Liste]).',
  'Den Anfangsbuchstaben eines Wortes liefert (Zeichen {{1}} von (Wort)).']));
c.push(p('**Ablauf:**'));
c.push(table([['Start: Index i = 1, frage nach dem Ort e'], ['Ist i größer als die Länge der Liste? → ja: {{„e nicht in Liste“ ausgeben}}'], ['Ist Element i gleich e? → ja: {{Position i ausgeben und stoppen}}'], ['sonst: {{i um 1 erhöhen}} → zurück zur ersten Frage']], [CW], { header: false, size: 20, rowHeight: 440 }));
c.push(p('Unsere Ergebnisse: Ettenheim steht an Position {{292}}. Steht ein Ort nicht in der Liste, braucht die Suche {{1101}} Vergleiche.'));
c.push(p('⭐ Kann: Mit E beginnen {{65}} Gemeinden, auf „heim“ enden {{111}}.'));

// 5
head(5, 'Das Sortier-Modul', 'Bubble Sort in Scratch', 'nach der „Index-Maschine“ und der Mission (AB B6)');
c.push(box('Tauschen mit Zwischenspeicher', ['Um zwei Werte zu tauschen, braucht man einen {{Zwischenspeicher}} – wie den leeren Becher C beim Becher-Problem.']));
c.push(table([['Schritt', 'Scratch-Block'], ['1', '{{setze [Zwischenspeicher] auf (Element (Index i))}}'], ['2', '{{ersetze Element (Index i) durch (Element ((Index i) + 1))}}'], ['3', '{{ersetze Element ((Index i) + 1) durch (Zwischenspeicher)}}']], [1200, CW - 1200], { size: 20, rowHeight: 460 }));
c.push(box('Aufbau von Bubble Sort in Scratch', [
  'Bubble Sort besteht aus zwei {{verschachtelten}} Schleifen.',
  'Die äußere Schleife zählt die {{Durchläufe}}: wiederhole ({{Länge der Liste − 1}}) mal.',
  'Am Anfang jedes Durchlaufs: setze [Index i] auf {{1}}. Die innere Schleife vergleicht Element i und Element {{i + 1}}, danach wird Index i um 1 erhöht.',
  'Am Ende jedes Durchlaufs wird „Anzahl Tausche“ um {{−1}} geändert – der größte Wert steht schon richtig.',
  'Unser Test: 9 7 5 3 1 8 → {{1 3 5 7 8 9}} mit {{11}} Tauschen.']));

// 6
head(6, 'Die Türsteuerung', 'UND, ODER, NICHT', 'nach „Schaltlabor“ und „Kalender-Regel“ (AB B7)');
c.push(box('Aussagen', ['Eine **Aussage** ist ein Satz, der entweder {{wahr}} oder {{falsch}} ist. Meinungen wie „Ulm ist schöner als Freiburg“ sind {{keine}} Aussagen.']));
c.push(table([['A', 'B', 'A UND B', 'A ODER B', 'NICHT A'], ['wahr', 'wahr', '{{wahr}}', '{{wahr}}', '{{falsch}}'], ['wahr', 'falsch', '{{falsch}}', '{{wahr}}', '{{falsch}}'], ['falsch', 'wahr', '{{falsch}}', '{{wahr}}', '{{wahr}}'], ['falsch', 'falsch', '{{falsch}}', '{{falsch}}', '{{wahr}}']], Array(5).fill(Math.floor(CW / 5)), { size: 20, align: CEN(5), rowHeight: 420 }));
c.push(box('Merke', ['UND ist nur wahr, wenn {{beide}} Aussagen wahr sind. ODER ist wahr, wenn {{mindestens eine}} wahr ist. NICHT {{kehrt den Wahrheitswert um}}.',
  'Der Operator **mod** liefert den {{Rest}} einer Division: 17 mod 5 = {{2}}. Eine Zahl ist durch 4 teilbar, wenn Zahl mod 4 = {{0}}.',
  'Schaltjahr: ((Jahr mod 4 = 0) {{UND}} NICHT (Jahr mod 100 = 0)) {{ODER}} (Jahr mod 400 = 0).',
  'Schaltjahre sind z. B. {{2000, 2024, 2400}} – keine Schaltjahre sind {{1900, 2100}}.']));

// 7
head(7, 'Der Zufallsgenerator', 'Zufallszahlen', 'nach „Wissen“ und der Mission (AB B8)');
c.push(box('Zufall', [
  'Ein **Zufallsexperiment** kann man beliebig oft wiederholen. Alle möglichen Ergebnisse sind bekannt, aber welches eintritt, ist {{nicht vorhersagbar}}.',
  'Bei einem fairen Würfel hat jede Augenzahl die Wahrscheinlichkeit {{1/6}}. Je öfter man würfelt, desto {{gleichmäßiger}} werden die Häufigkeiten.',
  'Bei zwei Würfeln gibt es {{36}} Kombinationen. Die Summe {{7}} ist am häufigsten ({{6}} Kombinationen), die Summen 2 und 12 sind am seltensten (je {{1}}).',
  'Computer berechnen Zufallszahlen mit festen Algorithmen. Man nennt sie {{Pseudozufallszahlen}}. Scratch-Block: (Zufallszahl von (1) bis (6)).']));
c.push(p('Markiert alle Kombinationen mit der Summe 7:'));
c.push(table([['+', '1', '2', '3', '4', '5', '6'], ...[1, 2, 3, 4, 5, 6].map(r => [String(r), ...[1, 2, 3, 4, 5, 6].map(k => r + k === 7 && SOL ? '{{7}}' : '')])], Array(7).fill(Math.floor(CW / 7)), { size: 20, align: CEN(7), rowHeight: 400, fills: { r0: 'DEEAF6', c0: 'DEEAF6' } }));

// 8
head(8, 'Der Wartungsroboter', 'Unterprogramme', 'nach „Roboter 2“ und der Mission (AB B9)');
c.push(box('Unterprogramme', [
  'Treten Anweisungen {{mehrmals}} auf, fasst man sie in einem **Unterprogramm** zusammen. Sein Name wird wie eine Anweisung benutzt und {{ruft}} das Unterprogramm {{auf}}.',
  'Vorteile: Programme werden {{kürzer}} und {{übersichtlicher}}. Ändert man das Unterprogramm, ändert es sich {{überall}}.',
  'In Scratch: {{Meine Blöcke}} → Neuer Block. Unter dem Kopfblock „{{Definiere}} …“ stehen die Anweisungen.']));
c.push(p('Der Roboter mit dem eigenen Block „Stufe“:'));
c.push(table([['Definiere Stufe', 'Hauptprogramm'], [SOL ? '{{gehe vor · drehe rechts · gehe vor · drehe links}}' : '\n\n', SOL ? '{{4 × Stufe}}' : '']], [CW / 2, CW / 2], { size: 20, rowHeight: 900 }));
c.push(p('Ohne Unterprogramm: {{16}} Befehle. Mit Unterprogramm im Hauptprogramm: {{4}} Befehle.'));
c.push(h2('Und jetzt: euer eigenes Spiel!'));
c.push(p('Welche Algorithmen aus diesem Heft könnt ihr in eurem Spiel brauchen? (z. B. Liste für Highscores, Zufall für Gegner, Unterprogramm für Bewegungen)'));
c.push(...L.lines(4));

const out = SOL ? '/home/claude/out/Serverausfall_Begleitheft_SuS_Loesung.docx' : '/home/claude/out/Serverausfall_Begleitheft_SuS.docx';
save(makeDoc({ title: 'Serverausfall – Begleitheft' + (SOL ? ' (Lösung)' : ''), short: 'Serverausfall – Begleitheft' + (SOL ? ' · Lösung' : ''), children: c.flat(5) }), out);
