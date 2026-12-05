// IEEE-style two-column research paper. All numbers come from RESULTS_v2_final_3seeds.md.
const fs = require('fs');
const path = require('path');
const {
  Document, Packer, Paragraph, TextRun, ImageRun, Table, TableRow, TableCell, AlignmentType,
  WidthType, BorderStyle, SectionType, LevelFormat, VerticalAlign, ShadingType,
} = require('docx');

const PROJ = process.argv[2];
const FIG = path.join(PROJ, 'figures');
const OUT = path.join(PROJ, 'Final_Report_2pages_VJEPA_Traffic.docx');
const F = 'Times New Roman';
const COLW = 5040; // column width in DXA: (12240 - 2*900 - 360) / 2

// ---------- text helpers ----------
// inline markup: *italic*, **bold**
function runs(text, base = {}) {
  const out = [];
  const re = /(\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let last = 0, m;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) out.push(new TextRun({ text: text.slice(last, m.index), font: F, ...base }));
    const t = m[0];
    if (t.startsWith('**')) out.push(new TextRun({ text: t.slice(2, -2), font: F, ...base, bold: true }));
    else out.push(new TextRun({ text: t.slice(1, -1), font: F, ...base, italics: true }));
    last = m.index + t.length;
  }
  if (last < text.length) out.push(new TextRun({ text: text.slice(last), font: F, ...base }));
  return out;
}
const P = (text, opt = {}) => new Paragraph({
  children: runs(text, { size: 20 }), alignment: AlignmentType.JUSTIFIED,
  indent: opt.noIndent ? undefined : { firstLine: 245 }, spacing: { after: 0, line: 240 }, ...opt.para,
});
const H1 = (num, text) => new Paragraph({
  children: [new TextRun({ text: `${num}. ${text}`, font: F, size: 20, smallCaps: true })],
  alignment: AlignmentType.CENTER, spacing: { before: 200, after: 100 }, keepNext: true,
});
const H2 = (letter, text) => new Paragraph({
  children: [new TextRun({ text: `${letter}. ${text}`, font: F, size: 20, italics: true })],
  spacing: { before: 120, after: 60 }, keepNext: true,
});
const BUL = (text) => new Paragraph({
  children: runs(text, { size: 20 }), alignment: AlignmentType.JUSTIFIED,
  numbering: { reference: 'contrib', level: 0 }, spacing: { after: 0, line: 240 },
});

function pngSize(file) {
  const b = fs.readFileSync(file);
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), data: b };
}
function figure(file, caption) {
  const { w, h, data } = pngSize(path.join(FIG, file));
  const W = 326; // px at 96 dpi = 3.4 in
  return [
    new Paragraph({
      children: [new ImageRun({ type: 'png', data, transformation: { width: W, height: Math.round(W * h / w) },
        altText: { title: caption.split('.')[0], description: caption, name: file } })],
      alignment: AlignmentType.CENTER, spacing: { before: 120, after: 40 }, keepNext: true,
    }),
    new Paragraph({ children: runs(caption, { size: 16 }), alignment: AlignmentType.JUSTIFIED, spacing: { after: 160 } }),
  ];
}

// ---------- tables ----------
const thin = { style: BorderStyle.SINGLE, size: 4, color: '000000' };
const none = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
function table(title, num, header, rows, widths, note) {
  const mk = (cells, isHead, isLast) => new TableRow({
    tableHeader: isHead, cantSplit: true,
    children: cells.map((c, i) => new TableCell({
      width: { size: widths[i], type: WidthType.DXA },
      margins: { top: 30, bottom: 30, left: 60, right: 60 },
      verticalAlign: VerticalAlign.CENTER,
      borders: { top: isHead ? thin : none, bottom: (isHead || isLast) ? thin : none, left: none, right: none },
      children: [new Paragraph({ keepNext: !isLast, children: runs(c, { size: 15, bold: isHead }), alignment: i === 0 ? AlignmentType.LEFT : AlignmentType.CENTER })],
    })),
  });
  const out = [
    new Paragraph({ children: [new TextRun({ text: `TABLE ${num}`, font: F, size: 16 })], alignment: AlignmentType.CENTER, spacing: { before: 160, after: 0 }, keepNext: true }),
    new Paragraph({ children: [new TextRun({ text: title, font: F, size: 16, smallCaps: true })], alignment: AlignmentType.CENTER, spacing: { after: 60 }, keepNext: true }),
    new Table({ width: { size: widths.reduce((a, b) => a + b, 0), type: WidthType.DXA }, columnWidths: widths,
      rows: [mk(header, true, false), ...rows.map((r, i) => mk(r, false, i === rows.length - 1))] }),
  ];
  if (note) out.push(new Paragraph({ children: runs(note, { size: 14 }), alignment: AlignmentType.JUSTIFIED, spacing: { before: 40, after: 160 } }));
  else out.push(new Paragraph({ children: [], spacing: { after: 120 } }));
  return out;
}

// ---------- front matter (one column) ----------
const front = [
  new Paragraph({ children: [new TextRun({ text: 'Do Latent World Models Help in Unstructured Traffic? A Careful Evaluation of a V-JEPA 2 Predictor', font: F, size: 36 })],
    alignment: AlignmentType.CENTER, spacing: { before: 0, after: 120 } }),
  new Table({
    width: { size: 10440, type: WidthType.DXA }, columnWidths: [3480, 3480, 3480],
    rows: [new TableRow({ children: [
      ['Muhammad Umair Ashraf', '271047570'], ['Talha Khan', '271045552'], ['Muhammad Talha Zulfiqar', '271046276'],
    ].map(([n, r]) => new TableCell({
      width: { size: 3480, type: WidthType.DXA }, borders: { top: none, bottom: none, left: none, right: none },
      children: [
        new Paragraph({ children: [new TextRun({ text: n, font: F, size: 22 })], alignment: AlignmentType.CENTER }),
        new Paragraph({ children: [new TextRun({ text: `Roll No. ${r}`, font: F, size: 18, italics: true })], alignment: AlignmentType.CENTER }),
        new Paragraph({ children: [new TextRun({ text: 'Dept. of CS, Forman Christian College', font: F, size: 16, italics: true })], alignment: AlignmentType.CENTER }),
        new Paragraph({ children: [new TextRun({ text: '(A Chartered University), Lahore, Pakistan', font: F, size: 16, italics: true })], alignment: AlignmentType.CENTER }),
      ],
    })) })],
  }),
  new Paragraph({ children: [], spacing: { after: 80 } }),
];

