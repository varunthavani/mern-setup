/**
 * Builds the six "યાદગાર પળો" gallery photographs in public/assets/gallery/.
 *
 *   node scripts/build-gallery-assets.mjs [folder]
 *   (default folder: assets-src/gallery)
 *
 * No separate photographs were supplied for this section, only the reference
 * layouts (reference-desktop.png, reference-mobile.png). Each photo is cut out
 * of the reference just inside its gold frame (taking whichever reference
 * holds the larger copy), upscaled 2× and encoded as WebP.
 *
 * To use your own photograph instead, either point the entry in
 * src/config/weddingConfig.js (gallery.images) straight at your WebP, or put a
 * JPG/PNG named after the slot (e.g. couple.jpg) in the folder and re-run:
 * it is resized to 1400px on the long side and used in place of the cut-out.
 */
import sharp from "sharp";
import { access, mkdir, stat } from "node:fs/promises";
import { join } from "node:path";

const SRC = process.argv[2] || "assets-src/gallery";
const OUT = "public/assets/gallery";
await mkdir(OUT, { recursive: true });

const DESKTOP = "reference-desktop.png"; // 1928 × 816
const MOBILE = "reference-mobile.png"; // 1024 × 1536

/** Photo boxes (reference pixels), ≥3px inside the gold frame on every side. */
const PHOTOS = {
  hastmelap: { file: MOBILE, left: 92, top: 333, width: 398, height: 262 },
  bells: { file: MOBILE, left: 540, top: 333, width: 398, height: 262 },
  diyas: { file: MOBILE, left: 92, top: 647, width: 398, height: 232 },
  peacock: { file: MOBILE, left: 540, top: 647, width: 398, height: 232 },
  couple: { file: DESKTOP, left: 782, top: 197, width: 367, height: 311 },
  mandap: { file: MOBILE, left: 540, top: 931, width: 398, height: 262 },
};

const exists = (p) => access(p).then(() => true, () => false);

for (const [name, { file, ...box }] of Object.entries(PHOTOS)) {
  let img;
  const own = (await Promise.all(["jpg", "jpeg", "png", "webp"].map(async (ext) => ((await exists(join(SRC, `${name}.${ext}`))) ? join(SRC, `${name}.${ext}`) : null)))).find(Boolean);
  if (own) {
    img = sharp(own).rotate().resize({ width: 1400, height: 1400, fit: "inside", withoutEnlargement: true });
  } else {
    img = sharp(join(SRC, file))
      .extract(box)
      .resize({ width: box.width * 2, kernel: "lanczos3" })
      .sharpen({ sigma: 0.8, m1: 0.6, m2: 1.4 });
  }
  const out = join(OUT, `${name}.webp`);
  const info = await img.webp({ quality: 80, effort: 6, smartSubsample: true }).toFile(out);
  console.log(`${out}  ${info.width}×${info.height}  ${((await stat(out)).size / 1024).toFixed(1)} KB${own ? "  (own photo)" : ""}`);
}
