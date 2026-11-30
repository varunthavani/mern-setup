/**
 * Builds the "લગ્નની વિધિઓ" ritual illustrations in public/assets/rituals/.
 *
 *   node scripts/build-ritual-assets.mjs [folder]
 *   (default folder: assets-src/rituals)
 *
 * No separate artwork masters were supplied for this section, only the
 * reference layouts (reference-desktop.png, reference-mobile.png). Each
 * illustration is therefore cut out of the reference: the cream card behind it
 * is flood-filled from the crop's edges and keyed to transparent, edge colours
 * are un-mixed from the cream, stray bits of frame / title pill touching the
 * crop are dropped, and the result is upscaled 2× and encoded as alpha WebP.
 *
 * To swap in an HD master later, put a transparent PNG named after the
 * illustration (e.g. ganesh.png, mandap.png) in the folder: it is used as is
 * (trimmed and resized) instead of the cut-out.
 */
import sharp from "sharp";
import { access, mkdir, stat } from "node:fs/promises";
import { join } from "node:path";

const SRC = process.argv[2] || "assets-src/rituals";
const OUT = "public/assets/rituals";
await mkdir(OUT, { recursive: true });

const DESKTOP = "reference-desktop.png"; // 1794 × 876
const MOBILE = "reference-mobile.png"; // 1024 × 1536

/** Crop boxes (reference pixels) — generous, inside the card, above the title pill. */
const ART = {
  ganesh: { file: DESKTOP, left: 262, top: 262, width: 246, height: 142 },
  mandap: { file: DESKTOP, left: 624, top: 266, width: 210, height: 136 },
  havan: { file: DESKTOP, left: 960, top: 266, width: 222, height: 136 },
  pithi: { file: DESKTOP, left: 1296, top: 284, width: 236, height: 118 },
  vana: { file: DESKTOP, left: 280, top: 540, width: 210, height: 136 },
  garba: { file: DESKTOP, left: 630, top: 540, width: 200, height: 136 },
  fera: { file: DESKTOP, left: 980, top: 532, width: 182, height: 126 },
  hastmelap: { file: DESKTOP, left: 1300, top: 560, width: 238, height: 100 },
  // the larger Ganesha of the mobile reference's detail slide
  "ganesh-lg": { file: MOBILE, left: 96, top: 1160, width: 380, height: 262 },
};

const exists = (p) => access(p).then(() => true, () => false);

/** Cut an illustration off its cream card. Returns a trimmed RGBA PNG buffer. */
async function cutOut({ file, ...box }) {
  const { data: rgb, info } = await sharp(join(SRC, file)).extract(box).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const n = w * h;
  const at = (i, c) => rgb[i * 3 + c];

  // background = per-channel median of the crop's edge pixels
  const edge = [];
  for (let x = 0; x < w; x++) edge.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) edge.push(y * w, y * w + w - 1);
  const bg = [0, 1, 2].map((c) => {
    const v = edge.map((i) => at(i, c)).sort((a, b) => a - b);
    return v[v.length >> 1];
  });
  const dist = new Float32Array(n);
  for (let i = 0; i < n; i++) dist[i] = Math.hypot(at(i, 0) - bg[0], at(i, 1) - bg[1], at(i, 2) - bg[2]);

  // Flood the cream from the edges. Besides the flat cream, the flood follows
  // smooth gradients (the soft glow and blurred foliage behind some pictures)
  // but stops at the crisp outline of the illustration itself.
  const T = 24;
  const GLOW = 90; // furthest from the cream a smooth glow may drift
  const STEP = 6.5; // largest colour step between neighbours inside a glow
  const step = (i, j) => Math.hypot(at(i, 0) - at(j, 0), at(i, 1) - at(j, 1), at(i, 2) - at(j, 2));
  const isBg = new Uint8Array(n);
  const stack = edge.filter((i) => dist[i] < T);
  for (const i of stack) isBg[i] = 1;
  while (stack.length) {
    const i = stack.pop();
    const x = i % w;
    for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
      if (j < 0 || j >= n || isBg[j]) continue;
      if (dist[j] >= T && (dist[j] >= GLOW || step(i, j) >= STEP)) continue;
      isBg[j] = 1;
      stack.push(j);
    }
  }

  // soft alpha in a 2 px band around the flooded cream, solid inside
  const near = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    if (!isBg[i]) continue;
    const x = i % w;
    const y = (i / w) | 0;
    for (let dy = -2; dy <= 2; dy++)
      for (let dx = -2; dx <= 2; dx++) {
        const xx = x + dx;
        const yy = y + dy;
        if (xx >= 0 && xx < w && yy >= 0 && yy < h) near[yy * w + xx] = 1;
      }
  }
  const alpha = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    if (isBg[i]) alpha[i] = 0;
    else if (near[i]) {
      const t = Math.min(1, Math.max(0, (dist[i] - T * 0.7) / (T * 2.4)));
      alpha[i] = t * t * (3 - 2 * t);
    } else alpha[i] = 1;
  }

  // drop opaque islands that touch the crop edge (frame, pill) or are specks
  const label = new Int32Array(n).fill(-1);
  for (let s = 0; s < n; s++) {
    if (label[s] !== -1 || alpha[s] < 0.15) continue;
    const comp = [s];
    label[s] = s;
    let touches = false;
    for (let k = 0; k < comp.length; k++) {
      const i = comp[k];
      const x = i % w;
      const y = (i / w) | 0;
      if (x === 0 || y === 0 || x === w - 1 || y === h - 1) touches = true;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx;
          const yy = y + dy;
          if (xx < 0 || xx >= w || yy < 0 || yy >= h) continue;
          const j = yy * w + xx;
          if (label[j] === -1 && alpha[j] >= 0.15) {
            label[j] = s;
            comp.push(j);
          }
        }
    }
    if (touches || comp.length < 14) for (const i of comp) alpha[i] = 0;
  }
  for (let i = 0; i < n; i++) if (alpha[i] < 0.15) alpha[i] = 0;

  // un-mix the cream from semi-transparent edge pixels
  const out = Buffer.alloc(n * 4);
  for (let i = 0; i < n; i++) {
    const a = alpha[i];
    for (let c = 0; c < 3; c++) {
      const v = a > 0 && a < 1 ? (at(i, c) - bg[c] * (1 - a)) / a : at(i, c);
      out[i * 4 + c] = Math.max(0, Math.min(255, Math.round(v)));
    }
    out[i * 4 + 3] = Math.round(a * 255);
  }
  return sharp(out, { raw: { width: w, height: h, channels: 4 } }).trim({ threshold: 1 }).png().toBuffer();
}

for (const [name, spec] of Object.entries(ART)) {
  const master = join(SRC, `${name}.png`);
  const hd = await exists(master);
  const img = hd ? await sharp(master).trim({ threshold: 1 }).png().toBuffer() : await cutOut(spec);
  const { width } = await sharp(img).metadata();
  // cut-outs are upscaled 2× (HD masters are only ever scaled down)
  const target = hd ? Math.min(width, name === "ganesh-lg" ? 640 : 420) : width * 2;
  let pipe = sharp(img).resize({ width: target, kernel: "lanczos3" });
  if (!hd) pipe = pipe.sharpen({ sigma: 0.7, m1: 0.6, m2: 1.4 });
  const out = join(OUT, `${name}.webp`);
  await pipe.webp({ quality: 86, alphaQuality: 92, effort: 6 }).toFile(out);
  const m = await sharp(out).metadata();
  console.log(`${out}  ${m.width}×${m.height}  ${((await stat(out)).size / 1024).toFixed(1)} KB${hd ? "  (HD master)" : ""}`);
}
