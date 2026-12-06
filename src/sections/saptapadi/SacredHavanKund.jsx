import { memo } from "react";
import { DiyaArt, DiyaFlame, FlameArt, FloorPetals, KundArt } from "./SaptapadiArt.jsx";

/** Small golden diya whose flame lights with the sacred fire. */
function StandingDiya({ side }) {
  return (
    <span className={`sp-diya sp-diya--${side}`} data-sp="diya">
      <span className="sp-diya__glow" />
      <DiyaFlame />
      <DiyaArt />
    </span>
  );
}

/**
 * The sacred Agni: the carved golden havan kund with its flickering
 * many-tongued flame, a small diya either side and rose petals on the floor.
 * Everything is placed in % of one 440 × 140 box, so the group scales as one.
 */
function SacredHavanKund() {
  return (
    <div className="sp-kund" data-sp="kund" aria-hidden="true">
      <FloorPetals className="sp-kund__petals" />
      <span className="sp-kund__halo" />
      <StandingDiya side="l" />
      <StandingDiya side="r" />
      <span className="sp-flame" data-sp="flame">
        <FlameArt />
      </span>
      <span className="sp-sparks">
        <i />
        <i />
        <i />
      </span>
      <KundArt />
    </div>
  );
}

export default memo(SacredHavanKund);
