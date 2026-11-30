// Word files written by hand (zipped XML), like the Excel ones. Real heading styles, so Word's navigation pane and
// screen readers can move through a long document; table header rows repeat on each page. Any script stays as text.
import { strToU8, zipSync } from "fflate";
import { FOOTER } from "./documents.js";
import { escapeXml as esc } from "./xml.js";

export const DOCX_TYPE = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
const TEXT_WIDTH = 9638;   // A4 less 2 cm each side, in twentieths of a point

const run = (text, props = "") => String(text).split("\n").map((line, i) => `<w:r>${props ? `<w:rPr>${props}</w:rPr>` : ""}${i ? "<w:br/>" : ""}<w:t xml:space="preserve">${esc(line)}</w:t></w:r>`).join("");
const para = (text, style, props = "") => `<w:p>${style || props ? `<w:pPr>${style ? `<w:pStyle w:val="${style}"/>` : ""}${props}</w:pPr>` : ""}${run(text)}</w:p>`;

function tableXml({ head, rows, widths }) {
  const cols = widths.map((w) => Math.round(w * TEXT_WIDTH));
  const cell = (text, i, header) => `<w:tc><w:tcPr><w:tcW w:w="${cols[i]}" w:type="dxa"/>${header ? '<w:shd w:val="clear" w:color="auto" w:fill="EEEAE0"/>' : ""}</w:tcPr>${para(text, header ? "TableHead" : "TableText")}</w:tc>`;
  const line = (cells, header) => `<w:tr><w:trPr><w:cantSplit/>${header ? "<w:tblHeader/>" : ""}</w:trPr>${cells.map((c, i) => cell(c, i, header)).join("")}</w:tr>`;
  const edge = (side) => `<w:${side} w:val="single" w:sz="4" w:space="0" w:color="BDB6A4"/>`;
  return `<w:tbl><w:tblPr><w:tblW w:w="${TEXT_WIDTH}" w:type="dxa"/><w:tblBorders>${["top", "left", "bottom", "right", "insideH", "insideV"].map(edge).join("")}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="90" w:type="dxa"/><w:right w:w="90" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${cols.map((w) => `<w:gridCol w:w="${w}"/>`).join("")}</w:tblGrid>${head ? line(head, true) : ""}${rows.map((r) => line(r, false)).join("")}</w:tbl>${para("", "Gap")}`;
}

const STYLE = { title: "Title", sub: "Subtitle", h1: "Heading1", h2: "Heading2", h3: "Heading3", label: "Label" };
function body(blocks) {
  let breakNext = false;
  const out = [];
  for (const b of blocks) {
    if (b.t === "break") { breakNext = true; continue; }
    const before = breakNext ? "<w:pageBreakBefore/>" : ""; breakNext = false;
    if (b.t === "table") { if (before) out.push(para("", "Gap", before)); out.push(tableXml(b)); }
    else if (b.t === "bullets") b.items.forEach((item, i) => out.push(para(item, "ListBullet", i === 0 ? before : "")));
    else out.push(para(b.text, STYLE[b.t] || (b.muted ? "Muted" : ""), before));
  }
  return out.join("");
}

const style = (id, name, { size, bold, color, before = 0, after = 100, next, outline, keep, extra = "", pExtra = "" }) =>
  `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${name}"/>${id === "Normal" ? "" : '<w:basedOn w:val="Normal"/>'}${next ? `<w:next w:val="${next}"/>` : ""}<w:qFormat/><w:pPr>${keep ? "<w:keepNext/>" : ""}${pExtra}<w:spacing w:before="${before}" w:after="${after}"/>${outline === undefined ? "" : `<w:outlineLvl w:val="${outline}"/>`}</w:pPr><w:rPr>${bold ? "<w:b/><w:bCs/>" : ""}${color ? `<w:color w:val="${color}"/>` : ""}${size ? `<w:sz w:val="${size * 2}"/><w:szCs w:val="${size * 2}"/>` : ""}${extra}</w:rPr></w:style>`;

const STYLES = `${XML}<w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:eastAsia="Calibri" w:cs="Nirmala UI"/><w:sz w:val="21"/><w:szCs w:val="21"/><w:lang w:val="en-GB"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>${[
  style("Normal", "Normal", { after: 100 }),
  style("Title", "Title", { size: 24, bold: true, color: "14193A", after: 60 }),
  style("Subtitle", "Subtitle", { size: 12, color: "47475C", after: 220 }),
  style("Heading1", "heading 1", { size: 18, bold: true, color: "14193A", before: 120, after: 140, next: "Normal", outline: 0, keep: true }),
  style("Heading2", "heading 2", { size: 14, bold: true, color: "14193A", before: 280, after: 120, next: "Normal", outline: 1, keep: true, pExtra: '<w:pBdr><w:bottom w:val="single" w:sz="8" w:space="3" w:color="14193A"/></w:pBdr>' }),
  style("Heading3", "heading 3", { size: 12, bold: true, color: "14193A", before: 180, after: 80, next: "Normal", outline: 2, keep: true }),
  style("Label", "Question", { size: 9.5, bold: true, color: "47475C", before: 100, after: 30, keep: true }),
  style("Muted", "Muted", { size: 9.5, color: "47475C", after: 80 }),
  style("ListBullet", "List Bullet", { after: 50, pExtra: '<w:numPr><w:numId w:val="1"/></w:numPr>' }),
  style("TableText", "Table Text", { size: 9, after: 0, pExtra: "" }),
  style("TableHead", "Table Heading", { size: 9, bold: true, after: 0 }),
  style("Gap", "Table Gap", { size: 4, after: 40 }),
  style("Footer", "footer", { size: 8.5, color: "47475C", after: 0 }),
].join("")}</w:styles>`;

const NUMBERING = `${XML}<w:numbering ${W}><w:abstractNum w:abstractNumId="0"><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="360" w:hanging="240"/></w:pPr></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>`;

const FOOT = `${XML}<w:ftr ${W}><w:p><w:pPr><w:pStyle w:val="Footer"/><w:tabs><w:tab w:val="right" w:pos="${TEXT_WIDTH}"/></w:tabs></w:pPr>${run(FOOTER)}<w:r><w:tab/><w:t xml:space="preserve">Page </w:t></w:r><w:fldSimple w:instr=" PAGE "><w:r><w:t>1</w:t></w:r></w:fldSimple></w:p></w:ftr>`;

export function renderDocx(doc) {
  const rel = (id, type, target) => `<Relationship Id="${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/${type}" Target="${target}"/>`;
  const rels = (list) => `${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${list}</Relationships>`;
  const part = (name, type) => `<Override PartName="${name}" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.${type}+xml"/>`;
  const map = {
    "[Content_Types].xml": `${XML}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${part("/word/document.xml", "document.main")}${part("/word/styles.xml", "styles")}${part("/word/numbering.xml", "numbering")}${part("/word/footer1.xml", "footer")}<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`,
    "_rels/.rels": rels(`${rel("rId1", "officeDocument", "word/document.xml")}<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>`),
    "docProps/core.xml": `${XML}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${esc(doc.title)}</dc:title><dc:creator>Futures of Learning researcher portal</dc:creator></cp:coreProperties>`,
    "word/_rels/document.xml.rels": rels(rel("rId1", "styles", "styles.xml") + rel("rId2", "numbering", "numbering.xml") + rel("rId3", "footer", "footer1.xml")),
    "word/styles.xml": STYLES,
    "word/numbering.xml": NUMBERING,
    "word/footer1.xml": FOOT,
    "word/document.xml": `${XML}<w:document ${W}><w:body>${body(doc.blocks)}<w:sectPr><w:footerReference w:type="default" r:id="rId3"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>`,
  };
  return zipSync(Object.fromEntries(Object.entries(map).map(([k, v]) => [k, strToU8(v)])));
}
