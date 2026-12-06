/**
 * Outlines of the Saptapadi frames, as SVG path data.
 *
 * The scalloped edges (couple frame, golden arch) are generated from a list
 * of corner points: each step between two points bulges outwards into one
 * scallop, so the shapes stay symmetric and easy to tune.
 */

const r = (n) => Math.round(n * 10) / 10;

/**
 * A run of scallops through `pts` ([x, y] pairs). Every segment becomes a
 * quadratic curve whose control point is pushed `bulge` × its length to the
 * left of the direction of travel (outwards for a clockwise outline).
 */
function scallops(pts, bulge = 0.32) {
  let d = "";
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1];
    const [bx, by] = pts[i];
    const dx = bx - ax;
    const dy = by - ay;
    const cx = (ax + bx) / 2 + dy * bulge;
    const cy = (ay + by) / 2 - dx * bulge;
    d += ` Q${r(cx)} ${r(cy)} ${r(bx)} ${r(by)}`;
  }
  return d;
}

const mirror = (pts, w) => pts.map(([x, y]) => [w - x, y]).reverse();

/* ---------- Couple frame · viewBox 0 0 600 410 ---------- */
// left half of the scalloped crown: the lobed top corner, then two scallops
// rising towards the ogee point in the middle
const CROWN_L = [
  [16, 96],
  [40, 64],
  [84, 46],
  [140, 40],
  [198, 36],
];
const CROWN_R = mirror(CROWN_L, 600);
export const COUPLE_VIEW = { w: 600, h: 410 };
export const COUPLE_PATH =
  `M16 352 V96` +
  scallops(CROWN_L) +
  ` C240 34 276 26 300 6 C324 26 360 34 402 36` +
  scallops(CROWN_R) +
  ` V352` +
  scallops([
    [584, 352],
    [562, 386],
    [524, 402],
  ]) +
  ` H76` +
  scallops([
    [76, 402],
    [38, 386],
    [16, 352],
  ]) +
  ` Z`;

/* ---------- Vow card · wide (viewBox 0 0 400 140) and tall (0 0 200 230) ---------- */
export const CARD_PATH =
  "M44 12 H176 C186 12 192 5 200 5 C208 5 214 12 224 12 H356 C372 12 382 18 386 30 C390 42 376 50 380 60 " +
  "C383 66 392 66 396 70 C392 74 383 74 380 80 C376 90 390 98 386 110 C382 122 372 128 356 128 H224 " +
  "C214 128 208 135 200 135 C192 135 186 128 176 128 H44 C28 128 18 122 14 110 C10 98 24 90 20 80 " +
  "C17 74 8 74 4 70 C8 66 17 66 20 60 C24 50 10 42 14 30 C18 18 28 12 44 12 Z";

export const CARD_TALL_PATH =
  "M30 12 H84 C92 12 94 4 100 4 C106 4 108 12 116 12 H170 C182 12 188 20 188 34 C188 48 180 54 180 70 V100 " +
  "C180 110 188 112 188 115 C188 118 180 120 180 130 V160 C180 176 188 182 188 196 C188 210 182 218 170 218 H116 " +
  "C108 218 106 226 100 226 C94 226 92 218 84 218 H30 C18 218 12 210 12 196 C12 182 20 176 20 160 V130 " +
  "C20 120 12 118 12 115 C12 112 20 110 20 100 V70 C20 54 12 48 12 34 C12 20 18 12 30 12 Z";

/* ---------- Sanskrit shlok cartouche · viewBox 0 0 600 190 ---------- */
export const SHLOK_PATH =
  "M50 14 H262 C276 14 286 6 300 6 C314 6 324 14 338 14 H550 C566 14 574 26 576 40 C590 46 596 60 590 74 " +
  "L598 95 L590 116 C596 130 590 144 576 150 C574 164 566 176 550 176 H338 C324 176 314 184 300 184 " +
  "C286 184 276 176 262 176 H50 C34 176 26 164 24 150 C10 144 4 130 10 116 L2 95 L10 74 C4 60 10 46 24 40 " +
  "C26 26 34 14 50 14 Z";

/* ---------- Maroon subtitle ribbon · viewBox 0 0 320 64 ---------- */
export const RIBBON_PATH =
  "M36 6 H284 C290 6 292 12 298 14 L314 32 L298 50 C292 52 290 58 284 58 H36 C30 58 28 52 22 50 L6 32 L22 14 C28 12 30 6 36 6 Z";

/* ---------- The section's thin golden arch · viewBox 0 0 1000 1000 ---------- */
function archPath(inset) {
  const x = 22 + inset;
  const top = 40 + inset * 1.6;
  const L = [
    [x, 190 + inset],
    [x + 40, 150 + inset * 0.9],
    [x + 110, 128 + inset * 0.8],
    [x + 200, 112 + inset * 0.7],
    [x + 290, 100 + inset * 0.6],
    [372, 88 + inset * 0.5],
  ];
  return (
    `M${x} 1000 V${L[0][1]}` +
    scallops(L, 0.22) +
    ` C420 82 470 ${top + 30} 500 ${top}` +
    ` C530 ${top + 30} 580 82 628 ${88 + inset * 0.5}` +
    scallops(mirror(L, 1000), 0.22) +
    ` V1000`
  );
}
export const ARCH_OUTER = archPath(0);
export const ARCH_INNER = archPath(10);
