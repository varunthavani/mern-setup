/**
 * Builds the opening-card ("કંકોત્રી") artwork in public/assets/intro/.
 *
 *   node scripts/build-intro-assets.mjs [folder]
 *   (default folder: assets-src/intro)
 *
 * Only the laptop and mobile reference pictures were supplied for this screen
 * (reference-desktop.png 1672×941, reference-mobile.png 941×1672). Like the
 * rituals and gallery sections, the pieces that cannot be drawn convincingly
 * in code are cut out of the reference:
 *
 *   hand-radha / hand-krishna  the two divine hands (desktop reference)
 *   morpichh                   the peacock feather and its jewel (mobile reference)
 *   medallion                  the scalloped gold medallion, with the names
 *                              painted out so they can be real HTML text
 *   leaves-tl / leaves-r       the out-of-focus leaves in the corners
 *
 * Each cut-out is keyed against a "clean plate" of the background behind it,
 * its colours are un-mixed from that background, then it is trimmed,
 * upscaled 2× (Lanczos and a light sharpen) and encoded as alpha WebP.
 *
 * The card panels (sage board, embossed vines and lotuses, double gold
 * border, cusped arch) are drawn in code at the two card proportions — see
 * scripts/intro/card.mjs. The ribbon, aura, mandala, dividers and particles
 * are CSS/inline SVG. The lamps reuse the hero's hanging lantern.
 *
 * Each cut-out's position in its reference is written to
 * src/sections/intro/introArt.json.
 */
import sharp from "sharp";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { load, svgMask, poly, cleanPlate, keepMainComponents, fillHoles, unmix, save, openAlpha, bleedEdges, clamp01, smooth } from "./intro/matte.mjs";
import { cardFace } from "./intro/card.mjs";

const SRC = process.argv[2] || "assets-src/intro";
const OUT = "public/assets/intro";
const DESKTOP = join(SRC, "reference-desktop.png");
const MOBILE = join(SRC, "reference-mobile.png");
await mkdir(OUT, { recursive: true });

const art = {};
const log = (name, r) => console.log(`${join(OUT, name).padEnd(40)} ${r.outW}×${r.outH}  ${(r.size / 1024).toFixed(1)} KB`);
const greenness = (px, i) => px[i * 3 + 1] - Math.max(px[i * 3], px[i * 3 + 2]);
const dist = (px, plate, i) => Math.hypot(px[i * 3] - plate[i * 3], px[i * 3 + 1] - plate[i * 3 + 1], px[i * 3 + 2] - plate[i * 3 + 2]);

/* ------------------------------------------------------------------------ */
/*  The hands                                                               */
/* ------------------------------------------------------------------------ */
/**
 * box      crop in the desktop reference
 * outline  generous polygon around the arm (tight only where it crosses the
 *          card, whose gold lines and glow are the same colours as the jewellery)
 * band     x-range of the card's gold border, crossed by the wrist: its gold lines
 *          key as "hand", so there the wrist edges are joined with straight lines
 * wrist    [top, bottom] of the wrist just left and right of the band
 */
const HANDS = {
  "hand-radha": {
    box: { left: 140, top: 272, width: 570, height: 400 },
    outline: [
      [197, 292], [262, 278], [340, 284], [384, 300], [425, 326], [470, 338], [493, 340],
      [532, 344], [572, 350], [604, 352], [642, 370], [674, 398], [694, 428], [692, 452], [668, 462],
      [648, 470], [625, 468], [600, 460], [576, 450], [532, 450], [493, 462], [436, 478], [404, 600], [332, 646], [244, 664], [150, 664], [150, 318], [196, 306],
    ],
    band: [492, 533],
    wrist: [[367, 433], [363, 437]],
    cardSide: 1,
    tip: [673, 437],
  },
  "hand-krishna": {
    box: { left: 972, top: 246, width: 486, height: 296 },
    outline: [
      [1140, 346], [1100, 348], [1060, 356], [1028, 376], [996, 408], [982, 434], [986, 454], [1008, 466],
      [1034, 490], [1062, 480], [1090, 462], [1140, 457], [1182, 466], [1214, 472], [1222, 534], [1302, 536],
      [1306, 478], [1456, 478], [1456, 252], [1330, 258], [1280, 300], [1182, 336],
    ],
    band: [1139, 1182],
    wrist: [[362, 438], [362, 434]],
    cardSide: -1,
    tip: [998, 437],
  },
};

for (const [name, H] of Object.entries(HANDS)) {
  const { box } = H;
  const img = await load(DESKTOP, box);
  const { px, w, h } = img;
  const n = w * h;
  const inside = await svgMask(w, h, poly(H.outline, box), 0.8);

  // certainly background: clearly green, or outside the outline
  const bgW = new Float32Array(n);
  for (let i = 0; i < n; i++) bgW[i] = greenness(px, i) > 9 || inside[i] < 0.05 ? 1 : 0;
  const plate = cleanPlate(img, bgW, 18);

  const alpha = new Float32Array(n);
  const card = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const gBg = plate[i * 3 + 1] - Math.max(plate[i * 3], plate[i * 3 + 2]);
    const aG = clamp01((gBg - greenness(px, i)) / Math.max(12, gBg + 16));
    const aD = smooth(22, 70, dist(px, plate, i));
    alpha[i] = Math.max(aG, aD) * inside[i];
    // the golden aura the fingertips touch is not part of the hand
    const x = i % w + box.left;
    const onCard = H.cardSide > 0 ? x > H.band[1] : x < H.band[0];
    if (onCard) {
      card[i] = 1;
      const r = px[i * 3], g = px[i * 3 + 1], b = px[i * 3 + 2];
      const glow = r > 190 && b < r * 0.72 ? smooth(0.79, 0.86, g / r) : 0;
      // nor is the olive shadow the hand casts on the card
      const shadow = greenness(px, i) > -4 && r + g + b < 330 ? 1 : 0;
      alpha[i] *= (1 - glow) * (1 - shadow);
    }
  }

  // the wrist where it crosses the card's gold border
  // (its gold lines key as "hand"), so the wrist's upper and lower edges are
  // taken just outside the band and joined with straight lines across it.
  const [b0, b1] = H.band.map((v) => v - box.left);
  const [[tA, bA], [tB, bB]] = H.wrist.map((p) => p.map((v) => v - box.top));
  for (let x = b0 - 2; x <= b1 + 2; x++) {
    const t = (x - (b0 - 3)) / (b1 - b0 + 6);
    const top = tA + (tB - tA) * t, bot = bA + (bB - bA) * t;
    for (let y = 0; y < h; y++) alpha[y * w + x] = clamp01(Math.min(y - top + 0.5, bot - y + 0.5));
  }

  let a = keepMainComponents(alpha, w, h, { thr: 0.45, minFrac: 0.004, minArea: 40 });
  a = fillHoles(a, w, h, 0.5);
  // over the card: shave off thin glow streaks and give the rim the skin's colour
  a = openAlpha(a, w, h, 2, card);
  a = keepMainComponents(a, w, h, { thr: 0.3, minFrac: 0.01, rim: 1 });
  const rgba = bleedEdges(unmix(img, plate, a), w, h, 3, card);
  const r = await save(rgba, w, h, join(OUT, `${name}.webp`), { scale: 2 });
  log(`${name}.webp`, r);
  const left = box.left + r.left, top = box.top + r.top;
  art[name] = { ref: "desktop", left, top, width: r.width, height: r.height, tip: [H.tip[0] - left, H.tip[1] - top] };
  const sm = await save(rgba, w, h, join(OUT, `${name}-sm.webp`), { resizeTo: Math.round(r.width * 1.1) });
  log(`${name}-sm.webp`, sm);
}

/* ------------------------------------------------------------------------ */
/*  Morpichh — the peacock feather and the jewel that pins it               */
/* ------------------------------------------------------------------------ */
{
  // The fine barbs at the feather's edge are the same yellow-green as the
  // lit sage card behind them, so no key separates them cleanly. Instead the
  // dense vane with its eye, and the jewel, are cut with soft hand-drawn
  // masks, and the flowing barbs around them are drawn in code (thin curved
  // strokes along the shaft, in the reference's golds and greens).
  const box = { left: 300, top: 330, width: 380, height: 336 };
  const S = 2;
  const core = [
    [476, 597], [462, 572], [452, 540], [452, 505], [462, 470], [482, 442], [510, 420], [545, 404], [580, 394],
    [606, 391], [614, 405], [612, 440], [604, 480], [590, 520], [570, 550], [540, 575], [505, 590],
  ];
  const jewel = [
    [470, 584], [481, 597], [497, 601], [504, 612], [498, 624], [484, 629], [477, 645], [470, 650], [463, 645],
    [456, 629], [442, 624], [435, 612], [442, 601], [459, 597],
  ];
  const cut = async (pts, blur) => {
    const img = await load(MOBILE, box);
    const m = await svgMask(img.w, img.h, poly(pts, box), blur);
    const rgba = Buffer.alloc(img.w * img.h * 4);
    for (let i = 0; i < img.w * img.h; i++) {
      for (let c = 0; c < 3; c++) rgba[i * 4 + c] = img.px[i * 3 + c];
      rgba[i * 4 + 3] = Math.round(m[i] * 255);
    }
    return sharp(rgba, { raw: { width: img.w, height: img.h, channels: 4 } }).resize({ width: img.w * S, kernel: "lanczos3" }).png().toBuffer();
  };

  // shaft: quadratic from the jewel to the tip
  const P0 = [472, 606], C = [498, 535], P2 = [610, 390];
  const Q = (t) => [0, 1].map((k) => (1 - t) * (1 - t) * P0[k] + 2 * (1 - t) * t * C[k] + t * t * P2[k]);
  const dQ = (t) => [0, 1].map((k) => 2 * (1 - t) * (C[k] - P0[k]) + 2 * t * (P2[k] - C[k]));
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const golds = ["#E8B93F", "#F4D46E", "#D9A62C", "#C9C23F", "#A9B932", "#F0C850"];
  const greens = ["#6E9A1E", "#5C8A18", "#86A82A", "#4F7D16"];
  const f2 = (v) => (v - 0).toFixed(1);
  let strokes = "";
  const barb = (t, side, len, ang, droop, col, width, op) => {
    const p = Q(t), d = dQ(t), L = Math.hypot(...d);
    const T = [d[0] / L, d[1] / L], N = [-T[1] * side, T[0] * side];
    const a = (ang * Math.PI) / 180;
    const dir = [Math.cos(a) * T[0] + Math.sin(a) * N[0], Math.cos(a) * T[1] + Math.sin(a) * N[1]];
    // leaves the shaft heading for the tip, then sweeps outwards and droops
    const c1 = [p[0] + T[0] * len * 0.28 + N[0] * len * 0.08, p[1] + T[1] * len * 0.28 + N[1] * len * 0.08];
    const c2 = [p[0] + dir[0] * len * 0.72, p[1] + dir[1] * len * 0.72 + droop * 0.3];
    const e = [p[0] + dir[0] * len, p[1] + dir[1] * len + droop];
    const X = (q) => `${f2((q[0] - box.left) * S)} ${f2((q[1] - box.top) * S)}`;
    strokes += `<path d="M${X(p)} C${X(c1)} ${X(c2)} ${X(e)}" stroke="${col}" stroke-width="${(width * S).toFixed(2)}" stroke-opacity="${op.toFixed(2)}" fill="none" stroke-linecap="round"/>`;
  };
  // a dense green fringe that softens the vane's edge …
  for (const side of [-1, 1])
    for (let k = 0; k < 90; k++) {
      const t = 0.06 + (0.9 * k) / 90 + rnd() * 0.008;
      const len = 30 + 26 * Math.sin(Math.PI * Math.min(1, t + 0.1)) * (0.7 + rnd() * 0.5);
      barb(t, side, len, 30 + (1 - t) * 26 + rnd() * 12, 4 + rnd() * 8, greens[(k + (side > 0 ? 1 : 0)) % greens.length], 0.8 + rnd() * 0.6, 0.7 + rnd() * 0.25);
    }
  // … and the long flowing golden strands
  for (const side of [-1, 1])
    for (let k = 0; k < 64; k++) {
      const t = 0.03 + (0.9 * k) / 64 + rnd() * 0.012;
      const reach = side < 0 ? 128 : 108;
      const len = reach * (0.4 + 0.8 * Math.sin(Math.PI * (0.16 + t * 0.66))) * (0.75 + rnd() * 0.4);
      const ang = 24 + (1 - t) * 44 + rnd() * 12;
      const col = rnd() < 0.2 ? greens[k % greens.length] : golds[(k * 7 + (side > 0 ? 3 : 0)) % golds.length];
      barb(t, side, len, ang, 6 + (1 - t) * 30 + rnd() * 12, col, 0.55 + rnd() * 0.55, 0.65 + rnd() * 0.35);
    }
  const W = box.width * S, H = box.height * S;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs><filter id="g" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="0.6"/></filter></defs><g filter="url(#g)">${strokes}</g></svg>`;
  const composed = await sharp(Buffer.from(svg))
    .composite([{ input: await cut(core, 2.2) }, { input: await cut(jewel, 0.9) }])
    .raw()
    .toBuffer();
  const r = await save(composed, W, H, join(OUT, "morpichh.webp"), { quality: 88, sharpen: false });
  log("morpichh.webp", r);
  art.morpichh = { ref: "mobile", left: box.left + r.left / S, top: box.top + r.top / S, width: r.width / S, height: r.height / S };
}

/* ------------------------------------------------------------------------ */
/*  The golden medallion, without the names                                 */
/* ------------------------------------------------------------------------ */
{
  // Measured in the mobile reference: centre (470.7, 823.1), plain disc
  // r ≈ 150, scalloped border out to r ≈ 192, one scallop every 12°. The hands,
  // the jewel and the ribbon overlap parts of the border, so a clean stretch
  // of three scallops (dip to dip, 104.25°–141.5° clockwise from the top) is
  // repeated ten times around. The disc is rebuilt from its median colour at
  // each radius, which paints out the names and fleurons.
  const cx = 470.7, cy = 823.1, R_DISC = 147, R_RIM = 159, R_OUT = 192, A0 = 104.25, A1 = 141.5, REPEAT = 10;
  const S = 2;
  const { data, info } = await sharp(MOBILE).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const sample = (x, y) => {
    const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
    const out = [0, 0, 0];
    for (const [dx, dy, k] of [[0, 0, (1 - fx) * (1 - fy)], [1, 0, fx * (1 - fy)], [0, 1, (1 - fx) * fy], [1, 1, fx * fy]]) {
      const i = ((y0 + dy) * info.width + x0 + dx) * 3;
      for (let c = 0; c < 3; c++) out[c] += data[i + c] * k;
    }
    return out;
  };
  const at = (r, deg) => sample(cx + Math.sin((deg * Math.PI) / 180) * r, cy - Math.cos((deg * Math.PI) / 180) * r);

  // median colour of the plain gold at each radius (text and fleurons are darker)
  const profile = [];
  for (let r = 0; r <= R_RIM + 3; r++) {
    const vals = [[], [], []];
    const steps = Math.max(24, Math.round(r * 4));
    for (let k = 0; k < steps; k++) {
      const c = at(r, (k / steps) * 360);
      if (r < R_DISC && c[0] + c[1] + c[2] < 560) continue;
      for (let j = 0; j < 3; j++) vals[j].push(c[j]);
    }
    profile.push(vals.map((v) => (v.length ? v.sort((a, b) => a - b)[v.length >> 1] : null)));
  }
  for (let r = 1; r < profile.length; r++) if (profile[r][0] == null) profile[r] = profile[r - 1];
  for (let r = profile.length - 2; r >= 0; r--) if (profile[r][0] == null) profile[r] = profile[r + 1];
  // soften the per-radius steps so the disc shows no rings
  const smoothProfile = profile.map((_, r) => [0, 1, 2].map((c) => {
    let acc = 0, n = 0;
    const K = r < R_DISC - 6 ? 9 : 1;
    for (let k = -K; k <= K; k++) if (profile[r + k] && (r < R_DISC - 6) === (r + k < R_DISC - 6)) { acc += profile[r + k][c]; n++; }
    return acc / n;
  }));

  // Beyond the scallops lies the aura, the same gold as the border, so the
  // scallops' edge is found geometrically: the dark shadow line that rims
  // each scallop, searched outwards at every angle of the clean sector.
  const edgeAt = new Map();
  const edge = (deg) => {
    const key = Math.round(deg * 20);
    if (!edgeAt.has(key)) {
      let rb = 178;
      for (let r = 172; r < 194; r += 0.5) {
        const c = at(r, key / 20);
        if (c[0] < 165) { rb = r; break; }
      }
      edgeAt.set(key, rb);
    }
    return edgeAt.get(key);
  };
  // a 1° closing removes hairline notches where the shadow line is broken
  const edgeClosed = (deg) => {
    let m = 0;
    for (let k = -10; k <= 10; k++) m = Math.max(m, Math.min(edge(deg + k * 0.05 - 0.5), edge(deg + k * 0.05 + 0.5)));
    return Math.max(edge(deg), m);
  };

  const D = Math.ceil(R_OUT * 2 * S) + 4;
  const rgba = Buffer.alloc(D * D * 4);
  const span = A1 - A0, slot = 360 / REPEAT;
  let seed = 3;
  const noise = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5);
  for (let Y = 0; Y < D; Y++)
    for (let X = 0; X < D; X++) {
      const dx = (X + 0.5 - D / 2) / S, dy = (Y + 0.5 - D / 2) / S;
      const r = Math.hypot(dx, dy);
      if (r > R_OUT + 1) continue;
      const deg = ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360;
      const f = ((((deg - A0) % slot) + slot) % slot) / slot;
      const src = A0 + f * span;
      // cross-fade the first 1.5° of each repeat with the scallop that
      // follows the sector in the reference, so the joins do not show
      const XF = 1.5 / span;
      let ring = at(r, src);
      let rb = edgeClosed(src);
      if (f < XF) {
        const k = smooth(0, 1, f / XF), alt = at(r, A1 + f * span), rbAlt = edgeClosed(A1 + f * span);
        ring = ring.map((v, c) => alt[c] * (1 - k) + v * k);
        rb = rbAlt * (1 - k) + rb * k;
      }
      const a = clamp01(rb + 0.6 - r);
      const ri = Math.min(smoothProfile.length - 1, r);
      const pr = smoothProfile[Math.floor(ri)];
      const n = noise() * 5;
      const disc = [pr[0] + n, pr[1] + n, pr[2] + n * 0.8];
      const t = smooth(R_RIM - 2, R_RIM + 1, r);
      const i = (Y * D + X) * 4;
      for (let c = 0; c < 3; c++) rgba[i + c] = Math.max(0, Math.min(255, Math.round(disc[c] * (1 - t) + ring[c] * t)));
      rgba[i + 3] = Math.round(a * 255);
    }
  const r = await save(rgba, D, D, join(OUT, "medallion.webp"), { quality: 88, sharpen: false, trim: false });
  log("medallion.webp", r);
  art.medallion = { ref: "mobile", cx, cy, rOut: R_OUT, rDisc: R_DISC };
}

/* ------------------------------------------------------------------------ */
/*  Out-of-focus leaves in the corners                                      */
/* ------------------------------------------------------------------------ */
const LEAVES = {
  // top-left branch, above the left lamps' chains
  "leaves-tl": { box: { left: 0, top: 0, width: 384, height: 152 }, outline: [[0, 0], [384, 0], [384, 120], [200, 128], [104, 126], [60, 150], [0, 150]] },
  // right-hand branch, clear of the right lamps
  "leaves-r": { box: { left: 1536, top: 84, width: 136, height: 536 }, outline: [[1592, 84], [1672, 84], [1672, 620], [1556, 620], [1546, 376], [1592, 368]] },
};
for (const [name, { box, outline }] of Object.entries(LEAVES)) {
  const img = await load(DESKTOP, box);
  const { px, w, h } = img;
  const n = w * h;
  const inside = await svgMask(w, h, poly(outline, box), 3);
  const lum = (i) => px[i * 3] * 0.3 + px[i * 3 + 1] * 0.59 + px[i * 3 + 2] * 0.11;
  const bgW = new Float32Array(n);
  for (let i = 0; i < n; i++) bgW[i] = lum(i) < 52 ? 1 : 0;
  const plate = cleanPlate(img, bgW, 30);
  const a = new Float32Array(n);
  for (let i = 0; i < n; i++) a[i] = smooth(8, 70, dist(px, plate, i)) * inside[i];
  const rgba = unmix(img, plate, a);
  const r = await save(rgba, w, h, join(OUT, `${name}.webp`), { scale: 1.5, quality: 80, sharpen: false });
  log(`${name}.webp`, r);
  art[name] = { ref: "desktop", left: box.left + r.left, top: box.top + r.top, width: r.width, height: r.height };
}

await writeFile("src/sections/intro/introArt.json", JSON.stringify(art, null, 2) + "\n");

/* ------------------------------------------------------------------------ */
/*  The card panels (drawn in code), split down the ribbon                  */
/* ------------------------------------------------------------------------ */
// laptop: the reference card is 682 × 854 (0.80); phone: 701 × 1220 (0.575)
for (const [key, size] of Object.entries({ d: { w: 1000, h: 1252 }, m: { w: 800, h: 1392 } })) {
  const png = await sharp(Buffer.from(cardFace(size))).png().toBuffer();
  const half = size.w / 2;
  for (const [side, left] of [["l", 0], ["r", half]]) {
    const file = join(OUT, `card-${key}-${side}.webp`);
    const info = await sharp(png).extract({ left, top: 0, width: half, height: size.h }).webp({ quality: 82, effort: 6, smartSubsample: true }).toFile(file);
    console.log(`${file.padEnd(40)} ${info.width}×${info.height}  ${(info.size / 1024).toFixed(1)} KB`);
  }
}
