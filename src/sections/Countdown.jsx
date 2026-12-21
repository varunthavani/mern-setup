import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { gsap, ScrollTrigger } from "../animations/gsap.js";
import { useApp, useSiteReady } from "../context/AppContext.jsx";
import { useInView } from "../hooks/useInView.js";
import { useCountdown } from "../hooks/useCountdown.js";
import { formatDate, zonedToDate } from "../utils/time.js";
import { confirmedCeremonies, coupleNames, toCalendarEvent } from "../utils/content.js";
import { downloadIcs, googleCalendarUrl } from "../utils/calendar.js";
import Particles from "../components/Particles.jsx";

const C = "/assets/countdown/";
const B = "/assets/blessings/";
const H = "/assets/hero/";
const PETALS = { src: `${H}petals.webp`, count: 12, cell: 72 };

/** Decorative <img>: never selectable, draggable or clickable. */
function Art({ className, src, w, h, lazy = true, ...rest }) {
  return <img className={className} src={src} width={w} height={h} alt="" decoding="async" loading={lazy ? "lazy" : undefined} draggable="false" {...rest} />;
}

const srcSet = (name, big, small) => `${C}${name}-sm.webp ${small}w, ${C}${name}.webp ${big}w`;

/** Carved stambh: head and base keep their proportions, the plain fluted shaft stretches. */
function Stambh({ side }) {
  return (
    <div className={`shubh__stambh shubh__stambh--${side}`} aria-hidden="true">
      <Art src={`${C}stambh-head-sm.webp`} srcSet={srcSet("stambh-head", 220, 120)} sizes="(max-width: 640px) 9vw, 6vw" w="120" h="110" />
      <Art className="shubh__shaft" src={`${C}stambh-shaft-sm.webp`} srcSet={srcSet("stambh-shaft", 220, 120)} sizes="(max-width: 640px) 9vw, 6vw" w="120" h="103" />
      <Art src={`${C}stambh-foot-sm.webp`} srcSet={srcSet("stambh-foot", 220, 120)} sizes="(max-width: 640px) 9vw, 6vw" w="120" h="172" />
    </div>
  );
}

/**
 * Cream & gold cusped arch shoulder (left; the right one is mirrored in CSS).
 * Its leg, x 0–110 of the 460-wide viewBox, rests on the stambh capital.
 */
function ArchShoulder({ side }) {
  const g = `shubh-gold-${side}`;
  const s = `shubh-stone-${side}`;
  // Cusped intrados: five lobes from the leg (110,260) up to the crown (460,0).
  const lobes = "M110 262 L110 214 A44 44 0 0 1 131 176 A56 56 0 0 1 177 112 A64 64 0 0 1 253 56 A70 70 0 0 1 350 18 A72 72 0 0 1 462 2";
  return (
    <svg className={`shubh__arch shubh__arch--${side}`} viewBox="0 0 460 262" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id={g} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#a87a2c" />
          <stop offset=".35" stopColor="#f1d690" />
          <stop offset=".6" stopColor="#c99635" />
          <stop offset="1" stopColor="#f3dfa6" />
        </linearGradient>
        <linearGradient id={s} x1="0" y1="0" x2=".6" y2="1">
          <stop offset="0" stopColor="#f6e9d0" />
          <stop offset=".55" stopColor="#fbf3e4" />
          <stop offset="1" stopColor="#f1e1c3" />
        </linearGradient>
      </defs>
      {/* carved stone spandrel */}
      <path d={`M0 0 H462 L462 2 A72 72 0 0 0 350 18 A70 70 0 0 0 253 56 A64 64 0 0 0 177 112 A56 56 0 0 0 131 176 A44 44 0 0 0 110 214 L110 262 H0 Z`} fill={`url(#${s})`} />
      {/* faint filigree */}
      <g fill="none" stroke="#d2aa5a" strokeOpacity=".42" strokeWidth="1.3">
        <path d="M24 150 c10 -26 34 -30 44 -14 c8 12 -6 24 -16 16 c-6 -6 2 -14 8 -10" />
        <path d="M40 70 c14 -22 42 -22 50 -2 c6 14 -10 22 -18 12 c-5 -7 3 -13 8 -9" />
        <path d="M130 30 c18 -18 46 -12 50 8 c3 14 -14 18 -20 8 c-4 -7 4 -12 9 -8" />
        <path d="M250 12 c14 -10 34 -6 38 6" />
        <path d="M20 220 c16 -8 30 -2 34 10 M60 200 c4 -14 18 -20 30 -14" />
        <path d="M86 116 c6 -16 22 -22 34 -14 M150 64 c10 -12 28 -12 34 -2" />
      </g>
      <g fill="#d2aa5a" fillOpacity=".38">
        <circle cx="74" cy="104" r="3" />
        <circle cx="196" cy="30" r="3" />
        <circle cx="40" cy="186" r="3" />
        <circle cx="312" cy="8" r="2.4" />
      </g>
      {/* extrados moulding */}
      <path d="M78 262 V214 C78 120 200 -20 462 -30" fill="none" stroke={`url(#${g})`} strokeWidth="3" />
      <path d="M86 262 V216 C88 128 206 -10 462 -20" fill="none" stroke="#c99635" strokeOpacity=".55" strokeWidth="1" strokeDasharray="4 4" />
      {/* cusped intrados: shadow, gold band, highlight */}
      <path d={lobes} fill="none" stroke="#8a6224" strokeOpacity=".25" strokeWidth="9" transform="translate(2 4)" />
      <path d={lobes} fill="none" stroke={`url(#${g})`} strokeWidth="7" />
      <path d={lobes} fill="none" stroke="#fff6dc" strokeOpacity=".8" strokeWidth="1.4" transform="translate(-1.5 -1.5)" />
      {/* capital moulding on the leg */}
      <rect x="0" y="250" width="114" height="12" fill={`url(#${g})`} />
      <rect x="0" y="246" width="114" height="2" fill="#c99635" fillOpacity=".6" />
    </svg>
  );
}

/** Golden line-art lotus with scrolled rules — sits above the heading. */
function LotusOrnament() {
  const side = (
    <g fill="none" stroke="url(#shubh-lotus-g)" strokeWidth="2" strokeLinecap="round">
      <path d="M16 52 H108" />
      <path d="M108 52 c4 -10 16 -12 20 -4 c3 6 -4 11 -9 7 c-3 -3 0 -7 3 -6" />
      <path d="M136 52 c6 -2 14 -2 20 0 c-6 2 -14 2 -20 0z" />
      <circle cx="10" cy="52" r="3" fill="#c99635" stroke="none" />
      <circle cx="84" cy="52" r="4.5" />
      <circle cx="70" cy="52" r="2.2" fill="#c99635" stroke="none" />
    </g>
  );
  return (
    <svg className="shubh__lotus" viewBox="0 0 400 84" aria-hidden="true">
      <defs>
        <linearGradient id="shubh-lotus-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#b5852f" />
          <stop offset=".5" stopColor="#ecc978" />
          <stop offset="1" stopColor="#c08d33" />
        </linearGradient>
      </defs>
      {side}
      <g transform="matrix(-1 0 0 1 400 0)">{side}</g>
      <g fill="rgba(232,199,125,.16)" stroke="url(#shubh-lotus-g)" strokeWidth="2.4" strokeLinejoin="round">
        <path d="M200 6 C216 24 218 48 200 68 C182 48 184 24 200 6Z" />
        <path d="M197 66 C183 54 172 36 168 20 C184 28 195 44 199 60" />
        <path d="M203 66 C217 54 228 36 232 20 C216 28 205 44 201 60" />
        <path d="M195 68 C174 64 158 52 147 36 C166 38 184 50 197 64" />
        <path d="M205 68 C226 64 242 52 253 36 C234 38 216 50 203 64" />
        <path d="M172 70 Q200 80 228 70" fill="none" />
      </g>
      <path d="M200 74 l4 5 -4 5 -4 -5z" fill="#c99635" />
    </svg>
  );
}

/** Thin gold rule with three diamonds — beneath the heading. */
function RuleDivider() {
  return (
    <svg className="shubh__rule" viewBox="0 0 300 16" aria-hidden="true">
      <g fill="#c99635">
        <path d="M8 8 H124 M176 8 H292" stroke="#c99635" strokeWidth="1.3" />
        <circle cx="6" cy="8" r="2" />
        <circle cx="294" cy="8" r="2" />
        <path d="M137 8 l5 -4 5 4 -5 4z" />
        <path d="M153 8 l-5 -4 5 4z" />
        <path d="M150 1.5 l6.5 6.5 -6.5 6.5 -6.5 -6.5z" />
        <path d="M163 8 l-5 -4 -5 4 5 4z" />
      </g>
    </svg>
  );
}

/** Diya body with three flames as separate, independently flickering layers. */
function Diya({ side }) {
  return (
    <div className={`shubh__diya shubh__diya--${side}`} aria-hidden="true">
      <span className="shubh__diya-glow" />
      <Art className="shubh__diya-img" src={`${C}diya.webp`} w="240" h="349" />
      <Art className="shubh__flame shubh__flame--l" src={`${C}diya-flame-l.webp`} w="48" h="95" />
      <Art className="shubh__flame shubh__flame--c" src={`${C}diya-flame-c.webp`} w="67" h="152" />
      <Art className="shubh__flame shubh__flame--r" src={`${C}diya-flame-r.webp`} w="49" h="95" />
    </div>
  );
}

/** Temple bell on a long chain; the whole hanger swings from its top. */
function Bell({ id }) {
  return (
    <div className={`shubh__bell shubh__bell--${id}`} aria-hidden="true">
      <Art src={`${B}bell-sm.webp`} srcSet={`${B}bell-sm.webp 148w, ${B}bell.webp 257w`} sizes="5vw" w="148" h="300" />
    </div>
  );
}

const NUM_SWAP_MS = 450; // matches .shubh__num > .is-in / .is-out in countdown.css

/**
 * A number that crossfades to its next value: the old one slides down and
 * fades while the new one drops in (both stacked in one grid cell). The first
 * value simply appears.
 */
function SwapNumber({ value }) {
  const [s, setS] = useState({ cur: value, prev: null, n: 0 });
  if (s.cur !== value) setS({ cur: value, prev: s.cur, n: s.n + 1 });
  useEffect(() => {
    if (!s.n) return undefined;
    const id = setTimeout(() => setS((p) => ({ ...p, prev: null })), NUM_SWAP_MS);
    return () => clearTimeout(id);
  }, [s.n]);
  return (
    <>
      {s.prev !== null && (
        <span key={`out${s.n}`} className="is-out">
          {s.prev}
        </span>
      )}
      <span key={`in${s.n}`} className={s.n ? "is-in" : undefined}>
        {s.cur}
      </span>
    </>
  );
}

/** One countdown card. The number crossfades gently and never changes width. */
function Unit({ value, label, reduced }) {
  const v = String(value).padStart(2, "0");
  return (
    <div className="shubh__card">
      <Art className="shubh__frame" src={`${C}card-frame-sm.webp`} srcSet={srcSet("card-frame", 560, 340)} sizes="(max-width: 640px) 34vw, 16vw" w="340" h="407" lazy={false} />
      <span className="shubh__num" aria-hidden="true">
        {reduced ? <span>{v}</span> : <SwapNumber value={v} />}
      </span>
      <span className="shubh__label">{label}</span>
    </div>
  );
}

/** Small line icons for the calendar buttons (gold, like the rest of the card). */
const CalIcon = ({ kind }) => (
  <svg className="shubh-cal__icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
    <path d="M3.5 10h17M8 3v4M16 3v4" />
    {kind === "google" && <path d="M10 14.5h4M12 12.5v4" />}
    {kind === "apple" && <path d="M12 12.5v5M9.8 15.3l2.2 2.2 2.2-2.2" />}
    {kind === "all" && <path d="M7.5 14h2M11 14h2M14.5 14h2M7.5 17h2M11 17h2" />}
  </svg>
);

/**
 * "Save the date": the main muhurat in Google Calendar, or as an .ics file
 * (Apple Calendar on iPhone and Mac, Outlook), or every confirmed ceremony
 * in one .ics file. Times are written in the wedding's time zone, so each
 * guest's calendar shows them in local time.
 */
function SaveToCalendar() {
  const { config, t, lang } = useApp();
  const tz = config.wedding.timezone;
  const all = useMemo(() => confirmedCeremonies(config), [config]);
  const mainC = all.find((c) => c.id === config.wedding.mainCeremonyId) || all[all.length - 1];
  if (!mainC) return null;
  const main = toCalendarEvent(mainC, config, lang);
  const names = coupleNames(config, lang);
  const slug = `${config.couple.groom.name.en}-${config.couple.bride.name.en}`.toLowerCase();
  return (
    <div className="shubh-cal" role="group" aria-labelledby="shubh-cal-title">
      <p id="shubh-cal-title" className="shubh-cal__title">
        {t("saveToCalendar")}
      </p>
      <div className="shubh-cal__row">
        <a className="shubh-cal__btn" href={googleCalendarUrl(main, tz)} target="_blank" rel="noopener noreferrer">
          <CalIcon kind="google" />
          <span>{t("googleCalendar")}</span>
        </a>
        <button type="button" className="shubh-cal__btn" onClick={() => downloadIcs([main], tz, `${slug}-wedding.ics`, names)} aria-label={t("appleCalendarLabel")}>
          <CalIcon kind="apple" />
          <span>{t("appleCalendar")}</span>
        </button>
        {all.length > 1 && (
          <button
            type="button"
            className="shubh-cal__btn"
            onClick={() => downloadIcs(all.map((c) => toCalendarEvent(c, config, lang)), tz, `${slug}-all-ceremonies.ics`, names)}
            aria-label={t("allCeremoniesLabel")}
          >
            <CalIcon kind="all" />
            <span>{t("allCeremonies")}</span>
          </button>
        )}
      </div>
    </div>
  );
}

/** A few rose petals resting on the marble ledge (cells of the hero petal sprite). */
const RESTING_PETALS = [
  { cell: 2, x: "13%", r: -20 },
  { cell: 7, x: "16.5%", r: 35 },
  { cell: 4, x: "21%", r: 10 },
  { cell: 9, x: "78%", r: -30 },
  { cell: 1, x: "83%", r: 15 },
  { cell: 6, x: "86.5%", r: -8 },
];

/**
 * Countdown — "શુભ ઘડીની પ્રતીક્ષા": a royal temple veranda with carved
 * stambh, cusped arches, hanging bells, diyas and the mangal kalash.
 *
 * Layers (z-index inside the isolated section):
 *   0 ivory light, faded palace & cypress · 1 stambh · 2 bells · 3 arches
 *   4 leaves · 5 heading & countdown · 6 ledge, diyas & kalash · 7 petals
 * Every image is decorative, absolutely positioned and ignores the pointer.
 */
export default function Countdown() {
  const { config, t, tx, lang, reducedMotion } = useApp();
  const ref = useRef(null);
  const entrance = useRef(null);
  const live = useInView(ref, { rootMargin: "80px" });
  const ready = useSiteReady();
  const { wedding } = config;
  const target = useMemo(() => zonedToDate(wedding.date, wedding.time, wedding.timezone), [wedding.date, wedding.time, wedding.timezone]);
  const cd = useCountdown(target);
  const date = formatDate(target, lang, wedding.timezone, { weekday: "long", ...(lang === "gu" ? { numberingSystem: "gujr" } : {}) });

  /* ---------- Entrance: one gentle timeline, played once when the section arrives ---------- */
  useLayoutEffect(() => {
    if (reducedMotion) return undefined;
    const q = gsap.utils.selector(ref);
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ paused: true, defaults: { ease: "power3.out" } });
      tl.fromTo(q(".shubh__lotus-wrap"), { opacity: 0, y: -10, scale: 0.92 }, { opacity: 1, y: 0, scale: 1, duration: 1.2 }, 0)
        .fromTo(q(".shubh__title"), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 1.1 }, 0.15)
        .fromTo(q(".shubh__rule"), { opacity: 0, scaleX: 0.3 }, { opacity: 1, scaleX: 1, duration: 1 }, 0.4)
        .fromTo(q(".shubh__card, .shubh__done"), { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 1, stagger: 0.12 }, 0.5)
        .fromTo(q(".shubh__date"), { opacity: 0 }, { opacity: 1, duration: 1 }, 1.0)
        .fromTo(q(".shubh-cal"), { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.9, clearProps: "transform" }, 1.2)
        .fromTo(q(".shubh__kalash"), { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 1.2 }, 0.8)
        .fromTo(q(".shubh__kalash-glow"), { opacity: 0, scale: 0.5 }, { opacity: 1, scale: 1, duration: 1.6, clearProps: "scale" }, 1.1)
        .fromTo(q(".shubh__flourish"), { opacity: 0, scaleX: 0.4 }, { opacity: 1, scaleX: 1, duration: 1.2 }, 0.9)
        .fromTo(q(".shubh__diya"), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 1, stagger: 0.1 }, 0.9);

      entrance.current = tl;
    }, ref);
    return () => {
      entrance.current = null;
      ctx.revert();
    };
    // Language changes and countdown ticks re-render the text but must not replay the entrance.
  }, [reducedMotion]);

  // Hidden behind the intro until the site is shown; then plays once, as the
  // section arrives. Only this trigger waits for the reveal, so revealing the
  // site does not rebuild the (already prepared) entrance.
  useLayoutEffect(() => {
    if (!ready || !entrance.current) return undefined;
    const tl = entrance.current;
    const st = ScrollTrigger.create({ trigger: ref.current, start: "top 75%", once: true, onEnter: () => tl.play() });
    return () => st.kill();
  }, [ready, reducedMotion]);

  return (
    <section ref={ref} id="countdown" className={`shubh${live ? " is-live" : ""}`} aria-labelledby="countdown-title">
      {/* ---------- 0 light, palace & garden ---------- */}
      <div className="shubh__bg" aria-hidden="true">
        <span className="shubh__light" />
        <picture>
          <source media="(max-width: 640px)" srcSet="/assets/family/palace-sm.webp" />
          <Art className="shubh__palace" src="/assets/family/palace.webp" w="900" h="289" />
        </picture>
        <Art className="shubh__tree shubh__tree--l1" src={`${H}cypress.webp`} w="232" h="720" />
        <Art className="shubh__tree shubh__tree--l2" src={`${H}cypress-2.webp`} w="256" h="720" />
        <Art className="shubh__tree shubh__tree--r1" src={`${H}cypress.webp`} w="232" h="720" />
        <Art className="shubh__tree shubh__tree--r2" src={`${H}cypress-2.webp`} w="256" h="720" />
        <span className="shubh__haze" />
      </div>

      {/* ---------- 1–4 architecture ---------- */}
      <Stambh side="l" />
      <Stambh side="r" />
      <Bell id="l1" />
      <Bell id="l2" />
      <Bell id="r1" />
      <Bell id="r2" />
      <ArchShoulder side="l" />
      <ArchShoulder side="r" />
      <div className="shubh__leaves shubh__leaves--l" aria-hidden="true">
        <Art src={`${B}vine-sm.webp`} w="152" h="400" />
        <Art src={`${B}vine-sm.webp`} w="152" h="400" />
      </div>
      <div className="shubh__leaves shubh__leaves--r" aria-hidden="true">
        <Art src={`${B}vine-sm.webp`} w="152" h="400" />
        <Art src={`${B}vine-sm.webp`} w="152" h="400" />
      </div>

      {/* ---------- 5 heading & countdown ---------- */}
      <div className="shubh__content">
        <div className="shubh__lotus-wrap">
          <span className="shubh__lotus-glow" aria-hidden="true" />
          <LotusOrnament />
        </div>
        <h2 id="countdown-title" className="shubh__title">
          {t("sections.countdown")}
        </h2>
        <RuleDivider />

        {cd.done ? (
          <p className="shubh__done">{tx(config.countdown.celebrationMessage)}</p>
        ) : (
          <>
            <div className="shubh__grid" role="timer" aria-live="off">
              <Unit value={cd.days} label={t("days")} reduced={reducedMotion} />
              <Unit value={cd.hours} label={t("hours")} reduced={reducedMotion} />
              <Unit value={cd.minutes} label={t("minutes")} reduced={reducedMotion} />
              <Unit value={cd.seconds} label={t("seconds")} reduced={reducedMotion} />
            </div>
            <p className="visually-hidden">
              {cd.days} {t("days")}, {cd.hours} {t("hours")}, {cd.minutes} {t("minutes")}
            </p>
          </>
        )}
        <p className="shubh__date">{date}</p>
        {!cd.done && <SaveToCalendar />}
      </div>

      {/* ---------- 6 marble ledge, diyas & mangal kalash ---------- */}
      <div className="shubh__altar" aria-hidden="true">
        <span className="shubh__ledge" />
        {RESTING_PETALS.map((p) => (
          <span key={p.x} className="shubh__petal" style={{ "--cell": p.cell, left: p.x, rotate: `${p.r}deg` }} />
        ))}
        <Diya side="l" />
        <div className="shubh__kalash-wrap">
          <Art className="shubh__flourish" src={`${C}divider-sm.webp`} srcSet={srcSet("divider", 900, 520)} sizes="(max-width: 640px) 70vw, 30vw" w="520" h="61" />
          <div className="shubh__kalash">
            <span className="shubh__kalash-glow" />
            <Art src={`${B}kalash.webp`} w="266" h="340" />
          </div>
        </div>
        <Diya side="r" />
      </div>

      {/* ---------- 7 a few falling petals, kept off the text ---------- */}
      <Particles petals={7} gold={8} sprite={PETALS} className="shubh__particles" />
    </section>
  );
}
