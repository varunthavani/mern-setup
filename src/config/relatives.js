/**
 * ============================================================================
 *  RELATIVES — the kankotri's name pages, shown in the "સ્નેહભર્યું નિમંત્રણ"
 *  (Invitees) section.
 * ============================================================================
 *
 *  Copied from the family's kankotri text, in its exact order. The Gujarati is
 *  the source of truth: every name, prefix (શ્રી, સ્વ.) and spelling is kept as
 *  supplied, including spellings that differ between lists (e.g. હિરાભાઈ /
 *  હીરાભાઈ, જેન્તીભાઈ / જયંતિભાઈ). The English is a transliteration of it.
 *
 *  Honorifics in English: શ્રી → "Shri", સ્વ. → "Late".
 *
 *  A group is either
 *    { id, title, names: [ { gu, en }, … ] }          one numbered list
 *    { id, title, groups: [ { no, names }, … ] }      separately numbered families
 *  and may carry a closing `footer` line.
 * ============================================================================
 */

/** "Gujarati name" + "English name" → { gu, en } */
const n = (gu, en) => ({ gu, en });

const relatives = [
  {
    id: "mosal",
    title: { gu: "મોસાળ પક્ષ", en: "Maternal Family (Mosal Paksh)" },
    names: [
      n("સ્વ. ચંદુભાઈ નાનજીભાઈ ગોહિલ", "Late Chandubhai Nanjibhai Gohil"),
      n("શ્રી જીગ્નેશભાઈ ચંદુભાઈ ગોહિલ", "Shri Jigneshbhai Chandubhai Gohil"),
      n("શ્રી મધુભાઈ શંભુભાઈ ગોહિલ", "Shri Madhubhai Shambhubhai Gohil"),
      n("શ્રી ધાર્મિકભાઈ મધુભાઈ ગોહિલ", "Shri Dharmikbhai Madhubhai Gohil"),
    ],
  },
  {
    id: "darshanabhilashi",
    title: { gu: "દર્શનાભિલાષી", en: "Eagerly Awaiting Your Presence" },
    names: [
      n("શ્રી રમેશભાઈ ઉકાભાઈ પાથર", "Shri Rameshbhai Ukabhai Pathar"),
      n("શ્રી મનસુખભાઈ ટીડાભાઈ પાથર", "Shri Mansukhbhai Tidabhai Pathar"),
      n("શ્રી નરેશભાઈ ટીડાભાઈ પાથર", "Shri Nareshbhai Tidabhai Pathar"),
      n("શ્રી સાવનભાઈ જાદવભાઈ પાથર", "Shri Savanbhai Jadavbhai Pathar"),
      n("શ્રી અક્ષયભાઈ હરસુખભાઈ પાથર", "Shri Akshaybhai Harsukhbhai Pathar"),
      n("શ્રી રાજદિપ રમેશભાઈ પાથર", "Shri Rajdip Rameshbhai Pathar"),
      n("શ્રી વૈભવ રમેશભાઈ પાથર", "Shri Vaibhav Rameshbhai Pathar"),
      n("શ્રી નિર્મલભાઈ મનસુખભાઈ પાથર", "Shri Nirmalbhai Mansukhbhai Pathar"),
      n("શ્રી શુભમ મનસુખભાઈ પાથર", "Shri Shubham Mansukhbhai Pathar"),
      n("શ્રી વિપુલભાઈ જીવરાજભાઈ પાથર", "Shri Vipulbhai Jivrajbhai Pathar"),
      n("શ્રી આદિત્યભાઈ પરબતભાઈ પાથર", "Shri Adityabhai Parbatbhai Pathar"),
      n("શ્રી હિતેશભાઈ હંસરાજભાઈ પાથર", "Shri Hiteshbhai Hansrajbhai Pathar"),
      n("શ્રી દિપકભાઈ કુલાભાઈ પાથર", "Shri Dipakbhai Kulabhai Pathar"),
      n("શ્રી કેતનભાઈ કુલાભાઈ પાથર", "Shri Ketanbhai Kulabhai Pathar"),
      n("શ્રી કિશનભાઈ રાજેશભાઈ પાથર", "Shri Kishanbhai Rajeshbhai Pathar"),
      // 16–18 are listed without "શ્રી" in the kankotri: kept that way
      n("હેતાશ નરેશભાઈ પાથર", "Hetash Nareshbhai Pathar"),
      n("ક્રિશિવ સાવનભાઈ પાથર", "Krishiv Savanbhai Pathar"),
      n("નિત્યમ કિશનભાઈ પાથર", "Nityam Kishanbhai Pathar"),
      n("શ્રી હિરેનભાઈ કાળુભાઈ પાથર", "Shri Hirenbhai Kalubhai Pathar"),
      n("શ્રી ધર્મેશભાઈ કાળુભાઈ પાથર", "Shri Dharmeshbhai Kalubhai Pathar"),
      n("શ્રી પરિમલભાઈ પરશોતમભાઈ પાથર", "Shri Parimalbhai Parshotambhai Pathar"),
      n("શ્રી અનિલભાઈ ધીરુભાઈ પાથર", "Shri Anilbhai Dhirubhai Pathar"),
      n("શ્રી હિતેનભાઈ જેન્તીભાઈ પાથર", "Shri Hitenbhai Jentibhai Pathar"),
      n("શ્રી કૃણાલભાઈ જયસુખભાઈ પાથર", "Shri Krunalbhai Jaysukhbhai Pathar"),
      n("શ્રી વંશ કિશોરભાઈ પાથર", "Shri Vansh Kishorbhai Pathar"),
      n("શ્રી ક્રીશ અનિલભાઈ પાથર", "Shri Krish Anilbhai Pathar"),
    ],
  },
  {
    id: "snehadhin",
    title: { gu: "લી. સ્નેહાધિન", en: "Yours Affectionately" },
    groups: [
      {
        no: 1,
        names: [
          n("સ્વ. હિરાભાઈ માધાભાઈ પાથર", "Late Hirabhai Madhabhai Pathar"),
          n("સ્વ. મોહનભાઈ માધાભાઈ પાથર", "Late Mohanbhai Madhabhai Pathar"),
          n("સ્વ. ભુરાભાઈ માધાભાઈ પાથર", "Late Bhurabhai Madhabhai Pathar"),
          n("શ્રી મનજીભાઈ માધાભાઈ પાથર", "Shri Manjibhai Madhabhai Pathar"),
          n("શ્રી લક્ષ્મણભાઈ હિરાભાઈ પાથર", "Shri Laxmanbhai Hirabhai Pathar"),
        ],
      },
      {
        no: 2,
        names: [
          n("શ્રી ઉકાભાઈ હિરાભાઈ પાથર", "Shri Ukabhai Hirabhai Pathar"),
          n("શ્રી ટીડાભાઈ હિરાભાઈ પાથર", "Shri Tidabhai Hirabhai Pathar"),
          n("શ્રી જાદવભાઈ હિરાભાઈ પાથર", "Shri Jadavbhai Hirabhai Pathar"),
          n("શ્રી હરસુખભાઈ લક્ષ્મણભાઈ પાથર", "Shri Harsukhbhai Laxmanbhai Pathar"),
          n("શ્રી મુકેશભાઈ ઉકાભાઈ પાથર", "Shri Mukeshbhai Ukabhai Pathar"),
          n("શ્રી જીવરાજભાઈ મોહનભાઈ પાથર", "Shri Jivrajbhai Mohanbhai Pathar"),
        ],
      },
      {
        no: 3,
        names: [
          n("શ્રી હંસરાજભાઈ મોહનભાઈ પાથર", "Shri Hansrajbhai Mohanbhai Pathar"),
          n("શ્રી પરબતભાઈ મોહનભાઈ પાથર", "Shri Parbatbhai Mohanbhai Pathar"),
          n("સ્વ. ભીખાભાઈ ભુરાભાઈ પાથર", "Late Bhikhabhai Bhurabhai Pathar"),
          n("શ્રી કુલાભાઈ ભુરાભાઈ પાથર", "Shri Kulabhai Bhurabhai Pathar"),
          n("શ્રી રાજેશભાઈ ભુરાભાઈ પાથર", "Shri Rajeshbhai Bhurabhai Pathar"),
          n("શ્રી કાળુભાઈ ભુરાભાઈ પાથર", "Shri Kalubhai Bhurabhai Pathar"),
        ],
      },
      {
        no: 4,
        names: [
          n("શ્રી પરશોતમભાઈ ભુરાભાઈ પાથર", "Shri Parshotambhai Bhurabhai Pathar"),
          n("શ્રી કિશોરભાઈ ભુરાભાઈ પાથર", "Shri Kishorbhai Bhurabhai Pathar"),
          n("સ્વ. ધીરુભાઈ મનજીભાઈ પાથર", "Late Dhirubhai Manjibhai Pathar"),
          n("શ્રી જયસુખભાઈ મનજીભાઈ પાથર", "Shri Jaysukhbhai Manjibhai Pathar"),
          n("શ્રી જયંતિભાઈ મનજીભાઈ પાથર", "Shri Jayantibhai Manjibhai Pathar"),
        ],
      },
    ],
    footer: {
      gu: "શ્રી ઉકાભાઈ તથા લીલાબાના જય શ્રી કૃષ્ણ...",
      en: "Jai Shri Krishna from Shri Ukabhai and Lilaba...",
    },
  },
];

export default relatives;
