import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Check, ExternalLink, MapPin, Minus, Plus } from "lucide-react";
import { useApp } from "../context/AppContext.jsx";
import { useReveal } from "../animations/useReveal.js";
import { useInView } from "../hooks/useInView.js";
import translations from "../config/translations.js";
import { confirmedCeremonies, coupleNames, pick, replyNumber } from "../utils/content.js";
import { mapsDirectionsUrl, whatsappUrl } from "../utils/links.js";
import { guestName } from "../utils/guest.js";
import { formatDate, zonedToDate } from "../utils/time.js";

const C = "/assets/countdown/";

export const WhatsAppIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="currentColor">
    <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.3-.4.8-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1 2.7c.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2l-.7-.3Z" />
  </svg>
);

/** Scrolled gold flourish either side of the title (mirrored on the right). */
function Flourish({ flip }) {
  return (
    <svg className={`rsv-head__flourish${flip ? " is-flip" : ""}`} viewBox="0 0 120 24" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
        <path d="M4 12 H78" />
        <path d="M78 12 c6 -9 18 -10 22 -2 c3 6 -4 10 -9 6 c-3 -3 0 -7 4 -5" />
        <path d="M60 12 c4 5 10 6 14 3" />
      </g>
      <circle cx="4" cy="12" r="2.4" fill="currentColor" />
      <path d="M108 12 l5 -4.5 5 4.5 -5 4.5z" fill="currentColor" />
    </svg>
  );
}

/** Thin gold rule with a central diamond. */
function DiamondRule() {
  return (
    <svg className="rsv-head__rule" viewBox="0 0 240 14" aria-hidden="true">
      <g fill="currentColor">
        <path d="M6 7 H104 M136 7 H234" stroke="currentColor" strokeWidth="1.2" />
        <circle cx="4" cy="7" r="2" />
        <circle cx="236" cy="7" r="2" />
        <path d="M120 0.5 l6.5 6.5 -6.5 6.5 -6.5 -6.5z" />
        <path d="M110 7 l-4 -3.2 -4 3.2 4 3.2z M130 7 l4 -3.2 4 3.2 -4 3.2z" />
      </g>
    </svg>
  );
}

/** Petals that drift down over the card once, when a reply has been sent. */
const PETALS = Array.from({ length: 14 }, (_, i) => ({
  x: 6 + ((i * 37) % 88),
  cell: i % 12,
  d: ((i * 0.23) % 1.4).toFixed(2),
  dur: (3.2 + ((i * 0.41) % 1.6)).toFixed(2),
  r: (i % 2 ? 1 : -1) * (120 + ((i * 47) % 200)),
  dx: (i % 3) * 14 - 14,
}));

/**
 * The thank-you that replaces a form once WhatsApp has opened: a diya lights
 * up, petals drift down, and the guest is reminded to tap Send in WhatsApp.
 */
function Thanks({ title, children, onBack, backLabel, reducedMotion, t }) {
  const ref = useRef(null);
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);
  return (
    <div className="rsv-thanks" role="status">
      {!reducedMotion && (
        <div className="rsv-thanks__petals" aria-hidden="true">
          {PETALS.map((p, i) => (
            <span key={i} style={{ left: `${p.x}%`, "--cell": p.cell, "--d": `${p.d}s`, "--dur": `${p.dur}s`, "--r": `${p.r}deg`, "--dx": `${p.dx}px` }} />
          ))}
        </div>
      )}
      <div className="rsv-diya" aria-hidden="true">
        <span className="rsv-diya__glow" />
        <img className="rsv-diya__flame" src={`${C}diya-flame-c.webp`} width="67" height="152" alt="" decoding="async" />
        <img className="rsv-diya__lamp" src={`${C}diya.webp`} width="240" height="349" alt="" decoding="async" />
      </div>
      <h3 ref={ref} className="rsv-thanks__title" tabIndex={-1}>
        {title}
      </h3>
      <p className="rsv-thanks__note">{t("pressSend")}</p>
      {children}
      <button type="button" className="rsv-link" onClick={onBack}>
        {backLabel}
      </button>
    </div>
  );
}

/**
 * "હાજરી અને આશીર્વાદ": the guest's reply and their blessings for the couple,
 * each prepared as a WhatsApp message to the family (nothing is stored on a
 * server). A personal link (?to=…) fills in the guest's name.
 */
export default function Rsvp() {
  const { config, t, tx, lang, reducedMotion } = useApp();
  const ref = useRef(null);
  useReveal(ref);
  const live = useInView(ref, { rootMargin: "80px" });
  const uid = useId();
  const { rsvp, wedding } = config;
  const events = useMemo(() => confirmedCeremonies(config), [config]);
  const venue = config.venues[wedding.mainVenueId];
  const max = rsvp.maxGuests || 10;
  const blessingsOn = config.wishes?.enabled !== false;

  const [tab, setTab] = useState("rsvp");
  const [name, setName] = useState(guestName);
  const [answer, setAnswer] = useState("yes");
  const [count, setCount] = useState(1);
  const [picked, setPicked] = useState(() => new Set());
  const [msg, setMsg] = useState("");
  const [blessing, setBlessing] = useState("");
  const [error, setError] = useState(null); // { field, text }
  const [sent, setSent] = useState({ rsvp: false, blessing: false });

  const names = coupleNames(config, lang);
  const ideas = pick(translations.blessingIdeas, lang) || [];
  const deadline = rsvp.deadline ? formatDate(zonedToDate(rsvp.deadline, "12:00", wedding.timezone), lang, wedding.timezone) : null;

  const toggle = (id) =>
    setPicked((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const openWhatsApp = (kind, text) => window.open(whatsappUrl(replyNumber(config, kind), text), "_blank", "noopener");

  const sendRsvp = (e) => {
    e.preventDefault();
    if (!name.trim()) return setError({ field: "name", text: t("nameRequired") });
    setError(null);
    const chosen = events.filter((c) => picked.has(c.id)).map((c) => `• ${tx(c.name)}`);
    const lines = [
      `🙏 ${t("sections.rsvp")} — ${names}`,
      "",
      `${t("guestName")}: ${name.trim()}`,
      `${t("attending")} ${t(answer)}`,
      answer !== "no" ? `${t("guestCount")}: ${count}` : null,
      answer !== "no" && chosen.length ? `${t("whichCeremonies")}\n${chosen.join("\n")}` : null,
      msg.trim() ? `\n${msg.trim()}` : null,
    ].filter((x) => x !== null);
    openWhatsApp("rsvp", lines.join("\n"));
    setSent((s) => ({ ...s, rsvp: true }));
  };

  const sendBlessing = (e) => {
    e.preventDefault();
    if (!blessing.trim()) return setError({ field: "blessing", text: t("blessingRequired") });
    setError(null);
    const body = `🌸 ${t("tabBlessing")} — ${names}\n\n${blessing.trim()}${name.trim() ? `\n\n— ${name.trim()}` : ""}`;
    openWhatsApp("wishes", body);
    setSent((s) => ({ ...s, blessing: true }));
  };

  const switchTab = (k) => {
    setTab(k);
    setError(null);
  };
  const onTabKey = (e) => {
    if (!blessingsOn || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    const next = tab === "rsvp" ? "blessing" : "rsvp";
    switchTab(next);
    document.getElementById(`${uid}-tab-${next}`)?.focus();
  };

  const nameField = (
    <label className="rsv-field">
      <span className="rsv-field__label">{t("guestName")}</span>
      <input
        className="rsv-input"
        type="text"
        value={name}
        maxLength={60}
        onChange={(e) => setName(e.target.value)}
        autoComplete="name"
        aria-invalid={error?.field === "name" || undefined}
        aria-describedby={error?.field === "name" ? `${uid}-err` : undefined}
      />
    </label>
  );
  const errorLine = (field) =>
    error?.field === field && (
      <p id={`${uid}-err`} className="rsv-error" role="alert">
        {error.text}
      </p>
    );
  const sendButton = (label) => (
    <button type="submit" className="rsv-send">
      <WhatsAppIcon />
      <span>{label}</span>
    </button>
  );

  return (
    <section ref={ref} id="rsvp" className={`rsv paper${live ? " is-live" : ""}`} aria-labelledby="rsvp-title">
      <div className="rsv-bg" aria-hidden="true">
        <img className="rsv-bg__palace" src="/assets/family/palace-sm.webp" width="480" height="154" alt="" loading="lazy" decoding="async" />
        <img className="rsv-bg__palace is-flip" src="/assets/family/palace-sm.webp" width="480" height="154" alt="" loading="lazy" decoding="async" />
      </div>

      <header className="rsv-head">
        <img
          className="rsv-head__feather"
          src="/assets/venue/feather-sm.webp"
          width="180"
          height="75"
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          draggable="false"
          data-reveal="fade"
        />
        <div className="rsv-head__row" data-reveal="fade" data-delay="0.1">
          <Flourish />
          <h2 id="rsvp-title" className="rsv-head__title">
            {t("sections.rsvp")}
          </h2>
          <Flourish flip />
        </div>
        <DiamondRule />
        <p className="rsv-head__sub" data-reveal="fade" data-delay="0.2">
          {t("sections.rsvpSub")}
        </p>
      </header>

      <div className="rsv-card" data-reveal="up" data-delay="0.15">
        {blessingsOn && (
          <div className="rsv-tabs" role="tablist" aria-label={t("sections.rsvp")}>
            {[
              ["rsvp", t("tabRsvp")],
              ["blessing", t("tabBlessing")],
            ].map(([k, label]) => (
              <button
                key={k}
                id={`${uid}-tab-${k}`}
                type="button"
                role="tab"
                className="rsv-tab"
                aria-selected={tab === k}
                aria-controls={`${uid}-panel`}
                tabIndex={tab === k ? 0 : -1}
                onClick={() => switchTab(k)}
                onKeyDown={onTabKey}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        <div id={`${uid}-panel`} className="rsv-panel" role={blessingsOn ? "tabpanel" : undefined} aria-labelledby={blessingsOn ? `${uid}-tab-${tab}` : undefined}>
          {tab === "rsvp" &&
            (sent.rsvp ? (
              <Thanks
                key="rsvp"
                title={t(answer === "yes" ? "thanksYes" : answer === "maybe" ? "thanksMaybe" : "thanksNo")}
                onBack={() => setSent((s) => ({ ...s, rsvp: false }))}
                backLabel={t("editReply")}
                reducedMotion={reducedMotion}
                t={t}
              >
                {answer !== "no" && venue && (
                  <a className="rsv-directions" href={mapsDirectionsUrl(venue)} target="_blank" rel="noopener noreferrer">
                    <MapPin size={18} aria-hidden="true" />
                    <span>{t("directions")}</span>
                  </a>
                )}
              </Thanks>
            ) : (
              <form className="rsv-form" onSubmit={sendRsvp} noValidate>
                {deadline && <p className="rsv-deadline">{t("rsvpBy", { date: deadline })}</p>}
                {nameField}
                {errorLine("name")}

                <fieldset className="rsv-field">
                  <legend className="rsv-field__label">{t("attending")}</legend>
                  <div className="rsv-choices">
                    {["yes", "maybe", "no"].map((k) => (
                      <label key={k} className={`rsv-choice${answer === k ? " is-on" : ""}`}>
                        <input type="radio" name={`${uid}-attend`} value={k} checked={answer === k} onChange={() => setAnswer(k)} />
                        <span className="rsv-choice__mark" aria-hidden="true">
                          {answer === k && <Check size={13} strokeWidth={3} />}
                        </span>
                        <span>{t(k)}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>

                {answer !== "no" && (
                  <>
                    <div className="rsv-field">
                      <span id={`${uid}-count`} className="rsv-field__label">
                        {t("guestCount")}
                      </span>
                      <div className="rsv-stepper" role="group" aria-labelledby={`${uid}-count`}>
                        <button type="button" onClick={() => setCount((c) => Math.max(1, c - 1))} aria-label="−" disabled={count <= 1}>
                          <Minus size={16} aria-hidden="true" />
                        </button>
                        <output aria-live="polite">{count}</output>
                        <button type="button" onClick={() => setCount((c) => Math.min(max, c + 1))} aria-label="+" disabled={count >= max}>
                          <Plus size={16} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                    {events.length > 0 && (
                      <fieldset className="rsv-field">
                        <legend className="rsv-field__label">{t("whichCeremonies")}</legend>
                        <div className="rsv-chips">
                          {events.map((c) => (
                            <label key={c.id} className={`rsv-chip${picked.has(c.id) ? " is-on" : ""}`}>
                              <input type="checkbox" checked={picked.has(c.id)} onChange={() => toggle(c.id)} />
                              <span>{tx(c.name)}</span>
                            </label>
                          ))}
                        </div>
                      </fieldset>
                    )}
                  </>
                )}

                <label className="rsv-field">
                  <span className="rsv-field__label">{t("optionalMessage")}</span>
                  <textarea className="rsv-input" rows={3} value={msg} maxLength={500} onChange={(e) => setMsg(e.target.value)} />
                </label>

                {sendButton(t("sendRsvp"))}
                {rsvp.externalFormUrl && (
                  <a className="rsv-link" href={rsvp.externalFormUrl} target="_blank" rel="noopener noreferrer">
                    {t("externalForm")} <ExternalLink size={14} aria-hidden="true" />
                  </a>
                )}
              </form>
            ))}

          {tab === "blessing" &&
            (sent.blessing ? (
              <Thanks
                key="blessing"
                title={t("thanksBlessing")}
                onBack={() => {
                  setBlessing("");
                  setSent((s) => ({ ...s, blessing: false }));
                }}
                backLabel={t("writeAnother")}
                reducedMotion={reducedMotion}
                t={t}
              />
            ) : (
              <form className="rsv-form" onSubmit={sendBlessing} noValidate>
                <p className="rsv-deadline">{t("wishPrompt")}</p>
                {nameField}
                <div className="rsv-field">
                  <span className="rsv-field__label">{t("blessingIdeasLabel")}</span>
                  <div className="rsv-ideas">
                    {ideas.map((idea) => (
                      <button key={idea} type="button" className={`rsv-idea${blessing === idea ? " is-on" : ""}`} onClick={() => setBlessing(idea)} aria-pressed={blessing === idea}>
                        {idea}
                      </button>
                    ))}
                  </div>
                </div>
                <label className="rsv-field">
                  <span className="visually-hidden">{t("wishPlaceholder")}</span>
                  <textarea
                    className="rsv-input"
                    rows={4}
                    value={blessing}
                    maxLength={800}
                    onChange={(e) => setBlessing(e.target.value)}
                    placeholder={t("wishPlaceholder")}
                    aria-invalid={error?.field === "blessing" || undefined}
                    aria-describedby={error?.field === "blessing" ? `${uid}-err` : undefined}
                  />
                </label>
                {errorLine("blessing")}
                {sendButton(t("sendBlessing"))}
              </form>
            ))}
        </div>

        <p className="rsv-note">{t("rsvpHonest")}</p>
      </div>
    </section>
  );
}
