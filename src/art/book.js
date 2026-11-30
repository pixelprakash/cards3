// Version 4, "the next page is yours". A great open book rests in the evening meadow.
//   Left page:  the university we know rises out of it as cut paper: a domed hall whose doorway is cut clean through (so
//               it is open), arcades, steps, and a banyan with a ring of seats for learning that needs no building.
//   Right page: not written yet. A few blank shapes are only part of the way up, drawn in dotted pencil, and a pencil
//               rests where the next line is going. That page is for the person who is about to begin.
// Being paper, it is plainly a design model and a proposal, not a building to copy. There are no people.
//
// A very small 3D: x to the right, y up, z towards the viewer, in units of `u`, seen from a little above. Each pop-up is a
// flat card, painted once, hinged along its foot, and swung up from the page.
import { TAU, rng, clamp, smooth, span, rgba, linear, glow, star, poly, archPath } from "./brush.js";

const PITCH = (24 * Math.PI) / 180, FAR = 7.5;
const SIN = Math.sin(PITCH), COS = Math.cos(PITCH);
const HALF = 2.02, BACK = -0.98, FRONT = 0.78;   // each page's width, and the far and near edges

// how high the paper lies: it dips into the spine, swells, and settles towards the outer edge
const lie = (x) => { const k = clamp(Math.abs(x) / HALF); return 0.17 * Math.sin(Math.min(1, k * 1.55) * Math.PI * 0.62) * (1 - 0.34 * k) + 0.015; };
// a hinge that swings a little past upright and settles
const swung = (k) => { const c = 1.35, v = clamp(k) - 1; return 1 + (c + 1) * v ** 3 + c * v ** 2; };

const PAPER = { cream: "#FFF4E2", shade: "#EBD6C4", blue: "#3550BE", deep: "#24368F", coral: "#F08A68", rose: "#E7739A", lilac: "#B5A4E8", violet: "#7C69C4", gold: "#FFC86B", leaf: "#2F7F6C", moss: "#1F5C56", bright: "#58A67A", bark: "#6B3F5E", ink: "#2A2150" };

export function createBook(S) {
  // S: the picture's measurements, filled in by the hero before layout(): { W, H, dpr, u, cx, cy, wide }
  const to = (x, y, z) => {
    const up = y * COS - z * SIN, near = y * SIN + z * COS, k = FAR / (FAR - near);
    return [S.cx + x * k * S.u, S.cy - up * k * S.u];
  };
  const onPage = (x, z, lift = 0) => to(x, lie(x) + lift, z);
  const run = (n) => [...Array(n + 1).keys()].map((i) => i / n);
  let cards = [], still = null;

  // ---- the book itself ----
  const edge = (side, z, lift = 0) => run(30).map((k) => onPage(side * k * HALF, z, lift));
  const leaf = (side, back, front, lift = 0) => [...edge(side, back, lift), ...edge(side, front, lift).reverse()];
  function paintBook(c) {
    const { u } = S;
    // its shadow in the grass, and the glow it gives off
    c.save(); c.filter = "none";
    const [sx, sy] = to(0, -0.2, 0.1);
    c.translate(sx, sy); c.scale(1, 0.3); glow(c, 0, 0, u * 2.9, "#04101F", 0.75); c.restore();
    // the cover, a little larger than the pages
    const cover = [to(-HALF - 0.12, -0.13, BACK - 0.08), to(0, -0.17, BACK - 0.1), to(HALF + 0.12, -0.13, BACK - 0.08), to(HALF + 0.12, -0.13, FRONT + 0.1), to(0, -0.19, FRONT + 0.13), to(-HALF - 0.12, -0.13, FRONT + 0.1)];
    poly(c, cover); c.fillStyle = linear(c, cover[0][0], 0, cover[2][0], 0, [[0, "#1C2468"], [0.5, "#35439E"], [1, "#1C2468"]]); c.fill();
    c.strokeStyle = PAPER.gold; c.lineWidth = Math.max(1, u * 0.016); c.lineJoin = "round"; c.stroke();
    // the stacked leaves under each open page, then the open page
    for (const side of [-1, 1]) {
      for (let i = 6; i >= 1; i--) {
        poly(c, leaf(side, BACK - 0.004 * i, FRONT + 0.012 * i, -0.019 * i));
        c.fillStyle = i % 2 ? "#E6D3C2" : "#FBEBD9"; c.fill();
      }
      poly(c, leaf(side, BACK, FRONT));
      const a = onPage(0, 0), b = onPage(side * HALF, 0);
      c.fillStyle = linear(c, a[0], 0, b[0], 0, [[0, "#B99BB0"], [0.07, "#F3DEC9"], [0.3, "#FFF8EA"], [0.82, "#FFF1DD"], [1, "#EBD3C0"]]); c.fill();
      c.strokeStyle = rgba("#8E6E92", 0.55); c.lineWidth = 0.8; c.stroke();
    }
    const spine = run(12).map((k) => onPage(0, BACK + (FRONT - BACK) * k));
    c.strokeStyle = rgba("#7A5878", 0.7); c.lineWidth = Math.max(1, u * 0.012); c.beginPath(); spine.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
    // a ribbon marking the place
    c.strokeStyle = PAPER.rose; c.lineWidth = Math.max(2, u * 0.05); c.lineCap = "round";
    c.beginPath(); const r0 = onPage(0.02, BACK), r1 = onPage(0.06, 0.3), r2 = onPage(0.12, FRONT), r3 = to(0.16, -0.27, FRONT + 0.17);
    c.moveTo(...r0); c.quadraticCurveTo(...r1, ...r2); c.quadraticCurveTo(r2[0] + u * 0.05, r2[1] + u * 0.12, ...r3); c.stroke();
    paintLeft(c); paintRight(c);
  }

  const trace = (c, points) => { c.beginPath(); points.forEach(([x, z], i) => { const q = onPage(x, z); i ? c.lineTo(...q) : c.moveTo(...q); }); c.stroke(); };
  const ellipseOn = (x, z, rx, rz) => run(28).map((k) => [x + Math.cos(k * TAU) * rx, z + Math.sin(k * TAU) * rz]);
  // the left page is already written: lines of text, and the plan of a campus with paths between its places
  function paintLeft(c) {
    const { u } = S, r = rng(9);
    c.strokeStyle = rgba("#4A3C7C", 0.34); c.lineCap = "round"; c.lineWidth = Math.max(0.8, u * 0.011);
    for (let j = 0; j < 6; j++) {
      let x = -1.1; const z = 0.3 + j * 0.065, stop = j === 5 ? -0.72 : -0.36;
      while (x < stop) { const w = 0.04 + r() * 0.11; trace(c, run(4).map((k) => [x + Math.min(w, stop - x) * k, z])); x += w + 0.035; }
    }
    c.strokeStyle = rgba("#3550BE", 0.4); c.lineWidth = Math.max(0.8, u * 0.007); c.save(); c.setLineDash([u * 0.03, u * 0.025]);
    trace(c, run(30).map((k) => [-1.4 + k * 1.2, 0.18 + Math.sin(k * 5) * 0.07])); c.restore();
    trace(c, ellipseOn(-0.5, 0.12, 0.2, 0.09)); trace(c, ellipseOn(-0.5, 0.12, 0.13, 0.055));
    // the ring of stones beside the banyan
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU + 0.2, [x, y] = onPage(-1.6 + Math.cos(a) * 0.31, 0.46 + Math.sin(a) * 0.16), k = u * 0.048 * (0.85 + 0.3 * (Math.sin(a) + 1) / 2);
      c.fillStyle = rgba("#6D4A74", 0.45); c.beginPath(); c.ellipse(x + k * 0.25, y + k * 0.3, k, k * 0.52, 0, 0, TAU); c.fill();
      c.fillStyle = i % 2 ? "#E9A98E" : "#C9AFE4"; c.beginPath(); c.ellipse(x, y - k * 0.12, k, k * 0.55, 0, 0, TAU); c.fill();
    }
  }
  // the right page is not written yet: a designer's dot grid, and faint beginnings
  function paintRight(c) {
    const { u } = S;
    c.fillStyle = rgba("#4A5CA8", 0.3);
    for (let x = 0.2; x < 1.9; x += 0.13) for (let z = -0.84; z < 0.68; z += 0.13) { const [px, py] = onPage(x, z); c.fillRect(px - 0.7, py - 0.7, 1.5, 1.5); }
    c.strokeStyle = rgba("#4A5CA8", 0.55); c.lineWidth = Math.max(0.8, u * 0.007); c.save(); c.setLineDash([u * 0.028, u * 0.028]);
    trace(c, ellipseOn(0.55, 0.14, 0.24, 0.13)); trace(c, [[1.45, 0.24], [1.84, 0.24], [1.84, 0.54], [1.45, 0.54], [1.45, 0.24]]); c.restore();
  }

  // ---- the paper cut-outs ----
  // paint(c) draws in card units: x from -w/2 to w/2, y from 0 (the foot) to h, y up
  function card({ x, z, w, h, paint, from, lean = 0, size = 1 }) {
    const px = Math.max(24, S.u * S.dpr * 1.15), el = document.createElement("canvas");
    el.width = Math.ceil(w * px); el.height = Math.ceil(h * px);
    const c = el.getContext("2d"); c.setTransform(px, 0, 0, -px, el.width / 2, el.height);
    paint(c);
    const shadow = document.createElement("canvas"); shadow.width = el.width; shadow.height = el.height;
    const s = shadow.getContext("2d"); s.drawImage(el, 0, 0); s.globalCompositeOperation = "source-in"; s.fillStyle = "rgba(66, 36, 92, 0.24)"; s.fillRect(0, 0, el.width, el.height);
    return { x, z, w: w * size, h: h * size, el, shadow, from, lean };
  }
  // a piece of paper: a pale cut edge round it, then its colour
  const cut = (c, shape, fill, rim = PAPER.cream, thick = 0.028) => { c.lineJoin = "round"; shape(); c.strokeStyle = rim; c.lineWidth = thick; c.stroke(); shape(); c.fillStyle = fill; c.fill(); };
  const box = (c, x0, y0, x1, y1) => () => { c.beginPath(); c.rect(x0, y0, x1 - x0, y1 - y0); };
  const line = (c, points, color, width) => { c.strokeStyle = color; c.lineWidth = width; c.beginPath(); points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
  // a round-headed opening in card units (y up): its foot at y0
  const opening = (c, x, y0, w, h) => () => { c.beginPath(); c.moveTo(x - w / 2, y0); c.lineTo(x - w / 2, y0 + h - w / 2); c.arc(x, y0 + h - w / 2, w / 2, Math.PI, 0, true); c.lineTo(x + w / 2, y0); c.closePath(); };
  const cutThrough = (c, shape) => { c.save(); c.globalCompositeOperation = "destination-out"; shape(); c.fillStyle = "#000"; c.fill(); c.restore(); };
  const lamp = (c, x, y0, w, h) => { const shape = opening(c, x, y0, w, h); shape(); c.fillStyle = linear(c, 0, y0 + h, 0, y0, [[0, "#FFF3C4"], [1, "#FF9E6C"]]); c.fill(); shape(); c.strokeStyle = PAPER.cream; c.lineWidth = 0.016; c.stroke(); line(c, [[x, y0], [x, y0 + h]], rgba(PAPER.ink, 0.35), 0.006); };
  const grain = (c, w, h, seed) => { const r = rng(seed); c.save(); c.globalCompositeOperation = "source-atop"; for (let i = 0; i < w * h * 900; i++) { c.fillStyle = r() < 0.5 ? "rgba(255,255,255,0.13)" : "rgba(60,30,80,0.09)"; c.fillRect((r() - 0.5) * w, r() * h, 0.006, 0.006); } c.restore(); };

  function paintHall(c) {
    // the dome, in the study's cobalt, with cream ribs and a lantern
    const dome = () => { c.beginPath(); c.moveTo(-0.45, 1.1); c.bezierCurveTo(-0.45, 1.43, -0.24, 1.6, 0, 1.6); c.bezierCurveTo(0.24, 1.6, 0.45, 1.43, 0.45, 1.1); c.closePath(); };
    cut(c, dome, linear(c, -0.45, 0, 0.45, 0, [[0, PAPER.deep], [0.42, "#5571E0"], [1, PAPER.deep]]));
    for (const k of [-0.68, -0.36, 0, 0.36, 0.68]) { c.strokeStyle = rgba(PAPER.cream, 0.8); c.lineWidth = 0.014; c.beginPath(); c.moveTo(k * 0.45, 1.1); c.quadraticCurveTo(k * 0.46, 1.46, 0, 1.6); c.stroke(); }
    cut(c, box(c, -0.075, 1.59, 0.075, 1.69), PAPER.gold); lamp(c, 0, 1.6, 0.05, 0.075);
    cut(c, () => { c.beginPath(); c.moveTo(-0.1, 1.69); c.quadraticCurveTo(0, 1.8, 0.1, 1.69); c.closePath(); }, PAPER.coral);
    line(c, [[0, 1.74], [0, 1.82]], PAPER.gold, 0.016);
    // the drum
    cut(c, box(c, -0.48, 0.92, 0.48, 1.1), PAPER.lilac);
    for (let i = -3; i <= 3; i++) lamp(c, i * 0.128, 0.945, 0.068, 0.125);
    cut(c, box(c, -0.52, 1.09, 0.52, 1.125), PAPER.cream, PAPER.shade, 0.012);
    // the hall
    cut(c, box(c, -0.68, 0.02, 0.68, 0.76), linear(c, -0.68, 0, 0.68, 0, [[0, PAPER.violet], [0.5, "#D9BEE0"], [1, PAPER.violet]]));
    for (const x of [-0.5, 0.5]) { lamp(c, x, 0.1, 0.13, 0.24); lamp(c, x, 0.43, 0.13, 0.22); }
    for (const x of [-0.65, -0.36, 0.36, 0.65]) { cut(c, box(c, x - 0.038, 0.04, x + 0.038, 0.73), linear(c, x - 0.04, 0, x + 0.04, 0, [[0, PAPER.shade], [0.45, "#FFFDF6"], [1, PAPER.shade]]), rgba(PAPER.ink, 0.25), 0.008); cut(c, box(c, x - 0.06, 0.72, x + 0.06, 0.755), PAPER.cream, PAPER.shade, 0.006); }
    cut(c, box(c, -0.73, 0.755, 0.73, 0.855), PAPER.cream);
    for (let i = -13; i <= 13; i++) line(c, [[i * 0.05, 0.775], [i * 0.05, 0.835]], rgba(PAPER.violet, 0.6), 0.016);
    // the doorway: cut right through the paper, so the way is open
    const door = opening(c, 0, 0.02, 0.46, 0.66);
    cutThrough(c, door); door(); c.strokeStyle = PAPER.cream; c.lineWidth = 0.04; c.stroke();
    door(); c.strokeStyle = PAPER.coral; c.lineWidth = 0.012; c.stroke();
    // the pediment, with an open book
    cut(c, () => { c.beginPath(); c.moveTo(-0.47, 0.855); c.lineTo(0, 1.12); c.lineTo(0.47, 0.855); c.closePath(); }, PAPER.coral);
    for (const side of [-1, 1]) cut(c, () => { c.beginPath(); c.moveTo(0, 0.985); c.quadraticCurveTo(side * 0.07, 1.03, side * 0.16, 0.99); c.lineTo(side * 0.16, 0.915); c.quadraticCurveTo(side * 0.07, 0.955, 0, 0.91); c.closePath(); }, "#FFFDF4", rgba(PAPER.ink, 0.35), 0.01);
    grain(c, 1.6, 1.86, 31);
  }

  // an arcade; `done` is how much of it has its colour, from the outer side in. The rest is bare paper and pencil
  const paintArcade = (done, flip) => (c) => {
    const w = 0.9, shape = () => { c.beginPath(); c.moveTo(-w / 2, 0.02); c.lineTo(-w / 2, 0.6); c.lineTo(w / 2, 0.6); c.lineTo(w / 2, 0.02); c.closePath(); };
    cut(c, shape, "#FFFBF2");
    c.save(); shape(); c.clip(); c.beginPath(); const x0 = flip ? w / 2 - w * done : -w / 2; c.rect(x0, 0, w * done, 0.62); c.clip(); c.fillStyle = linear(c, -w / 2, 0, w / 2, 0, [[0, PAPER.violet], [1, "#CBB5E8"]]); c.fillRect(-w / 2, 0, w, 0.62); c.restore();
    for (let i = 0; i < 4; i++) for (const [y, h] of [[0.07, 0.2], [0.34, 0.19]]) {
      const x = -w / 2 + 0.12 + i * 0.22, coloured = flip ? x > w / 2 - w * done : x < -w / 2 + w * done;
      if (coloured) lamp(c, x, y, 0.1, h);
      else { c.save(); c.setLineDash([0.025, 0.022]); opening(c, x, y, 0.1, h)(); c.strokeStyle = rgba("#4A5CA8", 0.75); c.lineWidth = 0.009; c.stroke(); c.restore(); }
    }
    cut(c, box(c, -w / 2 - 0.01, 0.6, w / 2 + 0.01, 0.645), PAPER.cream, PAPER.shade, 0.012);
    cut(c, () => { c.beginPath(); c.moveTo(-0.07, 0.645); c.lineTo(0.07, 0.645); c.quadraticCurveTo(0.05, 0.72, 0, 0.75); c.quadraticCurveTo(-0.05, 0.72, -0.07, 0.645); c.closePath(); }, PAPER.coral);
    grain(c, 0.96, 0.8, 47);
  };

  function paintTree(c) {
    const trunk = () => { c.beginPath(); c.moveTo(-0.2, 0.01); c.quadraticCurveTo(-0.05, 0.08, -0.07, 0.3); c.lineTo(-0.27, 0.56); c.lineTo(-0.19, 0.58); c.lineTo(-0.02, 0.4); c.lineTo(-0.03, 0.66); c.lineTo(0.05, 0.66); c.lineTo(0.05, 0.4); c.lineTo(0.2, 0.58); c.lineTo(0.28, 0.55); c.lineTo(0.08, 0.3); c.quadraticCurveTo(0.06, 0.08, 0.22, 0.01); c.lineTo(0.05, 0.04); c.closePath(); };
    cut(c, trunk, PAPER.bark, "#E9B9A6", 0.018);
    for (const [x, y0, y1] of [[-0.3, 0.06, 0.55], [-0.15, 0.22, 0.56], [0.17, 0.12, 0.56], [0.31, 0.3, 0.57]]) line(c, [[x, y0], [x + 0.01, y1]], PAPER.bark, 0.011);
    // three layers of leaves, each cut with a scalloped edge
    const bunch = (x, y, rx, ry, fill, seed) => { const r = rng(seed); cut(c, () => { c.beginPath(); for (let i = 0; i <= 16; i++) { const a = (i / 16) * TAU, b = ((i - 0.5) / 16) * TAU, k = 1.13 + r() * 0.1; const px = x + Math.cos(a) * rx, py = y + Math.sin(a) * ry; if (!i) c.moveTo(px, py); else c.quadraticCurveTo(x + Math.cos(b) * rx * k, y + Math.sin(b) * ry * k, px, py); } c.closePath(); }, fill, "#BFE3C2", 0.014); };
    bunch(-0.2, 0.7, 0.2, 0.13, PAPER.moss, 1); bunch(0.21, 0.71, 0.2, 0.13, PAPER.moss, 2); bunch(0, 0.83, 0.25, 0.14, PAPER.leaf, 3);
    bunch(-0.27, 0.63, 0.13, 0.08, PAPER.leaf, 4); bunch(0.28, 0.62, 0.12, 0.08, PAPER.bright, 5); bunch(-0.04, 0.7, 0.19, 0.095, PAPER.bright, 6);
    const r = rng(8); for (let i = 0; i < 13; i++) { const x = (r() - 0.5) * 0.78, y = 0.5 + r() * 0.2; line(c, [[x, y + 0.07], [x, y]], rgba(PAPER.gold, 0.6), 0.004); c.fillStyle = "#FFE29A"; c.beginPath(); c.arc(x, y, 0.017, 0, TAU); c.fill(); }
    grain(c, 1.0, 1.06, 53);
  }

  function paintSteps(c) {
    for (let i = 0; i < 4; i++) cut(c, box(c, -0.46 + i * 0.05, i * 0.036, 0.46 - i * 0.05, i * 0.036 + 0.036), i % 2 ? PAPER.cream : "#F4C9B4", rgba(PAPER.ink, 0.22), 0.007);
    for (const x of [-0.52, 0.52]) { cut(c, box(c, x - 0.022, 0, x + 0.022, 0.13), PAPER.violet); c.fillStyle = "#FFE29A"; c.beginPath(); c.arc(x, 0.165, 0.034, 0, TAU); c.fill(); }
    grain(c, 1.2, 0.22, 59);
  }

  // the shapes nobody has decided yet: white paper, dotted pencil. They suggest no particular kind of place
  const blank = (outline, marks) => (c) => {
    cut(c, () => outline(c), "#FFFDF6", "#FFFFFF", 0.02);
    c.save(); c.setLineDash([0.028, 0.024]); c.strokeStyle = rgba("#3F55AE", 0.85); c.lineWidth = 0.01; outline(c); c.stroke();
    for (const mark of marks) { c.beginPath(); mark(c); c.stroke(); }
    c.restore(); grain(c, 1.2, 1.2, 67);
  };
  const paintArchway = blank((c) => { c.beginPath(); c.moveTo(-0.34, 0.01); c.lineTo(-0.34, 0.4); c.arc(0, 0.4, 0.34, Math.PI, 0, true); c.lineTo(0.34, 0.01); c.lineTo(0.18, 0.01); c.lineTo(0.18, 0.4); c.arc(0, 0.4, 0.18, 0, Math.PI, false); c.lineTo(-0.18, 0.01); c.closePath(); }, [(c) => c.arc(0, 0.4, 0.26, 0, Math.PI), (c) => { c.moveTo(-0.26, 0.04); c.lineTo(-0.26, 0.4); }, (c) => { c.moveTo(0.26, 0.04); c.lineTo(0.26, 0.4); }]);
  const paintShelter = blank((c) => { c.beginPath(); c.moveTo(-0.34, 0.01); c.lineTo(-0.28, 0.01); c.lineTo(-0.27, 0.44); c.lineTo(-0.03, 0.44); c.lineTo(-0.03, 0.01); c.lineTo(0.03, 0.01); c.lineTo(0.03, 0.44); c.lineTo(0.27, 0.44); c.lineTo(0.28, 0.01); c.lineTo(0.34, 0.01); c.lineTo(0.33, 0.44); c.lineTo(0.44, 0.44); c.quadraticCurveTo(0.2, 0.52, 0, 0.74); c.quadraticCurveTo(-0.2, 0.52, -0.44, 0.44); c.lineTo(-0.33, 0.44); c.closePath(); }, [(c) => { c.moveTo(-0.28, 0.49); c.quadraticCurveTo(0, 0.56, 0.28, 0.49); }, (c) => { c.moveTo(0, 0.72); c.lineTo(0, 0.5); }]);

  // swing a card up from the page and draw it. `k` runs from lying flat (0) to as far up as it goes (1)
  function stand(c, item, k) {
    if (k <= 0) return;
    const rise = swung(k), tilt = ((88 * (1 - rise) + item.lean * rise) * Math.PI) / 180, tall = item.h * (0.55 + 0.45 * clamp(k * 1.4));
    const y = lie(item.x);
    const bl = to(item.x - item.w / 2, y, item.z), br = to(item.x + item.w / 2, y, item.z), top = to(item.x - item.w / 2, y + tall * Math.cos(tilt), item.z - tall * Math.sin(tilt));
    const place = (img, a, b, d, alpha) => {
      c.save(); c.globalAlpha = alpha;
      const { dpr } = S;
      c.setTransform((dpr * (b[0] - a[0])) / img.width, (dpr * (b[1] - a[1])) / img.width, (dpr * (a[0] - d[0])) / img.height, (dpr * (a[1] - d[1])) / img.height, dpr * d[0], dpr * d[1]);
      c.drawImage(img, 0, 0); c.restore();
    };
    // its shadow lies on the page, thrown back and to the right of the low light
    place(item.shadow, bl, br, onPage(item.x - item.w / 2 + tall * 0.24 * rise, Math.max(BACK, item.z - tall * 0.34 * rise)), clamp(k * 2));
    place(item.el, bl, br, top, clamp(k * 3));
  }

  // ---- the pencil, and the line it is drawing ----
  function pencil(c, t) {
    const { u } = S, draw = span(t, 0.62, 0.92);
    const path = run(40).map((k) => { const x = 0.26 + k * 0.88, z = 0.62 - Math.sin(k * 3.4) * 0.15 - k * 0.14; return [x, z]; });
    const upto = Math.max(1, Math.round(draw * 40));
    c.save(); c.strokeStyle = "#3550BE"; c.lineCap = "round"; c.lineWidth = Math.max(1.2, u * 0.014); c.setLineDash([u * 0.05, u * 0.035]); trace(c, path.slice(0, upto + 1)); c.restore();
    const tip = onPage(...path[upto]), end = to(path[upto][0] + 0.74, lie(path[upto][0] + 0.74) + 0.16, path[upto][1] + 0.06);
    const dx = end[0] - tip[0], dy = end[1] - tip[1], len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len, w = u * 0.058;
    const at = (d, side) => [tip[0] + ux * d - uy * side, tip[1] + uy * d + ux * side];
    c.fillStyle = rgba("#3C2458", 0.25); poly(c, [at(0, 2), at(len * 0.2, -w * 0.2), at(len, -w * 0.2), at(len, w * 2.1), at(len * 0.2, w * 2.1)]); c.fill();
    poly(c, [tip, at(len * 0.2, w), at(len * 0.2, -w)]); c.fillStyle = "#F6D2A8"; c.fill();
    poly(c, [tip, at(len * 0.07, w * 0.36), at(len * 0.07, -w * 0.36)]); c.fillStyle = PAPER.ink; c.fill();
    poly(c, [at(len * 0.2, w), at(len * 0.9, w), at(len * 0.9, -w), at(len * 0.2, -w)]); c.fillStyle = PAPER.coral; c.fill();
    poly(c, [at(len * 0.2, -w * 0.15), at(len * 0.9, -w * 0.15), at(len * 0.9, -w), at(len * 0.2, -w)]); c.fillStyle = "#FFB08C"; c.fill();
    poly(c, [at(len * 0.9, w), at(len, w), at(len, -w), at(len * 0.9, -w)]); c.fillStyle = PAPER.gold; c.fill();
    const on = span(t, 0.62, 0.74);
    glow(c, tip[0], tip[1], u * 0.24, "#FFF0C2", 0.95 * on); star(c, tip[0], tip[1], u * 0.12 * on, "#FFFFFF", on);
  }

  // ---- threads from what is known to what is not yet, strung with small lights ----
  function thread(c, a, b, sag, t, from) {
    const k = span(t, from, from + 0.22); if (!k) return;
    const p = to(...a), q = to(...b), mid = [(p[0] + q[0]) / 2, Math.min(p[1], q[1]) - sag * S.u];
    const at = (s) => [0, 1].map((j) => (1 - s) ** 2 * p[j] + 2 * (1 - s) * s * mid[j] + s * s * q[j]);
    c.strokeStyle = rgba("#FFF1D0", 0.75); c.lineWidth = 1.1; c.beginPath(); run(40).forEach((s, i) => { const v = at(s * k); i ? c.lineTo(...v) : c.moveTo(...v); }); c.stroke();
    for (let i = 1; i < 8; i++) { if (i / 8 > k) break; const v = at(i / 8); glow(c, v[0], v[1], S.u * 0.05, "#FFE2A0", 0.9); c.fillStyle = "#FFFBEB"; c.beginPath(); c.arc(v[0], v[1], Math.max(1.2, S.u * 0.011), 0, TAU); c.fill(); }
  }

  // ---- loose leaves rising from the unwritten page; the last is a postcard ----
  function leaves(c, t) {
    const { u, W, top } = S, from = to(1.05, 0.5, -0.3), end = [Math.min(W - u * 0.34, S.cx + u * 1.78), Math.max(top + u * 0.26, S.cy - u * 2.05)];
    const via = [S.cx + u * 0.55, Math.max(top + u * 0.1, S.cy - u * 1.75)];
    const reach = smooth((t - 0.66) / 0.32), r = rng(515);
    for (let i = 0; i < 7; i++) {
      const k = (i + 1) / 7; if (k > reach + 0.001) break;
      const x = (1 - k) ** 2 * from[0] + 2 * (1 - k) * k * via[0] + k * k * end[0], y = (1 - k) ** 2 * from[1] + 2 * (1 - k) * k * via[1] + k * k * end[1];
      const last = i === 6, w = u * (last ? 0.46 : 0.1 + 0.08 * k) * (0.9 + r() * 0.2), h = w * (last ? 0.68 : 0.72);
      c.save(); c.translate(x, y); c.rotate(last ? -0.14 : (r() - 0.5) * 1.1); c.globalAlpha = clamp((reach - k + 0.12) * 8);
      glow(c, 0, 0, w, "#FFE9C0", 0.45);
      c.fillStyle = rgba("#3C2458", 0.2); c.fillRect(-w / 2 + 3, -h / 2 + 4, w, h);
      c.fillStyle = "#FFF9EC"; c.fillRect(-w / 2, -h / 2, w, h);
      c.strokeStyle = rgba("#3550BE", 0.5); c.lineWidth = Math.max(0.7, u * 0.006);
      if (last) {   // a postcard: a stamp, a dividing line, and room to write
        c.fillStyle = PAPER.coral; c.fillRect(w * 0.22, -h * 0.34, w * 0.18, h * 0.34); c.fillStyle = PAPER.gold; c.beginPath(); c.arc(w * 0.31, -h * 0.15, w * 0.045, 0, TAU); c.fill();
        c.beginPath(); c.moveTo(w * 0.05, -h * 0.3); c.lineTo(w * 0.05, h * 0.32); for (const ly of [-0.18, 0, 0.18]) { c.moveTo(-w * 0.38, h * ly); c.lineTo(-w * 0.05, h * ly); } c.moveTo(w * 0.13, h * 0.18); c.lineTo(w * 0.4, h * 0.18); c.stroke();
      } else { c.beginPath(); for (const ly of [-0.2, 0.02, 0.24]) { c.moveTo(-w * 0.32, h * ly); c.lineTo(w * 0.3, h * ly); } c.stroke(); }
      c.restore(); c.globalAlpha = 1;
    }
  }

  function layout() {
    still = document.createElement("canvas"); still.width = Math.round(S.W * S.dpr); still.height = Math.round(S.H * S.dpr);
    const c = still.getContext("2d"); c.scale(S.dpr, S.dpr); paintBook(c);
    // in order from the back of the book to the front
    const near = S.wide ? 1 : 0.9;   // on a phone the outer pieces come in a little, so less of them leaves the picture
    cards = [
      card({ x: -1.62 * near, z: -0.58, w: 0.96, h: 0.84, paint: paintArcade(1, false), from: 0.2, lean: 4 }),
      card({ x: -0.24, z: -0.62, w: 0.96, h: 0.8, paint: paintArcade(0.5, false), from: 0.26, lean: 4 }),
      card({ x: -0.9, z: -0.44, w: 1.6, h: 1.86, paint: paintHall, from: 0.08, lean: 3 }),
      card({ x: 0.64, z: -0.42, w: 0.76, h: 0.8, paint: paintArchway, from: 0.48, lean: 12 }),
      card({ x: 1.5 * near, z: -0.3, w: 0.94, h: 0.8, paint: paintShelter, from: 0.56, lean: 34 }),
      card({ x: -0.9, z: -0.12, w: 1.16, h: 0.22, paint: paintSteps, from: 0.36, lean: 12 }),
      card({ x: -1.72 * near, z: 0.34, w: 1.02, h: 1.08, size: 0.82, paint: paintTree, from: 0.32, lean: 8 }),
    ];
  }

  function draw(c, t) {
    const { dpr } = S;
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(still, 0, 0);
    // light behind the hall, which shows through its open doorway
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const [lx, ly] = to(-0.9, 0.45, -0.5), lit = span(t, 0.2, 0.7);
    glow(c, lx, ly, S.u * 0.55, "#FFF3D2", 0.95 * lit); glow(c, lx, ly, S.u * 1.2, "#FFD59A", 0.4 * lit);
    for (const item of cards) { c.setTransform(dpr, 0, 0, dpr, 0, 0); stand(c, item, (t - item.from) / 0.34); }
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    pencil(c, t);
    thread(c, [-0.9, 1.84, -0.53], [0.76, 0.86, -0.46], 0.38, t, 0.6);
    thread(c, [-0.9, 1.84, -0.53], [-1.68 * (S.wide ? 1 : 0.9), 0.98, 0.26], 0.2, t, 0.66);
    thread(c, [0.76, 0.86, -0.46], [1.5 * (S.wide ? 1 : 0.9), 0.72, -0.56], 0.22, t, 0.74);
    leaves(c, t);
  }

  // the ground the book covers, so no meadow flower is painted over it
  const covers = (x, y) => {
    const a = to(-HALF - 0.1, -0.15, FRONT + 0.14), b = to(HALF + 0.1, -0.15, FRONT + 0.14);
    return x > a[0] - S.u * 0.12 && x < b[0] + S.u * 0.12 && y < a[1] + S.u * 0.12;
  };

  return { layout, draw, covers, to, nearEdge: () => to(0, -0.19, FRONT + 0.13)[1] };
}
