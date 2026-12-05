/**
 * Builds the Hero Section ("divine royal palace") artwork in
 * public/assets/palace/ from the two approved reference renders.
 *
 *   node scripts/build-palace-assets.mjs [folder]   (default assets-src/hero-v2)
 *
 * The folder holds reference-desktop.png (1672 × 941) and
 * reference-mobile.png (941 × 1672). No layered masters were supplied, so the
 * script separates what has to live as its own layer:
 *
 *   plate-d / plate-m   the palace with the wedding text, the ornaments, the
 *                       Morpichh, the date frame, the chandelier, the falling
 *                       petals, the control pill and the scroll button removed.
 *                       Holes are filled with a pull-push (multi-scale) fill;
 *                       the control pill is replaced by the mirrored top-left
 *                       corner, since the scene is symmetric.
 *   morpichh, divider-1/2/3, flourish, rule
 *                       gold ornaments keyed out of the mobile reference (the
 *                       larger copy) against the clean plate: the minimum alpha
 *                       that reproduces each pixel exactly over the plate, so
 *                       the finished hero matches the reference. 2× Lanczos.
 *   curtain-panel       closed emerald velvet panel with gold embroidery and
 *                       fringe (original SVG), for the curtain-opening reveal.
 *   drape-l/r-d/m       the tied-back drapes with their fringe, tassels and
 *                       corner flowers (the palace behind them is filled by
 *                       reflection), plus a -sheen mask of their velvet.
 *
 * It also writes every layer's position (in % of its plate) to
 * src/sections/palaceArt.json for Welcome.jsx and hero.css.
 */
import sharp from "sharp";
import { mkdir, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";

const SRC = process.argv[2] || "assets-src/hero-v2";
const OUT = "public/assets/palace";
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

const clone = (img) => ({ W: img.W, H: img.H, px: new Float32Array(img.px) });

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
  // colour of each level: S / A, completed from the coarser level
  let prev = null;
  for (let l = levels.length - 1; l >= 0; l--) {
    const { W, H, S, A } = levels[l];
    const col = new Float32Array(W * H * 3);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        const a = Math.min(1, A[i]);
        let up = [0, 0, 0];
        if (prev) {
          // bilinear sample of the coarser level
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
  const out = clone(img);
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

const rectMask = (W, H, rects, pad = 0) => {
  const m = new Uint8Array(W * H);
  for (const [x0, y0, x1, y1] of rects)
    for (let y = Math.max(0, y0 - pad); y <= Math.min(H - 1, y1 + pad); y++)
      for (let x = Math.max(0, x0 - pad); x <= Math.min(W - 1, x1 + pad); x++) m[y * W + x] = 1;
  return m;
};

const dist = (a, i, b, j) => Math.hypot(a.px[i * 3] - b.px[j * 3], a.px[i * 3 + 1] - b.px[j * 3 + 1], a.px[i * 3 + 2] - b.px[j * 3 + 2]);

/** Copies a mirrored patch (source box flipped horizontally) over `box`, feathered. */
function mirrorPatch(img, [x0, y0, x1, y1], feather = 10) {
  const { W } = img;
  const out = clone(img);
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const sx = W - 1 - x;
      const e = Math.min(x - x0, x1 - x, y - y0, y1 - y);
      const a = Math.min(1, e / feather);
      const i = y * W + x, j = y * W + sx;
      for (let c = 0; c < 3; c++) out.px[i * 3 + c] = img.px[i * 3 + c] * (1 - a) + img.px[j * 3 + c] * a;
    }
  return out;
}

/** Pink petal blobs inside the given boxes (dilated), as a hole mask. */
function petalMask(img, boxes) {
  const { W, H } = img;
  const m = new Uint8Array(W * H);
  for (const [x0, y0, x1, y1] of boxes)
    for (let y = Math.max(0, y0 - 8); y <= Math.min(H - 1, y1 + 8); y++)
      for (let x = Math.max(0, x0 - 8); x <= Math.min(W - 1, x1 + 8); x++) {
        const i = y * W + x, r = img.px[i * 3], g = img.px[i * 3 + 1], b = img.px[i * 3 + 2];
        if (r > 150 && r - g > 35 && b > g - 35) m[i] = 1;
      }
  return dilate(m, W, H, 5);
}

/** The scroll button's own pixels: its ring and the strongly gold wings. */
function buttonMask(img, { cx, cy, r, box: [x0, y0, x1, y1] }) {
  const { W, H } = img;
  const m = new Uint8Array(W * H);
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const i = y * W + x, R = img.px[i * 3], G = img.px[i * 3 + 1], B = img.px[i * 3 + 2];
      const ring = Math.hypot(x - cx, y - cy) <= r;
      const gold = R > 170 && G > 100 && R - B > 105 && R >= G;
      const green = G > R && G > B && R < 120;
      if (ring || gold || green) m[i] = 1;
    }
  return dilate(m, W, H, 2);
}

const toSharp = (img) => {
  const buf = Buffer.alloc(img.W * img.H * 3);
  for (let i = 0; i < buf.length; i++) buf[i] = Math.max(0, Math.min(255, Math.round(img.px[i])));
  return sharp(buf, { raw: { width: img.W, height: img.H, channels: 3 } });
};

async function report(file) {
  const { size } = await stat(file);
  const m = await sharp(file).metadata();
  written.push(`${file}  ${m.width}x${m.height}  ${(size / 1024).toFixed(0)} KB`);
}

/**
 * Keys the ornament inside `box` out of `ref` over the clean `plate`:
 * per pixel the smallest alpha whose colour, composited over the plate,
 * reproduces the reference exactly (F = (I - (1-α)B) / α within 0…255).
 */
async function keyOut(ref, plate, [x0, y0, x1, y1], name, { scale = 2, exclude = [], floor = 0.035 } = {}) {
  const w = x1 - x0 + 1, h = y1 - y0 + 1;
  const buf = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const X = x0 + x, Y = y0 + y, i = Y * ref.W + X, o = (y * w + x) * 4;
      if (exclude.some(([a, b, c, d]) => X >= a && X <= c && Y >= b && Y <= d)) continue;
      let alpha = 0;
      for (let c = 0; c < 3; c++) {
        const I = ref.px[i * 3 + c], B = plate.px[i * 3 + c];
        const d = I - B;
        const a = d < 0 ? -d / Math.max(1, B) : d / Math.max(1, 255 - B);
        alpha = Math.max(alpha, a);
      }
      // drop the faint noise of the plate estimate, keep the rest exact
      alpha = alpha < floor ? 0 : Math.min(1, (alpha - floor) / (1 - floor) * 1.0 + floor * (alpha > floor ? 1 : 0));
      if (alpha <= 0) continue;
      for (let c = 0; c < 3; c++) {
        const I = ref.px[i * 3 + c], B = plate.px[i * 3 + c];
        buf[o + c] = Math.max(0, Math.min(255, Math.round((I - (1 - alpha) * B) / alpha)));
      }
      buf[o + 3] = Math.round(alpha * 255);
    }
  const file = join(OUT, `${name}.webp`);
  await sharp(buf, { raw: { width: w, height: h, channels: 4 } })
    .resize(Math.round(w * scale), Math.round(h * scale), { kernel: "lanczos3" })
    .sharpen({ sigma: 0.6 })
    .webp({ quality: 88, alphaQuality: 95, effort: 6 })
    .toFile(file);
  await report(file);
}

/* ------------------------------------------------------------------ */
/* Measurements (pixels of each reference)                             */
/* ------------------------------------------------------------------ */
/*
 * ink      text and ornaments inside the central arch: what differs from the
 *          smooth cream panel inside these boxes is removed from the plate
 * solid    boxes replaced whole (date frame, scroll button, chandelier)
 * layers   cut back out of the reference over the clean plate, so the
 *          finished hero reproduces it: [box, { paint: inner box painted
 *          out first (text, icon, chevron), exclude: boxes left out }]
 */
const REF = {
  d: {
    file: "reference-desktop.png",
    ink: [
      [698, 210, 972, 240], // પરિવારજનોના આશીર્વાદ સાથે
      [732, 240, 942, 256], // divider 1
      [795, 257, 892, 338], // Morpichh
      [706, 332, 952, 404], // Maulik
      [745, 403, 930, 440], // & with its rules
      [704, 430, 972, 509], // Radhika
      [624, 345, 697, 490], // flourish L
      [976, 345, 1048, 490], // flourish R
      [742, 507, 922, 522], // divider 2
      [730, 526, 945, 560], // શુભ લગ્ન આમંત્રણ
      [752, 562, 922, 592], // divider 3
      [632, 582, 1041, 656], // the date frame's soft shadow
    ],
    solid: {
      frame: [642, 591, 1031, 646],
      chandelier: [772, 68, 900, 196],
    },
    layers: {
      frame: [[632, 582, 1041, 656], { paint: [684, 604, 990, 635] }],
      button: [[696, 822, 976, 941], { paint: [818, 860, 854, 889] }],
      chandelier: [[772, 68, 900, 196]],
      morpichh: [[795, 257, 892, 337]],
      "divider-1": [[732, 240, 942, 256]],
      "divider-2": [[742, 507, 922, 522]],
      "divider-3": [[752, 562, 922, 592]],
      "flourish-l": [[624, 345, 697, 490]],
      "flourish-r": [[976, 345, 1048, 490]],
      rule: [[745, 409, 930, 424], { exclude: [[817, 400, 858, 440]] }],
    },
    // the wedding text, for placing the HTML lines (cap box of each line)
    text: {
      eyebrow: [702, 213, 967, 237],
      name1: [715, 335, 945, 400],
      amp: [820, 404, 854, 436],
      name2: [710, 432, 965, 505],
      tagline: [735, 530, 940, 556],
      date: [690, 606, 983, 633], // calendar mark + date
    },
    petals: [[141, 101, 162, 115], [0, 210, 29, 243], [1632, 234, 1664, 269], [474, 383, 495, 405], [1189, 383, 1211, 404], [1171, 415, 1182, 424], [1644, 668, 1671, 702], [131, 716, 164, 748], [27, 735, 55, 763], [1486, 753, 1523, 786]],
    pill: [1470, 8, 1671, 86],
    // inner edge of the left drape, as [y, x] keypoints (fringe, tie-back,
    // tassels, hem, then the foreground roses); the right one mirrors it
    drape: [[0, 190], [85, 280], [200, 245], [300, 190], [360, 145], [400, 100], [430, 82], [460, 86], [570, 88], [600, 100], [700, 112], [760, 145], [790, 232], [830, 272], [940, 292]],
    // scroll button: its ring (a disc) and the gold wings inside the box
    button: { cx: 836, cy: 871, r: 37, box: [696, 822, 976, 941] },
    // light sources painted in the plate: [cx, cy, radius] — glows that the
    // entry kindles and that breathe or flicker afterwards
    lights: {
      chandelier: [836, 150, 92],
      arch: [836, 420, 250],
      lantern: [[430, 280, 58], [1242, 280, 58]],
      stand: [[360, 662, 44], [1312, 662, 44]],
      pillar: [[547, 328, 46], [1125, 328, 46], [320, 332, 40], [1352, 332, 40]],
      crown: [[547, 566, 38], [1125, 566, 38]],
      diya: [[620, 791, 20], [1052, 791, 20], [617, 648, 9], [1055, 648, 9]],
      rangoli: [836, 868, 380],
    },
    water: [742, 640, 930, 832],
  },
  m: {
    file: "reference-mobile.png",
    ink: [
      [294, 494, 650, 528],
      [334, 531, 604, 558],
      [418, 559, 545, 668],
      [300, 662, 628, 757],
      [380, 752, 600, 797],
      [296, 782, 650, 888],
      [198, 682, 290, 856],
      [650, 682, 742, 856],
      [354, 887, 590, 916],
      [326, 922, 618, 972],
      [360, 974, 584, 1016],
      [220, 1004, 723, 1108],
    ],
    solid: {
      frame: [234, 1016, 709, 1094],
      chandelier: [376, 112, 566, 398],
    },
    layers: {
      frame: [[220, 1004, 723, 1108], { paint: [280, 1035, 674, 1078] }],
      button: [[292, 1494, 650, 1660], { paint: [449, 1541, 493, 1576] }],
      chandelier: [[376, 112, 566, 398]],
      morpichh: [[418, 559, 545, 667]],
      "divider-1": [[334, 531, 604, 558]],
      "divider-2": [[354, 887, 590, 916], { exclude: [[354, 870, 456, 894]] }],
      "divider-3": [[360, 974, 584, 1016]],
      "flourish-l": [[198, 682, 290, 856]],
      "flourish-r": [[650, 682, 742, 856]],
      rule: [[380, 760, 600, 781], { exclude: [[444, 750, 492, 800]] }],
    },
    text: {
      eyebrow: [300, 500, 643, 523],
      name1: [310, 667, 617, 753],
      amp: [450, 753, 483, 793],
      name2: [303, 787, 643, 883],
      tagline: [333, 930, 610, 967],
      date: [290, 1040, 655, 1070],
    },
    petals: [[843, 213, 884, 257], [37, 338, 76, 375], [132, 380, 174, 411], [842, 725, 880, 764], [828, 773, 839, 783], [45, 735, 91, 770], [20, 1302, 54, 1334], [690, 1534, 730, 1568]],
    pill: [672, 14, 940, 110],
    drape: [[0, 200], [110, 206], [210, 222], [290, 192], [375, 146], [435, 92], [495, 20], [515, 0], [1360, 0], [1380, 50], [1450, 58], [1500, 150], [1560, 246], [1671, 262]],
    // where the palace behind each drape is taken from (column d of row y,
    // drape edge e): the top drape reflects back and forth within the carved
    // bay beside it (226–378; further in is the plain wall behind the
    // chandelier), the corner flowers mirror the floor just past their edge
    source: (y, e, d) => {
      if (y >= 700) return Math.round(2 * (e + 8) - d);
      const w = 152, v = (226 - d) % (2 * w);
      return 226 + (v > w ? 2 * w - v : v);
    },
    button: { cx: 472, cy: 1559, r: 47, box: [292, 1494, 650, 1660] },
    lights: {
      chandelier: [470, 300, 120],
      arch: [470, 800, 330],
      lantern: [[88, 532, 66], [852, 532, 66]],
      stand: [[133, 1168, 48], [805, 1168, 48]],
      pillar: [[165, 548, 52], [776, 548, 52], [24, 660, 40], [917, 660, 40]],
      crown: [[170, 918, 40], [772, 918, 40]],
      diya: [[218, 1352, 24], [718, 1352, 24], [262, 1130, 12], [680, 1130, 12]],
      rangoli: [470, 1462, 420],
    },
    water: [350, 1128, 592, 1402],
  },
};

/* ------------------------------------------------------------------ */
/* Plates and layers                                                   */
/* ------------------------------------------------------------------ */
const refs = {};
const boxes = { d: {}, m: {} };
for (const [k, R] of Object.entries(REF)) {
  const ref = await load(join(SRC, R.file));
  refs[k] = ref;
  const { W, H } = ref;
  const solid = rectMask(W, H, Object.values(R.solid));
  // per-pixel detection threshold (a 5th number on an ink box raises it,
  // for textured ground such as the marble floor under the scroll button)
  const area = new Float32Array(W * H);
  for (const [x0, y0, x1, y1, thr = 0] of R.ink)
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) area[y * W + x] = Math.max(area[y * W + x] || 1, thr || 1);
  // 1. estimate the panel with everything removed, 2. mark the ink that
  // differs from it, 3. refill only the ink (+ solid boxes and petals)
  let est = pullPush(ref, solid.map((v, i) => v | (area[i] > 0 ? 1 : 0)));
  let hole;
  for (const t of [15, 9]) {
    const ink = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) if (area[i] && dist(ref, i, est, i) > Math.max(t, area[i])) ink[i] = 1;
    const grown = dilate(ink, W, H, 3);
    const pet = petalMask(ref, R.petals);
    const btn = buttonMask(ref, R.button);
    hole = grown.map((v, i) => v | solid[i] | pet[i] | btn[i]);
    est = pullPush(ref, hole);
  }
  let plate = mirrorPatch(est, R.pill, 14);

  // The tied-back drapes (with fringe, tassels and corner flowers) become
  // their own layers, so wide screens can keep them at the screen edges.
  // Behind them the palace is filled by mirroring the neighbouring bay
  // (valance, arches and floor continue when a wide screen uncovers it).
  {
    const edge = new Float32Array(H);
    for (let y = 0; y < H; y++) {
      let j = 0;
      while (j < R.drape.length - 2 && R.drape[j + 1][0] < y) j++;
      const [ya, xa] = R.drape[j], [yb, xb] = R.drape[j + 1];
      edge[y] = xa + ((xb - xa) * Math.min(1, Math.max(0, (y - ya) / Math.max(1, yb - ya))));
    }
    const alphaAt = (d, e) => Math.min(1, Math.max(0, (e - d) / 5 + 0.5));
    const bare = clone(plate);
    const maxE = Math.ceil(Math.max(...edge)) + 4;
    const drapes = { l: Buffer.alloc(maxE * H * 4), r: Buffer.alloc(maxE * H * 4) };
    const sheen = { l: Buffer.alloc(maxE * H * 4, 255), r: Buffer.alloc(maxE * H * 4, 255) };
    for (let y = 0; y < H; y++)
      for (let d = 0; d < maxE; d++) {
        const a = alphaAt(d, edge[y]);
        if (a <= 0) continue;
        // mirror across a vertical line just past the drape, so swags,
        // pillars and floor lines stay straight when uncovered
        const sd = Math.min(W - 1, R.source ? R.source(y, edge[y], d) : Math.round(2 * (maxE + 6) - d));
        for (const side of ["l", "r"]) {
          const x = side === "l" ? d : W - 1 - d;
          const sx = side === "l" ? sd : W - 1 - sd;
          const i = y * W + x, si = y * W + sx;
          const o = (y * maxE + (side === "l" ? d : maxE - 1 - d)) * 4;
          const r = plate.px[i * 3], g = plate.px[i * 3 + 1], b = plate.px[i * 3 + 2];
          drapes[side][o] = r; drapes[side][o + 1] = g; drapes[side][o + 2] = b;
          drapes[side][o + 3] = Math.round(a * 255);
          const green = g - Math.max(r, b), dark = 255 - (r + g + b) / 3;
          sheen[side][o + 3] = Math.round(a * 255 * Math.max(0, Math.min(1, (green - 6) / 18)) * Math.max(0, Math.min(1, (dark - 110) / 40)));
          for (let c = 0; c < 3; c++) bare.px[i * 3 + c] = plate.px[i * 3 + c] * (1 - a) + plate.px[si * 3 + c] * a;
        }
      }
    for (const side of ["l", "r"]) {
      const df = join(OUT, `drape-${side}-${k}.webp`);
      await sharp(drapes[side], { raw: { width: maxE, height: H, channels: 4 } }).webp({ quality: 84, alphaQuality: 90, effort: 6 }).toFile(df);
      await report(df);
      const sf = join(OUT, `drape-${side}-${k}-sheen.webp`);
      await sharp(sheen[side], { raw: { width: maxE, height: H, channels: 4 } }).blur(1).resize(Math.round(maxE / 2), Math.round(H / 2)).webp({ quality: 60, alphaQuality: 70 }).toFile(sf);
      await report(sf);
      boxes[k][`drape-${side}`] = side === "l" ? [0, 0, maxE - 1, H - 1] : [W - maxE, 0, W - 1, H - 1];
    }
    plate = bare;
  }
  const file = join(OUT, `plate-${k}.webp`);
  await toSharp(plate).webp({ quality: 84, effort: 6, smartSubsample: true }).toFile(file);
  await report(file);

  for (const [name, [box, opt = {}]] of Object.entries(R.layers)) {
    let src = ref;
    if (opt.paint) src = pullPush(ref, rectMask(W, H, [opt.paint]));
    // the chandelier and frames are shown at about the reference size;
    // the ornaments get a 2× upscale for high-density screens
    const scale = ["frame", "button", "chandelier"].includes(name) ? (k === "m" ? 1.5 : 1.25) : 2;
    await keyOut(src, plate, box, `${name}-${k}`, { scale, exclude: opt.exclude || [] });
    boxes[k][name] = box;
  }
}
/* ------------------------------------------------------------------ */
/* Fountain water masks: the bright, colourless falls and spray         */
/* ------------------------------------------------------------------ */
for (const k of ["d", "m"]) {
  const ref = refs[k];
  const [x0, y0, x1, y1] = REF[k].water;
  const w = x1 - x0 + 1, h = y1 - y0 + 1;
  const rgba = Buffer.alloc(w * h * 4, 255);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y0 + y) * ref.W + x0 + x;
      const r = ref.px[i * 3], g = ref.px[i * 3 + 1], b = ref.px[i * 3 + 2];
      const lum = (r + g + b) / 3, sat = Math.max(r, g, b) - Math.min(r, g, b);
      const v = Math.max(0, Math.min(1, (lum - 205) / 30)) * Math.max(0, Math.min(1, (70 - sat) / 30));
      rgba[(y * w + x) * 4 + 3] = Math.round(v * 255);
    }
  const file = join(OUT, `water-mask-${k}.webp`);
  await sharp(rgba, { raw: { width: w, height: h, channels: 4 } }).blur(0.6).webp({ quality: 70, alphaQuality: 80 }).toFile(file);
  await report(file);
  boxes[k].water = REF[k].water;
}

/* ------------------------------------------------------------------ */
/* Closed emerald velvet panel (curtain-opening reveal), original SVG  */
/* ------------------------------------------------------------------ */
{
  const W = 900, H = 1600;
  const folds = [];
  for (let x = 0, k = 0; x < W - 60; k++) {
    const w = 44 + ((k * 37) % 39);
    folds.push(`<rect x="${x}" width="${w + 1}" height="${H}" fill="url(#fold)"/>`);
    x += w;
  }
  // gold embroidered band along the leading (inner) edge: a vine of lotus buds
  const band = [];
  for (let y = 30; y < H; y += 64) {
    band.push(`<path d="M${W - 52} ${y} c 16 10 16 26 0 36 c -16 -10 -16 -26 0 -36z" fill="url(#gold)" opacity=".9"/>`);
    band.push(`<path d="M${W - 52} ${y + 36} q -14 14 0 28 q 14 -14 0 -28" fill="none" stroke="#e8c877" stroke-width="2" opacity=".75"/>`);
    band.push(`<circle cx="${W - 52}" cy="${y + 18}" r="3.4" fill="#fff0c2" opacity=".85"/>`);
  }
  const fringe = [];
  for (let y = 12; y < H; y += 22) fringe.push(`<g transform="translate(${W - 10} ${y})"><line x1="0" y1="0" x2="0" y2="9" stroke="#c99a3e" stroke-width="1.5"/><circle cy="12" r="5" fill="url(#bead)"/></g>`);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    <defs>
      <linearGradient id="fold" x1="0" x2="1">
        <stop offset="0" stop-color="#06180e"/>
        <stop offset=".24" stop-color="#0f2b19"/>
        <stop offset=".52" stop-color="#1d5234"/>
        <stop offset=".7" stop-color="#143d27"/>
        <stop offset="1" stop-color="#061a0f"/>
      </linearGradient>
      <linearGradient id="shade" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#000" stop-opacity=".4"/>
        <stop offset=".22" stop-color="#000" stop-opacity="0"/>
        <stop offset=".82" stop-color="#000" stop-opacity="0"/>
        <stop offset="1" stop-color="#000" stop-opacity=".5"/>
      </linearGradient>
      <linearGradient id="gold" x1="0" x2="1">
        <stop offset="0" stop-color="#8a6526"/><stop offset=".4" stop-color="#f5d995"/>
        <stop offset=".65" stop-color="#c69a43"/><stop offset="1" stop-color="#7a5620"/>
      </linearGradient>
      <radialGradient id="bead" cx=".35" cy=".35" r=".7">
        <stop offset="0" stop-color="#fff3c4"/><stop offset=".5" stop-color="#e0b25a"/><stop offset="1" stop-color="#8a6022"/>
      </radialGradient>
      <filter id="pile" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="1.1 .08" numOctaves="2" seed="11"/>
        <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .2 0"/>
        <feComposite in2="SourceGraphic" operator="in"/>
      </filter>
    </defs>
    <rect width="${W}" height="${H}" fill="#0c2616"/>
    ${folds.join("")}
    <rect width="${W}" height="${H}" fill="#000" filter="url(#pile)"/>
    <rect width="${W}" height="${H}" fill="url(#shade)"/>
    <rect x="${W - 78}" width="52" height="${H}" fill="#0b2414"/>
    <rect x="${W - 80}" width="3" height="${H}" fill="url(#gold)"/>
    <rect x="${W - 27}" width="4" height="${H}" fill="url(#gold)"/>
    ${band.join("")}
    ${fringe.join("")}
  </svg>`;
  const file = join(OUT, "curtain-panel.webp");
  await sharp(Buffer.from(svg)).webp({ quality: 80, alphaQuality: 90 }).toFile(file);
  await report(file);
}

/* ------------------------------------------------------------------ */
/* Positions for the component (percent of each plate)                 */
/* ------------------------------------------------------------------ */
const pct = (k, [x0, y0, x1, y1]) => {
  const { W, H } = refs[k];
  const r = (v) => Math.round(v * 1000) / 1000;
  return { x: r((x0 / W) * 100), y: r((y0 / H) * 100), w: r(((x1 - x0 + 1) / W) * 100), h: r(((y1 - y0 + 1) / H) * 100) };
};
const art = { unit: "percent of the plate (desktop 1672 × 941, mobile 941 × 1672)" };
for (const k of ["d", "m"]) {
  art[k] = { W: refs[k].W, H: refs[k].H, layers: {}, text: {} };
  for (const [n, b] of Object.entries(boxes[k])) art[k].layers[n] = pct(k, b);
  for (const [n, b] of Object.entries(REF[k].text)) art[k].text[n] = pct(k, b);
  // lights: centre x/y in % of the plate, radius in % of the plate height
  const L = (c) => ({ x: +((c[0] / refs[k].W) * 100).toFixed(2), y: +((c[1] / refs[k].H) * 100).toFixed(2), r: +((c[2] / refs[k].H) * 100).toFixed(2) });
  art[k].lights = {};
  for (const [n, v] of Object.entries(REF[k].lights)) art[k].lights[n] = Array.isArray(v[0]) ? v.map(L) : L(v);
}
await writeFile("src/sections/palaceArt.json", JSON.stringify(art, null, 2) + "\n");

console.log(written.join("\n"));
