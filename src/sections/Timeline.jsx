import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Clock, MapPin, UserRound } from "lucide-react";
import { gsap } from "../animations/gsap.js";
import { useApp, useSiteReady } from "../context/AppContext.jsx";
import { useReveal } from "../animations/useReveal.js";
import { useInView } from "../hooks/useInView.js";
import { currentCeremony, scheduleDays } from "../utils/content.js";
import { RITUAL_ART, RITUAL_ART_DIR } from "../utils/ritualArt.js";
import { formatDate, formatTime, formatWeekday } from "../utils/time.js";
import CeremonyArt from "../components/art/CeremonyArt.jsx";

/* ==========================================================================
   Scene 09 — "લગ્નોત્સવ કાર્યક્રમ": the dated ceremonies of "મંગલિક પ્રસંગો"
   (not its lists of relatives) on a golden timeline, grouped under maroon
   date banners, in chronological order.
   Cards alternate left / right on wide screens and stack on phones.
   ========================================================================== */

/** Decorative <img>: never selectable, draggable or clickable. */
function Img({ className, src, w, h, ...rest }) {
  return <img className={className} src={src} width={w} height={h} alt="" decoding="async" loading="lazy" draggable="false" {...rest} />;
}

function RitualImg({ c }) {
  const a = RITUAL_ART[c.id];
  if (!a) return <CeremonyArt name={c.art} className="tlx-card__img" />;
  return <Img className="tlx-card__img" src={`${RITUAL_ART_DIR}${a.src}.webp`} w={a.w} h={a.h} />;
}

/* ---------- pixel-exact SVG frames (gold lines stay crisp at any size) ---------- */
function useBoxSize(ref) {
  const [size, setSize] = useState(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const measure = () => setSize((s) => (s && s.w === el.clientWidth && s.h === el.clientHeight ? s : { w: el.clientWidth, h: el.clientHeight }));
    measure();
    if (typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return size;
}

const f = (n) => n.toFixed(1);

/** Banner with notched, pointed ends. `d` insets it. */
function bannerPath(w, h, d = 0) {
  const L = d;
  const R = w - d;
  const T = d;
  const B = h - d;
  const m = h / 2;
  const e = h * 0.44; // depth of each pointed end
  const x0 = L + e;
  const x1 = R - e;
  const hb = (B - T) / 2;
  return [
    `M${f(x0)} ${f(T)}`,
    `H${f(x1)}`,
    `C${f(x1 + e * 0.32)} ${f(T)} ${f(x1 + e * 0.42)} ${f(m - hb * 0.5)} ${f(x1 + e * 0.62)} ${f(m - hb * 0.34)}`,
    `Q${f(R - e * 0.12)} ${f(m - hb * 0.14)} ${f(R)} ${f(m)}`,
    `Q${f(R - e * 0.12)} ${f(m + hb * 0.14)} ${f(x1 + e * 0.62)} ${f(m + hb * 0.34)}`,
    `C${f(x1 + e * 0.42)} ${f(m + hb * 0.5)} ${f(x1 + e * 0.32)} ${f(B)} ${f(x1)} ${f(B)}`,
    `H${f(x0)}`,
    `C${f(x0 - e * 0.32)} ${f(B)} ${f(x0 - e * 0.42)} ${f(m + hb * 0.5)} ${f(x0 - e * 0.62)} ${f(m + hb * 0.34)}`,
    `Q${f(L + e * 0.12)} ${f(m + hb * 0.14)} ${f(L)} ${f(m)}`,
    `Q${f(L + e * 0.12)} ${f(m - hb * 0.14)} ${f(x0 - e * 0.62)} ${f(m - hb * 0.34)}`,
    `C${f(x0 - e * 0.42)} ${f(m - hb * 0.5)} ${f(x0 - e * 0.32)} ${f(T)} ${f(x0)} ${f(T)}`,
    "Z",
  ].join(" ");
}

/** Royal card: rounded panel with cusped, pointed ends and a small ogee crown on top. */
function cardPath(w, h, { e, ch, cw }, d = 0) {
  const L = d;
  const R = w - d;
  const T = ch + d; // top edge of the panel body
  const B = h - d;
  const m = (T + B) / 2;
  const hb = (B - T) / 2;
  const x0 = L + e;
  const x1 = R - e;
  const cx = w / 2;
  const k = Math.max(0, cw - d * 1.6);
  const tip = d * 1.4;
  const rise = T - tip;
  return [
    `M${f(x0)} ${f(T)}`,
    `L${f(cx - k / 2)} ${f(T)}`,
    `C${f(cx - k * 0.36)} ${f(T)} ${f(cx - k * 0.34)} ${f(T - rise * 0.62)} ${f(cx - k * 0.18)} ${f(T - rise * 0.8)}`,
    `C${f(cx - k * 0.08)} ${f(T - rise * 0.9)} ${f(cx - k * 0.04)} ${f(T - rise * 0.95)} ${f(cx)} ${f(tip)}`,
    `C${f(cx + k * 0.04)} ${f(T - rise * 0.95)} ${f(cx + k * 0.08)} ${f(T - rise * 0.9)} ${f(cx + k * 0.18)} ${f(T - rise * 0.8)}`,
    `C${f(cx + k * 0.34)} ${f(T - rise * 0.62)} ${f(cx + k * 0.36)} ${f(T)} ${f(cx + k / 2)} ${f(T)}`,
    `L${f(x1)} ${f(T)}`,
    // right end: rounded shoulder, a concave scallop, then out to the point
    `C${f(R - e * 0.25)} ${f(T)} ${f(R - e * 0.1)} ${f(T + hb * 0.12)} ${f(R - e * 0.14)} ${f(T + hb * 0.42)}`,
    `C${f(R - e * 0.18)} ${f(m - hb * 0.32)} ${f(R - e * 0.62)} ${f(m - hb * 0.3)} ${f(R - e * 0.5)} ${f(m - hb * 0.12)}`,
    `Q${f(R - e * 0.4)} ${f(m - hb * 0.02)} ${f(R)} ${f(m)}`,
    `Q${f(R - e * 0.4)} ${f(m + hb * 0.02)} ${f(R - e * 0.5)} ${f(m + hb * 0.12)}`,
    `C${f(R - e * 0.62)} ${f(m + hb * 0.3)} ${f(R - e * 0.18)} ${f(m + hb * 0.32)} ${f(R - e * 0.14)} ${f(B - hb * 0.42)}`,
    `C${f(R - e * 0.1)} ${f(B - hb * 0.12)} ${f(R - e * 0.25)} ${f(B)} ${f(x1)} ${f(B)}`,
    `L${f(x0)} ${f(B)}`,
    `C${f(L + e * 0.25)} ${f(B)} ${f(L + e * 0.1)} ${f(B - hb * 0.12)} ${f(L + e * 0.14)} ${f(B - hb * 0.42)}`,
    `C${f(L + e * 0.18)} ${f(m + hb * 0.32)} ${f(L + e * 0.62)} ${f(m + hb * 0.3)} ${f(L + e * 0.5)} ${f(m + hb * 0.12)}`,
    `Q${f(L + e * 0.4)} ${f(m + hb * 0.02)} ${f(L)} ${f(m)}`,
    `Q${f(L + e * 0.4)} ${f(m - hb * 0.02)} ${f(L + e * 0.5)} ${f(m - hb * 0.12)}`,
    `C${f(L + e * 0.62)} ${f(m - hb * 0.3)} ${f(L + e * 0.18)} ${f(m - hb * 0.32)} ${f(L + e * 0.14)} ${f(T + hb * 0.42)}`,
    `C${f(L + e * 0.1)} ${f(T + hb * 0.12)} ${f(L + e * 0.25)} ${f(T)} ${f(x0)} ${f(T)}`,
    "Z",
  ].join(" ");
}

function BannerFrame() {
  const ref = useRef(null);
  const s = useBoxSize(ref);
  return (
    <span ref={ref} className="tlx-frame" aria-hidden="true">
      {s && s.w > 0 && (
        <svg width={s.w} height={s.h} viewBox={`0 0 ${s.w} ${s.h}`}>
          <path d={bannerPath(s.w, s.h, 1.5)} fill="url(#tlx-maroon)" stroke="url(#tlx-gold)" strokeWidth="2.6" />
          <path d={bannerPath(s.w, s.h, 6)} fill="none" stroke="#e7c47a" strokeOpacity=".75" strokeWidth="1" />
          <circle cx={s.h * 0.36} cy={s.h / 2} r="2.4" fill="#f0cf7e" />
          <circle cx={s.w - s.h * 0.36} cy={s.h / 2} r="2.4" fill="#f0cf7e" />
        </svg>
      )}
    </span>
  );
}

function CardFrame() {
  const ref = useRef(null);
  const s = useBoxSize(ref);
  const narrow = s && s.w < 440;
  const shape = s && { e: narrow ? 18 : 26, ch: narrow ? 12 : 16, cw: Math.min(s.w * 0.34, narrow ? 110 : 150) };
  return (
    <span ref={ref} className="tlx-frame" aria-hidden="true">
      {s && s.w > 0 && (
        <svg width={s.w} height={s.h} viewBox={`0 0 ${s.w} ${s.h}`}>
          <path className="tlx-card__panel" d={cardPath(s.w, s.h, shape, 1.5)} fill="url(#tlx-cream)" stroke="url(#tlx-gold)" strokeWidth="2.4" />
          <path d={cardPath(s.w, s.h, shape, 7)} fill="none" stroke="#dcb76b" strokeOpacity=".7" strokeWidth="1" />
        </svg>
      )}
    </span>
  );
}

/** Shared gradients for the section. */
function TlDefs() {
  return (
    <svg className="tlx__defs" width="0" height="0" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="tlx-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#b8862f" />
          <stop offset=".3" stopColor="#f3d98f" />
          <stop offset=".55" stopColor="#c99635" />
          <stop offset=".8" stopColor="#f6e2a8" />
          <stop offset="1" stopColor="#b07d2a" />
        </linearGradient>
        <linearGradient id="tlx-cream" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fffbf3" />
          <stop offset=".6" stopColor="#fdf4e4" />
          <stop offset="1" stopColor="#f9ead2" />
        </linearGradient>
        <linearGradient id="tlx-maroon" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a3242f" />
          <stop offset=".55" stopColor="#7e1422" />
          <stop offset="1" stopColor="#62101a" />
        </linearGradient>
        <radialGradient id="tlx-disc" cx=".5" cy=".42" r=".6">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset=".7" stopColor="#fff7e8" />
          <stop offset="1" stopColor="#f6e4c2" />
        </radialGradient>
        <linearGradient id="tlx-petal" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f6dc95" />
          <stop offset=".6" stopColor="#d9a845" />
          <stop offset="1" stopColor="#b88430" />
        </linearGradient>
      </defs>
    </svg>
  );
}

/* ==========================================================================
   Ornaments
   ========================================================================== */

/** Line icons for the timeline medallions (drawn in a -18…18 box). */
const ICONS = {
  "ganesh-sthapana": (
    <>
      <path d="M-4 -11.5 L0 -16 L4 -11.5" />
      <path d="M-6.5 5 C-8 -3 -6.5 -11 0 -11.5 C6.5 -11 8 -3 6.5 5" />
      <path d="M-6.4 -6 C-13 -13 -19 -6 -17 1.5 C-15.5 7 -10.5 8.5 -6.6 5.5" />
      <path d="M6.4 -6 C13 -13 19 -6 17 1.5 C15.5 7 10.5 8.5 6.6 5.5" />
      <path d="M-3 3 C-3.4 9 -1 13.5 2.5 14.5 C5.5 15.2 6.6 12 4.4 11" />
      <path d="M3 3 C3 6 2.4 8 1.4 9.4" />
      <path d="M0 -9.5 V-6" />
      <circle cx="-3.2" cy="-2.5" r=".9" fill="currentColor" stroke="none" />
      <circle cx="3.2" cy="-2.5" r=".9" fill="currentColor" stroke="none" />
    </>
  ),
  mandvo: (
    <>
      <path d="M-15 -5 Q0 -18 15 -5 Z" />
      <path d="M0 -12 V-16.5" />
      <circle cx="0" cy="-17" r="1" fill="currentColor" />
      <path d="M-12.5 -5 V12 M12.5 -5 V12 M-5 -5 V12 M5 -5 V12" />
      <path d="M-12.5 -2 Q-8.7 2 -5 -2 M5 -2 Q8.7 2 12.5 -2 M-5 -2 Q0 2 5 -2" />
      <path d="M-16 12.5 H16" />
    </>
  ),
  "grah-shanti": (
    <>
      <path d="M-14 5 H14 L10 13.5 H-10 Z" />
      <path d="M0 3 C-7 -1 -6 -8 -1.5 -13.5 C-1.5 -8 1.5 -7 2.2 -10.5 C6.5 -5 7 0 0 3 Z" />
      <path d="M-7 3 C-10 0 -9.5 -3 -7.5 -5.5" />
      <path d="M7 3 C10 0 9.5 -3 7.5 -5.5" />
      <path d="M-8 9.2 H8" strokeDasharray="1.6 2.4" />
    </>
  ),
  pithi: (
    <>
      <path d="M-14 1 H14 C13 9.5 7.5 13.5 0 13.5 C-7.5 13.5 -13 9.5 -14 1 Z" />
      <path d="M-10 1 C-8 -5 -3.5 -8.5 0 -9.5 C3.5 -8.5 8 -5 10 1" />
      <path d="M-4 -3 C-2 -5 2 -5 4 -3" />
      <path d="M9 -7 C12 -13 17 -14 18 -12 C16 -7.5 12.5 -5.5 9 -7 Z" />
      <path d="M-11 -11 l1.6 1.6 M-14 -6.5 l2 0.6 M-8 -14.5 l0.6 2" />
    </>
  ),
  vana: (
    <>
      <path d="M-13 14 V-3 Q0 -18 13 -3 V14" />
      <path d="M-6.5 -7.5 V6 M6.5 -7.5 V6" />
      <path d="M-9 6 H9 V8.5 H-9 Z" />
      <path d="M-11 -6.5 c-2.4 -.5 -3.4 1.4 -2 3 M11 -6.5 c2.4 -.5 3.4 1.4 2 3 M-5 -11.6 c-2 -1.6 -4 0 -3 1.8 M5 -11.6 c2 -1.6 4 0 3 1.8" />
      <path d="M-15.5 14 H15.5" />
    </>
  ),
  garba: (
    <>
      <path d="M-12 -12 L12 12 M12 -12 L-12 12" strokeWidth="2.4" />
      <path d="M-8.5 -11 l3 3 M8.5 -11 l-3 3 M-11 8.5 l3 -3 M11 8.5 l-3 -3" strokeWidth="1.2" />
      <path d="M-12 12 l-1.2 4 M-12 12 l1.4 3.8 M12 12 l1.2 4 M12 12 l-1.4 3.8" strokeWidth="1.1" />
      <circle cx="-12" cy="-12" r="1.4" fill="currentColor" />
      <circle cx="12" cy="-12" r="1.4" fill="currentColor" />
    </>
  ),
  "hast-melap": (
    <>
      <path d="M-17.5 -1 L-10 -4 L-9 6 L-16.5 8 Z" />
      <path d="M17.5 -1 L10 -4 L9 6 L16.5 8 Z" />
      <path d="M-10 -3.6 C-5 -7 1 -6.5 4.5 -3.5 L10 -3.8" />
      <path d="M-9.2 5.8 C-4 8.5 3 8.2 9.2 5.6" />
      <path d="M-4 -5.5 C-1 -2.5 2 -2 4.5 -3.5 M-2 1 H5 M-1.5 4 H6.5" />
      <path d="M0 -14 c-1.6 -2.6 -5 -1 -3 1.6 L0 -9.6 L3 -12.4 c2 -2.6 -1.4 -4.2 -3 -1.6 Z" fill="currentColor" stroke="none" />
    </>
  ),
  fera: (
    <>
      <path d="M-15 14 H15 V10.5 H-15 Z M-11.5 10.5 V7 H11.5 V10.5 M-8 7 V3.5 H8 V7" />
      <path d="M0 2 C-5.5 -1 -5.5 -7.5 -1 -13.5 C-1 -9 2 -8 2.8 -11.5 C6.5 -6 5.5 -0.5 0 2 Z" />
      <path d="M-13 -9 l1.2 -2.4 1.2 2.4 -1.2 2.4z M13 -9 l1.2 -2.4 1.2 2.4 -1.2 2.4z" fill="currentColor" />
    </>
  ),
};

/** Gold scalloped medallion with the ritual's line icon. */
function Medallion({ id }) {
  const petals = Array.from({ length: 16 }, (_, i) => i * 22.5);
  return (
    <svg className="tlx-medal__svg" viewBox="-50 -50 100 100" aria-hidden="true">
      <g fill="url(#tlx-petal)" stroke="#b07d2a" strokeWidth=".5">
        {petals.map((a) => (
          <path key={a} d="M0 -48 C5 -44 7 -40 6 -35 L-6 -35 C-7 -40 -5 -44 0 -48 Z" transform={`rotate(${a})`} />
        ))}
      </g>
      <circle r="37" fill="url(#tlx-gold)" />
      <circle r="34" fill="url(#tlx-disc)" />
      <circle r="30.5" fill="none" stroke="#d4ab5b" strokeWidth=".8" strokeDasharray="1.4 2.2" />
      <g className="tlx-medal__icon" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" transform="scale(1.15)">
        {ICONS[id] || <circle r="8" />}
      </g>
    </svg>
  );
}

/** Small gold lotus (heading crest and timeline foot). */
function GoldLotus({ className }) {
  return (
    <svg className={className} viewBox="0 0 64 36" aria-hidden="true">
      <g fill="url(#tlx-petal)" stroke="#a8792a" strokeWidth=".6" strokeLinejoin="round">
        <path d="M32 2 C38 10 38 20 32 28 C26 20 26 10 32 2Z" />
        <path d="M30 28 C22 24 17 16 16 9 C24 12 29 19 31 26Z" />
        <path d="M34 28 C42 24 47 16 48 9 C40 12 35 19 33 26Z" />
        <path d="M29 29 C19 29 10 24 5 17 C15 17 24 22 30 27Z" />
        <path d="M35 29 C45 29 54 24 59 17 C49 17 40 22 34 27Z" />
        <path d="M14 30 Q32 37 50 30 Q32 33 14 30Z" />
      </g>
    </svg>
  );
}

/** Gold scroll flourish flanking the title (left; the right one is mirrored in CSS). */
function Flourish({ side }) {
  return (
    <svg className={`tlx__flourish tlx__flourish--${side}`} viewBox="0 0 96 40" aria-hidden="true">
      <g fill="none" stroke="url(#tlx-gold)" strokeWidth="2.2" strokeLinecap="round">
        <path d="M94 20 C80 20 70 22 60 28 C50 34 36 34 32 24 C29 16 38 10 44 16 C48 20 44 26 40 24" />
        <path d="M60 22 C54 14 44 8 32 10 C22 12 16 20 20 26" />
        <path d="M30 22 C22 30 12 30 6 24" />
      </g>
      <g fill="url(#tlx-gold)">
        <circle cx="4" cy="23" r="2.6" />
        <path d="M70 12 C66 8 66 4 70 2 C74 4 74 8 70 12Z" />
        <path d="M82 28 C80 32 76 34 72 32 C74 28 78 26 82 28Z" />
      </g>
    </svg>
  );
}

/** Maroon brocade corner with cream flowers and a gold vine (top-left; mirrored for the right). */
function BrocadeCorner({ side }) {
  const flowers = [
    [30, 34, 1.2],
    [86, 22, 0.9],
    [22, 92, 0.95],
    [132, 14, 0.7],
    [16, 144, 0.7],
    [62, 62, 0.75],
  ];
  return (
    <svg className={`tlx__corner tlx__corner--${side}`} viewBox="0 0 220 220" aria-hidden="true">
      <path d="M0 0 H218 C196 10 180 18 168 30 C150 34 132 44 120 60 C100 64 82 78 74 96 C58 104 44 120 38 140 C26 152 16 170 10 190 L0 218 Z" fill="url(#tlx-maroon)" />
      <path d="M218 0 C196 10 180 18 168 30 C150 34 132 44 120 60 C100 64 82 78 74 96 C58 104 44 120 38 140 C26 152 16 170 10 190 L0 218" fill="none" stroke="url(#tlx-gold)" strokeWidth="3" />
      <path d="M200 0 C180 10 164 22 152 32 C130 40 114 52 104 64 C86 72 70 84 62 100 C48 110 36 124 30 142 C20 156 12 172 4 196" fill="none" stroke="#e5c07a" strokeOpacity=".6" strokeWidth="1" strokeDasharray="2 3" />
      <g fill="none" stroke="#e2bb6c" strokeWidth="1.4" strokeLinecap="round" opacity=".9">
        <path d="M6 180 C20 130 40 90 80 60 C110 36 150 18 196 6" />
        <path d="M40 110 c-10 -4 -14 -14 -8 -22 M70 70 c-4 -10 0 -20 10 -22 M120 34 c-2 -8 4 -14 12 -12 M24 150 c-8 -2 -12 -10 -8 -16" />
      </g>
      <g fill="#d9b25e">
        {[
          [48, 102, -40],
          [96, 52, -30],
          [150, 24, -20],
          [18, 160, -60],
        ].map(([x, y, r], i) => (
          <path key={i} d="M0 0 C4 -6 10 -6 12 0 C10 4 4 4 0 0Z" transform={`translate(${x} ${y}) rotate(${r})`} />
        ))}
      </g>
      {flowers.map(([x, y, s], i) => (
        <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse key={a} cx="0" cy="-7" rx="5" ry="7.5" fill="#fbf1de" stroke="#d6b06a" strokeWidth=".6" transform={`rotate(${a})`} />
          ))}
          <circle r="3.6" fill="#e3b54f" />
          <circle r="1.6" fill="#b5651d" />
        </g>
      ))}
    </svg>
  );
}

/** Large faint scalloped palace arch behind the heading. */
function PalaceArch() {
  const d =
    "M0 420 V150 C40 150 70 130 90 104 C120 104 150 88 170 64 C210 64 240 46 262 26 C300 26 330 12 350 0 H850 C870 12 900 26 938 26 C960 46 990 64 1030 64 C1050 88 1080 104 1110 104 C1130 130 1160 150 1200 150 V420";
  return (
    <svg className="tlx__arch" viewBox="0 0 1200 420" preserveAspectRatio="none" aria-hidden="true">
      <path d={`${d} Z`} fill="#fffaf1" fillOpacity=".7" />
      <path d={d} fill="none" stroke="#d8b46a" strokeOpacity=".55" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** Faint outline lotus for the margins. */
function LotusOutline({ className }) {
  return (
    <svg className={className} viewBox="0 0 120 90" aria-hidden="true">
      <g fill="none" stroke="#c99635" strokeWidth="1.4" strokeLinejoin="round">
        <path d="M60 6 C72 22 72 44 60 62 C48 44 48 22 60 6Z" />
        <path d="M56 62 C40 56 30 40 30 24 C44 30 54 44 58 58Z" />
        <path d="M64 62 C80 56 90 40 90 24 C76 30 66 44 62 58Z" />
        <path d="M54 64 C34 64 16 54 6 40 C26 40 44 50 56 60Z" />
        <path d="M66 64 C86 64 104 54 114 40 C94 40 76 50 64 60Z" />
        <path d="M60 64 C58 74 52 82 44 88 M60 64 C64 72 72 78 82 80" />
      </g>
    </svg>
  );
}

function Bell({ id }) {
  return (
    <div className={`tlx__bell tlx__bell--${id}`} aria-hidden="true">
      <Img src="/assets/blessings/bell-sm.webp" srcSet="/assets/blessings/bell-sm.webp 148w, /assets/blessings/bell.webp 257w" sizes="5vw" w="148" h="300" />
    </div>
  );
}

function Sparkles({ points }) {
  return points.map(([x, y, s, d], i) => <span key={i} className="tlx-spark" style={{ left: `${x}%`, top: `${y}%`, "--s": s, "--d": `${d}s` }} aria-hidden="true" />);
}

/** Drifting rose petals, spread in bands down the section: [left %, top %, delay s, duration s, size, drift px]. */
const PETALS = [
  [7, 0, 0, 17, 1, 60],
  [91, 4, 9, 20, 0.85, -50],
  [24, 26, 6, 21, 0.8, -40],
  [78, 30, 3, 18, 1, 40],
  [10, 52, 11, 19, 0.9, 50],
  [88, 58, 14, 23, 0.75, -60],
];

/* ==========================================================================
   Section
   ========================================================================== */
/**
 * During the celebrations: the ceremony happening now or next ({ id, now }),
 * re-checked every minute. Null before and after.
 */
function useCurrentCeremony(config) {
  const [cur, setCur] = useState(() => currentCeremony(config));
  useEffect(() => {
    const id = setInterval(() => setCur(currentCeremony(config)), 60_000);
    return () => clearInterval(id);
  }, [config]);
  return cur;
}

export default function Timeline() {
  const { config, t, tx, lang, reducedMotion } = useApp();
  const ready = useSiteReady();
  const ref = useRef(null);
  const live = useInView(ref, { rootMargin: "80px" });
  const tz = config.wedding.timezone;
  const days = useMemo(() => scheduleDays(config), [config]);
  const current = useCurrentCeremony(config);
  useReveal(ref, [lang]);

  // the golden spine draws itself as you scroll
  useLayoutEffect(() => {
    if (reducedMotion || !ready) return undefined;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".tlx__spine-fill",
        { scaleY: 0 },
        { scaleY: 1, ease: "none", scrollTrigger: { trigger: ".tlx__list", start: "top 72%", end: "bottom 62%", scrub: 0.6 } }
      );
    }, ref);
    return () => ctx.revert();
  }, [reducedMotion, ready]);

  let n = 0;
  let dayNo = 0;
  return (
    <section ref={ref} id="timeline" className={`tlx${live ? " is-live" : ""}`} aria-labelledby="timeline-title">
      <TlDefs />

      {/* ---------- backdrop ---------- */}
      <div className="tlx__bg" aria-hidden="true">
        <span className="tlx__light" />
        <PalaceArch />
        <Img className="tlx__palace tlx__palace--l" src="/assets/family/palace-sm.webp" w="480" h="154" />
        <Img className="tlx__palace tlx__palace--r" src="/assets/family/palace-sm.webp" w="480" h="154" />
        <Img className="tlx__palace tlx__palace--bl" src="/assets/family/palace-sm.webp" w="480" h="154" />
        <LotusOutline className="tlx__lotus-line tlx__lotus-line--l" />
        <LotusOutline className="tlx__lotus-line tlx__lotus-line--r" />
        <LotusOutline className="tlx__lotus-line tlx__lotus-line--m" />
        <BrocadeCorner side="l" />
        <BrocadeCorner side="r" />
        <Img className="tlx__leaves tlx__leaves--l" src="/assets/blessings/banana-l-sm.webp" w="380" h="437" />
        <Img className="tlx__leaves tlx__leaves--r" src="/assets/blessings/banana-r-sm.webp" w="380" h="405" />
        <Img className="tlx__flowers tlx__flowers--l" src="/assets/couple/floral-corner-sm.webp" w="420" h="385" />
        <Img className="tlx__flowers tlx__flowers--r" src="/assets/couple/floral-corner-sm.webp" w="420" h="385" />
      </div>
      <Bell id="l1" />
      <Bell id="l2" />
      <Bell id="r1" />
      <Bell id="r2" />
      {!reducedMotion && (
        <div className="tlx__petals" aria-hidden="true">
          {PETALS.map(([x, top, d, dur, s, dx], i) => (
            <span key={i} className="tlx-petal" style={{ left: `${x}%`, "--top": `${top}%`, "--d": `${-d}s`, "--dur": `${dur}s`, "--s": s, "--dx": `${dx}px` }} />
          ))}
        </div>
      )}

      <div className="tlx__inner">
        {/* ---------- heading ---------- */}
        <header className="tlx__head">
          <GoldLotus className="tlx__crest" />
          <div className="tlx__title-row" data-reveal="up">
            <Flourish side="l" />
            <h2 id="timeline-title" className="tlx__title">
              {t("sections.timeline")}
            </h2>
            <Flourish side="r" />
          </div>
          <Sparkles points={[[18, 40, 0.8, 0.4], [82, 34, 0.7, 1.8]]} />
        </header>

        {/* ---------- timeline ---------- */}
        <div className="tlx__list">
          <div className="tlx__spine" aria-hidden="true">
            <span className="tlx__spine-fill" />
          </div>
          <span className="tlx__bead tlx__bead--top" aria-hidden="true" />

          {days.map((day) => (
            <div className="tlx-day" key={day.key}>
              <h3 className="tlx-banner" data-reveal="scale">
                <BannerFrame />
                {day.start ? (
                  <>
                    <span className="tlx-banner__n">{t("day", { n: ++dayNo })}</span>
                    <span className="tlx-banner__date">
                      {formatWeekday(day.start, lang, tz)}, {formatDate(day.start, lang, tz)}
                    </span>
                  </>
                ) : (
                  <span className="tlx-banner__date">{t("dateTba")}</span>
                )}
              </h3>

              <ol className="tlx-day__events">
                {day.events.map((c) => {
                  const side = n++ % 2 ? "right" : "left";
                  return (
                    <li key={c.id} className={`tlx-ev tlx-ev--${side}${current?.id === c.id ? " is-current" : ""}`}>
                      <span className="tlx-medal" data-reveal="scale">
                        <span className="tlx-medal__glow" aria-hidden="true" />
                        <Medallion id={c.id} />
                      </span>
                      <article className="tlx-card" data-reveal={side} aria-labelledby={`tl-${c.id}`}>
                        <CardFrame />
                        <div className="tlx-card__art">
                          <span className="tlx-card__halo" aria-hidden="true" />
                          <RitualImg c={c} />
                          <Sparkles points={[[16, 22, 0.6, 0.2], [86, 30, 0.5, 1.7]]} />
                        </div>
                        <div className="tlx-card__info">
                          <p className="tlx-card__time">
                            <Clock aria-hidden="true" />
                            <span>
                              {c.confirmed && c.start
                                ? `${formatTime(c.start, lang, tz)}${c.endTime ? ` – ${formatTime(c.end, lang, tz)}` : ""}`
                                : t("detailsSoon")}
                            </span>
                          </p>
                          {current?.id === c.id && (
                            <p className="tlx-card__now">
                              <span className="tlx-card__now-dot" aria-hidden="true" />
                              {t(current.now ? "happeningNow" : "upNext")}
                            </p>
                          )}
                          <h4 id={`tl-${c.id}`} className="tlx-card__name">
                            {tx(c.name)}
                          </h4>
                          {c.host && (
                            <p className="tlx-card__venue tlx-card__host">
                              <UserRound aria-hidden="true" />
                              <span>{tx(c.host)}</span>
                            </p>
                          )}
                          {c.venue && (
                            <p className="tlx-card__venue">
                              <MapPin aria-hidden="true" />
                              <span>{tx(c.venue.name)}</span>
                            </p>
                          )}
                          {c.description && <p className="tlx-card__desc">{tx(c.description)}</p>}
                        </div>
                      </article>
                    </li>
                  );
                })}
              </ol>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
