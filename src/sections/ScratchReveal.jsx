import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useApp } from "../context/AppContext.jsx";
import { useReveal } from "../animations/useReveal.js";
import { useInView } from "../hooks/useInView.js";
import { dateParts, formatTime, zonedToDate } from "../utils/time.js";
import Particles from "../components/Particles.jsx";
import FAMILY_ART from "./familyArt.json";

const F = "/assets/family/"; // pillars, curtains, diyas, arch & palace shared with the kankotri
const R = "/assets/reveal/"; // elephants & Ganesha

// Heart in a 100 × 90 box (also the CSS mask of the date panel and the clip of the cover).
const HEART = "M50 88 C20 66 0 48 0 26 C0 10 12 0 27 0 C38 0 46 6 50 15 C54 6 62 0 73 0 C88 0 100 10 100 26 C100 48 80 66 50 88Z";
// The same heart shrunk about its centre, for the inner hairline of the double border.
const HEART_INNER = "M50 82.6 C23.3 63 5.4 47 5.4 27.4 C5.4 13.2 16.1 4.3 29.5 4.3 C39.3 4.3 46.4 9.6 50 17.7 C53.6 9.6 60.7 4.3 70.5 4.3 C83.9 4.3 94.6 13.2 94.6 27.4 C94.6 47 76.7 63 50 82.6Z";

/* --------------------------------------------------------------------------
   Scratch cover: royal green suede with gold filigree, painted on a canvas.
   -------------------------------------------------------------------------- */

/** One gold filigree spray (stem, curls, leaves and a tiny flower), local coords. */
const SPRAY = `
  <path d="M0 0C6-2 12-7 16-13C19-18 24-20 28-18M28-18C32-16 31-11 27-11C24-11 24-14 26-15M8-4C9-9 6-13 2-13C-1-13-1-9 2-9M15-12C20-10 24-6 23-2C22 1 18 0 19-2M22-17C21-22 17-25 13-24C10-23 11-20 13-20" fill="none" stroke="url(#gd)" stroke-width=".7" stroke-linecap="round"/>
  <g fill="url(#gd)">
    <path d="M11-7C10-10 11-12 13-13C13-10 13-8 11-7Z"/><path d="M5-3C3-5 1-5-1-4C1-2 3-2 5-3Z"/>
    <path d="M19-15C18-18 19-20 21-21C21-18 21-16 19-15Z"/><path d="M24-6C26-7 28-6 29-4C27-3 25-4 24-6Z"/>
    <path d="M17-9C19-11 21-11 22-10C20-8 18-8 17-9Z"/>
    <circle cx="16" cy="-13" r="1.1"/><circle cx="14.4" cy="-12" r=".8"/><circle cx="17.6" cy="-12" r=".8"/><circle cx="15" cy="-14.6" r=".8"/><circle cx="17" cy="-14.6" r=".8"/>
    <circle cx="26" cy="-15" r=".55"/><circle cx="2" cy="-9" r=".55"/><circle cx="19" cy="-2" r=".55"/><circle cx="13" cy="-20" r=".55"/>
  </g>`;

/** Bottom fleuron above the heart's point. */
const FLEURON = `
  <g fill="url(#gd)">
    <path d="M50 80C47.6 77 47.2 74 50 70.6C52.8 74 52.4 77 50 80Z"/>
    <path d="M49.4 79C46 79 43.4 77.2 43 74.6C45.6 74.4 48 76 49.4 79Z"/><path d="M50.6 79C54 79 56.6 77.2 57 74.6C54.4 74.4 52 76 50.6 79Z"/>
    <circle cx="50" cy="68.6" r=".8"/>
  </g>
  <path d="M48 77C43 77.6 38.6 75.6 37 72C36.2 69.8 38.2 68.6 39.6 70.2M52 77C57 77.6 61.4 75.6 63 72C63.8 69.8 61.8 68.6 60.4 70.2" fill="none" stroke="url(#gd)" stroke-width=".6" stroke-linecap="round"/>`;

const FILIGREE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 90" preserveAspectRatio="none" width="400" height="360">
  <defs><linearGradient id="gd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6dc8e"/><stop offset=".5" stop-color="#d4a548"/><stop offset="1" stop-color="#f3d37c"/></linearGradient></defs>
  <g opacity=".9">
    <g transform="translate(9 30) rotate(-38) scale(.92)">${SPRAY}</g>
    <g transform="translate(100 0) scale(-1 1)"><g transform="translate(9 30) rotate(-38) scale(.92)">${SPRAY}</g></g>
    <g transform="translate(22 9.5) rotate(10) scale(.55)">${SPRAY}</g>
    <g transform="translate(100 0) scale(-1 1)"><g transform="translate(22 9.5) rotate(10) scale(.55)">${SPRAY}</g></g>
    <g opacity=".75" transform="translate(28 62) rotate(-128) scale(.5)">${SPRAY}</g>
    <g opacity=".75" transform="translate(100 0) scale(-1 1)"><g transform="translate(28 62) rotate(-128) scale(.5)">${SPRAY}</g></g>
    ${FLEURON}
  </g>
</svg>`;

let filigree = null;
function loadFiligree() {
  if (!filigree) {
    filigree = new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(FILIGREE_SVG)}`;
    });
  }
  return filigree;
}

function paintCover(ctx, w, h, art) {
  const heart = new Path2D(HEART);
  ctx.save();
  ctx.scale(w / 100, h / 90);
  ctx.clip(heart);
  ctx.setTransform(1, 0, 0, 1, 0, 0);

  // royal green, lit from the upper middle
  const g = ctx.createRadialGradient(w * 0.5, h * 0.38, 0, w * 0.5, h * 0.42, w * 0.62);
  g.addColorStop(0, "#5b8a48");
  g.addColorStop(0.45, "#457536");
  g.addColorStop(0.8, "#305a28");
  g.addColorStop(1, "#22441d");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // suede mottling: soft light & dark blotches, then fine grain
  const blot = Math.round((w * h) / 9000);
  for (let i = 0; i < blot; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const r = (Math.random() * 0.08 + 0.03) * w;
    const b = ctx.createRadialGradient(x, y, 0, x, y, r);
    const light = Math.random() > 0.5;
    b.addColorStop(0, light ? "rgba(140,180,110,.13)" : "rgba(12,36,10,.16)");
    b.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = b;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const grain = Math.round((w * h) / 70);
  for (let i = 0; i < grain; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? "rgba(190,220,160,.07)" : "rgba(5,25,5,.1)";
    ctx.fillRect(Math.random() * w, Math.random() * h, 1.4, 1.4);
  }

  if (art) ctx.drawImage(art, 0, 0, w, h);

  // satin sheen across the upper left lobe
  const s = ctx.createRadialGradient(w * 0.3, h * 0.22, 0, w * 0.3, h * 0.22, w * 0.42);
  s.addColorStop(0, "rgba(255,248,220,.16)");
  s.addColorStop(1, "rgba(255,248,220,0)");
  ctx.fillStyle = s;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

function opaqueCount(ctx, w, h) {
  const { data } = ctx.getImageData(0, 0, w, h);
  let c = 0;
  for (let i = 3; i < data.length; i += 4 * 6) if (data[i] > 40) c++;
  return c;
}

/* --------------------------------------------------------------------------
   Decorative pieces (all aria-hidden, none of them take pointer events)
   -------------------------------------------------------------------------- */

/** Image with a full-size and an optional half-size source. */
function Img({ src, sm, w, h, sizes, className, style }) {
  return (
    <img
      className={className}
      style={style}
      src={`${src}.webp`}
      srcSet={sm ? `${src}-sm.webp ${Math.round(w / 2)}w, ${src}.webp ${w}w` : undefined}
      sizes={sm ? sizes : undefined}
      width={w}
      height={h}
      alt=""
      loading="lazy"
      decoding="async"
      draggable="false"
    />
  );
}

const u = (v) => `calc(${v} * var(--u))`;

/**
 * Carved pillar with its navy curtain, reusing the kankotri's layers. Boxes
 * are in the pillar master's units (see familyArt.json), measured from the
 * side's outer edge.
 */
function Pillar({ side }) {
  const P = FAMILY_ART[side === "l" ? "left" : "right"];
  const top = side === "l" ? 0 : P.head.y; // the right master's beam starts lower
  const edge = side === "l" ? "left" : "right";
  const box = (b, extra) => ({ [edge]: u(b.x), top: u(b.y - top), width: u(b.w), ...extra });
  return (
    <div className={`rv-pillar rv-pillar--${side}`} aria-hidden="true">
      <div className="rv-pillar__shaft" style={{ [edge]: u(P.shaft.x), width: u(P.shaft.w), top: u(P.headH - top - 8), bottom: u(P.baseH - 8) }}>
        <img src={`${F}${side}-shaft.webp`} alt="" loading="lazy" decoding="async" />
      </div>
      <div className="rv-pillar__top">
        <div className={`rv-pillar__curtain rv-pillar__curtain--${side}`} style={box(P.curtain)}>
          <Img src={`${F}${side}-curtain`} sm w={Math.round(P.curtain.w)} h={Math.round(P.curtain.h)} sizes="(max-width: 700px) 70px, 200px" />
        </div>
        <div className="rv-pillar__head" style={box(P.head)}>
          <Img src={`${F}${side}-head`} sm w={Math.round(P.head.w)} h={Math.round(P.head.h)} sizes="(max-width: 700px) 80px, 220px" />
        </div>
      </div>
      <div className="rv-pillar__base" style={{ height: u(P.baseH) }}>
        <div style={{ position: "absolute", [edge]: u(P.base.x), top: 0, width: u(P.base.w) }}>
          <Img src={`${F}${side}-base`} sm w={Math.round(P.base.w)} h={Math.round(P.base.h)} sizes="(max-width: 700px) 80px, 220px" />
        </div>
      </div>
    </div>
  );
}

/** Brass diya hanging on a chain, swinging gently, flames flickering. */
function HangingDiya({ className }) {
  return (
    <div className={`rv-diya ${className}`} aria-hidden="true">
      <Img src={`${F}lamp`} sm w={300} h={856} sizes="(max-width: 700px) 40px, 70px" />
      {FAMILY_ART.lamp.flames.map(([x, y, s], i) => (
        <span key={i} className="rv-flame" style={{ left: `${x}%`, "--fy": y / 100, "--fs": s, "--fd": `${(i * 0.41).toFixed(2)}s` }} />
      ))}
    </div>
  );
}

/** Golden lotus diya with rose petals, its flame tip flickering. */
function LotusDiya({ className }) {
  const f = FAMILY_ART.lotus.flame;
  return (
    <div className={`rv-lotus ${className}`} aria-hidden="true">
      <Img src={`${F}lotus`} sm w={560} h={269} sizes="(max-width: 700px) 90px, 120px" />
      <span className="rv-lotus__glow" />
      <img
        className="rv-lotus__flame"
        src={`${F}lotus-flame.webp`}
        style={{ left: `${f.x}%`, top: `${f.y}%`, width: `${f.w}%` }}
        alt=""
        loading="lazy"
        decoding="async"
      />
    </div>
  );
}

function Elephant({ side }) {
  return (
    <div className={`rv-elephant rv-elephant--${side}`} aria-hidden="true">
      <Img src={`${R}elephant`} sm w={480} h={664} sizes="(max-width: 700px) 130px, 260px" />
    </div>
  );
}

function Palace({ className }) {
  return (
    <div className={`rv-palace ${className}`} aria-hidden="true">
      <img
        src={`${F}palace-sm.webp`}
        srcSet={`${F}palace-sm.webp 480w, ${F}palace.webp 900w`}
        sizes="(max-width: 700px) 70vw, 20vw"
        width="900"
        height="289"
        alt=""
        loading="lazy"
        decoding="async"
      />
    </div>
  );
}

/** Thin gold rule with a diamond-and-scroll centre. */
function Divider() {
  return (
    <div className="rv__rule" data-reveal="draw" aria-hidden="true">
      <svg viewBox="0 0 64 16">
        <path
          d="M2 8c5 0 8-4.4 12-4.4 3 0 4 3.4 1.4 4.4M62 8c-5 0-8-4.4-12-4.4-3 0-4 3.4-1.4 4.4M2 8c5 0 8 4.4 12 4.4 3 0 4-3.4 1.4-4.4M62 8c-5 0-8 4.4-12 4.4-3 0-4-3.4-1.4-4.4"
          fill="none"
          stroke="url(#g-gold)"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
        <path d="M32 1.5 38 8l-6 6.5L26 8Z" fill="url(#g-gold)" />
        <path d="M32 5 34.8 8 32 11 29.2 8Z" fill="#fff4d6" opacity="0.7" />
        <circle cx="21" cy="8" r="1.5" fill="url(#g-gold)" />
        <circle cx="43" cy="8" r="1.5" fill="url(#g-gold)" />
      </svg>
    </div>
  );
}

/** Pointing hand with tap ripples, line-drawn in cream. */
function HandIcon() {
  return (
    <svg className="rv-hint__hand" viewBox="0 0 48 48" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <path className="rv-hint__ripple" d="M10.5 15.5a9 9 0 0 1 17.2-3.6M6.4 16a13.4 13.4 0 0 1 25.4-6" strokeWidth="1.6" />
        <path
          d="M20 33.5V14.8a2.6 2.6 0 0 1 5.2 0V25m0-3.2a2.6 2.6 0 0 1 5.2 0V25m0-2a2.6 2.6 0 0 1 5.2 0v2.6m0-.8a2.4 2.4 0 0 1 4.8 0v6.6c0 6-4 10.6-10.4 10.6h-2.4c-3.6 0-5.6-1.4-7.6-4.2L14 31.6a2.6 2.6 0 0 1 4-3.2l2 2.4"
          strokeWidth="2.2"
        />
      </g>
    </svg>
  );
}

/** Four-point star flare. */
function Flare({ className, style }) {
  return (
    <svg className={`rv-flare ${className}`} style={style} viewBox="0 0 40 40" aria-hidden="true">
      <path d="M20 0C21 15 25 19 40 20 25 21 21 25 20 40 19 25 15 21 0 20 15 19 19 15 20 0Z" fill="#fff6d6" />
    </svg>
  );
}

/** Rose petals drifting out of the heart once the date is revealed. */
function PetalBurst() {
  const petals = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        x: `${(Math.random() * 2 - 1) * 46}vmin`,
        y: `${Math.random() * 22 + 14}vmin`,
        r: `${Math.round(Math.random() * 540 - 270)}deg`,
        d: `${(Math.random() * 0.5 + (i % 4) * 0.12).toFixed(2)}s`,
        t: `${(Math.random() * 1.4 + 2.6).toFixed(2)}s`,
        s: (Math.random() * 0.6 + 0.7).toFixed(2),
        c: ["#f3b6b9", "#e98d98", "#f7d0cf", "#ffd9a8"][i % 4],
      })),
    []
  );
  return (
    <div className="rv-petals" aria-hidden="true">
      {petals.map((p, i) => (
        <span key={i} style={{ "--x": p.x, "--y": p.y, "--r": p.r, "--s": p.s, "--c": p.c, animationDelay: p.d, animationDuration: p.t }} />
      ))}
    </div>
  );
}

/* --------------------------------------------------------------------------
   Section
   -------------------------------------------------------------------------- */

/**
 * Scene 06 — "ઘસીને જુઓ": scratch the royal green heart to reveal the wedding
 * date. A golden scalloped arch with Ganesha stands between carved pillars
 * and navy curtains, hanging diyas and roses above, royal elephants under
 * chhatris and lotus diyas on a marble floor below. All text is live HTML;
 * only the green surface inside the heart's gold border can be scratched.
 */
export default function ScratchReveal() {
  const { config, t, tx, lang, reducedMotion } = useApp();
  const ref = useRef(null);
  const boxRef = useRef(null);
  const canvasRef = useRef(null);
  const state = useRef({ drawing: false, last: null, total: 1, moves: 0, width: 0, paint: 0 });
  const [revealed, setRevealed] = useState(false);
  const [started, setStarted] = useState(false);
  useReveal(ref);
  const live = useInView(ref, { rootMargin: "80px" });

  const { wedding, reveal } = config;
  const date = zonedToDate(wedding.date, wedding.time, wedding.timezone);
  const parts = dateParts(date, lang, wedding.timezone);

  const draw = useCallback(async () => {
    const canvas = canvasRef.current;
    const box = boxRef.current;
    if (!canvas || !box) return;
    const token = ++state.current.paint;
    const art = await loadFiligree();
    if (token !== state.current.paint) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = box.clientWidth;
    const h = box.clientHeight;
    // not laid out yet (mounted ahead of the reader): the ResizeObserver
    // below paints it as soon as the heart has a size
    if (!w || !h) {
      state.current.width = 0;
      return;
    }
    state.current.width = w;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    paintCover(ctx, canvas.width, canvas.height, art);
    state.current.total = Math.max(1, opaqueCount(ctx, canvas.width, canvas.height));
    state.current.moves = 0;
    setStarted(false);
  }, []);

  // paint once mounted, and repaint when the heart is resized noticeably
  useEffect(() => {
    if (revealed) return undefined;
    draw();
    const ro = new ResizeObserver(() => {
      const w = boxRef.current?.clientWidth || 0;
      if (Math.abs(w - state.current.width) > 24) draw();
    });
    if (boxRef.current) ro.observe(boxRef.current);
    return () => ro.disconnect();
  }, [draw, revealed]);

  const complete = useCallback(() => {
    if (revealed) return;
    setRevealed(true);
  }, [revealed]);

  const scratchAt = (x, y) => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    const rect = canvas.getBoundingClientRect();
    const px = ((x - rect.left) / rect.width) * canvas.width;
    const py = ((y - rect.top) / rect.height) * canvas.height;
    const brush = canvas.width * 0.075;
    ctx.globalCompositeOperation = "destination-out";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = brush;
    ctx.beginPath();
    const last = state.current.last || { x: px, y: py };
    ctx.moveTo(last.x, last.y);
    ctx.lineTo(px, py);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(px, py, brush / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = "source-over";
    state.current.last = { x: px, y: py };
    if (++state.current.moves % 6 === 0) {
      const left = opaqueCount(ctx, canvas.width, canvas.height);
      const pct = Math.round((1 - left / state.current.total) * 100);
      if (pct >= reveal.revealPercent) complete();
    }
  };

  const onDown = (e) => {
    if (revealed) return;
    state.current.drawing = true;
    state.current.last = null;
    setStarted(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
    scratchAt(e.clientX, e.clientY);
  };
  const onMove = (e) => {
    if (!state.current.drawing || revealed) return;
    const events = e.nativeEvent.getCoalescedEvents?.() || [e];
    for (const ev of events) scratchAt(ev.clientX, ev.clientY);
  };
  const onUp = () => {
    state.current.drawing = false;
    state.current.last = null;
  };
  // keyboard / assistive tech: reveal without scratching
  const onKey = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      complete();
    }
  };

  const petals = revealed && !reducedMotion && config.animation.petals !== false;

  return (
    <section ref={ref} id="reveal" className={`rv${live ? " is-live" : ""}`} aria-labelledby="reveal-title">
      {/* ---------- Backdrop ---------- */}
      <div className="rv__bg" aria-hidden="true">
        <div className="rv__rays" />
        <div className="rv__floor" />
      </div>

      <div className="rv__arch" aria-hidden="true">
        <img
          className="rv__crown"
          src={`${F}arch-crown-sm.webp`}
          srcSet={`${F}arch-crown-sm.webp 760w, ${F}arch-crown.webp 1400w`}
          sizes="(max-width: 700px) 94vw, 90vw"
          width="1400"
          height="384"
          alt=""
          loading="lazy"
          decoding="async"
        />
        <div className="rv__legs" />
      </div>

      <Palace className="rv-palace--l" />
      <Palace className="rv-palace--r" />

      <Pillar side="l" />
      <Pillar side="r" />

      <div className="rv-roses" aria-hidden="true">
        <Img src={`${F}r-flowers`} sm w={430} h={359} sizes="(max-width: 700px) 120px, 240px" />
      </div>

      <HangingDiya className="rv-diya--l1" />
      <HangingDiya className="rv-diya--l2" />
      <HangingDiya className="rv-diya--r1" />
      <HangingDiya className="rv-diya--r2" />

      <Elephant side="l" />
      <Elephant side="r" />
      <LotusDiya className="rv-lotus--l" />
      <LotusDiya className="rv-lotus--r" />

      {/* ---------- Heading & heart ---------- */}
      <div className="rv__content">
        <div className="rv__ganesha" data-reveal="scale">
          <img src={`${R}ganesha.webp`} width="200" height="250" alt="" aria-hidden="true" loading="lazy" decoding="async" />
        </div>
        <h2 id="reveal-title" className="rv__title" data-reveal="up">
          {t("sections.reveal")}
        </h2>
        <p className="rv__subtitle" data-reveal="fade" data-delay="0.15">
          {t("sections.revealSub")}
        </p>
        <Divider />

        <div className={`rv-heart${revealed ? " is-revealed" : ""}${started ? " is-started" : ""}`} data-reveal="scale" data-delay="0.2">
          <Particles petals={0} gold={10} className="rv-heart__sparkles" />
          <span className="rv-heart__halo" aria-hidden="true" />
          <div ref={boxRef} className="rv-heart__box">
            <div className="rv-heart__under" aria-hidden={!revealed}>
              <span className="rv-heart__label">{t("ourWedding")}</span>
              <span className="rv-heart__day">{parts.day}</span>
              <span className="rv-heart__month">
                {parts.month} {parts.year}
              </span>
              <span className="rv-heart__weekday">
                {parts.weekday} · {formatTime(date, lang, wedding.timezone)}
              </span>
              <span className="rv-heart__note">{tx(reveal.announcement)}</span>
            </div>
            <canvas
              ref={canvasRef}
              className="rv-heart__canvas"
              onPointerDown={onDown}
              onPointerMove={onMove}
              onPointerUp={onUp}
              onPointerCancel={onUp}
              onPointerLeave={onUp}
              onKeyDown={onKey}
              tabIndex={revealed ? -1 : 0}
              role="button"
              aria-label={`${t("scratchHint")} — ${t("tapToReveal")}`}
            />
            <div className="rv-hint" aria-hidden="true">
              <span className="rv-hint__text">{t("scratchHint")}</span>
              <HandIcon />
            </div>
            <svg className="rv-heart__border" viewBox="0 0 100 90" preserveAspectRatio="none" aria-hidden="true">
              <defs>
                <linearGradient id="rv-gold" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#a8741f" />
                  <stop offset=".22" stopColor="#f6dc8e" />
                  <stop offset=".45" stopColor="#c99338" />
                  <stop offset=".7" stopColor="#ffe9a8" />
                  <stop offset="1" stopColor="#a8741f" />
                </linearGradient>
              </defs>
              <path d={HEART} fill="none" stroke="#7a5216" strokeWidth="3.2" strokeLinejoin="round" opacity=".55" />
              <path d={HEART} fill="none" stroke="url(#rv-gold)" strokeWidth="2.4" strokeLinejoin="round" />
              <path d={HEART} fill="none" stroke="#fff6d6" strokeWidth=".35" strokeLinejoin="round" opacity=".7" />
              <path d={HEART_INNER} fill="none" stroke="url(#rv-gold)" strokeWidth=".6" strokeLinejoin="round" />
            </svg>
            <Flare className="rv-flare--a" />
            <Flare className="rv-flare--b" />
            <Flare className="rv-flare--c" />
            {petals && <PetalBurst />}
          </div>
        </div>
      </div>

      <p className="visually-hidden" aria-live="polite">
        {revealed ? `${t("revealed")}: ${parts.weekday}, ${parts.day} ${parts.month} ${parts.year} — ${tx(reveal.announcement)}` : ""}
      </p>
    </section>
  );
}
