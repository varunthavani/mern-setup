/**
 * Inline SVG ornaments of the closed kankotri: the glowing rangoli mandala
 * beneath the card, the lotus and scroll dividers around the invitation
 * line, and the fleurons and arrows inside the medallion.
 */
import { memo } from "react";

const r2 = (n) => Math.round(n * 100) / 100;

/** Pointed petal from radius r0 to r1 at angle a (degrees), half-width w (degrees). */
function petal(r0, r1, a, w) {
  const rad = (d) => (d * Math.PI) / 180;
  const p = (r, d) => `${r2(Math.cos(rad(d)) * r)} ${r2(Math.sin(rad(d)) * r)}`;
  const mid = r0 + (r1 - r0) * 0.45;
  return `M${p(r0, a)} Q${p(mid, a - w)} ${p(r1, a)} Q${p(mid, a + w)} ${p(r0, a)}Z`;
}

function ring(n, r0, r1, w, offset = 0) {
  let d = "";
  for (let i = 0; i < n; i++) d += petal(r0, r1, offset + (360 / n) * i, w);
  return d;
}

function dots(n, r, size, offset = 0) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = ((offset + (360 / n) * i) * Math.PI) / 180;
    out.push(<circle key={i} cx={r2(Math.cos(a) * r)} cy={r2(Math.sin(a) * r)} r={size} />);
  }
  return out;
}

const MANDALA = {
  outer: ring(36, 392, 470, 4.2),
  scallop: ring(48, 352, 392, 3.4, 3.75),
  mid: ring(24, 230, 340, 6.5),
  midInner: ring(24, 250, 315, 3.2),
  inner: ring(16, 120, 220, 10, 11.25),
  core: ring(8, 30, 112, 18),
};

/** Concentric rangoli in gold light, laid flat in perspective by CSS. */
export const Mandala = memo(function Mandala() {
  const body = (
    <>
      <circle r="480" />
      <circle r="392" />
      <circle r="345" />
      <circle r="228" />
      <circle r="118" />
      <path d={MANDALA.outer} />
      <path d={MANDALA.scallop} />
      <path d={MANDALA.mid} />
      <path d={MANDALA.midInner} />
      <path d={MANDALA.inner} />
      <path d={MANDALA.core} />
      <g stroke="none">{dots(72, 494, 3.2)}{dots(24, 365, 4.5, 7.5)}{dots(16, 236, 4, 0)}</g>
    </>
  );
  return (
    <svg className="kk-mandala__svg" viewBox="-500 -500 1000 1000" aria-hidden="true" focusable="false">
      <defs>
        <filter id="kk-mandala-glow" x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
      </defs>
      <g fill="none" stroke="#F5C65A" strokeWidth="12" opacity=".75" filter="url(#kk-mandala-glow)">
        {body}
      </g>
      <g fill="none" stroke="#FFEBB0" strokeWidth="3.2">
        {body}
      </g>
    </svg>
  );
});

const gold = (id) => (
  <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stopColor="#FFF0B8" />
    <stop offset=".45" stopColor="#E9BE5C" />
    <stop offset="1" stopColor="#A9772A" />
  </linearGradient>
);

/** Rule — diamond — lotus — diamond — rule (above the invitation line). */
export function LotusDivider({ className }) {
  return (
    <svg className={className} viewBox="0 0 340 60" aria-hidden="true" focusable="false">
      <defs>{gold("kk-gold-lotus")}</defs>
      <g fill="url(#kk-gold-lotus)">
        <path d="M4 43.4 H128 L136 44.6 L128 45.8 H4Z M336 43.4 H212 L204 44.6 L212 45.8 H336Z" />
        <path d="M142 44.4 l5 -4 5 4 -5 4Z M198 44.4 l-5 -4 -5 4 5 4Z" />
        {/* lotus */}
        <path d="M170 46 C160 40 158 26 170 10 C182 26 180 40 170 46Z" />
        <path d="M168 46 C152 44 146 32 150 20 C160 26 166 36 168 46Z" />
        <path d="M172 46 C188 44 194 32 190 20 C180 26 174 36 172 46Z" />
        <path d="M166 47 C150 48 140 42 136 32 C148 32 160 38 166 47Z" />
        <path d="M174 47 C190 48 200 42 204 32 C192 32 180 38 174 47Z" />
        <path d="M150 49 H190 C186 53 154 53 150 49Z" />
      </g>
    </svg>
  );
}

/** Rule — scroll fleuron — rule (below the invitation line). */
export function ScrollDivider({ className }) {
  return (
    <svg className={className} viewBox="0 0 340 30" aria-hidden="true" focusable="false">
      <defs>{gold("kk-gold-scroll")}</defs>
      <g fill="url(#kk-gold-scroll)">
        <path d="M4 13.8 H130 L138 15 L130 16.2 H4Z M336 13.8 H210 L202 15 L210 16.2 H336Z" />
        <circle cx="142" cy="15" r="3" />
        <circle cx="198" cy="15" r="3" />
        <path d="M170 4 L176 15 L170 26 L164 15Z" />
        <path d="M162 15 C156 8 148 8 147 15 C148 22 156 22 162 15Z M178 15 C184 8 192 8 193 15 C192 22 184 22 178 15Z" />
        <path d="M170 0.5 l2.5 3 -2.5 3 -2.5 -3Z M170 23.5 l2.5 3 -2.5 3 -2.5 -3Z" />
      </g>
    </svg>
  );
}

/** Symmetric scroll ornament (above and below the names). */
export function Fleuron({ className, flip = false }) {
  return (
    <svg className={className} viewBox="0 0 120 28" aria-hidden="true" focusable="false" style={flip ? { transform: "scaleY(-1)" } : undefined}>
      <g fill="currentColor">
        <path d="M60 2 C64 8 64 14 60 20 C56 14 56 8 60 2Z" />
        <path d="M60 20 C52 22 44 18 40 12 C48 12 55 14 60 20Z M60 20 C68 22 76 18 80 12 C72 12 65 14 60 20Z" />
        <path d="M38 13 C30 6 20 8 18 14 C22 11 28 11 32 15 C34 17 36 16 38 13Z M82 13 C90 6 100 8 102 14 C98 11 92 11 88 15 C86 17 84 16 82 13Z" />
        <path d="M2 17 H40 V18.4 H2Z M80 17 H118 V18.4 H80Z" />
        <circle cx="60" cy="24" r="2.4" />
        <circle cx="14" cy="17.7" r="1.8" />
        <circle cx="106" cy="17.7" r="1.8" />
      </g>
    </svg>
  );
}

/** —◆→  ←◆— arrows either side of the ampersand. */
export function Arrow({ className, dir = 1 }) {
  return (
    <svg className={className} viewBox="0 0 60 12" aria-hidden="true" focusable="false" style={dir < 0 ? { transform: "scaleX(-1)" } : undefined}>
      <g fill="currentColor">
        <path d="M0 5.4 H46 V6.6 H0Z" />
        <path d="M46 1.5 L58 6 L46 10.5 L49 6Z" />
        <path d="M12 6 l4 -3.5 4 3.5 -4 3.5Z" />
      </g>
    </svg>
  );
}
