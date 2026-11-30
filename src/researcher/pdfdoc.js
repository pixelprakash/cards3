// PDF files written by hand: A4 pages, wrapped text, tables with repeating headings, page numbers.
// English and other western European text is real text (it can be searched and copied) in the PDF's built-in Helvetica.
// That font has no other scripts, so a paragraph that needs one (Telugu, Devanagari, emoji and so on) is drawn by the
// browser, which shapes it correctly, and placed in the PDF as a picture. It is never replaced or dropped.
import { zlibSync } from "fflate";
import { FOOTER } from "./documents.js";

const PAGE_W = 595.28, PAGE_H = 841.89, MARGIN = 54, WIDTH = PAGE_W - MARGIN * 2, BOTTOM = PAGE_H - 58;
const INK = [0.08, 0.1, 0.23], SUB = [0.28, 0.28, 0.36], RULE = [0.74, 0.71, 0.64], SHADE = [0.93, 0.92, 0.88];

// ---- Helvetica: widths per 1000 units for the printable ASCII characters (from the standard font metrics) ----
const REGULAR = "278 278 355 556 556 889 667 191 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 278 278 584 584 584 556 1015 667 667 722 722 667 611 778 722 278 500 667 556 833 722 778 667 778 722 667 611 722 667 944 667 667 611 278 278 278 469 556 333 556 556 500 556 556 278 556 556 222 222 500 222 833 556 556 556 556 333 500 278 556 500 722 500 500 500 334 260 334 584".split(" ").map(Number);
const BOLD = "278 333 474 556 556 889 722 238 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 333 333 584 584 584 611 975 722 722 722 722 667 611 778 722 278 556 722 611 833 722 778 667 778 722 667 611 722 667 944 667 667 611 333 278 333 584 556 333 556 611 556 611 556 333 611 611 278 278 556 278 889 611 611 611 611 389 556 333 611 556 778 556 556 500 389 280 389 584".split(" ").map(Number);
const SPECIAL = { "‘": [222, 278], "’": [222, 278], "‚": [222, 278], "“": [333, 500], "”": [333, 500], "„": [333, 500], "–": [556, 556], "—": [1000, 1000], "•": [350, 350], "…": [1000, 1000] };
// the part of WinAnsi that is not the same as Latin-1
const HIGH = { "€": 128, "‚": 130, "ƒ": 131, "„": 132, "…": 133, "†": 134, "‡": 135, "ˆ": 136, "‰": 137, "Š": 138, "‹": 139, "Œ": 140, "Ž": 142, "‘": 145, "’": 146, "“": 147, "”": 148, "•": 149, "–": 150, "—": 151, "˜": 152, "™": 153, "š": 154, "›": 155, "œ": 156, "ž": 158, "Ÿ": 159 };
const SWAP = { "↔": "/", "→": "–", "‐": "-", "‑": "-", "−": "-", " ": " ", " ": " ", " ": " ", "\t": " ", "​": "", "\r": "" };

const tidy = (s) => String(s ?? "").normalize("NFC").replace(/[↔→‐‑−   \t​\r]/g, (c) => SWAP[c]);
const byteOf = (c) => { const n = c.codePointAt(0); if (n >= 32 && n <= 126) return n; if (n >= 160 && n <= 255) return n; return HIGH[c] ?? null; };
export const plainFont = (text) => [...tidy(text)].every((c) => c === "\n" || byteOf(c) !== null);

function widthOf(text, size, bold) {
  const table = bold ? BOLD : REGULAR; let w = 0;
  for (const c of text) {
    const n = c.codePointAt(0);
    if (n >= 32 && n <= 126) w += table[n - 32];
    else if (SPECIAL[c]) w += SPECIAL[c][bold ? 1 : 0];
    else { const base = c.normalize("NFD").codePointAt(0); w += base >= 32 && base <= 126 ? table[base - 32] : 556; }
  }
  return (w * size) / 1000;
}

// words onto lines; a word longer than the line (a column name, a link) is cut
export function wrap(text, size, bold, width) {
  const lines = [];
  let line = "";
  for (let word of text.split(" ")) {
    const joined = line ? `${line} ${word}` : word;
    if (widthOf(joined, size, bold) <= width) { line = joined; continue; }
    if (line) { lines.push(line); line = ""; }
    while (widthOf(word, size, bold) > width && word.length > 1) {
      let n = word.length - 1;
      while (n > 1 && widthOf(word.slice(0, n), size, bold) > width) n--;
      lines.push(word.slice(0, n)); word = word.slice(n);
    }
    line = word;
  }
  lines.push(line);
  return lines;
}

// Text of any kind, as a list of lines ready to place: real text where the font can, pictures where it cannot.
function layout(text, { size, bold = false, color = INK, width }, raster) {
  const lead = size * 1.42, out = [];
  for (const piece of String(text ?? "").split("\n")) {
    if (plainFont(piece)) for (const line of wrap(tidy(piece), size, bold, width)) out.push({ h: lead, text: line, size, bold, color });
    else if (raster) for (const image of raster(piece, { size, bold, color, width })) out.push({ h: image.h, image });
    else for (const line of wrap([...tidy(piece)].map((c) => (byteOf(c) === null ? "?" : c)).join(""), size, bold, width)) out.push({ h: lead, text: line, size, bold, color });
  }
  return out;
}

const num = (n) => Math.round(n * 100) / 100;
const hex = (text) => [...text].map((c) => (byteOf(c) ?? 63).toString(16).padStart(2, "0")).join("");
const rgb = (c) => c.map(num).join(" ");

function pageMaker() {
  const pages = [], images = [];
  let page, y;
  const add = () => { page = { ops: [], images: new Set() }; pages.push(page); y = MARGIN; };
  add();
  // y runs down the page here; PDF counts up from the bottom
  const line = (item, x, top) => {
    if (item.image) {
      images.push(item.image); const n = images.length - 1; page.images.add(n);
      page.ops.push(`q ${num(item.image.w)} 0 0 ${num(item.image.h)} ${num(x)} ${num(PAGE_H - top - item.image.h)} cm /Im${n} Do Q`);
    } else if (item.text) page.ops.push(`BT /F${item.bold ? 2 : 1} ${item.size} Tf ${rgb(item.color)} rg ${num(x)} ${num(PAGE_H - top - item.size)} Td <${hex(item.text)}> Tj ET`);
  };
  return {
    pages, images, line, add,
    get y() { return y; }, set y(v) { y = v; },
    get page() { return page; },
    room: (h) => y + h <= BOTTOM,
    need(h) { if (y + h > BOTTOM && y > MARGIN) add(); },
    rect(x, top, w, h, fill) { page.ops.push(`${rgb(fill)} rg ${num(x)} ${num(PAGE_H - top - h)} ${num(w)} ${num(h)} re f`); },
    rule(x1, top1, x2, top2, color = RULE, weight = 0.5) { page.ops.push(`${rgb(color)} RG ${weight} w ${num(x1)} ${num(PAGE_H - top1)} m ${num(x2)} ${num(PAGE_H - top2)} l S`); },
    flow(lines, x) { for (const item of lines) { if (y + item.h > BOTTOM) add(); line(item, x, y); y += item.h; } },
  };
}

const TEXT = {
  title: { size: 22, bold: true, before: 0, after: 4 }, sub: { size: 11, color: SUB, before: 0, after: 12 },
  h1: { size: 17, bold: true, before: 4, after: 8, keep: 60 }, h2: { size: 13, bold: true, before: 16, after: 9, keep: 70, under: true },
  h3: { size: 11, bold: true, before: 11, after: 5, keep: 52 }, label: { size: 8.8, bold: true, color: SUB, before: 6, after: 2, keep: 30 },
  p: { size: 10, before: 0, after: 5 }, muted: { size: 8.8, color: SUB, before: 0, after: 5 },
};

function drawTable(m, block, raster) {
  const size = 8.6, pad = 4, widths = block.widths.map((w) => w * WIDTH);
  const cells = (row, bold) => row.map((text, i) => layout(text, { size, bold, width: widths[i] - pad * 2 }, raster));
  const heightOf = (laid) => Math.max(...laid.map((c) => c.reduce((t, l) => t + l.h, 0))) + pad * 2;
  const head = block.head ? cells(block.head, true) : null;
  const edges = (top, h) => {
    let x = MARGIN; m.rule(x, top, x, top + h);
    for (const w of widths) { x += w; m.rule(x, top, x, top + h); }
    m.rule(MARGIN, top, x, top); m.rule(MARGIN, top + h, x, top + h);
  };
  const put = (laid, h, shaded) => {
    if (shaded) m.rect(MARGIN, m.y, widths.reduce((a, b) => a + b, 0), h, SHADE);
    let x = MARGIN;
    laid.forEach((cell, i) => { let top = m.y + pad; for (const item of cell) { m.line(item, x + pad, top); top += item.h; } x += widths[i]; });
    edges(m.y, h); m.y += h;
  };
  const putHead = () => { if (head) put(head, heightOf(head), true); };
  const body = block.rows.map((row) => cells(row, false));   // laid out once: drawing other scripts takes time
  m.need((head ? heightOf(head) : 0) + (body[0] ? heightOf(body[0]) : 0));
  putHead();
  for (const laid of body) {
    let rest = laid;
    // a row moves whole to the next page; only a row taller than a page is cut
    if (!m.room(heightOf(rest)) && heightOf(rest) <= BOTTOM - MARGIN - (head ? heightOf(head) : 0)) { m.add(); putHead(); }
    while (!m.room(heightOf(rest))) {
      const space = BOTTOM - m.y - pad * 2;
      const now = [], later = [];
      for (const cell of rest) { let used = 0, n = 0; while (n < cell.length && used + cell[n].h <= space) used += cell[n++].h; now.push(cell.slice(0, n)); later.push(cell.slice(n)); }
      if (now.every((c) => !c.length)) { m.add(); putHead(); continue; }
      put(now, heightOf(now), false); rest = later; m.add(); putHead();
    }
    put(rest, heightOf(rest), false);
  }
  m.y += 8;
}

function compose(doc, raster) {
  const m = pageMaker();
  for (const block of doc.blocks) {
    if (block.t === "break") { if (m.y > MARGIN) m.add(); continue; }
    if (block.t === "table") { drawTable(m, block, raster); continue; }
    if (block.t === "bullets") {
      for (const item of block.items) {
        const lines = layout(item, { size: 10, width: WIDTH - 14 }, raster);
        m.need(Math.min(lines.length, 2) * 14.2);
        m.line({ text: "•", size: 10, bold: false, color: INK }, MARGIN + 3, m.y);
        m.flow(lines, MARGIN + 14); m.y += 2;
      }
      m.y += 4; continue;
    }
    const s = TEXT[block.t === "p" && block.muted ? "muted" : block.t] || TEXT.p;
    const lines = layout(block.text, { size: s.size, bold: s.bold, color: s.color || INK, width: WIDTH }, raster);
    if (s.keep) m.need(s.before + lines.reduce((t, l) => t + l.h, 0) + s.keep);
    if (m.y > MARGIN) m.y += s.before;
    m.flow(lines, MARGIN);
    if (s.under) { m.rule(MARGIN, m.y + 2, MARGIN + WIDTH, m.y + 2, INK, 0.8); m.y += 3; }
    m.y += s.after;
  }
  m.pages.forEach((page, i) => {
    const count = `Page ${i + 1} of ${m.pages.length}`, at = PAGE_H - 40;
    const text = (t, x) => page.ops.push(`BT /F1 8 Tf ${rgb(SUB)} rg ${num(x)} ${num(PAGE_H - at - 8)} Td <${hex(tidy(t))}> Tj ET`);
    text(FOOTER, MARGIN); text(count, PAGE_W - MARGIN - widthOf(count, 8, false));
  });
  return m;
}

const latin = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0) & 255);
const utf16 = (s) => `<FEFF${Array.from({ length: s.length }, (_, i) => s.charCodeAt(i).toString(16).padStart(4, "0")).join("")}>`;

// raster(text, { size, bold, color, width }) -> [{ jpeg, px, py, w, h }] one picture for each line (see raster.js)
export function renderPdf(doc, { raster } = {}) {
  const m = compose(doc, raster);
  const parts = [], offsets = [];
  let length = 0;
  const push = (data) => { const bytes = typeof data === "string" ? latin(data) : data; parts.push(bytes); length += bytes.length; };
  const object = (n, head, stream) => {
    offsets[n] = length; push(`${n} 0 obj\n`);
    if (stream) { push(`${head.replace(/>>$/, `/Length ${stream.length} >>`)}\nstream\n`); push(stream); push("\nendstream"); } else push(head);
    push("\nendobj\n");
  };
  const FIRST_IMAGE = 6, FIRST_PAGE = FIRST_IMAGE + m.images.length;   // 1 catalog, 2 pages, 3 info, 4 and 5 fonts
  push("%PDF-1.5\n%\xE2\xE3\xCF\xD3\n");
  object(1, "<< /Type /Catalog /Pages 2 0 R /Lang (en-GB) >>");
  object(2, `<< /Type /Pages /Count ${m.pages.length} /Kids [${m.pages.map((_, i) => `${FIRST_PAGE + i * 2} 0 R`).join(" ")}] >>`);
  object(3, `<< /Title ${utf16(doc.title)} /Producer (Futures of Learning researcher portal) >>`);
  object(4, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
  object(5, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
  m.images.forEach((image, i) => object(FIRST_IMAGE + i, `<< /Type /XObject /Subtype /Image /Width ${image.px} /Height ${image.py} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode >>`, image.jpeg));
  m.pages.forEach((page, i) => {
    const id = FIRST_PAGE + i * 2;
    const used = [...page.images].map((n) => `/Im${n} ${FIRST_IMAGE + n} 0 R`).join(" ");
    object(id, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /Font << /F1 4 0 R /F2 5 0 R >>${used ? ` /XObject << ${used} >>` : ""} >> /Contents ${id + 1} 0 R >>`);
    object(id + 1, "<< /Filter /FlateDecode >>", zlibSync(latin(page.ops.join("\n"))));
  });
  const total = FIRST_PAGE + m.pages.length * 2, xref = length;
  push(`xref\n0 ${total}\n0000000000 65535 f \n`);
  for (let i = 1; i < total; i++) push(`${String(offsets[i]).padStart(10, "0")} 00000 n \n`);
  push(`trailer\n<< /Size ${total} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  const out = new Uint8Array(length);
  let at = 0; for (const part of parts) { out.set(part, at); at += part.length; }
  return out;
}
