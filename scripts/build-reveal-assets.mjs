/**
 * Builds the "ઘસીને જુઓ" (scratch to reveal) artwork in public/assets/reveal/
 * from the transparent PNG masters supplied for the redesign.
 *
 *   node scripts/build-reveal-assets.mjs [folder-with-masters]
 *   (default folder: assets-src/reveal)
 *
 * Masters:
 *   elephant-umbrella.png   royal elephant under a red & gold chhatri (faces left)
 *   ganesha.png             golden line-art Ganesha
 *
 * The section also reuses the family kankotri's pillars, curtains, hanging
 * diyas, arch, palace, rose cluster and lotus diya (public/assets/family/).
 */
import sharp from "sharp";
import { mkdir, stat } from "node:fs/promises";
import { join } from "node:path";

const SRC = process.argv[2] || "assets-src/reveal";
const OUT = "public/assets/reveal";
await mkdir(OUT, { recursive: true });
const IVORY = [255, 244, 222];

/** Tints low-alpha fringe pixels towards ivory and drops near-invisible ones. */
async function clean(file) {
  const { data, info } = await sharp(join(SRC, file)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    if (a <= 14) {
      data[i] = data[i + 1] = data[i + 2] = data[i + 3] = 0;
      continue;
    }
    if (a < 100) {
      const t = 1 - (a - 14) / 86;
      for (let c = 0; c < 3; c++) data[i + c] = Math.round(data[i + c] * (1 - t) + IVORY[c] * t);
    }
  }
  const buf = await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
    .trim({ threshold: 1 })
    .png()
    .toBuffer();
  return buf;
}

async function emit(name, buf, widths, quality = 82) {
  for (const [suffix, w] of widths) {
    const out = join(OUT, `${name}${suffix}.webp`);
    await sharp(buf).resize({ width: w }).webp({ quality, alphaQuality: 90, effort: 6 }).toFile(out);
    const m = await sharp(out).metadata();
    console.log(`${out}  ${m.width}×${m.height}  ${((await stat(out)).size / 1024).toFixed(1)} KB`);
  }
}

await emit("elephant", await clean("elephant-umbrella.png"), [["", 480], ["-sm", 260]], 78);
await emit("ganesha", await clean("ganesha.png"), [["", 200]], 80);
