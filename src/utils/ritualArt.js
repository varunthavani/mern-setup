/**
 * HD illustration per ritual id (cut from the reference by scripts/build-ritual-assets.mjs),
 * shared by "લગ્નની વિધિઓ" (Ceremonies) and "લગ્નોત્સવ કાર્યક્રમ" (Timeline).
 * `big` is used where a larger picture is shown and exists.
 * A ritual without an entry falls back to its SVG scene from CeremonyArt.
 */
export const RITUAL_ART_DIR = "/assets/rituals/";

export const RITUAL_ART = {
  "geet-gunjan": { src: "ganesh", w: 380, h: 256, big: { src: "ganesh-lg", w: 716, h: 494 } },
  "mandap-muhurat": { src: "mandap", w: 278, h: 242 },
  "dandiya-raas": { src: "garba", w: 272, h: 212 },
  bhanej: { src: "vana", w: 296, h: 240 },
  "hast-melap": { src: "hastmelap", w: 356, h: 140 },
};
