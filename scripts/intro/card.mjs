/**
 * The closed kankotri's face, drawn in code: a sage board with a fine paper
 * grain and tonal damask, a raised bevelled edge, a double gold border with
 * fretted corners, a cusped gold arch under the top edge, embossed climbing
 * vines and lotus clusters in the lower corners. The central ribbon, the
 * medallion and the text are separate layers, so the face is symmetric and
 * is split into a left and a right panel by the build script.
 *
 * cardFace({ w, h }) → SVG string. All measurements scale with the width
 * (m = 1 at the mobile reference's 700 px card).
 */
import { f, rng, svg, blossom, leafPath, noiseFilter, emboss } from "../art/lib.mjs";

const GOLD_STOPS = `<stop offset="0" stop-color="#C99436"/><stop offset=".18" stop-color="#FFE9A3"/><stop offset=".4" stop-color="#F0C25E"/><stop offset=".6" stop-color="#FFF3C2"/><stop offset=".8" stop-color="#DBA847"/><stop offset="1" stop-color="#F8D983"/>`;

/** Three-leaf sprig (as in the reference's embossed vines). */
function sprig(x, y, s, angle) {
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(angle)}) scale(${f(s)})">
    <path d="${leafPath(34, 12)}"/>
    <path d="${leafPath(28, 10)}" transform="rotate(-48)"/>
    <path d="${leafPath(28, 10)}" transform="rotate(48)"/>
  </g>`;
}

/** A climbing stem along a cubic with three-leaf sprigs alternating sides. */
function climber(p0, p1, p2, p3, { n = 7, s = 1, seed = 3, stroke = 3.2 } = {}) {
  const r = rng(seed);
  let out = `<path d="M${p0} C${p1} ${p2} ${p3}" fill="none" stroke="currentColor" stroke-width="${stroke}" stroke-linecap="round"/>`;
  for (let i = 1; i <= n; i++) {
    const t = i / (n + 0.6);
    const u = 1 - t;
    const x = u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0];
    const y = u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1];
    const dx = 3 * u * u * (p1[0] - p0[0]) + 6 * u * t * (p2[0] - p1[0]) + 3 * t * t * (p3[0] - p2[0]);
    const dy = 3 * u * u * (p1[1] - p0[1]) + 6 * u * t * (p2[1] - p1[1]) + 3 * t * t * (p3[1] - p2[1]);
    const a = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
    const side = i % 2 ? 1 : -1;
    const k = s * (0.75 + r() * 0.35) * (1 - t * 0.25);
    // short stalk, then the sprig
    const sa = ((a - 90 + side * 55) * Math.PI) / 180;
    const sx = x + Math.cos(sa) * 14 * k, sy = y + Math.sin(sa) * 14 * k;
    out += `<path d="M${f(x)} ${f(y)} Q${f(x + Math.cos(sa) * 8 * k)} ${f(y + Math.sin(sa) * 8 * k - 3)} ${f(sx)} ${f(sy)}" stroke="currentColor" stroke-width="${f(stroke * 0.6)}" fill="none"/>`;
    out += sprig(sx, sy, k, a + side * 55);
  }
  // tip
  out += sprig(p3[0], p3[1], s * 0.8, (Math.atan2(p3[1] - p2[1], p3[0] - p2[0]) * 180) / Math.PI + 90);
  return out;
}

/** Lotus bloom: two rings of petals and a pair of curling side leaves. */
function bloom(k) {
  let p = "";
  for (const [a, l] of [[-66, 0.7], [-44, 0.84], [-22, 0.95], [0, 1.05], [22, 0.95], [44, 0.84], [66, 0.7]]) p += `<path d="${leafPath(62 * l * k, 21 * l * k)}" transform="rotate(${a})"/>`;
  for (const a of [-100, 100]) p += `<path d="${leafPath(58 * k, 17 * k)}" transform="translate(0 ${f(8 * k)}) rotate(${a})"/>`;
  return p;
}

/** Lotus cluster for a lower corner (drawn for the left; mirrored for the right). */
function lotusCluster(x, y, s) {
  const big = bloom(1.35);
  return `<g transform="translate(${f(x)} ${f(y)}) scale(${f(s)})">
    <g transform="translate(0 0)">${big}</g>
    <g transform="translate(78 92) scale(.62) rotate(14)">${bloom(1)}</g>
    <path d="M0 22 C6 70 30 110 78 104" fill="none" stroke="currentColor" stroke-width="4"/>
    <path d="M0 22 C-10 80 -2 140 40 176 C70 200 120 196 150 214" fill="none" stroke="currentColor" stroke-width="3.5"/>
    <path d="M-6 120 C-40 130 -60 160 -54 196" fill="none" stroke="currentColor" stroke-width="3"/>
    ${sprig(40, 176, 1.1, 130)}${sprig(150, 214, 0.9, 100)}${sprig(-54, 196, 0.9, 200)}${sprig(-20, 60, 0.9, -70)}
    <path d="M-62 30 C-80 -10 -70 -60 -40 -96 C-20 -120 -10 -150 -22 -180" fill="none" stroke="currentColor" stroke-width="3"/>
    ${sprig(-40, -96, 1, -20)}${sprig(-22, -180, 0.9, 10)}${sprig(-74, -30, 0.9, -80)}
    <ellipse cx="96" cy="40" rx="9" ry="16" transform="rotate(25 96 40)"/>
    <path d="M96 56 C100 80 92 96 78 104" fill="none" stroke="currentColor" stroke-width="2.6"/>
  </g>`;
}

/** Cusped (multifoil) arch line from the left border up to the ribbon. */
function archPath(x0, y0, x1, y1, lobes) {
  // anchor points along a quarter-ellipse; each span bulges outwards (up-left)
  const pts = [];
  for (let i = 0; i <= lobes; i++) {
    const t = (i / lobes) * (Math.PI / 2);
    pts.push([x0 + (x1 - x0) * (1 - Math.cos(t)) , y0 - (y0 - y1) * Math.sin(t)]);
  }
  let d = `M${f(x0)} ${f(y0 + 30)} L${f(x0)} ${f(y0)}`;
  for (let i = 0; i < lobes; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
    const mx = (ax + bx) / 2, my = (ay + by) / 2;
    const len = Math.hypot(bx - ax, by - ay);
    // outward normal of the chord (pointing away from the card's centre)
    let nx = -(by - ay) / len, ny = (bx - ax) / len;
    if (nx * (mx - x1) + ny * (my - y0) < 0) { nx = -nx; ny = -ny; }
    const bulge = len * 0.36;
    d += ` Q${f(mx + nx * bulge)} ${f(my + ny * bulge)} ${f(bx)} ${f(by)}`;
    if (i < lobes - 1) {
      // a small inward curl at each cusp
      d += ` q${f(-nx * 7)} ${f(-ny * 7)} ${f(0)} ${f(0)}`;
    }
  }
  d += ` L${f(x1 + 24)} ${f(y1)}`;
  return d;
}

export function cardFace({ w: W, h: H }) {
  const m = W / 700;
  const bevel = 20 * m; // raised outer edge
  const l1 = bevel + 4 * m; // thick gold line
  const l2 = l1 + 12 * m; // thin gold line
  const fret = 26 * m;
  const archTop = l2 + 22 * m;
  const archStartY = l2 + 0.27 * W;
  const archX0 = l2 + 18 * m;

  const defs = `
    <radialGradient id="base" cx="50%" cy="42%" r="78%">
      <stop offset="0" stop-color="#7C9046"/><stop offset=".55" stop-color="#687D3C"/><stop offset="1" stop-color="#48582A"/>
    </radialGradient>
    <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">${GOLD_STOPS}</linearGradient>
    <linearGradient id="bevL" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5D6A45"/><stop offset=".35" stop-color="#A3AF89"/><stop offset="1" stop-color="#7E8B64"/></linearGradient>
    <linearGradient id="light" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF1C0" stop-opacity=".1"/><stop offset=".5" stop-color="#FFF6D8" stop-opacity="0"/><stop offset="1" stop-color="#1E2812" stop-opacity=".22"/></linearGradient>
    ${noiseFilter("grain", { freq: 0.9, alpha: 0.11 })}
    ${noiseFilter("grainL", { freq: 0.55, alpha: 0.05, color: "0.95 0.9 0.6", seed: 9 })}
    ${noiseFilter("fibre", { freq: "0.01 0.35", alpha: 0.04, color: "0.9 0.88 0.6", octaves: 2, seed: 2 })}
    <filter id="eb" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${f(1.6 * m)}"/></filter>
    <filter id="ebs" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${f(0.9 * m)}"/></filter>
    <filter id="goldShadow" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur in="SourceAlpha" stdDeviation="${f(1.4 * m)}"/><feOffset dx="${f(1.2 * m)}" dy="${f(1.6 * m)}"/><feComponentTransfer><feFuncA type="linear" slope=".55"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>

    <g id="damask" fill="currentColor">${(() => {
      let d = "";
      const step = 46 * m;
      for (let y = step / 2, row = 0; y < H; y += step, row++)
        for (let x = (row % 2) * (step / 2); x < W; x += step) {
          d += `<g transform="translate(${f(x)} ${f(y)}) scale(${f(m * 0.5)})"><path d="M0 -14 C6 -6 6 6 0 14 C-6 6 -6 -6 0 -14Z"/><path d="M-14 0 C-6 -5 6 -5 14 0 C6 5 -6 5 -14 0Z" opacity=".7"/></g>`;
        }
      return d;
    })()}</g>

    <g id="pattern" fill="currentColor">
      <g id="halfPattern">
        ${climber([archX0 + 40 * m, H - l2 - 0.36 * W], [archX0 + 10 * m, H * 0.55], [archX0 + 70 * m, H * 0.42], [archX0 + 34 * m, archStartY + 52 * m], { n: Math.round(H / (105 * m)), s: 0.8 * m, seed: 11, stroke: 2.4 * m })}
        ${climber([W / 2 - 34 * m, archTop + 30 * m], [W / 2 - 50 * m, archTop + 110 * m], [W / 2 - 150 * m, archTop + 150 * m], [W / 2 - 128 * m, Math.min(H * 0.5, archTop + 330 * m)], { n: 7, s: 0.74 * m, seed: 23, stroke: 2.1 * m })}
        ${lotusCluster(archX0 + 46 * m, H - l2 - 150 * m, 0.62 * m)}
        ${blossom(W * 0.3, H * 0.56, 9 * m, 5, "")}
        ${blossom(W * 0.2, archStartY + 120 * m, 7 * m, 5, "")}
      </g>
      <use href="#halfPattern" transform="translate(${W} 0) scale(-1 1)"/>
    </g>

    <g id="spandrel" fill="currentColor">${(() => {
      // fine filigree in the triangles above the arch
      let d = "";
      for (let i = 0; i < 4; i++) {
        const x = archX0 + 20 * m + i * 40 * m, y = archTop + 18 * m + (3 - i) * 12 * m;
        d += `<g transform="translate(${f(x)} ${f(y)}) scale(${f(m * 0.55)})"><path d="M0 0 C10 -16 26 -14 30 0 C24 -6 12 -4 0 0Z"/><path d="M0 0 C-4 14 6 26 18 24 C8 20 2 12 0 0Z"/><circle cx="-6" cy="-6" r="3"/></g>`;
      }
      return d;
    })()}</g>`;

  const corner = (cx, cy, sx, sy) => {
    const a = fret, b = fret / 2;
    return `<g transform="translate(${f(cx)} ${f(cy)}) scale(${sx} ${sy})" fill="none" stroke="url(#gold)" stroke-width="${f(2.8 * m)}">
      <rect x="0" y="0" width="${f(a)}" height="${f(a)}"/>
      <path d="M${f(b)} 0 V${f(a)} M0 ${f(b)} H${f(a)}"/>
    </g>`;
  };

  const arch = archPath(archX0, archStartY, W / 2 - 20 * m, archTop, 4);

  const body = `
    <rect width="${W}" height="${H}" fill="url(#base)"/>
    <rect width="${W}" height="${H}" filter="url(#fibre)"/>
    ${emboss("damask", { shadow: "#5E7036", light: "#7F9250", face: "#708544", dx: 0.8 * m })}
    ${emboss("spandrel", { shadow: "#3A4820", light: "#D8D9A2", face: "#93A063", dx: 1.2 * m, blurId: "ebs" })}
    ${emboss("pattern", { shadow: "#2C3814", light: "#F6F0C0", face: "#A9B271", dx: 2.2 * m })}
    <rect width="${W}" height="${H}" filter="url(#grain)"/>
    <rect width="${W}" height="${H}" filter="url(#grainL)"/>

    <!-- raised bevelled edge -->
    <path d="M0 0H${W}V${H}H0Z M${f(bevel)} ${f(bevel)}V${f(H - bevel)}H${f(W - bevel)}V${f(bevel)}Z" fill-rule="evenodd" fill="#7D9049"/>
    <path d="M0 0H${W}L${f(W - bevel)} ${f(bevel)}H${f(bevel)}V${f(H - bevel)}L0 ${H}Z" fill="#E2E2A8" opacity=".4"/>
    <path d="M${W} ${H}H0L${f(bevel)} ${f(H - bevel)}H${f(W - bevel)}V${f(bevel)}L${W} 0Z" fill="#2E3A1E" opacity=".35"/>
    <rect x="${f(bevel)}" y="${f(bevel)}" width="${f(W - 2 * bevel)}" height="${f(H - 2 * bevel)}" fill="none" stroke="#3A4628" stroke-opacity=".45" stroke-width="${f(1.6 * m)}"/>
    <rect x="${f(1.2 * m)}" y="${f(1.2 * m)}" width="${f(W - 2.4 * m)}" height="${f(H - 2.4 * m)}" fill="none" stroke="url(#gold)" stroke-width="${f(3.2 * m)}"/>

    <!-- double gold border with fretted corners, and the cusped arch -->
    <g filter="url(#goldShadow)">
      <rect x="${f(l1)}" y="${f(l1)}" width="${f(W - 2 * l1)}" height="${f(H - 2 * l1)}" fill="none" stroke="url(#gold)" stroke-width="${f(6 * m)}"/>
      <rect x="${f(l2)}" y="${f(l2)}" width="${f(W - 2 * l2)}" height="${f(H - 2 * l2)}" fill="none" stroke="url(#gold)" stroke-width="${f(2.8 * m)}"/>
      ${corner(l1, l1, 1, 1)}${corner(W - l1, l1, -1, 1)}${corner(l1, H - l1, 1, -1)}${corner(W - l1, H - l1, -1, -1)}
      <path d="${arch}" fill="none" stroke="url(#gold)" stroke-width="${f(4.6 * m)}" stroke-linejoin="round"/>
      <path d="${arch}" fill="none" stroke="url(#gold)" stroke-width="${f(4.6 * m)}" stroke-linejoin="round" transform="translate(${W} 0) scale(-1 1)"/>
    </g>
    <path d="${arch}" fill="none" stroke="#FFF4CF" stroke-opacity=".55" stroke-width="${f(0.9 * m)}" transform="translate(${f(-0.8 * m)} ${f(-0.8 * m)})"/>
    <path d="${arch}" fill="none" stroke="#FFF4CF" stroke-opacity=".55" stroke-width="${f(0.9 * m)}" transform="translate(${W} 0) scale(-1 1) translate(${f(-0.8 * m)} ${f(-0.8 * m)})"/>

    <rect width="${W}" height="${H}" fill="url(#light)"/>`;
  return svg(W, H, body, defs);
}
