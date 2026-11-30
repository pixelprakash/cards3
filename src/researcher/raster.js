// For pdfdoc.js: a line of text in a script the PDF's own font does not have, drawn by the browser (which shapes it
// correctly) on a small canvas, three times the printed size so it stays sharp.
const SCALE = 3;
const graphemes = (s) => (typeof Intl.Segmenter === "function" ? [...new Intl.Segmenter().segment(s)].map((x) => x.segment) : [...s]);

export function canvasRaster(text, { size, bold, color, width }) {
  const canvas = document.createElement("canvas"), c = canvas.getContext("2d");
  const font = `${bold ? 700 : 400} ${size * SCALE}px Helvetica, Arial, system-ui, sans-serif`;
  c.font = font;
  const fits = (s) => c.measureText(s).width <= width * SCALE;
  const lines = [];
  let line = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const joined = line ? `${line} ${word}` : word;
    if (fits(joined)) { line = joined; continue; }
    if (line) { lines.push(line); line = ""; }
    // a word, or a script without spaces, longer than the line: cut between whole characters
    for (const g of graphemes(word)) { if (line && !fits(line + g)) { lines.push(line); line = ""; } line += g; }
  }
  if (line) lines.push(line);
  return lines.map((s) => {
    const rtl = /^[^A-Za-z]*[֐-ࣿ]/.test(s);
    c.font = font;
    const px = Math.max(1, Math.ceil(c.measureText(s).width) + 4), py = Math.ceil(size * 1.5 * SCALE);
    canvas.width = px; canvas.height = py;
    c.fillStyle = "#fff"; c.fillRect(0, 0, px, py);
    c.font = font; c.fillStyle = `rgb(${color.map((v) => Math.round(v * 255)).join(",")})`; c.textBaseline = "alphabetic"; c.direction = rtl ? "rtl" : "ltr"; c.textAlign = "left";
    c.fillText(s, 1, size * 1.08 * SCALE);
    const binary = atob(canvas.toDataURL("image/jpeg", 0.92).split(",")[1]);
    return { jpeg: Uint8Array.from(binary, (ch) => ch.charCodeAt(0)), px, py, w: px / SCALE, h: py / SCALE };
  });
}
