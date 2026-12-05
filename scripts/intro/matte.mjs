/**
 * Small raster toolkit used to cut the opening-card artwork out of the
 * supplied reference pictures: float RGB buffers, polygon masks, a
 * normalised blur (to paint a "clean plate" of the background behind an
 * object), connected components and colour un-mixing.
 */
import sharp from "sharp";

/** Loads `file` (or a region of it) as float RGB 0..255. */
export async function load(file, box) {
  let img = sharp(file).removeAlpha();
  if (box) img = img.extract(box);
  const { data, info } = await img.raw().toBuffer({ resolveWithObject: true });
  const px = new Float32Array(info.width * info.height * 3);
  for (let i = 0; i < px.length; i++) px[i] = data[i];
  return { px, w: info.width, h: info.height };
}

/** Rasterises SVG markup (in crop coordinates) to a 0..1 coverage mask. */
export async function svgMask(w, h, body, blur = 0) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="#000"/>${body}</svg>`;
  let img = sharp(Buffer.from(svg)).greyscale();
  if (blur) img = img.blur(blur);
  const { data } = await img.raw().toBuffer({ resolveWithObject: true });
  const m = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) m[i] = data[i] / 255;
  return m;
}

/** Polygon (array of [x, y] in absolute reference pixels) → mask in crop coordinates. */
export const poly = (pts, box, fill = "#fff") =>
  `<polygon fill="${fill}" points="${pts.map(([x, y]) => `${x - box.left},${y - box.top}`).join(" ")}"/>`;

/** Separable box blur, `passes` times (≈ gaussian), of a single-channel float buffer. */
export function boxBlur(src, w, h, r, passes = 3) {
  let a = Float32Array.from(src);
  let b = new Float32Array(a.length);
  for (let p = 0; p < passes; p++) {
    for (let y = 0; y < h; y++) {
      let acc = 0;
      const row = y * w;
      for (let x = -r; x <= r; x++) acc += a[row + Math.min(w - 1, Math.max(0, x))];
      for (let x = 0; x < w; x++) {
        b[row + x] = acc / (2 * r + 1);
        acc += a[row + Math.min(w - 1, x + r + 1)] - a[row + Math.max(0, x - r)];
      }
    }
    for (let x = 0; x < w; x++) {
      let acc = 0;
      for (let y = -r; y <= r; y++) acc += b[Math.min(h - 1, Math.max(0, y)) * w + x];
      for (let y = 0; y < h; y++) {
        a[y * w + x] = acc / (2 * r + 1);
        acc += b[Math.min(h - 1, y + r + 1) * w + x] - b[Math.max(0, y - r) * w + x];
      }
    }
  }
  return a;
}

/**
 * Estimates the background behind an object: the average colour of the
 * pixels marked as certainly-background (weight 1), spread by a wide blur
 * and normalised by the blurred weights.
 */
export function cleanPlate({ px, w, h }, weight, r = 24) {
  const n = w * h;
  const out = new Float32Array(n * 3);
  const wb = boxBlur(weight, w, h, r);
  for (let c = 0; c < 3; c++) {
    const ch = new Float32Array(n);
    for (let i = 0; i < n; i++) ch[i] = px[i * 3 + c] * weight[i];
    const bl = boxBlur(ch, w, h, r);
    for (let i = 0; i < n; i++) out[i * 3 + c] = wb[i] > 1e-4 ? bl[i] / wb[i] : 0;
  }
  return out;
}

/** Labels 4-connected components of `alpha > thr`; keeps those ≥ `minFrac` of the largest (plus a soft rim). */
export function keepMainComponents(alpha, w, h, { thr = 0.4, minFrac = 0.02, minArea = 0, rim = 2 } = {}) {
  const n = w * h;
  const lab = new Int32Array(n).fill(-1);
  const sizes = [];
  const stack = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    if (lab[i] !== -1 || alpha[i] <= thr) continue;
    const id = sizes.length;
    let sp = 0, size = 0;
    stack[sp++] = i;
    lab[i] = id;
    while (sp) {
      const j = stack[--sp];
      size++;
      const x = j % w, y = (j / w) | 0;
      const nb = [x > 0 ? j - 1 : -1, x < w - 1 ? j + 1 : -1, y > 0 ? j - w : -1, y < h - 1 ? j + w : -1];
      for (const k of nb) if (k >= 0 && lab[k] === -1 && alpha[k] > thr) { lab[k] = id; stack[sp++] = k; }
    }
    sizes.push(size);
  }
  const big = Math.max(0, ...sizes);
  const keep = sizes.map((s) => s >= big * minFrac && s >= minArea);
  let m = new Float32Array(n);
  for (let i = 0; i < n; i++) m[i] = lab[i] >= 0 && keep[lab[i]] ? 1 : 0;
  // grow the kept area a little so the soft anti-aliased rim survives
  if (rim) {
    const g = boxBlur(m, w, h, rim, 1);
    for (let i = 0; i < n; i++) m[i] = g[i] > 0.01 ? 1 : 0;
  }
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = alpha[i] * m[i];
  return out;
}

/** Fills enclosed holes of `alpha > thr` (pixels not reachable from the border). */
export function fillHoles(alpha, w, h, thr = 0.5) {
  const n = w * h;
  const outside = new Uint8Array(n);
  const stack = [];
  const push = (k) => { if (!outside[k] && alpha[k] <= thr) { outside[k] = 1; stack.push(k); } };
  for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
  while (stack.length) {
    const j = stack.pop();
    const x = j % w, y = (j / w) | 0;
    if (x > 0) push(j - 1);
    if (x < w - 1) push(j + 1);
    if (y > 0) push(j - w);
    if (y < h - 1) push(j + w);
  }
  const out = Float32Array.from(alpha);
  for (let i = 0; i < n; i++) if (!outside[i]) out[i] = 1;
  return out;
}

/**
 * Morphological opening of `alpha` (radius r) inside `region` (0..1 weights):
 * removes thin spurs such as glow streaks touching the object.
 */
export function openAlpha(alpha, w, h, r, region) {
  const bin = new Float32Array(w * h);
  for (let i = 0; i < bin.length; i++) bin[i] = alpha[i] > 0.5 ? 1 : 0;
  const er = boxBlur(bin, w, h, r, 1);
  for (let i = 0; i < bin.length; i++) er[i] = er[i] > 0.97 ? 1 : 0;
  const di = boxBlur(er, w, h, r + 1, 1);
  const out = Float32Array.from(alpha);
  for (let i = 0; i < bin.length; i++) out[i] = alpha[i] * (1 - region[i]) + Math.min(alpha[i], clamp01(di[i] * 2.2)) * region[i];
  return out;
}

/** Replaces the colour of edge pixels (α < 0.97) with the average of nearby opaque pixels. */
export function bleedEdges(rgba, w, h, r = 3, region) {
  const n = w * h;
  const solid = new Float32Array(n);
  for (let i = 0; i < n; i++) solid[i] = rgba[i * 4 + 3] >= 247 ? 1 : 0;
  const wb = boxBlur(solid, w, h, r, 2);
  for (let c = 0; c < 3; c++) {
    const ch = new Float32Array(n);
    for (let i = 0; i < n; i++) ch[i] = rgba[i * 4 + c] * solid[i];
    const bl = boxBlur(ch, w, h, r, 2);
    for (let i = 0; i < n; i++) {
      if (solid[i] || wb[i] < 1e-3 || (region && region[i] < 0.5)) continue;
      rgba[i * 4 + c] = Math.round(bl[i] / wb[i]);
    }
  }
  return rgba;
}

export const clamp01 =(v) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const smooth = (e0, e1, v) => {
  const t = clamp01((v - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};

/**
 * Builds straight RGBA from the observed colour, the clean plate and alpha:
 * F = B + (C − B) / α  (the inverse of C = αF + (1 − α)B).
 */
export function unmix({ px, w, h }, plate, alpha) {
  const out = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const a = alpha[i];
    for (let c = 0; c < 3; c++) {
      const C = px[i * 3 + c], B = plate[i * 3 + c];
      const F = a > 0.04 ? B + (C - B) / Math.max(a, 0.35) : C;
      out[i * 4 + c] = Math.max(0, Math.min(255, Math.round(F)));
    }
    out[i * 4 + 3] = Math.round(clamp01(a) * 255);
  }
  return out;
}

/** Writes RGBA → trimmed, optionally upscaled alpha WebP. Returns the trim offset and size. */
export async function save(rgba, w, h, file, { scale = 1, quality = 86, sharpen = true, trim = true, resizeTo } = {}) {
  let base = sharp(rgba, { raw: { width: w, height: h, channels: 4 } }).png();
  let offset = { left: 0, top: 0, width: w, height: h };
  if (trim) {
    const { info } = await sharp(await base.toBuffer()).trim({ threshold: 1 }).toBuffer({ resolveWithObject: true });
    offset = { left: -(info.trimOffsetLeft || 0), top: -(info.trimOffsetTop || 0), width: info.width, height: info.height };
    base = sharp(await base.toBuffer()).extract(offset).png();
  }
  let img = sharp(await base.toBuffer());
  const width = resizeTo || Math.round(offset.width * scale);
  if (width !== offset.width) img = img.resize({ width, kernel: "lanczos3" });
  if (sharpen && width > offset.width) img = img.sharpen({ sigma: 0.7, m1: 0.5, m2: 1.2 });
  const info = await img.webp({ quality, alphaQuality: 90, effort: 6, smartSubsample: true }).toFile(file);
  return { ...offset, outW: info.width, outH: info.height, size: info.size };
}
