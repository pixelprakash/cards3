// Landing hero, versions 2 and 3. Drawn on a canvas, from code only. The two share everything but the dome:
//   2 "the dome that opens"          (dome: "leaves") its slices swing apart into leaves of tinted glass
//   3 "the dome that turns to glass" (dome: "glass")  it keeps its shape, and the stone becomes glass from the foot up,
//                                     so the light and the pages inside can be seen; they leave through its lantern
// Version 4 (dome: "book", drawn in book.js) keeps this evening and this meadow, and in place of the building sets down
// a great open book with a paper university rising from it.
// One story, told by one building: it starts as the university everyone knows, closed under its dome; the dome opens,
// and light and pages go out from it to other places of learning.
// It follows the study's own list of what a learning space may be:
//   a university    a hall with an open archway (no door), two wings that reach forward to take people in, and the dome
//   a space         a banyan with a ring of stones beneath it: learning that needs no building
//   a network       arcs of light from the opened dome to lights across the sky and to the banyan
//   something new   one wing is still only a drawing, and the dome is not what it was
// There are no people. The mood (meadow, drifting cloud, glittering hills, tinted glass) comes from the references the
// team chose; every shape here is our own.
//
// Composition: the low sun sits behind the dome, so the eye goes there first; the path, the stairs and the wings all lead
// to the open archway beneath it; the pages carry the eye up and away to the network; the banyan holds the right edge.
//
// createHero(canvas, { dome }) -> { layout(size, safe), draw(t, pointer) }
//   size: { w, h, dpr }; safe: the part of the picture left free of words { x, y, w, h }
//   t: 0 to 1 is the opening; at 1 the picture is complete and still.
// Building sizes are in units of `u` (half the width of the hall is 0.82u).

import { TAU, DEG, rng, clamp, ease, smooth, span, rgba, linear, glow, star, poly, archPath } from "./brush.js";
import { createBook } from "./book.js";

// ivory stone in evening light: cool where it turns away, warm where the low sun catches it
const STONE = [[0, "#6A5B9C"], [0.22, "#B79BC0"], [0.47, "#FFF2E1"], [0.66, "#F7CDB9"], [1, "#7D5E95"]];
const REACH = 2.2;   // how far each wing goes, from the middle, in units
const DRIFT = 140;   // spare width on each side of the cloud layer, in pixels

export function createHero(canvas, { dome: kind = "leaves" } = {}) {
  const ctx = canvas.getContext("2d");
  let S = null;

  // a layer; `pad` leaves room at both sides for one that drifts, so that its edge is never seen
  const sheet = (paint, pad = 0) => {
    const el = document.createElement("canvas"); el.width = Math.round((S.W + pad * 2) * S.dpr); el.height = Math.round(S.H * S.dpr);
    const c = el.getContext("2d"); c.scale(S.dpr, S.dpr); c.translate(pad, 0); paint(c); return el;
  };
  // building coordinates: x in units from the middle, y in units above the top of the stairs
  const X = (x) => S.cx + x * S.u, Y = (y) => S.base - y * S.u;
  let book = null;

  // ---- sky: evening above, the low sun straight behind the dome, long faint rays ----
  function paintSky(c) {
    const { W, H, horizon, u } = S;
    c.fillStyle = linear(c, 0, 0, 0, horizon + u * 0.1, [[0, "#121748"], [0.3, "#27307F"], [0.52, "#5F59AA"], [0.69, "#BD7FB0"], [0.83, "#F4A394"], [1, "#FFD598"]]);
    c.fillRect(0, 0, W, H);
    const sx = kind === "book" ? X(-0.55) : X(0), sy = kind === "book" ? S.cy - u * 1.05 : Y(1.4), far = Math.hypot(W, H);
    c.save(); c.globalCompositeOperation = "screen";
    const r = rng(7);
    for (let i = 0; i < 22; i++) {
      const a = -Math.PI + (i + r() * 0.6) * (Math.PI / 22), w = (0.9 + r() * 2.4) * DEG;
      const g = c.createRadialGradient(sx, sy, u * 0.4, sx, sy, u * 3.4); g.addColorStop(0, rgba("#FFD9A8", 0.15 + r() * 0.08)); g.addColorStop(1, rgba("#FFD9A8", 0));
      c.fillStyle = g; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + Math.cos(a - w) * far, sy + Math.sin(a - w) * far); c.lineTo(sx + Math.cos(a + w) * far, sy + Math.sin(a + w) * far); c.closePath(); c.fill();
    }
    c.restore();
    glow(c, sx, sy, u * 2.9, "#FFB784", 0.55); glow(c, sx, sy, u * 1.5, "#FFD7A2", 0.7); glow(c, sx, sy, u * 0.7, "#FFF2D6", 0.88);
    for (let i = 0; i < (W * H) / 4800; i++) { const y = r() ** 1.9 * horizon * 0.62, big = r() < 0.07; c.fillStyle = rgba("#FFFFFF", (0.14 + r() * 0.5) * (1 - y / horizon)); c.fillRect(r() * W, y, big ? 1.8 : 1, big ? 1.8 : 1); }
  }

  // ---- cumulus: many soft puffs, shaded beneath and lit above ----
  function cloud(c, x, y, w, h, seed, shade, light, alpha) {
    const r = rng(seed), puffs = [];
    for (let i = 0; i < 52; i++) {
      const v = r() * 2 - 1, rise = Math.sqrt(1 - v * v);
      puffs.push({ x: x + v * w * 0.5, y: y - r() * rise * h * 0.82, r: h * (0.18 + 0.42 * rise * (0.45 + r() * 0.55)) });
    }
    for (const p of puffs) glow(c, p.x, p.y + p.r * 0.36, p.r * 1.2, shade, 0.34 * alpha);
    for (const p of puffs) glow(c, p.x - p.r * 0.08, p.y - p.r * 0.2, p.r * 0.84, light, 0.42 * alpha);
    for (let i = 0; i < 16; i++) glow(c, x + (r() - 0.5) * w * 1.2, y + r() * h * 0.2, h * (0.15 + r() * 0.2), light, 0.2 * alpha);
  }
  function paintClouds(c) {
    const { W, horizon, u, wide } = S;
    const v = Math.max(u, W * 0.17);
    cloud(c, W * (wide ? 0.93 : 0.94), horizon * 0.2, v * 1.35, v * 0.34, 3, "#403F93", "#AFACEC", 0.62);
    cloud(c, W * 0.03, horizon * (wide ? 0.1 : 0.52), v * 1.2, v * 0.28, 8, "#403F93", "#A5A3E6", wide ? 0.42 : 0.55);
    cloud(c, X(-1.9), Y(1.02), u * 1.7, u * 0.42, 21, "#8C60A4", "#FFC3BA", 0.95);
    cloud(c, X(1.95), Y(1.18), u * 1.8, u * 0.46, 34, "#9C649E", "#FFD0B4", 1);
    cloud(c, X(-0.9), Y(0.34), u * 2.1, u * 0.2, 55, "#C27499", "#FFE0BA", 0.75);
    cloud(c, X(1.2), Y(0.28), u * 1.9, u * 0.18, 57, "#C27499", "#FFE0BA", 0.75);
  }

  // ---- hills covered in glints ----
  const ridge = (base, amp, seed) => { const r = rng(seed), a = r() * TAU, b = r() * TAU, d = r() * TAU; return (x) => base - amp * (0.55 * Math.sin(x / (S.u * 1.5) + a) + 0.3 * Math.sin(x / (S.u * 0.63) + b) + 0.15 * Math.sin(x / (S.u * 0.28) + d)); };
  const GLINT = ["#FFF4DC", "#FFF4DC", "#FFD0E2", "#C4D6FF", "#FFC56E"];
  function glinting(c, f, rows, gap, seed, strength = 1) {
    const { W, u } = S, r = rng(seed);
    for (let row = 0; row < rows; row++) {
      const fade = 1 - row / rows;
      for (let x = r() * 5; x < W; x += 3 + r() * 6) {
        const y = f(x + row * u * 0.05) + row * gap * (1 + row * 0.07) + (r() - 0.5) * 3;
        const size = (row === 0 ? 1.3 : 0.85) * (0.5 + r()) * (r() < 0.03 ? 2.2 : 1), color = GLINT[Math.floor(r() * GLINT.length)];
        c.fillStyle = rgba(color, clamp((0.22 + fade * fade * 0.8 - r() * 0.2) * strength));
        c.beginPath(); c.arc(x, y, size, 0, TAU); c.fill();
        if (row < 2 && r() < 0.05) glow(c, x, y, 4 + r() * 7, color, 0.7 * strength);
      }
    }
  }
  function paintHills(c) {
    const { W, H, horizon, u } = S;
    for (const [f, top, bottom, rows, gap, seed] of [
      [ridge(horizon - u * 0.38, u * 0.15, 5), "#A97CAF", "#665592", 12, u * 0.027, 61],
      [ridge(horizon - u * 0.18, u * 0.1, 9), "#6C589A", "#363D70", 12, u * 0.028, 62],
    ]) {
      c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W + 4; x += 4) c.lineTo(x, f(x)); c.lineTo(W, H); c.closePath();
      c.fillStyle = linear(c, 0, horizon - u * 0.5, 0, horizon + u * 0.25, [[0, top], [1, bottom]]); c.fill();
      glinting(c, f, rows, gap, seed);
    }
  }

  // the rise the building stands on, and the valley floor around it
  const knoll = (x) => { const d = (x - S.cx) / (S.u * 2.5); return S.base - (kind === "book" ? S.u * 0.72 : 0) + S.u * 0.24 - S.u * 0.2 * Math.exp(-d * d * 1.7) + Math.sin(x / (S.u * 0.55)) * S.u * 0.012; };
  const downPath = (y) => { const start = S.base + S.u * 0.3; return clamp((y - start) / Math.max(1, S.H - start)); };
  const pathX = (y) => { const k = downPath(y); return S.cx + Math.sin(k * 3.2) * S.u * 0.3 - k * S.u * (S.wide ? 0.55 : 0.1); };
  const pathHalf = (y) => { const k = downPath(y); return S.u * (0.34 + k * 0.24) * (1 - k * 0.35); };

  function paintGround(c) {
    const { W, H, u, base } = S;
    c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W + 4; x += 4) c.lineTo(x, knoll(x)); c.lineTo(W, H); c.closePath();
    c.fillStyle = linear(c, 0, base - u * 0.05, 0, H, [[0, "#44707A"], [0.18, "#235852"], [1, "#071E18"]]); c.fill();
    glinting(c, (x) => knoll(x) + 2, 4, u * 0.025, 63, 0.7);
    const r = rng(77);
    for (let i = 0; i < (W * Math.max(0, H - base)) / 70; i++) {
      const x = r() * W, y = knoll(x) + r() ** 1.1 * (H - knoll(x)), k = clamp((y - base) / Math.max(1, H - base));
      c.strokeStyle = rgba(r() < 0.5 ? "#4C9A6A" : "#90C68A", 0.1 + r() * 0.24); c.lineWidth = 1;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - 0.5) * 4, y - 2 - k * 12 * r()); c.stroke();
    }
    // the way in: a path of light from the foreground to the stairs, open to anyone
    const start = base + u * 0.3;
    if (H > start && kind !== "book") {
      c.beginPath();
      for (let i = 0; i <= 44; i++) { const y = start + ((H - start) * i) / 44; c.lineTo(pathX(y) - pathHalf(y), y); }
      for (let i = 44; i >= 0; i--) { const y = start + ((H - start) * i) / 44; c.lineTo(pathX(y) + pathHalf(y), y); }
      c.closePath(); c.fillStyle = linear(c, 0, start, 0, H, [[0, rgba("#FFE3B4", 0.62)], [0.45, rgba("#E3AEB0", 0.26)], [1, rgba("#B58FC4", 0.06)]]); c.fill();
      for (let i = 0; i < 90; i++) { const k = r() ** 1.3, y = start + (H - start) * k, side = r() < 0.5 ? -1 : 1; glow(c, pathX(y) + side * pathHalf(y) * (0.92 + r() * 0.12), y, 2 + k * 5, "#FFE8BE", 0.75); }
    }
  }

  // ---- the meadow ----
  const BLOOM = ["#FF8FA8", "#FFD36B", "#F8F0FF", "#A996FF", "#FF9F5E", "#FF8FA8", "#F8F0FF", "#86D8B4"];
  function flower(c, x, y, size, color, r) {
    if (size > 2.4) {
      c.strokeStyle = rgba("#2F7B52", 0.75); c.lineWidth = Math.max(1, size * 0.17); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + (r() - 0.5) * size * 2, y + size * 1.4, x + (r() - 0.5) * size, y + size * 2.8); c.stroke();
      const turn = r() * TAU; c.fillStyle = color;
      for (let k = 0; k < 5; k++) { const a = turn + (k / 5) * TAU; c.beginPath(); c.ellipse(x + Math.cos(a) * size * 0.6, y + Math.sin(a) * size * 0.34, size * 0.58, size * 0.35, a * 0.5, 0, TAU); c.fill(); }
      c.fillStyle = color === "#FFD36B" ? "#C4632D" : "#FFE08A"; c.beginPath(); c.ellipse(x, y, size * 0.35, size * 0.23, 0, 0, TAU); c.fill();
    } else { c.fillStyle = color; c.beginPath(); c.ellipse(x, y, size, size * 0.7, 0, 0, TAU); c.fill(); }
  }
  // flowers grow in drifts of one colour, small far away and large close by, and keep off the path
  function paintMeadow(c) {
    const { W, H, u, base, wide } = S;
    const r = rng(42), top = base + u * 0.2, deep = Math.max(1, H - top), list = [];
    const drifts = Math.round((W * deep) / (wide ? 1900 : 1300));
    for (let d = 0; d < drifts; d++) {
      const dx = r() * W, dy = top + r() ** 0.9 * deep, color = BLOOM[Math.floor(r() * BLOOM.length)], k = clamp((dy - top) / deep);
      for (let i = 0; i < 9; i++) list.push({ x: dx + (r() - 0.5) * (18 + k * u * 0.5), y: dy + (r() - 0.5) * (5 + k * u * 0.12), color: r() < 0.82 ? color : BLOOM[Math.floor(r() * BLOOM.length)] });
    }
    list.sort((a, b) => a.y - b.y);
    for (const f of list) {
      const taken = kind === "book" ? book.covers(f.x, f.y) : Math.abs(f.x - S.cx) < u * 1.2 && f.y < base + u * 0.36;
      if (f.y < knoll(f.x) + 3 || (kind !== "book" && Math.abs(f.x - pathX(f.y)) < pathHalf(f.y) * 1.06) || taken) continue;
      const k = clamp((f.y - top) / deep), size = 1 + k ** 1.5 * clamp(u / 21, 4.5, 13) * (0.55 + r() * 0.75);
      c.globalAlpha = 0.6 + k * 0.4; flower(c, f.x, f.y, size, f.color, r); c.globalAlpha = 1;
      if (r() < 0.045) { glow(c, f.x, f.y, size * 4.6, r() < 0.5 ? "#CBB9FF" : "#FFDCA4", 0.6); star(c, f.x, f.y - size * 0.3, size * 0.9, "#FFFDF2", 0.85); }
    }
    // grass close to the eye, and a few blooms soft with depth of field
    for (let i = 0; i < W / 5; i++) {
      const x = r() * W, tall = (14 + r() * u * 0.2) * (0.4 + Math.abs(x / W - 0.5) * 1.4);
      c.strokeStyle = rgba(r() < 0.6 ? "#04150F" : "#0E3327", 0.9); c.lineWidth = 1 + r() * 2.4; c.beginPath(); c.moveTo(x, H + 4); c.quadraticCurveTo(x + (r() - 0.5) * 10, H - tall * 0.5, x + (r() - 0.5) * 30, H - tall); c.stroke();
    }
    for (let i = 0; i < 26; i++) glow(c, r() < 0.5 ? r() * W * 0.26 : W - r() * W * 0.26, H - r() * deep * 0.34, 12 + r() * 34, BLOOM[Math.floor(r() * BLOOM.length)], 0.3);
  }

  // ---- the banyan and its ring of stones: a place to learn with no building at all ----
  const treeAt = () => {
    const s = S.u * (S.wide ? 0.72 : 0.56);
    return { s, x: Math.min(X(S.wide ? 1.9 : 1.36), S.W - s * (S.wide ? 0.78 : 0.42)), y: S.base + S.u * (S.wide ? 0.45 : 0.33) };
  };
  function paintBanyan(c) {
    const { s, x, y } = treeAt(), r = rng(404);
    glow(c, x, y - s * 0.06, s * 0.9, "#FFD79A", 0.34);
    c.strokeStyle = "#271B42"; c.lineCap = "round";
    const limb = (x0, y0, x1, y1, w, bend = 0) => { c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2 + bend, (y0 + y1) / 2, x1, y1); c.stroke(); };
    c.fillStyle = "#2A1D46"; c.beginPath(); c.moveTo(x - s * 0.34, y + s * 0.045);   // the roots spreading into the ground
    c.quadraticCurveTo(x - s * 0.13, y - s * 0.01, x - s * 0.12, y - s * 0.2); c.lineTo(x + s * 0.12, y - s * 0.2); c.quadraticCurveTo(x + s * 0.13, y - s * 0.01, x + s * 0.36, y + s * 0.04);
    c.lineTo(x + s * 0.17, y + s * 0.025); c.lineTo(x + s * 0.06, y + s * 0.06); c.lineTo(x - s * 0.04, y + s * 0.02); c.lineTo(x - s * 0.17, y + s * 0.055); c.closePath(); c.fill();
    for (const [from, tx, ty, w, bend] of [[-0.09, -0.34, -0.78, 0.075, 0.1], [-0.01, -0.05, -0.92, 0.082, -0.09], [0.08, 0.36, -0.82, 0.07, -0.12]]) limb(x + s * from, y - s * 0.12, x + s * tx, y + s * ty, s * w, s * bend);   // several trunks, leaning apart
    for (const [x0, y0, x1, y1, w] of [[-0.2, -0.5, -0.64, -0.7, 0.036], [0.24, -0.54, 0.68, -0.72, 0.036], [-0.02, -0.56, 0.24, -0.98, 0.032], [-0.22, -0.58, -0.2, -1.0, 0.03]]) limb(x + s * x0, y + s * y0, x + s * x1, y + s * y1, s * w, 0);
    for (let i = 0; i < 17; i++) { const ax = x + (r() - 0.5) * s * 1.3, low = r() < 0.6 ? r() * s * 0.04 : s * (0.18 + r() * 0.22); limb(ax, y - s * (0.62 + r() * 0.18), ax + (r() - 0.5) * s * 0.06, y - low, Math.max(0.7, s * (0.004 + r() * 0.006)), (r() - 0.5) * s * 0.04); }   // hanging roots, some not yet at the ground
    c.strokeStyle = rgba("#F2A97C", 0.55); c.lineWidth = Math.max(0.8, s * 0.008); c.beginPath(); c.moveTo(x - s * 0.13, y - s * 0.14); c.quadraticCurveTo(x - s * 0.17, y - s * 0.46, x - s * 0.36, y - s * 0.76); c.stroke();   // the sun on the near trunk
    for (const [dx, dy, rad] of [[0, -1.07, 0.4], [-0.4, -0.93, 0.31], [0.42, -0.97, 0.32], [-0.64, -0.76, 0.2], [0.66, -0.78, 0.21], [-0.17, -0.84, 0.29], [0.22, -0.85, 0.29]]) {
      for (let i = 0; i < 190; i++) {
        const a = r() * TAU, d = Math.sqrt(r()) * rad * s, lx = x + s * dx + Math.cos(a) * d * 1.18, ly = y + s * dy + Math.sin(a) * d * 0.6;
        const lit = clamp((x - lx) / s + 0.35 - (ly - (y + s * dy)) / (rad * s));   // the sun is behind and to the left
        c.fillStyle = lit > 0.88 && r() < 0.55 ? rgba("#F8B472", 0.92) : lit > 0.42 ? rgba("#2B665F", 0.9) : rgba("#14304A", 0.94);
        c.beginPath(); c.ellipse(lx, ly, s * (0.017 + r() * 0.024), s * (0.01 + r() * 0.014), r() * TAU, 0, TAU); c.fill();
      }
    }
    for (let i = 0; i < 22; i++) { const lx = x + (r() - 0.5) * s * 1.35, ly = y - s * (0.34 + r() * 0.42); c.strokeStyle = rgba("#FFE3A1", 0.35); c.lineWidth = 0.8; c.beginPath(); c.moveTo(lx, ly - s * 0.1); c.lineTo(lx, ly); c.stroke(); glow(c, lx, ly, s * 0.03, "#FFE3A1", 0.95); }   // hanging lamps
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU + 0.3, sx = x + Math.cos(a) * s * 0.46, sy = y + s * 0.05 + Math.sin(a) * s * 0.11, k = 0.75 + 0.25 * (Math.sin(a) + 1) / 2;
      c.fillStyle = "#2F2A58"; c.beginPath(); c.ellipse(sx, sy + s * 0.014, s * 0.06 * k, s * 0.031 * k, 0, 0, TAU); c.fill();
      c.fillStyle = "#EBCBC2"; c.beginPath(); c.ellipse(sx, sy - s * 0.006, s * 0.057 * k, s * 0.023 * k, 0, 0, TAU); c.fill();
    }
  }

  // ---- the wings: arcades of lit windows reaching forward from the hall, the way arms take someone in.
  // The far end of the left one is still only a drawing. A small domed pavilion (a chhatri) marks each end. ----
  function chhatri(c, x, y, s, drawn) {
    const w = s * 0.2, h = s * 0.1;
    c.save();
    if (drawn) { c.setLineDash([s * 0.02, s * 0.02]); c.strokeStyle = rgba("#FFF0D6", 0.85); c.lineWidth = 1.1; }
    for (const dx of [-0.4, 0, 0.4]) { if (drawn) { c.beginPath(); c.moveTo(x + w * dx, y); c.lineTo(x + w * dx, y - h); c.stroke(); } else { c.fillStyle = "#F6D8CA"; c.fillRect(x + w * dx - s * 0.008, y - h, s * 0.016, h); } }
    c.beginPath(); c.moveTo(x - w * 0.62, y - h); c.lineTo(x + w * 0.62, y - h);
    c.bezierCurveTo(x + w * 0.5, y - h - s * 0.06, x + w * 0.2, y - h - s * 0.1, x, y - h - s * 0.14); c.bezierCurveTo(x - w * 0.2, y - h - s * 0.1, x - w * 0.5, y - h - s * 0.06, x - w * 0.62, y - h); c.closePath();
    if (drawn) c.stroke(); else { c.fillStyle = linear(c, x - w, 0, x + w, 0, STONE); c.fill(); c.fillStyle = "#FFD98F"; c.fillRect(x - 1, y - h - s * 0.2, 2, s * 0.065); }
    c.restore();
  }
  function paintWings(c) {
    const { u, W } = S;
    for (const side of [-1, 1]) {
      const built = side < 0 ? 0.62 : 1;
      // from the hall (0) to the outer end (1) the wing comes forward: its floor drops and it grows taller
      const at = (k) => { const e = k ** 1.5; return { x: X(side * (0.76 + (REACH - 0.76) * k)), floor: Y(0.07 - 0.2 * e), high: u * (0.5 + 0.17 * e) }; };
      const line = (from, to, f) => { for (let i = 0; i <= 14; i++) { const P = at(from + ((to - from) * i) / 14); c.lineTo(P.x, P.floor - P.high * f); } };
      const band = (from, to, f0, f1) => { c.beginPath(); line(from, to, f1); line(to, from, f0); c.closePath(); };
      const E = at(built);
      band(0, built, 0, 1); c.fillStyle = linear(c, at(0).x, 0, E.x, 0, [[0, "#F3CBC0"], [0.4, "#BC98BC"], [1, "#675796"]]); c.fill();
      band(0, built, 1, 1.09); c.fillStyle = linear(c, at(0).x, 0, E.x, 0, [[0, "#FFEBDA"], [1, "#B495BD"]]); c.fill();
      for (const [f0, f1, color] of [[0.49, 0.545, "#F6D6CB"], [-0.02, 0.06, "#8E75A8"], [1.09, 1.115, "#FFF1DC"]]) { band(0, built, f0, f1); c.fillStyle = color; c.fill(); }
      const bays = 7;
      for (let i = 0; i < bays; i++) {
        const k = (i + 0.62) / (bays + 0.25), P = at(k), across = Math.abs(at(Math.min(1, k + 1 / bays)).x - at(Math.max(0, k - 1 / bays)).x) * 0.27, drawn = k > built;
        for (const [from, tall] of [[0.1, 0.33], [0.6, 0.31]]) {
          const floor = P.floor - P.high * from, h = P.high * tall;
          archPath(c, P.x, floor, across, h);
          if (drawn) { c.save(); c.setLineDash([u * 0.016, u * 0.018]); c.strokeStyle = rgba("#FFF0D6", 0.72); c.lineWidth = 1.1; c.stroke(); c.restore(); continue; }
          c.fillStyle = linear(c, 0, floor - h, 0, floor, [[0, "#FFF4CC"], [0.55, "#FFC47C"], [1, "#E27F7E"]]); c.fill();
          c.strokeStyle = "#FDE9D8"; c.lineWidth = Math.max(1, u * 0.012); c.stroke();
          c.strokeStyle = rgba("#7E4F80", 0.6); c.lineWidth = Math.max(0.7, u * 0.005); c.beginPath(); c.moveTo(P.x, floor); c.lineTo(P.x, floor - h); c.moveTo(P.x - across / 2, floor - h * 0.46); c.lineTo(P.x + across / 2, floor - h * 0.46); c.stroke();
          if (P.x > -40 && P.x < W + 40) glow(c, P.x, floor - h * 0.45, across * 1.7, "#FFCB86", 0.32);
        }
        const Q = at(k + 0.5 / bays); if (k + 0.5 / bays <= built) { c.fillStyle = rgba("#FFE6D6", 0.5); c.fillRect(Q.x - u * 0.008, Q.floor - Q.high, u * 0.016, Q.high * 0.96); }
      }
      if (built < 1) {   // what is not built yet: its lines, and light gathering where it will stand
        c.save(); c.setLineDash([u * 0.022, u * 0.022]); c.strokeStyle = rgba("#FFF0D6", 0.82); c.lineWidth = 1.2;
        for (const f of [0, 0.52, 1, 1.09]) { c.beginPath(); line(built, 1, f); c.stroke(); }
        const Z = at(1); c.beginPath(); c.moveTo(Z.x, Z.floor); c.lineTo(Z.x, Z.floor - Z.high * 1.09); c.stroke(); c.restore();
        const r = rng(1200); for (let i = 0; i < 34; i++) { const P = at(built + r() * (1 - built)); star(c, P.x, P.floor - r() * P.high * 1.25, 1.2 + r() ** 2 * 5, "#FFF0CE", 0.3 + r() * 0.65); }
      }
      const end = at(0.96); chhatri(c, end.x, end.floor - end.high * 1.1, u, built < 1);
    }
  }

  // ---- the hall: wide stairs, four great columns, and an archway with no door ----
  const slab = (c, x0, x1, y0, y1, fill) => { c.fillStyle = fill || linear(c, X(x0), 0, X(x1), 0, STONE); c.fillRect(X(x0), Y(y1), (x1 - x0) * S.u, (y1 - y0) * S.u); };
  const trim = (c, x0, x1, y, h = 0.016, color = "#FFEFDD") => slab(c, x0, x1, y, y + h, color);
  const column = (c, x, y0, y1, w) => {   // from floor y0 up to y1
    const px = X(x), pw = w * S.u;
    c.fillStyle = linear(c, px - pw / 2, 0, px + pw / 2, 0, STONE);
    poly(c, [[px - pw / 2, Y(y0)], [px - pw * 0.4, Y(y1)], [px + pw * 0.4, Y(y1)], [px + pw / 2, Y(y0)]]); c.fill();
    c.strokeStyle = rgba("#6B5496", 0.3); c.lineWidth = Math.max(0.6, pw * 0.06);
    for (const f of [-0.17, 0.08, 0.27]) { c.beginPath(); c.moveTo(px + pw * f, Y(y0 + 0.04)); c.lineTo(px + pw * f * 0.84, Y(y1 - 0.04)); c.stroke(); }
    c.fillStyle = "#FCE8D8"; c.fillRect(px - pw * 0.72, Y(y1 + 0.012), pw * 1.44, 0.03 * S.u); c.fillRect(px - pw * 0.54, Y(y1 - 0.018), pw * 1.08, 0.016 * S.u); c.fillRect(px - pw * 0.7, Y(y0 + 0.03), pw * 1.4, 0.03 * S.u);
  };

  function stairs(c) {
    for (let i = 7; i >= 0; i--) {
      const half = 0.8 + i * 0.052, y = -i * 0.042;
      slab(c, -half, half, y - 0.045, y - 0.012, linear(c, X(-half), 0, X(half), 0, [[0, "#4B3F7C"], [0.5, "#B9919F"], [1, "#4B3F7C"]]));
      slab(c, -half, half, y - 0.014, y, linear(c, X(-half), 0, X(half), 0, [[0, "#8B74AA"], [0.5, "#FFE7D2"], [1, "#8B74AA"]]));
    }
    for (const x of [-1.2, 1.2]) { slab(c, x - 0.07, x + 0.07, -0.34, -0.17); trim(c, x - 0.09, x + 0.09, -0.17, 0.02); glow(c, X(x), Y(-0.1), S.u * 0.17, "#FFDFA0", 0.8); glow(c, X(x), Y(-0.11), S.u * 0.045, "#FFFBEA", 1); }   // lamps by the stairs
  }

  function hall(c, lit) {
    const { u } = S;
    slab(c, -0.82, 0.82, 0, 0.74, linear(c, X(-0.82), 0, X(0.82), 0, [[0, "#6D5C98"], [0.5, "#E9C4C2"], [1, "#6D5C98"]]));
    // the archway: light inside, and further arches behind, so it reads as a way through and not as a door
    archPath(c, X(0), Y(0), 0.52 * u, 0.67 * u);
    c.fillStyle = linear(c, 0, Y(0.67), 0, Y(0), [[0, "#FFCB8A"], [0.55, "#FFE7B8"], [1, "#FFF8E4"]]); c.fill();
    c.save(); c.clip();
    for (const [w, h, a] of [[0.39, 0.52, 0.5], [0.28, 0.39, 0.42], [0.17, 0.27, 0.36]]) { archPath(c, X(0), Y(0), w * u, h * u); c.strokeStyle = rgba("#C06F72", a); c.lineWidth = u * 0.022; c.stroke(); }
    glow(c, X(0), Y(0.12), u * 0.36, "#FFFFF2", 0.55 + 0.4 * lit);
    c.restore();
    archPath(c, X(0), Y(0), 0.52 * u, 0.67 * u); c.strokeStyle = "#FFF0DC"; c.lineWidth = u * 0.032; c.stroke();
    for (const x of [-0.54, 0.54]) for (const [y, h] of [[0.08, 0.26], [0.42, 0.24]]) { archPath(c, X(x), Y(y), 0.13 * u, h * u); c.fillStyle = linear(c, 0, Y(y + h), 0, Y(y), [[0, "#FFF2C8"], [1, "#EC9078"]]); c.fill(); c.strokeStyle = "#FDE9D8"; c.lineWidth = u * 0.012; c.stroke(); glow(c, X(x), Y(y + h / 2), u * 0.12, "#FFCB86", 0.42); }
    for (const x of [-0.73, -0.355, 0.355, 0.73]) column(c, x, 0, 0.72, 0.096);
    glow(c, X(0), Y(-0.02), u * 0.62, "#FFEBC0", 0.5 * lit);   // light spilling on to the stairs
    slab(c, -0.86, 0.86, 0.73, 0.845); trim(c, -0.9, 0.9, 0.845, 0.024); trim(c, -0.87, 0.87, 0.745, 0.012, "#C49BB4");
    for (let i = -15; i <= 15; i++) slab(c, i * 0.052 - 0.009, i * 0.052 + 0.009, 0.775, 0.825, rgba("#7E5E8E", 0.5));
  }

  function drum(c) {
    const { u } = S;
    slab(c, -0.66, 0.66, 0.869, 0.95); trim(c, -0.69, 0.69, 0.95, 0.018);
    slab(c, -0.58, 0.58, 0.968, 1.24, linear(c, X(-0.58), 0, X(0.58), 0, [[0, "#5E508C"], [0.5, "#D9AFB8"], [1, "#5E508C"]]));
    for (let i = -4; i <= 4; i++) {   // windows round a drum: closer together and thinner towards the sides
      const a = i * 17 * DEG, x = Math.sin(a) * 0.58, w = 0.086 * Math.cos(a);
      archPath(c, X(x), Y(0.99), w * u, 0.21 * u); c.fillStyle = linear(c, 0, Y(1.2), 0, Y(0.99), [[0, "#FFF6D2"], [1, "#F7A272"]]); c.fill(); c.strokeStyle = "#FDE9D8"; c.lineWidth = u * 0.008; c.stroke();
    }
    for (let i = -4; i <= 5; i++) { const a = (i - 0.5) * 17 * DEG; column(c, Math.sin(a) * 0.59, 0.968, 1.225, 0.032 * Math.max(0.45, Math.cos(a))); }
    slab(c, -0.66, 0.66, 1.24, 1.292); trim(c, -0.69, 0.69, 1.292, 0.02);
  }

  // the pediment over the archway, with an open book
  function pediment(c) {
    const { u } = S;
    poly(c, [[X(-0.5), Y(0.869)], [X(0), Y(1.15)], [X(0.5), Y(0.869)]]); c.fillStyle = linear(c, X(-0.5), 0, X(0.5), 0, STONE); c.fill();
    c.strokeStyle = "#FFEDCB"; c.lineWidth = Math.max(1.2, u * 0.018); c.stroke();
    poly(c, [[X(-0.38), Y(0.894)], [X(0), Y(1.108)], [X(0.38), Y(0.894)]]); c.fillStyle = linear(c, 0, Y(1.11), 0, Y(0.89), [[0, "#59478B"], [1, "#A2749E"]]); c.fill();
    glow(c, X(0), Y(0.97), u * 0.2, "#FFE9BE", 0.75);
    for (const side of [-1, 1]) {
      c.fillStyle = "#FFF9EC"; c.beginPath(); c.moveTo(X(0), Y(0.98)); c.quadraticCurveTo(X(side * 0.075), Y(1.032), X(side * 0.172), Y(0.99)); c.lineTo(X(side * 0.172), Y(0.916)); c.quadraticCurveTo(X(side * 0.075), Y(0.953), X(0), Y(0.913)); c.closePath(); c.fill();
      c.strokeStyle = rgba("#9A6C98", 0.6); c.lineWidth = Math.max(0.6, u * 0.004); for (const dy of [0.015, 0.033, 0.051]) { c.beginPath(); c.moveTo(X(side * 0.022), Y(0.916 + dy)); c.quadraticCurveTo(X(side * 0.085), Y(0.947 + dy), X(side * 0.152), Y(0.919 + dy)); c.stroke(); }
    }
    star(c, X(0), Y(1.178), u * 0.045, "#FFF3C8", 1);
  }

  // ---- the dome: slices of stone that turn to tinted glass as they swing open from their feet ----
  const SLICES = 10, DOME_R = 0.62, DOME_H = 0.78, FOOT = 1.312;
  const profile = (theta) => [Math.cos(theta) ** 0.78, Math.sin(theta)];   // (how far out, how high) from the foot to the top
  function dome(c, open, lean) {
    const { u } = S;
    const slices = [...Array(SLICES).keys()].map((i) => ({ i, a: (-90 + (i * 180) / SLICES) * DEG, b: (-90 + ((i + 1) * 180) / SLICES) * DEG }));
    glow(c, X(0), Y(FOOT + 0.22), u * (0.34 + 0.55 * open), "#FFEFC4", 0.35 + 0.6 * open);   // the light inside
    slices.sort((p, q) => Math.abs(q.i - (SLICES - 1) / 2) - Math.abs(p.i - (SLICES - 1) / 2));   // the front ones last
    for (const slice of slices) {
      const mid = (slice.a + slice.b) / 2, aside = Math.sin(mid), far = Math.abs(aside);
      // each swings outwards about its foot; those at the sides lie furthest open, the front ones only part
      const when = smooth((open - (1 - far) * 0.18) / 0.82);
      const swing = Math.sign(aside) * (4 + 62 * far ** 1.5) * DEG * when + lean * 0.03 * (1 - far);
      const stretch = 1 + (0.14 - 0.2 * far) * when;
      const half = ((slice.b - slice.a) / 2) * (1 + (0.12 + 0.5 * far) * when);   // the side leaves turn to show more of themselves
      const hinge = [X(Math.sin(mid) * DOME_R), Y(FOOT)];
      const edge = (phi) => [...Array(19).keys()].map((n) => { const [out, high] = profile((n / 18) * (Math.PI / 2)); return [X(Math.sin(phi) * DOME_R * out) - hinge[0], Y(FOOT + high * DOME_H * stretch) - hinge[1]]; });
      const left = edge(mid - half), right = edge(mid + half), around = [...left, ...[...right].reverse()];
      const shape = () => poly(c, around);
      c.save(); c.translate(hinge[0], hinge[1]); c.rotate(swing);
      const glass = clamp(when * 1.15), warm = slice.i % 2 === 0, tall = DOME_H * u * stretch;
      shape(); c.fillStyle = linear(c, -u * 0.3, 0, u * 0.3, 0, STONE); c.globalAlpha = 1 - glass * 0.92; c.fill();
      shape(); c.globalAlpha = glass;
      c.fillStyle = linear(c, 0, 0, 0, -tall, warm
        ? [[0, rgba("#FFF0C6", 0.97)], [0.3, rgba("#FFA766", 0.9)], [0.68, rgba("#C0508C", 0.84)], [1, rgba("#6450C2", 0.8)]]
        : [[0, rgba("#FFE3C8", 0.95)], [0.32, rgba("#A583EA", 0.86)], [0.7, rgba("#4856C8", 0.84)], [1, rgba("#27368F", 0.82)]]);
      c.fill(); c.globalAlpha = 1;
      c.save(); shape(); c.clip();
      const xs = around.map((p) => p[0]), x0 = Math.min(...xs), x1 = Math.max(...xs);
      c.fillStyle = linear(c, x0, 0, x1, 0, [[0, rgba("#FFFFFF", 0.05)], [0.3, rgba("#FFFFFF", 0.34)], [0.46, rgba("#FFFFFF", 0.03)], [1, rgba("#160F44", 0.24)]]); c.fillRect(x0 - 2, -tall - 2, x1 - x0 + 4, tall + 4);
      // glazing bars, so it is still a made thing and not a petal
      c.strokeStyle = rgba("#FFF2D6", 0.18 + 0.2 * glass); c.lineWidth = Math.max(0.6, u * 0.004);
      for (const f of [0.24, 0.47, 0.68, 0.85]) { c.beginPath(); c.moveTo(x0, -tall * f + u * 0.02); c.quadraticCurveTo((x0 + x1) / 2, -tall * f - u * 0.025, x1, -tall * f + u * 0.02); c.stroke(); }
      c.restore();
      shape(); c.strokeStyle = linear(c, 0, 0, 0, -tall, [[0, "#FFF3CF"], [0.45, "#FFBE8C"], [0.75, "#F59BCB"], [1, "#B9DCFF"]]); c.lineWidth = Math.max(1, u * 0.011); c.lineJoin = "round"; c.stroke();   // gilded ribs
      const tip = left[left.length - 1]; if (glass > 0) glow(c, tip[0], tip[1], u * 0.05, "#FFF6DA", 0.85 * glass);
      c.restore();
    }
    slab(c, -0.65, 0.65, 1.292, 1.332); trim(c, -0.65, 0.65, 1.332, 0.014);   // the ring the slices turn on
    // closed, it carries a lantern; open, only the lantern's light remains, and it has risen
    const rise = smooth(open), ly = FOOT + DOME_H + 0.04 + rise * 0.06;
    if (rise < 0.999) { c.globalAlpha = 1 - rise; slab(c, -0.045, 0.045, FOOT + DOME_H - 0.02, FOOT + DOME_H + 0.09); trim(c, -0.065, 0.065, FOOT + DOME_H + 0.09, 0.02); c.globalAlpha = 1; }
    glow(c, X(0), Y(ly), u * (0.12 + 0.22 * rise), "#FFF1C6", 0.9); star(c, X(0), Y(ly), u * (0.07 + 0.11 * rise), "#FFFFFF", 0.55 + 0.45 * rise);
  }

  // ---- version 3: one whole dome that turns from stone to glass ----
  const GLASS_H = 0.76, RIBS = 10;
  // a point on the dome: `phi` round it (-90 left edge, 0 front, 90 right edge), `theta` up it (0 foot, 90 top).
  // Seen from below, the near side of each ring sits a little higher than its ends.
  const onDome = (phi, theta) => {
    const out = Math.cos(theta) ** 0.86, high = Math.sin(theta);
    return [X(Math.sin(phi) * DOME_R * out), Y(FOOT + GLASS_H * high + 0.075 * Math.cos(phi) * out * Math.min(1, high * 3))];
  };
  const steps18 = [...Array(19).keys()].map((n) => n / 18);
  const meridian = (phi) => steps18.map((k) => onDome(phi, k * (Math.PI / 2)));
  const parallel = (theta, from = -90, to = 90) => steps18.map((k) => onDome((from + (to - from) * k) * DEG, theta));
  const stroke = (c, points) => { c.beginPath(); points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
  const outline = () => [...meridian(-90 * DEG), ...[...meridian(90 * DEG)].reverse()];
  const ribAt = (i) => -90 + (i * 180) / RIBS;
  const RINGS = [0, 24, 45, 64, 90].map((d) => d * DEG);

  function lantern(c, open) {
    const { u } = S, y = FOOT + GLASS_H - 0.015;
    // the light leaving by the top
    if (open > 0) {
      const top = y + 0.95;
      c.save(); c.globalCompositeOperation = "screen";
      c.fillStyle = linear(c, 0, Y(top), 0, Y(y + 0.2), [[0, rgba("#FFE9BC", 0)], [1, rgba("#FFF3CF", 0.5 * open)]]);
      poly(c, [[X(-0.045), Y(y + 0.2)], [X(-0.3), Y(top)], [X(0.3), Y(top)], [X(0.045), Y(y + 0.2)]]); c.fill(); c.restore();
    }
    slab(c, -0.15, 0.15, y, y + 0.04); trim(c, -0.165, 0.165, y + 0.04, 0.012);
    slab(c, -0.105, 0.105, y + 0.052, y + 0.17, linear(c, 0, Y(y + 0.17), 0, Y(y + 0.05), [[0, "#FFF8DC"], [1, "#FFC983"]]));
    for (const x of [-0.105, -0.037, 0.037, 0.105]) column(c, x, y + 0.052, y + 0.165, 0.022);
    slab(c, -0.135, 0.135, y + 0.17, y + 0.195); trim(c, -0.145, 0.145, y + 0.195, 0.01);
    c.beginPath(); c.moveTo(X(-0.11), Y(y + 0.205)); c.bezierCurveTo(X(-0.105), Y(y + 0.275), X(-0.03), Y(y + 0.28), X(0), Y(y + 0.305)); c.bezierCurveTo(X(0.03), Y(y + 0.28), X(0.105), Y(y + 0.275), X(0.11), Y(y + 0.205)); c.closePath();
    c.fillStyle = linear(c, X(-0.11), 0, X(0.11), 0, STONE); c.fill();
    slab(c, -0.008, 0.008, y + 0.3, y + 0.37, "#FFE6A8");
    glow(c, X(0), Y(y + 0.11), u * (0.14 + 0.14 * open), "#FFEFC2", 0.4 + 0.35 * open);
    star(c, X(0), Y(y + 0.385), u * (0.045 + 0.075 * open), "#FFFFFF", 0.7 + 0.3 * open);
  }

  function glassDome(c, open) {
    const { u } = S, shell = outline();
    glow(c, X(0), Y(FOOT + 0.3), u * (0.62 + 0.55 * open), "#FFE6B4", 0.2 + 0.45 * open);   // its glow in the evening air
    c.save(); poly(c, shell); c.clip();
    const edge = FOOT - 0.02 + open * (GLASS_H + 0.14);
    // ivory stone above the line; glass, rising from the foot, below it
    c.save(); c.beginPath(); c.rect(X(-DOME_R) - 2, Y(FOOT + 1), 2 * DOME_R * u + 4, Math.max(0, FOOT + 1 - Math.max(edge, FOOT - 0.06)) * u); c.clip();
    c.fillStyle = linear(c, X(-DOME_R), 0, X(DOME_R), 0, STONE); c.fillRect(X(-DOME_R), Y(FOOT + 1), 2 * DOME_R * u, (1 + 0.1) * u); c.restore();
    if (open > 0) {
      c.save(); c.beginPath(); c.rect(X(-DOME_R) - 2, Y(edge), 2 * DOME_R * u + 4, (edge - FOOT + 0.06) * u); c.clip();
      const sky = c.createRadialGradient(X(0), Y(FOOT + 0.06), 0, X(0), Y(FOOT + 0.06), u * 0.86);
      // thick with light at its heart, clearer further out, so the evening sky shows through
      for (const [at, color, alpha] of [[0, "#FFFBEA", 1], [0.24, "#FFE2A6", 0.95], [0.46, "#F6A184", 0.78], [0.68, "#9C69B4", 0.55], [1, "#3E4CA6", 0.5]]) sky.addColorStop(at, rgba(color, alpha));
      c.fillStyle = sky; c.fillRect(X(-DOME_R), Y(FOOT + 1), 2 * DOME_R * u, u);
      // the far side of the dome, seen through the near one
      c.strokeStyle = rgba("#6B3F86", 0.26); c.lineWidth = Math.max(0.7, u * 0.007);
      for (let i = 0; i < RIBS; i++) stroke(c, steps18.map((k) => { const th = k * (Math.PI / 2), o = Math.cos(th) ** 0.86; return [X(Math.sin((ribAt(i) + 9) * DEG) * DOME_R * 0.9 * o), Y(FOOT + GLASS_H * 0.93 * Math.sin(th))]; }));
      // inside: pages gathering and rising towards the lantern
      const r = rng(626);
      for (let i = 0; i < 15; i++) {
        const k = (i + r()) / 15.5, px = X((r() - 0.5) * 0.66 * (1 - k * 0.85) + Math.sin(k * 7) * 0.08 * (1 - k)), py = Y(FOOT + 0.08 + k * GLASS_H * 0.84), w = u * (0.115 - 0.06 * k);
        c.save(); c.translate(px, py); c.rotate((r() - 0.5) * 0.8); glow(c, 0, 0, w * 1.2, "#FFF3D0", 0.55);
        for (const side of [-1, 1]) { c.fillStyle = side < 0 ? "#FFFDF4" : "#FFEBD9"; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(side * w * 0.3, -w * 0.32, side * w * 0.62, -w * 0.2); c.lineTo(side * w * 0.58, w * 0.14); c.quadraticCurveTo(side * w * 0.28, w * 0.04, 0, w * 0.3); c.closePath(); c.fill(); }
        c.restore();
      }
      // panes, lightly tinted: warm near the foot, cool towards the top
      for (let j = 0; j < RINGS.length - 1; j++) for (let i = 0; i < RIBS; i++) {
        if ((i + j) % 2) continue;
        poly(c, [...parallel(RINGS[j], ribAt(i), ribAt(i + 1)), ...parallel(RINGS[j + 1], ribAt(i + 1), ribAt(i))]);
        c.fillStyle = rgba(["#FFB36B", "#E56F9E", "#8E78E0", "#5B7BE0"][j], 0.3); c.fill();
      }
      // the shine on the glass
      c.fillStyle = linear(c, X(-DOME_R), 0, X(DOME_R), 0, [[0, rgba("#BFE0FF", 0.3)], [0.2, rgba("#FFFFFF", 0.3)], [0.31, rgba("#FFFFFF", 0.04)], [0.72, rgba("#FFFFFF", 0)], [0.9, rgba("#1A1450", 0.2)], [1, rgba("#FFD3A0", 0.34)]]);
      c.fillRect(X(-DOME_R), Y(FOOT + 1), 2 * DOME_R * u, u);
      c.restore();
    }
    // where stone is turning into glass, a line of light
    if (open > 0.01 && open < 0.99) { c.save(); c.globalCompositeOperation = "screen"; c.fillStyle = linear(c, 0, Y(edge + 0.05), 0, Y(edge - 0.05), [[0, rgba("#FFF1C8", 0)], [0.5, rgba("#FFFBEA", 0.9)], [1, rgba("#FFF1C8", 0)]]); c.fillRect(X(-DOME_R), Y(edge + 0.05), 2 * DOME_R * u, 0.1 * u); c.restore(); }
    c.restore();
    // the frame: shaded stone while closed, fine gilded lines once it is glass
    c.lineJoin = "round"; c.lineCap = "round";
    for (let i = 1; i < RIBS; i++) {
      const line = meridian(ribAt(i) * DEG);
      c.strokeStyle = rgba("#7C5C96", 0.34 * (1 - open)); c.lineWidth = Math.max(0.8, u * 0.014); stroke(c, line.map(([x, y]) => [x + u * 0.008, y]));
      c.strokeStyle = rgba("#FFF2D4", 0.55 + 0.4 * open); c.lineWidth = Math.max(0.8, u * 0.009); stroke(c, line);
    }
    for (const theta of RINGS.slice(1, -1)) { c.strokeStyle = rgba("#FFF2D4", 0.2 + 0.6 * open); c.lineWidth = Math.max(0.7, u * 0.007); stroke(c, parallel(theta)); }
    poly(c, shell); c.strokeStyle = "#FFF0CC"; c.lineWidth = Math.max(1.1, u * 0.017); c.stroke();
    slab(c, -0.65, 0.65, 1.292, 1.336); trim(c, -0.665, 0.665, 1.336, 0.018);   // the stone ring it stands on
    for (let i = 1; i < RIBS; i++) { const [x] = onDome(ribAt(i) * DEG, 0); glow(c, x, Y(1.352), u * 0.03, "#FFF2C6", 0.9 * open); }
    lantern(c, smooth(open));
  }

  // where light and pages leave the dome
  const TIP = kind === "glass" ? FOOT + GLASS_H + 0.37 : FOOT + DOME_H + 0.12;

  // ---- one stream of pages, from the open dome up and away ----
  function makeStream() {
    const { u, W, top, wide } = S;
    const start = [X(0), Y(TIP)], roof = Math.max(top + 14, Y(2.82));
    const p1 = [X(-0.55), Math.max(roof, Y(2.48))], p2 = [X(0.35), roof - u * 0.04], end = [Math.min(W - 24, X(wide ? 1.6 : 1.25)), Math.max(roof, Y(2.5))];
    const at = (k) => { const m = 1 - k; return [0, 1].map((j) => m * m * m * start[j] + 3 * m * m * k * p1[j] + 3 * m * k * k * p2[j] + k * k * k * end[j]); };
    return { at, end };
  }
  function stream(c, t) {
    const { u } = S, { at } = S.stream, reach = smooth((t - 0.5) / 0.42);
    if (reach <= 0) return;
    c.lineCap = "round";
    for (let i = 0; i < 60 * reach; i++) {   // its trail of light
      const k = i / 60, [x0, y0] = at(k), [x1, y1] = at(k + 1 / 60);
      c.strokeStyle = rgba("#FFE9BC", 0.36 * (1 - k * 0.7)); c.lineWidth = u * 0.03 * (1 - k) + 0.8; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
    }
    const r = rng(515);
    for (let i = 0; i < 12; i++) {
      const k = (i + 0.65) / 12.4; if (k > reach) break;
      const [x, y] = at(k), [nx, ny] = at(Math.min(1, k + 0.03)), w = u * (0.16 - 0.09 * k) * (0.85 + r() * 0.3), flap = Math.sin(i * 1.9) * 0.55;
      const turn = Math.atan2(ny - y, nx - x), lift = (r() - 0.5) * u * 0.16;
      c.save(); c.translate(x, y + lift * (0.3 + k)); c.rotate(Math.sin(turn) * 0.5 + flap * 0.35); c.globalAlpha = clamp((reach - k) * 8) * (1 - k * 0.3);
      glow(c, 0, 0, w * 1.1, "#FFE9C0", 0.35);
      for (const side of [-1, 1]) {   // two leaves, lifting like wings
        const up = w * (0.26 + flap * 0.18 * side);
        c.fillStyle = side < 0 ? "#FFF9EA" : "#FBD9CC";
        c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(side * w * 0.3, -up * 1.15, side * w * 0.66, -up * 0.75); c.lineTo(side * w * 0.6, -up * 0.75 + w * 0.34); c.quadraticCurveTo(side * w * 0.28, -up * 0.5 + w * 0.34, 0, w * 0.32); c.closePath(); c.fill();
        c.strokeStyle = rgba("#8A6AA8", 0.45); c.lineWidth = 0.8; for (const f of [0.1, 0.2]) { c.beginPath(); c.moveTo(side * w * 0.08, w * f); c.quadraticCurveTo(side * w * 0.3, -up * 0.7 + w * f, side * w * 0.52, -up * 0.62 + w * f); c.stroke(); }
      }
      c.restore(); c.globalAlpha = 1;
    }
  }

  // ---- the network: arcs of light to other places of learning, near and far ----
  function makeNetwork() {
    const { W, u, horizon, top, stream: flight } = S;
    const tree = treeAt(), crown = [tree.x, tree.y - tree.s * 1.22];
    const highest = Math.min(horizon, top + 12);   // below the words
    const at = (x, y) => [clamp(X(x), 12, W - 12), clamp(Y(y), highest, horizon)];
    const hub = [X(0), Y(TIP)];
    // each: where it lands, and the point its curve leans towards (high, so that it clears the dome)
    const places = [[at(-1.72, 1.45), at(-1.2, 2.75)], [at(-1.16, 2.28), at(-0.7, 2.78)], [at(1.3, 2.2), at(0.75, 2.8)], [at(1.86, 1.55), at(1.45, 2.7)]];
    const arcs = places.map(([to, via], i) => ({ from: hub, to, via, i }));
    arcs.push({ from: places[3][0], to: crown, via: [Math.min(W - 6, crown[0] + u * 0.2), places[3][0][1] + u * 0.05], i: 4 });
    return { arcs, places: [...places.map((p) => p[0]), crown] };
  }
  function network(c, t) {
    const { arcs, places } = S.net;
    for (const a of arcs) {
      const k = span(t, 0.56 + a.i * 0.028, 0.8 + a.i * 0.022); if (!k) continue;
      const [x0, y0] = a.from, [x2, y2] = a.to, [x1, y1] = a.via;
      const point = (j) => { const P = [[x0, y0], [x1, y1], [x2, y2]]; return (1 - k) ** 2 * P[0][j] + 2 * (1 - k) * k * P[1][j] + k * k * P[2][j]; };
      c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, point(0), point(1));
      const g = c.createLinearGradient(x0, y0, x2, y2); g.addColorStop(0, rgba("#FFF0CC", 0.62)); g.addColorStop(0.55, rgba("#FFD9E8", 0.26)); g.addColorStop(1, rgba("#E4ECFF", 0.64));
      c.strokeStyle = g; c.lineWidth = 1.1; c.stroke();
    }
    places.forEach(([x, y], i) => {
      const k = span(t, 0.74 + i * 0.025, 0.92 + i * 0.012); if (!k) return;
      glow(c, x, y, 15, "#FFE3B0", 0.7 * k);
      c.strokeStyle = rgba("#FFF6E4", 0.62 * k); c.lineWidth = 1; c.beginPath(); c.arc(x, y, 5.5, 0, TAU); c.stroke();
      c.fillStyle = rgba("#FFFDF4", k); c.beginPath(); c.arc(x, y, 2.2, 0, TAU); c.fill();
    });
  }

  function makeSparks() {
    const { W, H, horizon } = S, r = rng(2024), list = [];
    for (let i = 0; i < 90; i++) {
      const high = i % 3 === 0;
      list.push({ x: high ? X((r() - 0.5) * 2.6) : r() * W, y: high ? Y(0.95 + r() * 1.5) : horizon + r() ** 1.5 * (H - horizon) * 0.8, r: 1.2 + r() * (high ? 3 : 2.4), from: 0.45 + r() * 0.4, color: GLINT[Math.floor(r() * GLINT.length)], a: 0.3 + r() * 0.6 });
    }
    return list;
  }

  function layout({ w, h, dpr }, safe) {
    const W = Math.max(1, w), H = Math.max(1, h), wide = W >= H * 1.05;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    // From the foot of the stairs to the top of the flight of pages is about 3.1 units. Beside the words, the hall and
    // most of both wings must fit; on a phone the wings run out of the picture so that the hall stays large.
    // the glass dome's lantern stands higher, so on an upright screen it needs a little more room under the words
    const tallest = wide ? 2.92 : kind === "glass" ? 2.88 : 2.65;
    const u = Math.max(38, Math.min(safe.w / (wide ? 3.95 : 2.7), safe.h / tallest, 290));
    const cx = safe.x + safe.w * (wide ? 0.455 : 0.47);
    const base = Math.min(safe.y + safe.h / 2 + u * (!wide && kind === "glass" ? 1.32 : 1.21), H - u * 0.42, safe.y + safe.h - u * 0.12);
    S = { W, H, dpr, wide, u, cx, base, top: safe.y, horizon: base - u * 0.05 };
    if (kind === "book") { layoutBook(safe); return; }
    S.sky = sheet(paintSky); S.clouds = sheet(paintClouds, DRIFT); S.hills = sheet(paintHills); S.wings = sheet(paintWings);
    S.ground = sheet(paintGround); S.trees = sheet(paintBanyan); S.near = sheet(paintMeadow);
    S.stream = makeStream(); S.net = makeNetwork(); S.sparks = makeSparks();
  }

  // the book is about 4.3 units wide and, with its rising leaves, 2.75 tall; on a phone its outer edges leave the picture
  function layoutBook(safe) {
    const { W, H, wide } = S;
    const u = Math.max(38, Math.min(safe.w / (wide ? 4.65 : 3.7), safe.h / (wide ? 2.75 : 2.85), 250));
    const cx = safe.x + safe.w * (wide ? 0.475 : 0.5);
    const cy = Math.min(safe.y + safe.h / 2 + u * (wide ? 0.8 : 0.92), H - u * 0.58, safe.y + safe.h - u * 0.3);
    Object.assign(S, { u, cx, cy });
    book = createBook(S);
    S.base = book.nearEdge(); S.horizon = S.base - u * 0.86;
    S.sky = sheet(paintSky); S.clouds = sheet(paintClouds, DRIFT); S.hills = sheet(paintHills);
    S.ground = sheet(paintGround); S.near = sheet(paintMeadow);
    book.layout(); S.sparks = makeSparks();
  }

  // pointer: { x, y } from -1 to 1 (0, 0 when there is none)
  function draw(t = 1, pointer = { x: 0, y: 0 }) {
    if (!S) return;
    const { dpr } = S;
    const open = smooth((t - 0.14) / 0.62);   // the story: closed for a moment, then it opens
    const flat = () => ctx.setTransform(1, 0, 0, 1, 0, 0), scaled = () => ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const put = (layer, dx = 0, dy = 0) => { flat(); ctx.drawImage(layer, Math.round(dx * dpr), Math.round(dy * dpr)); };
    put(S.sky);
    put(S.clouds, (1 - ease(t)) * -24 + pointer.x * 6 - DRIFT, pointer.y * 2);
    if (kind === "book") { put(S.hills, pointer.x * 2.5); put(S.ground); book.draw(ctx, t); put(S.near, pointer.x * -5); sparkle(t, pointer); return; }
    scaled(); network(ctx, t);
    put(S.hills, pointer.x * 2.5);
    put(S.wings);
    put(S.ground);
    scaled(); stairs(ctx); hall(ctx, 0.4 + 0.6 * open); drum(ctx);
    if (kind === "glass") glassDome(ctx, open); else dome(ctx, open, pointer.x);
    pediment(ctx); stream(ctx, t);
    put(S.trees, pointer.x * -1.5);
    put(S.near, pointer.x * -5);
    sparkle(t, pointer);
  }

  function sparkle(t, pointer) {
    const { dpr } = S;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (const p of S.sparks) {
      const come = span(t, p.from, p.from + 0.14); if (!come) continue;
      const near = Math.hypot((p.x / S.W) * 2 - 1 - pointer.x, (p.y / S.H) * 2 - 1 - pointer.y);
      const lift = pointer.x || pointer.y ? 1 + clamp(1 - near * 2.4) * 1.5 : 1;   // lights answer the pointer
      const flare = 1 + Math.sin(clamp((t - p.from) / 0.28) * Math.PI) * 0.7;
      star(ctx, p.x, p.y, p.r * flare * lift, p.color, clamp(p.a * come * lift));
    }
  }

  return { layout, draw };
}
