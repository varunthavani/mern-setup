/**
 * ============================================================================
 *  Saptapadi · Shubh Sankalp (સપ્તપદી · શુભ સંકલ્પ)
 * ----------------------------------------------------------------------------
 *  Everything the Saptapadi section shows, in one place. Text values are
 *  { gu, en } and follow the site's language switch.
 *
 *  • vows      — the seven steps, in order. `side` puts a vow in the left or
 *                right column of the laptop layout (the reference has steps
 *                1–3 on the left and 4–7 on the right). `icon` is one of:
 *                grain, heart, coins, lotus, child, scale, infinity.
 *  • shlok     — the Sanskrit mantra, one string per printed line. It stays
 *                in Devanagari in both languages. Edit it to match your
 *                family tradition and your priest's guidance.
 *  • photo     — the couple photograph in the royal frame. `focus` is the
 *                CSS object-position that keeps both faces in view.
 * ============================================================================
 */

const saptapadi = {
  heading: { gu: "સપ્તપદી", en: "Saptapadi" },
  subtitle: { gu: "શુભ સંકલ્પ", en: "Seven Sacred Vows" },

  photo: {
    // The original Maulik & Radhika photograph (same file as the Couple section).
    src: "/assets/couple/couple.webp",
    srcSet: "/assets/couple/couple-sm.webp 560w, /assets/couple/couple.webp 853w",
    width: 853,
    height: 1280,
    focus: "50% 40%",
    alt: { gu: "મૌલિક અને રાધિકા", en: "Maulik and Radhika" },
  },

  vows: [
    {
      n: 1,
      side: "left",
      icon: "grain",
      title: { gu: "પ્રથમ પગલું", en: "First Step" },
      text: { gu: "જીવનભર અન્ન, સમૃદ્ધિ અને સુખાકારી માટે.", en: "For lifelong nourishment, prosperity and well-being." },
    },
    {
      n: 2,
      side: "left",
      icon: "heart",
      title: { gu: "બીજું પગલું", en: "Second Step" },
      text: { gu: "આરોગ્ય, શક્તિ અને દીર્ઘાયુષ્ય માટે.", en: "For good health, strength and longevity." },
    },
    {
      n: 3,
      side: "left",
      icon: "coins",
      title: { gu: "ત્રીજું પગલું", en: "Third Step" },
      text: { gu: "ધન, સ્થિરતા અને સંસ્કારપૂર્ણ જીવન માટે.", en: "For wealth, stability and a life guided by values." },
    },
    {
      n: 4,
      side: "right",
      icon: "lotus",
      title: { gu: "ચોથું પગલું", en: "Fourth Step" },
      text: { gu: "સ્નેહ, સૌહાર્દ અને પારિવારિક સુખ માટે.", en: "For love, harmony and family happiness." },
    },
    {
      n: 5,
      side: "right",
      icon: "child",
      title: { gu: "પાંચમું પગલું", en: "Fifth Step" },
      text: { gu: "સંતાન સુખ અને ઉત્તમ સંસ્કાર માટે.", en: "For the blessing of children and nurturing good values." },
    },
    {
      n: 6,
      side: "right",
      icon: "scale",
      title: { gu: "છઠ્ઠું પગલું", en: "Sixth Step" },
      text: { gu: "ધર્મ, કર્તવ્ય અને નૈતિક મૂલ્યોના પાલન માટે.", en: "For righteousness, responsibilities and moral values." },
    },
    {
      n: 7,
      side: "right",
      icon: "infinity",
      title: { gu: "સાતમું પગલું", en: "Seventh Step" },
      text: { gu: "જીવનભર અખંડ સાથ, વિશ્વાસ અને પ્રેમ માટે.", en: "For lifelong companionship, trust and unconditional love." },
    },
  ],

  /*
   * The Saptapadi mantra as recited in the Rigvedic (Āśvalāyana) tradition:
   * "May Vishnu lead you" for each of the seven steps. The reference picture
   * carried AI-rendered text with errors (e.g. "एकं इषे", "पच्च", a missing
   * "विष्णुस्त्वा" in the fourth step); this is the corrected wording.
   * Other gṛhya traditions word it differently (e.g. "…विष्णुस्त्वान्वेतु"):
   * please confirm with your priest and edit the lines here.
   */
  shlok: [
    "ॐ एकमिषे विष्णुस्त्वा नयतु । द्वे ऊर्जे विष्णुस्त्वा नयतु ।",
    "त्रीणि व्रताय विष्णुस्त्वा नयतु । चत्वारि मायोभवाय विष्णुस्त्वा नयतु ।",
    "पञ्च पशुभ्यो विष्णुस्त्वा नयतु । षडृतुभ्यो विष्णुस्त्वा नयतु ।",
    "सप्त सप्तभ्यो होत्राभ्यो विष्णुस्त्वा नयतु ॥",
  ],
  // Optional short meaning under the mantra. Set to null to hide it.
  meaning: {
    gu: "અર્થ : ભગવાન વિષ્ણુ સાત પગલાંમાં અન્ન, બળ, વ્રત, સુખ, સમૃદ્ધિ, ઋતુઓ અને યજ્ઞકર્મ તરફ સાથે દોરી જાય.",
    en: "Meaning: may Lord Vishnu lead you, step by step, to nourishment, strength, sacred vows, joy, prosperity, the seasons of life and sacred duty.",
  },
};

export default saptapadi;
