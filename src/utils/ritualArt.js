/**
 * HD illustration per ritual id (cut from the reference by scripts/build-ritual-assets.mjs),
 * shared by "લગ્નની વિધિઓ" (Ceremonies) and "લગ્નોત્સવ કાર્યક્રમ" (Timeline).
 * `big` is used where a larger picture is shown and exists.
 * A ritual without an entry falls back to its SVG scene from CeremonyArt.
 */
export const RITUAL_ART_DIR = "/assets/rituals/";

export const RITUAL_ART = {
  "ganesh-sthapana": { src: "ganesh", w: 380, h: 256, big: { src: "ganesh-lg", w: 716, h: 494 } },
  mandvo: { src: "mandap", w: 278, h: 242 },
  "grah-shanti": { src: "havan", w: 282, h: 232 },
  pithi: { src: "pithi", w: 358, h: 190 },
  vana: { src: "vana", w: 296, h: 240 },
  garba: { src: "garba", w: 272, h: 212 },
  "hast-melap": { src: "hastmelap", w: 356, h: 140 },
  fera: { src: "fera", w: 260, h: 222 },
};
