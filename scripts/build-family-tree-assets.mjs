/**
 * Builds the "અમારો પરિવાર – વંશવૃક્ષ" (Family Tree) artwork in
 * public/assets/family-tree/ from the two approved reference renders.
 *
 *   node scripts/build-family-tree-assets.mjs [folder]   (default assets-src/family-tree)
 *
 * The folder holds reference-desktop.png (1672 × 941) and
 * reference-mobile.png (1024 × 1536). No layered masters were supplied, so the
 * layers that cannot be reused from the other sections are cut out of them:
 *
 *   tree           the groom's tree of the desktop picture: trunk, branches,
 *                  leaves, grass and root flowers. The nameplates and the
 *                  maroon title frame are found by their closed gold borders
 *                  and painted out (bark is filled along the trunk, the rest
 *                  with a pull-push fill), since live HTML nameplates sit there.
 *   corner         the golden arch corner with its flowers and the navy and
 *                  cream curtain (desktop, right side; mirrored for the left)
 *   peacock        the peacock with its flowers (desktop, right side)
 *   diya, flame    the brass diya and its flame (mobile picture)
 *   couple         the groom and bride sketch of the couple frame (mobile)
 *
 * Each layer is keyed out over a clean background plate: the reference with
 * the layer's own pixels refilled from the cream around them. Per pixel the
 * smallest alpha that reproduces the reference over that plate is kept, so
 * the layers look the same on the section's cream background as in the
 * picture. Everything else in the section (nameplates, title frames, crowns,
 * icons, couple frame, ornaments, background) is SVG/CSS with live text, or
 * reuses existing assets (temple bell, lantern, chhatri).
 *
 * Positions of the nameplate holes (in % of the tree) are written to
 * src/sections/familyTreeArt.json so the HTML nameplates cover them.
 */
import sharp from "sharp";
import { mkdir, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";

const SRC = process.argv[2] || "assets-src/family-tree";
const OUT = "public/assets/family-tree";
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
  const out = clone(img);
  for (let i = 0; i < img.W * img.H; i++) if (hole[i]) for (let c = 0; c < 3; c++) out.px[i * 3 + c] = prev.col[i * 3 + c];
  return out;
}

/**
 * Bark fill: each hole pixel is interpolated between the nearest known pixels
 * straight above and below it, so the trunk's vertical streaks run on through
 * the hole. With `fromBelow` the pixel below is carried upwards (for a trunk
 * that disappears under a plate and does not come out above it).
 */
const isBark = (r, g, b) => r > g && g > b && r - b > 55 && (r + g + b) / 3 < 205;

function barkFill(img, hole, fromBelow = false) {
  const { W, H } = img;
  const out = clone(img);
  const filledMask = new Uint8Array(W * H);
  const at = (x, y, c) => img.px[(y * W + x) * 3 + c];
  const bark = (x, y) => y >= 0 && y < H && isBark(at(x, y, 0), at(x, y, 1), at(x, y, 2));
  for (let x = 0; x < W; x++)
    for (let y = 0; y < H; y++) {
      if (!hole[y * W + x]) continue;
      let y1 = y;
      while (y1 < H && hole[y1 * W + x]) y1++;
      const up = y - 1, down = y1;
      // only where the hole really lies over the trunk
      if (!bark(x, down) || (!fromBelow && !bark(x, up))) {
        y = y1;
        continue;
      }
      for (let yy = y; yy < y1; yy++) {
        filledMask[yy * W + x] = 1;
        const t = fromBelow || up < 0 ? 1 : down >= H ? 0 : (yy - up) / (down - up);
        for (let c = 0; c < 3; c++) {
          const a = up >= 0 ? at(x, up, c) : at(x, Math.min(H - 1, down), c);
          const b = down < H ? at(x, down, c) : a;
          out.px[(yy * W + x) * 3 + c] = a * (1 - t) + b * t;
        }
      }
      y = y1;
    }
  return { out, filledMask };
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
const erode = (mask, W, H, r) => {
  const inv = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) inv[i] = mask[i] ? 0 : 1;
  const d = dilate(inv, W, H, r);
  for (let i = 0; i < W * H; i++) inv[i] = d[i] ? 0 : 1;
  return inv;
};

const inRects = (x, y, rects) => rects.some(([a, b, c, d]) => x >= a && x <= c && y >= b && y <= d);

/** Pixels that look like the cream background (light, low chroma). */
function bgCandidates(img, { protect = [], hole = null, chroma = 78, light = 196 } = {}) {
  const { W, H } = img;
  const m = new Uint8Array(W * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (hole && hole[i]) continue;
      if (inRects(x, y, protect)) continue;
      const r = img.px[i * 3], g = img.px[i * 3 + 1], b = img.px[i * 3 + 2];
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      if (mx - mn < chroma && (r + g + b) / 3 > light && r >= g && g >= b - 4) m[i] = 1;
    }
  return erode(m, W, H, 2);
}

/**
 * Keys `img` over `plate`: per pixel the smallest alpha whose colour,
 * composited over the plate, reproduces the picture (F = (I - (1-α)B) / α).
 * Differences below `dead` (paper grain) are dropped; `solid` forces α = 1;
 * `darkOnly` keeps only what is darker than the plate (ink on a lit panel).
 */
function keyOut(img, plate, { dead = 7, soft = 9, clear = null, solid = null, darkOnly = false } = {}) {
  const { W, H } = img;
  const buf = Buffer.alloc(W * H * 4);
  for (let i = 0; i < W * H; i++) {
    if (clear && clear[i]) continue;
    let alpha = 0, d = 0;
    for (let c = 0; c < 3; c++) {
      const I = img.px[i * 3 + c], B = plate.px[i * 3 + c];
      const diff = darkOnly ? Math.min(0, I - B) : I - B;
      d = Math.max(d, Math.abs(diff));
      const a = diff < 0 ? -diff / Math.max(1, B) : diff / Math.max(1, 255 - B);
      alpha = Math.max(alpha, a);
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

/** Bounding box of the opaque pixels of a keyed layer. */
function opaqueBox({ W, H, buf }, min = 36) {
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

async function report(file) {
  const { size } = await stat(file);
  const m = await sharp(file).metadata();
  written.push(`${file}  ${m.width}x${m.height}  ${(size / 1024).toFixed(0)} KB`);
}

/**
 * Writes a keyed layer as alpha WebP at `scales` (name → scale), trimmed to
 * its opaque box unless `trim` is false. Returns the trimmed box.
 */
async function save(layer, name, scales, { trim = true, flop = false, quality = 86 } = {}) {
  const box = trim ? opaqueBox(layer) : [0, 0, layer.W - 1, layer.H - 1];
  const [x0, y0, x1, y1] = box;
  const w = x1 - x0 + 1, h = y1 - y0 + 1;
  for (const [suffix, scale] of Object.entries(scales)) {
    let s = sharp(layer.buf, { raw: { width: layer.W, height: layer.H, channels: 4 } }).extract({ left: x0, top: y0, width: w, height: h });
    // extract + resize in one pipeline needs a materialised buffer
    const raw = await s.raw().toBuffer();
    s = sharp(raw, { raw: { width: w, height: h, channels: 4 } }).resize(Math.round(w * scale), Math.round(h * scale), { kernel: "lanczos3" });
    if (scale > 1) s = s.sharpen({ sigma: 0.55 });
    if (flop) s = s.flop();
    const file = join(OUT, `${name}${suffix}.webp`);
    await s.webp({ quality, alphaQuality: 92, effort: 6, smartSubsample: true }).toFile(file);
    await report(file);
  }
  return box;
}

/** Debug preview of a hole mask over the picture (only with DEBUG=1). */
async function debugMask(img, mask, name) {
  if (!process.env.DEBUG) return;
  const buf = Buffer.alloc(img.W * img.H * 3);
  for (let i = 0; i < img.W * img.H; i++)
    for (let c = 0; c < 3; c++) buf[i * 3 + c] = mask[i] ? (c === 0 ? 255 : 40) : img.px[i * 3 + c];
  await sharp(buf, { raw: { width: img.W, height: img.H, channels: 3 } }).png().toFile(join(process.env.DEBUG_DIR || ".", `${name}.png`));
}

/* ------------------------------------------------------------------ */
/* Nameplate masks                                                     */
/* ------------------------------------------------------------------ */
const isGold = (r, g, b) => r > 170 && g > 110 && b < 150 && r - b > 85 && r - g > 12 && r - g < 110;

/*
 * The plates' outlines, in a 200 × 120 box. The same paths draw the HTML
 * nameplates (src/sections/familyTree/shapes.js), so a hole painted out here
 * is covered by the plate drawn there.
 */
import { PLATE_PATH, PENDANT_PATH, BANNER_PATH } from "../src/sections/familyTree/shapes.js";

/** Rasterises the plate outlines (grown by `grow` px) over a W × H crop. */
async function shapeMask(W, H, shapes, grow) {
  const paths = shapes
    .map(({ d, box: [x0, y0, x1, y1] }) => {
      const sx = (x1 - x0 + 1) / 200, sy = (y1 - y0 + 1) / 120;
      return `<path d="${d}" transform="translate(${x0} ${y0}) scale(${sx} ${sy})" fill="#fff" stroke="#fff" stroke-width="${grow * 2}" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>`;
    })
    .join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="#000"/>${paths}</svg>`;
  const { data } = await sharp(Buffer.from(svg)).greyscale().raw().toBuffer({ resolveWithObject: true });
  const m = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) m[i] = data[i] > 60 ? 1 : 0;
  return m;
}

/* ------------------------------------------------------------------ */
/* Measurements (pixels of each reference)                             */
/* ------------------------------------------------------------------ */
const D = {
  tree: [30, 118, 815, 878],
  // the plates painted out of the tree: [shape, box] (title frame, members)
  plates: {
    title: ["banner", [314, 100, 567, 226]],
    grandparents: ["plate", [311, 229, 584, 384]],
    father: ["plate", [178, 365, 418, 524]],
    mother: ["plate", [478, 365, 716, 521]],
    sib1: ["pendant", [70, 546, 242, 691]],
    sib2: ["pendant", [234, 546, 406, 691]],
    sib3: ["pendant", [408, 546, 598, 693]],
    sib4: ["pendant", [586, 546, 770, 691]],
  },
  // bark under these plates is continued along the trunk
  // diyas standing at the grass's ends: the grass fades out softly there
  // [box, side the grass is on]
  fade: [[[214, 790, 262, 890], "r"], [[560, 820, 645, 941], "l"]],
  // [box, carry the trunk up from below only]
  bark: [[[426, 300, 478, 392], true], [[368, 520, 540, 702], false]],
  // not part of the tree: peacock, diyas, couple frame, palace, title
  // flourishes, the curtain and bells of the left corner
  clear: [[0, 680, 168, 941], [158, 796, 226, 890], [645, 676, 836, 941], [626, 776, 645, 941], [762, 505, 836, 720], [490, 40, 640, 128], [0, 0, 126, 290], [0, 290, 70, 480], [120, 90, 262, 204], [600, 90, 836, 190], [700, 90, 836, 240], [805, 150, 836, 430]],
  corner: [1362, 0, 1671, 446],
  // the corner's curtain and arch: never taken for background
  cornerSolid: [[1545, 120, 1671, 290], [1612, 290, 1671, 446], [1575, 0, 1671, 100]],
  // the tree's leaves inside the corner's box
  cornerClear: [[1362, 190, 1532, 300], [1362, 300, 1596, 446], [1580, 420, 1628, 446]],
  // the hanging bells, painted out (the section hangs the site's own temple
  // bell there so they can swing): [chain box, bell box]
  bells: [
    [[1428, 22, 1437, 80], [1409, 73, 1455, 129]],
    [[1468, 40, 1479, 122], [1450, 117, 1498, 167]],
    [[1508, 84, 1519, 150], [1492, 145, 1536, 197]],
    [[1621, 284, 1632, 342], [1607, 335, 1647, 377]],
  ],
  peacock: [1496, 692, 1671, 940],
  peacockClear: [[1400, 912, 1598, 941], [1496, 790, 1513, 890], [1496, 890, 1506, 941]],
  peacockProtect: [[1506, 838, 1604, 924]],
};
const M = {
  diya: [737, 1372, 802, 1466],
  flameSplit: 1418,
  couple: [410, 1262, 610, 1376],
  // the frame's border arcs in the sketch's top corners
  coupleClear: [[410, 1262, 450, 1300], [578, 1262, 610, 1300], [505, 1262, 530, 1272]],
};

const desk = await load(join(SRC, "reference-desktop.png"));
const mob = await load(join(SRC, "reference-mobile.png"));
const art = { unit: "% of the tree layer", plates: {} };

/* ---------- tree ---------- */
{
  const [tx0, ty0] = D.tree;
  const img = crop(desk, D.tree);
  const { W, H } = img;
  const PATHS = { plate: PLATE_PATH, pendant: PENDANT_PATH, banner: BANNER_PATH, crown: "M0 60C0 0 200 0 200 60C200 120 0 120 0 60Z" };
  const shapes = [];
  for (const [key, [shape, [x0, y0, x1, y1]]] of Object.entries(D.plates)) {
    shapes.push({ d: PATHS[shape], box: [x0 - tx0, y0 - ty0, x1 - tx0, y1 - ty0] });
    art.plates[key] = {
      x: +(((x0 - tx0) / W) * 100).toFixed(2),
      y: +(((y0 - ty0) / H) * 100).toFixed(2),
      w: +(((x1 - x0 + 1) / W) * 100).toFixed(2),
      h: +(((y1 - y0 + 1) / H) * 100).toFixed(2),
    };
  }
  // grown by the plates' soft glow and shadow
  const holeD = await shapeMask(W, H, shapes, 7);
  await debugMask(img, holeD, "tree-holes");

  // bark: the trunk runs on under the plates; every other hole is left
  // transparent, since the live nameplates cover it
  const filled = clone(img);
  const barkHole = new Uint8Array(W * H);
  for (const [rect, fromBelow] of D.bark) {
    const m = new Uint8Array(W * H);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) if (holeD[y * W + x] && inRects(x + tx0, y + ty0, [rect])) m[y * W + x] = 1;
    const { out: f, filledMask } = barkFill(img, m, fromBelow);
    for (let i = 0; i < W * H; i++) {
      barkHole[i] = barkHole[i] && filledMask[i] ? 1 : filledMask[i] ? 1 : 0;
      if (filledMask[i]) for (let c = 0; c < 3; c++) filled.px[i * 3 + c] = f.px[i * 3 + c];
    }
  }

  // clean background plate under the tree
  const clearRects = D.clear.map(([a, b, c, d]) => [a - tx0, b - ty0, c - tx0, d - ty0]);
  const cand = bgCandidates(img, { hole: holeD });
  const plate = pullPush(img, Uint8Array.from(cand, (v) => 1 - v));
  const clear = new Uint8Array(W * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (inRects(x, y, clearRects) || (holeD[i] && !barkHole[i])) clear[i] = 1;
    }
  const layer = keyOut(filled, plate, { clear });
  for (const [[x0, y0, x1, y1], side] of D.fade)
    for (let Y = y0; Y <= y1; Y++)
      for (let X = x0; X <= x1; X++) {
        const t = (X - x0) / (x1 - x0);
        const k = side === "r" ? t : 1 - t;
        const o = ((Y - ty0) * W + (X - tx0)) * 4 + 3;
        layer.buf[o] = Math.round(layer.buf[o] * k * k);
      }
  const box = await save(layer, "tree", { "": 1.5, "-sm": 0.78 }, { trim: true });
  // plate boxes relative to the trimmed tree
  const [bx0, by0, bx1, by1] = box;
  const tw = bx1 - bx0 + 1, th = by1 - by0 + 1;
  for (const p of Object.values(art.plates)) {
    const X = (p.x / 100) * W - bx0, Y = (p.y / 100) * H - by0;
    p.w = +((((p.w / 100) * W) / tw) * 100).toFixed(2);
    p.h = +((((p.h / 100) * H) / th) * 100).toFixed(2);
    p.x = +((X / tw) * 100).toFixed(2);
    p.y = +((Y / th) * 100).toFixed(2);
  }
  art.tree = { w: Math.round(tw * 1.5), h: Math.round(th * 1.5) };
}

/* ---------- corner, bells ---------- */
{
  const [cx0, cy0] = D.corner;
  const img = crop(desk, D.corner);
  const { W, H } = img;
  const rel = (r) => [r[0] - cx0, r[1] - cy0, r[2] - cx0, r[3] - cy0];
  const solidRects = D.cornerSolid.map(rel);
  const cand = bgCandidates(img, { protect: solidRects });
  const plate = pullPush(img, Uint8Array.from(cand, (v) => 1 - v));

  // bells: painted out of the corner; their chain tops and lengths are kept
  // so the section hangs its own bells in the same places
  const bellHole = new Uint8Array(W * H);
  art.bells = [];
  for (const [chain, bell] of D.bells) {
    for (const r of [chain, bell].map(rel))
      for (let y = Math.max(0, r[1]); y <= Math.min(H - 1, r[3]); y++) for (let x = r[0]; x <= r[2]; x++) bellHole[y * W + x] = 1;
    // mirrored (the corner is flopped into the left one)
    art.bells.push({ x: W - 1 - ((chain[0] + chain[2]) / 2 - cx0), y: chain[1] - cy0, h: bell[3] - chain[1], w: bell[2] - bell[0] });
  }
  const bellHoleD = dilate(bellHole, W, H, 2);
  const noBells = clone(img);
  const fill = pullPush(img, bellHoleD);
  for (let i = 0; i < W * H; i++) if (bellHoleD[i]) for (let c = 0; c < 3; c++) noBells.px[i * 3 + c] = fill.px[i * 3 + c];
  const clear = new Uint8Array(W * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (inRects(x + cx0, y + cy0, D.cornerClear)) clear[i] = 1;
    }
  const layer = keyOut(noBells, plate, { clear });
  const box = await save(layer, "corner", { "": 1.5, "-sm": 0.8 }, { trim: false, flop: true });
  art.corner = { w: W, h: H };
  void box;
}

/* ---------- peacock ---------- */
{
  const [px0, py0] = D.peacock;
  const img = crop(desk, D.peacock);
  const { W, H } = img;
  const rel = ([a, b, c, d]) => [a - px0, b - py0, c - px0, d - py0];
  // the warmer floor counts as background; the white flower does not
  const cand = bgCandidates(img, { chroma: 100, light: 180, protect: D.peacockProtect.map(rel) });
  const plate = pullPush(img, Uint8Array.from(cand, (v) => 1 - v));
  const clear = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (inRects(x + px0, y + py0, D.peacockClear)) clear[y * W + x] = 1;
  const layer = keyOut(img, plate, { clear });
  const [, , bx1, by1] = await save(layer, "peacock", { "": 1.6, "-sm": 0.9 }, { trim: true });
  void bx1; void by1;
}

/* ---------- diya and flame (mobile) ---------- */
{
  const img = crop(mob, M.diya);
  const { W, H } = img;
  const cand = bgCandidates(img, { chroma: 70, light: 200 });
  const plate = pullPush(img, Uint8Array.from(cand, (v) => 1 - v));
  const split = M.flameSplit - M.diya[1];
  const below = new Uint8Array(W * H), above = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) (((i / W) | 0) < split ? below : above)[i] = 1; // clear masks
  for (let y = 1446 - M.diya[1]; y < H; y++) for (let x = 0; x < 14; x++) below[y * W + x] = 1; // a leaf
  const body = keyOut(img, plate, { clear: below });
  const flame = keyOut(img, plate, { clear: above, dead: 10 });
  const bb = opaqueBox(body), fb = opaqueBox(flame);
  await save(body, "diya", { "": 2 }, { trim: true });
  await save(flame, "flame", { "": 2 }, { trim: true });
  art.diya = {
    w: bb[2] - bb[0] + 1,
    h: bb[3] - bb[1] + 1,
    flame: { x: fb[0] - bb[0], y: fb[1] - bb[1], w: fb[2] - fb[0] + 1, h: fb[3] - fb[1] + 1 },
  };
}

/* ---------- couple sketch (mobile) ---------- */
{
  const img = crop(mob, M.couple);
  const { W, H } = img;
  // keyed against one flat ivory: the panel's soft shading drops out and
  // only the sepia ink and the turban and veil tints remain
  const plate = clone(img);
  for (let i = 0; i < W * H; i++) plate.px.set([255, 247, 234], i * 3);
  // the gold frame border crossing the top is not part of the sketch
  const clear = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) {
    const r = img.px[i * 3], g = img.px[i * 3 + 1], b = img.px[i * 3 + 2];
    const X = M.couple[0] + (i % W), Y = M.couple[1] + ((i / W) | 0);
    if ((isGold(r, g, b) && r > 215 && g > 160) || inRects(X, Y, M.coupleClear)) clear[i] = 1;
  }
  const layer = keyOut(img, plate, { clear: dilate(clear, W, H, 1), dead: 64, soft: 30, darkOnly: true });
  const box = await save(layer, "couple", { "": 2.2 }, { trim: true });
  art.couple = { w: box[2] - box[0] + 1, h: box[3] - box[1] + 1 };
}

await writeFile("src/sections/familyTreeArt.json", JSON.stringify(art, null, 2) + "\n");
console.log(written.join("\n"));
console.log(JSON.stringify(art, null, 1));
