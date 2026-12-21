/**
 * ============================================================================
 *  WEDDING CONFIGURATION — the single place to customise the invitation.
 * ============================================================================
 *
 *  Everything a guest sees (names, dates, ceremonies, venues, families,
 *  messages, music, colours, section visibility) is read from this file.
 *  You should never need to edit a React component to personalise the site.
 *
 *  ⚠️  SAMPLE CONTENT
 *  Values marked  // SAMPLE  or in [brackets] are placeholders taken from the
 *  design mock-ups. Replace them with your real details before sharing.
 *  The ceremonies, venue and relatives' names come from the family's kankotri.
 *
 *  Bilingual text:
 *  Any text field can be a plain string (same in both languages) or an object
 *  `{ en: "...", gu: "..." }`. The language switcher picks the right one and
 *  falls back to the other language if one is missing.
 *
 *  Dates & times:
 *  Use "YYYY-MM-DD" for dates and 24-hour "HH:mm" for times. They are always
 *  interpreted in `wedding.timezone`, regardless of where the guest is.
 *
 *  After changing names or initials, run `npm run assets` once to regenerate
 *  the share-preview image (public/og-image.jpg) with the new names.
 * ============================================================================
 */

import familyTree from "./familyTree.js";
import saptapadi from "./saptapadi.js";
import relatives from "./relatives.js";

const weddingConfig = {
  /* ------------------------------------------------------------------------
   * The couple
   * --------------------------------------------------------------------- */
  couple: {
    groom: {
      name: { en: "Maulik", gu: "મૌલિક" },
      fullName: { en: "Chi. Maulik", gu: "ચિ. મૌલિક" },
      initial: "M",
      // Parent line shown under the name in the couple section.
      parentsLine: {
        en: "Son of Shri Mukeshbhai & A.Sau. Vilasben",
        gu: "શ્રી મુકેશભાઈ અને અ.સૌ. વિલાસબેનના સુપુત્ર",
      },
      // Replace with "/assets/couple/groom.webp" once you add a photo.
      photo: null,
    },
    bride: {
      name: { en: "Radhika", gu: "રાધિકા" },
      fullName: { en: "Chi. Radhika", gu: "ચિ. રાધિકા" },
      initial: "R",
      parentsLine: {
        en: "Daughter of Shri Parshotambhai & A.Sau. Lilaben",
        gu: "શ્રી પરસોત્તમભાઈ અને અ.સૌ. લીલાબેનની સુપુત્રી",
      },
      photo: null,
    },
    // Order of names in headings: "groom-first" or "bride-first".
    nameOrder: "groom-first",
    // Joint couple photo shown inside the royal arch frame of the Couple
    // section (built by `npm run assets:couple`). The optional srcSet lets
    // phones download the smaller copy. Leave null to show an empty arch.
    couplePhoto: "/assets/couple/couple.webp",
    couplePhotoSrcSet: "/assets/couple/couple-sm.webp 560w, /assets/couple/couple.webp 853w",
    hashtag: "#MaulikWedsRadhika",
  },

  /* ------------------------------------------------------------------------
   * Main wedding moment (used by countdown, scratch card, Save the Date)
   * --------------------------------------------------------------------- */
  wedding: {
    date: "2027-02-22", // સોમવાર — હસ્ત મેળાપ
    time: "11:00", // બપોરે 11:00 કલાકે
    endTime: null,
    timezone: "Asia/Kolkata",
    mainVenueId: "home",
    // The ceremony the "Save the Date" button adds by default.
    mainCeremonyId: "hast-melap",
  },

  /* ------------------------------------------------------------------------
   * Language
   * --------------------------------------------------------------------- */
  language: {
    default: "gu", // "gu" or "en"
    available: ["gu", "en"],
  },

  /* ------------------------------------------------------------------------
   * Sections — toggle visibility and order (ids must match the list below)
   * --------------------------------------------------------------------- */
  sections: {
    order: [
      "welcome",
      "blessings",
      "couple",
      "familyTree",
      "family",
      "reveal",
      "countdown",
      "ceremonies",
      "timeline",
      "saptapadi",
      "gallery",
      "venue",
      "rsvp",
      "invitees",
      "closing",
    ],
    hidden: [], // e.g. ["story", "gallery"]
  },

  /* ------------------------------------------------------------------------
   * Animation preferences
   * --------------------------------------------------------------------- */
  animation: {
    showIntro: true, // closed card + curtain opening
    allowSkipIntro: true,
    petals: true,
    goldParticles: true,
    // "auto" lowers particle counts on low-powered devices; "full" / "lite"
    // force a level.
    quality: "auto",
  },

  /* ------------------------------------------------------------------------
   * Background music (starts only after the guest taps the invitation)
   * --------------------------------------------------------------------- */
  music: {
    enabled: true,
    src: "/assets/music/mangal-dhun.mp3",
    title: "Mangal Dhun — original santoor & tanpura instrumental",
    volume: 0.45,
    fadeMs: 2200,
  },

  /* ------------------------------------------------------------------------
   * Colour theme (CSS custom properties). Change here, not in CSS.
   * --------------------------------------------------------------------- */
  theme: {
    ivory: "#FFF5E5",
    ivorySoft: "#F7F3E9",
    champagne: "#E5D1B5",
    sage: "#879477",
    olive: "#414C37",
    heritage: "#344A39",
    gold: "#B58A45",
    goldLight: "#C4A574",
    maroon: "#782C3B",
    haldi: "#EAB84B",
    mehndi: "#637A48",
    rose: "#DDA5A4",
    brown: "#594B3D",
    ink: "#302820",
  },

  /* ------------------------------------------------------------------------
   * Divine blessings section
   * --------------------------------------------------------------------- */
  blessings: {
    // "om" (ૐ in a glowing lotus halo), "kalash" or "none"
    symbol: "om",
    // one line each, in the kankotri's order (Gujarati in both languages)
    invocation: ["॥ જય શ્રી ચામુંડા માતાજી ॥", "॥ શ્રી ગણેશાય નમઃ ॥"],
    shloka: [
      "મંગલમ્ ભગવાન વિષ્ણુઃ",
      "મંગલમ્ ગરુડધ્વજઃ ।",
      "મંગલમ્ પુંડરીકાક્ષઃ",
      "મંગલાય તનો હરિઃ ॥",
    ],
    meaning: {
      en: "May Lord Vishnu, whose banner bears Garuda and whose eyes are like the lotus, bless this sacred union with every auspiciousness.",
      gu: "ગરુડધ્વજ, કમલનયન ભગવાન વિષ્ણુ આ પવિત્ર બંધનને સર્વ મંગલ આશીર્વાદ આપે.",
    },
    kuldevi: {
      en: "With the blessings of our Kuldevi and Kuldevta",
      gu: "કુળદેવી તથા કુળદેવતાના આશીર્વાદ સાથે",
    },
  },

  /* ------------------------------------------------------------------------
   * Welcome stage (shown right after the curtains open)
   * --------------------------------------------------------------------- */
  welcome: {
    eyebrow: { en: "Together with their families", gu: "પરિવારજનોના આશીર્વાદ સાથે" },
    tagline: { en: "Wedding Invitation", gu: "શુભ લગ્ન આમંત્રણ" },
  },

  /* ------------------------------------------------------------------------
   * Couple introduction
   * --------------------------------------------------------------------- */
  intro: {
    heading: { en: "are getting married", gu: "લગ્નગ્રંથિથી જોડાઈ રહ્યાં છે" },
    message: {
      en: "Two hearts, two families and one beautiful beginning. We would be honoured to have you with us as we take our seven sacred vows.",
      gu: "બે હૃદય, બે પરિવાર અને એક સુંદર શરૂઆત. સપ્તપદીના સાત વચનો લેતી વેળાએ આપની હાજરી અમારું સૌભાગ્ય બનશે.",
    },
  },

  /* ------------------------------------------------------------------------
   * Family invitation (Scene 05) — replace bracketed placeholders
   * --------------------------------------------------------------------- */
  family: {
    message: {
      gu: "પરમ કૃપાળુ પરમાત્માની અસીમ કૃપાથી અમારા પરિવારના શુભ લગ્ન પ્રસંગે આપ સહપરિવાર પધારી નવદંપતીને આશીર્વાદ આપશો એવી અમારી ભાવભરી વિનંતી.",
      en: "By the infinite grace of the Almighty, we warmly request the pleasure of your company, with your family, at the auspicious wedding in our family, to bless the newly-weds.",
    },
    sides: [
      {
        id: "groom",
        title: { en: "Groom's Family", gu: "વર પક્ષ" },
        grandparents: {
          en: "[Groom's Grandfather] & [Groom's Grandmother]",
          gu: "[વરના દાદાજી] તથા [વરના દાદીમા]",
        },
        parents: {
          en: "Shri Mukeshbhai & A.Sau. Vilasben",
          gu: "શ્રી મુકેશભાઈ તથા અ.સૌ. વિલાસબેન",
        },
        familyName: { en: "[Family name], [Native place]", gu: "[અટક] પરિવાર, [વતન]" },
      },
      {
        id: "bride",
        title: { en: "Bride's Family", gu: "કન્યા પક્ષ" },
        grandparents: {
          en: "[Bride's Grandfather] & [Bride's Grandmother]",
          gu: "[કન્યાના દાદાજી] તથા [કન્યાના દાદીમા]",
        },
        parents: {
          en: "Shri Parshotambhai & A.Sau. Lilaben",
          gu: "શ્રી પરસોત્તમભાઈ તથા અ.સૌ. લીલાબેન",
        },
        familyName: { en: "[Family name], [Native place]", gu: "[અટક] પરિવાર, [વતન]" },
      },
    ],
    eldersBlessing: {
      en: "With the blessings of our elders, who have shown us the way.",
      gu: "અમને માર્ગ ચીંધનાર વડીલોના શુભાશિષ સાથે.",
    },
    acknowledgement: {
      en: "In loving memory of those who bless us from above.",
      gu: "સ્વર્ગસ્થ વડીલોની પુણ્ય સ્મૃતિ સાથે.",
    },
  },

  /* ------------------------------------------------------------------------
   * Family tree ("અમારો પરિવાર · વંશવૃક્ષ") — names and relations live in
   * ./familyTree.js
   * --------------------------------------------------------------------- */
  familyTree,

  /* ------------------------------------------------------------------------
   * Saptapadi ("સપ્તપદી · શુભ સંકલ્પ") — the seven vows, the Sanskrit
   * mantra and the couple photo live in ./saptapadi.js
   * --------------------------------------------------------------------- */
  saptapadi,

  /* ------------------------------------------------------------------------
   * Scratch-to-reveal announcement
   * --------------------------------------------------------------------- */
  reveal: {
    revealPercent: 55, // auto-complete after this much is scratched
    announcement: {
      en: "The day our forever begins",
      gu: "જે દિવસે અમારું આજીવન સાથ શરૂ થાય છે",
    },
  },

  /* ------------------------------------------------------------------------
   * Countdown
   * --------------------------------------------------------------------- */
  countdown: {
    celebrationMessage: {
      en: "The auspicious moment of our wedding has arrived.",
      gu: "શુભ લગ્નની મંગલમય ઘડી આવી પહોંચી છે.",
    },
  },

  /* ------------------------------------------------------------------------
   * Venue — "શુભ સ્થળ", from the kankotri. The venue section shows the
   * wedding's main venue (wedding.mainVenueId): its hosts, address, phone
   * numbers and a Google Maps directions button.
   *   mapsQuery  the place Google Maps routes to (the village: the street is
   *              shown on the card). Set mapsUrl to a shared Google Maps link
   *              (https://maps.app.goo.gl/…) to point at the exact house.
   *   phones     10-digit Indian mobile numbers, shown as tap-to-call links
   * --------------------------------------------------------------------- */
  venues: {
    home: {
      name: { gu: "શુભ સ્થળ", en: "Auspicious Venue" },
      hosts: [
        { gu: "શ્રી મુકેશભાઈ ઉકાભાઈ પાથર", en: "Shri Mukeshbhai Ukabhai Pathar" },
        { gu: "શ્રી ઉકાભાઈ હીરાભાઈ પાથર", en: "Shri Ukabhai Hirabhai Pathar" },
      ],
      // one entry per printed line
      addressLines: [
        { gu: "અપરાસરા ચોક, સુથાર શેરી,", en: "Aparasara Chowk, Suthar Sheri," },
        { gu: "ગામ – સરસઈ, તા. વિસાવદર,", en: "Village – Sarsai, Ta. Visavadar," },
        { gu: "જિ. જૂનાગઢ.", en: "Dist. Junagadh." },
      ],
      phones: ["9909658738", "9712636204", "7201944748"],
      mapsQuery: "Sarsai, Visavadar, Junagadh, Gujarat",
      mapsUrl: null,
    },
  },

  /* ------------------------------------------------------------------------
   * Ceremonies — "મંગલિક પ્રસંગો", from the kankotri.
   *  - date / startTime: "YYYY-MM-DD" / 24-hour "HH:mm" (the kankotri gives
   *               start times only, so there are no end times)
   *  - host:      the name printed under the ceremony in the kankotri
   *  - kind:      "names" for an entry of the kankotri's list that is a group
   *               of relatives, not a dated ceremony (બેન - બનેવી, ભાણેજ): it
   *               shows its `names` in the ritual cards and slides, and stays
   *               out of the schedule and calendar
   *  - confirmed: false shows "details to be shared" instead of a date
   *  - art:       illustration key (see src/components/art/CeremonyArt.jsx,
   *               or src/utils/ritualArt.js for the HD pictures by id)
   *  - theme:     palette key  (see src/styles/ceremonies.css)
   *  - venueId:   null: the kankotri names no place for the ceremony
   * --------------------------------------------------------------------- */
  /** The cards + slides in "મંગલિક પ્રસંગો", in the kankotri's order (ceremony ids). */
  ritualIds: ["geet-gunjan", "mandap-muhurat", "ben-banevi", "dandiya-raas", "bhanej", "bhojan", "hast-melap", "jaan"],

  ceremonies: [
    {
      id: "geet-gunjan",
      enabled: true,
      confirmed: true,
      art: "ganesh",
      theme: "divine",
      name: { gu: "ગીત ગૂંજન", en: "Geet Gunjan" },
      date: "2027-02-20", // શનિવાર
      startTime: "20:30", // રાત્રે 8:30 કલાકે
      endTime: null,
      venueId: null,
      host: { gu: "અ.સૌ. રસીલાબેન મનસુખભાઈ", en: "A.Sau. Rasilaben Mansukhbhai" },
      description: {
        gu: "પરંપરાગત લગ્નગીતોના મધુર સૂર સાથે મંગલ પ્રસંગોની શુભ શરૂઆત.",
        en: "The celebrations begin with an evening of traditional wedding songs.",
      },
      dressCode: null,
    },
    {
      id: "mandap-muhurat",
      enabled: true,
      confirmed: true,
      art: "mandap",
      theme: "marigold",
      name: { gu: "મંડપ મુહૂર્ત", en: "Mandap Muhurat" },
      date: "2027-02-21", // રવિવાર
      startTime: "06:30", // સવારે 6:30 કલાકે
      endTime: null,
      venueId: null,
      host: { gu: "અ.સૌ. સંજનાબેન સાવનભાઈ", en: "A.Sau. Sanjanaben Savanbhai" },
      description: {
        gu: "આસોપાલવનાં પાન, ગલગોટા અને કળશથી મંડપનું શુભ મુહૂર્ત કરવામાં આવે છે.",
        en: "The wedding canopy is blessed with ashopalav leaves, marigolds and a sacred kalash.",
      },
      dressCode: null,
    },
    {
      id: "ben-banevi",
      kind: "names",
      enabled: true,
      art: "aarti",
      theme: "rose",
      name: { gu: "બેન - બનેવી", en: "Sisters & Brothers-in-law" },
      names: [
        { gu: "જીગ્નાબેન પ્રકાશકુમાર ચાવડા", en: "Jignaben Prakashkumar Chavda" },
        { gu: "ભાવિકાબેન ચિરાગકુમાર સાદુળકા", en: "Bhavikaben Chiragkumar Sadulka" },
      ],
    },
    {
      id: "dandiya-raas",
      enabled: true,
      confirmed: true,
      art: "garba",
      theme: "garba",
      name: { gu: "દાંડિયા રાસ", en: "Dandiya Raas" },
      date: "2027-02-21", // રવિવાર
      startTime: "20:30", // રાત્રે 8:30 કલાકે
      endTime: null,
      venueId: null,
      host: { gu: "અ.સૌ. વિલાસબેન નરેશભાઈ", en: "A.Sau. Vilasben Nareshbhai" },
      description: {
        gu: "ઢોલના તાલે દાંડિયા રાસની રમઝટ સાથે ઉત્સવની રાત્રિ.",
        en: "A festive night of dandiya raas to the beat of the dhol.",
      },
      dressCode: null,
    },
    {
      id: "bhanej",
      kind: "names",
      enabled: true,
      art: "mameru",
      theme: "haldi",
      name: { gu: "ભાણેજ", en: "Nephews" },
      names: [
        { gu: "ધ્રુવભાઈ", en: "Dhruvbhai" },
        { gu: "દિવ્યાંશ", en: "Divyansh" },
      ],
    },
    {
      id: "bhojan",
      enabled: true,
      confirmed: true,
      art: "thali",
      theme: "marigold",
      name: { gu: "ભોજન સમારંભ", en: "Bhojan Samarambh" },
      date: "2027-02-21", // રવિવાર
      startTime: "11:00", // બપોરે 11:00 કલાકે
      endTime: null,
      venueId: null,
      host: { gu: "અ.સૌ. સરોજબેન રમેશભાઈ", en: "A.Sau. Sarojben Rameshbhai" },
      description: {
        gu: "પરંપરાગત ગુજરાતી ભોજન — આપ સૌ પ્રેમપૂર્વક ભોજન લેવા પધારશો.",
        en: "A traditional Gujarati feast, served with warmth — please dine with us.",
      },
      dressCode: null,
    },
    {
      id: "hast-melap",
      enabled: true,
      confirmed: true,
      art: "hastmelap",
      theme: "sacred",
      name: { gu: "હસ્ત મેળાપ", en: "Hast Melap" },
      date: "2027-02-22", // સોમવાર
      startTime: "11:00", // બપોરે 11:00 કલાકે
      endTime: null,
      venueId: null,
      host: { gu: "અ.સૌ. વિલાસબેન મુકેશભાઈ", en: "A.Sau. Vilasben Mukeshbhai" },
      description: {
        gu: "કન્યાનો હાથ વરના હાથમાં સોંપાય છે — બે જીવન એક બનવાની પવિત્ર ક્ષણ.",
        en: "The bride's hand is placed in the groom's — the sacred moment two lives become one.",
      },
      dressCode: null,
    },
    {
      id: "jaan",
      enabled: true,
      confirmed: true,
      art: "baraat",
      theme: "royal",
      name: { gu: "જાન પ્રસ્થાન", en: "Jaan Prasthan" },
      date: "2027-02-22", // સોમવાર
      startTime: "05:00", // વહેલી સવારે 5:00 કલાકે
      endTime: null,
      venueId: null,
      host: { gu: "અ.સૌ. દિવ્યાબેન હરસુખભાઈ", en: "A.Sau. Divyaben Harsukhbhai" },
      description: {
        gu: "જાન વહેલી સવારે નાજાપુર મુકામે જશે.",
        en: "The wedding procession (jaan) will set out for Najapur early in the morning.",
      },
      dressCode: null,
    },
  ],

  /* ------------------------------------------------------------------------
   * Our love story — keep or replace. Leave `date` empty to hide it.
   * --------------------------------------------------------------------- */
  story: {
    milestones: [
      {
        id: "first-meet",
        title: { en: "First Meeting", gu: "પ્રથમ મુલાકાત" },
        date: "",
        text: { en: "[Share how you first met]", gu: "[આપની પ્રથમ મુલાકાતની વાત અહીં લખો]" },
        photo: "/assets/gallery/placeholder-story-1.svg",
      },
      {
        id: "friendship",
        title: { en: "Friendship", gu: "મિત્રતા" },
        date: "",
        text: { en: "[A memory from your friendship]", gu: "[મિત્રતાની કોઈ યાદ અહીં લખો]" },
        photo: "/assets/gallery/placeholder-story-2.svg",
      },
      {
        id: "engagement",
        title: { en: "Engagement", gu: "સગાઈ" },
        date: "",
        text: { en: "[Your engagement story]", gu: "[સગાઈની વાત અહીં લખો]" },
        photo: "/assets/gallery/placeholder-story-3.svg",
      },
      {
        id: "forever",
        title: { en: "A New Journey", gu: "નવી સફર" },
        date: "",
        text: {
          en: "And now, with your blessings, we begin forever.",
          gu: "અને હવે, આપના આશીર્વાદ સાથે, અમે આજીવન સફરની શરૂઆત કરીએ છીએ.",
        },
        photo: "/assets/gallery/placeholder-story-4.svg",
      },
    ],
  },

  /* ------------------------------------------------------------------------
   * Gallery — "યાદગાર પળો": exactly six photographs (extra entries are
   * ignored). Replace src with your own photos (WebP, ~1400px on the long
   * side); width/height are the file's pixel size and keep the page from
   * jumping while photos load. Each photo fills a fixed slot; `focus`
   * (CSS object-position, default "50% 50%") picks the part that stays in
   * view when the slot's shape differs from the photo's.
   *
   *   Slot   Laptop / desktop (3 columns)      Mobile & tablet (2 × 3)
   *   1      left column, top                  row 1, left
   *   2      right column, top                 row 1, right
   *   3      left column, bottom               row 2, left
   *   4      right column, bottom              row 2, right
   *   5      centre column, tall top           row 3, left
   *   6      centre column, short bottom       row 3, right
   * --------------------------------------------------------------------- */
  gallery: {
    images: [
      { src: "/assets/gallery/hastmelap.webp", width: 796, height: 524, alt: { en: "Hands joined in hastmelap, adorned with mehndi", gu: "મહેંદી રંગ્યા હાથનો હસ્તમેળાપ" } },
      { src: "/assets/gallery/bells.webp", width: 796, height: 524, alt: { en: "Golden temple bells", gu: "સોનેરી મંદિરના ઘંટ" } },
      { src: "/assets/gallery/diyas.webp", width: 796, height: 464, alt: { en: "Diyas floating among rose petals in a brass urli", gu: "ગુલાબની પાંખડીઓ વચ્ચે પ્રગટેલા દીવા" } },
      { src: "/assets/gallery/peacock.webp", width: 796, height: 464, alt: { en: "Peacock feather on an embroidered safa", gu: "ભરતકામવાળા સાફા પર મોરપીંછ" } },
      { src: "/assets/gallery/couple.webp", width: 734, height: 622, focus: "50% 22%", alt: { en: "The bride and groom", gu: "વર અને કન્યા" } },
      { src: "/assets/gallery/mandap.webp", width: 796, height: 524, focus: "50% 58%", alt: { en: "The wedding mandap decked with flowers", gu: "ફૂલોથી શણગારેલો લગ્નમંડપ" } },
    ],
  },

  /* ------------------------------------------------------------------------
   * RSVP & wishes — sent through WhatsApp (nothing is stored on a server)
   * --------------------------------------------------------------------- */
  rsvp: {
    enabled: true,
    // The WhatsApp number that receives replies, digits only, e.g.
    // "919876543210" (a 10-digit Indian mobile number also works).
    // Leave "" to use the first phone number under "શુભ સ્થળ" (venues.home).
    whatsappNumber: "",
    deadline: "2027-02-08", // SAMPLE — leave "" to hide "Kindly respond by …"
    maxGuests: 10,
    // Optional external form (Google Forms etc.). When set, an extra
    // "Open RSVP form" link is shown.
    externalFormUrl: null,
  },
  // Blessings are sent from the RSVP section's "આશીર્વાદ" tab.
  wishes: {
    enabled: true,
    // "" sends blessings to the RSVP number above
    whatsappNumber: "",
  },

  /* ------------------------------------------------------------------------
   * The kankotri's name pages (મોસાળ પક્ષ, દર્શનાભિલાષી, લી. સ્નેહાધિન),
   * shown in the "સ્નેહભર્યું નિમંત્રણ" section — names live in ./relatives.js
   * --------------------------------------------------------------------- */
  invitees: relatives,

  /* ------------------------------------------------------------------------
   * Closing
   * --------------------------------------------------------------------- */
  closing: {
    message: {
      gu: "આપની ઉપસ્થિતિ અને આશીર્વાદ અમારા જીવનના આ મંગલ પ્રસંગને વધુ યાદગાર બનાવશે.",
      en: "Your presence and blessings will make this auspicious occasion of our lives even more memorable.",
    },
    familyMessage: {
      en: "With love, from both our families",
      gu: "બંને પરિવાર તરફથી સ્નેહપૂર્વક",
    },
  },

  /* ------------------------------------------------------------------------
   * Sharing & SEO (also used to build index.html at build time)
   * --------------------------------------------------------------------- */
  share: {
    // Public URL where the site will be hosted (used for og:url / share).
    siteUrl: "", // e.g. "https://maulik-weds-radhika.netlify.app"
    title: "Maulik & Radhika · Wedding Invitation",
    description:
      "You are warmly invited to celebrate the wedding of Maulik & Radhika · 22 February 2027",
    shareText: {
      en: "You're invited! Open our wedding invitation 💐",
      gu: "આપને સહપરિવાર આમંત્રણ! અમારી લગ્ન કંકોત્રી ખોલો 💐",
    },
    image: "/og-image.jpg",
  },
};

export default weddingConfig;
