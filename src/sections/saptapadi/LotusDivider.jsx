import { memo } from "react";
import { LotusArt } from "./SaptapadiArt.jsx";

/** Small golden lotus closing the section; it glows once all seven vows are made. */
function LotusDivider() {
  return (
    <div className="sp-lotus" data-sp="lotus" aria-hidden="true">
      <span className="sp-lotus__glow" />
      <LotusArt />
    </div>
  );
}

export default memo(LotusDivider);
