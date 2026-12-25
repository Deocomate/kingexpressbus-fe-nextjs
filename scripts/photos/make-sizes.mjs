// Writes the WebP sizes served by components/client/photos/photo.jsx.
// Run after adding a JPG to public/assets/client/images/places:
//   node scripts/photos/make-sizes.mjs
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { PHOTO_WIDTHS } from "../../src/utils/photo-widths.mjs";

const DIR = "public/assets/client/images/places";

for (const file of readdirSync(DIR).filter((name) => name.endsWith(".jpg"))) {
  const name = path.basename(file, ".jpg");
  for (const width of PHOTO_WIDTHS) {
    const out = path.join(DIR, `${name}-${width}.webp`);
    if (existsSync(out)) continue;
    await sharp(path.join(DIR, file)).resize({ width, withoutEnlargement: true }).webp({ quality: 74 }).toFile(out);
  }
}
