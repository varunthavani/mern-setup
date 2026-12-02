import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useApp } from "../context/AppContext.jsx";
import { useReveal } from "../animations/useReveal.js";
import { useInView } from "../hooks/useInView.js";
import "../styles/gallery.css";

/* ==========================================================================
   Scene 11 — "યાદગાર પળો": six photographs in golden double frames under a
   royal palace arch, with hanging lanterns, faded palaces and diya bowls.
   Laptop: three asymmetric columns of two. Tablet & phone: two columns × three.
   ========================================================================== */

const PHOTO_COUNT = 6;

/** Decorative <img>: never selectable, draggable or clickable. */
function Img({ className, src, w, h, ...rest }) {
  return <img className={className} src={src} width={w} height={h} alt="" decoding="async" loading="lazy" draggable="false" {...rest} />;
}

/* ---------- cusped palace arch (top corner + pillar capital) ---------- */
const AW = 300; // corner viewBox width
const AH = 280; // corner viewBox height
const PX = 34; // pillar inner edge
const CAP = 196; // where the pillar capital meets the arch

const bez = (t, a, b, c, d) => (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t ** 2 * c + t ** 3 * d;
const dbez = (t, a, b, c, d) => 3 * (1 - t) ** 2 * (b - a) + 6 * (1 - t) * t * (c - b) + 3 * t ** 2 * (d - c);
const CURVE = { x: [PX, PX, 150, AW], y: [CAP, 86, 8, 4] };

/** Point on the arch curve, pushed `off` units towards the opening. */
function archPoint(t, off) {
  const x = bez(t, ...CURVE.x);
  const y = bez(t, ...CURVE.y);
  const dx = dbez(t, ...CURVE.x);
  const dy = dbez(t, ...CURVE.y);
  const l = Math.hypot(dx, dy) || 1;
  return [x - (dy / l) * off, y + (dx / l) * off];
}

/** Cusped arch edge: five lobes whose cusps point into the opening. */
function archEdge(off, lobes = 5, depth = 9) {
  const r = (n) => n.toFixed(1);
  const [sx] = archPoint(0, off);
  let d = `M${r(sx)} ${AH} L${r(sx)} ${CAP + 4}`;
  for (let i = 0; i < lobes; i++) {
    const t0 = i / lobes;
    const t1 = (i + 1) / lobes;
    const [cx, cy] = archPoint((t0 + t1) / 2, off - depth);
    const [ex, ey] = archPoint(t1, off);
    d += ` Q${r(cx)} ${r(cy)} ${r(ex)} ${r(ey)}`;
  }
  return d;
}

const EDGE = archEdge(0);
const EDGE_IN = archEdge(7);
const EDGE_OUT = archEdge(-9, 5, 7);
const SPANDREL = `${archEdge(-1)} L${AW} 0 L0 0 L0 ${AH} Z`;

function ArchCorner({ side }) {
  return (
    <svg className={`gal__arch gal__arch--${side}`} viewBox={`0 0 ${AW} ${AH}`} aria-hidden="true">
      <path d={SPANDREL} fill="url(#gal-spandrel)" />
      {/* faint carved rosette and jali curls in the spandrel */}
      <g fill="none" stroke="#c99635" strokeOpacity=".42" strokeWidth="1.1">
        <circle cx="86" cy="62" r="20" />
        <circle cx="86" cy="62" r="7" />
        {Array.from({ length: 8 }, (_, i) => (
          <ellipse key={i} cx="86" cy="48" rx="4.5" ry="10" transform={`rotate(${i * 45} 86 62)`} />
        ))}
        <path d="M150 20 c14 -12 32 -10 40 2 M190 22 c-8 10 -24 10 -28 0 M60 120 c-12 14 -10 32 2 40 M62 160 c10 -8 10 -24 0 -28" />
      </g>
      <path d={EDGE_OUT} fill="none" stroke="#c99635" strokeOpacity=".55" strokeWidth="1.2" />
      <path d={EDGE} fill="none" stroke="url(#gal-gold)" strokeWidth="3.6" />
      <path d={EDGE_IN} fill="none" stroke="#d6ad5c" strokeOpacity=".7" strokeWidth="1.2" />
      {/* pillar capital */}
      <rect x="-2" y={CAP - 8} width={PX + 10} height="9" rx="2" fill="url(#gal-gold)" />
      <rect x="-2" y={CAP + 3} width={PX + 6} height="3" rx="1.5" fill="#d6ad5c" fillOpacity=".8" />
    </svg>
  );
}

/** Small gold fleuron (above the title on phones, and on the bottom border). */
function Fleuron({ className }) {
  return (
    <svg className={className} viewBox="0 0 120 40" aria-hidden="true">
      <g fill="url(#gal-gold)">
        <path d="M60 4 C64 14 70 18 76 20 C70 22 64 26 60 36 C56 26 50 22 44 20 C50 18 56 14 60 4 Z" />
        <path d="M40 20 C34 12 24 12 20 18 C26 16 32 18 36 22 Z M80 20 C86 12 96 12 100 18 C94 16 88 18 84 22 Z" />
        <circle cx="12" cy="20" r="2.4" />
        <circle cx="108" cy="20" r="2.4" />
      </g>
      <path d="M0 20 H8 M112 20 H120" stroke="#c99635" strokeWidth="1" />
    </svg>
  );
}

function GalDefs() {
  return (
    <svg className="gal__defs" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="gal-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#9c7128" />
          <stop offset=".35" stopColor="#f1d58f" />
          <stop offset=".6" stopColor="#c99635" />
          <stop offset="1" stopColor="#f5e0a4" />
        </linearGradient>
        <linearGradient id="gal-spandrel" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ebc08a" />
          <stop offset=".5" stopColor="#f5d9b2" />
          <stop offset="1" stopColor="#fae6cb" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function Lantern({ id }) {
  return (
    <span className={`gal-lantern gal-lantern--${id}`} aria-hidden="true">
      <span className="gal-lantern__chain" />
      <span className="gal-lantern__glow" />
      <Img className="gal-lantern__img" src="/assets/hero/lantern-hanging.webp" w="192" h="520" />
    </span>
  );
}

function DiyaBowl({ side }) {
  return (
    <span className={`gal-bowl gal-bowl--${side}`} aria-hidden="true">
      <span className="gal-bowl__glow" />
      <Img className="gal-bowl__img" src="/assets/family/lotus-sm.webp" srcSet="/assets/family/lotus-sm.webp 280w, /assets/family/lotus.webp 560w" sizes="(min-width: 900px) 200px, 30vw" w="280" h="135" />
      {/* flame tip at x 46.4 %, width 8.4 % of the bowl (see familyArt.json) */}
      <Img className="gal-bowl__flame" src="/assets/family/lotus-flame.webp" w="47" h="72" />
    </span>
  );
}

/* ==========================================================================
   Full-screen preview
   ========================================================================== */
function Lightbox({ images, index, onClose, onNav, tx, t }) {
  const img = images[index];
  const closeRef = useRef(null);
  const [dir, setDir] = useState(0);

  const nav = useCallback(
    (d) => {
      setDir(d);
      onNav((index + d + images.length) % images.length);
    },
    [index, images.length, onNav]
  );

  useEffect(() => {
    const prevFocus = document.activeElement;
    closeRef.current?.focus();
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") nav(1);
      if (e.key === "ArrowLeft") nav(-1);
      if (e.key === "Tab") {
        // keep focus inside the dialog
        const f = [...document.querySelectorAll(".lightbox button")];
        const i = f.indexOf(document.activeElement);
        e.preventDefault();
        f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length]?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    document.documentElement.classList.add("is-modal");
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.classList.remove("is-modal");
      prevFocus?.focus?.();
    };
  }, [nav, onClose]);

  return (
    <motion.div
      className="lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={tx(img.alt)}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
      onClick={onClose}
    >
      <button ref={closeRef} type="button" className="lightbox__close" onClick={onClose} aria-label={t("closeLabel")}>
        <X aria-hidden="true" />
      </button>
      <button type="button" className="lightbox__nav lightbox__nav--prev" onClick={(e) => (e.stopPropagation(), nav(-1))} aria-label={t("previous")}>
        <ChevronLeft aria-hidden="true" />
      </button>
      <figure className="lightbox__stage">
        <AnimatePresence initial={false} custom={dir} mode="popLayout">
          <motion.img
            key={img.src}
            src={img.src}
            alt={tx(img.alt)}
            width={img.width}
            height={img.height}
            className="lightbox__img"
            style={{ "--ar": img.width / img.height }}
            custom={dir}
            initial={{ opacity: 0, x: dir * 80, scale: 0.94 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: dir * -80, scale: 0.94 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.6}
            onDragEnd={(_, info) => {
              if (info.offset.x < -60 || info.velocity.x < -400) nav(1);
              else if (info.offset.x > 60 || info.velocity.x > 400) nav(-1);
            }}
            onClick={(e) => e.stopPropagation()}
            draggable={false}
          />
        </AnimatePresence>
      </figure>
      <button type="button" className="lightbox__nav lightbox__nav--next" onClick={(e) => (e.stopPropagation(), nav(1))} aria-label={t("next")}>
        <ChevronRight aria-hidden="true" />
      </button>
      <p className="lightbox__count">
        {index + 1} / {images.length}
      </p>
    </motion.div>
  );
}

/* ==========================================================================
   Section
   ========================================================================== */
export default function Gallery() {
  const { config, t, tx, lang } = useApp();
  const ref = useRef(null);
  const live = useInView(ref, { rootMargin: "80px" });
  const [open, setOpen] = useState(-1);
  const images = config.gallery.images.slice(0, PHOTO_COUNT);
  useReveal(ref, [lang]);

  return (
    <section ref={ref} id="gallery" className={`gal${live ? " is-live" : ""}`} aria-labelledby="gallery-title">
      <GalDefs />

      {/* ---------- backdrop ---------- */}
      <div className="gal__bg" aria-hidden="true">
        <span className="gal__light" />
        <Img className="gal__palace gal__palace--l" src="/assets/family/palace-sm.webp" w="480" h="154" />
        <Img className="gal__palace gal__palace--m" src="/assets/family/palace-sm.webp" srcSet="/assets/family/palace-sm.webp 480w, /assets/family/palace.webp 900w" sizes="(min-width: 900px) 34vw, 70vw" w="480" h="154" />
        <Img className="gal__palace gal__palace--r" src="/assets/family/palace-sm.webp" w="480" h="154" />
        <span className="gal__pillar gal__pillar--l" />
        <span className="gal__pillar gal__pillar--r" />
        <ArchCorner side="l" />
        <ArchCorner side="r" />
        <span className="gal__floor" />
        <div className="gal__border">
          <Fleuron className="gal__border-fleuron" />
        </div>
      </div>
      <Lantern id="l1" />
      <Lantern id="l2" />
      <Lantern id="r1" />
      <Lantern id="r2" />
      <div className="gal__corner gal__corner--l" aria-hidden="true">
        <Img className="gal__jasmine gal__jasmine--top" src="/assets/blessings/jasmine-r.webp" w="121" h="63" />
        <Img className="gal__jasmine" src="/assets/blessings/jasmine-l.webp" w="117" h="81" />
        <DiyaBowl side="l" />
      </div>
      <div className="gal__corner gal__corner--r" aria-hidden="true">
        <Img className="gal__jasmine gal__jasmine--top" src="/assets/blessings/jasmine-l.webp" w="117" h="81" />
        <Img className="gal__jasmine" src="/assets/blessings/jasmine-r.webp" w="121" h="63" />
        <DiyaBowl side="r" />
      </div>

      <div className="gal__inner">
        {/* ---------- heading ---------- */}
        <header className="gal__head">
          <Fleuron className="gal__crest" />
          <h2 id="gallery-title" className="gal__title" data-reveal="up">
            {t("sections.gallery")}
          </h2>
          <Img
            className="gal__divider"
            src="/assets/countdown/divider-sm.webp"
            srcSet="/assets/countdown/divider-sm.webp 520w, /assets/countdown/divider.webp 900w"
            sizes="(min-width: 900px) 360px, 64vw"
            w="520"
            h="61"
            data-reveal="draw"
            data-delay="0.2"
          />
        </header>

        {/* ---------- photographs ---------- */}
        <ul className="gal__grid" data-reveal="scale" data-stagger>
          {images.map((img, i) => (
            <li key={img.src} className="gal-slot" style={{ "--i": i }}>
              <button type="button" className="gal-card" onClick={() => setOpen(i)} aria-label={t("viewPhoto", { n: i + 1, total: images.length, alt: tx(img.alt) })}>
                <span className="gal-card__photo">
                  <img src={img.src} alt="" width={img.width} height={img.height} loading="lazy" decoding="async" draggable="false" style={img.focus ? { objectPosition: img.focus } : undefined} />
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* portalled: the section is its own stacking context, so a fixed
          overlay inside it would sit beneath the sections that follow */}
      {createPortal(<AnimatePresence>{open >= 0 && <Lightbox images={images} index={open} onClose={() => setOpen(-1)} onNav={setOpen} tx={tx} t={t} />}</AnimatePresence>, document.body)}
    </section>
  );
}
