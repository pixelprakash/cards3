// The small drawing tools the painted hero pictures share.
export const TAU = Math.PI * 2, DEG = Math.PI / 180;
export const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const ease = (t) => 1 - (1 - clamp(t)) ** 3;
export const smooth = (t) => { const k = clamp(t); return k * k * (3 - 2 * k); };
export const span = (t, from, to) => ease((t - from) / (to - from));
export const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${a})`; };

export const linear = (c, x0, y0, x1, y1, stops) => { const g = c.createLinearGradient(x0, y0, x1, y1); for (const [at, color] of stops) g.addColorStop(at, color); return g; };
export const glow = (c, x, y, r, color, alpha = 1) => {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(color, alpha)); g.addColorStop(0.45, rgba(color, alpha * 0.42)); g.addColorStop(1, rgba(color, 0));
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
};
export const star = (c, x, y, r, color, alpha) => {
  c.fillStyle = rgba(color, alpha); c.beginPath();
  c.moveTo(x, y - r); c.quadraticCurveTo(x, y, x + r, y); c.quadraticCurveTo(x, y, x, y + r); c.quadraticCurveTo(x, y, x - r, y); c.quadraticCurveTo(x, y, x, y - r); c.fill();
};
export const poly = (c, points) => { c.beginPath(); points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); };
// a round-headed opening: from (x, floor), `w` wide and `h` tall to the crown of the arch
export const archPath = (c, x, floor, w, h) => { c.beginPath(); c.moveTo(x - w / 2, floor); c.lineTo(x - w / 2, floor - h + w / 2); c.arc(x, floor - h + w / 2, w / 2, Math.PI, 0); c.lineTo(x + w / 2, floor); c.closePath(); };
