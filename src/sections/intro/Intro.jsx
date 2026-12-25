import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { ChevronRight, SkipForward } from "lucide-react";
import { gsap } from "../../animations/gsap.js";
import { useApp, usePhase } from "../../context/AppContext.jsx";
import { coupleOrder, pick } from "../../utils/content.js";
import { guestName } from "../../utils/guest.js";
import Particles from "../../components/Particles.jsx";
import { Arrow, Fleuron, LotusDivider, Mandala, ScrollDivider } from "./KankotriArt.jsx";
import art from "./introArt.json";

/*
 * Geometry of the cut-out artwork (written by scripts/build-intro-assets.mjs).
 * Each hand is placed by its fingertip; the Morpichh hangs from the
 * medallion, so it is placed in units of the medallion's radius.
 */
const handVars = (a) => ({
  "--fx": a.tip[0] / a.width,
  "--fy": a.tip[1] / a.height,
  "--har": a.height / a.width,
});
const RADHA = handVars(art["hand-radha"]);
const KRISHNA = handVars(art["hand-krishna"]);
const M = art.medallion;
const FEATHER = {
  "--fl": (art.morpichh.left - M.cx) / M.rOut,
  "--ft": (art.morpichh.top - M.cy) / M.rOut,
  "--fw": art.morpichh.width / M.rOut,
  "--far": art.morpichh.height / art.morpichh.width,
};
const LAMPS = ["a", "b", "c", "d"];

/** Card faces used at the current orientation (decoded before the entry plays). */
const faceUrls = () => {
  const k = window.matchMedia("(orientation: portrait)").matches ? "m" : "d";
  return [`/assets/intro/card-${k}-l.webp`, `/assets/intro/card-${k}-r.webp`];
};
const decode = (src) => {
  const img = new Image();
  img.src = src;
  return img.decode ? img.decode().catch(() => {}) : Promise.resolve();
};

/**
 * Scene 01 — the closed Radha–Krishna kankotri (divine entry, then the
 * panels opening in 3D) — and Scene 02, the card's golden light dissolving
 * into the palace hero, which is already mounted underneath and plays its own
 * entry (the emerald curtains part there).
 */
export default function Intro() {
  const { setPhase, t, tx, config, music, reducedMotion, introRun, setIntroSettled } = useApp();
  const phase = usePhase();
  const root = useRef(null);
  const tlRef = useRef(null);
  const entryRef = useRef(null);
  const [a, b] = coupleOrder(config);
  // The names are always written in the English calligraphy of the card.
  const nameA = pick(a.name, "en");
  const nameB = pick(b.name, "en");
  const guest = guestName();
  const dear = guest ? t("dearGuest", { name: guest }) : "";

  const finish = useCallback(() => setPhase("done"), [setPhase]);

  // Restyle the floating controls to match the card while it is showing.
  useEffect(() => {
    const el = document.documentElement;
    if (phase === "done") delete el.dataset.intro;
    else el.dataset.intro = phase;
    return () => delete el.dataset.intro;
  }, [phase]);

  /* ---------- Scene 01a: divine entry ---------- */
  useLayoutEffect(() => {
    if (phase !== "cover") return undefined;
    // the card now simply waits for the tap: prepare the music and the site
    const settle = () => {
      setIntroSettled(true);
      music.prepare();
    };
    if (reducedMotion) {
      settle();
      return undefined;
    }
    const q = gsap.utils.selector(root);
    let cancelled = false;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ paused: true, defaults: { ease: "power2.out" }, onComplete: settle });
      // 1 · background, lamps, particles, mandala (0 – 0.8 s)
      tl.from(q(".kk-bg"), { opacity: 0, duration: 0.8 }, 0)
        .from(q(".kk-lamp"), { opacity: 0, y: -24, duration: 0.8, stagger: 0.08 }, 0.05)
        .from(q(".kk-lamp__glow"), { opacity: 0, scale: 0.4, duration: 0.9 }, 0.3)
        .from(q(".kk-leaves"), { opacity: 0, duration: 1 }, 0.1)
        .from(q(".kk-particles"), { opacity: 0, duration: 1 }, 0.2)
        .from(q(".kk-floor"), { opacity: 0, scale: 0.85, duration: 0.9 }, 0.2)
        // 2 · the closed card (0.8 – 1.6 s)
        .from(q(".kk-card"), { opacity: 0, scale: 0.94, y: 24, duration: 0.8, ease: "power3.out" }, 0.8)
        .fromTo(q(".kk-card__shine"), { xPercent: -100, opacity: 1 }, { xPercent: 100, duration: 1.2, ease: "power1.inOut" }, 1.0)
        .from(q(".kk-medallion"), { opacity: 0, scale: 0.9, duration: 0.7 }, 1.1)
        // 3 · Radha's and Krishna's hands (1.6 – 2.8 s)
        .from(q(".kk-hand--radha"), { xPercent: -55, opacity: 0, duration: 1.2, ease: "power3.out" }, 1.6)
        .from(q(".kk-hand--krishna"), { xPercent: 55, opacity: 0, duration: 1.2, ease: "power3.out" }, 1.6)
        // 4 · the Morpichh descends (2.2 – 3.2 s)
        .from(q(".kk-feather"), { yPercent: -40, opacity: 0, rotate: -9, duration: 1.0, ease: "power2.out" }, 2.2)
        // 5 · divine union: light, aura, names, invitation (3.0 – 4.0 s)
        .from(q(".kk-touch"), { opacity: 0, scale: 0.3, duration: 0.5 }, 2.9)
        .from(q(".kk-aura"), { opacity: 0, scale: 0.7, duration: 0.8 }, 3.1)
        .from(q(".kk-glow"), { opacity: 0, duration: 1 }, 3.0)
        .from(q(".kk-names > *"), { opacity: 0, y: 6, filter: "blur(4px)", duration: 0.7, stagger: 0.1 }, 3.2)
        .from(q(".kk-invite > *"), { opacity: 0, y: 8, duration: 0.6, stagger: 0.1 }, 3.4)
        .from(q(".kk-cta"), { opacity: 0, y: 10, scale: 0.96, duration: 0.6 }, 3.6);
      entryRef.current = tl;
      // Start once the artwork is decoded, so nothing pops in half-loaded.
      const imgs = [...root.current.querySelectorAll("img")].map((i) => (i.decode ? i.decode().catch(() => {}) : null));
      const wait = new Promise((r) => setTimeout(r, 1500));
      Promise.race([Promise.all([...imgs, ...faceUrls().map(decode)]), wait]).then(() => {
        if (!cancelled) tl.play();
      });
    }, root);
    return () => {
      cancelled = true;
      entryRef.current = null;
      ctx.revert();
    };
    // Runs once per cover: on mount, and again when the intro is replayed
    // (the overlay remounts with introRun); not when the cover starts opening.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reducedMotion, introRun]);

  /* ---------- Scene 01b: open the kankotri ---------- */
  const open = useCallback(() => {
    if (phase !== "cover") return;
    entryRef.current?.progress(1);
    music.start();
    setPhase("opening");
  }, [phase, music, setPhase]);

  useLayoutEffect(() => {
    if (phase !== "opening") return undefined;
    const q = gsap.utils.selector(root);
    const ctx = gsap.context(() => {
      if (reducedMotion) {
        gsap.to(q(".kk"), { opacity: 0, duration: 0.5, onComplete: () => setPhase("curtain") });
        return;
      }
      const tl = gsap.timeline({ onComplete: () => setPhase("curtain") });
      // the hands draw together and a golden light kindles between them
      tl.to(q(".kk-cta, .kk-invite, .kk-skip"), { opacity: 0, y: 8, duration: 0.35 }, 0)
        .to(q(".kk-hand--radha"), { xPercent: 5, duration: 0.6, ease: "power2.inOut" }, 0)
        .to(q(".kk-hand--krishna"), { xPercent: -5, duration: 0.6, ease: "power2.inOut" }, 0)
        .to(q(".kk-touch"), { opacity: 1, scale: 1.5, duration: 0.5 }, 0.2)
        .to(q(".kk-aura__flash"), { opacity: 1, scale: 1.12, duration: 0.6, ease: "power2.out" }, 0.3)
        // the medallion glows, then releases into light
        .to(q(".kk-medallion"), { scale: 1.06, filter: "brightness(1.22)", duration: 0.45, ease: "power2.out" }, 0.35)
        .to(q(".kk-names"), { opacity: 0, scale: 1.08, filter: "blur(3px)", duration: 0.4 }, 0.75)
        .to(q(".kk-medallion"), { opacity: 0, scale: 0.55, duration: 0.5, ease: "power2.in" }, 0.85)
        .to(q(".kk-feather"), { y: -30, opacity: 0, rotate: -8, duration: 0.7, ease: "power2.in" }, 0.75)
        .to(q(".kk-hand--radha"), { xPercent: -38, opacity: 0, duration: 0.9, ease: "power2.in" }, 0.85)
        .to(q(".kk-hand--krishna"), { xPercent: 38, opacity: 0, duration: 0.9, ease: "power2.in" }, 0.85)
        .to(q(".kk-touch, .kk-aura, .kk-glow"), { opacity: 0, duration: 0.5 }, 1.0)
        // the ribbon parts along a seam of light …
        .to(q(".kk-seam"), { opacity: 1, scaleY: 1, duration: 0.35, ease: "power2.out" }, 0.9)
        .to(q(".kk-panel--l .kk-ribbon"), { x: -5, duration: 0.3, ease: "power2.out" }, 1.0)
        .to(q(".kk-panel--r .kk-ribbon"), { x: 5, duration: 0.3, ease: "power2.out" }, 1.0)
        // … and the two panels swing open on their outer edges
        .to(q(".kk-light"), { opacity: 1, scaleX: 1, duration: 0.9, ease: "power2.out" }, 1.1)
        .to(q(".kk-panel--l"), { rotateY: -110, duration: 1.6, ease: "power3.inOut" }, 1.1)
        .to(q(".kk-panel--r"), { rotateY: 110, duration: 1.6, ease: "power3.inOut" }, 1.1)
        .to(q(".kk-seam"), { opacity: 0, duration: 0.4 }, 1.3)
        .to(q(".kk-stage"), { scale: 1.05, duration: 1.8, ease: "power2.inOut" }, 1.1)
        .to(q(".kk-bg, .kk-lamps, .kk-leaves, .kk-floor, .kk-particles"), { opacity: 0, duration: 1.2, ease: "power1.inOut" }, 1.5)
        .to(q(".kk-light"), { opacity: 0, duration: 0.6 }, 2.4)
        .to(q(".kk"), { opacity: 0, duration: 0.5, ease: "power1.out" }, 2.5);
      tlRef.current = tl;
    }, root);
    return () => ctx.revert();
  }, [phase, reducedMotion, setPhase]);

  /* ---------- Scene 02: the kankotri's light dissolves into the palace ----------
     The hero underneath plays its own entry (curtains, lamps, Morpichh, text);
     this veil only carries the golden light of the opened card across. */
  useLayoutEffect(() => {
    if (phase !== "curtain") return undefined;
    const q = gsap.utils.selector(root);
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ onComplete: finish });
      if (reducedMotion) tl.to(q(".veil"), { opacity: 0, duration: 0.5 });
      else
        tl.to(q(".veil__core"), { scale: 2.4, duration: 0.9, ease: "power2.out" }, 0)
          .to(q(".veil"), { opacity: 0, duration: 0.8, ease: "power1.inOut" }, 0.05);
      tlRef.current = tl;
    }, root);
    return () => ctx.revert();
  }, [phase, reducedMotion, finish]);

  // Keyboard: Escape skips.
  useEffect(() => {
    if (phase === "done") return undefined;
    const onKey = (e) => {
      if (e.key === "Escape" && config.animation.allowSkipIntro) finish();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, finish, config.animation.allowSkipIntro]);

  const skip = (e) => {
    e.stopPropagation();
    entryRef.current?.kill();
    tlRef.current?.kill();
    if (phase === "cover") music.start();
    finish();
  };

  if (phase === "done") return null;

  return (
    <div ref={root} className="intro" key={introRun} data-phase={phase}>
      {/* Scene 02 — golden light behind the card, then over the palace */}
      <div className="veil" aria-hidden="true">
        <div className="veil__core" />
      </div>

      {/* Scene 01 — the closed kankotri */}
      {(phase === "cover" || phase === "opening") && (
        <div className="kk">
          <div className="kk-bg" aria-hidden="true" />
          <img className="kk-leaves kk-leaves--tl" src="/assets/intro/leaves-tl.webp" alt="" aria-hidden="true" decoding="async" />
          <img className="kk-leaves kk-leaves--tr" src="/assets/intro/leaves-tl.webp" alt="" aria-hidden="true" decoding="async" />
          <img className="kk-leaves kk-leaves--r" src="/assets/intro/leaves-r.webp" alt="" aria-hidden="true" decoding="async" />
          <div className="kk-lamps" aria-hidden="true">
            {LAMPS.map((id) => (
              <div key={id} className={`kk-lamp kk-lamp--${id}`}>
                <span className="kk-lamp__chain" />
                <span className="kk-lamp__glow" />
                <img src="/assets/hero/lantern-hanging.webp" alt="" decoding="async" />
              </div>
            ))}
          </div>
          <Particles petals={0} gold={26} className="kk-particles" />
          <div className="kk-stage">
            <div className="kk-floor" aria-hidden="true">
              <div className="kk-floor__glow" />
              <div className="kk-mandala">
                <Mandala />
              </div>
            </div>
            <div className="kk-light" aria-hidden="true" />
            <div className="kk-card" aria-hidden="true">
              <div className="kk-panel kk-panel--l">
                <div className="kk-panel__face" />
                <div className="kk-ribbon" />
                <div className="kk-panel__back" />
              </div>
              <div className="kk-panel kk-panel--r">
                <div className="kk-panel__face" />
                <div className="kk-ribbon" />
                <div className="kk-panel__back" />
              </div>
              <div className="kk-card__fx">
                <div className="kk-card__shine" />
              </div>
              <div className="kk-seam" />
            </div>

            <div className="kk-glow" aria-hidden="true" />
            <div className="kk-aura" aria-hidden="true">
              <span className="kk-aura__ring" />
              <span className="kk-aura__flash" />
            </div>

            <button type="button" className="kk-medallion" onClick={open} aria-label={`${t("openInvitation")} — ${tx(a.name)} ${t("and")} ${tx(b.name)}`}>
              <img className="kk-medallion__img" src="/assets/intro/medallion.webp" alt="" decoding="async" />
              <span className="kk-medallion__sheen" aria-hidden="true" />
              <span className="kk-names" aria-hidden="true" lang="en">
                <Fleuron className="kk-fleuron" />
                <span className="kk-name">{nameA}</span>
                <span className="kk-amp">
                  <Arrow className="kk-arrow" />
                  <span>&amp;</span>
                  <Arrow className="kk-arrow" dir={-1} />
                </span>
                <span className="kk-name">{nameB}</span>
                <Fleuron className="kk-fleuron" flip />
              </span>
            </button>

            <div className="kk-feather" style={FEATHER} aria-hidden="true">
              <img src="/assets/intro/morpichh.webp" alt="" decoding="async" />
            </div>

            <div className="kk-invite">
              <LotusDivider className="kk-divider kk-divider--lotus" />
              {guest ? (
                <>
                  {/* a personal link (?to=…): the guest's name takes the title line */}
                  <p className="kk-title kk-title--guest" style={{ "--len": Math.max(12, [...dear].length) }}>
                    {dear}
                  </p>
                  <p className="kk-sub">{t("heartfeltInvitation")}</p>
                </>
              ) : (
                <p className="kk-title">{t("heartfeltInvitation")}</p>
              )}
              <ScrollDivider className="kk-divider kk-divider--scroll" />
            </div>

            <button type="button" className="kk-cta" onClick={open}>
              <span>{t("openKankotri")}</span>
              <ChevronRight className="kk-cta__chev" size={20} strokeWidth={2.4} aria-hidden="true" />
            </button>

            <div className="kk-hand kk-hand--radha" style={RADHA} aria-hidden="true">
              <img
                src="/assets/intro/hand-radha.webp"
                srcSet="/assets/intro/hand-radha-sm.webp 541w, /assets/intro/hand-radha.webp 984w"
                sizes="(orientation: portrait) 56vw, 31vw"
                alt=""
                decoding="async"
              />
            </div>
            <div className="kk-hand kk-hand--krishna" style={KRISHNA} aria-hidden="true">
              <img
                src="/assets/intro/hand-krishna.webp"
                srcSet="/assets/intro/hand-krishna-sm.webp 488w, /assets/intro/hand-krishna.webp 888w"
                sizes="(orientation: portrait) 50vw, 28vw"
                alt=""
                decoding="async"
              />
            </div>
            <span className="kk-touch kk-touch--l" aria-hidden="true" />
            <span className="kk-touch kk-touch--r" aria-hidden="true" />
          </div>

          {config.animation.allowSkipIntro && (
            <button type="button" className="cover__skip kk-skip" onClick={skip}>
              {t("skipIntro")} <SkipForward size={14} aria-hidden="true" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
