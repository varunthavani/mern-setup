/**
 * Builds the "આભાર" (Thank You) artwork in public/assets/closing/ from the
 * two approved reference renders.
 *
 *   node scripts/build-closing-assets.mjs [folder]   (default assets-src/closing)
 *
 * The folder holds ref-desktop.png (1864 × 843) and ref-mobile.png
 * (941 × 1672). No layered masters were supplied, so each reference is taken
 * apart into a clean plate and the pieces that animate on their own:
 *
 *   plate     the ivory sky, the faded temples, the clouds and the floor glow
 *             (everything below is refilled from the cream around it)
 *   mandap    the carved ivory arch with its Om medallion, and both pillars.
 *             The arch under the peacock feather is rebuilt from its mirror
 *             half, because the arch is symmetric
 *   om        the Om medallion alone (it glows on top of the mandap)
 *   feather   the peacock feather on the arch
 *   bell-l/r  the two hanging temple bells with their chains
 *   leaves-l/r the leaves, jasmine and clouds in the bottom corners
 *   flourish, rule, lotus   the three gold dividers between the lines of text
 *
 * The falling pink petals, the wedding text, the buttons and the page
 * controls are painted out of the plate: those are live on the page.
 *
 * Each layer is keyed over the plate it sits on: per pixel the smallest alpha
 * whose colour, composited over that plate, reproduces the reference. The
 * finished section therefore matches the picture exactly, and each layer can
 * still fade and move on its own.
 *
 * The layers' boxes, in % of their plate, are written to
 * src/sections/closingArt.json.
 */
import sharp from "sharp";
import { mkdir, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";

const SRC = process.argv[2] || "assets-src/closing";
const OUT = "public/assets/closing";
const JSON_OUT = "src/sections/closingArt.json";
const DEBUG = process.env.CLOSING_DEBUG; // folder for mask previews, optional
await mkdir(OUT, { recursive: true });
if (DEBUG) await mkdir(DEBUG, { recursive: true });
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
const copy = (img) => ({ W: img.W, H: img.H, px: new Float32Array(img.px) });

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
  const out = copy(img);
  for (let i = 0; i < img.W * img.H; i++) if (hole[i]) for (let c = 0; c < 3; c++) out.px[i * 3 + c] = prev.col[i * 3 + c];
  return out;
}

/* ------------------------------------------------------------------ */
/* Masks (Uint8Array, 1 = set)                                         */
/* ------------------------------------------------------------------ */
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
const or = (...ms) => ms.reduce((a, b) => a.map((v, i) => (v || b[i] ? 1 : 0)));
const and = (a, b) => a.map((v, i) => (v && b[i] ? 1 : 0));
const minus = (a, b) => a.map((v, i) => (v && !b[i] ? 1 : 0));

/** Fills the enclosed holes of a mask (pixels not reachable from the image border). */
function fillHoles(mask, W, H) {
  const seen = new Uint8Array(W * H);
  const stack = [];
  for (let x = 0; x < W; x++) stack.push(x, (H - 1) * W + x);
  for (let y = 0; y < H; y++) stack.push(y * W, y * W + W - 1);
  while (stack.length) {
    const i = stack.pop();
    if (seen[i] || mask[i]) continue;
    seen[i] = 1;
    const x = i % W, y = (i - x) / W;
    if (x > 0) stack.push(i - 1);
    if (x < W - 1) stack.push(i + 1);
    if (y > 0) stack.push(i - W);
    if (y < H - 1) stack.push(i + W);
  }
  return invert(seen);
}

/** The 4-connected component of `mask` that contains pixel (x, y). */
function component(mask, W, H, x, y) {
  const out = new Uint8Array(W * H);
  const stack = [y * W + x];
  while (stack.length) {
    const i = stack.pop();
    if (out[i] || !mask[i]) continue;
    out[i] = 1;
    const px = i % W, py = (i - px) / W;
    if (px > 0) stack.push(i - 1);
    if (px < W - 1) stack.push(i + 1);
    if (py > 0) stack.push(i - W);
    if (py < H - 1) stack.push(i + W);
  }
  return out;
}

/** Rasterises SVG shapes (polygons as point lists, rects, ellipses) into a mask. */
async function shapes(W, H, list) {
  const body = list
    .map((s) => {
      if (s.poly) return `<polygon points="${s.poly.map((p) => p.join(",")).join(" ")}"/>`;
      if (s.rect) { const [x0, y0, x1, y1] = s.rect; return `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}"/>`; }
      if (s.ellipse) { const [cx, cy, rx, ry] = s.ellipse; return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"/>`; }
      return "";
    })
    .join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="#000"/><g fill="#fff">${body}</g></svg>`;
  const data = await sharp(Buffer.from(svg)).greyscale().raw().toBuffer();
  const m = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) m[i] = data[i] > 127 ? 1 : 0;
  return m;
}
const rectMask = (W, H, [x0, y0, x1, y1]) => {
  const m = new Uint8Array(W * H);
  for (let y = Math.max(0, y0); y < Math.min(H, y1); y++) for (let x = Math.max(0, x0); x < Math.min(W, x1); x++) m[y * W + x] = 1;
  return m;
};
/** A mask of the pixels where `test(r, g, b)` holds. */
const where = (img, test) => {
  const m = new Uint8Array(img.W * img.H);
  for (let i = 0; i < img.W * img.H; i++) m[i] = test(img.px[i * 3], img.px[i * 3 + 1], img.px[i * 3 + 2]) ? 1 : 0;
  return m;
};
/** Mirrors a polygon across the vertical line x = axis. */
const mirror = (poly, axis) => poly.map(([x, y]) => [+(2 * axis - x).toFixed(1), y]).reverse();
const mirrorRect = ([x0, y0, x1, y1], axis) => [Math.round(2 * axis - x1), y0, Math.round(2 * axis - x0), y1];

/* ------------------------------------------------------------------ */
/* Keying and output                                                   */
/* ------------------------------------------------------------------ */
/**
 * Keys `img` over `plate`: per pixel the smallest alpha whose colour,
 * composited over the plate, reproduces the picture (F = (I - (1-α)B) / α).
 * Pixels outside `keep` are left transparent; differences below `dead`
 * (paper grain, fill noise) are dropped.
 */
function keyOut(img, plate, keep, { dead = 4, soft = 6 } = {}) {
  const { W, H } = img;
  const buf = Buffer.alloc(W * H * 4);
  for (let i = 0; i < W * H; i++) {
    if (!keep[i]) continue;
    let alpha = 0, d = 0;
    for (let c = 0; c < 3; c++) {
      const I = img.px[i * 3 + c], B = plate.px[i * 3 + c];
      const diff = I - B;
      d = Math.max(d, Math.abs(diff));
      alpha = Math.max(alpha, diff < 0 ? -diff / Math.max(1, B) : diff / Math.max(1, 255 - B));
    }
    alpha = Math.min(1, alpha) * Math.min(1, Math.max(0, (d - dead) / soft));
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

/** A layer that is the picture itself, with a feathered mask as alpha. */
function solidLayer(img, mask, feather = 2) {
  const { W, H } = img;
  // feather: average the mask over a (2f+1)² box
  const f = feather;
  const buf = Buffer.alloc(W * H * 4);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      let s = 0, n = 0;
      for (let dy = -f; dy <= f; dy++)
        for (let dx = -f; dx <= f; dx++) {
          const xx = x + dx, yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
          s += mask[yy * W + xx]; n++;
        }
      const a = s / n;
      if (a <= 0.02) continue;
      const i = y * W + x, o = i * 4;
      for (let c = 0; c < 3; c++) buf[o + c] = Math.round(img.px[i * 3 + c]);
      buf[o + 3] = Math.round(a * 255);
    }
  return { W, H, buf };
}

function opaqueBox({ W, H, buf }, min = 6) {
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

const pct = (v, of) => +((v / of) * 100).toFixed(3);
async function report(file) {
  const { size } = await stat(file);
  const m = await sharp(file).metadata();
  written.push(`${file}  ${m.width}x${m.height}  ${(size / 1024).toFixed(1)} KB`);
}

/** Writes a full-size layer trimmed to its visible pixels; returns its box in % of the plate. */
async function saveLayer(layer, name, { quality = 86, maxW = null } = {}) {
  const [x0, y0, x1, y1] = opaqueBox(layer);
  const w = x1 - x0 + 1, h = y1 - y0 + 1;
  const file = join(OUT, `${name}.webp`);
  let pipe = sharp(layer.buf, { raw: { width: layer.W, height: layer.H, channels: 4 } }).extract({ left: x0, top: y0, width: w, height: h });
  if (maxW && w > maxW) pipe = sharp(await pipe.png().toBuffer()).resize(maxW, null, { kernel: "lanczos3" });
  await pipe.webp({ quality, alphaQuality: 92, effort: 6, smartSubsample: true }).toFile(file);
  await report(file);
  return { x: pct(x0, layer.W), y: pct(y0, layer.H), w: pct(w, layer.W), h: pct(h, layer.H), pw: w, ph: h };
}

async function savePlate(img, file, quality = 84) {
  const raw = Buffer.alloc(img.W * img.H * 3);
  for (let i = 0; i < raw.length; i++) raw[i] = Math.max(0, Math.min(255, Math.round(img.px[i])));
  const pipe = sharp(raw, { raw: { width: img.W, height: img.H, channels: 3 } });
  await (file.endsWith(".png") ? pipe.png() : pipe.webp({ quality, effort: 6, smartSubsample: true })).toFile(file);
  if (!file.endsWith(".png")) await report(file);
}

async function debugMask(mask, W, H, name) {
  if (!DEBUG) return;
  const raw = Buffer.alloc(W * H);
  for (let i = 0; i < W * H; i++) raw[i] = mask[i] ? 255 : 0;
  await sharp(raw, { raw: { width: W, height: H, channels: 1 } }).png().toFile(join(DEBUG, `${name}.png`));
}

/* ------------------------------------------------------------------ */
/* The two references, traced (pixel coordinates of each picture)      */
/* ------------------------------------------------------------------ */
const REFS = {
  d: {
    file: "ref-desktop.png",
    axisRange: [925, 940],
    // left half of the carved arch: its crest (left → centre), then its underside (centre → left)
    archOuter: [[484, 206], [484, 164], [503, 147], [522, 126], [546, 108], [562, 92], [600, 94], [628, 86], [654, 72], [688, 62], [710, 46], [748, 36], [795, 28], [840, 22], [870, 10], [902, 0], [936, 0]],
    archInner: [[936, 142], [902, 120], [884, 116], [850, 114], [800, 121], [760, 131], [720, 146], [690, 159], [668, 168]],
    // left pillar, capital to plinth (kept clear of the bell beside it)
    pillar: [[484, 166], [668, 166], [668, 186], [608, 204], [608, 320], [622, 332], [622, 736], [484, 736]],
    om: [932, 72, 60, 66],
    feather: [1130, 24, 1213, 140],
    bell: [604, 160, 694, 316],
    leavesL: [0, 455, 480, 843],
    leavesR: [1350, 490, 1864, 843],
    content: [700, 150, 1168, 806],
    buttons: [734, 710, 1136, 804],
    controls: [[6, 4, 80, 74], [1681, 4, 1858, 70]],
    flourish: [744, 156, 1122, 202],
    rule: [804, 344, 1062, 374],
    lotus: [756, 516, 1110, 562],
  },
  m: {
    file: "ref-mobile.png",
    axisRange: [462, 478],
    archOuter: [[14, 448], [14, 396], [32, 380], [52, 366], [78, 343], [98, 320], [128, 302], [158, 279], [193, 255], [223, 237], [253, 217], [288, 202], [328, 194], [362, 186], [388, 164], [428, 152], [446, 148], [474, 146]],
    archInner: [[474, 358], [446, 352], [430, 336], [395, 310], [340, 301], [300, 309], [260, 327], [221, 366], [198, 382], [190, 390]],
    pillar: [[14, 388], [190, 388], [190, 408], [142, 436], [142, 614], [160, 632], [160, 1150], [14, 1150]],
    om: [470, 256, 86, 96],
    feather: [650, 176, 786, 322],
    bell: [126, 386, 226, 612],
    leavesL: [0, 1290, 370, 1672],
    leavesR: [575, 1290, 941, 1672],
    content: [222, 400, 722, 1272],
    buttons: [192, 1160, 738, 1272],
    controls: [[18, 18, 132, 132], [652, 16, 924, 118]],
    flourish: [250, 404, 692, 464],
    rule: [288, 636, 658, 678],
    lotus: [252, 876, 690, 938],
  },
};

/* ------------------------------------------------------------------ */
/* Colour tests                                                        */
/* ------------------------------------------------------------------ */
const chroma = (r, g, b) => Math.max(r, g, b) - Math.min(r, g, b);
// the falling rose petals: pink, light, bluish against the cream
const isPetal = (r, g, b) => r > 200 && r - g > 30 && b >= g - 2;
// anything on the cream that is not paper: text, gold, buttons, icons
const isInk = (r, g, b) => chroma(r, g, b) > 60 || (r + g + b) / 3 < 200;
// leaves (green), jasmine and clouds (near white), buds and flower hearts (yellow)
const isFoliage = (r, g, b) => (g - b > 20 && g - b > 2.2 * (r - g)) || (Math.min(r, g, b) > 236 && b > 230) || (r > 200 && g > 150 && b < 110);
// the peacock plume: green barbs, the blue-black eye; not the arch's ivory and gold
const isPlume = (r, g, b) => (g >= r - 25 && chroma(r, g, b) > 25) || b > r || (r + g + b) / 3 < 110;
// gold and bronze of the bells and their chains
const isBronze = (r, g, b) => chroma(r, g, b) > 100 && r > g && g > b;

/* ------------------------------------------------------------------ */
/* Build one plate and its layers                                      */
/* ------------------------------------------------------------------ */
async function build(key) {
  const R = REFS[key];
  const ref = await load(join(SRC, R.file));
  const { W, H } = ref;
  const rect = (r) => rectMask(W, H, r);

  // 0 · the mirror axis of the mandap: the shift that best matches the
  // pillars with their own reflection
  let axis = 0, best = Infinity;
  const yA = Math.round(H * (key === "d" ? 0.45 : 0.42)), yB = Math.round(H * (key === "d" ? 0.75 : 0.62));
  for (let a2 = R.axisRange[0] * 2; a2 <= R.axisRange[1] * 2; a2++) {
    let s = 0, n = 0;
    const [px0, , px1] = [R.pillar[0][0], 0, R.pillar[2][0]];
    for (let y = yA; y < yB; y += 2)
      for (let x = px0; x < px1; x++) {
        const xm = a2 - x;
        if (xm < 0 || xm >= W) continue;
        for (let c = 0; c < 3; c++) s += Math.abs(ref.px[(y * W + x) * 3 + c] - ref.px[(y * W + xm) * 3 + c]);
        n++;
      }
    if (s / n < best) { best = s / n; axis = a2 / 2; }
  }
  const mirrorPx = (x) => Math.round(2 * axis - x);

  // 1 · paint out the falling petals (not the lotus of the divider)
  const petals = dilate(minus(where(ref, isPetal), rect(R.lotus)), W, H, 3);
  const clean = pullPush(ref, petals);

  // 2 · the peacock feather: where the arch differs from its own mirror image
  const featherBox = rect(R.feather);
  const featherMask = new Uint8Array(W * H);
  for (let y = R.feather[1]; y < R.feather[3]; y++)
    for (let x = R.feather[0]; x < R.feather[2]; x++) {
      const i = y * W + x, j = y * W + mirrorPx(x);
      let d = 0;
      for (let c = 0; c < 3; c++) d = Math.max(d, Math.abs(clean.px[i * 3 + c] - clean.px[j * 3 + c]));
      if (d > 30 && isPlume(clean.px[i * 3], clean.px[i * 3 + 1], clean.px[i * 3 + 2])) featherMask[i] = 1;
    }
  const feather = and(erode(fillHoles(dilate(featherMask, W, H, 4), W, H), W, H, 2), featherBox);
  // the arch with the feather replaced by its mirror half
  const arch = copy(clean);
  for (let i = 0; i < W * H; i++)
    if (feather[i]) {
      const x = i % W, y = (i - x) / W, j = y * W + mirrorPx(x);
      for (let c = 0; c < 3; c++) arch.px[i * 3 + c] = clean.px[j * 3 + c];
    }

  // 3 · rough regions
  const archPoly = [...R.archOuter, ...R.archInner];
  const mandapRough = await shapes(W, H, [
    { poly: archPoly },
    { poly: mirror(archPoly, axis) },
    { poly: R.pillar },
    { poly: mirror(R.pillar, axis) },
  ]);
  const bellRects = [R.bell, mirrorRect(R.bell, axis)];
  const bells = bellRects.map((b) => {
    const bronze = and(fillHoles(dilate(and(where(clean, isBronze), rect(b)), W, H, 3), W, H), rect(b));
    // above the bell's shoulder only the chain's own column is the bell's
    const cx = Math.round((b[0] + b[2]) / 2), shoulder = Math.round(b[1] + 0.4 * (b[3] - b[1]));
    for (let y = b[1]; y < shoulder; y++) for (let x = b[0]; x < b[2]; x++) if (Math.abs(x - cx) > 9) bronze[y * W + x] = 0;
    return component(bronze, W, H, cx, Math.round(b[1] + 0.75 * (b[3] - b[1])));
  });
  const bellsAll = or(...bells);
  const mandap = minus(mandapRough, dilate(bellsAll, W, H, 1));
  const leaves = [R.leavesL, R.leavesR].map((b) =>
    and(erode(fillHoles(dilate(and(where(clean, isFoliage), rect(b)), W, H, 7), W, H), W, H, 3), rect(b))
  );
  // the text and buttons (never the arch's own underside, which reaches into the text's box)
  const content = minus(or(and(dilate(where(clean, isInk), W, H, 7), rect(R.content)), rect(R.buttons)), dilate(mandapRough, W, H, 4));
  const controls = or(...R.controls.map(rect));

  // the mandap's own warm halo belongs to it: the plate is refilled from the
  // cream beyond the halo, and the halo is keyed into the mandap layer
  const others = or(content, dilate(bellsAll, W, H, 3), ...leaves);
  const archOnly = await shapes(W, H, [{ poly: archPoly }, { poly: mirror(archPoly, axis) }]);
  const mandapZone = minus(or(dilate(and(mandap, archOnly), W, H, 22), dilate(mandap, W, H, 6)), others);

  // 4 · the clean plate
  const hole = or(dilate(mandapZone, W, H, 2), dilate(bellsAll, W, H, 4), dilate(feather, W, H, 3), ...leaves.map((m) => dilate(m, W, H, 2)), content, controls);
  const plate = pullPush(clean, hole);
  await savePlate(plate, join(OUT, `plate-${key}.webp`));
  for (const [n, m] of Object.entries({ mandap: mandapZone, feather, bellsAll, content, hole, petals, leavesL: leaves[0], leavesR: leaves[1] })) await debugMask(m, W, H, `${key}-${n}`);

  // 5 · the layers
  const box = {};
  const layers = {};
  const keep = (name, layer) => (layers[name] = layer);
  box.mandap = await saveLayer(keep("mandap", keyOut(arch, plate, mandapZone)), `mandap-${key}`);
  box.om = await saveLayer(solidLayer(arch, await shapes(W, H, [{ ellipse: R.om }]), 3), `om-${key}`);
  box.feather = await saveLayer(keep("feather", keyOut(clean, arch, dilate(feather, W, H, 1))), `feather-${key}`);
  box["bell-l"] = await saveLayer(keep("bell-l", keyOut(clean, plate, bells[0])), `bell-l-${key}`);
  box["bell-r"] = await saveLayer(keep("bell-r", keyOut(clean, plate, bells[1])), `bell-r-${key}`);
  box["leaves-l"] = await saveLayer(keep("leaves-l", keyOut(clean, plate, leaves[0])), `leaves-l-${key}`);
  box["leaves-r"] = await saveLayer(keep("leaves-r", keyOut(clean, plate, leaves[1])), `leaves-r-${key}`);
  for (const name of ["flourish", "rule", "lotus"]) {
    const ink = and(dilate(where(clean, isInk), W, H, 3), rect(R[name]));
    box[name] = await saveLayer(keep(name, keyOut(clean, plate, ink, { dead: 3, soft: 5 })), `${name}-${key}`);
  }

  // 6 · check: the layers over the plate must give back the reference
  // (petals, text, buttons and page controls aside, which are live)
  const comp = copy(plate);
  for (const L of Object.values(layers))
    for (let i = 0; i < W * H; i++) {
      const a = L.buf[i * 4 + 3] / 255;
      if (a) for (let c = 0; c < 3; c++) comp.px[i * 3 + c] = comp.px[i * 3 + c] * (1 - a) + L.buf[i * 4 + c] * a;
    }
  const live = or(content, controls);
  let err = 0, n = 0, bad = 0;
  for (let i = 0; i < W * H; i++) {
    if (live[i]) continue;
    let d = 0;
    for (let c = 0; c < 3; c++) d = Math.max(d, Math.abs(comp.px[i * 3 + c] - clean.px[i * 3 + c]));
    err += d; n++;
    if (d > 12) bad++;
  }
  console.log(`${key}: axis x=${axis}, mean error ${(err / n).toFixed(2)}/255, ${((bad / n) * 100).toFixed(2)}% of pixels off by more than 12`);
  if (DEBUG) await savePlate(comp, join(DEBUG, `composite-${key}.png`));
  // 7 · the falling petals themselves, for the petal sprite: each separate
  // petal keyed over the picture it was painted out of
  const petalCuts = [];
  const seen = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) {
    if (!petals[i] || seen[i]) continue;
    const comp = component(petals, W, H, i % W, Math.floor(i / W));
    let x0 = W, y0 = H, x1 = 0, y1 = 0, area = 0;
    for (let j = 0; j < W * H; j++)
      if (comp[j]) {
        seen[j] = 1; area++;
        const x = j % W, y = (j - x) / W;
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }
    // whole petals only: not cut by the picture's edge, not specks,
    if (area < 180 || x0 < 2 || y0 < 2 || x1 > W - 3 || y1 > H - 3) continue;
    // and never the anti-aliased rim of the maroon text
    const [cx0, cy0, cx1, cy1] = R.content;
    if (x1 > cx0 && x0 < cx1 && y1 > cy0 && y0 < cy1) continue;
    const layer = keyOut(ref, clean, comp, { dead: 3, soft: 5 });
    const w = x1 - x0 + 1, h = y1 - y0 + 1;
    const buf = await sharp(layer.buf, { raw: { width: W, height: H, channels: 4 } }).extract({ left: x0, top: y0, width: w, height: h }).png().toBuffer();
    petalCuts.push({ area, buf });
  }
  return { art: { W, H, axis: pct(axis, W), layers: box }, petalCuts };
}

/** Packs petals into a horizontal atlas of square cells (the format Particles reads). */
async function petalAtlas(cuts, count = 12, cell = 72) {
  const pick = cuts.sort((a, b) => b.area - a.area).slice(0, count);
  const tiles = [];
  for (const [k, c] of pick.entries()) {
    const input = await sharp(c.buf).resize(cell - 8, cell - 8, { fit: "inside", kernel: "lanczos3" }).png().toBuffer();
    const m = await sharp(input).metadata();
    tiles.push({ input, left: k * cell + Math.round((cell - m.width) / 2), top: Math.round((cell - m.height) / 2) });
  }
  const file = join(OUT, "petals.webp");
  await sharp({ create: { width: cell * pick.length, height: cell, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite(tiles)
    .webp({ quality: 86, alphaQuality: 92, effort: 6 })
    .toFile(file);
  await report(file);
  return { src: "/assets/closing/petals.webp", count: pick.length, cell };
}

const art = { unit: "percent of the plate (desktop 1864 × 843, mobile 941 × 1672)" };
const cuts = [];
for (const key of ["d", "m"]) {
  const { art: a, petalCuts } = await build(key);
  art[key] = a;
  cuts.push(...petalCuts);
}
art.petals = await petalAtlas(cuts);
await writeFile(JSON_OUT, JSON.stringify(art, null, 2) + "\n");
console.log(written.join("\n"));
console.log(`wrote ${JSON_OUT}`);
