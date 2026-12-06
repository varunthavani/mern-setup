import { memo } from "react";
import ART from "../familyTreeArt.json";

const A = "/assets/family-tree/";
const pct = (v, of) => `${((v / of) * 100).toFixed(3)}%`;

/** Brass diya with a separately flickering flame and a soft glow. */
export const Diya = memo(function Diya({ className = "" }) {
  return (
    <span className={`ft-diya ${className}`} aria-hidden="true">
      <span className="ft-diya__glow" />
      <img className="ft-diya__flame" src={`${A}flame.webp`} width="74" height="78" alt="" loading="lazy" decoding="async" draggable="false" />
      <img className="ft-diya__bowl" src={`${A}diya.webp`} width="132" height="98" alt="" loading="lazy" decoding="async" draggable="false" />
    </span>
  );
});

/**
 * Golden arch corner with flowers and the tied-back navy curtain, plus its
 * temple bells hung where the reference has them (the site's own bell, so
 * they can swing). The right corner is the left one mirrored.
 */
function Corner({ side }) {
  const { w, h } = ART.corner;
  return (
    <div className={`ft-corner ft-corner--${side}`} aria-hidden="true">
      <img
        className="ft-corner__art"
        src={`${A}corner-sm.webp`}
        srcSet={`${A}corner-sm.webp 248w, ${A}corner.webp 465w`}
        sizes="(min-width: 960px) 19vw, 24vw"
        width="465"
        height="671"
        alt=""
        loading="lazy"
        decoding="async"
        draggable="false"
      />
      {ART.bells.map((b, i) => (
        <span
          key={i}
          className={`ft-bell ft-bell--${i + 1}`}
          style={{ left: pct(b.x, w), top: pct(b.y, h), height: pct(b.h, h), "--bd": `${(i * 0.53).toFixed(2)}s` }}
        >
          <img src="/assets/blessings/bell-sm.webp" width="148" height="300" alt="" loading="lazy" decoding="async" draggable="false" />
        </span>
      ))}
    </div>
  );
}

function Peacock({ side }) {
  return (
    <img
      className={`ft-peacock ft-peacock--${side}`}
      src={`${A}peacock-sm.webp`}
      srcSet={`${A}peacock-sm.webp 158w, ${A}peacock.webp 264w`}
      sizes="(min-width: 960px) 11vw, 20vw"
      width="264"
      height="398"
      alt=""
      aria-hidden="true"
      loading="lazy"
      decoding="async"
      draggable="false"
    />
  );
}

function Chhatri({ className }) {
  return (
    <img
      className={`ft-chhatri ${className}`}
      src="/assets/couple/chhatri-sm.webp"
      width="420"
      height="598"
      alt=""
      aria-hidden="true"
      loading="lazy"
      decoding="async"
      draggable="false"
    />
  );
}

/** The golden lantern hanging between the two trees (wide layout). */
export const Lantern = memo(function Lantern() {
  return (
    <div className="ft-lantern" aria-hidden="true">
      <span className="ft-lantern__glow" />
      <img src="/assets/hero/lantern-hanging.webp" width="192" height="520" alt="" loading="lazy" decoding="async" draggable="false" />
    </div>
  );
});

/**
 * Everything around the trees that sets the scene: the arch corners with
 * curtains and bells, faint palace pavilions, the peacocks in the bottom
 * corners and the diyas beside them.
 */
function DivineDecorations() {
  return (
    <div className="ft-decor" aria-hidden="true">
      <Chhatri className="ft-chhatri--l" />
      <Chhatri className="ft-chhatri--r" />
      <Corner side="l" />
      <Corner side="r" />
      <Peacock side="l" />
      <Peacock side="r" />
    </div>
  );
}

export default memo(DivineDecorations);
