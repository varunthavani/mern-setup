import { memo, useRef } from "react";
import { useApp } from "../context/AppContext.jsx";
import { useReveal } from "../animations/useReveal.js";
import { useInView } from "../hooks/useInView.js";

const GU_DIGITS = "૦૧૨૩૪૫૬૭૮૯";
/** A family group's number as the kankotri prints it: "૧" in Gujarati, "1" in English. */
const groupNo = (no, lang) => (lang === "gu" ? String(no).replace(/\d/g, (d) => GU_DIGITS[d]) : String(no));

const A = "/assets/invitees/";
const BELL = "/assets/blessings/";

/* --------------------------------------------------------------------------
   Ornaments (inline SVG: crisp at any size, no extra requests)
   -------------------------------------------------------------------------- */

/**
 * The faint gold mandala in the green's corners, drawn once as a data URI and
 * used as a CSS background (invitees.css: --nim-mandala).
 */
const MANDALA = (() => {
  const g = "%23D9AF55"; // encoded #D9AF55
  const ring = (n, r, rx, ry, extra = "") =>
    Array.from({ length: n }, (_, i) => `<ellipse cx='0' cy='${-r}' rx='${rx}' ry='${ry}' transform='rotate(${(360 / n) * i})' ${extra}/>`).join("");
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='-200 -200 400 400'><g fill='none' stroke='${g}' stroke-width='1.4'>` +
    `<circle r='196'/><circle r='186' stroke-dasharray='2 6'/>` +
    ring(32, 166, 9, 22) +
    `<circle r='142'/>` +
    ring(24, 122, 11, 22) +
    `<circle r='98' stroke-dasharray='1 5'/>` +
    ring(16, 76, 10, 20) +
    `<circle r='54'/>` +
    ring(8, 34, 9, 18) +
    `<circle r='14'/><circle r='5' fill='${g}'/>` +
    `</g></svg>`;
  return `url("data:image/svg+xml,${svg.replace(/"/g, "'").replace(/</g, "%3C").replace(/>/g, "%3E")}")`;
})();

/** A small five-petal gold lotus, flanking each heading label. */
const Lotus = memo(function Lotus({ className = "" }) {
  return (
    <svg className={`nim-lotus ${className}`} viewBox="0 0 48 32" aria-hidden="true" focusable="false">
      <g fill="url(#nim-gold)" stroke="#8a6420" strokeWidth="0.6" strokeLinejoin="round">
        <path d="M24 3c4 5 5 11 0 22c-5-11-4-17 0-22z" />
        <path d="M23 25c-6-4-10-10-9-17c5 2 9 8 9 17z" />
        <path d="M25 25c6-4 10-10 9-17c-5 2-9 8-9 17z" />
        <path d="M22 26c-7-1-14-5-17-11c6 0 13 4 17 11z" />
        <path d="M26 26c7-1 14-5 17-11c-6 0-13 4-17 11z" />
        <path d="M10 28c8-3 20-3 28 0c-8 2-20 2-28 0z" />
      </g>
    </svg>
  );
});

/** A curling filigree for each corner of a parchment panel (drawn top-left). */
const PanelCorner = memo(function PanelCorner({ pos }) {
  return (
    <svg className={`nim-corner nim-corner--${pos}`} viewBox="0 0 60 60" aria-hidden="true" focusable="false">
      <g fill="none" stroke="#B98A34" strokeWidth="1.6" strokeLinecap="round">
        <path d="M6 54C6 26 26 6 54 6" opacity="0.55" />
        <path d="M12 40c0-14 12-26 26-26" />
        <path d="M38 14c-6 0-9 5-6 9c3 3 8 0 6-4" />
        <path d="M14 40c0 6 5 9 9 6c3-3 0-8-4-6" />
      </g>
      <g fill="url(#nim-gold)" stroke="#8a6420" strokeWidth="0.5">
        <path d="M13 13c6-2 11 1 12 6c-5 1-10-1-12-6z" />
        <path d="M13 13c-2 6 1 11 6 12c1-5-1-10-6-12z" />
        <path d="M13 13c4-6 10-7 14-4c-4 3-9 5-14 4z" opacity="0.8" />
        <path d="M13 13c-6 4-7 10-4 14c3-4 5-9 4-14z" opacity="0.8" />
        <circle cx="13" cy="13" r="2.6" />
        <circle cx="47" cy="10" r="1.6" />
        <circle cx="10" cy="47" r="1.6" />
      </g>
    </svg>
  );
});

/** A thin gold rule ending in a small diamond, pointing towards the centre. */
const Rule = ({ side, className = "" }) => (
  <span className={`nim-rule nim-rule--${side} ${className}`} aria-hidden="true">
    <i />
  </span>
);

/** A traditional hanging bell on its chain; `len` is the chain's length factor. */
const Bell = ({ side, n }) => (
  <span className={`nim-bell nim-bell--${side} nim-bell--${n}`} aria-hidden="true">
    <span className="nim-bell__chain" />
    <img src={`${BELL}bell-sm.webp`} width="148" height="300" alt="" loading="lazy" decoding="async" draggable="false" />
  </span>
);

/** The gradient the SVG ornaments are painted with. */
const GoldDefs = () => (
  <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="nim-gold" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#F6DE98" />
        <stop offset="0.5" stopColor="#D9AF55" />
        <stop offset="1" stopColor="#A87A2C" />
      </linearGradient>
    </defs>
  </svg>
);

/* --------------------------------------------------------------------------
   Content
   -------------------------------------------------------------------------- */

/** One numbered list of names, in the kankotri's order. */
function NameList({ names, tx, className = "" }) {
  return (
    <ol className={`invitee-names ${className}`}>
      {names.map((name, i) => (
        <li key={i}>
          <span className="invitee-names__no" aria-hidden="true">
            {i + 1}
          </span>
          <span className="invitee-names__name">{tx(name)}</span>
        </li>
      ))}
    </ol>
  );
}

/** A parchment panel's heading: rules · lotus · maroon label · lotus · rules. */
function PanelTitle({ id, children }) {
  return (
    <div className="invitee-card__head">
      <Rule side="l" />
      <Lotus />
      <h3 id={id} className="invitee-card__title">
        <span className="invitee-card__label">{children}</span>
      </h3>
      <Lotus />
      <Rule side="r" />
    </div>
  );
}

/**
 * Scene 15 — "સ્નેહભર્યું નિમંત્રણ": the kankotri's name pages, from
 * src/config/relatives.js: મોસાળ પક્ષ, દર્શનાભિલાષી and the four families of
 * લી. સ્નેહાધિન, each name in its exact order and group.
 *
 * Laid out as the approved artwork: forest green with faint gold mandalas and
 * hanging bells, the gold title under a peacock feather, and three ivory
 * parchment panels with gold double borders, filigree corners and maroon
 * heading labels. All text is live, bilingual HTML; layout lives in
 * invitees.css.
 */
export default function Invitees() {
  const { config, t, tx, lang } = useApp();
  const ref = useRef(null);
  useReveal(ref, [lang]);
  // the bells sway only while the section is on screen
  const live = useInView(ref, { rootMargin: "0px" });
  if (!config.invitees?.length) return null;

  return (
    <section
      ref={ref}
      id="invitees"
      className={`section invitees${live ? " is-live" : ""}`}
      aria-labelledby="invitees-title"
      style={{ "--nim-mandala": MANDALA }}
    >
      <GoldDefs />
      <div className="nim-bg" aria-hidden="true">
        <span className="nim-mandala nim-mandala--tl" />
        <span className="nim-mandala nim-mandala--tr" />
        <span className="nim-mandala nim-mandala--ml" />
        <span className="nim-mandala nim-mandala--mr" />
        <span className="nim-mandala nim-mandala--bl" />
        <span className="nim-mandala nim-mandala--br" />
      </div>
      <div className="nim-bells" aria-hidden="true">
        <Bell side="l" n="1" />
        <Bell side="l" n="2" />
        <Bell side="r" n="1" />
        <Bell side="r" n="2" />
      </div>

      <header className="nim-head">
        <div className="nim-head__row">
          <Rule side="l" className="nim-rule--long" />
          <div className="nim-head__title-wrap">
            <img
              className="nim-head__feather"
              src={`${A}feather.webp`}
              srcSet={`${A}feather-sm.webp 180w, ${A}feather.webp 273w`}
              sizes="(max-width: 600px) 90px, 150px"
              width="273"
              height="113"
              alt=""
              aria-hidden="true"
              loading="lazy"
              decoding="async"
              draggable="false"
              data-reveal="left"
              data-delay="0.2"
            />
            <h2 id="invitees-title" className="nim-head__title" data-reveal="fade">
              {t("sections.invitees")}
            </h2>
          </div>
          <Rule side="r" className="nim-rule--long" />
        </div>
        <div className="nim-head__under" aria-hidden="true" data-reveal="scale" data-delay="0.3">
          <Rule side="l" />
          <img src={`${A}lotus-sm.webp`} width="150" height="59" alt="" loading="lazy" decoding="async" draggable="false" />
          <Rule side="r" />
        </div>
      </header>

      <div className="invitees__list">
        {config.invitees.map((g) => (
          <article key={g.id} className={`invitee-card invitee-card--${g.id}`} aria-labelledby={`invitees-${g.id}`} data-reveal="up">
            <PanelCorner pos="tl" />
            <PanelCorner pos="tr" />
            <PanelCorner pos="bl" />
            <PanelCorner pos="br" />
            <PanelTitle id={`invitees-${g.id}`}>{tx(g.title)}</PanelTitle>

            {g.names && <NameList names={g.names} tx={tx} className={g.names.length > 8 ? "invitee-names--long" : "invitee-names--short"} />}

            {g.groups && (
              <div className="invitee-families">
                {g.groups.map((fam) => (
                  <section key={fam.no} className="invitee-family" aria-label={`${tx(g.title)} ${fam.no}`}>
                    <span className="invitee-family__no">{groupNo(fam.no, lang)}</span>
                    <ul className="invitee-family__names">
                      {fam.names.map((name, i) => (
                        <li key={i}>{tx(name)}</li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
            )}

            {g.footer && <p className="invitee-card__footer">{tx(g.footer)}</p>}
            {(g.id === "snehadhin" || g.id === "darshanabhilashi") && (
              <img className="invitee-card__crest" src={`${A}lotus-sm.webp`} width="150" height="59" alt="" aria-hidden="true" loading="lazy" decoding="async" draggable="false" />
            )}
          </article>
        ))}
      </div>

      <div className="nim-foot" aria-hidden="true" data-reveal="fade">
        <Rule side="l" />
        <img src={`${A}lotus.webp`} srcSet={`${A}lotus-sm.webp 150w, ${A}lotus.webp 222w`} sizes="120px" width="222" height="87" alt="" loading="lazy" decoding="async" draggable="false" />
        <Rule side="r" />
      </div>
    </section>
  );
}
