import { useLayoutEffect, useRef } from "react";
import { useApp, useSiteReady } from "../../context/AppContext.jsx";
import { useInView } from "../../hooks/useInView.js";
import { gsap, refreshScrollTriggers } from "../../animations/gsap.js";
import Particles from "../../components/Particles.jsx";
import { SaptapadiDefs } from "./SaptapadiArt.jsx";
import DivineDecorations from "./DivineDecorations.jsx";
import SaptapadiHeading from "./SaptapadiHeading.jsx";
import CoupleRoyalFrame from "./CoupleRoyalFrame.jsx";
import SacredHavanKund from "./SacredHavanKund.jsx";
import SanskritShlok from "./SanskritShlok.jsx";
import SacredVowCard from "./SacredVowCard.jsx";
import LotusDivider from "./LotusDivider.jsx";

const PETALS = { src: "/assets/hero/petals.webp", count: 12, cell: 72 };
// the laptop "canvas" layout (see saptapadi.css); keep in step with the CSS
const WIDE = "(min-width: 1024px) and (orientation: landscape)";
// laptop canvas: vows share the band from TOP to BOTTOM (in canvas units)
const BAND = { top: 210, bottom: 826 };
const CARD_H = { left: 150, right: 136 };

/** Queries and state flags shared by both steps of the reveal. */
function parts(root) {
  const q = (sel, el = root) => Array.from(el.querySelectorAll(sel));
  const one = (sel, el) => el.querySelector(sel);
  return {
    q,
    one,
    cards: q("[data-sp='vow']").sort((a, b) => a.dataset.n - b.dataset.n),
    light: () => (root.dataset.lit = ""),
    bless: () => (root.dataset.blessed = ""),
  };
}

/**
 * The entry sequence, played once:
 *  1 the arch, footprints, heading and ribbon rise in with a soft glow
 *  2 the couple photograph fades into its royal frame
 *  3 the havan kund appears and Agni lights, with both diyas
 *  4 the seven vows, one after another: card, badge, a band of light round
 *    the frame, icon, then the words
 *  5 the Sanskrit mantra rises line by line
 *  6 after the seventh vow the couple frame and the lotus glow
 * On the stacked (phone / portrait tablet) layout the vows sit below the
 * mantra, so each vow is revealed as it scrolls into view instead.
 */
function useSaptapadiReveal(scope) {
  const { reducedMotion } = useApp();
  const ready = useSiteReady();
  // the scroll-triggered timelines (step 2), reverted before the start states
  const played = useRef(null);

  // 1 · start states, applied on mount (possibly behind the closed kankotri)
  useLayoutEffect(() => {
    const root = scope.current;
    if (!root) return undefined;
    const ctx = gsap.context(() => {
      const { q, one, cards, light, bless } = parts(root);

      if (reducedMotion) {
        light();
        bless();
        cards.forEach((c) => (c.dataset.traced = ""));
        return;
      }

      const head = q("[data-sp='arch'], .sp-head__feet, [data-sp='title'], [data-sp='ribbon']");
      const frame = one("[data-sp='couple']", root);
      const photo = q("[data-sp='photo']");
      const kund = q("[data-sp='kund']");
      const shlok = q("[data-sp='shlok']");
      const lines = q("[data-sp='line']");
      const lotus = q("[data-sp='lotus']");

      gsap.set(head, { opacity: 0, y: 18 });
      gsap.set(frame, { opacity: 0, scale: 0.96 });
      gsap.set(photo, { opacity: 0, scale: 1.05 });
      gsap.set(kund, { opacity: 0, y: 22 });
      gsap.set([...shlok, ...lines, ...lotus], { opacity: 0, y: 14 });
      cards.forEach((c) => {
        gsap.set(c, { opacity: 0, y: 18 });
        gsap.set(one("[data-sp='badge']", c), { opacity: 0, scale: 0.4 });
        gsap.set(q("[data-sp='icon'], [data-sp='text']", c), { opacity: 0, y: 8 });
      });
    }, root);
    return () => {
      played.current?.();
      ctx.revert();
      // state flags live in data attributes, outside React-managed className
      delete root.dataset.lit;
      delete root.dataset.blessed;
      root.querySelectorAll("[data-traced]").forEach((c) => delete c.dataset.traced);
    };
  }, [reducedMotion, scope]);

  // 2 · once the site is revealed: the choreography, played on scroll
  useLayoutEffect(() => {
    const root = scope.current;
    if (!root || !ready || reducedMotion) return undefined;
    let mm;
    const ctx = gsap.context(() => {
      const { q, one, cards, light, bless } = parts(root);
      const head = q("[data-sp='arch'], .sp-head__feet, [data-sp='title'], [data-sp='ribbon']");
      const frame = one("[data-sp='couple']", root);
      const photo = q("[data-sp='photo']");
      const kund = q("[data-sp='kund']");
      const shlok = q("[data-sp='shlok']");
      const lines = q("[data-sp='line']");
      const lotus = q("[data-sp='lotus']");

      const intro = (tl) =>
        tl
          .to(head, { opacity: 1, y: 0, duration: 0.9, stagger: 0.12, ease: "power3.out" })
          .to(frame, { opacity: 1, scale: 1, duration: 0.8, ease: "power2.out" }, "-=0.6")
          .to(photo, { opacity: 1, scale: 1, duration: 1.1, ease: "power2.out" }, "-=0.5")
          .to(kund, { opacity: 1, y: 0, duration: 0.8, ease: "power2.out" }, "-=0.8")
          .call(light);

      // one vow: card → badge → light round the frame → icon → words
      const vow = (tl, c, at) =>
        tl
          .to(c, { opacity: 1, y: 0, duration: 0.6, ease: "power2.out" }, at)
          .to(one("[data-sp='badge']", c), { opacity: 1, scale: 1, duration: 0.5, ease: "back.out(2.2)" }, "-=0.35")
          .call(() => (c.dataset.traced = ""))
          .to(one("[data-sp='icon']", c), { opacity: 1, y: 0, duration: 0.5, ease: "power2.out" }, "-=0.2")
          .to(one("[data-sp='text']", c), { opacity: 1, y: 0, duration: 0.55, ease: "power2.out" }, "-=0.3");

      const mantra = (tl, at) =>
        tl
          .to(shlok, { opacity: 1, y: 0, duration: 0.7, ease: "power2.out" }, at)
          .to(lines, { opacity: 1, y: 0, duration: 0.8, stagger: 0.18, ease: "power2.out" }, "-=0.35");

      mm = gsap.matchMedia();
      mm.add(WIDE, () => {
        const tl = gsap.timeline({ scrollTrigger: { trigger: root, start: "top 62%", once: true } });
        intro(tl);
        cards.forEach((c, i) => vow(tl, c, i === 0 ? "-=0.2" : "-=0.75"));
        mantra(tl, "-=0.2");
        tl.to(lotus, { opacity: 1, y: 0, duration: 0.8 }, "-=0.4").call(bless);
      });
      mm.add(`not all and ${WIDE}`, () => {
        const center = one(".sp__center", root);
        const tl = gsap.timeline({ scrollTrigger: { trigger: center, start: "top 78%", once: true } });
        intro(tl);
        mantra(tl, "-=0.3");
        let done = 0;
        cards.forEach((c) => {
          const t = gsap.timeline({
            scrollTrigger: { trigger: c, start: "top 90%", once: true },
            delay: c.dataset.n % 2 === 0 ? 0.18 : 0,
            onComplete: () => {
              done += 1;
              if (done === cards.length) bless();
            },
          });
          vow(t, c, 0);
        });
        gsap.to(lotus, { opacity: 1, y: 0, duration: 0.8, scrollTrigger: { trigger: lotus[0], start: "top 95%", once: true } });
      });
    }, root);
    refreshScrollTriggers();
    const undo = () => {
      played.current = null;
      mm?.revert();
      ctx.revert();
    };
    played.current = undo;
    return () => played.current === undo && undo();
  }, [reducedMotion, ready, scope]);
}

/**
 * "સપ્તપદી · શુભ સંકલ્પ" — the seven sacred vows of Maulik & Radhika around
 * their photograph and the sacred fire. Laptop: vows 1–3 left, 4–7 right of
 * the centre column. Stacked layouts: the centre first, then the vows two
 * to a row (one on very small phones). Content: src/config/saptapadi.js.
 */
export default function SaptapadiSection() {
  const { config } = useApp();
  const ref = useRef(null);
  useSaptapadiReveal(ref);
  const live = useInView(ref, { rootMargin: "120px" });
  const vows = config.saptapadi.vows;
  // laptop canvas: each side spreads its vows evenly down the band
  const sides = { left: vows.filter((v) => v.side !== "right"), right: vows.filter((v) => v.side === "right") };
  const place = (v) => {
    const key = v.side === "right" ? "right" : "left";
    const list = sides[key];
    const i = list.indexOf(v);
    const span = BAND.bottom - BAND.top;
    const h = Math.min(CARD_H[key], (span - 24 * (list.length - 1)) / list.length);
    const gap = list.length > 1 ? (span - h * list.length) / (list.length - 1) : 0;
    return { "--top": Math.round(BAND.top + i * (h + gap)), "--h": Math.round(h) };
  };

  return (
    <section ref={ref} id="saptapadi" className={`sp${live ? " is-live" : ""}`} aria-labelledby="saptapadi-title">
      <SaptapadiDefs />
      <div className="sp__bg" aria-hidden="true" />
      <DivineDecorations />
      <Particles petals={5} gold={14} sprite={PETALS} className="sp__particles" />

      <div className="sp__stage">
        <div className="sp__center">
          <SaptapadiHeading />
          <CoupleRoyalFrame />
          <SacredHavanKund />
          <SanskritShlok />
        </div>
        <ol className="sp__vows" role="list">
          {vows.map((v) => (
            <li key={v.n} className={`sp__vow sp__vow--${v.side}`} data-n={v.n} style={place(v)}>
              <SacredVowCard vow={v} />
            </li>
          ))}
        </ol>
        <LotusDivider />
      </div>
    </section>
  );
}
