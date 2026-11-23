// WCAG contrast helpers. Spec section 15: text contrast must pass AA, and a light colour is made darker if the text on it fails.
const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
export const lum = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b); };
export const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const toHex = (rgb) => "#" + rgb.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
// the colour itself if it passes AA (4.5:1) on `bg`, otherwise the same colour darkened step by step until it does
export function aa(hex, bg = "#ffffff", min = 4.5) {
  let rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  for (let k = 0; k < 40 && ratio(toHex(rgb), bg) < min; k++) rgb = rgb.map((v) => v * 0.94);
  return toHex(rgb);
}
