/**
 * Builds the "લગ્ન સ્થળ" (Wedding Venue) artwork in public/assets/venue/ from
 * the two approved reference renders.
 *
 *   node scripts/build-venue-assets.mjs [folder]   (default assets-src/venue)
 *
 * The folder holds ref-mobile.png (1024 × 1536) and ref-desktop.png
 * (1858 × 846). No layered masters were supplied, so only the three pieces of
 * artwork that no other section already has are cut out of the mobile render
 * (the larger of the two):
 *
 *   frame    the palace illustration inside its cusped golden arch frame,
 *            frame and soft gold glow included
 *   feather  the peacock feather above the heading
 *   lotus    the golden lotus with its leaf sprigs and the small diamond at
 *            the bottom of the card (the card's own border is painted out:
 *            the page draws it as SVG at any size)
 *
 * Each layer is keyed over a clean plate: the reference with the layer's own
 * pixels refilled from the cream around them (pull-push fill). Per pixel the
 * smallest alpha that reproduces the reference over that plate is kept, so
 * the layers sit on the section's cream exactly as in the picture. The
 * lanterns reuse hero/lantern-hanging.webp; the card, dividers, palace
 * silhouettes, icons and all text are SVG/CSS with live, bilingual HTML.
 */
import sharp from "sharp";
import { mkdir, stat } from "node:fs/promises";
import { join } from "node:path";

const SRC = process.argv[2] || "assets-src/venue";
const OUT = "public/assets/venue";
await mkdir(OUT, { recursive: true });
const written = [];

/* ------------------------------------------------------------------ */
/* Image helpers (RGB float buffers)                                   */
/* ------------------------------------------------------------------ */
async function load(file) {
  const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const px = new Float32Array(info.width * info.height * 3);
  for (let i = 0; i < px.length; i++) px[i] = data[i];
  return { W: info.width, H: info.height, px };
}

/** Crops [x0, y0, x1, y1] (inclusive) out of an image. */
function crop(img, [x0, y0, x1, y1]) {
  const W = x1 - x0 + 1, H = y1 - y0 + 1;
  const px = new Float32Array(W * H * 3);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      for (let c = 0; c < 3; c++) px[(y * W + x) * 3 + c] = img.px[((y0 + y) * img.W + x0 + x) * 3 + c];
  return { W, H, px };
}

/**
 * Pull-push fill: every pixel where hole[i] = 1 is replaced by a smooth,
 * multi-scale average of the known pixels around it. Known pixels are kept.
 */
function pullPush(img, hole) {
  const levels = [];
  let W = img.W, H = img.H;
  let S = new Float32Array(W * H * 3), A = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) {
    const a = hole[i] ? 0 : 1;
    A[i] = a;
    for (let c = 0; c < 3; c++) S[i * 3 + c] = img.px[i * 3 + c] * a;
  }
  levels.push({ W, H, S, A });
  while (W > 1 || H > 1) {
    const w2 = Math.max(1, Math.ceil(W / 2)), h2 = Math.max(1, Math.ceil(H / 2));
    const S2 = new Float32Array(w2 * h2 * 3), A2 = new Float32Array(w2 * h2);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const i = y * W + x, j = (y >> 1) * w2 + (x >> 1);
        A2[j] += A[i];
        for (let c = 0; c < 3; c++) S2[j * 3 + c] += S[i * 3 + c];
      }
    W = w2; H = h2; S = S2; A = A2;
    levels.push({ W, H, S, A });
  }
  let prev = null;
  for (let l = levels.length - 1; l >= 0; l--) {
    const { W, H, S, A } = levels[l];
    const col = new Float32Array(W * H * 3);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        const a = Math.min(1, A[i]);
        const up = [0, 0, 0];
        if (prev) {
          const fx = Math.min(prev.W - 1, Math.max(0, (x + 0.5) / 2 - 0.5));
          const fy = Math.min(prev.H - 1, Math.max(0, (y + 0.5) / 2 - 0.5));
          const x0 = Math.floor(fx), y0 = Math.floor(fy);
          const x1 = Math.min(prev.W - 1, x0 + 1), y1 = Math.min(prev.H - 1, y0 + 1);
          const tx = fx - x0, ty = fy - y0;
          for (let c = 0; c < 3; c++) {
            const p = (xx, yy) => prev.col[(yy * prev.W + xx) * 3 + c];
            up[c] = (p(x0, y0) * (1 - tx) + p(x1, y0) * tx) * (1 - ty) + (p(x0, y1) * (1 - tx) + p(x1, y1) * tx) * ty;
          }
        }
        for (let c = 0; c < 3; c++) {
          const own = A[i] > 0 ? S[i * 3 + c] / A[i] : 0;
          col[i * 3 + c] = prev ? a * own + (1 - a) * up[c] : own;
        }
      }
    prev = { W, H, col };
  }
  const out = { W: img.W, H: img.H, px: new Float32Array(img.px) };
  for (let i = 0; i < img.W * img.H; i++) if (hole[i]) for (let c = 0; c < 3; c++) out.px[i * 3 + c] = prev.col[i * 3 + c];
  return out;
}

function dilate(mask, W, H, r) {
  let m = mask;
  for (let k = 0; k < r; k++) {
    const n = new Uint8Array(m);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        if (m[i]) continue;
        if ((x > 0 && m[i - 1]) || (x < W - 1 && m[i + 1]) || (y > 0 && m[i - W]) || (y < H - 1 && m[i + W])) n[i] = 1;
      }
    m = n;
  }
  return m;
}
const invert = (m) => m.map((v) => (v ? 0 : 1));
const erode = (mask, W, H, r) => invert(dilate(invert(mask), W, H, r));

/** The cream paper: light and low in chroma. */
const isCream = (img, i, { chroma = 70, light = 205 } = {}) => {
  const r = img.px[i * 3], g = img.px[i * 3 + 1], b = img.px[i * 3 + 2];
  return Math.max(r, g, b) - Math.min(r, g, b) < chroma && (r + g + b) / 3 > light && r >= g && g >= b - 4;
};

/** Cream pixels connected to the crop's border (the paper outside a closed shape). */
function outsideOf(img, test) {
  const { W, H } = img;
  const seen = new Uint8Array(W * H);
  const stack = [];
  for (let x = 0; x < W; x++) stack.push(x, (H - 1) * W + x);
  for (let y = 0; y < H; y++) stack.push(y * W, y * W + W - 1);
  while (stack.length) {
    const i = stack.pop();
    if (seen[i] || !test(i)) continue;
    seen[i] = 1;
    const x = i % W, y = (i - x) / W;
    if (x > 0) stack.push(i - 1);
    if (x < W - 1) stack.push(i + 1);
    if (y > 0) stack.push(i - W);
    if (y < H - 1) stack.push(i + W);
  }
  return seen;
}

/**
 * Keys `img` over `plate`: per pixel the smallest alpha whose colour,
 * composited over the plate, reproduces the picture (F = (I - (1-α)B) / α).
 * Differences below `dead` (paper grain) are dropped; `solid` forces α = 1.
 */
function keyOut(img, plate, { dead = 6, soft = 8, clear = null, solid = null } = {}) {
  const { W, H } = img;
  const buf = Buffer.alloc(W * H * 4);
  for (let i = 0; i < W * H; i++) {
    if (clear && clear[i]) continue;
    let alpha = 0, d = 0;
    for (let c = 0; c < 3; c++) {
      const I = img.px[i * 3 + c], B = plate.px[i * 3 + c];
      const diff = I - B;
      d = Math.max(d, Math.abs(diff));
      alpha = Math.max(alpha, diff < 0 ? -diff / Math.max(1, B) : diff / Math.max(1, 255 - B));
    }
    alpha = Math.min(1, alpha) * Math.min(1, Math.max(0, (d - dead) / soft));
    if (solid && solid[i]) alpha = 1;
    if (alpha <= 0.02) continue;
    const o = i * 4;
    for (let c = 0; c < 3; c++) {
      const I = img.px[i * 3 + c], B = plate.px[i * 3 + c];
      buf[o + c] = Math.max(0, Math.min(255, Math.round((I - (1 - alpha) * B) / alpha)));
    }
    buf[o + 3] = Math.round(alpha * 255);
  }
  return { W, H, buf };
}

/** Bounding box of the visible pixels of a keyed layer. */
function opaqueBox({ W, H, buf }, min = 10) {
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      if (buf[(y * W + x) * 4 + 3] > min) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
  return [x0, y0, x1, y1];
}

/** Writes a keyed layer, trimmed, as alpha WebP at each width in `widths` (suffix → px). */
async function save(layer, name, widths, quality = 84) {
  const [x0, y0, x1, y1] = opaqueBox(layer);
  const w = x1 - x0 + 1, h = y1 - y0 + 1;
  const raw = await sharp(layer.buf, { raw: { width: layer.W, height: layer.H, channels: 4 } })
    .extract({ left: x0, top: y0, width: w, height: h })
    .raw()
    .toBuffer();
  for (const [suffix, width] of Object.entries(widths)) {
    const file = join(OUT, `${name}${suffix}.webp`);
    await sharp(raw, { raw: { width: w, height: h, channels: 4 } })
      .resize(Math.min(w, width), null, { kernel: "lanczos3" })
      .webp({ quality, alphaQuality: 90, effort: 6, smartSubsample: true })
      .toFile(file);
    const { size } = await stat(file);
    const m = await sharp(file).metadata();
    written.push(`${file}  ${m.width}x${m.height}  ${(size / 1024).toFixed(1)} KB`);
  }
}

/* ------------------------------------------------------------------ */
/* Layers                                                              */
/* ------------------------------------------------------------------ */
const ref = await load(join(SRC, "ref-mobile.png"));

/** Keys a crop whose paper is cream: `hole` marks the layer's own pixels. */
function keyLayer(img, hole, opts) {
  return keyOut(img, pullPush(img, hole), opts);
}

// 1 · The palace in its golden arch frame. Everything not reachable from the
// crop's edge over cream paper is the framed picture (solid); its soft gold
// glow and anti-aliased rim are keyed.
{
  const img = crop(ref, [184, 366, 844, 776]);
  const out = outsideOf(img, (i) => isCream(img, i, { chroma: 46, light: 222 }));
  // the largest enclosed shape only: drop the card border's corners and text
  // that fall into the crop (anything more than the glow's width away)
  const inside = invert(out);
  const core = erode(inside, img.W, img.H, 12);
  const frame = dilate(core, img.W, img.H, 12);
  const hole = dilate(frame, img.W, img.H, 9);
  const clear = invert(hole);
  await save(keyLayer(img, hole, { solid: erode(frame, img.W, img.H, 3), clear }), "frame", { "": 640, "-sm": 420 });
}

// 2 · The peacock feather (the heading's own gold flourish below it is left out).
{
  const img = crop(ref, [334, 42, 642, 163]);
  const hole = dilate(invert(outsideOf(img, (i) => isCream(img, i))), img.W, img.H, 6);
  await save(keyLayer(img, hole), "feather", { "": 300, "-sm": 180 });
}

// 3 · The golden lotus. Per column, the lowest gold run is the card's border:
// it and everything below it is cleared (the border is drawn as SVG). The
// small diamond above the border's dip is kept.
{
  const box = [396, 1280, 630, 1400];
  const img = crop(ref, box);
  const { W, H } = img;
  const gold = (i) => {
    const r = img.px[i * 3], g = img.px[i * 3 + 1], b = img.px[i * 3 + 2];
    return r > 170 && g > 110 && b < 150 && r - b > 85;
  };
  const clear = new Uint8Array(W * H);
  for (let x = 0; x < W; x++) {
    let last = -1;
    for (let y = H - 1; y >= 62; y--)
      if (gold(y * W + x)) {
        while (y > 0 && gold((y - 1) * W + x)) y--;
        last = y;
        break;
      }
    if (last < 0) continue;
    for (let y = Math.max(0, last - 3); y < H; y++) clear[y * W + x] = 1;
  }
  const hole = dilate(invert(outsideOf(img, (i) => isCream(img, i))), W, H, 6);
  for (let i = 0; i < W * H; i++) if (clear[i]) hole[i] = 1;
  await save(keyLayer(img, hole, { clear }), "lotus", { "": 234, "-sm": 150 });
}

console.log(written.join("\n"));
