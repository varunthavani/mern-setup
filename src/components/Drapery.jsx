import { memo } from "react";

/** Rose & blossom cluster for section corners. pos: tl | tr | bl | br */
export const FloralCorner = memo(function FloralCorner({ pos = "tl", className = "" }) {
  return <img className={`floral-corner floral-corner--${pos} ${className}`} src="/assets/decorations/floral-corner.webp" alt="" aria-hidden="true" loading="lazy" decoding="async" />;
});
