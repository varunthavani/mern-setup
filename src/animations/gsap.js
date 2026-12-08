import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);
gsap.config({ nullTargetWarn: false });
ScrollTrigger.config({ ignoreMobileResize: true });

/**
 * Re-measure every scroll trigger once, on the next frame. Sections call this
 * after building their triggers; many calls in the same frame collapse into a
 * single refresh instead of one full-page re-measure each.
 */
let pending = 0;
export function refreshScrollTriggers() {
  if (pending) return;
  pending = requestAnimationFrame(() => {
    pending = 0;
    ScrollTrigger.refresh();
  });
}

/**
 * Run a queued refresh now. A refresh briefly resets the scroll position,
 * which cancels a smooth scroll already under way: flush it before one.
 */
export function flushScrollTriggers() {
  if (!pending) return;
  cancelAnimationFrame(pending);
  pending = 0;
  ScrollTrigger.refresh();
}

export { gsap, ScrollTrigger };
