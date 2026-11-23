// Converts the PNG masters in files/ to WebP for the live app (spec section 8: "Use the WebP format for the live app").
// Output goes to public/img/. Run: npm run images
import sharp from "sharp";
import { readdirSync, mkdirSync, statSync, copyFileSync, existsSync } from "node:fs";
import { join, basename } from "node:path";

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
// Screen paintings: S01_launch__painting.png -> paintings/S01.webp
for (const f of readdirSync(join(SRC, "03_Screen_paintings"))) {
  if (!f.endsWith(".png")) continue;
  const code = f.split("_")[0];
  await webp(join(SRC, "03_Screen_paintings", f), join(OUT, "paintings", `${code}.webp`), { width: 1000, quality: 80 }); n++;
}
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
// Postcard layers (full size: they are composed on a 1500x1000 canvas)
const LAYERS = join(SRC, "06_Postcard_system", "layers");
for (const f of readdirSync(LAYERS)) {
  if (!f.endsWith(".png")) continue;
  const m = f.match(/^(\d)_(?:place|figures_left|figures_right)?_?([A-Z]+)?/);
  let key;
  if (f.startsWith("1_sky")) key = "sky";
  else if (f.startsWith("3_place_")) key = "place-" + f.split("_")[2];
  else if (f.startsWith("4_figures_left_")) key = "people-" + f.split("_")[3];
  else if (f.startsWith("4_figures_right_")) key = "gov-" + f.split("_")[3];
  else continue;
  await webp(join(LAYERS, f), join(OUT, "postcard", `${key}.webp`), { quality: 84 }); n++;
}
// Brand
const B = join(SRC, "05_Brand_and_sharing");
await webp(join(B, "launch_painting.png"), join(OUT, "launch.webp"), { width: 1200, quality: 80 }); n++;
await webp(join(B, "launch_painting.png"), join(OUT, "stamp.webp"), { width: 240, quality: 80 }); n++;
// Shared-link picture as JPEG (about a fifth of the PNG), and small icons instead of the 512 px one
await sharp(join(B, "link_preview_1200x630.png")).jpeg({ quality: 82, mozjpeg: true }).toFile("public/link_preview_1200x630.jpg");
for (const [size, name] of [[32, "favicon-32.png"], [180, "apple-touch-icon.png"], [192, "icon-192.png"]]) await sharp(join(B, "favicon_512.png")).resize(size, size).png({ compressionLevel: 9 }).toFile(`public/${name}`);
console.log(`converted ${n} images`);
