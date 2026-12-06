import { memo } from "react";
import { useApp } from "../../context/AppContext.jsx";
import { BadgeArt, VowIcon } from "./SaptapadiArt.jsx";
import { CARD_PATH, CARD_TALL_PATH } from "./shapes.js";

const GU_DIGITS = "૦૧૨૩૪૫૬૭૮૯";
const toGu = (n) => String(n).replace(/\d/g, (d) => GU_DIGITS[d]);

/**
 * One ornamental frame: the cream cartouche with its gold border and a thin
 * inner line, plus a hidden copy of the outline that a short band of golden
 * light travels round once when the vow is revealed.
 */
function CardFrame({ d, view, variant }) {
  return (
    <svg className={`spv__frame spv__frame--${variant}`} viewBox={view} preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path d={d} fill="url(#sp-ivory)" stroke="url(#sp-gold)" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
      <path
        d={d}
        className="spv__inner"
        fill="none"
        stroke="url(#sp-gold)"
        strokeWidth="0.9"
        vectorEffect="non-scaling-stroke"
        opacity="0.7"
      />
      <path d={d} className="spv__trace" pathLength="100" fill="none" />
    </svg>
  );
}

/** A Saptapadi vow: number badge, golden icon, step title and its promise. */
function SacredVowCard({ vow }) {
  const { tx, lang } = useApp();
  return (
    <article className={`spv spv--${vow.icon}`} data-sp="vow" data-n={vow.n} style={{ "--n": vow.n }}>
      <CardFrame d={CARD_PATH} view="0 0 400 140" variant="wide" />
      <CardFrame d={CARD_TALL_PATH} view="0 0 200 230" variant="tall" />
      <span className="sp-badge" data-sp="badge">
        <BadgeArt />
        <b className="sp-badge__n">{lang === "gu" ? toGu(vow.n) : vow.n}</b>
      </span>
      <span className="spv__icon" data-sp="icon">
        <VowIcon name={vow.icon} />
      </span>
      <div className="spv__body" data-sp="text">
        <h3 className="spv__title">{tx(vow.title)}</h3>
        <span className="spv__rule" aria-hidden="true" />
        <p className="spv__text">{tx(vow.text)}</p>
      </div>
    </article>
  );
}

export default memo(SacredVowCard);
