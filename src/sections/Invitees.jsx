import { useRef } from "react";
import { useApp } from "../context/AppContext.jsx";
import { useReveal } from "../animations/useReveal.js";
import SectionHeading from "../components/SectionHeading.jsx";
import { Corner } from "../components/Ornaments.jsx";
import { Marigold } from "../components/art/primitives.jsx";

const GU_DIGITS = "૦૧૨૩૪૫૬૭૮૯";
/** A family group's number as the kankotri prints it: "૧." in Gujarati, "1." in English. */
const groupNo = (no, lang) => `${lang === "gu" ? String(no).replace(/\d/g, (d) => GU_DIGITS[d]) : no}.`;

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

/**
 * Scene 15 — "સ્નેહભર્યું નિમંત્રણ": the kankotri's name pages, from
 * src/config/relatives.js: મોસાળ પક્ષ, દર્શનાભિલાષી and the four families of
 * લી. સ્નેહાધિન, each name in its exact order and group.
 */
export default function Invitees() {
  const { config, t, tx, lang } = useApp();
  const ref = useRef(null);
  useReveal(ref, [lang]);
  if (!config.invitees?.length) return null;

  return (
    <section ref={ref} id="invitees" className="section invitees" aria-labelledby="invitees-title">
      <SectionHeading id="invitees-title" title={t("sections.invitees")} light />
      <div className="invitees__list">
        {config.invitees.map((g) => (
          <article key={g.id} className={`invitee-card invitee-card--${g.id}`} aria-labelledby={`invitees-${g.id}`} data-reveal="up">
            <Corner pos="tl" size={40} />
            <Corner pos="tr" size={40} />
            <Corner pos="bl" size={40} />
            <Corner pos="br" size={40} />
            <svg className="invitee-card__flower" viewBox="-12 -12 24 24" aria-hidden="true">
              <Marigold r={10} />
            </svg>
            <h3 id={`invitees-${g.id}`} className="invitee-card__title">
              <span aria-hidden="true">❖ </span>
              {tx(g.title)}
              <span aria-hidden="true"> ❖</span>
            </h3>
            <span className="invitee-card__rule" aria-hidden="true" />

            {g.names && <NameList names={g.names} tx={tx} className={g.names.length > 8 ? "invitee-names--columns" : ""} />}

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
          </article>
        ))}
      </div>
    </section>
  );
}
