import { useLayoutEffect, useRef } from "react";
import { gsap, refreshScrollTriggers } from "./gsap.js";
import { useApp, useSiteReady } from "../context/AppContext.jsx";

const PRESETS = {
  up: { from: { y: 40, opacity: 0 }, to: { y: 0, opacity: 1 } },
  fade: { from: { opacity: 0 }, to: { opacity: 1 } },
  scale: { from: { scale: 0.88, opacity: 0 }, to: { scale: 1, opacity: 1 } },
  left: { from: { x: -50, opacity: 0 }, to: { x: 0, opacity: 1 } },
  right: { from: { x: 50, opacity: 0 }, to: { x: 0, opacity: 1 } },
  clip: { from: { clipPath: "inset(0 0 100% 0)", opacity: 1 }, to: { clipPath: "inset(0 0 0% 0)", opacity: 1 } },
  mask: { from: { clipPath: "inset(0 50% 0 50%)", opacity: 0 }, to: { clipPath: "inset(0 0% 0 0%)", opacity: 1 } },
  draw: { from: { scaleX: 0, opacity: 0 }, to: { scaleX: 1, opacity: 1 } },
};

/**
 * Scroll-triggered reveals for every `[data-reveal]` element inside `scope`.
 *   data-reveal="up|fade|scale|left|right|clip|mask|draw"
 *   data-delay="0.2"          optional delay (s)
 *   data-stagger              children of this element reveal in sequence
 * Parallax: `[data-parallax="0.2"]` moves at a fraction of scroll speed.
 *
 * Two steps: the hidden start state is applied once when the section mounts
 * (it may mount behind the closed kankotri), and the scroll triggers are only
 * added once the site is revealed. Revealing the site therefore never undoes
 * and redoes the start states of every mounted section at once, which would
 * stall the palace's curtain entry.
 */
export function useReveal(scope, deps = []) {
  const { reducedMotion } = useApp();
  const ready = useSiteReady();
  // the scroll-triggered tweens (step 2), reverted before the start states
  const played = useRef(null);

  // 1 · start states (or plain visibility for reduced motion)
  useLayoutEffect(() => {
    const root = scope.current;
    if (!root) return undefined;
    const ctx = gsap.context(() => {
      const items = root.querySelectorAll("[data-reveal]");
      if (reducedMotion) {
        gsap.set(items, { opacity: 1, clearProps: "transform,clipPath" });
        return;
      }
      items.forEach((el) => {
        const preset = PRESETS[el.dataset.reveal] || PRESETS.up;
        gsap.set(el.hasAttribute("data-stagger") ? el.children : el, preset.from);
      });
    }, root);
    return () => {
      played.current?.();
      ctx.revert();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reducedMotion, ...deps]);

  // 2 · once revealed: play each reveal as it scrolls into view, and parallax
  useLayoutEffect(() => {
    const root = scope.current;
    if (!root || !ready || reducedMotion) return undefined;
    const ctx = gsap.context(() => {
      root.querySelectorAll("[data-reveal]").forEach((el) => {
        const preset = PRESETS[el.dataset.reveal] || PRESETS.up;
        const stagger = el.hasAttribute("data-stagger");
        gsap.to(stagger ? el.children : el, {
          ...preset.to,
          duration: el.dataset.reveal === "draw" ? 1.4 : 1.1,
          delay: parseFloat(el.dataset.delay || "0"),
          ease: "power3.out",
          stagger: stagger ? 0.12 : 0,
          scrollTrigger: { trigger: el, start: "top 88%", once: true },
        });
      });
      root.querySelectorAll("[data-parallax]").forEach((el) => {
        const speed = parseFloat(el.dataset.parallax);
        gsap.fromTo(
          el,
          { yPercent: -speed * 50 },
          {
            yPercent: speed * 50,
            ease: "none",
            scrollTrigger: { trigger: el.closest("section") || el, start: "top bottom", end: "bottom top", scrub: true },
          }
        );
      });
    }, root);
    refreshScrollTriggers();
    const undo = () => {
      played.current = null;
      ctx.revert();
    };
    played.current = undo;
    return () => played.current === undo && undo();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reducedMotion, ready, ...deps]);
}
