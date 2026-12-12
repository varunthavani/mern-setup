import { memo, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useApp } from "../context/AppContext.jsx";
import { useReveal } from "../animations/useReveal.js";
import { mapsSearchUrl } from "../utils/links.js";
import { formatDate, formatTime, zonedToDate } from "../utils/time.js";

/*
 * Scene 12 — "લગ્ન સ્થળ" (Wedding Venue). One venue: the wedding's main venue
 * (`wedding.mainVenueId` in weddingConfig.js), shown on a royal cream card.
 *
 *   < 1024px   heading, framed palace, name, address, date, time, maps button
 *              and the golden lotus, stacked (the mobile reference)
 *   ≥ 1024px   the framed palace on the left, the details on the right, with a
 *              thin golden divider between them (the desktop reference)
 *
 * The framed palace, peacock feather and lotus are cut from the references by
 * `npm run assets:venue`; the lanterns are the hero's. The card's cusped
 * border is drawn as SVG at the card's measured size, so its curves never
 * stretch; everything else is SVG/CSS with live, bilingual text.
 */
const A = "/assets/venue/";

/* ------------------------------------------------------------------ */
/* Card border                                                         */
/* ------------------------------------------------------------------ */

/** The ornament unit (px) of a card `w` wide: peaks, notches and shoulders scale with it. */
const unitFor = (w) => Math.round(Math.min(26, Math.max(15, w * 0.024)));

/**
 * The card's outline at `w` × `h`, `k` px inside its edge: a small ogee peak
 * at the top, a concave notch and an outward shoulder at each corner, and a
 * pointed dip under the lotus at the bottom.
 */
function cardPath(w, h, u, k = 0) {
  const peak = u * 0.95 - k * 0.4;
  const pw = u * 2.6 - k * 0.6;
  const d = u * 1.15;
  const cr = Math.max(4, u * 1.15 - k * 0.7);
  const sh = u * 1.5;
  const cx = w / 2;
  const R = w - 1.5 - k;
  const T = 1.5 + u * 0.95 + k, B = h - 1.5 - u * 0.95 - k;
  const f = (n) => n.toFixed(1);
  const side = (x, s) => f(cx + s * (x - cx));
  const half = (s) => {
    // the left half is the right one mirrored and run backwards: its concave
    // notch arcs keep the same sweep flag
    const X = (x) => side(x, s);
    return s > 0
      ? `C${X(cx + pw * 0.14)} ${f(T - peak * 0.5)} ${X(cx + pw * 0.42)} ${f(T)} ${X(cx + pw)} ${f(T)}` +
          `L${X(R - d - cr)} ${f(T)}A${f(cr)} ${f(cr)} 0 0 0 ${X(R - d)} ${f(T + cr)}` +
          `C${X(R - d)} ${f(T + cr + sh * 0.55)} ${X(R)} ${f(T + cr + sh * 0.45)} ${X(R)} ${f(T + cr + sh)}` +
          `L${X(R)} ${f(B - cr - sh)}C${X(R)} ${f(B - cr - sh * 0.45)} ${X(R - d)} ${f(B - cr - sh * 0.55)} ${X(R - d)} ${f(B - cr)}` +
          `A${f(cr)} ${f(cr)} 0 0 0 ${X(R - d - cr)} ${f(B)}L${X(cx + pw)} ${f(B)}` +
          `C${X(cx + pw * 0.42)} ${f(B)} ${X(cx + pw * 0.14)} ${f(B + peak * 0.5)} ${f(cx)} ${f(B + peak)}`
      : `C${X(cx + pw * 0.14)} ${f(B + peak * 0.5)} ${X(cx + pw * 0.42)} ${f(B)} ${X(cx + pw)} ${f(B)}` +
          `L${X(R - d - cr)} ${f(B)}A${f(cr)} ${f(cr)} 0 0 0 ${X(R - d)} ${f(B - cr)}` +
          `C${X(R - d)} ${f(B - cr - sh * 0.55)} ${X(R)} ${f(B - cr - sh * 0.45)} ${X(R)} ${f(B - cr - sh)}` +
          `L${X(R)} ${f(T + cr + sh)}C${X(R)} ${f(T + cr + sh * 0.45)} ${X(R - d)} ${f(T + cr + sh * 0.55)} ${X(R - d)} ${f(T + cr)}` +
          `A${f(cr)} ${f(cr)} 0 0 0 ${X(R - d - cr)} ${f(T)}L${X(cx + pw)} ${f(T)}` +
          `C${X(cx + pw * 0.42)} ${f(T)} ${X(cx + pw * 0.14)} ${f(T - peak * 0.5)} ${f(cx)} ${f(T - peak)}`;
  };
  return `M${f(cx)} ${f(T - peak)}${half(1)}${half(-1)}Z`;
}

/** Measures an element's box (rounded px), updating on resize. */
function useBox(ref) {
  const [box, setBox] = useState(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const set = () => {
      const w = Math.round(el.offsetWidth), h = Math.round(el.offsetHeight);
      setBox((b) => (b && b.w === w && b.h === h ? b : { w, h }));
    };
    set();
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return box;
}

const CardBorder = memo(function CardBorder({ w, h, u }) {
  const outer = cardPath(w, h, u);
  return (
    <svg className="vn-card__frame" viewBox={`0 0 ${w} ${h}`} width={w} height={h} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="vn-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fffaf1" />
          <stop offset="1" stopColor="#fdf3e2" />
        </linearGradient>
        <linearGradient id="vn-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e2a93f" />
          <stop offset="0.3" stopColor="#fbd27c" />
          <stop offset="0.55" stopColor="#d9a040" />
          <stop offset="0.8" stopColor="#fbd685" />
          <stop offset="1" stopColor="#dca545" />
        </linearGradient>
      </defs>
      <path className="vn-card__fill" d={outer} fill="url(#vn-fill)" />
      <path d={cardPath(w, h, u, 7)} fill="none" stroke="#e9c27a" strokeOpacity="0.45" strokeWidth="1" />
      <path d={outer} fill="none" stroke="url(#vn-gold)" strokeWidth="2.6" />
      <path className="vn-card__shimmer" d={outer} pathLength="1000" fill="none" stroke="#fff6d2" strokeWidth="2" />
    </svg>
  );
});

/* ------------------------------------------------------------------ */
/* Ornaments and icons                                                 */
/* ------------------------------------------------------------------ */

/** Gold line ending in a scroll curl, beside the heading (`flip` for the right side). */
const Flourish = memo(function Flourish({ flip = false }) {
  return (
    <svg className={`vn-head__flourish ${flip ? "vn-head__flourish--r" : ""}`} viewBox="0 0 130 24" aria-hidden="true" focusable="false">
      <path d="M2 12H86" stroke="url(#vn-g-h)" strokeWidth="1.6" strokeLinecap="round" />
      <path
        d="M84 12c6-7 15-7 18-1s-3 10-8 8-3-8 2-7M104 12c4 0 8-4 12-4 5 0 7 4 4 7-3 2-7 0-5-3M104 12c4 0 8 4 12 4 5 0 7-4 4-7"
        fill="none"
        stroke="#c99637"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <path d="M121 12l4-3 4 3-4 3z" fill="#d9a441" />
    </svg>
  );
});

/** Thin gold rule with three diamonds at its centre. */
const DiamondRule = memo(function DiamondRule({ className = "" }) {
  return (
    <svg className={`vn-rule ${className}`} viewBox="0 0 240 14" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">
      <path d="M4 7H100M140 7H236" stroke="url(#vn-g-h)" strokeWidth="1.3" />
      <circle cx="104" cy="7" r="2.4" fill="none" stroke="#c99637" strokeWidth="1.2" />
      <circle cx="136" cy="7" r="2.4" fill="none" stroke="#c99637" strokeWidth="1.2" />
      <path d="M120 1l6 6-6 6-6-6z" fill="#d9a441" />
      <path d="M120 4.6l2.4 2.4-2.4 2.4-2.4-2.4z" fill="#fff4d6" />
      <path d="M110 7l2.6-2.6 2.6 2.6-2.6 2.6zM124.8 7l2.6-2.6 2.6 2.6-2.6 2.6z" fill="#d9a441" />
    </svg>
  );
});

/** Faint palace silhouette in a lower corner of the section (`flip` for the right). */
const PalaceSilhouette = memo(function PalaceSilhouette({ flip = false }) {
  return (
    <svg className={`vn-bg__palace ${flip ? "vn-bg__palace--r" : ""}`} viewBox="0 0 300 150" aria-hidden="true" focusable="false">
      <g fill="currentColor">
        <path d="M0 150V118c20-6 30-6 46-2V96h8V78c0-9 8-15 8-15s8 6 8 15v18h8v24h40V92c0-18 18-30 30-36 2-8 5-12 5-12s3 4 5 12c12 6 30 18 30 36v28h40V96h8V78c0-9 8-15 8-15s8 6 8 15v18h8v26c14-4 26-4 40 2v26z" />
        <path d="M140 44v-8h4v8z" />
        <path d="M58 63v-6h2v6zM238 63v-6h2v6z" />
      </g>
      <g fill="#fff" fillOpacity="0.55">
        <path d="M134 150v-30c0-9 7-15 16-15s16 6 16 15v30z" />
        <path d="M92 150v-18c0-5 4-8 7-8s7 3 7 8v18zM194 150v-18c0-5 4-8 7-8s7 3 7 8v18z" />
      </g>
    </svg>
  );
});

/** Light arch line with a vine curling off it, in a top corner (`flip` for the right). */
const CornerArch = memo(function CornerArch({ flip = false }) {
  return (
    <svg className={`vn-bg__corner ${flip ? "vn-bg__corner--r" : ""}`} viewBox="0 0 220 200" aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" strokeLinecap="round">
        <path d="M0 196C10 130 40 96 78 82c22-8 30-30 34-52 4 22 12 30 26 34" strokeWidth="1.6" />
        <path d="M0 176C12 120 38 92 70 78" strokeWidth="1" opacity="0.7" />
        <path d="M118 22c16-12 36-12 50-4M150 12c4-8 12-10 18-8M168 26c10-2 18 2 22 10M134 14c-2-8 2-12 8-12" strokeWidth="1.1" />
      </g>
      <g fill="currentColor" opacity="0.8">
        <path d="M168 18c6-6 14-6 18 0-6 4-12 4-18 0zM186 36c8-2 14 2 16 8-8 0-12-2-16-8zM142 2c4 4 4 10 0 14-4-4-4-10 0-14z" />
      </g>
    </svg>
  );
});

/** Hanging golden lantern on a chain, swinging gently. */
function Lantern({ id }) {
  return (
    <span className={`vn-lantern vn-lantern--${id}`} aria-hidden="true">
      <span className="vn-lantern__chain" />
      <span className="vn-lantern__glow" />
      <img className="vn-lantern__img" src="/assets/hero/lantern-hanging.webp" width="192" height="520" alt="" loading="lazy" decoding="async" draggable="false" />
    </span>
  );
}

function PinIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M12 1.5a8 8 0 0 0-8 8c0 5.6 6.6 11.9 7.2 12.5a1.2 1.2 0 0 0 1.6 0C13.4 21.4 20 15.1 20 9.5a8 8 0 0 0-8-8zm0 11.2a3.3 3.3 0 1 1 0-6.6 3.3 3.3 0 0 1 0 6.6z" fill="currentColor" />
    </svg>
  );
}

function CalendarIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
      <rect x="3" y="4.5" width="18" height="16.5" rx="2.6" stroke="currentColor" strokeWidth="1.9" />
      <path d="M3 9.5h18M8 2.5v4M16 2.5v4" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
      <g fill="#d9a441">
        <circle cx="8" cy="13.2" r="1.15" />
        <circle cx="12" cy="13.2" r="1.15" />
        <circle cx="16" cy="13.2" r="1.15" />
        <circle cx="8" cy="17" r="1.15" />
        <circle cx="12" cy="17" r="1.15" />
        <circle cx="16" cy="17" r="1.15" />
      </g>
    </svg>
  );
}

function ClockIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="9.6" stroke="currentColor" strokeWidth="1.9" />
      <path d="M12 6.6V12h4.4" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function MapIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M8.5 11.5 3 13.6v11l7-2.6 8 2.6 7-2.6v-11l-4.6 1.8" />
      <path d="M10 22V15.8M18 24.6v-6.2" />
      <path d="M14 2.6a5.6 5.6 0 0 0-5.6 5.6c0 4.1 5.6 9.6 5.6 9.6s5.6-5.5 5.6-9.6A5.6 5.6 0 0 0 14 2.6z" />
      <circle cx="14" cy="8.2" r="2" />
    </svg>
  );
}

function ChevronIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="m9 5 7 7-7 7" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Section                                                             */
/* ------------------------------------------------------------------ */
export default function Venue() {
  const { config, t, tx, lang } = useApp();
  const ref = useRef(null);
  const cardRef = useRef(null);
  const lotusRef = useRef(null);
  const box = useBox(cardRef);
  const [live, setLive] = useState(false);
  const [seen, setSeen] = useState(false);
  useReveal(ref);

  // the ambient motion (lanterns, feather, shimmer) runs only while on screen;
  // the lotus blooms the first time the card comes into view
  useEffect(() => {
    const el = ref.current;
    const lotus = lotusRef.current;
    if (!el || !lotus) return undefined;
    const io = new IntersectionObserver(([e]) => setLive(e.isIntersecting), { rootMargin: "80px 0px" });
    const bloom = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        setSeen(true);
        bloom.disconnect();
      },
      { rootMargin: "0px 0px -6% 0px" }
    );
    io.observe(el);
    bloom.observe(lotus);
    return () => {
      io.disconnect();
      bloom.disconnect();
    };
  }, []);

  const { wedding } = config;
  const venue = config.venues[wedding.mainVenueId];
  if (!venue) return null;
  const when = zonedToDate(wedding.date, wedding.time, wedding.timezone);
  const u = box ? unitFor(box.w) : null;

  return (
    <section ref={ref} id="venue" className={`section venue paper vn${live ? " is-live" : ""}${seen ? " is-seen" : ""}`} aria-labelledby="venue-title">
      {/* shared gradient for the small ornaments */}
      <svg className="vn__defs" aria-hidden="true" focusable="false">
        <linearGradient id="vn-g-h" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#d9a441" stopOpacity="0" />
          <stop offset="0.35" stopColor="#d9a441" />
          <stop offset="1" stopColor="#c99637" />
        </linearGradient>
      </svg>

      <div className="vn-bg" aria-hidden="true">
        <CornerArch />
        <CornerArch flip />
        <PalaceSilhouette />
        <PalaceSilhouette flip />
      </div>
      <Lantern id="l1" />
      <Lantern id="l2" />
      <Lantern id="r1" />
      <Lantern id="r2" />

      <header className="vn-head">
        <img
          className="vn-head__feather"
          src={`${A}feather.webp`}
          srcSet={`${A}feather-sm.webp 180w, ${A}feather.webp 273w`}
          sizes="(min-width: 1024px) 150px, 112px"
          width="273"
          height="113"
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          draggable="false"
          data-reveal="fade"
        />
        <div className="vn-head__row" data-reveal="fade" data-delay="0.1">
          <Flourish />
          <h2 id="venue-title" className="vn-head__title">
            {t("sections.venue")}
          </h2>
          <Flourish flip />
        </div>
        <DiamondRule className="vn-head__rule" />
      </header>

      <article ref={cardRef} className="vn-card" style={u ? { "--u": `${u}px` } : undefined} data-reveal="up" data-delay="0.15">
        {box && <CardBorder w={box.w} h={box.h} u={u} />}
        <div className="vn-card__body">
          <figure className="vn-card__art">
            <img
              src={`${A}frame.webp`}
              srcSet={`${A}frame-sm.webp 420w, ${A}frame.webp 640w`}
              sizes="(min-width: 1024px) 34vw, (min-width: 768px) 460px, 78vw"
              width="640"
              height="394"
              alt={tx(venue.name)}
              loading="lazy"
              decoding="async"
              draggable="false"
            />
          </figure>
          <span className="vn-card__divider" aria-hidden="true" />
          <div className="vn-card__info">
            <h3 className="vn-card__name">
              <PinIcon className="vn-card__name-pin" />
              <span>{tx(venue.name)}</span>
            </h3>
            <DiamondRule className="vn-card__rule" />
            <ul className="vn-facts">
              <li>
                <PinIcon className="vn-facts__icon vn-facts__icon--gold" />
                <span>{tx(venue.address)}</span>
              </li>
              <li>
                <CalendarIcon className="vn-facts__icon" />
                <span>{formatDate(when, lang, wedding.timezone, { weekday: "long" })}</span>
              </li>
              <li>
                <ClockIcon className="vn-facts__icon" />
                <span>{formatTime(when, lang, wedding.timezone)}</span>
              </li>
            </ul>
            <a className="vn-maps" href={mapsSearchUrl(venue)} target="_blank" rel="noopener noreferrer">
              <MapIcon className="vn-maps__icon" />
              <span className="vn-maps__label">{t("viewLocation")}</span>
              <ChevronIcon className="vn-maps__chevron" />
            </a>
          </div>
        </div>
        <img
          ref={lotusRef}
          className="vn-card__lotus"
          src={`${A}lotus.webp`}
          srcSet={`${A}lotus-sm.webp 150w, ${A}lotus.webp 222w`}
          sizes="(min-width: 1024px) 150px, 120px"
          width="222"
          height="87"
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          draggable="false"
        />
      </article>
    </section>
  );
}
