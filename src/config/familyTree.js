/**
 * ============================================================================
 *  FAMILY TREE — "અમારો પરિવાર · વંશવૃક્ષ"
 * ============================================================================
 *
 *  Everything the Family Tree section shows comes from this file: headings,
 *  relationship labels, family names and every member. Edit here, never in
 *  the component.
 *
 *  ⚠️  SAMPLE CONTENT
 *  The names, surnames, relationships and the "સ્વ." / "Late" prefix below are
 *  copied from the design mock-ups as placeholders. They are NOT confirmed
 *  family details: replace them before sharing the invitation.
 *
 *  Text fields are `{ gu, en }` (or a plain string used for both languages),
 *  like the rest of weddingConfig.js.
 *
 *  Each family side has:
 *    title         the maroon frame's heading ("વર પક્ષ" / "Groom's Family")
 *    familyName    the line under it, e.g. "(પટેલ પરિવાર)"; null hides it
 *    grandparents  one nameplate at the top of the tree; null hides it
 *    parents       up to two nameplates on the middle branches
 *    members       brothers, sisters, in-laws … on the lower branches. Add or
 *                  remove entries freely: the branches re-flow into extra rows
 *
 *  A member is { relation, name, icon, prefix? }:
 *    relation  a key of `relations` below (or your own { gu, en } label)
 *    name      { gu, en }; null shows the relationship only
 *    icon      "man" | "woman" | "elders" | "none"
 *    prefix    optional text before the relation, e.g. the "સ્વ." honorific
 * ============================================================================
 */

/** Relationship labels, shared by both families. */
export const relations = {
  grandparents: { gu: "દાદાશ્રી અને દાદીશ્રી", en: "Grandfather & Grandmother" },
  father: { gu: "પિતાશ્રી", en: "Father" },
  mother: { gu: "માતાશ્રી", en: "Mother" },
  elderBrother: { gu: "મોટા ભાઈ", en: "Elder Brother" },
  sisterInLaw: { gu: "ભાભી", en: "Sister-in-law" },
  youngerBrother: { gu: "નાના ભાઈ", en: "Younger Brother" },
  elderSister: { gu: "મોટી બહેન", en: "Elder Sister" },
  youngerSister: { gu: "નાની બહેન", en: "Younger Sister" },
  brother: { gu: "ભાઈ", en: "Brother" },
};

// "સ્વ." (Late) honorific shown in the mock-ups — SAMPLE, confirm before use.
const LATE = { gu: "સ્વ.", en: "Late" };

const familyTree = {
  heading: { gu: "અમારો પરિવાર", en: "Our Family" },
  subtitle: { gu: "વંશવૃક્ષ", en: "Family Tree" },

  sides: [
    {
      id: "groom",
      title: { gu: "વર પક્ષ", en: "Groom's Family" },
      familyName: { gu: "(પટેલ પરિવાર)", en: "(Patel Family)" }, // SAMPLE
      grandparents: { relation: "grandparents", prefix: LATE, name: null, icon: "elders" }, // SAMPLE
      parents: [
        { relation: "father", name: { gu: "શ્રી રમેશભાઈ પટેલ", en: "Shri Rameshbhai Patel" }, icon: "man" }, // SAMPLE
        { relation: "mother", name: { gu: "શ્રીમતી હેતલબેન પટેલ", en: "Smt. Hetalben Patel" }, icon: "woman" }, // SAMPLE
      ],
      members: [
        { relation: "elderBrother", name: { gu: "શ્રી હાર્દિક પટેલ", en: "Shri Hardik Patel" }, icon: "man" }, // SAMPLE
        { relation: "sisterInLaw", name: { gu: "શ્રીમતી કૃપાબેન પટેલ", en: "Smt. Krupaben Patel" }, icon: "woman" }, // SAMPLE
        { relation: "youngerBrother", name: { gu: "શ્રી મિતુલ પટેલ", en: "Shri Mitul Patel" }, icon: "man" }, // SAMPLE
        { relation: "youngerSister", name: { gu: "કું. કાવ્યા પટેલ", en: "Ku. Kavya Patel" }, icon: "woman" }, // SAMPLE
      ],
    },
    {
      id: "bride",
      title: { gu: "કન્યા પક્ષ", en: "Bride's Family" },
      familyName: { gu: "(પટેલ પરિવાર)", en: "(Patel Family)" }, // SAMPLE
      grandparents: { relation: "grandparents", prefix: LATE, name: null, icon: "elders" }, // SAMPLE
      parents: [
        { relation: "father", name: { gu: "શ્રી મહેશભાઈ પટેલ", en: "Shri Maheshbhai Patel" }, icon: "man" }, // SAMPLE
        { relation: "mother", name: { gu: "શ્રીમતી દીપાબેન પટેલ", en: "Smt. Dipaben Patel" }, icon: "woman" }, // SAMPLE
      ],
      members: [
        { relation: "elderSister", name: { gu: "શ્રીમતી ધ્વનિ પટેલ", en: "Smt. Dhvani Patel" }, icon: "woman" }, // SAMPLE
        { relation: "brother", name: { gu: "શ્રી કુશાલ પટેલ", en: "Shri Kushal Patel" }, icon: "man" }, // SAMPLE
        { relation: "sisterInLaw", name: { gu: "શ્રીમતી રિમાબેન પટેલ", en: "Smt. Rimaben Patel" }, icon: "woman" }, // SAMPLE
        { relation: "youngerSister", name: { gu: "શ્રીમતી રિયા પટેલ", en: "Smt. Riya Patel" }, icon: "woman" }, // SAMPLE
      ],
    },
  ],
};

export default familyTree;
