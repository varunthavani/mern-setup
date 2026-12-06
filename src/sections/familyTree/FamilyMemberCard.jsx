import { memo } from "react";
import { useApp } from "../../context/AppContext.jsx";
import { relations } from "../../config/familyTree.js";
import FamilyIcon from "./FamilyIcons.jsx";
import { Flourish, Frame } from "./FamilyFrames.jsx";

/** "પિતાશ્રી" for a relation key, or a custom { gu, en } label. */
function useRelation(relation) {
  const { tx } = useApp();
  return tx(typeof relation === "string" ? relations[relation] || relation : relation);
}

/**
 * One family member's royal nameplate.
 *   variant "plate"    the wide cream plates of the elders and parents
 *   variant "pendant"  the domed plates hanging from the lower branches
 */
function FamilyMemberCard({ member, variant = "plate", slot, className = "", style }) {
  const { tx } = useApp();
  const relation = useRelation(member.relation);
  const prefix = member.prefix ? tx(member.prefix) : "";
  const name = member.name ? tx(member.name) : "";

  return (
    <li className={`ftm ftm--${variant} ${className}`} data-slot={slot} data-ft="plate" style={style}>
      {/* the card grows evenly around its spot when a long name needs room */}
      <div className="ftm__card">
        {variant === "pendant" && <span className="ftm__hook" aria-hidden="true" />}
        <Frame shape={variant} />
        <div className="ftm__body">
          <FamilyIcon type={member.icon} />
          <p className="ftm__rel">
            {prefix && <span className="ftm__prefix">{prefix} </span>}
            {relation}
          </p>
          {name && <p className="ftm__name">{name}</p>}
          {variant === "plate" && <Flourish className="ftm__flourish" />}
        </div>
      </div>
    </li>
  );
}

export default memo(FamilyMemberCard);
