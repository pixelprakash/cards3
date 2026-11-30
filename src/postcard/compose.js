// The postcard, drawn in the browser from the participant's answers. No AI service. This is a port of
// files/06_Postcard_system/postcard_compositor_reference.py (layers, rules and fallbacks follow that file and spec 12.3).
import { JAR_PAIR, POSTCARD } from "../content/screens.js";
import { sceneSVG } from "../art/scene.js";
import { isLight } from "../state/design.js";

export const W = 1500, H = 1000;
const PLACE = ["CLASS", "STUDIO", "WORK", "PUBLIC", "HOME", "OUT", "ONLINE"];
const PEOPLE = ["ACAD", "PRAC", "ART", "COMM", "PEER", "VISIT", "FAM"];
const GOV = ["LEAD", "ELECT", "AFFECT", "ALL"];

// Map stored answers to layers, with the fallbacks (answer skipped, typed by the participant, or no picture).
export function resolve(s) {
  const a = s.a;
  const first = (x) => x?.sel?.[0];
  const place = PLACE.includes(first(a.S15)) ? first(a.S15) : "PUBLIC";
  let pm = a.S10?.none ? "NONE" : first(a.S10);
  if (pm === "NONE") pm = (a.S10?.sel || []).find((c) => PEOPLE.includes(c));   // "No single group": the first chosen group
  const people = PEOPLE.includes(pm) ? pm : "PEER";
  const gov = GOV.includes(first(a.S06)) ? first(a.S06) : "ALL";
  const tk = a.S30 || {};
  let jar = "P", best = -1;
  for (const k of "PASKER") { const n = Number(tk[k]) || 0; if (n > best) { best = n; jar = k; } }   // ties: first jar in screen order wins
  const seed = [...String(s.id)].reduce((t, c) => t + c.charCodeAt(0), 0) % 997;
  return { place, people, gov, jar, seed };
}

const mulberry = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const cache = new Map();
const load = (src) => {
  if (!cache.has(src)) cache.set(src, new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }));
  return cache.get(src);
};
// A scene of the visual world as a picture the canvas can draw
const art = (id, px = 1000) => load(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(sceneSVG(id, { uid: "pc", title: "" }).replace("<svg ", `<svg width="${px}" height="${px}" `))}`);
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const canvas = (w = W, h = H) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };

// multiply a layer (painted on white) onto the base, softened by `strength`
function multiply(ctx, img, x, y, w, h, strength) {
  const t = canvas(Math.max(1, Math.round(w)), Math.max(1, Math.round(h))), c = t.getContext("2d");
  c.fillStyle = "#fff"; c.fillRect(0, 0, t.width, t.height); c.globalAlpha = strength; c.drawImage(img, 0, 0, t.width, t.height);
  ctx.save(); ctx.globalCompositeOperation = "multiply"; ctx.drawImage(t, Math.round(x), Math.round(y)); ctx.restore();
}
// Soft blur by drawing the layer small and then large again. This is much faster than a canvas blur filter on a phone,
// and `ctx.filter` is missing in older Safari, so the result is the same everywhere.
function softened(layer, blur) {
  const k = Math.max(1, Math.round(blur / 2.2));
  const w = Math.max(2, Math.round(layer.width / k)), h = Math.max(2, Math.round(layer.height / k));
  const small = canvas(w, h), sc = small.getContext("2d");
  sc.imageSmoothingQuality = "high"; sc.drawImage(layer, 0, 0, w, h);
  const out = canvas(layer.width, layer.height), oc = out.getContext("2d");
  oc.imageSmoothingEnabled = true; oc.imageSmoothingQuality = "high"; oc.drawImage(small, 0, 0, layer.width, layer.height);
  return out;
}
function multiplyCanvas(ctx, layer, blur) {
  ctx.save(); ctx.globalCompositeOperation = "multiply"; ctx.drawImage(blur ? softened(layer, blur) : layer, 0, 0); ctx.restore();
}

function arcText(ctx, text, cx, cy, r, size, dark = false) {
  ctx.save();
  ctx.font = `italic 500 ${size}px "Fraunces Variable", Fraunces, Georgia, serif`;
  if (dark) ctx.fillStyle = "rgba(40,32,28,0.92)";
  else { ctx.fillStyle = "#FFFFFF"; ctx.shadowColor = "rgba(8,16,52,0.55)"; ctx.shadowBlur = 14; ctx.shadowOffsetY = 3; }
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  const widths = [...text].map((ch) => ctx.measureText(ch).width);
  let ang = -Math.PI / 2 - widths.reduce((t, w) => t + w, 0) / r / 2;
  [...text].forEach((ch, i) => {
    const mid = ang + widths[i] / 2 / r;
    ctx.save(); ctx.translate(cx + r * Math.cos(mid), cy + r * Math.sin(mid)); ctx.rotate(mid + Math.PI / 2); ctx.fillText(ch, 0, 0); ctx.restore();
    ang += widths[i] / r;
  });
  ctx.restore();
}

export async function ensureFonts() {
  try { await Promise.all([document.fonts.load('italic 500 74px "Fraunces Variable"'), document.fonts.load('400 26px "Inter Variable"'), document.fonts.load('400 40px Kalam')]); } catch { /* fall back to system fonts */ }
}

// The front: layers bottom to top: sky, colour key, main scene, figures, river line, name.
export async function drawFront(name, combo) {
  await ensureFonts();
  const light = isLight();   // design A: the earlier postcard, on the pack's launch painting
  const rnd = mulberry(combo.seed + 1);
  const uniform = (a, b) => a + (b - a) * rnd(), randint = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const out = canvas(), ctx = out.getContext("2d");
  const [sky, place, people, gov] = await Promise.all([
    light ? load("/img/light/postcard-sky.webp") : art("postcard"), load(`/img/postcard/place-${combo.place}.webp`), load(`/img/postcard/people-${combo.people}.webp`), load(`/img/postcard/gov-${combo.gov}.webp`),
  ]);
  ctx.drawImage(sky, 0, light ? 60 : 123, 1000, 667, 0, 0, W, H);   // 1. the shared sky: the landing-page sunrise
  // soft light where the option scenes will stand, so they read clearly against the hills
  for (const [cx, r] of light ? [] : [[W * 0.5, 330], [W * 0.17, 240], [W * 0.83, 240]]) {
    const halo = ctx.createRadialGradient(cx, H * 0.78, 20, cx, H * 0.78, r);
    halo.addColorStop(0, "rgba(255,255,255,0.62)"); halo.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = halo; ctx.fillRect(cx - r, H * 0.78 - r, r * 2, r * 2);
  }

  // 2. colour key: a soft wash in the colour pair of the jar with the most tokens
  const wash = canvas(); const wc = wash.getContext("2d");
  wc.fillStyle = "#fff"; wc.fillRect(0, 0, W, H);
  const [r, g, b] = hex(JAR_PAIR[combo.jar][1]);
  wc.fillStyle = `rgb(${[r, g, b].map((c) => Math.round(255 - (255 - c) * 0.32)).join(",")})`;
  for (let i = 0; i < 3; i++) {
    const y0 = H * (0.56 + i * 0.08 + uniform(-0.02, 0.02)), x0 = -W * 0.1 + uniform(-60, 60);
    wc.beginPath(); wc.ellipse((x0 + W * 1.1) / 2, y0 + H * 0.25, (W * 1.1 - x0) / 2, H * 0.25, 0, 0, Math.PI * 2); wc.fill();
  }
  multiplyCanvas(ctx, wash, 40);

  // 3. the main place, large, in the centre
  let s = 0.95 + uniform(-0.05, 0.05), pw = 400 * s, ph = pw * place.height / place.width;
  if (ph > 330) { pw = pw * 330 / ph; ph = 330; }
  const px = W / 2 - pw / 2 + randint(-40, 40), py = H * 0.885 - ph;
  multiply(ctx, place, px, py, pw, ph, light ? 0.7 : 0.95);
  if (!light) multiply(ctx, place, px, py, pw, ph, 0.5);   // a second pass deepens the soft paint

  // 4. figures: the group that helps most often (left), the governance style (right)
  for (const [img, side] of [[people, 0], [gov, 1]]) {
    s = 0.62 + uniform(-0.06, 0.06);
    let w = 300 * s / 0.62, h = w * img.height / img.width;
    if (h > 260) { w = w * 260 / h; h = 260; }
    const fx = W * (side ? 0.83 : 0.17) - w / 2 + randint(-30, 30), fy = H * 0.9 - h + randint(-15, 15);
    multiply(ctx, img, fx, fy, w, h, light ? 0.78 : 0.97);
    if (!light) multiply(ctx, img, fx, fy, w, h, 0.4);
  }

  // 5. the thin river line along the bottom
  const rl = canvas(); const rc = rl.getContext("2d");
  rc.fillStyle = "#fff"; rc.fillRect(0, 0, W, H); rc.strokeStyle = "rgb(150,185,200)"; rc.lineWidth = 26; rc.lineJoin = "round"; rc.beginPath();
  for (let x = 0; x <= W + 10; x += 10) { const y = H * 0.925 + 8 * Math.sin(x / 90 + combo.seed); x ? rc.lineTo(x, y) : rc.moveTo(x, y); }
  rc.stroke(); multiplyCanvas(ctx, rl, 6);

  // the same film grain as the screens, under the lettering
  if (!light) {
    const grain = await load("/img/grain.png");
    ctx.save(); ctx.fillStyle = ctx.createPattern(grain, "repeat"); ctx.fillRect(0, 0, W, H); ctx.restore();
  }

  // 6. the name on an arc above the sun, and "2040" under it. Long names are smaller (74, 60 or 48 px).
  const n = [...name].length;
  arcText(ctx, name, W / 2, H * 0.62, H * 0.5, n <= 24 ? 74 : n <= 34 ? 60 : 48, light);
  ctx.save(); ctx.font = '400 26px "Inter Variable", Inter, sans-serif'; ctx.fillStyle = light ? "rgba(80,70,64,0.86)" : "#FFFFFF"; if (!light) { ctx.shadowColor = "rgba(8,16,52,0.6)"; ctx.shadowBlur = 10; } ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("2040", W / 2, H * 0.19); ctx.restore();
  return out;
}

const wrap = (ctx, text, max) => {
  const lines = []; let line = "";
  for (const word of String(text).split(/\s+/).filter(Boolean)) {
    const t = line ? `${line} ${word}` : word;
    if (ctx.measureText(t).width > max && line) { lines.push(line); line = word; } else line = t;
  }
  if (line) lines.push(line);
  return lines;
};

// The back: headline in handwriting (Kalam) on the left, a divider, a painted stamp and a postmark, address lines on the right.
// The name of the participant is never shown; only the working name of the place (spec 12.2).
export async function drawBack(canvasEl, name, headline) {
  await ensureFonts();
  const ctx = canvasEl.getContext("2d"); canvasEl.width = W; canvasEl.height = H;
  ctx.fillStyle = "#FAF6EE"; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "rgba(60,50,40,0.12)"; ctx.lineWidth = 3; ctx.strokeRect(1.5, 1.5, W - 3, H - 3);
  // divider
  ctx.strokeStyle = "rgba(60,50,40,0.45)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(780, 90); ctx.lineTo(780, H - 90); ctx.stroke();
  // headline
  ctx.fillStyle = "#2a2420"; ctx.textBaseline = "top";
  let size = 74, lines;
  do { ctx.font = `400 ${size}px Kalam, "Comic Sans MS", cursive`; lines = wrap(ctx, headline, 600); size -= 4; } while (lines.length * size * 1.28 > 560 && size > 36);
  lines.forEach((l, i) => ctx.fillText(l, 90, 100 + i * (size + 4) * 1.28));
  // small printed line, bottom left
  ctx.font = '400 26px "Inter Variable", Inter, sans-serif'; ctx.fillStyle = "rgba(60,50,40,0.7)";
  wrap(ctx, POSTCARD.thanks, 600).forEach((l, i, a) => ctx.fillText(l, 90, H - 90 - (a.length - i) * 34));
  // stamp (the launch painting) with a perforated border
  const light = isLight();
  const stamp = light ? await load("/img/light/stamp.webp") : await art("launch", 400);
  const sx = 1230, sy = 90, sw = 170, sh = 200;
  ctx.save(); ctx.translate(sx + sw / 2, sy + sh / 2); ctx.rotate(0.05);
  ctx.fillStyle = "#fff"; ctx.fillRect(-sw / 2 - 10, -sh / 2 - 10, sw + 20, sh + 20);
  if (light) ctx.drawImage(stamp, 0, 0, stamp.width, stamp.height * 0.9, -sw / 2, -sh / 2, sw, sh);
  else ctx.drawImage(stamp, stamp.width * 0.16, stamp.height * 0.14, stamp.width * 0.68, stamp.height * 0.8, -sw / 2, -sh / 2, sw, sh);
  ctx.setLineDash([6, 6]); ctx.strokeStyle = "rgba(60,50,40,0.5)"; ctx.lineWidth = 3; ctx.strokeRect(-sw / 2 - 10, -sh / 2 - 10, sw + 20, sh + 20);
  ctx.restore();
  // postmark: a ring with ELSEWHERE 2040 and wavy lines
  ctx.save(); ctx.strokeStyle = "rgba(90,80,70,0.55)"; ctx.fillStyle = "rgba(90,80,70,0.6)"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(1085, 190, 66, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.arc(1085, 190, 56, 0, Math.PI * 2); ctx.stroke();
  ctx.textAlign = "center"; ctx.font = '500 17px "Inter Variable", Inter, sans-serif'; ctx.fillText("ELSEWHERE", 1085, 168);
  ctx.font = '400 30px "Inter Variable", Inter, sans-serif'; ctx.fillText("2040", 1085, 210);
  for (let k = 0; k < 3; k++) { ctx.beginPath(); for (let x = 1152; x <= 1225; x += 4) { const y = 160 + k * 16 + 5 * Math.sin((x - 1152) / 7); x === 1152 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke(); }
  ctx.restore();
  // address lines: From: [Name], 2040 / To: Today
  ctx.fillStyle = "#2a2420"; ctx.textAlign = "left";
  ctx.font = "400 42px Kalam, cursive";
  const from = wrap(ctx, `From: ${name}, 2040`, 560);
  from.forEach((l, i) => ctx.fillText(l, 850, 470 + i * 56));
  ctx.fillText("To: Today", 850, 470 + from.length * 56 + 24);
  ctx.strokeStyle = "rgba(60,50,40,0.35)"; ctx.lineWidth = 3;
  [760, 850].forEach((y) => { ctx.beginPath(); ctx.moveTo(850, y + 70); ctx.lineTo(1410, y + 70); ctx.stroke(); });
}

// Download: PNG (front and back side by side) or PDF (two pages)
export async function sheetPng(front, backCanvas) {
  const c = canvas(W * 2 + 60, H + 40), x = c.getContext("2d");
  x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(front, 20, 20); x.drawImage(backCanvas, W + 40, 20);
  return new Promise((r) => c.toBlob(r, "image/png"));
}
export const jpeg = (c) => new Promise((r) => c.toBlob(r, "image/jpeg", 0.92));
