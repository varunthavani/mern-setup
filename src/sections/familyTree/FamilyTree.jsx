import { memo } from "react";
import ART from "../familyTreeArt.json";
import FamilyHeading from "./FamilyHeading.jsx";
import FamilyMemberCard from "./FamilyMemberCard.jsx";
import { Diya } from "./DivineDecorations.jsx";

const A = "/assets/family-tree/";
const P = ART.plates;

/** A plate hole of the tree (in % of the tree layer), mirrored for the bride's tree. */
function slot(box, mirror) {
  const x = mirror ? 100 - box.x - box.w : box.x;
  return { "--x": `${x}%`, "--y": `${box.y}%`, "--w": `${box.w}%`, "--h": `${box.h}%` };
}

/** The parents' plates: left and right on the middle branches, or one centred. */
function parentSlot(i, count, mirror) {
  if (count === 1) {
    const g = P.grandparents;
    const w = P.father.w;
    return slot({ ...P.father, x: g.x + g.w / 2 - w / 2 }, mirror);
  }
  // mirroring swaps the two holes, so the father stays on the left
  const left = mirror ? P.mother : P.father;
  const right = mirror ? P.father : P.mother;
  return slot(i ? right : left, mirror);
}

// the lower branches: from the first to the last sibling plate of the picture
const ROW = { x: P.sib1.x, w: P.sib4.x + P.sib4.w - P.sib1.x, y: P.sib1.y, h: Math.max(P.sib1.h, P.sib3.h) };

/**
 * One family's vanshavruksh: the illustrated tree with the maroon title frame
 * at its crown, the grandparents above, the parents on the middle branches and
 * every other member hanging from the lower branches.
 *
 * On a wide tree the plates sit exactly where the reference has them (the
 * tree artwork was cut with those spots left open). On a narrow tree they
 * re-flow larger, two per row, so the names stay readable on phones.
 */
function FamilyTree({ side, mirror = false }) {
  const titleId = `ft-title-${side.id}`;
  const parents = (side.parents || []).slice(0, 2);
  const members = side.members || [];

  return (
    <article className={`ftt ftt--${side.id}${mirror ? " ftt--mirror" : ""}`} aria-labelledby={titleId} data-ft="tree">
      <div className="ftt__stage">
        <div className="ftt__art" aria-hidden="true">
          <img
            className="ftt__tree"
            src={`${A}tree-sm.webp`}
            srcSet={`${A}tree-sm.webp 612w, ${A}tree.webp ${ART.tree.w}w`}
            sizes="(min-width: 960px) 45vw, 94vw"
            width={ART.tree.w}
            height={ART.tree.h}
            alt=""
            loading="lazy"
            decoding="async"
            draggable="false"
          />
        </div>

        <div className="ftt__slot ftt__slot--title" style={slot(P.title, mirror)}>
          <FamilyHeading side={side} id={titleId} />
        </div>

        <ul className="ftt__plates" role="list">
          {side.grandparents && (
            <FamilyMemberCard member={side.grandparents} slot="elders" className="ftt__slot" style={slot(P.grandparents, mirror)} />
          )}
          {parents.map((p, i) => (
            <FamilyMemberCard key={i} member={p} slot={parents.length > 1 ? (i ? "right" : "left") : "single"} className="ftt__slot" style={parentSlot(i, parents.length, mirror)} />
          ))}
        </ul>

        {members.length > 0 && (
          <ul className="ftt__members" role="list" data-count={members.length} style={slot(ROW, mirror)}>
            {members.map((m, i) => (
              <FamilyMemberCard key={i} member={m} variant="pendant" />
            ))}
          </ul>
        )}

        <Diya className={`ftt__diya ftt__diya--${mirror ? "r" : "l"}`} />
      </div>
    </article>
  );
}

export default memo(FamilyTree);
