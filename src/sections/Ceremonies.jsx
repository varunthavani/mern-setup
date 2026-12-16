import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Clock, MapPin, Shirt, UserRound, Users } from "lucide-react";
import { useApp } from "../context/AppContext.jsx";
import { useReveal } from "../animations/useReveal.js";
import { useInView } from "../hooks/useInView.js";
import { isNamesEntry, ritualCeremonies } from "../utils/content.js";
import { formatDate, formatTime, formatWeekday } from "../utils/time.js";
import CeremonyArt from "../components/art/CeremonyArt.jsx";
import { RITUAL_ART as ART, RITUAL_ART_DIR as R } from "../utils/ritualArt.js";

const B = "/assets/blessings/";

/** Decorative <img>: never selectable, draggable or clickable. */
function Art({ className, src, w, h, lazy = true, ...rest }) {
  return <img className={className} src={src} width={w} height={h} alt="" decoding="async" loading={lazy ? "lazy" : undefined} draggable="false" {...rest} />;
}

function RitualArt({ c, big = false, className }) {
  const a = ART[c.id];
  if (!a) return <CeremonyArt name={c.art} className={className} />;
  const pic = (big && a.big) || a;
  return <Art className={className} src={`${R}${pic.src}.webp`} w={pic.w} h={pic.h} />;
}

/* ==========================================================================
   Cusped royal arch frame — drawn to the exact pixel size of its box so the
   gold lines stay crisp and the crown never stretches.
   ========================================================================== */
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

/** Outline of a rounded panel whose top rises into an ogee crown; `d` insets it. */
function archPath(w, h, { cw, ch, r }, d = 0) {
  const x0 = d;
  const x1 = w - d;
  const yb = h - d;
  const y0 = ch + d; // top edge of the panel body
  const cx = w / 2;
  const k = Math.max(0, cw - d * 1.6);
  const tip = d * 1.5; // crown tip
  const rise = y0 - tip;
  const rr = Math.max(2, r - d * 0.6);
  const p = (x, y) => `${x.toFixed(1)} ${y.toFixed(1)}`;
  return [
    `M${p(x0, y0 + rr)}`,
    `Q${p(x0, y0)} ${p(x0 + rr, y0)}`,
    `L${p(cx - k / 2, y0)}`,
    `C${p(cx - k * 0.37, y0)} ${p(cx - k * 0.37, y0 - rise * 0.6)} ${p(cx - k * 0.27, y0 - rise * 0.62)}`,
    `Q${p(cx - k * 0.2, y0 - rise * 0.64)} ${p(cx - k * 0.15, y0 - rise * 0.84)}`,
    `C${p(cx - k * 0.1, y0 - rise * 0.98)} ${p(cx - k * 0.04, y0 - rise * 0.9)} ${p(cx, tip)}`,
    `C${p(cx + k * 0.04, y0 - rise * 0.9)} ${p(cx + k * 0.1, y0 - rise * 0.98)} ${p(cx + k * 0.15, y0 - rise * 0.84)}`,
    `Q${p(cx + k * 0.2, y0 - rise * 0.64)} ${p(cx + k * 0.27, y0 - rise * 0.62)}`,
    `C${p(cx + k * 0.37, y0 - rise * 0.6)} ${p(cx + k * 0.37, y0)} ${p(cx + k / 2, y0)}`,
    `L${p(x1 - rr, y0)}`,
    `Q${p(x1, y0)} ${p(x1, y0 + rr)}`,
    `L${p(x1, yb - rr)}`,
    `Q${p(x1, yb)} ${p(x1 - rr, yb)}`,
    `L${p(x0 + rr, yb)}`,
    `Q${p(x0, yb)} ${p(x0, yb - rr)}`,
    "Z",
  ].join(" ");
}

/**
 * Fills its positioned parent. `crown` = { max: widest crown (px), ratio: crown
 * width / panel width, h: crown height (px), r: corner radius }.
 */
function ArchFrame({ crown, className = "", ghost = false }) {
  const ref = useRef(null);
  const size = useBoxSize(ref);
  const shape = size && { cw: Math.min(size.w * crown.ratio, crown.max), ch: crown.h, r: crown.r };
  return (
    <span ref={ref} className={`arch-frame ${className}`} aria-hidden="true">
      {size && size.w > 0 && (
        <svg width={size.w} height={size.h} viewBox={`0 0 ${size.w} ${size.h}`}>
          {ghost ? (
            <path d={archPath(size.w, size.h, shape, 1)} fill="url(#vidhi-ghost)" stroke="#d8b46a" strokeOpacity=".45" strokeWidth="1.4" />
          ) : (
            <>
              <path className="arch-frame__panel" d={archPath(size.w, size.h, shape, 1.5)} fill="url(#vidhi-cream)" stroke="url(#vidhi-gold)" strokeWidth="2.6" />
              <path d={archPath(size.w, size.h, shape, 7)} fill="none" stroke="#dcb76b" strokeOpacity=".8" strokeWidth="1" />
            </>
          )}
        </svg>
      )}
    </span>
  );
}

/** Shared gradients for every frame in the section (kept out of layout, not display:none). */
function FrameDefs() {
  return (
    <svg className="vidhi__defs" width="0" height="0" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="vidhi-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#b8862f" />
          <stop offset=".3" stopColor="#f3d98f" />
          <stop offset=".55" stopColor="#c99635" />
          <stop offset=".8" stopColor="#f6e2a8" />
          <stop offset="1" stopColor="#b07d2a" />
        </linearGradient>
        <linearGradient id="vidhi-cream" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fffaf1" />
          <stop offset=".6" stopColor="#fdf3e3" />
          <stop offset="1" stopColor="#f8e8cf" />
        </linearGradient>
        <radialGradient id="vidhi-ghost" cx=".5" cy=".25" r=".75">
          <stop offset="0" stopColor="#fffdf8" stopOpacity=".95" />
          <stop offset=".7" stopColor="#fff8ec" stopOpacity=".6" />
          <stop offset="1" stopColor="#fff8ec" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="vidhi-lotus" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#b5852f" />
          <stop offset=".5" stopColor="#f0cf7e" />
          <stop offset="1" stopColor="#c08d33" />
        </linearGradient>
      </defs>
    </svg>
  );
}

/* ==========================================================================
   Ornaments (inline SVG)
   ========================================================================== */

/** Small gold lotus that sits on a frame's bottom edge or tops a crown. */
function Lotus({ className }) {
  return (
    <svg className={className} viewBox="0 0 64 34" aria-hidden="true">
      <g fill="url(#vidhi-lotus)" stroke="#a8792a" strokeWidth=".6" strokeLinejoin="round">
        <path d="M32 2 C38 10 38 20 32 28 C26 20 26 10 32 2Z" />
        <path d="M30 28 C22 24 17 16 16 9 C24 12 29 19 31 26Z" />
        <path d="M34 28 C42 24 47 16 48 9 C40 12 35 19 33 26Z" />
        <path d="M29 29 C19 29 10 24 5 17 C15 17 24 22 30 27Z" />
        <path d="M35 29 C45 29 54 24 59 17 C49 17 40 22 34 27Z" />
        <path d="M14 30 Q32 36 50 30 Q32 33 14 30Z" />
      </g>
      <circle cx="3" cy="30" r="1.6" fill="#c99635" />
      <circle cx="61" cy="30" r="1.6" fill="#c99635" />
    </svg>
  );
}

/** Golden leafy sprig flanking the title (left; the right one is mirrored in CSS). */
function Sprig({ side }) {
  return (
    <svg className={`vidhi__sprig vidhi__sprig--${side}`} viewBox="0 0 120 60" aria-hidden="true">
      <g fill="none" stroke="url(#vidhi-lotus)" strokeWidth="1.8" strokeLinecap="round">
        <path d="M118 34 C96 34 74 32 54 26 C40 22 28 24 20 32" />
        <path d="M24 30 c-6 -2 -10 2 -8 6 c2 4 8 2 7 -2" />
      </g>
      <g fill="url(#vidhi-lotus)">
        <path d="M96 33 C92 22 82 16 72 16 C76 26 86 32 96 33Z" />
        <path d="M80 30 C80 18 72 8 62 4 C62 16 70 26 80 30Z" />
        <path d="M64 27 C60 18 50 13 42 14 C46 22 54 27 64 27Z" />
        <path d="M86 34 C80 42 70 46 60 44 C66 38 76 34 86 34Z" />
        <path d="M58 28 C52 36 42 40 34 38 C40 32 48 28 58 28Z" />
        <circle cx="104" cy="28" r="2.6" />
        <circle cx="110" cy="40" r="2" />
        <circle cx="46" cy="44" r="1.8" />
      </g>
    </svg>
  );
}

/** Thin gold rule with a centre diamond. */
function Rule({ className }) {
  return (
    <svg className={className} viewBox="0 0 220 14" aria-hidden="true">
      <g fill="#c99635">
        <path d="M6 7 H92 M128 7 H214" stroke="#c99635" strokeWidth="1.2" />
        <circle cx="4" cy="7" r="1.8" />
        <circle cx="216" cy="7" r="1.8" />
        <path d="M100 7 l5 -3.5 5 3.5 -5 3.5z" />
        <path d="M110 1 l6 6 -6 6 -6 -6z" />
        <path d="M120 7 l5 -3.5 5 3.5 -5 3.5z" />
      </g>
    </svg>
  );
}

/** Faint golden mandala for the side margins. */
function Mandala({ className }) {
  const petals = Array.from({ length: 16 }, (_, i) => i * 22.5);
  return (
    <svg className={className} viewBox="-100 -100 200 200" aria-hidden="true">
      <g fill="none" stroke="#c99635" strokeWidth="1">
        <circle r="96" />
        <circle r="90" strokeDasharray="2 4" />
        <circle r="34" />
        <circle r="14" />
        {petals.map((a) => (
          <g key={a} transform={`rotate(${a})`}>
            <path d="M0 -36 C10 -50 10 -66 0 -84 C-10 -66 -10 -50 0 -36Z" />
            <path d="M0 -44 C4 -52 4 -60 0 -70 C-4 -60 -4 -52 0 -44Z" />
            <path d="M0 -16 C5 -22 5 -28 0 -33 C-5 -28 -5 -22 0 -16Z" transform="rotate(11.25)" />
            <circle cy="-88" r="2" />
          </g>
        ))}
      </g>
    </svg>
  );
}

/** Temple bell on a chain; the whole hanger swings from its top. */
function Bell({ id }) {
  return (
    <div className={`vidhi__bell vidhi__bell--${id}`} aria-hidden="true">
      <Art src={`${B}bell-sm.webp`} srcSet={`${B}bell-sm.webp 148w, ${B}bell.webp 257w`} sizes="5vw" w="148" h="300" />
    </div>
  );
}

/** Twinkling four-point sparkles; positions in % of the parent. */
function Sparkles({ points }) {
  return points.map(([x, y, s, d], i) => <span key={i} className="vidhi-spark" style={{ left: `${x}%`, top: `${y}%`, "--s": s, "--d": `${d}s` }} aria-hidden="true" />);
}

const CARD_CROWN = { max: 150, ratio: 0.56, h: 22, r: 14 };
const SLIDE_CROWN = { max: 280, ratio: 0.34, h: 32, r: 22 };
const HALO_CROWN = { max: 460, ratio: 0.46, h: 44, r: 36 };

/* ==========================================================================
   Detail slide
   ========================================================================== */
function Facts({ c, tz, lang, t, tx }) {
  // a list of relatives (બેન - બનેવી, ભાણેજ): their names, no date or time
  if (isNamesEntry(c)) {
    return (
      <ul className="vidhi-slide__names">
        {c.names.map((name, i) => (
          <li key={i}>
            <Users aria-hidden="true" />
            <span>{tx(name)}</span>
          </li>
        ))}
      </ul>
    );
  }
  return (
    <ul className="vidhi-slide__facts">
      {c.confirmed && c.start ? (
        <>
          <li>
            <CalendarDays aria-hidden="true" />
            <span>
              {formatWeekday(c.start, lang, tz)}, {formatDate(c.start, lang, tz)}
            </span>
          </li>
          <li>
            <Clock aria-hidden="true" />
            <span>
              {formatTime(c.start, lang, tz)}
              {c.endTime ? ` – ${formatTime(c.end, lang, tz)}` : ""}
            </span>
          </li>
        </>
      ) : (
        <li className="vidhi-slide__tbd">{t("detailsSoon")}</li>
      )}
      {c.host && (
        <li className="vidhi-slide__host">
          <UserRound aria-hidden="true" />
          <span>{tx(c.host)}</span>
        </li>
      )}
      {c.venue && (
        <li>
          <MapPin aria-hidden="true" />
          <span>{tx(c.venue.name)}</span>
        </li>
      )}
    </ul>
  );
}

/* ==========================================================================
   Scene 08 — "લગ્નની વિધિઓ": eight ritual cards in royal arches and a
   synchronised slider with each ritual's details.
   ========================================================================== */
export default function Ceremonies() {
  const { config, t, tx, lang, reducedMotion } = useApp();
  const ref = useRef(null);
  const stageRef = useRef(null);
  const trackRef = useRef(null);
  const targetRef = useRef(null); // slide a programmatic scroll is heading to
  const settleRef = useRef(0);
  const [index, setIndex] = useState(0);
  const live = useInView(ref, { rootMargin: "80px" });
  const tz = config.wedding.timezone;
  const list = useMemo(() => ritualCeremonies(config), [config]);
  useReveal(ref);

  /** Scroll the slider to slide i. The active card / dot switch at once. */
  const goTo = useCallback(
    (i, smooth = true) => {
      const track = trackRef.current;
      const slide = track?.children[i];
      if (!slide) return;
      const left = slide.offsetLeft - (track.clientWidth - slide.clientWidth) / 2;
      targetRef.current = i;
      setIndex(i);
      track.scrollTo({ left, behavior: smooth && !reducedMotion ? "smooth" : "auto" });
      clearTimeout(settleRef.current);
      settleRef.current = setTimeout(() => {
        // If a concurrent page scroll interrupted the glide, finish it.
        const max = track.scrollWidth - track.clientWidth;
        if (Math.abs(track.scrollLeft - Math.min(left, max)) > 4) track.scrollTo({ left, behavior: "auto" });
        targetRef.current = null;
      }, 900);
    },
    [reducedMotion]
  );

  /** Card click: select the ritual and bring the slider into view. */
  const select = (i) => {
    goTo(i);
    stageRef.current?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "nearest" });
  };

  // Follow swipes / trackpad scrolling: the centred slide becomes current.
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return undefined;
    let raf = 0;
    const onScroll = () => {
      if (targetRef.current !== null) return; // mid-glide to a chosen slide
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const mid = track.scrollLeft + track.clientWidth / 2;
        let best = 0;
        let dist = Infinity;
        [...track.children].forEach((el, i) => {
          const d = Math.abs(el.offsetLeft + el.clientWidth / 2 - mid);
          if (d < dist) {
            dist = d;
            best = i;
          }
        });
        setIndex(best);
      });
    };
    // A touch or wheel takes over from any programmatic glide.
    const release = () => {
      targetRef.current = null;
      clearTimeout(settleRef.current);
    };
    track.addEventListener("scroll", onScroll, { passive: true });
    track.addEventListener("pointerdown", release, { passive: true });
    track.addEventListener("touchstart", release, { passive: true });
    track.addEventListener("wheel", release, { passive: true });
    return () => {
      track.removeEventListener("scroll", onScroll);
      track.removeEventListener("pointerdown", release);
      track.removeEventListener("touchstart", release);
      track.removeEventListener("wheel", release);
      cancelAnimationFrame(raf);
      clearTimeout(settleRef.current);
    };
  }, []);

  const onKey = (e) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      goTo(Math.min(list.length - 1, index + 1));
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      goTo(Math.max(0, index - 1));
    }
  };

  return (
    <section ref={ref} id="ceremonies" className={`vidhi${live ? " is-live" : ""}`} aria-labelledby="ceremonies-title">
      <FrameDefs />

      {/* ---------- backdrop: light, palaces, mandalas, flowers, leaves, bells ---------- */}
      <div className="vidhi__bg" aria-hidden="true">
        <span className="vidhi__light" />
        <Art className="vidhi__palace vidhi__palace--l" src="/assets/family/palace-sm.webp" w="480" h="154" />
        <Art className="vidhi__palace vidhi__palace--r" src="/assets/family/palace-sm.webp" w="480" h="154" />
        <Mandala className="vidhi__mandala vidhi__mandala--l" />
        <Mandala className="vidhi__mandala vidhi__mandala--r" />
        <Art className="vidhi__flowers vidhi__flowers--l" src="/assets/couple/floral-corner-sm.webp" w="420" h="385" />
        <Art className="vidhi__flowers vidhi__flowers--r" src="/assets/couple/floral-corner-sm.webp" w="420" h="385" />
        <Art className="vidhi__leaves vidhi__leaves--l" src={`${B}banana-l-sm.webp`} w="380" h="437" />
        <Art className="vidhi__leaves vidhi__leaves--r" src={`${B}banana-r-sm.webp`} w="380" h="405" />
      </div>
      <Bell id="l1" />
      <Bell id="l2" />
      <Bell id="r1" />
      <Bell id="r2" />

      <div className="vidhi__inner">
        {/* ---------- heading under a faint cusped arch ---------- */}
        <header className="vidhi__head">
          <ArchFrame className="vidhi__halo" crown={HALO_CROWN} ghost />
          <div className="vidhi__title-row" data-reveal="up">
            <Sprig side="l" />
            <h2 id="ceremonies-title" className="vidhi__title">
              {t("sections.ceremonies")}
            </h2>
            <Sprig side="r" />
          </div>
          <p className="vidhi__sub" data-reveal="up" data-delay="0.1">
            {t("sections.ceremoniesSub")}
          </p>
          <Art className="vidhi__divider" src="/assets/hero/divider-lotus.webp" w="760" h="130" data-reveal="draw" data-delay="0.2" />
          <Sparkles points={[[14, 30, 1, 0], [86, 26, 0.8, 1.2], [24, 70, 0.6, 2.1], [77, 72, 0.7, 0.6]]} />
        </header>

        {/* ---------- the eight ritual cards ---------- */}
        <ol className="vidhi__grid" data-reveal="up" data-stagger>
          {list.map((c, i) => (
            <li key={c.id}>
              <button
                type="button"
                className={`vidhi-card${i === index ? " is-active" : ""}`}
                onClick={() => select(i)}
                aria-controls={`ritual-${c.id}`}
                aria-current={i === index ? "true" : undefined}
              >
                <ArchFrame className="vidhi-card__frame" crown={CARD_CROWN} />
                <span className="vidhi-card__art">
                  <RitualArt c={c} />
                </span>
                <span className="vidhi-card__label">{tx(c.shortName || c.name)}</span>
                <Lotus className="vidhi-card__lotus" />
                <Sparkles points={[[80, 22, 0.7, 0], [18, 38, 0.55, 1.4]]} />
              </button>
            </li>
          ))}
        </ol>

        <Art className="vidhi__divider vidhi__divider--mid" src="/assets/hero/divider-lotus.webp" w="760" h="130" />

        {/* ---------- detail slider ---------- */}
        <div ref={stageRef} className="vidhi__stage" data-reveal="fade">
          <button type="button" className="vidhi__nav vidhi__nav--prev" onClick={() => goTo(Math.max(0, index - 1))} disabled={index === 0} aria-label={t("previous")}>
            <ChevronLeft aria-hidden="true" />
          </button>
          <div ref={trackRef} className="vidhi__track" tabIndex={0} onKeyDown={onKey} role="region" aria-roledescription="carousel" aria-label={t("sections.ceremonies")}>
            {list.map((c, i) => (
              <article
                key={c.id}
                id={`ritual-${c.id}`}
                className={`vidhi-slide${i === index ? " is-current" : ""}`}
                aria-roledescription="slide"
                aria-label={t("ceremonyOf", { n: i + 1, total: list.length })}
                aria-hidden={i === index ? undefined : true}
              >
                <ArchFrame className="vidhi-slide__frame" crown={SLIDE_CROWN} />
                <Lotus className="vidhi-slide__crest" />
                <div className="vidhi-slide__inner">
                  <div className="vidhi-slide__art">
                    <span className="vidhi-slide__glow" aria-hidden="true" />
                    <RitualArt c={c} big className="vidhi-slide__img" />
                    <Sparkles points={[[12, 18, 0.8, 0.3], [88, 24, 0.65, 1.6], [76, 82, 0.5, 2.4]]} />
                  </div>
                  <span className="vidhi-slide__sep" aria-hidden="true" />
                  <div className="vidhi-slide__info">
                    <h3 className="vidhi-slide__title">
                      <span className="vidhi-slide__title-gu" lang="gu">
                        {c.name.gu}
                      </span>
                      {c.name.en && (
                        <span className="vidhi-slide__title-en" lang="en">
                          {c.name.en}
                        </span>
                      )}
                    </h3>
                    <Rule className="vidhi-slide__rule" />
                    <Facts c={c} tz={tz} lang={lang} t={t} tx={tx} />
                    {c.description && <p className="vidhi-slide__desc">{tx(c.description)}</p>}
                    {c.dressCode && (
                      <p className="vidhi-slide__dress">
                        <Shirt aria-hidden="true" />
                        <span>
                          {t("dressCode")}: {tx(c.dressCode)}
                        </span>
                      </p>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
          <button type="button" className="vidhi__nav vidhi__nav--next" onClick={() => goTo(Math.min(list.length - 1, index + 1))} disabled={index === list.length - 1} aria-label={t("next")}>
            <ChevronRight aria-hidden="true" />
          </button>
        </div>

        <div className="vidhi__dots">
          {list.map((c, i) => (
            <button
              key={c.id}
              type="button"
              className={`vidhi__dot${i === index ? " is-active" : ""}`}
              onClick={() => goTo(i)}
              aria-label={`${tx(c.name)} — ${t("ceremonyOf", { n: i + 1, total: list.length })}`}
              aria-current={i === index ? "true" : undefined}
            />
          ))}
        </div>
        <p className="visually-hidden" aria-live="polite">
          {list[index] ? `${tx(list[index].name)} — ${t("ceremonyOf", { n: index + 1, total: list.length })}` : ""}
        </p>
      </div>
    </section>
  );
}
