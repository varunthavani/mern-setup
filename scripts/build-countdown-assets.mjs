/**
 * Builds the "શુભ ઘડીની પ્રતીક્ષા" (countdown) artwork in public/assets/countdown/
 * from the transparent PNG masters supplied for the redesign.
 *
 *   node scripts/build-countdown-assets.mjs [folder-with-masters]
 *   (default folder: assets-src/countdown)
 *
 * Masters:
 *   stambh.png       carved cream & gold temple pillar
 *   diya.png         three-wick brass samai with lit flames
 *   card-frame.png   cusped golden frame for one countdown unit
 *   divider.png      golden scroll divider (flanks the kalash)
 *
 * The section also reuses the Divine Blessing bell, kalash and mango leaves,
 * the hero palace, cypress trees and petal sprite.
 */
import sharp from "sharp";
import { mkdir, stat } from "node:fs/promises";
import { join } from "node:path";

const SRC = process.argv[2] || "assets-src/countdown";
const OUT = "public/assets/countdown";
await mkdir(OUT, { recursive: true });
const IVORY = [255, 244, 222];

/** Raw RGBA of a master with its low-alpha fringe tinted towards ivory. */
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
  return { data, w: info.width, h: info.height };
}

const toPng = ({ data, w, h }) => sharp(data, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer();

/** Bounding box of pixels with alpha above a threshold. */
function bounds({ data, w, h }, min = 8) {
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (data[(y * w + x) * 4 + 3] > min) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
  return { left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 };
}

async function emit(name, input, widths, quality = 82) {
  for (const [suffix, w] of widths) {
    const out = join(OUT, `${name}${suffix}.webp`);
    await sharp(input).resize({ width: w }).webp({ quality, alphaQuality: 90, effort: 6 }).toFile(out);
    const m = await sharp(out).metadata();
    console.log(`${out}  ${m.width}×${m.height}  ${((await stat(out)).size / 1024).toFixed(1)} KB`);
  }
}

/* ---------- stambh: carved head, stretchable fluted shaft, base ---------- */
{
  const img = await clean("stambh.png");
  const b = bounds(img);
  const full = await sharp(await toPng(img)).extract(b).png().toBuffer();
  // The plain fluting between the leaf drops (y 620–1200 of the master) has
  // only vertical detail, so it stretches to any pillar height undistorted.
  const cut1 = 620 - b.top;
  const cut2 = 1200 - b.top;
  const part = (top, height) => sharp(full).extract({ left: 0, top, width: b.width, height }).png().toBuffer();
  await emit("stambh-head", await part(0, cut1), [["", 220], ["-sm", 120]]);
  await emit("stambh-shaft", await part(cut1, cut2 - cut1), [["", 220], ["-sm", 120]], 78);
  await emit("stambh-foot", await part(cut2, b.height - cut2), [["", 220], ["-sm", 120]]);
}

/* ---------- diya: body + three separate flames (so each can flicker) ---------- */
{
  const img = await clean("diya.png");
  const b = bounds(img);
  // Flame boxes in master pixels; each ends where the dark wick begins.
  const flames = {
    l: { x0: 252, x1: 352, y0: 290, y1: 489 },
    c: { x0: 540, x1: 680, y0: 90, y1: 409 },
    r: { x0: 862, x1: 964, y0: 290, y1: 489 },
  };
  const body = { data: Buffer.from(img.data), w: img.w, h: img.h };
  const W = 240;
  const k = W / b.width;
  for (const [key, f] of Object.entries(flames)) {
    const fw = f.x1 - f.x0 + 1;
    const fh = f.y1 - f.y0 + 1;
    const fl = Buffer.alloc(fw * fh * 4);
    for (let y = f.y0; y <= f.y1; y++)
      for (let x = f.x0; x <= f.x1; x++) {
        const s = (y * img.w + x) * 4;
        const d = ((y - f.y0) * fw + (x - f.x0)) * 4;
        img.data.copy(fl, d, s, s + 4);
        body.data[s + 3] = 0;
      }
    await emit(`diya-flame-${key}`, await toPng({ data: fl, w: fw, h: fh }), [["", Math.round(fw * k * 1.5)]], 85);
    // Position of the flame inside the trimmed diya, in % (copied into countdown.css).
    const pct = (v) => ((v * 100).toFixed(2) + "%");
    console.log(
      `  flame-${key}: left ${pct((f.x0 - b.left) / b.width)}  top ${pct((f.y0 - b.top) / b.height)}  width ${pct(fw / b.width)}`
    );
  }
  const bodyPng = await sharp(await toPng(body)).extract(b).png().toBuffer();
  await emit("diya", bodyPng, [["", W]], 82);
}

/* ---------- countdown card frame ---------- */
{
  const img = await clean("card-frame.png");
  const buf = await sharp(await toPng(img)).extract(bounds(img)).png().toBuffer();
  await emit("card-frame", buf, [["", 560], ["-sm", 340]], 84);
}

/* ---------- ornamental divider ---------- */
{
  const img = await clean("divider.png");
  const buf = await sharp(await toPng(img)).extract(bounds(img)).png().toBuffer();
  await emit("divider", buf, [["", 900], ["-sm", 520]], 84);
}
