// Gemeinsame Bausteine für die IMP-8-Materialien
const fs = require('fs');
const path = require('path');
const D = require('docx');
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, ShadingType,
  BorderStyle, AlignmentType, HeadingLevel, PageBreak, ImageRun, Header, Footer, PageNumber,
  LevelFormat, VerticalAlign, TabStopType, TableLayoutType,
} = D;

const FONT = 'Arial';
const SOL = process.env.SOL === '1';
const RED = 'C00000';
const S = (a, b) => (SOL ? b : a);
const PAGE_W = 11906, MARGIN = 1020; // A4, ~1,8 cm Rand
const CW = PAGE_W - 2 * MARGIN;      // Inhaltsbreite in DXA (9866)

// Farben pro Phase
const PHASE = {
  'Einstieg':     { c: 'F4B183', t: '7F3F00' },
  'Erarbeitung':  { c: '9DC3E6', t: '1F4E79' },
  'Sicherung':    { c: 'A9D18E', t: '385723' },
  'Übung':        { c: 'FFD966', t: '7F6000' },
  'Vertiefung':   { c: 'C9B3E6', t: '4B2C7A' },
  'Reflexion':    { c: 'D9D9D9', t: '404040' },
  'Projekt':      { c: '8FD3C7', t: '0B5345' },
};

// ---------- Text-Hilfen ----------
// Inline-Markup: **fett**, _kursiv_, `code`
function runs(text, base = {}) {
  const out = [];
  const re = /(\*\*[^*]+\*\*|~[^~]+~|`[^`]+`|\{\{[^}]+\}\}|\[\[[^\]]+\]\])/g;
  let last = 0, m;
  const s = String(text);
  while ((m = re.exec(s))) {
    if (m.index > last) out.push(new TextRun({ text: s.slice(last, m.index), font: FONT, ...base }));
    const tok = m[0];
    if (tok.startsWith('{{')) { const a = tok.slice(2, -2); out.push(SOL ? new TextRun({ text: a, font: FONT, color: RED, bold: true, underline: {}, ...base, color: RED }) : new TextRun({ text: '_'.repeat(Math.max(10, Math.round(a.length * 1.3))), font: FONT, ...base })); }
    else if (tok.startsWith('[[')) { if (SOL) out.push(new TextRun({ text: tok.slice(2, -2), font: FONT, ...base, color: RED, bold: true })); }
    else if (tok.startsWith('**')) out.push(new TextRun({ text: tok.slice(2, -2), bold: true, font: FONT, ...base }));
    else if (tok.startsWith('`')) out.push(new TextRun({ text: tok.slice(1, -1), font: 'Courier New', ...base, size: base.size ? base.size - 1 : 21 }));
    else out.push(new TextRun({ text: tok.slice(1, -1), italics: true, font: FONT, ...base }));
    last = m.index + tok.length;
  }
  if (last < s.length) out.push(new TextRun({ text: s.slice(last), font: FONT, ...base }));
  return out;
}

function p(text, opts = {}) {
  const { size, bold, color, align, after = 100, before = 0, italics, keepNext, indent } = opts;
  return new Paragraph({
    children: runs(text, { size, bold, color, italics }),
    alignment: align, spacing: { after, before, line: 276 }, keepNext, indent,
  });
}
const small = (t, o = {}) => p(t, { size: 18, color: '555555', ...o });
function bullets(items, opts = {}) {
  return items.map(t => new Paragraph({ children: runs(t, { size: opts.size }), numbering: { reference: 'bul', level: opts.level || 0 }, spacing: { after: 60, line: 264 } }));
}
function numbered(items, ref = 'num') {
  return items.map(t => new Paragraph({ children: runs(t), numbering: { reference: ref, level: 0 }, spacing: { after: 60, line: 264 } }));
}
function code(lines, opts = {}) {
  const arr = Array.isArray(lines) ? lines : lines.split('\n');
  return cellBox(arr.map(l => new Paragraph({ children: [new TextRun({ text: l || ' ', font: 'Courier New', size: opts.size || 19 })], spacing: { after: 0 } })), { fill: 'F2F2F2', border: 'BFBFBF' });
}

function h1(text) { return new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text, font: FONT })], pageBreakBefore: true }); }
function h1np(text) { return new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text, font: FONT })] }); }
function h2(text, newPage = false) { return new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text, font: FONT })], pageBreakBefore: newPage }); }
function h3(text) { return new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun({ text, font: FONT })] }); }
const pb = () => new Paragraph({ children: [new PageBreak()] });
const gap = (after = 120, keepNext) => new Paragraph({ children: [], spacing: { after }, keepNext });

// ---------- Tabellen ----------
const B = (color = 'BFBFBF', style = BorderStyle.SINGLE, size = 4) => ({ style, size, color });
function borders(color, style, size) { const b = B(color, style, size); return { top: b, bottom: b, left: b, right: b }; }
const NOB = { top: B('FFFFFF', BorderStyle.NONE, 0), bottom: B('FFFFFF', BorderStyle.NONE, 0), left: B('FFFFFF', BorderStyle.NONE, 0), right: B('FFFFFF', BorderStyle.NONE, 0) };

function toParas(content, o = {}) {
  if (content === undefined || content === null) return [new Paragraph({ children: [] })];
  if (Array.isArray(content)) return content.flatMap(c => (typeof c === 'string' ? [p(c, { after: 40, ...o })] : [c]));
  if (typeof content === 'string') return content.split('\n').map(t => p(t, { after: 40, ...o }));
  return [content];
}

function table(rows, widths, opts = {}) {
  const total = widths.reduce((a, b) => a + b, 0);
  const { header = true, headFill = 'DEEAF6', size = 20, border = 'A6A6A6', fills = {}, align, rowHeight, valign, borderStyle } = opts;
  return new Table({
    width: { size: total, type: WidthType.DXA }, columnWidths: widths, layout: TableLayoutType.FIXED,
    rows: rows.map((r, ri) => new TableRow({
      tableHeader: header && ri === 0, cantSplit: true,
      height: rowHeight ? { value: rowHeight, rule: 'atLeast' } : undefined,
      children: r.map((c, ci) => {
        const isHead = header && ri === 0;
        const fill = fills[`${ri},${ci}`] || fills[`r${ri}`] || fills[`c${ci}`] || (isHead ? headFill : undefined);
        return new TableCell({
          width: { size: widths[ci], type: WidthType.DXA },
          borders: borders(border, borderStyle),
          shading: fill ? { fill, type: ShadingType.CLEAR, color: 'auto' } : undefined,
          margins: { top: 50, bottom: 50, left: 90, right: 90 },
          verticalAlign: valign || VerticalAlign.TOP,
          children: toParas(c, { size, bold: isHead || undefined, align: (align && align[ci]) || undefined, keepNext: (opts.keep !== false && ri < rows.length - 1) || undefined }),
        });
      }),
    })),
  });
}

// Einzelzelle als Box
function cellBox(children, { fill, border = 'A6A6A6', width = CW, borderSize = 6, style } = {}) {
  return new Table({
    width: { size: width, type: WidthType.DXA }, columnWidths: [width], layout: TableLayoutType.FIXED,
    rows: [new TableRow({ cantSplit: false, children: [new TableCell({
      width: { size: width, type: WidthType.DXA }, borders: borders(border, style, borderSize),
      shading: fill ? { fill, type: ShadingType.CLEAR, color: 'auto' } : undefined,
      margins: { top: 100, bottom: 100, left: 140, right: 140 }, children: toParas(children),
    })] })],
  });
}

// Wissensbaustein (kurzer Infotext)
function info(title, content) {
  return [cellBox([p('💡 ' + title, { bold: true, color: '1F4E79', after: 60 }), ...toParas(content)], { fill: 'EAF2FA', border: '9DC3E6' }), gap(100)];
}
// Merkkasten (oft mit Lücken)
function merk(title, content) {
  return [cellBox([p('✎ ' + (title || 'Merke'), { bold: true, color: '385723', after: 60 }), ...toParas(content, { after: 80 })], { fill: 'F3F9EE', border: '70AD47', borderSize: 12 }), gap(100)];
}
function hint(content, title = 'Hinweis für die Lehrkraft') {
  return [cellBox([p(title, { bold: true, color: '7F6000', after: 40, size: 20 }), ...toParas(content, { size: 20 })], { fill: 'FFF8E1', border: 'FFD966' }), gap(100)];
}

// Methoden-/Phasenleiste
function phase(name, method, meta) {
  const ph = PHASE[name] || PHASE['Reflexion'];
  return [gap(60, true), new Table({
    width: { size: CW, type: WidthType.DXA }, columnWidths: [1900, CW - 1900], layout: TableLayoutType.FIXED,
    rows: [new TableRow({ cantSplit: true, children: [
      new TableCell({ width: { size: 1900, type: WidthType.DXA }, borders: borders(ph.c), shading: { fill: ph.c, type: ShadingType.CLEAR, color: 'auto' }, margins: { top: 40, bottom: 40, left: 100, right: 100 }, verticalAlign: VerticalAlign.CENTER,
        children: [p(name.toUpperCase(), { bold: true, color: ph.t, size: 19, after: 0, keepNext: true })] }),
      new TableCell({ width: { size: CW - 1900, type: WidthType.DXA }, borders: borders(ph.c), margins: { top: 40, bottom: 40, left: 120, right: 100 }, verticalAlign: VerticalAlign.CENTER,
        children: [new Paragraph({ spacing: { after: 0 }, keepNext: true, children: [...runs(method, { bold: true, size: 20 }), ...(meta ? runs('   ·   ' + meta, { size: 18, color: '595959' }) : [])] })] }),
    ] })],
  }), gap(80, true)];
}

// Schreiblinien
function lines(n = 3) {
  const arr = [];
  for (let i = 0; i < n; i++) arr.push(new Paragraph({ children: [new TextRun({ text: ' ', font: FONT })], spacing: { before: 200, after: 0, line: 240 }, border: { bottom: { style: BorderStyle.DOTTED, size: 6, color: '7F7F7F', space: 1 } } }));
  arr.push(gap(80));
  return arr;
}
// Antwort: Schülerversion = Schreiblinien, Lösungsversion = rote Antwort
function ans(text, n = 2) {
  if (!SOL) return lines(n);
  return [...[].concat(text).map(t => new Paragraph({ children: runs(t, { color: RED }), spacing: { before: 60, after: 60 }, indent: { left: 200 } })), gap(60)];
}
// Kästchen-Feld für Skizzen
function sketch(heightTwips = 2400, label) {
  return [new Table({ width: { size: CW, type: WidthType.DXA }, columnWidths: [CW], rows: [new TableRow({ height: { value: heightTwips, rule: 'exact' }, children: [new TableCell({ width: { size: CW, type: WidthType.DXA }, borders: borders('A6A6A6', BorderStyle.DASHED), children: [p(label || '', { size: 16, color: '999999' })] })] })] }), gap(100)];
}

// Aufgabe
let taskCounter = 0;
function resetTasks() { taskCounter = 0; }
function task(text, opts = {}) {
  taskCounter++;
  const lbl = opts.label || `Aufgabe ${taskCounter}`;
  const out = [new Paragraph({ keepNext: true, spacing: { before: 120, after: 60 }, children: [
    new TextRun({ text: lbl + (opts.tag ? '  ' : ''), bold: true, font: FONT, color: '1F4E79' }),
    ...(opts.tag ? [new TextRun({ text: '[' + opts.tag + ']', font: FONT, size: 18, color: '7F7F7F' })] : []),
  ] })];
  out.push(...toParas(text, { after: 60, keepNext: true }));
  if (opts.sub) opts.sub.forEach((s, i) => {
    const letter = String.fromCharCode(97 + i) + ')';
    const st = typeof s === 'string' ? { t: s } : s;
    out.push(new Paragraph({ indent: { left: 360, hanging: 360 }, spacing: { after: 60 }, children: [new TextRun({ text: letter + '\t', font: FONT, bold: true }), ...runs(st.t)], tabStops: [{ type: TabStopType.LEFT, position: 360 }] }));
    if (st.ans !== undefined) out.push(...ans(st.ans, st.lines || 1));
    else if (st.lines) out.push(...lines(st.lines));
    if (st.extra) out.push(...[].concat(st.extra));
  });
  if (opts.ans !== undefined) out.push(...ans(opts.ans, opts.lines || 2));
  else if (opts.lines) out.push(...lines(opts.lines));
  if (opts.after) out.push(...[].concat(opts.after));
  return out;
}

// Kopfzeile für Arbeitsblätter
function nameLine() {
  return new Table({ width: { size: CW, type: WidthType.DXA }, columnWidths: [5200, 2400, CW - 7600], rows: [new TableRow({ children: ['Name:', 'Klasse:', 'Datum:'].map((t, i) => new TableCell({ width: { size: [5200, 2400, CW - 7600][i], type: WidthType.DXA }, borders: { ...NOB, bottom: B('7F7F7F') }, children: [p(t, { size: 18, color: '595959', after: 0 })] })) })] });
}
function sheet(title, sub, newPage = true) { // neues Schülerblatt
  return [h2(title, newPage), ...(sub ? [p(sub, { italics: true, color: '595959', after: 80 })] : []), nameLine(), gap(120)];
}

// Ausschneidekarten
function cards(items, cols = 3, opts = {}) {
  const w = Math.floor(CW / cols); const widths = Array(cols).fill(w);
  const rows = [];
  for (let i = 0; i < items.length; i += cols) {
    const r = items.slice(i, i + cols); while (r.length < cols) r.push('');
    rows.push(r);
  }
  return [new Table({ width: { size: w * cols, type: WidthType.DXA }, columnWidths: widths, layout: TableLayoutType.FIXED,
    rows: rows.map(r => new TableRow({ cantSplit: true, height: { value: opts.h || 1100, rule: 'atLeast' }, children: r.map(c => new TableCell({ width: { size: w, type: WidthType.DXA }, borders: borders('7F7F7F', BorderStyle.DASHED, 6), shading: opts.fill ? { fill: opts.fill, type: ShadingType.CLEAR, color: 'auto' } : undefined, margins: { top: 100, bottom: 100, left: 120, right: 120 }, verticalAlign: VerticalAlign.CENTER, children: toParas(c, { align: opts.center === false ? undefined : AlignmentType.CENTER, size: opts.size || 21 }) })) })) }), gap(100)];
}

// Bild
function img(file, widthPx, opts = {}) {
  const buf = fs.readFileSync(file);
  let dim;
  if (buf.readUInt32BE(12) === 0x49484452) dim = { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  else if (buf[0] === 0xFF && buf[1] === 0xD8) {
    let o = 2;
    while (o < buf.length) {
      const m = buf[o + 1], len = buf.readUInt16BE(o + 2);
      if (m >= 0xC0 && m <= 0xC3) { dim = { height: buf.readUInt16BE(o + 5), width: buf.readUInt16BE(o + 7) }; break; }
      o += 2 + len;
    }
  } else throw new Error('Bildformat unbekannt: ' + file);
  const w = widthPx, h = Math.round(dim.height * w / dim.width);
  const ext = path.extname(file).slice(1).toLowerCase().replace('jpeg', 'jpg');
  return new Paragraph({ alignment: opts.align || AlignmentType.CENTER, spacing: { after: opts.after ?? 100 }, keepNext: opts.keepNext,
    children: [new ImageRun({ type: ext, data: buf, transformation: { width: w, height: h }, altText: { title: opts.alt || 'Abbildung', description: opts.alt || 'Abbildung', name: path.basename(file) } })] });
}
// Bild neben Text (2 Spalten)
function side(left, right, lw = 0.55) {
  const a = Math.round(CW * lw), b = CW - a;
  return [new Table({ width: { size: CW, type: WidthType.DXA }, columnWidths: [a, b], layout: TableLayoutType.FIXED, rows: [new TableRow({ children: [
    new TableCell({ width: { size: a, type: WidthType.DXA }, borders: NOB, margins: { right: 120 }, children: toParas(left) }),
    new TableCell({ width: { size: b, type: WidthType.DXA }, borders: NOB, children: toParas(right) }),
  ] })] }), gap(80)];
}

// Selbsteinschätzung
function selfCheck(items) {
  const rows = [['Ich kann …', '😀', '🙂', '😐', '☹️']].concat(items.map(t => [t, '', '', '', '']));
  return [p('Selbsteinschätzung', { bold: true, color: '404040', before: 120, keepNext: true }), table(rows, [CW - 4 * 700, 700, 700, 700, 700], { headFill: 'EDEDED', size: 19, align: [null, AlignmentType.CENTER, AlignmentType.CENTER, AlignmentType.CENTER, AlignmentType.CENTER] }), gap(100)];
}

// Stundenverlauf (Lehrerteil)
function verlauf(rows) {
  const head = [['Phase', 'Zeit', 'Ablauf', 'Methode / Sozialform', 'Material']];
  const fills = {};
  rows.forEach((r, i) => { const ph = PHASE[r[0]]; if (ph) fills[`${i + 1},0`] = ph.c; });
  return [table(head.concat(rows), [1350, 650, 4466, 1900, 1500], { size: 18, fills, headFill: 'D9D9D9' }), gap(140)];
}

function makeDoc({ title, short, children }) {
  const fixed = [];
  children.filter(Boolean).forEach(ch => { if (ch instanceof Table && fixed.length && fixed[fixed.length - 1] instanceof Table) fixed.push(new Paragraph({ children: [], spacing: { after: 60 } })); fixed.push(ch); });
  children = fixed;
  return new Document({
    creator: 'IMP 8', title,
    styles: {
      default: { document: { run: { font: FONT, size: 22 } } },
      paragraphStyles: [
        { id: 'Title', name: 'Title', basedOn: 'Normal', run: { font: FONT, size: 48, bold: true, color: '1F4E79' }, paragraph: { spacing: { before: 0, after: 200 }, keepNext: true } },
        { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 34, bold: true, color: '1F4E79' }, paragraph: { spacing: { before: 0, after: 200 }, keepNext: true, outlineLevel: 0 } },
        { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 28, bold: true, color: '2E75B6' }, paragraph: { spacing: { before: 200, after: 120 }, keepNext: true, outlineLevel: 1 } },
        { id: 'Heading3', name: 'Heading 3', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 23, bold: true, color: '404040' }, paragraph: { spacing: { before: 160, after: 80 }, keepNext: true, outlineLevel: 2 } },
      ],
    },
    numbering: { config: [
      { reference: 'bul', levels: [
        { level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 400, hanging: 260 } } } },
        { level: 1, format: LevelFormat.BULLET, text: '–', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 800, hanging: 260 } } } }] },
      ...['num', 'num2', 'num3', 'num4', 'num5', 'num6', 'num7', 'num8'].map(r => ({ reference: r, levels: [{ level: 0, format: LevelFormat.DECIMAL, text: '%1.', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 400, hanging: 300 } } } }] })),
    ] },
    sections: [{
      properties: { page: { size: { width: PAGE_W, height: 16838 }, margin: { top: 1000, bottom: 900, left: MARGIN, right: MARGIN, header: 500, footer: 450 } } },
      headers: { default: new Header({ children: [new Paragraph({ border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: 'BFBFBF', space: 2 } }, tabStops: [{ type: TabStopType.RIGHT, position: CW }], children: [new TextRun({ text: 'IMP Klasse 8 · Informatik', font: FONT, size: 16, color: '7F7F7F' }), new TextRun({ text: '\t' + short, font: FONT, size: 16, color: '7F7F7F' })] })] }) },
      footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 16, color: '7F7F7F' })] })] }) },
      children,
    }],
  });
}

async function save(doc, file) {
  const buf = await Packer.toBuffer(doc);
  fs.writeFileSync(file, buf);
  console.log('geschrieben:', file, (buf.length / 1024).toFixed(0) + ' KB');
}

module.exports = { SOL, S, ans, RED, D, p, small, bullets, numbered, code, h1, h1np, h2, h3, pb, gap, table, cellBox, info, merk, hint, phase, lines, sketch, task, resetTasks, nameLine, sheet, cards, img, side, selfCheck, verlauf, makeDoc, save, CW, runs, AlignmentType, BorderStyle };
