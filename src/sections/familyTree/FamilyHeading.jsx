import { useApp } from "../../context/AppContext.jsx";
import { Crown, Frame } from "./FamilyFrames.jsx";

/** The maroon, gold-bordered title frame with its crown: "વર પક્ષ (પટેલ પરિવાર)". */
export default function FamilyHeading({ side, id }) {
  const { tx } = useApp();
  return (
    <div className="ftb" data-ft="banner">
      <Crown className="ftb__crown" />
      <Frame shape="banner" />
      <h3 className="ftb__text" id={id}>
        <span className="ftb__title">{tx(side.title)}</span>
        {side.familyName && <span className="ftb__sub">{tx(side.familyName)}</span>}
      </h3>
    </div>
  );
}
