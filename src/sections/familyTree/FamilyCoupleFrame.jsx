import { memo } from "react";
import { useApp } from "../../context/AppContext.jsx";
import { coupleNames } from "../../utils/content.js";
import { Diya } from "./DivineDecorations.jsx";
import { Flourish, Frame } from "./FamilyFrames.jsx";

/**
 * The royal frame where both trees meet: the groom and bride sketch above
 * "Maulik & Radhika" (or "મૌલિક અને રાધિકા"), with flowers and diyas at its foot.
 */
function FamilyCoupleFrame() {
  const { config, lang } = useApp();
  return (
    <div className="ftc" data-ft="couple">
      <Diya className="ftc__diya ftc__diya--l" />
      <Diya className="ftc__diya ftc__diya--r" />
      <div className="ftc__frame">
        <span className="ftc__glow" aria-hidden="true" />
        <Frame shape="couple" />
        <img
          className="ftc__sketch"
          src="/assets/family-tree/couple.webp"
          width="442"
          height="240"
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          draggable="false"
        />
        <p className="ftc__names">{coupleNames(config, lang)}</p>
        <Flourish className="ftc__flourish" />
        <img className="ftc__flowers ftc__flowers--l" src="/assets/blessings/jasmine-l.webp" width="117" height="81" alt="" aria-hidden="true" loading="lazy" decoding="async" />
        <img className="ftc__flowers ftc__flowers--r" src="/assets/blessings/jasmine-r.webp" width="121" height="63" alt="" aria-hidden="true" loading="lazy" decoding="async" />
      </div>
    </div>
  );
}

export default memo(FamilyCoupleFrame);
