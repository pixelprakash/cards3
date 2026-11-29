// The visual world, drawn in code as SVG: open skies, rolling flower meadows, soft rounded forms.
// Every topic is its own place (spec 5.2: one colour pair and one large motif per topic; moving on must feel like a
// different room). The art is plain strings, so the same code draws the screens, the postcard sky, the share picture
// and the page that search engines read. Nothing here ever contains anything the participant typed.
//
// Canvas: 800 x 800. The motif stands on the ground around (400, 545), inside x 200..600 and y 300..560, so it stays in
// view both in a wide, short band on a phone and in a tall panel on a desktop.

// ---------- palettes: sky (top, middle, horizon), three hills (far to near), flower colours ----------
export const PAL = {
  launch: { sky: ["#14307D", "#2C5BD1", "#82ADF2"], horizon: "#FFD9BC", hills: ["#B9A8E6", "#F2A7B4", "#8FD3B0"], near: ["#7CC66B", "#2F8A55"], flowers: ["#FFFFFF", "#FFC4D6", "#FFE27A"] },
  start:  { sky: ["#2A52C9", "#6C9DF5", "#CFE2FF"], horizon: "#FFE7CC", hills: ["#A9D8C2", "#86C98A", "#58AE5C"], near: ["#7AC25A", "#2C7A43"], flowers: ["#FFFFFF", "#FFD1DF", "#FFE27A"] },
  consent:{ sky: ["#47709E", "#8FB4D8", "#DCEAF3"], horizon: "#F4F1EA", hills: ["#BFD3D6", "#9FC0B2", "#7BA791"], near: ["#8DB98F", "#4C7F63"], flowers: ["#FFFFFF", "#E8E1FF"] },
  horizon:{ sky: ["#1D3FA8", "#4F86EE", "#BFD8FF"], horizon: "#FFE2B8", hills: ["#9FC8E8", "#7DC49A", "#4FA860"], near: ["#76C055", "#276F3E"], flowers: ["#FFFFFF", "#FFE27A", "#FFB7CB"] },
  learner:{ sky: ["#5B3F9E", "#A98FD9", "#F6D6E4"], horizon: "#FFE5C9", hills: ["#CDB3DD", "#E4A9AE", "#B6C98A"], near: ["#93BC6C", "#47784B"], flowers: ["#FFFFFF", "#FFC4D6", "#FFD9A0"] },
  gov:    { sky: ["#7E331C", "#C2603A", "#F2B78A"], horizon: "#FFE9D2", hills: ["#F2B78A", "#DD8658", "#C2603A"], near: ["#B4542F", "#6F2A15"], flowers: ["#FFF1E2", "#FFD28E", "#FFB38A"] },
  mem:    { sky: ["#17334F", "#2F5D7C", "#8DB8D3"], horizon: "#DDEEF7", hills: ["#A9CCE0", "#6F9EBB", "#447490"], near: ["#3F6F8C", "#1D3F57"], flowers: ["#FFFFFF", "#CFEAFB", "#F7E6A6"] },
  people: { sky: ["#2C6390", "#6FAED2", "#CFEBD8"], horizon: "#F2F8DF", hills: ["#B9D6A2", "#86B574", "#5F9460"], near: ["#4F7A55", "#274A31"], flowers: ["#FFFFFF", "#F6F2A2", "#FFD1DF"] },
  org:    { sky: ["#7A4A0C", "#B87A1E", "#EDD49A"], horizon: "#FFF4D6", hills: ["#EDD49A", "#D9A94F", "#B87A1E"], near: ["#A66C18", "#66400A"], flowers: ["#FFF8E1", "#FFE08A", "#FFC9A0"] },
  spaces: { sky: ["#145158", "#2E7F7A", "#93D2C8"], horizon: "#E6F8EF", hills: ["#A9DCD2", "#66B3A8", "#3E948B"], near: ["#2E7F7A", "#154A46"], flowers: ["#FFFFFF", "#FFF0A8", "#D5F7EE"] },
  ped:    { sky: ["#2E1E54", "#6B4E8A", "#C09BC4"], horizon: "#F7DBE2", hills: ["#E6BCCB", "#B18BB4", "#84639F"], near: ["#6B4E8A", "#392458"], flowers: ["#FFFFFF", "#FFD3E2", "#FFE9A8"] },
  dis:    { sky: ["#21245F", "#4A4F9C", "#9EA2DD"], horizon: "#EAE2FA", hills: ["#CBBDEB", "#968FD0", "#6A6BB6"], near: ["#5A5FA8", "#2E316C"], flowers: ["#FFFFFF", "#E1D6FF", "#FFE3A3"] },
  show:   { sky: ["#661C2E", "#A23D52", "#DE8E92"], horizon: "#FFE6DE", hills: ["#F2BCB2", "#D3808A", "#B4576A"], near: ["#A23D52", "#5C1C2C"], flowers: ["#FFF3EF", "#FFD0C4", "#FFE3A0"] },
  work:   { sky: ["#394416", "#6E7A2E", "#B7BE62"], horizon: "#F8F5CC", hills: ["#DCD47E", "#ADAF4C", "#848F37"], near: ["#6E7A2E", "#3C4415"], flowers: ["#FFFDE0", "#FFE877", "#FFD0B0"] },
  tech:   { sky: ["#0B1334", "#1D2B5C", "#40548F"], horizon: "#C99E63", hills: ["#55669E", "#37477C", "#26345F"], near: ["#202C55", "#0E1530"], flowers: ["#F3C66B", "#FFE7B5", "#9FB6FF"] },
  time:   { sky: ["#653713", "#9A5F24", "#DDAA6A"], horizon: "#FFEBC9", hills: ["#F4D9A8", "#D3A263", "#B07C3E"], near: ["#9A5F24", "#5A340F"], flowers: ["#FFF6E4", "#FFD98F", "#FFC2A0"] },
  else:   { sky: ["#46505C", "#7B8894", "#C3CCD3"], horizon: "#F5F0E7", hills: ["#D9CFC2", "#B3A99B", "#918A7E"], near: ["#7D776C", "#4A463F"], flowers: ["#FFFFFF", "#EFE7D8"] },
  act:    { sky: ["#562C15", "#8A4F2E", "#CF9468"], horizon: "#FCE9D0", hills: ["#E8C9A0", "#C4926A", "#A5714A"], near: ["#8A4F2E", "#4E2813"], flowers: ["#FFF5E8", "#FFD8A3", "#FFC3B0"] },
  life:   { sky: ["#1F46AE", "#5C8FEA", "#C3DBFF"], horizon: "#FFD9C9", hills: ["#B9D6A2", "#82BC83", "#54A06C"], near: ["#4F9A5F", "#1F5C3B"], flowers: ["#FFFFFF", "#FFC4D6", "#FFE27A"] },
  dusk:   { sky: ["#161948", "#3F3A86", "#8D6FB0"], horizon: "#F6B9A2", hills: ["#8F85BC", "#5E5A93", "#3E3F6E"], near: ["#2F3260", "#141736"], flowers: ["#FFE7A8", "#F7C6E0"] },
  mist:   { sky: ["#6D7C88", "#9FAEB8", "#CCD5DB"], horizon: "#ECEEEF", hills: ["#C4CDD2", "#AAB6BD", "#929FA7"], near: ["#86949C", "#68767F"], flowers: ["#F2F4F5"] },
};

// ---------- small tools ----------
const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const n = (v) => Math.round(v * 10) / 10;
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const mix = (a, b, t) => "#" + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * t).toString(16).padStart(2, "0")).join("");
const light = (c, t = 0.35) => mix(c, "#FFFFFF", t);
const dark = (c, t = 0.3) => mix(c, "#0B1020", t);

// A drawing context collects the gradients one scene needs; every id is prefixed so many scenes can share one page.
function pen(prefix) {
  const defs = []; let k = 0;
  const seen = new Map();
  const stopsOf = (stops) => stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}"${a === 1 ? "" : ` stop-opacity="${a}"`}/>`).join("");
  const once = (kind, attrs, body) => {
    const key = kind + attrs + body;
    if (!seen.has(key)) { const id = `${prefix}${k++}`; seen.set(key, `url(#${id})`); defs.push(`<${kind} id="${id}"${attrs}>${body}</${kind}>`); }
    return seen.get(key);
  };
  const grad = (stops, { x1 = 0, y1 = 0, x2 = 0, y2 = 1 } = {}) => once("linearGradient", ` x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"`, stopsOf(stops));
  const radial = (stops, { cx = 0.5, cy = 0.5, r = 0.5 } = {}) => once("radialGradient", ` cx="${cx}" cy="${cy}" r="${r}"`, stopsOf(stops));
  return { defs, grad, radial, ball: (c) => grad([[0, light(c, 0.22)], [0.55, c], [1, dark(c, 0.2)]], { x1: 0.15, y1: 0, x2: 0.8, y2: 1 }), soft: (c) => grad([[0, light(c, 0.18)], [1, dark(c, 0.14)]], { x1: 0, y1: 0, x2: 0.6, y2: 1 }) };
}

const sky = (p, c) => `<rect width="800" height="800" fill="${p.grad([[0, c.sky[0]], [0.3, mix(c.sky[0], c.sky[1], 0.75)], [0.46, c.sky[1]], [0.58, c.sky[2]], [0.68, c.horizon], [1, c.horizon]])}"/>`;
const glow = (p, x, y, r, color, a = 0.9) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${p.radial([[0, color, a], [0.4, color, a * 0.34], [0.72, color, a * 0.09], [1, color, 0]])}"/>`;
// broad washes of colour in the air, so a sky is never a plain ramp
const wash = (p, x, y, rx, ry, color, a) => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${p.radial([[0, color, n(a * 10) / 10], [0.6, color, n(a * 4) / 10], [1, color, 0]])}"/>`;
const sun = (p, x, y, r, color = "#FFD27A") => `${glow(p, x, y, r * 5, color, 0.68)}<circle class="sun" cx="${n(x)}" cy="${n(y)}" r="${r}" fill="${p.radial([[0, "#FFF9E6"], [0.62, mix("#FFF0C4", color, 0.5)], [1, mix(color, "#FF9461", 0.4)]], { cx: 0.42, cy: 0.38, r: 0.66 })}"/>`;
const moon = (p, x, y, r) => `${glow(p, x, y, r * 4, "#BFD0FF", 0.4)}<path class="sun" d="M${x} ${y - r}A${r} ${r} 0 1 1 ${x - r * 0.9} ${y + r * 0.44}A${r * 0.82} ${r * 0.82} 0 1 0 ${x} ${y - r}Z" fill="#F4EFD8"/>`;

// A painted cumulus: one outline of uneven rounded lobes over a nearly flat base, shaded from a lit crown to a cool
// underside, with a few soft passes of light. The seed gives every cloud its own shape.
function cloud(p, x, y, s, tint = "#C9D8FF", opacity = 0.96) {
  const r = rng(Math.round(x * 7 + y * 13 + s * 1000));
  const lobes = 5 + Math.floor(r() * 3), left = -104, right = 104;
  let d = `M${left} 28`, px = left, py = 28;
  const tops = [];
  for (let i = 1; i <= lobes; i++) {
    const t = i / lobes, nx = left + (right - left) * t + (i < lobes ? (r() - 0.5) * 20 : 0);
    const arch = Math.sin(Math.PI * Math.min(0.96, Math.max(0.04, t - 0.5 / lobes)));
    const ny = i === lobes ? 28 : 26 - arch * (30 + r() * 30);
    const lift = 14 + arch * (26 + r() * 26);
    d += `C${n(px - 4)} ${n(py - lift)} ${n(nx + 4)} ${n(ny - lift)} ${n(nx)} ${n(ny)}`;
    tops.push([(px + nx) / 2, Math.min(py, ny) - lift * 0.55, (nx - px) * 0.72]);
    px = nx; py = ny;
  }
  d += `C70 44 30 40 0 43S-80 46 ${left} 28Z`;
  const body = p.grad([[0, "#FFFFFF"], [0.5, mix("#FFFFFF", tint, 0.28)], [1, tint]]);
  const shine = p.radial([[0, "#FFFFFF", 0.85], [1, "#FFFFFF", 0]], { cx: 0.46, cy: 0.38, r: 0.55 });
  const lit = tops.map(([cx, cy, w]) => `<ellipse cx="${n(cx)}" cy="${n(cy + 8)}" rx="${n(Math.max(12, w * 0.62))}" ry="${n(Math.max(10, w * 0.46))}" fill="${shine}"/>`).join("");
  return `<g class="cld"><g transform="translate(${n(x)} ${n(y)}) scale(${s})" opacity="${opacity}"><ellipse cy="34" rx="128" ry="22" fill="${p.radial([[0, tint, 0.55], [1, tint, 0]])}"/><path d="${d}" fill="${body}"/>${lit}</g></g>`;
}
// thin high cloud: long soft strokes
const wisps = (p, seed, yTop, color, a = 0.34) => { const r = rng(seed); let out = ""; for (let i = 0; i < 5; i++) out += wash(p, r() * 800, yTop + r() * 150, 70 + r() * 150, 3 + r() * 7, color, a + r() * 0.2); return out; };
const stars = (seed, count, yMax, color = "#FFFFFF") => { const r = rng(seed); const d = ["", ""]; for (let i = 0; i < count; i++) { const x = r() * 800, y = r() * yMax; d[i % 2] += `M${n(x)} ${n(y)}h.1`; } return `<path d="${d[0]}" stroke="${color}" stroke-width="2.4" stroke-linecap="round" opacity=".75"/><path d="${d[1]}" stroke="${color}" stroke-width="1.3" stroke-linecap="round" opacity=".5"/>`; };
const sparkle = (x, y, s, color = "#FFFFFF", o = 0.95) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0-12C1.6-3.6 3.6-1.6 12 0 3.6 1.6 1.6 3.6 0 12-1.6 3.6-3.6 1.6-12 0-3.6-1.6-1.6-3.6 0-12Z" fill="${color}" opacity="${o}"/>`;

const hill = (p, d, top, bottom) => `<path d="${d}" fill="${p.grad([[0, light(top, 0.2)], [0.09, top], [0.5, mix(top, bottom, 0.55)], [1, bottom]])}"/>`;
// a smooth ridge across the picture: its own for every seed
function ridge(r, base, swing, parts = 4) {
  const pts = []; for (let i = 0; i <= parts; i++) pts.push([-20 + (840 * i) / parts, base + (r() - 0.5) * swing * 2]);
  let d = `M${n(pts[0][0])} ${n(pts[0][1])}`;
  for (let i = 0; i < parts; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], h = (x1 - x0) * 0.46; d += `C${n(x0 + h)} ${n(y0)} ${n(x1 - h)} ${n(y1)} ${n(x1)} ${n(y1)}`; }
  return `${d}V810H-20Z`;
}
// flowers scattered on the near ground: larger towards the viewer, so the meadow has depth.
// All flowers of one colour are one path, so a whole meadow is only a handful of elements (quick on a phone).
const dot = (x, y, r) => { const d = n(r * 2), a = n(r); return `M${Math.round((x - r) * 2) / 2} ${Math.round(y * 2) / 2}a${a} ${a} 0 1 0 ${d} 0 ${a} ${a} 0 1 0-${d} 0`; };
const TURNS = [0, 1, 2, 3, 4].map((k) => [Math.cos((k * 2 * Math.PI) / 5), Math.sin((k * 2 * Math.PI) / 5)]);
function meadow(p, c, seed, { count = 120, top = 600, bottom = 800 } = {}) {
  const r = rng(seed); const petals = {}; let hearts = "", pale = "", deep = "";
  const tuft = (x, y, h) => { let out = ""; for (let k = -2; k <= 2; k++) { const lean = k * h * 0.24 + (r() - 0.5) * 5; out += `M${n(x + k * 2.2)} ${n(y)}q${n(lean * 0.3)} ${n(-h * 0.66)} ${n(lean)} ${n(-h * (1 - Math.abs(k) * 0.14))}`; } return out; };
  for (let i = 0; i < 46; i++) { const t = Math.pow(r(), 0.8), y = top + 22 + t * (bottom - top - 14), x = r() * 820 - 10, h = 7 + t * 26; if (i % 2) pale += tuft(x, y, h); else deep += tuft(x, y, h); }
  const drifts = Array.from({ length: 13 }, () => { const t = Math.pow(r(), 0.75); return { x: r() * 840 - 20, y: top + 22 + t * (bottom - top - 22), spread: 18 + t * 78, col: c.flowers[Math.floor(r() * c.flowers.length)] }; });
  for (let i = 0; i < count; i++) {
    const g = drifts[Math.floor(r() * drifts.length)], lone = r() < 0.16;
    const x = lone ? r() * 800 : g.x + (r() + r() - 1) * g.spread * 1.5, y = Math.min(bottom, Math.max(top + 14, lone ? top + 18 + r() * (bottom - top - 18) : g.y + (r() + r() - 1) * g.spread * 0.34));
    const t = (y - top) / (bottom - top), s = 1.1 + t * t * 5.6 + r() * 0.8, col = r() < 0.8 ? g.col : c.flowers[Math.floor(r() * c.flowers.length)];
    if (s > 3.6) { petals[col] = (petals[col] || "") + TURNS.map(([cx, cy]) => dot(x + cx * s * 0.6, y + cy * s * 0.42, s * 0.46)).join(""); hearts += dot(x, y, s * 0.34); }
    else petals[col] = (petals[col] || "") + dot(x, y, s * 0.55);
  }
  const blades = (d, color, o) => `<path d="${d}" stroke="${color}" stroke-width="1.5" fill="none" stroke-linecap="round" opacity="${o}"/>`;
  return `${blades(deep, dark(c.near[1], 0.2), 0.6)}${blades(pale, mix(c.near[0], "#FFFFFF", 0.3), 0.7)}${Object.entries(petals).map(([col, d]) => `<path d="${d}" fill="${col}" opacity=".94"/>`).join("")}<path d="${hearts}" fill="#F2AE2E"/>`;
}
// a leafy crown: overlapping matte clumps, then small dabs of lighter and darker leaf
function foliage(p, clumps, color, seed) {
  const r = rng(seed); let hi = "", lo = "";
  for (const [cx, cy, rad] of clumps) for (let i = 0; i < 16; i++) { const a = r() * Math.PI * 2, k = Math.sqrt(r()) * rad * 0.92, x = cx + Math.cos(a) * k, y = cy + Math.sin(a) * k; const upper = y < cy - rad * 0.1; (upper ? (hi += dot(x, y, 1.6 + r() * 2.6)) : (lo += dot(x, y, 1.6 + r() * 2.8))); }
  return `${clumps.map(([cx, cy, rad]) => `<circle cx="${cx}" cy="${cy}" r="${rad}" fill="${p.ball(color)}"/>`).join("")}<path d="${lo}" fill="${dark(color, 0.22)}" opacity=".5"/><path d="${hi}" fill="${light(color, 0.3)}" opacity=".62"/>`;
}
const bush = (p, x, y, s, color = "#2F8A55") => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="12" rx="56" ry="9" fill="#0B1020" opacity=".2"/>${foliage(p, [[-30, -2, 18], [-12, -18, 22], [12, -24, 24], [32, -6, 17], [6, -4, 22], [-12, 0, 18], [24, 2, 14], [-38, 5, 11], [44, 4, 10]], color, Math.round(x + y))}</g>`;
const shadow = (x, y, rx, ry = rx * 0.17, o = 0.22) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#0B1020" opacity="${o}"/>`;
// a small rounded person: a head and a soft body
const person = (p, x, y, s, color) => `<g transform="translate(${x} ${y}) scale(${s})">${shadow(0, 2, 17, 5)}<path d="M-14 0C-13-26-9-40 0-40S13-26 14 0Q0 5-14 0Z" fill="${p.soft(color)}"/><circle cy="-52" r="12" fill="${p.ball(color)}"/></g>`;
const tree = (p, x, y, s, crown, trunk = "#6B4226") => `<g transform="translate(${x} ${y}) scale(${s})">${shadow(0, 2, 56, 10)}<path d="M-9 1C-4-30-5-62-2-98H3C5-62 5-30 10 1ZM-1-62C-12-80-22-88-30-100L-26-102C-16-92-8-86 1-74ZM2-72C12-88 20-94 30-104L33-101C24-90 14-80 3-60Z" fill="${p.soft(trunk)}"/>${foliage(p, [[-46, -106, 28], [-30, -134, 30], [0, -158, 36], [32, -138, 31], [48, -108, 27], [18, -112, 32], [-18, -108, 33], [2, -132, 30], [-52, -128, 18], [54, -130, 17], [-18, -162, 20], [22, -166, 19]], crown, Math.round(x * 3 + y))}</g>`;
const block = (p, x, y, w, h, color, r = 8) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${p.soft(color)}"/><rect x="${x + 4}" y="${y + 3}" width="${w - 8}" height="5" rx="2.5" fill="#FFFFFF" opacity=".4"/>`;
const house = (p, x, y, s, wall, roof) => `<g transform="translate(${x} ${y}) scale(${s})">${shadow(0, 2, 62, 10)}<rect x="-46" y="-72" width="92" height="72" rx="6" fill="${p.soft(wall)}"/><path d="M-60-68L0-122 60-68Z" fill="${p.soft(roof)}"/><rect x="-13" y="-40" width="26" height="40" rx="12" fill="${dark(roof, 0.2)}"/><rect x="18" y="-58" width="18" height="18" rx="4" fill="#FFE7A3"/><rect x="-36" y="-58" width="18" height="18" rx="4" fill="#FFE7A3"/></g>`;

// ---------- motifs: drawn on the ground at (0, 0), about 300 wide ----------
export const MOTIFS = {
  // Governance: a round table with people
  gov: (p, c) => {
    const col = ["#7E331C", "#FFE3C8", "#9C4426", "#F8CBA0", "#5F2413", "#FFF1E4"];
    const at = [[-124, -34], [-62, -70], [18, -78], [96, -62], [132, -18], [-104, 12]];
    const back = at.slice(0, 4).map(([x, y], i) => person(p, x, y, 1.05, col[i])).join("");
    const front = [[132, -2, 4], [-118, 18, 5], [-34, 46, 1], [58, 44, 3]].map(([x, y, i]) => person(p, x, y, 1.18, col[i])).join("");
    return `${shadow(0, 8, 142, 28)}${back}<ellipse cy="-18" rx="112" ry="40" fill="${p.soft("#8E3F24")}"/><rect x="-14" y="-18" width="28" height="30" fill="${dark("#8E3F24", 0.2)}"/><ellipse cy="-27" rx="112" ry="39" fill="${p.radial([[0, "#FFE0C2"], [1, "#E9925F"]], { cx: 0.4, cy: 0.35, r: 0.75 })}"/>${sparkle(0, -30, 1.3, "#FFF6E8")}${front}`;
  },
  // Membership: an open doorway, light coming through
  mem: (p) => `${glow(p, 0, -110, 190, "#FFF0B8", 0.7)}${shadow(0, 6, 120, 20)}<path d="M-92 0V-150C-92-206-50-244 0-244S92-206 92-150V0H66V-150C66-190 36-218 0-218S-66-190-66-150V0Z" fill="${p.soft("#2F5D7C")}"/><path d="M-66 0V-150C-66-190-36-218 0-218S66-190 66-150V0Z" fill="${p.grad([[0, "#FFF9DE"], [1, "#FFD77C"]])}"/><path d="M-66 0L-20-14V-196C-48-186-66-170-66-150Z" fill="${p.soft("#A9CCE0")}"/><circle cx="-30" cy="-98" r="4" fill="#2F5D7C"/><path d="M-60 2L-150 120H150L60 2Z" fill="#FFF3C4" opacity=".42"/>${person(p, 18, -4, 1.1, "#244A64")}${sparkle(-128, -190, 1.1, "#FFF6CF")}${sparkle(126, -148, 0.8, "#FFF6CF")}`,
  // Educators and roles: a tree with people under it
  people: (p) => `${tree(p, 0, -6, 1.55, "#5E9460")}${person(p, -96, 8, 1.1, "#274A31")}${person(p, -46, 26, 1.22, "#E9F2D9")}${person(p, 52, 24, 1.16, "#B9D6A2")}${person(p, 102, 4, 1.05, "#33603D")}`,
  // Learning organisation: steps of rounded blocks
  org: (p) => `${shadow(10, 6, 160, 24)}${block(p, -150, -54, 62, 56, "#EDD49A")}${block(p, -86, -96, 62, 98, "#D9A94F")}${block(p, -22, -140, 62, 142, "#EDD49A")}${block(p, 42, -186, 62, 188, "#B87A1E")}${block(p, 106, -236, 54, 238, "#F6E2B0")}${person(p, -55, -96, 0.95, "#6B430B")}${sparkle(134, -268, 1.4, "#FFF3C9")}`,
  // Learning spaces: a house, a workshop and a tree
  spaces: (p) => `${tree(p, 112, -4, 1.12, "#3E948B")}${house(p, -84, -2, 1.18, "#E4F7EF", "#2E7F7A")}<g transform="translate(28 0)">${shadow(0, 2, 56, 9)}<path d="M-42 0V-86L-14-106V-86L14-106V-86L42-106V0Z" fill="${p.soft("#A9DCD2")}"/><rect x="-26" y="-46" width="52" height="46" rx="5" fill="#145158"/><rect x="-20" y="-72" width="14" height="14" rx="3" fill="#FFE7A3"/><rect x="6" y="-72" width="14" height="14" rx="3" fill="#FFE7A3"/></g>`,
  // Pedagogy: a lamp over an open book
  ped: (p) => `${glow(p, 0, -172, 170, "#FFE0A6", 0.8)}${shadow(0, 10, 160, 24)}<path d="M0-34C-44-66-104-66-158-44V6C-104-16-44-14 0 14Z" fill="${p.grad([[0, "#FFFDF8"], [1, "#E6BCCB"]])}"/><path d="M0-34C44-66 104-66 158-44V6C104-16 44-14 0 14Z" fill="${p.grad([[0, "#FFF8EE"], [1, "#D8A9BE"]])}"/><path d="M0-34V14" stroke="#6B4E8A" stroke-width="3"/>${[-50, -36, -22].map((y, i) => `<path d="M-134 ${y + 14}C-98 ${y - 2} -58 ${y - 2} -20 ${y + 16}M20 ${y + 16}C58 ${y - 2} 98 ${y - 2} 134 ${y + 14}" stroke="#9C7AA8" stroke-width="2.4" fill="none" opacity="${0.55 - i * 0.1}"/>`).join("")}<rect x="-4" y="-170" width="8" height="128" rx="4" fill="${p.soft("#3D2A66")}"/><circle cy="-190" r="34" fill="${p.radial([[0, "#FFFFF2"], [0.6, "#FFDF93"], [1, "#F2A95C"]])}"/>${sparkle(-72, -214, 1, "#FFF1CE")}${sparkle(78, -176, 0.75, "#FFF1CE")}`,
  // Disciplinarities: three circles that overlap
  dis: (p) => `${glow(p, 0, -170, 210, "#E6DCFF", 0.55)}${shadow(0, 4, 90, 14, 0.18)}<g opacity=".9"><circle cx="-52" cy="-142" r="86" fill="${p.ball("#5A5FA8")}" opacity=".78"/><circle cx="52" cy="-142" r="86" fill="${p.ball("#CBBDEB")}" opacity=".74"/><circle cx="0" cy="-222" r="86" fill="${p.ball("#8F8BD6")}" opacity=".7"/></g>${[-52, 52, 0].map((x, i) => `<circle cx="${x}" cy="${i === 2 ? -222 : -142}" r="86" fill="none" stroke="#FFFFFF" stroke-width="1.8" opacity=".55"/>`).join("")}${sparkle(0, -170, 1.5)}`,
  // Assessment: an easel with a ribbon
  show: (p) => `${shadow(0, 8, 130, 20)}<path d="M-14-236L-92 6M14-236L92 6M0-236V6" stroke="${p.soft("#5C1C2C")}" stroke-width="11" stroke-linecap="round" fill="none"/><path d="M-14-236L-92 6M14-236L92 6M0-236V6" stroke="#6E2436" stroke-width="9" stroke-linecap="round" fill="none"/><rect x="-92" y="-218" width="184" height="136" rx="8" fill="${p.grad([[0, "#FFF8F5"], [1, "#F7D5CC"]])}"/><path d="M-70-130C-40-176-14-96 14-140S58-168 72-146" stroke="#A23D52" stroke-width="7" fill="none" stroke-linecap="round" opacity=".75"/><circle cx="-46" cy="-186" r="13" fill="${p.ball("#F2A35C")}"/><rect x="-104" y="-84" width="208" height="12" rx="6" fill="#6E2436"/><g transform="translate(88 -86)"><path d="M-14 8L-24 62L-8 52L2 66L8 10Z" fill="#8E2F44"/><path d="M0 8L6 64L18 50L32 58L16 4Z" fill="#A23D52"/><circle r="26" fill="${p.ball("#C9566C")}"/><circle r="13" fill="#FFE1A8"/></g>`,
  // Credentials: a scroll tied with a ribbon beside an open folder of work
  cred: (p) => `${shadow(0, 8, 160, 22)}<g transform="translate(-70 -66) rotate(-8)"><rect x="-82" y="-34" width="164" height="68" rx="34" fill="${p.soft("#F2BCB2")}"/><ellipse cx="82" cy="0" rx="14" ry="34" fill="#FFE9E2"/><ellipse cx="82" cy="0" rx="6" ry="16" fill="#D3808A"/><rect x="-12" y="-38" width="26" height="76" rx="6" fill="${p.soft("#A23D52")}"/><path d="M-8 36L-26 84L-8 74L4 90L10 36Z" fill="#8E2F44"/></g><g transform="translate(84 -20)"><path d="M-6-146L-82-126V4L-6-16Z" fill="${p.soft("#FFE6DE")}"/><path d="M-6-146L72-126V4L-6-16Z" fill="${p.soft("#D3808A")}"/>${[-104, -74, -44].map((y) => `<path d="M-68 ${y + 14}L-22 ${y + 2}M10 ${y + 2}L56 ${y + 14}" stroke="#7E2C40" stroke-width="7" stroke-linecap="round" opacity=".55"/>`).join("")}</g>${sparkle(10, -178, 1.2, "#FFE9B8")}`,
  // Learning and work: a water wheel
  work: (p) => { let spokes = "", pads = ""; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; spokes += `M0 -130L${n(Math.cos(a) * 112)} ${n(-130 + Math.sin(a) * 112)}`; pads += `<rect x="-11" y="-136" width="22" height="30" rx="5" transform="translate(0 -130) rotate(${i * 30}) translate(0 130) translate(0 -2)" fill="${p.soft("#848F37")}"/>`; } return `<path d="M-190 4C-110-18-40 24 40 8S150-16 210 2V40H-190Z" fill="${p.grad([[0, "#D8F0F4"], [1, "#6FB4C4"]])}"/>${shadow(0, 6, 110, 16)}<path d="M70 2L96-214H124L150 2Z" fill="${p.soft("#ADAF4C")}"/>${pads}<circle cy="-130" r="112" fill="none" stroke="${p.soft("#566021")}" stroke-width="20"/><circle cy="-130" r="76" fill="none" stroke="#6E7A2E" stroke-width="7"/><path d="${spokes}" stroke="#59631F" stroke-width="8" stroke-linecap="round" fill="none"/><circle cy="-130" r="22" fill="${p.ball("#DCD47E")}"/>${sparkle(-142, -34, 0.9)}${sparkle(-96, 2, 0.6)}`; },
  // Technology and AI: a network of lights over a person
  tech: (p) => { const nodes = [[-150, -170], [-84, -252], [-18, -176], [48, -268], [112, -190], [158, -246], [-66, -108], [74, -112]]; const links = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [0, 6], [6, 2], [2, 7], [7, 4], [1, 3]]; return `${links.map(([a, b]) => `<path d="M${nodes[a]}L${nodes[b]}" stroke="#F3C66B" stroke-width="2.2" opacity=".6"/>`).join("")}${nodes.map(([x, y], i) => `${glow(p, x, y, 34, "#FFD98A", 0.8)}<circle cx="${x}" cy="${y}" r="${i % 3 ? 7 : 10}" fill="#FFF1CC"/>`).join("")}${glow(p, 0, -46, 96, "#F3C66B", 0.45)}${person(p, 0, 6, 1.75, "#AFC0F0")}`; },
  // Time and pathways: a path under three suns
  time: (p) => `<path d="M-34-96C30-76-86-46-20-22S-30 26-130 70H70C10 30 88 4 52-20S-8-62 12-96Z" fill="${p.grad([[0, "#FFF7E4"], [1, "#E7C28B"]])}"/>${sun(p, -122, -178, 22, "#FFD98F")}${sun(p, -4, -238, 30, "#FFC56E")}${sun(p, 126, -184, 20, "#FFB57A")}${person(p, -14, 30, 1.15, "#5A340F")}`,
  // Anything else: a seedling
  else: (p) => `${glow(p, 0, -116, 150, "#FFFFFF", 0.65)}${shadow(0, 14, 116, 20)}<ellipse cy="6" rx="108" ry="30" fill="${p.soft("#8C7B68")}"/><path d="M0 4C-4-50 6-82 0-134" stroke="#5F7A45" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M-2-96C-22-154-92-162-128-132C-104-84-44-74-2-96Z" fill="${p.soft("#8DB86A")}"/><path d="M2-122C14-190 86-210 134-186C118-132 58-108 2-122Z" fill="${p.soft("#A6CC7C")}"/><path d="M-8-98C-44-112-80-120-112-128M8-124C46-148 84-166 118-180" stroke="#EAF6DA" stroke-width="2.6" fill="none" opacity=".8"/>`,
  // S30: six glass jars with tokens. Every jar is the same: no jar looks more important than another.
  jars: (p) => `${shadow(0, 8, 172, 20)}${[0, 1, 2, 3, 4, 5].map((i) => { const x = -162 + i * 65; return `<g transform="translate(${x} 0)"><rect x="-26" y="-128" width="52" height="128" rx="18" fill="${p.grad([[0, "#FFFFFF", 0.7], [1, "#FFE9CF", 0.34]])}" stroke="#FFFFFF" stroke-width="2.4"/><rect x="-18" y="-142" width="36" height="16" rx="5" fill="${p.soft("#C4926A")}"/><rect x="-17" y="-112" width="7" height="84" rx="3.5" fill="#FFFFFF" opacity=".6"/>${[0, 1, 2].map((k) => `<ellipse cx="3" cy="${-14 - k * 17}" rx="17" ry="8.5" fill="${p.ball("#8A4F2E")}"/>`).join("")}</g>`; }).join("")}`,
  // S31: familiar practices as old stone pillars
  pillars: (p) => `${shadow(0, 8, 160, 20)}${block(p, -138, -196, 64, 198, "#A5714A", 12)}${block(p, -32, -132, 64, 134, "#E8C9A0", 12)}<g transform="translate(106 0)">${block(p, -32, -74, 64, 76, "#C4926A", 12)}<ellipse cy="-90" rx="38" ry="17" fill="${p.soft("#E8C9A0")}"/><ellipse cx="6" cy="-124" rx="28" ry="14" fill="${p.soft("#C4926A")}" transform="rotate(-9 6 -124)"/></g>${block(p, -148, -214, 84, 22, "#C4926A", 8)}${sparkle(2, -176, 1.1, "#FFF0D8")}`,
  // S32: first practice, one tree
  tree: (p) => `${glow(p, 0, -170, 190, "#FFE9C6", 0.5)}${tree(p, 0, 0, 1.75, "#A5714A", "#4E2813")}${person(p, -92, 14, 1.15, "#FFF1DF")}`,
  // S33: a seesaw
  seesaw: (p) => `${shadow(0, 8, 160, 20)}<path d="M-46 4L0-86L46 4Z" fill="${p.soft("#6F3D22")}"/><g transform="rotate(-9 0 -88)"><rect x="-178" y="-98" width="356" height="18" rx="9" fill="${p.soft("#C4926A")}"/><circle cx="-134" cy="-132" r="35" fill="${p.ball("#E8C9A0")}"/><circle cx="142" cy="-124" r="27" fill="${p.ball("#8A4F2E")}"/></g>${sparkle(0, -196, 1.2, "#FFF0D8")}`,
  // S35: where the river begins, a spring and the one who starts it
  spring: (p) => `<path d="M-24-92C-4-62-70-40-30-12S-84 44-160 90H40C-14 46 56 26 26-10S6-62 6-92Z" fill="${p.grad([[0, "#E8FBFF"], [1, "#63AEC9"]])}"/>${glow(p, -8, -98, 74, "#DFF7FF", 0.9)}<ellipse cx="-10" cy="-96" rx="38" ry="14" fill="#E8FBFF"/>${[[-62, -104, 24], [38, -102, 28], [8, -122, 20]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${p.ball("#B08566")}"/>`).join("")}${person(p, 104, 8, 1.55, "#5A2E16")}${sparkle(-62, -150, 0.9)}`,
  // Working name: a blank signpost in the meadow, waiting for a name
  sign: (p) => `${shadow(0, 6, 74, 12)}<rect x="-6" y="-170" width="12" height="172" rx="6" fill="${p.soft("#7A5230")}"/><path d="M-82-190H62L96-160 62-130H-82Q-92-130-92-140V-180Q-92-190-82-190Z" fill="${p.grad([[0, "#FFF8EA"], [1, "#F3D9A8"]])}"/>${sparkle(0, -160, 1.7, "#E7A93C")}${sparkle(-132, -206, 0.9)}${sparkle(130, -120, 0.7)}`,
  // Opening question: one person looking at a wide horizon and a ring of light
  portal: (p) => `${glow(p, 0, -170, 215, "#FFFFFF", 0.5)}${[118, 96, 74].map((r, i) => `<circle cy="-168" r="${r}" fill="none" stroke="${["#FFFFFF", "#CFE0FF", "#FFD9A8"][i]}" stroke-width="${[3, 6, 9][i]}" opacity="${[0.55, 0.75, 0.9][i]}"/>`).join("")}<circle cy="-168" r="62" fill="${p.radial([[0, "#FFFDF2"], [1, "#FFE0A8", 0.55]])}"/>${shadow(0, 8, 46, 9)}${person(p, 0, 8, 1.3, "#1D3270")}`,
  // First learner: a path of stepping stones and someone setting out
  walker: (p) => `${[[-78, 74, 40], [-22, 44, 33], [22, 18, 27], [10, -8, 21], [42, -28, 16], [38, -46, 12]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${n(r * 0.42)}" fill="${p.grad([[0, "#FFF6EC"], [1, "#E3BBA8"]])}"/>`).join("")}${glow(p, 52, -150, 130, "#FFF0D2", 0.75)}<path d="M20-76V-182C20-206 36-220 54-220S88-206 88-182V-76Z" fill="${p.grad([[0, "#FFFBEA"], [1, "#FFD79A"]])}" opacity=".95"/>${person(p, -22, 42, 1.55, "#5B3F9E")}`,
};

// ---------- scenes ----------
// topic id (or screen) -> palette and motif
export const SCENES = {
  name: ["start", "sign"], opening: ["horizon", "portal"], learner: ["learner", "walker"],
  gov: ["gov", "gov"], mem: ["mem", "mem"], people: ["people", "people"], org: ["org", "org"], spaces: ["spaces", "spaces"], ped: ["ped", "ped"],
  dis: ["dis", "dis"], show: ["show", "show"], cred: ["show", "cred"], work: ["work", "work"], tech: ["tech", "tech"], time: ["time", "time"], else: ["else", "else"],
  effort: ["act", "jars"], practices: ["act", "pillars"], first: ["act", "tree"], tensions: ["act", "seesaw"], begins: ["act", "spring"],
};
// pictures for the last four places, which are not landmarks
const ICONS = { about: ["life", "walker"], meet: ["life", "spaces"], look: ["dusk", "portal"] };
// the landmark each finished topic adds to the participant's own world
export const LANDMARKS = ["gov", "mem", "people", "org", "spaces", "ped", "dis", "show", "work", "tech", "time", "else", "effort", "practices", "first", "tensions", "begins"];

// places on the far and middle hills where earlier landmarks stand: spread out, never over the middle
const SLOTS = [[182, 522, 0.25], [622, 508, 0.23], [244, 492, 0.18], [566, 480, 0.17], [170, 604, 0.27], [634, 594, 0.27], [306, 474, 0.14], [500, 466, 0.13], [236, 566, 0.2], [584, 556, 0.2], [170, 470, 0.14], [640, 462, 0.14], [356, 458, 0.12], [450, 456, 0.12], [292, 532, 0.15], [522, 528, 0.15], [400, 450, 0.11]];

// `fresh` lists the landmarks that have just arrived: each grows up from the ground, one after another
function world(p, done, fresh = []) {
  let order = 0;
  return done.slice(0, SLOTS.length).map((id, i) => {
    const [pal, motif] = SCENES[id] || []; if (!motif) return "";
    const [x, y, s] = SLOTS[i];
    const drawn = MOTIFS[motif](p, PAL[pal]);
    const inner = fresh.includes(id) ? `<g class="plant" style="animation-delay:${(0.08 + order++ * 0.07).toFixed(2)}s">${drawn}</g>` : drawn;
    return `<g transform="translate(${x} ${y}) scale(${s})">${inner}</g>`;
  }).join("");
}

function ground(p, c, { motif, extra = "", seed = 7, flowers = 150, behind = "" }) {
  const r = rng(seed * 31 + 5);
  const far = ridge(r, 478, 34, 4), mid = ridge(r, 522, 30, 3), low = ridge(r, 560, 22, 4), near = ridge(r, 648, 32, 3);
  const haze = (y, a) => wash(p, 400, y, 560, 26, c.horizon, a);
  return `${behind}${hill(p, far, mix(c.hills[0], c.horizon, 0.3), mix(c.hills[0], c.hills[1], 0.4))}${haze(510, 0.55)}${hill(p, mid, c.hills[1], mix(c.hills[1], c.hills[2], 0.9))}${haze(556, 0.26)}${hill(p, low, mix(c.hills[2], c.horizon, 0.16), mix(c.hills[2], c.near[1], 0.5))}${wash(p, 400, 566, 190, 30, light(c.hills[2], 0.45), 0.5)}${extra}${motif}${hill(p, near, c.near[0], c.near[1])}${meadow(p, c, seed, { count: flowers })}`;
}

// The skies behind the main places, each with its own weather
const SKIES = [
  { sun: [612, 150, 30], clouds: [[190, 236, 1.05], [668, 318, 0.58], [372, 112, 0.34]] },
  { sun: [190, 176, 24], clouds: [[604, 214, 1.18], [128, 352, 0.52]] },
  { sun: [528, 322, 38], clouds: [[232, 168, 0.82], [590, 112, 0.44], [96, 318, 0.7]] },
  { sun: [262, 128, 26], clouds: [[560, 292, 0.94], [668, 150, 0.46], [172, 258, 0.36]] },
  { sun: [640, 262, 34], clouds: [[250, 124, 0.62], [168, 330, 0.96]] },
  { sun: [208, 300, 36], clouds: [[512, 156, 0.98], [726, 276, 0.5], [326, 222, 0.3]] },
];
const SKY_OF = { name: 0, opening: 3, learner: 4, gov: 2, mem: 1, people: 0, org: 5, spaces: 3, ped: 1, dis: 4, show: 0, cred: 1, work: 5, tech: 1, time: 3, else: 3, effort: 1, practices: 5, first: 0, tensions: 3, begins: 2, consent: 1, halfway: 3, about: 0, meet: 5, study: 4 };
function weather(p, c, key, seed, place = "") {
  if (key === "tech") return stars(seed, 110, 450) + wash(p, 560, 250, 300, 120, "#6E5BD0", 0.28) + moon(p, 592, 168, 24);
  if (key === "dusk") return stars(seed, 80, 320, "#FFF3D6") + wash(p, 600, 420, 360, 90, "#FF9E8A", 0.55) + wisps(p, seed, 260, "#D9A6D8", 0.28) + sun(p, 606, 398, 38, "#FFB27A") + cloud(p, 164, 296, 0.66, "#7F6EB4", 0.72);
  if (key === "mist") return cloud(p, 180, 190, 1.3, "#C7D0D6", 0.75) + cloud(p, 590, 270, 1.6, "#BCC6CD", 0.75) + cloud(p, 360, 380, 1.9, "#D5DBDF", 0.7);
  const v = SKIES[SKY_OF[place] ?? seed % SKIES.length], tint = mix(c.sky[2], "#FFFFFF", 0.3);
  const [sx, sy, sr] = v.sun;
  return `${wash(p, sx, 430, 380, 110, c.horizon, 0.55)}${wash(p, 800 - sx, 250, 240, 120, light(c.sky[1], 0.35), 0.3)}${wisps(p, seed, 150, light(c.sky[2], 0.55))}${sun(p, sx, sy, sr)}${v.clouds.map(([x, y, k], i) => cloud(p, x, y, k, i === 0 ? tint : mix(tint, c.horizon, 0.45), i === 2 ? 0.82 : 0.95)).join("")}`;
}

// The launch painting, kept to its fixed composition (spec 5.2 and the pack): the sun through coloured layers of mist,
// with two small green bushes. No buildings and no people.
function launch(p, { pale = false } = {}) {
  const c = PAL.launch;
  const tone = (color) => (pale ? light(color, 0.45) : color);
  // each band of mist is lit along its crest and thins out below, so the layers read as air, not paper
  const mist = (d, color, o) => `<path d="${d}" fill="${p.grad([[0, light(tone(color), 0.36), o], [0.16, tone(color), o], [0.62, light(tone(color), 0.12), o * 0.76], [1, tone(color), o * 0.62]])}"/>`;
  const air = (y, color, a) => wash(p, 400, y, 540, 28, color, a);
  return `${sky(p, c)}${stars(11, 30, 170, "#FFFFFF")}${wash(p, 210, 400, 400, 150, "#C79CF0", 0.5)}${wash(p, 640, 424, 360, 130, "#FFB59A", 0.55)}${wisps(p, 23, 120, "#9DB6F5", 0.22)}${glow(p, 400, 366, 350, "#FFE3A3", 0.6)}<circle cx="400" cy="366" r="124" fill="#FFE0A0" opacity=".13"/>${sun(p, 400, 366, 74, "#FFB55E")}
${cloud(p, 104, 258, 1.16, "#AFC0F4", 0.97)}${cloud(p, 702, 226, 0.98, "#BAC8F7", 0.96)}${cloud(p, 590, 342, 0.5, "#FFCFC0", 0.92)}${cloud(p, 214, 374, 0.46, "#FFCFC0", 0.88)}${cloud(p, 668, 96, 0.3, "#9FB6F0", 0.68)}
${mist("M-10 468C90 432 170 440 260 456S420 486 520 452 700 420 810 446V810H-10Z", "#A98FDD", 0.86)}${air(494, "#FFE3D6", 0.5)}${mist("M-10 508C80 470 190 482 292 504S498 530 590 494 740 470 810 490V810H-10Z", "#EF8AA4", 0.86)}${air(530, "#FFF0DC", 0.45)}${mist("M-10 546C130 508 250 526 372 542S590 558 810 514V810H-10Z", "#FFBE8C", 0.9)}${air(566, "#F4FFF1", 0.42)}${mist("M-10 588C110 556 240 560 380 582S620 606 810 560V810H-10Z", "#6CC9BA", 0.94)}${air(608, "#EEFFE0", 0.3)}
${hill(p, "M-10 636C120 600 270 604 400 628S640 668 810 612V810H-10Z", tone("#8ACF6A"), tone("#3C9757"))}${wash(p, 400, 640, 300, 28, "#E9FFB8", 0.42)}${hill(p, "M-10 700C140 664 300 672 452 700S690 730 810 686V810H-10Z", tone("#49A655"), tone("#17603A"))}
${meadow(p, c, 5, { count: 175, top: 648 })}${pale ? "" : bush(p, 156, 626, 1.35, "#2F8A55") + bush(p, 646, 634, 1.05, "#3A9B5F")}`;
}

// Special places that are not one topic
const SPECIAL = {
  consent: (p) => { const c = PAL.consent; return sky(p, c) + weather(p, c, "consent", 21, "consent") + ground(p, c, { motif: tree(p, 236, 556, 0.78, "#5D9078") + tree(p, 596, 548, 0.6, "#6FA188"), seed: 21, flowers: 80 }); },
  halfway: (p, o) => { const c = PAL.start; return sky(p, c) + weather(p, c, "start", 31, "halfway") + ground(p, c, { motif: "", behind: "", seed: 31 }) + world(p, o.done || [], o.fresh); },
  about: (p, o) => { const c = PAL.life; return sky(p, c) + weather(p, c, "life", 41, "about") + ground(p, c, { motif: "", extra: world(p, o.done || [], o.fresh) + person(p, 400, 566, 1.5, "#14307D"), seed: 41 }); },
  meet: (p, o) => { const c = PAL.life; return sky(p, c) + weather(p, c, "life", 43, "meet") + ground(p, c, { motif: house(p, 346, 548, 0.9, "#FFF4E8", "#C2603A") + house(p, 438, 556, 0.64, "#E4F7EF", "#2E7F7A") + tree(p, 520, 552, 0.82, "#4F9A5F"), extra: world(p, o.done || [], o.fresh), seed: 43 }); },
  look: (p, o) => { const c = PAL.dusk; return sky(p, c) + weather(p, c, "dusk", 47) + ground(p, c, { motif: person(p, 400, 556, 1.45, "#F6B9A2"), extra: world(p, o.done || []), seed: 47, flowers: 80 }); },
  postcard: (p) => launch(p, { pale: true }),
  alive: (p, o) => { const c = PAL.dusk; const lamps = [[190, 560], [262, 522], [338, 548], [412, 506], [486, 540], [556, 514], [628, 552], [130, 516], [700, 530]].map(([x, y], i) => `<g class="lamp" style="animation-delay:${(i * 0.11).toFixed(2)}s">${glow(p, x, y, 30, "#FFDE8A", 0.95)}<circle cx="${x}" cy="${y}" r="3.6" fill="#FFF6CF"/></g>`).join(""); return sky(p, c) + weather(p, c, "dusk", 53) + ground(p, c, { motif: house(p, 340, 560, 0.94, "#3E3F6E", "#8E5A7E") + house(p, 442, 566, 0.66, "#4C4B7E", "#C2603A") + tree(p, 530, 562, 0.86, "#4C4B7E", "#241A3A"), extra: world(p, o.done || []), seed: 53, flowers: 90 }) + lamps; },
  offline: (p) => { const c = PAL.mist; return sky(p, c) + weather(p, c, "mist", 59) + ground(p, c, { motif: "", seed: 59, flowers: 30 }); },
  study: (p) => { const c = PAL.consent; return sky(p, c) + weather(p, c, "consent", 61, "study") + ground(p, c, { motif: "", seed: 61, flowers: 60 }); },
};

export const sceneIds = () => ["launch", ...Object.keys(SCENES), ...Object.keys(SPECIAL)];

// The SVG for one place. `done` is the list of finished topic ids whose landmarks stand in the participant's world.
// `uid` keeps gradient ids apart when several scenes are on one page.
export function sceneSVG(id, { uid = "s", done = [], fresh = [], title = "", fit = "xMidYMid slice" } = {}) {
  const p = pen(`${uid}-${id}-`);
  let body;
  if (id === "launch") body = launch(p);
  else if (SPECIAL[id]) body = SPECIAL[id](p, { done, fresh });
  else {
    const [key, motif] = SCENES[id] || SCENES.name;
    const c = PAL[key], seed = [...id].reduce((t, ch) => t + ch.charCodeAt(0), 0);
    const others = done.filter((d) => d !== id);
    body = sky(p, c) + weather(p, c, key, seed, id) + ground(p, c, { motif: `<g transform="translate(400 566) scale(1.1)">${MOTIFS[motif](p, c)}</g>`, extra: world(p, others, fresh), seed });
  }
  const name = title ? ` role="img" aria-label="${title.replace(/[<>&"]/g, "")}"` : ' aria-hidden="true"';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" preserveAspectRatio="${fit}" focusable="false"${name}><defs>${p.defs.join("")}</defs>${body}</svg>`;
}

// A small picture of one landmark on its own sky, for topic lists
export function iconSVG(id, { uid = "i" } = {}) {
  const p = pen(`${uid}-${id}-ic-`);
  const [key, motif] = SCENES[id] || ICONS[id] || ["launch", null];
  const c = PAL[key];
  const body = motif
    ? `<rect width="400" height="300" fill="${p.grad([[0, c.sky[1]], [0.75, c.sky[2]], [1, c.horizon]])}"/><path d="M-10 238C90 208 210 214 410 232V310H-10Z" fill="${p.grad([[0, c.hills[2]], [1, c.near[1]]])}"/><g transform="translate(200 254) scale(.78)">${MOTIFS[motif](p, c)}</g>`
    : `<rect width="400" height="300" fill="${p.grad([[0, c.sky[0]], [0.7, c.sky[2]], [1, c.horizon]])}"/>${sun(p, 200, 150, 40, "#FFB55E")}<path d="M-10 208C90 178 210 190 410 200V310H-10Z" fill="#F2A7B4"/><path d="M-10 244C110 220 260 226 410 238V310H-10Z" fill="#5FAF62"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><defs>${p.defs.join("")}</defs>${body}</svg>`;
}

// Plain descriptions for screen readers
export const ALT = {
  launch: "A sun rising through coloured layers of mist, with two small green bushes",
  consent: "Two trees on quiet hills under a pale sky", name: "A blank signpost in a flower meadow",
  opening: "One person looking at a ring of light on a wide horizon", learner: "Someone setting out along stepping stones towards a lit doorway",
  gov: "People around a round table in a warm meadow", mem: "An open doorway standing in the hills, with light coming through", people: "People under a large tree",
  org: "Rounded blocks rising like steps", spaces: "A house, a workshop and a tree", ped: "A lamp shining over a large open book",
  dis: "Three overlapping circles floating above the hills", show: "A painting on an easel with a ribbon", cred: "A tied scroll beside an open folder of work",
  work: "A water wheel turning in a stream", tech: "A network of small lights above a person at night", time: "A winding path under three suns",
  else: "A seedling with two leaves", effort: "Six glass jars holding tokens", practices: "Old stone pillars of different heights",
  first: "A person beside one tree", tensions: "A seesaw with a ball at each end", begins: "A spring where a river begins, with one person beside it",
  halfway: "Your world so far: the places you have shaped, standing in one meadow", about: "A person looking over the places you shaped",
  meet: "A small village among the places you shaped", look: "Your world at dusk", postcard: "A sunrise over pale hills",
  alive: "Your world at dusk, with lights coming on", offline: "Hills hidden in mist", study: "Quiet hills under a pale sky",
};
