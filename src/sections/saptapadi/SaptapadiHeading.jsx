import { memo } from "react";
import { useApp } from "../../context/AppContext.jsx";
import { Footprints, HeadingScroll, RibbonTip } from "./SaptapadiArt.jsx";
import { RIBBON_PATH } from "./shapes.js";

/** Kumkum footprints, "સપ્તપદી" between golden scrolls, and the maroon "શુભ સંકલ્પ" ribbon. */
function SaptapadiHeading() {
  const { config, tx } = useApp();
  const { heading, subtitle } = config.saptapadi;
  return (
    <header className="sp-head">
      <Footprints className="sp-head__feet" />
      <div className="sp-head__row" data-sp="title">
        <HeadingScroll className="sp-head__scroll" />
        <h2 id="saptapadi-title" className="sp-head__title">
          {tx(heading)}
        </h2>
        <HeadingScroll className="sp-head__scroll sp-head__scroll--r" />
      </div>
      <p className="sp-ribbon" data-sp="ribbon">
        <svg className="sp-ribbon__frame" viewBox="0 0 320 64" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          <path d={RIBBON_PATH} fill="url(#sp-maroon)" stroke="url(#sp-gold)" strokeWidth="2.4" vectorEffect="non-scaling-stroke" />
          <path
            d={RIBBON_PATH}
            transform="translate(160 32) scale(0.95 0.76) translate(-160 -32)"
            fill="none"
            stroke="#f5cf75"
            strokeOpacity="0.7"
            strokeWidth="0.9"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <RibbonTip className="sp-ribbon__tip--l" />
        <i className="sp-ribbon__gem sp-ribbon__gem--l" aria-hidden="true" />
        <span className="sp-ribbon__text">{tx(subtitle)}</span>
        <i className="sp-ribbon__gem sp-ribbon__gem--r" aria-hidden="true" />
        <RibbonTip className="sp-ribbon__tip--r" />
      </p>
    </header>
  );
}

export default memo(SaptapadiHeading);
