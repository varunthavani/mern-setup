/**
 * Builds the golden lotus section divider in public/assets/divider/ from the
 * approved master artwork (gold & emerald on a cream page).
 *
 *   node scripts/build-divider-assets.mjs [master.png]
 *   (default master: assets-src/divider/divine-divider.png)
 *
 * The master is opaque, so the cream page is lifted out with a colour-to-alpha
 * un-blend against a smoothly estimated background: every pixel is treated as
 * gold/emerald paint laid over cream at some opacity, and the least opacity
 * that explains it is kept. Soft shadows and glints therefore survive as true
 * translucency instead of leaving a cream halo. The result is cropped to the
 * ornament (aspect ratio untouched) and written as one transparent WebP.
 */
import sharp from "sharp";
import { mkdir, stat } from "node:fs/promises";

const SRC = process.argv[2] || "assets-src/divider/divine-divider.png";
const OUT = "public/assets/divider";
const WIDTH = 1600; // ≈ 2× the largest on-screen width (see divider.css)
await mkdir(OUT, { recursive: true });

const { data: rgb, info } = await sharp(SRC).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: W, height: H } = info;

/* ---------- 1. smooth background field ---------- */
// Average the clearly-cream pixels of each cell, then fill the cells the
// ornament covers from their neighbours and interpolate bilinearly.
const CELL = 24;
const GW = Math.ceil(W / CELL), GH = Math.ceil(H / CELL);
const ref = [254, 248, 239];
const grid = new Array(GW * GH).fill(null);
for (let gy = 0; gy < GH; gy++)
  for (let gx = 0; gx < GW; gx++) {
    const sum = [0, 0, 0];
    let n = 0;
    for (let y = gy * CELL; y < Math.min(H, (gy + 1) * CELL); y++)
      for (let x = gx * CELL; x < Math.min(W, (gx + 1) * CELL); x++) {
        const i = (y * W + x) * 3;
        if (Math.abs(rgb[i] - ref[0]) < 9 && Math.abs(rgb[i + 1] - ref[1]) < 9 && Math.abs(rgb[i + 2] - ref[2]) < 9) {
          sum[0] += rgb[i]; sum[1] += rgb[i + 1]; sum[2] += rgb[i + 2]; n++;
        }
      }
    if (n > CELL * CELL * 0.6) grid[gy * GW + gx] = sum.map((s) => s / n);
  }
for (let pass = 0; grid.includes(null) && pass < 200; pass++) {
  const next = grid.slice();
  for (let gy = 0; gy < GH; gy++)
    for (let gx = 0; gx < GW; gx++) {
      if (grid[gy * GW + gx]) continue;
      const acc = [0, 0, 0];
      let n = 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const v = grid[(gy + dy) * GW + gx + dx];
        if (gx + dx >= 0 && gx + dx < GW && gy + dy >= 0 && gy + dy < GH && v) {
          acc[0] += v[0]; acc[1] += v[1]; acc[2] += v[2]; n++;
        }
      }
      if (n) next[gy * GW + gx] = acc.map((s) => s / n);
    }
  grid.splice(0, grid.length, ...next);
}
const cellAt = (gx, gy) => grid[Math.min(GH - 1, Math.max(0, gy)) * GW + Math.min(GW - 1, Math.max(0, gx))] || ref;
function bgAt(x, y) {
  const fx = x / CELL - 0.5, fy = y / CELL - 0.5;
  const x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
  const a = cellAt(x0, y0), b = cellAt(x0 + 1, y0), c = cellAt(x0, y0 + 1), d = cellAt(x0 + 1, y0 + 1);
  return [0, 1, 2].map((k) => (a[k] * (1 - tx) + b[k] * tx) * (1 - ty) + (c[k] * (1 - tx) + d[k] * tx) * ty);
}

/* ---------- 2. colour-to-alpha ---------- */
const NOISE = 0.045; // paper grain below this opacity is dropped
const out = Buffer.alloc(W * H * 4);
for (let y = 0; y < H; y++)
  for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 3, o = (y * W + x) * 4;
    const bg = bgAt(x, y);
    let a = 0;
    for (let k = 0; k < 3; k++) {
      const p = rgb[i + k], b = bg[k];
      // brighter-than-page glints: the cream is already near white, so damp
      // the tiny headroom or paper grain would read as opaque specks
      const ak = p < b ? (b - p) / b : (p - b) / Math.max(255 - b, 64);
      if (ak > a) a = ak;
    }
    a = Math.min(1, Math.max(0, (a - NOISE) / (1 - NOISE)));
    // soft knee so the very faintest shadow fades out smoothly
    if (a < 0.12) a = a * (a / 0.12);
    if (a <= 0.004) continue;
    for (let k = 0; k < 3; k++) out[o + k] = Math.round(Math.min(255, Math.max(0, bg[k] + (rgb[i + k] - bg[k]) / a)));
    out[o + 3] = Math.round(a * 255);
  }

/* ---------- 2b. solid interiors ---------- */
// The lotus petals are pale gold, close to the page colour, so the un-blend
// alone would leave them half see-through. Anything the gold outlines fully
// enclose is paint, not page: flood the page in from the edges and make every
// pixel it cannot reach opaque, in its original colour.
const SOLID = 0.45 * 255;
const outside = new Uint8Array(W * H);
const queue = new Int32Array(W * H);
let qh = 0, qt = 0;
const seed = (p) => {
  if (!outside[p] && out[p * 4 + 3] < SOLID) { outside[p] = 1; queue[qt++] = p; }
};
for (let x = 0; x < W; x++) { seed(x); seed((H - 1) * W + x); }
for (let y = 0; y < H; y++) { seed(y * W); seed(y * W + W - 1); }
while (qh < qt) {
  const p = queue[qh++], x = p % W;
  if (x > 0) seed(p - 1);
  if (x < W - 1) seed(p + 1);
  if (p >= W) seed(p - W);
  if (p < W * (H - 1)) seed(p + W);
}
for (let p = 0; p < W * H; p++)
  if (!outside[p] && out[p * 4 + 3] < 255) {
    out.set([rgb[p * 3], rgb[p * 3 + 1], rgb[p * 3 + 2], 255], p * 4);
  }

/* ---------- 3. crop to the ornament ---------- */
let x0 = W, y0 = H, x1 = -1, y1 = -1;
for (let y = 0; y < H; y++)
  for (let x = 0; x < W; x++)
    if (out[(y * W + x) * 4 + 3] > 10) {
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
const PAD = 6;
const box = {
  left: Math.max(0, x0 - PAD),
  top: Math.max(0, y0 - PAD),
  width: Math.min(W, x1 + PAD + 1) - Math.max(0, x0 - PAD),
  height: Math.min(H, y1 + PAD + 1) - Math.max(0, y0 - PAD),
};
// keep the ornament optically centred: equal room left and right of the lotus
const cx = W / 2;
const half = Math.max(cx - box.left, box.left + box.width - cx);
box.left = Math.max(0, Math.round(cx - half));
box.width = Math.min(W - box.left, Math.round(half * 2));

const file = `${OUT}/divine-divider.webp`;
await sharp(out, { raw: { width: W, height: H, channels: 4 } })
  .extract(box)
  .resize({ width: WIDTH, kernel: "lanczos3" })
  .webp({ quality: 90, alphaQuality: 100, effort: 6, smartSubsample: true })
  .toFile(file);

const meta = await sharp(file).metadata();
console.log(`crop ${box.width}×${box.height} at ${box.left},${box.top} (aspect ${(box.width / box.height).toFixed(3)})`);
console.log(`${file}  ${meta.width}×${meta.height}  ${((await stat(file)).size / 1024).toFixed(1)} KB`);
// where the lotus sits inside the cropped image (for the glow in divider.css)
console.log(`lotus centre ≈ ${(((cx - box.left) / box.width) * 100).toFixed(1)}% x, ${(((345 - box.top) / box.height) * 100).toFixed(1)}% y`);
