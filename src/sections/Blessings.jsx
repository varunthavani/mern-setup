import { useLayoutEffect, useRef } from "react";
import { gsap, ScrollTrigger } from "../animations/gsap.js";
import { useApp, useSiteReady } from "../context/AppContext.jsx";
import { useInView } from "../hooks/useInView.js";
import Particles from "../components/Particles.jsx";

const B = "/assets/blessings/";
const H = "/assets/hero/";
const PETALS = { src: `${H}petals.webp`, count: 12, cell: 72 };

/** Decorative <img>: never selectable, draggable or clickable. */
function Art({ className, src, w, h, lazy = true, ...rest }) {
  return <img className={className} src={src} width={w} height={h} alt="" decoding="async" loading={lazy ? "lazy" : undefined} draggable="false" {...rest} />;
}

/** Diya with its flame and warm light as separate, independently animated layers. */
function Diya({ side }) {
  return (
    <div className={`altar__diya altar__diya--${side}`}>
      <span className="altar__light" />
      <Art className="altar__flame" src={`${B}flame-${side}.webp`} w="42" h="75" />
      <Art className="altar__diya-img" src={`${B}diya-${side}.webp`} w="180" h="153" />
    </div>
  );
}

/*
 * The Morpichh crest crowning the arch: the hero's peacock feather between
 * two leaves, over symmetric golden scrolls that run out into fine lines with
 * diamonds. Units: 1000 × 140, the knot under the feather at (500, 122), the
 * lines at y 110 (blessings.css positions the arch peak and bell rods from
 * these). The right half is drawn once and mirrored.
 */
const FEATHER = "/assets/palace/morpichh";

function Leaf({ x, y, len, w, rot }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <path d={`M0 0C${len * 0.3} ${-w} ${len * 0.7} ${-w} ${len} 0C${len * 0.7} ${w * 0.7} ${len * 0.3} ${w * 0.8} 0 0Z`} fill="url(#crest-leaf)" />
      <path d={`M2 0Q${len * 0.5} ${-w * 0.12} ${len - 4} 0`} fill="none" stroke="#c9dc8f" strokeWidth="1" strokeOpacity=".7" />
    </g>
  );
}

function Crest() {
  return (
    <div className="crest">
      <span className="crest__aura" />
      <svg className="crest__lines" viewBox="0 0 1000 140" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id="crest-gold" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f7e2a0" />
            <stop offset=".5" stopColor="#d9a93e" />
            <stop offset="1" stopColor="#b17f26" />
          </linearGradient>
          <linearGradient id="crest-fade" gradientUnits="userSpaceOnUse" x1="830" y1="0" x2="1000" y2="0">
            <stop offset="0" stopColor="#d4a537" />
            <stop offset=".7" stopColor="#e6c26a" stopOpacity=".8" />
            <stop offset="1" stopColor="#e6c26a" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="crest-leaf" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#7fae4a" />
            <stop offset="1" stopColor="#2f6324" />
          </linearGradient>
          <g id="crest-half" fill="none" stroke="url(#crest-gold)" strokeLinecap="round">
            {/* upper scroll, curling back in on itself */}
            <path d="M506 120C530 110 548 84 580 76C616 68 650 82 648 100C646 114 628 116 624 106C621 98 630 94 636 99" strokeWidth="3.4" />
            {/* long sweep out to the line */}
            <path d="M506 124C560 134 640 130 700 118C735 111 765 107 792 108" strokeWidth="3" />
            {/* small lower curl */}
            <path d="M548 129C566 141 594 142 604 133C610 127 605 121 598 124" strokeWidth="2.2" />
            <path d="M800 108L812 101.5L824 108L812 114.5Z" fill="url(#crest-gold)" stroke="none" />
            <circle cx="792" cy="108" r="2.6" fill="#d9a93e" stroke="none" />
            <path d="M834 108H1000" stroke="url(#crest-fade)" strokeWidth="1.6" />
          </g>
        </defs>
        <Leaf x={494} y={117} len={84} w={17} rot={-158} />
        <Leaf x={508} y={119} len={64} w={13} rot={-14} />
        <use href="#crest-half" />
        <use href="#crest-half" transform="matrix(-1 0 0 1 1000 0)" />
        <path d="M500 113L507 122L500 131L493 122Z" fill="url(#crest-gold)" />
      </svg>
      <img
        className="crest__feather"
        src={`${FEATHER}-d.webp`}
        srcSet={`${FEATHER}-d.webp 196w, ${FEATHER}-m.webp 256w`}
        sizes="(max-width: 640px) 64px, 130px"
        width="196"
        height="162"
        alt=""
        decoding="async"
        draggable="false"
      />
    </div>
  );
}

/** The gilded rod a corner bell hangs from, ending in a small scroll. */
function BellRod({ side }) {
  return (
    <div className={`divine__rod divine__rod--${side}`}>
      <span className="divine__rod-bar" />
      <svg className="divine__rod-cap" viewBox="0 0 44 20" aria-hidden="true" focusable="false">
        <path d="M0 10H18C26 10 30 4 25 2.5C21 1.5 19 6 23 7" fill="none" stroke="#d4a537" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M30 10L37 5.5L44 10L37 14.5Z" fill="#d9a93e" />
      </svg>
    </div>
  );
}

/*
 * The golden Mughal arch: a fine double gold line, drawn as vector so it stays
 * crisp at every size. Units: the arch is 1000 wide, its peak at y 0; the
 * crown ends at y 400 where the straight legs (a second, stretchable SVG) take
 * over. Strokes are non-scaling, so their width is set in CSS pixels.
 */
const ARCH_PATH =
  "M0 402V372C0 292 86 206 206 190C214 189 219 185 220 178C296 160 404 104 458 52C478 32 492 16 500 0" +
  "C508 16 522 32 542 52C596 104 704 160 780 178C781 185 786 189 794 190C914 206 1000 292 1000 372V402";
const INNER = "translate(500 16) scale(0.968 1) translate(-500 0)";

function ArchLines() {
  return (
    <>
      <svg className="arch__crown" viewBox="-20 -20 1040 422" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id="divine-gold" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1000" y2="0">
            <stop offset="0" stopColor="#b98a32" />
            <stop offset=".24" stopColor="#f4d98d" />
            <stop offset=".5" stopColor="#d1a13f" />
            <stop offset=".76" stopColor="#f4d98d" />
            <stop offset="1" stopColor="#b98a32" />
          </linearGradient>
          <path id="divine-arch" d={ARCH_PATH} />
        </defs>
        <path className="arch__fill" d={`${ARCH_PATH}Z`} />
        <use className="arch__glow" href="#divine-arch" />
        <use className="arch__line" href="#divine-arch" />
        <use className="arch__hi" href="#divine-arch" />
        <use className="arch__inner" href="#divine-arch" transform={INNER} />
      </svg>
      <svg className="arch__legs" viewBox="-20 0 1040 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id="divine-gold-v" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="100">
            <stop offset="0" stopColor="#d1a13f" />
            <stop offset=".45" stopColor="#f2d488" />
            <stop offset="1" stopColor="#c0903a" />
          </linearGradient>
        </defs>
        <rect className="arch__fill" x="0" y="0" width="1000" height="100" />
        <path className="arch__glow" d="M0 0V100M1000 0V100" />
        <path className="arch__line arch__line--v" d="M0 0V100M1000 0V100" />
        <path className="arch__hi" d="M0 0V100M1000 0V100" />
        <path className="arch__inner arch__inner--v" d="M16 0V100M984 0V100" />
      </svg>
    </>
  );
}

/**
 * Divine Blessings — a royal temple sanctum straight after the hero.
 *
 * Layers (z-index inside the isolated section):
 *   1 ivory & light · 2 temple architecture · 3 golden arch · 4 foliage
 *   5 Morpichh crest, bell rods, vines & bells · 6 Om & sacred text · 7 kalash, lotus & diyas
 *   8 petals & gold particles · 9 global controls (fixed, outside)
 * Text sits in normal flow inside the arch; every image is decorative,
 * absolutely positioned and ignores the pointer.
 */
export default function Blessings() {
  const { config, tx, t, reducedMotion } = useApp();
  const ref = useRef(null);
  const entrance = useRef(null);
  const live = useInView(ref, { rootMargin: "80px" });
  const ready = useSiteReady();
  const { blessings } = config;

  /* ---------- Entrance: one timeline, played once when the section arrives ---------- */
  useLayoutEffect(() => {
    if (reducedMotion) return undefined;
    const q = gsap.utils.selector(ref);
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ paused: true, defaults: { ease: "power3.out" } });
      // 0.0 – 0.8  temple & Morpichh crest
      // from(): the faint backdrop settles on its CSS opacity, not on 1
      tl.from(q(".divine__temple"), { opacity: 0, scale: 1.06, duration: 1.4, ease: "power2.out" }, 0)
        .from(q(".divine__pillar"), { opacity: 0, y: 30, duration: 1.2 }, 0.1)
        .fromTo(q(".crest"), { opacity: 0, y: -12 }, { opacity: 1, y: 0, duration: 1.1, ease: "power2.out" }, 0.1)
        .fromTo(q(".divine__rod"), { opacity: 0, scaleX: 0.3 }, { opacity: 1, scaleX: 1, duration: 0.9 }, 0.15)
        .fromTo(q(".divine__vine"), { yPercent: -40, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 1.1, stagger: 0.1 }, 0.2)
        // 0.5 – 1.2  bells & arch with a golden sweep
        .fromTo(q(".divine__bell"), { yPercent: -70, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 1.1, ease: "back.out(1.4)", stagger: 0.12 }, 0.5)
        .fromTo(q(".arch__frame"), { opacity: 0, scale: 0.965 }, { opacity: 1, scale: 1, duration: 1.1 }, 0.5)
        .fromTo(q(".arch__shine"), { xPercent: -120, opacity: 0 }, { xPercent: 120, opacity: 1, duration: 1.4, ease: "power1.inOut" }, 0.7)
        .fromTo(q(".divine__flora img"), { y: 50, opacity: 0 }, { y: 0, opacity: 1, duration: 1.3, stagger: 0.1 }, 0.6)
        // 0.8 – 1.8  Om glow & lotus bloom
        .fromTo(q(".om__medallion"), { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 1.1, ease: "back.out(1.5)" }, 0.8)
        .fromTo(q(".om__aura"), { scale: 0.3, opacity: 0 }, { scale: 1, opacity: 1, duration: 1.4 }, 0.85)
        .fromTo(q(".om__lotus"), { scaleY: 0.2, scaleX: 0.6, opacity: 0 }, { scaleY: 1, scaleX: 1, opacity: 1, duration: 1, ease: "back.out(1.6)" }, 1.15)
        // 1.2 – 2.8  invocation, dividers, shlok lines, meaning, kuldevi
        .fromTo(q(".divine__invocation"), { clipPath: "inset(0 50% 0 50%)", opacity: 0 }, { clipPath: "inset(0 0% 0 0%)", opacity: 1, duration: 0.9 }, 1.25)
        .fromTo(q(".divine__divider"), { scaleX: 0, opacity: 0 }, { scaleX: 1, opacity: 1, duration: 0.8, stagger: 0.75 }, 1.5)
        .fromTo(q(".divine__shloka p"), { y: 14, opacity: 0, filter: "blur(4px)" }, { y: 0, opacity: 1, filter: "blur(0px)", duration: 0.7, stagger: 0.16, clearProps: "filter" }, 1.65)
        .fromTo(q(".divine__meaning"), { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8 }, 2.35)
        .fromTo(q(".divine__kuldevi"), { scale: 0.9, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.8, ease: "back.out(1.6)" }, 2.55)
        // 2.0 – 3.2  kalash, lotus beds, diyas & flames
        .fromTo(q(".altar__kalash"), { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: 1.1 }, 2.0)
        .fromTo(q(".altar__bloom"), { y: 16, opacity: 0, scale: 0.92 }, { y: 0, opacity: 1, scale: 1, duration: 1, stagger: 0.1 }, 2.2)
        .fromTo(q(".altar__diya-img"), { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, stagger: 0.12 }, 2.3)
        .fromTo(q(".altar__flame, .altar__light"), { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.7, ease: "back.out(2)", stagger: 0.06 }, 2.85);

      entrance.current = tl;
    }, ref);
    return () => {
      entrance.current = null;
      ctx.revert();
    };
    // Language changes re-render the text but must not replay the entrance.
  }, [reducedMotion]);

  // Hidden behind the intro until the site is shown; then plays once, as the
  // section arrives. Only this trigger waits for the reveal, so revealing the
  // site does not rebuild the (already prepared) entrance.
  useLayoutEffect(() => {
    if (!ready || !entrance.current) return undefined;
    const tl = entrance.current;
    const st = ScrollTrigger.create({ trigger: ref.current, start: "top 72%", once: true, onEnter: () => tl.play() });
    return () => st.kill();
  }, [ready, reducedMotion]);

  return (
    <section ref={ref} id="blessings" className={`divine${live ? " is-live" : ""}`} aria-labelledby="blessings-title">
      {/* ---------- 1–2 light & temple architecture ---------- */}
      <div className="divine__bg" aria-hidden="true">
        <span className="divine__sun" />
        {/* Faint (12–15%) backdrop: reuse the hero's cached palace, except on
            portrait screens where the hero shows its portrait crop — there the
            1100px copy is ample and avoids a 477 KB download. */}
        <picture>
          <source media="(max-width: 1024px) and (orientation: portrait)" srcSet={`${H}palace-md.webp`} />
          <Art className="divine__temple" src={`${H}palace.webp`} w="1800" h="892" />
        </picture>
        <Art className="divine__pillar divine__pillar--l" src={`${B}temple-pillar-sm.webp`} srcSet={`${B}temple-pillar-sm.webp 203w, ${B}temple-pillar.webp 327w`} sizes="14vw" w="203" h="560" />
        <Art className="divine__pillar divine__pillar--r" src={`${B}temple-pillar-sm.webp`} srcSet={`${B}temple-pillar-sm.webp 203w, ${B}temple-pillar.webp 327w`} sizes="14vw" w="203" h="560" />
        <span className="divine__haze" />
        <span className="divine__floor" />
      </div>

      {/* ---------- 4 banana leaves & flowers ---------- */}
      <div className="divine__flora" aria-hidden="true">
        <Art className="divine__banana divine__banana--l" src={`${B}banana-l-sm.webp`} srcSet={`${B}banana-l-sm.webp 380w, ${B}banana-l.webp 720w`} sizes="(max-width: 700px) 34vw, 24vw" w="380" h="437" />
        <Art className="divine__banana divine__banana--r" src={`${B}banana-r-sm.webp`} srcSet={`${B}banana-r-sm.webp 380w, ${B}banana-r.webp 720w`} sizes="(max-width: 700px) 34vw, 24vw" w="380" h="405" />
      </div>

      {/* ---------- 5 Morpichh crest, bell rods, mango strands & bells ---------- */}
      <div className="divine__top" aria-hidden="true">
        <Art className="divine__vine divine__vine--l" src={`${B}vine-marigold-sm.webp`} srcSet={`${B}vine-marigold-sm.webp 143w, ${B}vine-marigold.webp 251w`} sizes="10vw" w="143" h="400" />
        <Art className="divine__vine divine__vine--r" src={`${B}vine-sm.webp`} srcSet={`${B}vine-sm.webp 152w, ${B}vine.webp 265w`} sizes="10vw" w="152" h="400" />
        <Crest />
        <BellRod side="l" />
        <BellRod side="r" />
        {["l", "r"].map((s) => (
          <div key={s} className={`divine__bell divine__bell--${s}`}>
            <span className="divine__chain" />
            <Art src={`${B}bell-sm.webp`} srcSet={`${B}bell-sm.webp 148w, ${B}bell.webp 257w`} sizes="8vw" w="148" h="300" />
          </div>
        ))}
      </div>

      {/* ---------- 3, 6, 7 the sanctum ---------- */}
      <div className="divine__stage">
        <div className="arch">
          <div className="arch__frame" aria-hidden="true">
            <ArchLines />
            <span className="arch__shine" />
          </div>

          <div className="arch__content">
            <div className="om" aria-hidden="true">
              <span className="om__aura" />
              <Art className="om__medallion" src={`${B}om-sm.webp`} srcSet={`${B}om-sm.webp 300w, ${B}om.webp 520w`} sizes="180px" w="300" h="288" lazy={false} />
              <Art className="om__lotus" src={`${B}lotus.webp`} w="192" h="123" lazy={false} />
            </div>

            <h2 id="blessings-title" className="visually-hidden">
              {t("sections.blessings")}
            </h2>
            {[].concat(blessings.invocation).map((line, i) => (
              <p key={i} className="divine__invocation gu" lang="gu">
                {line}
              </p>
            ))}
            <span className="divine__divider" aria-hidden="true" />
            <div className="divine__shloka gu" lang="gu">
              {blessings.shloka.map((line, i) => (
                <p key={i}>{line}</p>
              ))}
            </div>
            <span className="divine__divider" aria-hidden="true" />
            <p className="divine__meaning">{tx(blessings.meaning)}</p>
            <p className="divine__kuldevi">
              <span className="divine__kuldevi-text">{tx(blessings.kuldevi)}</span>
            </p>
          </div>

          <div className="altar" aria-hidden="true">
            <span className="altar__shadow" />
            <Diya side="l" />
            <Art className="altar__bloom altar__lotus altar__lotus--l" src={`${B}lotus-floor.webp`} w="392" h="182" />
            <Art className="altar__bloom altar__lotus altar__lotus--r" src={`${B}lotus-floor.webp`} w="392" h="182" />
            <Art className="altar__bloom altar__jasmine altar__jasmine--l" src={`${B}jasmine-l.webp`} w="117" h="81" />
            <Art className="altar__bloom altar__jasmine altar__jasmine--r" src={`${B}jasmine-r.webp`} w="121" h="63" />
            <div className="altar__kalash">
              <span className="altar__kalash-glow" />
              <Art src={`${B}kalash.webp`} w="266" h="340" />
            </div>
            <Diya side="r" />
          </div>
        </div>
      </div>

      {/* ---------- 8 petals & gold dust ---------- */}
      <Particles petals={9} gold={14} sprite={PETALS} className="divine__particles" />
    </section>
  );
}
