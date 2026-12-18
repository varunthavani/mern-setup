/**
 * Builds the "સ્નેહભર્યું નિમંત્રણ" (Invitees) artwork in public/assets/invitees/.
 *
 *   node scripts/build-invitee-assets.mjs
 *
 * The section reuses the venue's peacock feather and golden lotus, but those
 * were keyed to sit on cream: their soft edges carry cream-coloured pixels
 * that show as a white halo on the invitees' forest green. This re-keys them
 * for a dark ground: every pixel's alpha is reduced by how close its colour is
 * to that cream (bright and unsaturated), so only the feather's greens, blues
 * and golds — and the lotus's gold — remain. Bells reuse
 * blessings/bell(-sm).webp unchanged; corners, mandalas, dividers, the heading
 * labels and all text are SVG/CSS with live, bilingual HTML.
 */
import sharp from "sharp";
import { mkdir, stat } from "node:fs/promises";

const OUT = "public/assets/invitees";
await mkdir(OUT, { recursive: true });

/** Re-keys `src` for a dark background and writes it at `width`. */
async function defringe(src, out, width, quality = 86) {
  const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    const sat = max === 0 ? 0 : (max - min) / max; // 0 grey … 1 pure colour
    // "cream-ness": bright and unsaturated → 1, dark or colourful → 0
    const bright = Math.min(1, Math.max(0, (min - 150) / 70));
    const pale = Math.min(1, Math.max(0, (0.42 - sat) / 0.22));
    const cream = bright * pale;
    let a = data[i + 3] * (1 - cream);
    // soften the faint, light speckle that keying leaves around the edges
    if (a < 70 && min > 120) a *= a / 70;
    data[i + 3] = Math.round(a);
  }
  await sharp(data, { raw: info }).resize({ width }).webp({ quality, alphaQuality: 90 }).toFile(`${OUT}/${out}`);
  const { size } = await stat(`${OUT}/${out}`);
  console.log(`${out.padEnd(18)} ${width}px  ${(size / 1024).toFixed(1)} KiB`);
}

await defringe("public/assets/venue/feather.webp", "feather.webp", 273);
await defringe("public/assets/venue/feather.webp", "feather-sm.webp", 180);
await defringe("public/assets/venue/lotus.webp", "lotus.webp", 222);
await defringe("public/assets/venue/lotus.webp", "lotus-sm.webp", 150);
