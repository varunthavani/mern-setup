import { memo } from "react";

/**
 * Original SVG artwork of the Saptapadi section: shared gradients, the
 * numbered badge, the seven vow icons, the sacred footprints, white flower
 * sprays, the golden havan kund, the sacred flame and the golden lotus.
 */

/** Gradients shared by the whole section (rendered once, ids are unique on the page). */
export const SaptapadiDefs = memo(function SaptapadiDefs() {
  return (
    <svg className="sp-defs" width="0" height="0" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="sp-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#9a6a1c" />
          <stop offset="0.22" stopColor="#f5cf75" />
          <stop offset="0.45" stopColor="#c89432" />
          <stop offset="0.7" stopColor="#fbe7a6" />
          <stop offset="1" stopColor="#a5741f" />
        </linearGradient>
        {/* icons: a gradient in the icon's own coordinates, so straight lines keep it */}
        <linearGradient id="sp-gold-ic" gradientUnits="userSpaceOnUse" x1="4" y1="4" x2="60" y2="60">
          <stop offset="0" stopColor="#a8771f" />
          <stop offset="0.35" stopColor="#e2b65a" />
          <stop offset="0.6" stopColor="#b8842a" />
          <stop offset="1" stopColor="#8c5f16" />
        </linearGradient>
        <linearGradient id="sp-gold-soft" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fbe7a6" />
          <stop offset="1" stopColor="#e0b155" />
        </linearGradient>
        <linearGradient id="sp-ivory" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fffcf4" />
          <stop offset="0.55" stopColor="#fff6e4" />
          <stop offset="1" stopColor="#fbeacb" />
        </linearGradient>
        <linearGradient id="sp-maroon" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a50909" />
          <stop offset="0.55" stopColor="#800b0b" />
          <stop offset="1" stopColor="#5c0808" />
        </linearGradient>
        <radialGradient id="sp-petal" cx="0.5" cy="0.85" r="0.9">
          <stop offset="0" stopColor="#fff3c4" />
          <stop offset="0.35" stopColor="#fffdf6" />
          <stop offset="1" stopColor="#f6ead6" />
        </radialGradient>
        <linearGradient id="sp-leaf" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8a9a46" />
          <stop offset="0.5" stopColor="#65752e" />
          <stop offset="1" stopColor="#46561f" />
        </linearGradient>
        <linearGradient id="sp-kund" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f8dc8c" />
          <stop offset="0.45" stopColor="#d4a043" />
          <stop offset="1" stopColor="#9a6a1c" />
        </linearGradient>
        <linearGradient id="sp-kund-side" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#9a6a1c" />
          <stop offset="0.18" stopColor="#e9c26a" />
          <stop offset="0.5" stopColor="#f8dc8c" />
          <stop offset="0.82" stopColor="#e2b65a" />
          <stop offset="1" stopColor="#8c5f16" />
        </linearGradient>
        <radialGradient id="sp-ember" cx="0.5" cy="0.3" r="0.7">
          <stop offset="0" stopColor="#ffe08a" />
          <stop offset="0.5" stopColor="#f08a1c" />
          <stop offset="1" stopColor="#8a2a08" />
        </radialGradient>
        <linearGradient id="sp-flame-o" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#e2541a" />
          <stop offset="0.55" stopColor="#f59a23" />
          <stop offset="1" stopColor="#ffc94a" stopOpacity="0.85" />
        </linearGradient>
        <linearGradient id="sp-flame-m" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#f7a428" />
          <stop offset="1" stopColor="#ffe27a" />
        </linearGradient>
        <linearGradient id="sp-flame-i" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#fff6cf" />
          <stop offset="1" stopColor="#ffe69a" />
        </linearGradient>
        <radialGradient id="sp-floor-glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffd98a" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffd98a" stopOpacity="0" />
        </radialGradient>
      </defs>
    </svg>
  );
});

/* ------------------------------------------------------------------ */
/* Numbered badge                                                      */
/* ------------------------------------------------------------------ */

/** Maroon medallion with a gold ring and little gold leaves either side. */
export function BadgeArt() {
  return (
    <svg className="sp-badge__art" viewBox="0 0 96 48" aria-hidden="true" focusable="false">
      <path d="M30 26c-6-6-14-7-22-3 6 5 15 6 22 3ZM66 26c6-6 14-7 22-3-6 5-15 6-22 3Z" fill="url(#sp-gold)" />
      <path d="M30 30c-5 2-10 2-14 0M66 30c5 2 10 2 14 0" stroke="url(#sp-gold)" strokeWidth="1.2" fill="none" strokeLinecap="round" />
      <circle cx="48" cy="25" r="20" fill="url(#sp-gold)" />
      <circle cx="48" cy="25" r="17.2" fill="url(#sp-maroon)" />
      <circle cx="48" cy="25" r="15.4" fill="none" stroke="#f5cf75" strokeOpacity="0.55" strokeWidth="0.8" />
      <path d="M48 1.5 50.5 5 48 8.5 45.5 5Z" fill="url(#sp-gold)" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* The seven vow icons · viewBox 0 0 64 64                             */
/* ------------------------------------------------------------------ */

const S = { fill: "none", stroke: "url(#sp-gold-ic)", strokeWidth: 2.4, strokeLinecap: "round", strokeLinejoin: "round" };
const F = { fill: "url(#sp-gold-ic)" };

function Grain() {
  return (
    <>
      {/* wheat */}
      <path {...S} d="M32 34V9M32 34c-2-8-6-13-12-16M32 34c2-8 6-13 12-16" />
      <path {...F} d="M32 9c-3-3-3-6 0-8 3 2 3 5 0 8ZM32 16c-4-2-6-5-5-9 4 1 5 5 5 9ZM32 16c4-2 6-5 5-9-4 1-5 5-5 9ZM32 24c-4-2-6-5-5-9 4 1 5 5 5 9ZM32 24c4-2 6-5 5-9-4 1-5 5-5 9Z" />
      <path {...F} d="M20 18c-4 0-7-2-8-6 4 0 7 2 8 6ZM44 18c4 0 7-2 8-6-4 0-7 2-8 6Z" />
      {/* bowl */}
      <path {...F} d="M7 33h50c0 11-10 19-25 19S7 44 7 33Z" />
      <path d="M11 37h42M14 42h36" stroke="#fff3cf" strokeOpacity="0.7" strokeWidth="1.2" />
      <path {...F} d="M23 52h18l2 5H21Z" />
      <ellipse cx="32" cy="33" rx="25" ry="2.6" fill="#f5cf75" />
    </>
  );
}

function Heart() {
  return (
    <>
      <path {...S} strokeWidth="2.8" d="M32 54C20 45 7 36 7 22c0-8 6-13 13-13 5 0 9 3 12 7 3-4 7-7 12-7 7 0 13 5 13 13 0 14-13 23-25 32Z" />
      <path {...S} strokeWidth="2.6" d="M2 32h14l4-8 6 17 6-22 5 13h25" />
    </>
  );
}

function Coin({ x, y }) {
  return (
    <>
      <path {...F} d={`M${x - 12} ${y}v5c0 2.2 5.4 4 12 4s12-1.8 12-4v-5Z`} />
      <ellipse cx={x} cy={y} rx="12" ry="4" fill="#f5cf75" stroke="url(#sp-gold-ic)" strokeWidth="1.3" />
    </>
  );
}

function Coins() {
  const left = [50, 44, 38, 32, 26];
  const right = [50, 44, 38];
  return (
    <>
      {left.map((y) => (
        <Coin key={`l${y}`} x={22} y={y} />
      ))}
      {right.map((y) => (
        <Coin key={`r${y}`} x={44} y={y} />
      ))}
      <path d="M17 26h4M39 38h4" stroke="#9a6a1c" strokeWidth="1" strokeLinecap="round" />
    </>
  );
}

function Lotus() {
  return (
    <>
      <path {...S} d="M32 12c7 8 8 22 0 34-8-12-7-26 0-34Z" />
      <path {...S} d="M32 46c-9-5-15-15-14-27 9 4 14 14 14 27ZM32 46c9-5 15-15 14-27-9 4-14 14-14 27Z" />
      <path {...S} d="M32 46c-11 1-22-4-27-14 10-1 20 4 27 14ZM32 46c11 1 22-4 27-14-10-1-20 4-27 14Z" />
      <path {...S} d="M12 52h40M20 57h24" />
    </>
  );
}

function Child() {
  return (
    <>
      {/* head with a little curl */}
      <circle {...S} cx="32" cy="24" r="13" />
      <path {...S} d="M30 11c2-3 6-3 7 0-1 2-4 2-4 0" />
      <path {...S} strokeWidth="2" d="M25 23c1.5 1.4 3.5 1.4 5 0M34 23c1.5 1.4 3.5 1.4 5 0M28 30c2.4 2 5.6 2 8 0" />
      {/* swaddle and tiny hands */}
      <path {...S} d="M12 56c0-12 8-19 20-19s20 7 20 19" />
      <path {...S} d="M12 56h40M20 46c4 3 8 4 12 4s8-1 12-4" />
      <circle {...F} cx="22" cy="45" r="3" />
      <circle {...F} cx="42" cy="45" r="3" />
    </>
  );
}

function Scale() {
  return (
    <>
      <path {...S} d="M32 12v40M22 56h20M25 52h14M10 18h44" />
      <circle {...F} cx="32" cy="10" r="3.4" />
      <path {...S} strokeWidth="1.6" d="M12 18 5 36M12 18l7 18M52 18l-7 18M52 18l7 18" />
      <path {...F} d="M3 36h18c0 5-4 8-9 8s-9-3-9-8ZM43 36h18c0 5-4 8-9 8s-9-3-9-8Z" />
    </>
  );
}

function InfinityIcon() {
  return (
    <path
      {...S}
      strokeWidth="3.6"
      d="M32 32c-6-8-12-12-18-12-7 0-10 6-10 12s3 12 10 12c6 0 12-4 18-12s12-12 18-12c7 0 10 6 10 12s-3 12-10 12c-6 0-12-4-18-12Z"
    />
  );
}

const ICONS = { grain: Grain, heart: Heart, coins: Coins, lotus: Lotus, child: Child, scale: Scale, infinity: InfinityIcon };

export function VowIcon({ name, className = "" }) {
  const Icon = ICONS[name] || Lotus;
  return (
    <svg className={`sp-icon ${className}`} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <Icon />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Sacred kumkum footprints                                            */
/* ------------------------------------------------------------------ */

function Foot({ x, flip }) {
  return (
    <g transform={`translate(${x} 0) scale(${flip ? -1 : 1} 1)`}>
      <path d="M0 22c-6 4-8 14-6 24 1.6 8 5 14 10 14 6 0 8-6 7-13-1-5-3-8-2-13 1-6 1-11-2-13-2-1.4-4.6-0.8-7 1Z" />
      <ellipse cx="9" cy="15" rx="3.6" ry="4.6" />
      <ellipse cx="2.6" cy="12.6" rx="2.6" ry="3.2" />
      <ellipse cx="-2.6" cy="14" rx="2.2" ry="2.8" />
      <ellipse cx="-6.6" cy="17" rx="1.9" ry="2.4" />
      <ellipse cx="-9.4" cy="21" rx="1.6" ry="2" />
    </g>
  );
}

export function Footprints({ className = "" }) {
  return (
    <svg className={`sp-feet ${className}`} viewBox="-20 4 80 60" aria-hidden="true" focusable="false">
      <g fill="#a50909">
        <Foot x={6} flip />
        <Foot x={34} />
      </g>
      <g fill="#fff" opacity="0.28">
        <circle cx="4" cy="38" r="1.4" />
        <circle cx="36" cy="38" r="1.4" />
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Golden floral scroll beside the heading                             */
/* ------------------------------------------------------------------ */

/**
 * Ornate golden acanthus scroll framing the left of the heading (the right
 * one is mirrored): an S-scroll curling above and below the title, with
 * leaves along it.
 */
export function HeadingScroll({ className = "" }) {
  return (
    <svg className={`sp-hscroll ${className}`} viewBox="0 0 130 170" aria-hidden="true" focusable="false">
      <g fill="none" stroke="url(#sp-gold)" strokeLinecap="round">
        <path strokeWidth="4.2" d="M124 22C92 10 62 24 64 50c2 24 36 28 38 50 2 26-28 48-62 52" />
        <path strokeWidth="1.6" d="M116 32C92 24 76 34 76 50" />
        <path strokeWidth="3.4" d="M124 22c10 4 10 18-2 18-8 0-8-8-2-8" />
        <path strokeWidth="3.2" d="M40 152c-16 3-26-7-20-17 6-8 16-2 12 4" />
        <path strokeWidth="1.6" d="M98 116c-12 18-30 26-48 28M58 60C44 60 30 66 20 78" />
      </g>
      <g fill="url(#sp-gold)">
        <path d="M64 48C48 36 30 38 18 50c14 6 32 8 46-2Z" />
        <path d="M84 82C68 72 50 74 40 86c14 6 30 6 44-4Z" />
        <path d="M88 18C84 6 72 0 58 2c4 10 16 16 30 16Z" />
        <path d="M64 136c-8 10-22 14-36 12 8-10 22-14 36-12Z" />
        <path d="M100 100c10-10 22-12 30-8-6 10-18 12-30 8Z" />
        <path d="M36 106c-8-6-18-6-26 0 8 6 18 6 26 0Z" />
        <circle cx="16" cy="50" r="3.6" />
        <circle cx="38" cy="86" r="3" />
        <circle cx="8" cy="106" r="2.6" />
        <circle cx="56" cy="2.5" r="2.4" />
      </g>
    </svg>
  );
}

/** Gold arrow-and-leaf tip at each end of the maroon ribbon. */
export function RibbonTip({ className = "" }) {
  return (
    <svg className={`sp-ribbon__tip ${className}`} viewBox="0 0 40 30" aria-hidden="true" focusable="false">
      <path d="M40 15 26 4 16 15l10 11Z" fill="url(#sp-gold)" stroke="#8c5f16" strokeWidth="0.8" />
      <path d="M17 15C12 8 6 6 1 8c3 5 9 7 16 7ZM17 15c-5 7-11 9-16 7 3-5 9-7 16-7Z" fill="url(#sp-gold)" />
      <circle cx="28" cy="15" r="2.6" fill="#a50909" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* White flowers with green leaves                                     */
/* ------------------------------------------------------------------ */

const PETAL = "M0 0C-7-5-9-17-1-23 1-24 2-24 3-22 9-16 7-5 0 0Z";
const LEAF = "M0 0C10-12 34-14 50 0 34 12 10 12 0 0Z";

function Flower({ x, y, s = 1, rot = 0 }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      {[0, 72, 144, 216, 288].map((a) => (
        <path key={a} d={PETAL} transform={`rotate(${a})`} fill="url(#sp-petal)" stroke="#e3cba4" strokeWidth="0.7" />
      ))}
      <circle r="4.6" fill="#f2c548" />
      <circle r="2" fill="#d99a24" />
    </g>
  );
}

function Leaf({ x, y, rot, s = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      <path d={LEAF} fill="url(#sp-leaf)" />
      <path d="M3 0H46" stroke="#c8d38c" strokeOpacity="0.5" strokeWidth="0.9" />
    </g>
  );
}

const CORNER_LEAVES = [
  [4, 196, -78, 1.5], [10, 190, -52, 1.6], [20, 188, -26, 1.6], [34, 190, -6, 1.5], [58, 152, -62, 1.25],
  [80, 144, -22, 1.35], [36, 124, -96, 1.25], [110, 122, -36, 1.15], [132, 98, -12, 1.05], [18, 92, -104, 1.05],
  [150, 154, 8, 1.05], [176, 180, -2, 1.05], [96, 66, -72, 0.95], [190, 124, -32, 0.85], [66, 30, -96, 0.8],
  [212, 166, 4, 0.8],
];
const CORNER_FLOWERS = [
  [28, 166, 1.55, 8], [68, 178, 1.3, -14], [52, 128, 1.35, 22], [98, 152, 1.15, -4], [18, 112, 1.1, 30],
  [92, 108, 1.05, 12], [134, 130, 0.95, -20], [58, 84, 0.9, 40], [144, 174, 0.9, 6], [122, 80, 0.75, 18],
  [180, 152, 0.75, -10], [30, 56, 0.7, 4], [206, 186, 0.65, 24],
];

/**
 * A lush cluster of white flowers and broad green leaves, drawn for a
 * bottom-left corner; CSS mirrors it into the other corners.
 */
export function FlowerSpray({ className = "", variant = "corner" }) {
  if (variant === "posy") {
    // small cluster for the foot of the couple frame
    return (
      <svg className={`sp-flowers ${className}`} viewBox="0 0 120 80" aria-hidden="true" focusable="false">
        <Leaf x={58} y={56} rot={-160} s={0.9} />
        <Leaf x={62} y={58} rot={-20} s={0.95} />
        <Leaf x={56} y={62} rot={150} s={0.7} />
        <Leaf x={64} y={62} rot={24} s={0.7} />
        <Leaf x={60} y={50} rot={-90} s={0.6} />
        <Flower x={40} y={48} s={1} rot={10} />
        <Flower x={80} y={46} s={1.1} rot={-14} />
        <Flower x={60} y={32} s={0.8} rot={30} />
      </svg>
    );
  }
  return (
    <svg className={`sp-flowers ${className}`} viewBox="0 0 240 200" aria-hidden="true" focusable="false">
      {CORNER_LEAVES.map(([x, y, rot, s]) => (
        <Leaf key={`${x}-${y}`} x={x} y={y} rot={rot} s={s} />
      ))}
      {CORNER_FLOWERS.map(([x, y, s, rot]) => (
        <Flower key={`${x}-${y}`} x={x} y={y} s={s} rot={rot} />
      ))}
      <g fill="#fbf1dc" stroke="#e3cba4" strokeWidth="0.6">
        <ellipse cx="160" cy="112" rx="3.4" ry="6" transform="rotate(-40 160 112)" />
        <ellipse cx="76" cy="46" rx="3" ry="5.4" transform="rotate(-20 76 46)" />
        <ellipse cx="200" cy="140" rx="3" ry="5.4" transform="rotate(-60 200 140)" />
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Havan kund, sacred flame and diyas                                  */
/* ------------------------------------------------------------------ */

/**
 * The golden havan kund of the reference: a carved square box seen a little
 * from above, its pit full of glowing embers and sticks of samidha.
 */
export function KundArt() {
  const arches = Array.from({ length: 9 }, (_, i) => 30 + i * 22.5);
  return (
    <svg className="sp-kund__art" viewBox="0 0 240 112" aria-hidden="true" focusable="false">
      {/* top surface and pit */}
      <path d="M30 22h180l18 16H12Z" fill="url(#sp-kund)" stroke="#8c5f16" strokeWidth="0.8" />
      <path d="M42 25h156l12 11H30Z" fill="url(#sp-ember)" />
      <g stroke="#5a2a0a" strokeWidth="3" strokeLinecap="round" opacity="0.85">
        <path d="M70 34 108 27M132 27l40 7M96 35l30-8M112 35l26-8" />
      </g>
      {/* lip */}
      <rect x="8" y="38" width="224" height="9" rx="1.5" fill="url(#sp-kund-side)" stroke="#8c5f16" strokeWidth="0.8" />
      {/* carved front */}
      <rect x="16" y="47" width="208" height="46" fill="url(#sp-kund-side)" stroke="#8c5f16" strokeWidth="0.8" />
      <rect x="22" y="52" width="196" height="36" fill="none" stroke="#9a6a1c" strokeWidth="1.2" />
      <g fill="none" stroke="#8c5f16" strokeWidth="1.1" opacity="0.85">
        {arches.map((x) => (
          <path key={x} d={`M${x} 86v-14c0-6 4-10 9-12 5 2 9 6 9 12v14`} />
        ))}
        <path d="M24 56h192M24 84h192" strokeDasharray="1.5 3" />
      </g>
      <g fill="#fbe7a6" opacity="0.8">
        {arches.map((x) => (
          <circle key={x} cx={x + 9} cy="74" r="1.6" />
        ))}
      </g>
      {/* plinth */}
      <path d="M10 93h220l6 9H4Z" fill="url(#sp-kund)" stroke="#8c5f16" strokeWidth="0.8" />
      <rect x="4" y="102" width="232" height="8" rx="1.5" fill="url(#sp-kund-side)" stroke="#8c5f16" strokeWidth="0.8" />
    </svg>
  );
}

const FLAME =
  "M60 128C34 128 16 114 16 94 16 80 24 70 22 56 30 62 34 70 35 78 33 60 38 44 48 30 48 42 52 50 56 56 54 36 58 18 66 2 " +
  "70 20 78 32 80 48 84 40 86 32 86 24 96 38 100 56 96 72 100 68 103 62 104 56 110 70 108 84 104 96 100 116 84 128 60 128Z";

/** A many-tongued fire in three layers; CSS makes each one flicker on its own beat. */
export function FlameArt() {
  return (
    <svg className="sp-flame__art" viewBox="0 0 120 130" aria-hidden="true" focusable="false">
      <path className="sp-flame__o" d={FLAME} fill="url(#sp-flame-o)" />
      <g transform="translate(60 128) scale(0.74 0.76) translate(-60 -128)">
        <path className="sp-flame__m" d={FLAME} fill="url(#sp-flame-m)" />
      </g>
      <g transform="translate(60 128) scale(0.42 0.5) translate(-60 -128)">
        <path className="sp-flame__i" d={FLAME} fill="url(#sp-flame-i)" />
      </g>
    </svg>
  );
}

/** Small golden diya on a short foot (its flame is a separate, flickering layer). */
export function DiyaArt() {
  return (
    <svg className="sp-diya__art" viewBox="0 0 64 44" aria-hidden="true" focusable="false">
      <path d="M22 42h20l-4-8H26Z" fill="url(#sp-kund)" stroke="#8c5f16" strokeWidth="0.7" />
      <path d="M27 34h10v-4H27Z" fill="url(#sp-kund-side)" />
      <path d="M4 14C6 26 18 31 32 31S58 26 60 14Z" fill="url(#sp-kund-side)" stroke="#8c5f16" strokeWidth="0.8" />
      <ellipse cx="32" cy="14" rx="28" ry="4.4" fill="url(#sp-kund)" stroke="#8c5f16" strokeWidth="0.8" />
      <ellipse cx="32" cy="14" rx="22" ry="2.6" fill="#7a3a0c" opacity="0.55" />
      <path d="M12 21c6 4 13 5 20 5s14-1 20-5" fill="none" stroke="#8c5f16" strokeWidth="0.9" opacity="0.7" />
      <path d="M31 12.5 32 8l1 4.5Z" fill="#3a1a06" />
    </svg>
  );
}

const DIYA_FLAME = "M10 40C3 40 0 34 1 28 3 20 9 14 10 0 12 14 18 20 19 28 20 34 17 40 10 40Z";

export function DiyaFlame() {
  return (
    <svg className="sp-diya__flame" viewBox="0 0 20 40" aria-hidden="true" focusable="false">
      <path d={DIYA_FLAME} fill="url(#sp-flame-o)" />
      <path d={DIYA_FLAME} fill="url(#sp-flame-i)" transform="translate(10 40) scale(0.5 0.55) translate(-10 -40)" />
    </svg>
  );
}

/** Red rose petals scattered on the floor around the kund. */
export function FloorPetals({ className = "" }) {
  const petals = [
    [22, 26, 20], [48, 34, -30], [74, 22, 60], [96, 38, -10], [120, 30, 40], [146, 42, 70], [174, 36, -50],
    [354, 26, -20], [328, 34, 30], [302, 22, -60], [280, 38, 10], [256, 30, -40], [230, 42, -70], [202, 38, 50],
    [60, 46, 80], [316, 46, -80], [188, 46, 15], [134, 48, -25], [244, 48, 35],
  ];
  return (
    <svg className={`sp-floor ${className}`} viewBox="0 0 376 56" aria-hidden="true" focusable="false">
      <ellipse cx="188" cy="34" rx="184" ry="18" fill="url(#sp-floor-glow)" />
      {petals.map(([x, y, a]) => (
        <path key={`${x}-${y}`} d="M0 0c4-6 12-6 13 0-1 6-9 6-13 0Z" transform={`translate(${x} ${y}) rotate(${a})`} fill="#b3122a" />
      ))}
      {petals.slice(0, 8).map(([x, y, a]) => (
        <path key={`h${x}`} d="M2 0c3-3 7-3 8 0" transform={`translate(${x} ${y}) rotate(${a})`} fill="none" stroke="#e05a6a" strokeWidth="0.8" />
      ))}
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Golden lotus ornament                                               */
/* ------------------------------------------------------------------ */

export function LotusArt({ className = "" }) {
  return (
    <svg className={`sp-lotus__art ${className}`} viewBox="0 0 300 60" aria-hidden="true" focusable="false">
      <g fill="none" stroke="url(#sp-gold)" strokeLinecap="round">
        <path strokeWidth="1.4" d="M4 46h100M196 46h100" />
        <path strokeWidth="1.2" d="M104 46c-10-8-22-8-30-2M196 46c10-8 22-8 30-2M86 40c-6-6-14-6-20 0M214 40c6-6 14-6 20 0" />
      </g>
      <g fill="url(#sp-gold)">
        <path d="M150 6c8 9 9 24 0 38-9-14-8-29 0-38Z" />
        <path d="M150 44c-10-4-18-15-18-28 11 4 18 15 18 28ZM150 44c10-4 18-15 18-28-11 4-18 15-18 28Z" opacity="0.92" />
        <path d="M150 46c-13 2-27-3-33-14 12-2 25 3 33 14ZM150 46c13 2 27-3 33-14-12-2-25 3-33 14Z" opacity="0.85" />
        <path d="M118 50h64l-6 5h-52Z" />
        <circle cx="4" cy="46" r="2.4" />
        <circle cx="296" cy="46" r="2.4" />
        <path d="M60 46l4-4 4 4-4 4ZM232 46l4-4 4 4-4 4Z" />
      </g>
    </svg>
  );
}
