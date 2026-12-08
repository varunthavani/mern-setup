import { memo, useLayoutEffect, useRef } from "react";
import { gsap } from "../animations/gsap.js";
import { useApp, usePhase } from "../context/AppContext.jsx";
import { useInView } from "../hooks/useInView.js";
import { coupleOrder } from "../utils/content.js";
import { formatDate, zonedToDate } from "../utils/time.js";
import Particles from "../components/Particles.jsx";
import art from "./palaceArt.json";

const P = "/assets/palace/";
const PETALS = { src: "/assets/hero/petals.webp", count: 12, cell: 72 };
// The portrait plate is used whenever the screen is taller than it is wide
// (phones and portrait tablets). Keep in step with hero.css.
const PORTRAIT = "(max-aspect-ratio: 1/1)";

/**
 * Inline position of a layer from palaceArt.json: --d* for the landscape
 * plate and --m* for the portrait one, in % of the plate. hero.css picks the
 * set with the same media query as the <picture> sources.
 */
function place(group, name, i) {
  const pick = (k) => (i === undefined ? art[k][group][name] : art[k][group][name][i]);
  const d = pick("d");
  const m = pick("m");
  const s = {};
  for (const [k, v] of [["d", d], ["m", m]]) {
    if ("w" in v) Object.assign(s, { [`--${k}x`]: `${v.x}%`, [`--${k}y`]: `${v.y}%`, [`--${k}w`]: `${v.w}%`, [`--${k}h`]: `${v.h}%`, [`--${k}hn`]: v.h, [`--${k}wn`]: v.w });
    else Object.assign(s, { [`--${k}x`]: `${v.x}%`, [`--${k}y`]: `${v.y}%`, [`--${k}r`]: v.r });
  }
  return s;
}

/** A layer cut from the reference: its own image for each plate. */
const Layer = memo(function Layer({ name, className = "", children, ...rest }) {
  return (
    <div className={`pz ${className}`} style={place("layers", name)} aria-hidden="true" {...rest}>
      <picture>
        <source media={PORTRAIT} srcSet={`${P}${name}-m.webp`} />
        <img src={`${P}${name}-d.webp`} alt="" decoding="async" draggable="false" />
      </picture>
      {children}
    </div>
  );
});

/** Glows over the lamps painted in the plate (kindled by the entry). */
const Lights = memo(function Lights() {
  const one = (name, cls = name) => <span key={name} className={`hero__glow hero__glow--${cls}`} style={place("lights", name)} />;
  const many = (name) =>
    art.d.lights[name].map((_, i) => (
      <span key={`${name}${i}`} className={`hero__glow hero__glow--${name}`} data-i={i} style={place("lights", name, i)} />
    ));
  return (
    <div className="hero__lights" aria-hidden="true">
      {one("arch")}
      {one("chandelier")}
      {many("lantern")}
      {many("stand")}
      {many("pillar")}
      {many("crown")}
      {one("rangoli")}
      {many("diya")}
    </div>
  );
});

/**
 * Hero — the divine royal palace revealed after the kankotri opens.
 *
 * Layers inside the stage (back → front), all placed in % of the plate:
 *   1 palace plate · 2 fountain water, chandelier
 *   3 dusk (lifted as the palace is lit) · 4 lamp glows & diya flames
 *   5 Morpichh, ornaments, wedding text, date frame · 6 petals · 7 scroll button
 * Outside the stage: the tied-back drapes (at the plate's edges, or the
 * screen's on screens wider than the plate) and the two closed curtains
 * that part during the entry.
 */
export default function Welcome() {
  const { config, tx, t, lang, reducedMotion } = useApp();
  const cover = usePhase((s) => s.phase === "cover");
  const ref = useRef(null);
  // Sway, flicker, water and sheen loops pause once the hero scrolls away.
  const live = useInView(ref, { rootMargin: "80px" });
  const [a, b] = coupleOrder(config);
  const { wedding } = config;
  const date = zonedToDate(wedding.date, wedding.time, wedding.timezone);
  const revealing = usePhase((s) => s.phase === "curtain" || s.phase === "done");

  /* ---------- Entry: light → curtains → lamps → Morpichh → invitation ---------- */
  useLayoutEffect(() => {
    if (!revealing) return undefined;
    const q = gsap.utils.selector(ref);
    const ctx = gsap.context(() => {
      if (reducedMotion) {
        gsap.from(q(".hero__reveal"), { opacity: 0, duration: 0.8, stagger: 0.05 });
        return;
      }
      const tl = gsap.timeline({ defaults: { ease: "power2.out" } });
      // 1 · the palace emerges from the kankotri's light (0 – 0.8 s)
      tl.fromTo(q(".hero__stage"), { scale: 1.045 }, { scale: 1, duration: 2.6, ease: "power2.out" }, 0)
        .fromTo(q(".hero__dusk"), { opacity: 1 }, { opacity: 0, duration: 1.8, ease: "sine.inOut" }, 0.2)
        // 2 · the emerald curtains draw apart (0.5 – 1.8 s)
        .fromTo(q(".hero__curtain--l"), { x: 0, xPercent: -8, scaleX: 1 }, { x: 0, xPercent: -101, scaleX: 0.72, duration: 1.3, ease: "power2.inOut" }, 0.5)
        .fromTo(q(".hero__curtain--r"), { x: 0, xPercent: 8, scaleX: 1 }, { x: 0, xPercent: 101, scaleX: 0.72, duration: 1.3, ease: "power2.inOut" }, 0.5)
        .fromTo(q(".hero__drape"), { filter: "brightness(0.45)" }, { filter: "brightness(1)", duration: 1.8, ease: "sine.inOut", clearProps: "filter" }, 0.2)
        .fromTo(q(".hero__drape-sheen"), { opacity: 0 }, { opacity: 1, duration: 1 }, 1.2)
        // 3 · the lamps are lit, one after another (1 – 2 s)
        .fromTo(q(".hero__glow--arch"), { opacity: 0 }, { opacity: 1, duration: 1.2 }, 0.8)
        .fromTo(q(".hero__glow--chandelier"), { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.9 }, 1.0)
        .fromTo(q(".hero__glow--lantern"), { opacity: 0 }, { opacity: 1, duration: 0.8, stagger: 0.12 }, 1.2)
        .fromTo(q(".hero__glow--pillar, .hero__glow--crown, .hero__glow--stand"), { opacity: 0 }, { opacity: 1, duration: 0.8, stagger: 0.04 }, 1.35)
        .fromTo(q(".hero__glow--diya, .hero__glow--rangoli"), { opacity: 0 }, { opacity: 1, duration: 0.7, stagger: 0.06 }, 1.55)
        .fromTo(q(".hero__water"), { opacity: 0 }, { opacity: 1, duration: 0.8 }, 1.6)
        // 4 · the Morpichh descends to its place above the names (1.8 – 2.8 s)
        .fromTo(
          q(".hero__feather"),
          { opacity: 0, yPercent: -140, xPercent: 18, rotate: -16 },
          { opacity: 1, yPercent: 0, xPercent: 0, rotate: 0, duration: 1.1, ease: "sine.out" },
          1.8
        )
        .fromTo(q(".hero__aura"), { opacity: 0, scale: 0.5 }, { opacity: 1, scale: 1, duration: 0.9 }, 2.3)
        // 5 · the invitation, line by line (2.5 – 4 s)
        .fromTo(
          q("[data-in]"),
          { opacity: 0, y: 12 },
          { opacity: 1, y: 0, duration: 0.8, stagger: { each: 0.13, from: "start" }, clearProps: "transform" },
          2.5
        );
    }, ref);
    return () => ctx.revert();
    // Language and music changes re-render the text but must not replay it.
  }, [revealing, reducedMotion]);

  const names = `${a.name.en} & ${b.name.en}`;

  return (
    <section ref={ref} id="welcome" className={`hero${live ? " is-live" : ""}`} aria-labelledby="welcome-title">
      <div className="hero__view">
        <div className="hero__stage">
          {/* the palace's own edges, mirrored, wherever the screen is wider than
              the plate (wide laptops, square tablets) */}
          {["l", "r"].map((s) => (
            <picture key={s} className={`hero__mirror hero__mirror--${s}`} aria-hidden="true">
              <source media={PORTRAIT} srcSet={`${P}plate-m.webp`} />
              <img src={`${P}plate-d.webp`} alt="" decoding="async" draggable="false" />
            </picture>
          ))}

          {/* 1 · the palace */}
          <picture className="hero__plate" aria-hidden="true">
            <source media={PORTRAIT} srcSet={`${P}plate-m.webp`} width="941" height="1672" />
            <img src={`${P}plate-d.webp`} width="1672" height="941" alt="" decoding="async" fetchPriority={cover ? "low" : "high"} draggable="false" />
          </picture>

          {/* 2 · fountain water, chandelier */}
          <span className="hero__water pz" style={place("layers", "water")} aria-hidden="true" />
          <Layer name="chandelier" className="hero__chandelier" />

          {/* 3 · dusk before the lamps are lit */}
          <span className="hero__dusk" aria-hidden="true" />

          {/* 4 · lamp glows */}
          <Lights />

          {/* 5 · the invitation */}
          <div className="hero__invite">
            <Layer name="morpichh" className="hero__feather hero__reveal">
              <span className="hero__aura" />
            </Layer>
            <p className="hero__line hero__line--w hero__eyebrow hero__reveal" data-in style={place("text", "eyebrow")}>
              <span>{tx(config.welcome.eyebrow)}</span>
            </p>
            <Layer name="divider-1" className="hero__orn hero__reveal" data-in />
            <h1 id="welcome-title" className="hero__names">
              <span className="visually-hidden">{names}</span>
              <span className="hero__line hero__name hero__reveal" data-in style={place("text", "name1")} aria-hidden="true">
                <span>{a.name.en}</span>
              </span>
              <Layer name="flourish-l" className="hero__orn hero__flourish hero__reveal" data-in />
              <Layer name="flourish-r" className="hero__orn hero__flourish hero__reveal" data-in />
              <Layer name="rule" className="hero__orn hero__reveal" data-in />
              <span className="hero__line hero__amp hero__reveal" data-in style={place("text", "amp")} aria-hidden="true">
                <span>&amp;</span>
              </span>
              <span className="hero__line hero__name hero__reveal" data-in style={place("text", "name2")} aria-hidden="true">
                <span>{b.name.en}</span>
              </span>
            </h1>
            <Layer name="divider-2" className="hero__orn hero__reveal" data-in />
            <p className="hero__line hero__line--w hero__tagline hero__reveal" data-in style={place("text", "tagline")}>
              <span>{tx(config.welcome.tagline)}</span>
            </p>
            <Layer name="divider-3" className="hero__orn hero__reveal" data-in />
            <div className="hero__date-wrap hero__reveal" data-in>
              <Layer name="frame" className="hero__frame" />
              <p className="hero__line hero__line--w hero__date" style={place("text", "date")}>
                <span>
                  <CalendarMark />
                  <time dateTime={wedding.date}>{formatDate(date, lang, wedding.timezone, { weekday: "long" })}</time>
                </span>
              </p>
            </div>
          </div>

          {/* 6 · petals and golden dust */}
          <Particles petals={14} gold={18} sprite={PETALS} className="hero__particles" />

          {/* 7 · scroll button */}
          <div className="hero__cue-wrap hero__reveal" data-in>
            <Layer name="button" className="hero__cue-art" />
            <a href="#blessings" className="pz hero__cue" style={place("layers", "button")} aria-label={t("scrollToBegin")}>
              <svg className="hero__chevron" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5.5 9 12 15.5 18.5 9" />
              </svg>
            </a>
          </div>
        </div>

        {/* the tied-back drapes, held at the screen's edges */}
        {["l", "r"].map((s) => (
          <div key={s} className={`hero__drape hero__drape--${s}`} style={place("layers", `drape-${s}`)} aria-hidden="true">
            <picture>
              <source media={PORTRAIT} srcSet={`${P}drape-${s}-m.webp`} />
              <img src={`${P}drape-${s}-d.webp`} alt="" decoding="async" draggable="false" />
            </picture>
            <span className="hero__drape-sheen" />
          </div>
        ))}
      </div>

      {/* closed emerald curtains, parted by the entry */}
      <div className="hero__curtains" aria-hidden="true">
        <span className="hero__curtain hero__curtain--l" />
        <span className="hero__curtain hero__curtain--r" />
      </div>
    </section>
  );
}

/** The calendar mark of the reference's date frame. */
function CalendarMark() {
  return (
    <svg className="hero__cal" viewBox="0 0 32 32" aria-hidden="true">
      <rect x="4" y="6.5" width="24" height="21.5" rx="4" fill="none" stroke="currentColor" strokeWidth="2.2" />
      <path d="M4 12.5h24" stroke="currentColor" strokeWidth="2" />
      <path d="M10.5 3.5v6M21.5 3.5v6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      {[0, 1, 2].map((r) =>
        [0, 1, 2, 3].map((c) => <rect key={`${r}${c}`} x={8.6 + c * 4.1} y={15.6 + r * 3.8} width="2.4" height="2.2" rx="0.5" fill="currentColor" />)
      )}
    </svg>
  );
}
