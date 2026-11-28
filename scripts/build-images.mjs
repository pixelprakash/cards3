// Pictures for the live app. Run: npm run images
//  - The option pictures and postcard layers come from the PNG masters in files/ (the research pack), as WebP.
//  - The icons and the shared-link picture are drawn from the app's own artwork (src/art/scene.js).
// The screen artwork itself needs no picture files: it is drawn by the code.
import sharp from "sharp";
import { readdirSync, mkdirSync, statSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { sceneSVG } from "../src/art/scene.js";

const SRC = "files";
const OUT = "public/img";
mkdirSync(OUT, { recursive: true });

const webp = async (from, to, opts = {}) => {
  mkdirSync(join(to, ".."), { recursive: true });
  let img = sharp(from);
  if (opts.width) img = img.resize({ width: opts.width, withoutEnlargement: true });
  await img.webp({ quality: opts.quality ?? 82, effort: 5 }).toFile(to);
};

let n = 0;
// Option scenes: 04_Option_scenes/S05_first_learner/01_Starting_out.png -> scenes/S05/01.webp (shown at 54 px; 168 px is sharp on a 3x phone)
for (const d of readdirSync(join(SRC, "04_Option_scenes"))) {
  const dir = join(SRC, "04_Option_scenes", d);
  if (!statSync(dir).isDirectory()) continue;
  const code = d.split("_")[0];
  for (const f of readdirSync(dir)) {
    if (!f.endsWith(".png")) continue;
    await webp(join(dir, f), join(OUT, "scenes", code, `${f.slice(0, 2)}.webp`), { width: 168, quality: 84 }); n++;
  }
}
// Postcard layers (full size: they are composed on a 1500x1000 canvas). The sky is drawn by the app.
const LAYERS = join(SRC, "06_Postcard_system", "layers");
for (const f of readdirSync(LAYERS)) {
  if (!f.endsWith(".png")) continue;
  let key;
  if (f.startsWith("3_place_")) key = "place-" + f.split("_")[2];
  else if (f.startsWith("4_figures_left_")) key = "people-" + f.split("_")[3];
  else if (f.startsWith("4_figures_right_")) key = "gov-" + f.split("_")[3];
  else continue;
  await webp(join(LAYERS, f), join(OUT, "postcard", `${key}.webp`), { quality: 84 }); n++;
}

// Icons from the brand mark
const mark = readFileSync("public/favicon.svg");
for (const [size, name] of [[32, "favicon-32.png"], [180, "apple-touch-icon.png"], [192, "icon-192.png"], [512, "icon-512.png"]]) {
  await sharp(mark, { density: 72 * (size / 32) }).resize(size, size).png({ compressionLevel: 9 }).toFile(`public/${name}`); n++;
}

// Shared-link picture, 1200 x 630: the landing-page sunrise with the name. No participant words, no sample name.
const sunrise = sceneSVG("launch", { uid: "og" }).replace('viewBox="0 0 800 800" preserveAspectRatio="xMidYMid slice"', 'viewBox="0 40 800 740" preserveAspectRatio="xMidYMid slice" x="390" y="0" width="810" height="630"');
const card = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
<rect width="1200" height="630" fill="#14307D"/>${sunrise}
<defs><linearGradient id="fade" x1="0" y1="0" x2="1" y2="0"><stop offset="0.33" stop-color="#14307D"/><stop offset="0.42" stop-color="#14307D" stop-opacity="0.86"/><stop offset="0.5" stop-color="#14307D" stop-opacity="0.55"/><stop offset="0.58" stop-color="#14307D" stop-opacity="0.26"/><stop offset="0.66" stop-color="#14307D" stop-opacity="0.08"/><stop offset="0.74" stop-color="#14307D" stop-opacity="0"/></linearGradient></defs>
<rect width="1200" height="630" fill="url(#fade)"/>
<g font-family="Georgia, serif" fill="#FFFFFF">
<text x="80" y="188" font-family="Helvetica, Arial, sans-serif" font-size="20" font-weight="700" letter-spacing="5">A SPECULATIVE DESIGN SPACE</text>
<text x="74" y="300" font-size="96" font-weight="700">Futures of</text>
<text x="74" y="402" font-size="100" font-style="italic" fill="#FFD9E6">Learning</text>
<text x="80" y="476" font-size="28">For imagining new futures of higher education.</text>
<text x="80" y="570" font-family="Helvetica, Arial, sans-serif" font-size="19" fill="#D9F66A" font-weight="700">Department of Design, IIT Hyderabad</text>
</g></svg>`;
await sharp(Buffer.from(card)).jpeg({ quality: 84, mozjpeg: true }).toFile("public/link_preview_1200x630.jpg"); n++;
console.log(`made ${n} pictures`);

// Film grain: a small tile of faint light and dark specks, laid over the artwork so it reads as paint and not flat vector.
{
  const S = 128, px = Buffer.alloc(S * S * 4);
  let a = 12345;
  const r = () => { a = (Math.imul(a, 1103515245) + 12345) >>> 0; return (a >>> 8) / 16777216; };
  for (let i = 0; i < S * S; i++) { const v = r() < 0.5 ? 0 : 255, al = Math.round(Math.pow(r(), 1.6) * 34); px.set([v, v, v, al], i * 4); }
  await sharp(px, { raw: { width: S, height: S, channels: 4 } }).png({ compressionLevel: 9, palette: true, colours: 64 }).toFile("public/img/grain.png");
  console.log("made the grain tile");
}
