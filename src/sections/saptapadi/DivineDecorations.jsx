import { memo } from "react";
import { FlowerSpray } from "./SaptapadiArt.jsx";
import { ARCH_INNER, ARCH_OUTER } from "./shapes.js";

/*
 * The hanging diyas of the reference, as [x, chain end] in laptop canvas
 * units (1600 × 900); k moves the outer pairs out on extra-wide screens. The outer pair hang long beside the corner flowers,
 * the inner pair short beside the heading. On phones only the first of each
 * side shows.
 */
const HANGERS = [
  { id: "l1", x: 66, len: 356, d: 0, k: -1 },
  { id: "l2", x: 98, len: 318, d: -2.2, k: -1 },
  { id: "l3", x: 430, len: 146, d: -1.1, k: 0 },
  { id: "l4", x: 466, len: 104, d: -3.3, k: 0 },
  { id: "r1", x: 1534, len: 356, d: -1.4, k: 1 },
  { id: "r2", x: 1502, len: 318, d: -0.6, k: 1 },
  { id: "r3", x: 1170, len: 146, d: -2.8, k: 0 },
  { id: "r4", x: 1134, len: 104, d: -1.9, k: 0 },
];

/** Golden diya hanging on a long chain (the Family section's lamp), swaying slowly. */
function HangingDiya({ id, x, len, d, k }) {
  return (
    <span className={`sp-hang sp-hang--${id}`} style={{ "--x": x, "--len": len, "--k": k, animationDelay: `${d}s` }}>
      <span className="sp-hang__glow" />
      <img src="/assets/family/lamp-sm.webp" width="150" height="428" alt="" loading="lazy" decoding="async" draggable="false" />
    </span>
  );
}

function Pavilion({ side }) {
  return (
    <img
      className={`sp-palace sp-palace--${side}`}
      src="/assets/couple/chhatri-sm.webp"
      width="420"
      height="598"
      alt=""
      loading="lazy"
      decoding="async"
      draggable="false"
    />
  );
}

/**
 * The scene around the vows: the thin golden arch, white flower sprays in
 * all four corners, hanging diyas and faint palace pavilions.
 */
function DivineDecorations() {
  return (
    <div className="sp-decor" aria-hidden="true">
      <svg className="sp-arch" data-sp="arch" viewBox="0 0 1000 1000" preserveAspectRatio="none" focusable="false">
        <path d={ARCH_OUTER} fill="none" stroke="url(#sp-gold)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        <path d={ARCH_INNER} fill="none" stroke="url(#sp-gold)" strokeWidth="1" vectorEffect="non-scaling-stroke" opacity="0.7" />
      </svg>
      <Pavilion side="l" />
      <Pavilion side="r" />
      {HANGERS.map((h) => (
        <HangingDiya key={h.id} {...h} />
      ))}
      <FlowerSpray className="sp-corner sp-corner--tl" />
      <FlowerSpray className="sp-corner sp-corner--tr" />
      <FlowerSpray className="sp-corner sp-corner--bl" />
      <FlowerSpray className="sp-corner sp-corner--br" />
    </div>
  );
}

export default memo(DivineDecorations);
