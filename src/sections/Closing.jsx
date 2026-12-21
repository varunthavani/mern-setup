import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { CalendarDays, Copy, MessageCircle, RotateCcw, Share2, X } from "lucide-react";
import { gsap } from "../animations/gsap.js";
import { useApp, useSiteReady } from "../context/AppContext.jsx";
import { useInView } from "../hooks/useInView.js";
import { coupleOrder } from "../utils/content.js";
import { canNativeShare, copyText, nativeShare, siteUrl, whatsappUrl } from "../utils/links.js";
import { cleanGuestName, personalLink } from "../utils/guest.js";
import { formatDate, zonedToDate } from "../utils/time.js";
import Particles from "../components/Particles.jsx";
import art from "./closingArt.json";

const A = "/assets/closing/";
// The portrait plate is used on screens a little narrower than square
// (phones, portrait tablets). Keep in step with closing.css.
const PORTRAIT = "(max-aspect-ratio: 17/20)";

/**
 * Inline position of a layer from closingArt.json, in % of each plate:
 * --d* for the landscape plate, --m* for the portrait one (closing.css picks
 * the set with the same media query as the <picture> sources).
 */
function place(name) {
  const d = art.d.layers[name];
  const m = art.m.layers[name];
  return {
    "--dx": d.x, "--dy": d.y, "--dw": d.w, "--dh": d.h,
    "--mx": m.x, "--my": m.y, "--mw": m.w, "--mh": m.h,
  };
}

/** A piece of the reference artwork, with its own image for each plate. */
const Art = memo(function Art({ name, className = "", ...rest }) {
  const d = art.d.layers[name];
  const m = art.m.layers[name];
  return (
    <picture className={`ty-art ${className}`} style={place(name)} aria-hidden="true" {...rest}>
      <source media={PORTRAIT} srcSet={`${A}${name}-m.webp`} width={m.pw} height={m.ph} />
      <img src={`${A}${name}-d.webp`} width={d.pw} height={d.ph} alt="" decoding="async" draggable="false" />
    </picture>
  );
});

/** A gold divider between the lines of text (sized in the text's flow). */
const Ornament = memo(function Ornament({ name, ...rest }) {
  const d = art.d.layers[name];
  const m = art.m.layers[name];
  return (
    <picture className={`ty__orn ty__orn--${name}`} style={{ "--dw": d.w, "--mw": m.w }} aria-hidden="true" {...rest}>
      <source media={PORTRAIT} srcSet={`${A}${name}-m.webp`} width={m.pw} height={m.ph} />
      <img src={`${A}${name}-d.webp`} width={d.pw} height={d.ph} alt="" decoding="async" draggable="false" />
    </picture>
  );
});

/** The small gold arrow either side of the hashtag. */
function HashArrow({ flip }) {
  return (
    <svg className={`ty__arrow${flip ? " ty__arrow--r" : ""}`} viewBox="0 0 40 10" aria-hidden="true">
      <path d="M1 5H31" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M29 1.2l9 3.8-9 3.8z" fill="currentColor" />
    </svg>
  );
}

/** Waits (briefly) for the images that must be on screen before the entrance plays. */
function imagesReady(root, ms = 1500) {
  const imgs = [...root.querySelectorAll(".ty__plate img, .ty__mandap img")];
  const all = Promise.all(imgs.map((img) => (img.decode ? img.decode().catch(() => {}) : Promise.resolve())));
  return Promise.race([all, new Promise((r) => setTimeout(r, ms))]);
}

/** The link as a guest reads it: names in their own script, not %E0%AA… (the shared link stays encoded). */
function readableUrl(url) {
  try {
    return decodeURIComponent(url).replace(/\+/g, " ");
  } catch {
    return url;
  }
}

/**
 * The invitation's share sheet: address the link to a guest by name, then
 * send it on WhatsApp, copy it, or open the phone's own share sheet.
 */
function ShareSheet({ open, onClose, message: baseMessage, url: baseUrl, onCopied, onCopyFailed, t }) {
  const ref = useRef(null);
  // "for whom?": a personal link (?to=…) whose kankotri greets the guest by name
  const [to, setTo] = useState("");
  const guest = cleanGuestName(to);
  const url = personalLink(baseUrl, guest);
  const message = guest ? `${t("dearGuest", { name: guest })},\n\n${baseMessage}` : baseMessage;
  const native = canNativeShare({ text: message, url });

  useEffect(() => {
    const dlg = ref.current;
    if (!dlg) return;
    if (open && !dlg.open) {
      if (dlg.showModal) dlg.showModal();
      else dlg.setAttribute("open", "");
    } else if (!open && dlg.open) {
      if (dlg.close) dlg.close();
      else dlg.removeAttribute("open");
    }
  }, [open]);

  const whatsapp = () => {
    window.open(whatsappUrl("", `${message}\n${url}`), "_blank", "noopener,noreferrer");
    onClose();
  };
  const copy = async () => {
    const ok = await copyText(url);
    onClose();
    if (ok) onCopied();
    else onCopyFailed();
  };
  const more = async () => {
    const res = await nativeShare({ text: message, url });
    if (res !== "cancelled") onClose();
  };

  return (
    <dialog
      ref={ref}
      className="ty-share"
      aria-labelledby="ty-share-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="ty-share__card">
        <button type="button" className="ty-share__close" onClick={onClose} aria-label={t("close")}>
          <X size={18} aria-hidden="true" />
        </button>
        <h3 id="ty-share-title" className="ty-share__title">
          {t("shareSheetTitle")}
        </h3>
        <p className="ty-share__text">{t("shareSheetText")}</p>
        <label className="ty-share__for">
          <span className="ty-share__for-label">{t("personalFor")}</span>
          <input
            type="text"
            value={to}
            maxLength={40}
            onChange={(e) => setTo(e.target.value)}
            placeholder={t("personalPlaceholder")}
            autoComplete="off"
            enterKeyHint="done"
          />
          <span className="ty-share__for-hint">{t("personalHint")}</span>
        </label>
        <div className="ty-share__actions">
          <button type="button" className="ty-share__opt ty-share__opt--wa" onClick={whatsapp}>
            <MessageCircle size={20} aria-hidden="true" />
            {t("shareWhatsapp")}
          </button>
          <button type="button" className="ty-share__opt" onClick={copy}>
            <Copy size={19} aria-hidden="true" />
            {t("copyLink")}
          </button>
          {native && (
            <button type="button" className="ty-share__opt" onClick={more}>
              <Share2 size={19} aria-hidden="true" />
              {t("moreOptions")}
            </button>
          )}
        </div>
        <p className="ty-share__url" translate="no">
          {readableUrl(url)}
        </p>
      </div>
    </dialog>
  );
}

/**
 * Scene 16 — "આભાર", the thank-you finale.
 *
 * Built from the approved reference (scripts/build-closing-assets.mjs): a
 * clean background plate (ivory sky, faded temples), the carved ivory mandap
 * with its Om medallion, the peacock feather, two temple bells and the leafy
 * corners, all placed in % of the plate (closingArt.json). The wedding text
 * is live and bilingual; the gold dividers are cut from the reference.
 *
 * Entrance (once in view, ~2.6 s): background → mandap (fade + scale) → Om
 * glow → feather and bells → the lines of text → leaves and flowers → petals
 * → the two buttons. "ફરી જુઓ" restarts this same timeline, so it never
 * touches the rest of the site and never stacks animations.
 */
export default function Closing() {
  const { config, t, tx, lang, reducedMotion } = useApp();
  const ready = useSiteReady();
  const ref = useRef(null);
  const tl = useRef(null);
  const [sheet, setSheet] = useState(false);
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(0);
  // the Om's breathing glow only runs while the section is on screen
  const live = useInView(ref, { rootMargin: "0px" });

  const [a, b] = coupleOrder(config);
  const { wedding, closing } = config;
  const date = zonedToDate(wedding.date, wedding.time, wedding.timezone);
  const dateText = formatDate(date, lang, wedding.timezone, { weekday: "long" });
  const names = `${tx(a.name)} ${t("and")} ${tx(b.name)}`;
  const url = siteUrl(config);
  const message = t("shareMessage", { names, date: dateText });

  /* ---------- entrance timeline (start states applied at mount) ---------- */
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root || reducedMotion) return undefined;
    const q = gsap.utils.selector(root);
    const ctx = gsap.context(() => {
      const T = gsap.timeline({ paused: true, defaults: { ease: "power2.out" } });
      T.fromTo(q(".ty__plate"), { opacity: 0 }, { opacity: 1, duration: 0.7, ease: "sine.out" }, 0)
        .fromTo(q(".ty__mandap"), { opacity: 0, scale: 0.94 }, { opacity: 1, scale: 1, duration: 1.05, ease: "power3.out" }, 0.15)
        .fromTo(q(".ty__om-glow"), { opacity: 0, scale: 0.5 }, { opacity: 1, scale: 1, duration: 0.7 }, 0.8)
        .fromTo(q(".ty__om"), { filter: "brightness(1)" }, { filter: "brightness(1.22)", duration: 0.45, yoyo: true, repeat: 1, ease: "sine.inOut" }, 0.85)
        .fromTo(q(".ty__feather"), { opacity: 0, y: -14, rotate: -10 }, { opacity: 1, y: 0, rotate: 0, duration: 0.8 }, 1.0)
        .fromTo(q(".ty__bell"), { opacity: 0, rotate: 7 }, { opacity: 1, rotate: 0, duration: 1.3, ease: "elastic.out(1, 0.45)", stagger: 0.1 }, 1.0)
        .fromTo(q("[data-ty-in]"), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.6, stagger: 0.085 }, 1.1)
        .fromTo(q(".ty__leaves"), { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 0.9, ease: "power3.out", stagger: 0.08 }, 1.25)
        .fromTo(q(".ty__petals"), { opacity: 0 }, { opacity: 1, duration: 1.2 }, 1.5)
        .fromTo(q(".ty-btn"), { opacity: 0, y: 12, scale: 0.96 }, { opacity: 1, y: 0, scale: 1, duration: 0.55, stagger: 0.09, clearProps: "transform" }, 2.0);
      tl.current = T;
    }, root);
    return () => {
      tl.current = null;
      ctx.revert();
    };
  }, [reducedMotion]);

  // play it once the invitation is open and the section comes into view
  useEffect(() => {
    const root = ref.current;
    if (!root || !ready || reducedMotion) return undefined;
    let cancelled = false;
    const play = () =>
      imagesReady(root).then(() => {
        if (!cancelled && tl.current && tl.current.progress() === 0) tl.current.play();
      });
    if (typeof IntersectionObserver === "undefined") {
      play();
      return () => (cancelled = true);
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        play();
      },
      { threshold: 0.3 }
    );
    io.observe(root);
    return () => {
      cancelled = true;
      io.disconnect();
    };
  }, [ready, reducedMotion]);

  const replay = useCallback(() => {
    if (tl.current) {
      tl.current.restart();
      return;
    }
    // reduced motion: a quick, gentle fade of the text only
    const root = ref.current;
    if (root) gsap.fromTo(root.querySelectorAll("[data-ty-in]"), { opacity: 0.25 }, { opacity: 1, duration: 0.5, stagger: 0.04, clearProps: "opacity" });
  }, []);

  /* ---------- sharing ---------- */
  const showToast = useCallback((text, kind = "ok") => {
    clearTimeout(toastTimer.current);
    setToast({ text, kind, id: Date.now() });
    toastTimer.current = setTimeout(() => setToast(null), 3200);
  }, []);
  useEffect(() => () => clearTimeout(toastTimer.current), []);

  // Always the invitation's own sheet first: it can address the link to a
  // guest by name, and offers the phone's share sheet under "more options".
  const onShare = () => setSheet(true);

  return (
    <section ref={ref} id="closing" className={`ty${live ? " is-live" : ""}`} aria-labelledby="closing-title">
      <div className="ty__view">
        <div className="ty__stage">
          {/* 1 · the ivory sky and the faded temples */}
          <picture className="ty__plate" aria-hidden="true">
            <source media={PORTRAIT} srcSet={`${A}plate-m.webp`} width={art.m.W} height={art.m.H} />
            <img src={`${A}plate-d.webp`} width={art.d.W} height={art.d.H} alt="" decoding="async" draggable="false" />
          </picture>

          {/* 2 · the mandap, its Om and the peacock feather */}
          <div className="ty__mandap">
            <Art name="mandap" />
            <span className="ty__om-glow" style={place("om")} aria-hidden="true" />
            <Art name="om" className="ty__om" />
            <Art name="feather" className="ty__feather" />
          </div>

          {/* 3 · the hanging bells */}
          <Art name="bell-l" className="ty__bell" />
          <Art name="bell-r" className="ty__bell" />
        </div>

        {/* 4 · leaves and jasmine, held at the screen's corners */}
        <Art name="leaves-l" className="ty__leaves ty__leaves--l" />
        <Art name="leaves-r" className="ty__leaves ty__leaves--r" />

        {/* 5 · falling petals (the reference's own) */}
        <Particles className="ty__petals" petals={11} gold={0} sprite={art.petals} />

        {/* 6 · the thank-you */}
        <div className="ty__stage ty__stage--text">
          <div className="ty__content">
            <Ornament name="flourish" data-ty-in />
            <p className="ty__message" data-ty-in>
              {tx(closing.message)}
            </p>
            <Ornament name="rule" data-ty-in />
            <h2 id="closing-title" className="ty__title" data-ty-in>
              {t("sections.closing")}
            </h2>
            <p className="ty__names" data-ty-in>
              {names}
            </p>
            <Ornament name="lotus" data-ty-in />
            <p className="ty__date" data-ty-in>
              <CalendarDays className="ty__cal" aria-hidden="true" strokeWidth={2.1} />
              <time dateTime={wedding.date}>{dateText}</time>
            </p>
            <p className="ty__family" data-ty-in>
              {tx(closing.familyMessage)}
            </p>
            {config.couple.hashtag && (
              <p className="ty__hashtag" data-ty-in translate="no">
                <HashArrow />
                <span>{config.couple.hashtag}</span>
                <HashArrow flip />
              </p>
            )}
            <div className="ty__actions">
              <button type="button" className="ty-btn ty-btn--share" onClick={onShare} aria-haspopup="dialog">
                <Share2 aria-hidden="true" strokeWidth={2.2} />
                <span>{t("shareInvitation")}</span>
              </button>
              <button type="button" className="ty-btn ty-btn--replay" onClick={replay} aria-label={t("replayLabel")}>
                <RotateCcw aria-hidden="true" strokeWidth={2.4} />
                <span>{t("replay")}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <ShareSheet
        open={sheet}
        onClose={() => setSheet(false)}
        message={message}
        url={url}
        t={t}
        onCopied={() => showToast(t("linkCopied"))}
        onCopyFailed={() => showToast(t("copyFailed"), "error")}
      />

      <p className={`ty-toast${toast ? " is-on" : ""}${toast?.kind === "error" ? " is-error" : ""}`} role="status" aria-live="polite">
        {toast && <span key={toast.id}>{toast.text}</span>}
      </p>
    </section>
  );
}
