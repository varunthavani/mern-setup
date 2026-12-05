import { memo, useRef } from "react";
import { useInView } from "../hooks/useInView.js";
import { useApp } from "../context/AppContext.jsx";

/** The single golden lotus divider artwork (built by scripts/build-divider-assets.mjs). */
export const DIVIDER_SRC = "/assets/divider/divine-divider.webp";

/**
 * Golden lotus divider placed between two major sections.
 *
 * `from` / `to` are the ids of the sections above and below; divider.css uses
 * them to blend the slim band into both neighbours' edge colours. Size,
 * spacing and the one-time reveal (fade, left-to-right shimmer, lotus glow)
 * all live in divider.css, so every divider on the page changes together.
 */
function DivineSectionDivider({ from, to }) {
  const ref = useRef(null);
  const { reducedMotion } = useApp();
  const inView = useInView(ref, { once: true, rootMargin: "0px 0px -8% 0px" });
  const state = reducedMotion ? "static" : inView ? "in" : "idle";

  return (
    <div ref={ref} className="dsd" data-from={from} data-to={to} data-state={state} role="presentation" aria-hidden="true">
      <div className="dsd__art">
        <span className="dsd__glow" />
        <img className="dsd__img" src={DIVIDER_SRC} width="1600" height="194" alt="" loading="lazy" decoding="async" draggable="false" />
        <span className="dsd__shine">
          <i />
        </span>
      </div>
    </div>
  );
}

export default memo(DivineSectionDivider);
