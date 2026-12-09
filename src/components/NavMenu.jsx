import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { BookHeart, CalendarCheck, CalendarDays, ChevronRight, Flower2, Footprints, Home, Images, ListOrdered, MapPin, MailOpen, Send, TreeDeciduous, Users, Heart } from "lucide-react";
import { useApp } from "../context/AppContext.jsx";
import { coupleOrder } from "../utils/content.js";

const ITEMS = [
  { id: "welcome", key: "home", Icon: Home },
  { id: "couple", key: "couple", Icon: Heart },
  { id: "familyTree", key: "familyTree", Icon: TreeDeciduous },
  { id: "family", key: "family", Icon: Users },
  { id: "ceremonies", key: "ceremonies", Icon: Flower2 },
  { id: "timeline", key: "timeline", Icon: ListOrdered },
  { id: "saptapadi", key: "saptapadi", Icon: Footprints },
  { id: "story", key: "story", Icon: BookHeart },
  { id: "gallery", key: "gallery", Icon: Images },
  { id: "venue", key: "venue", Icon: MapPin },
  { id: "saveTheDate", key: "saveTheDate", Icon: CalendarDays },
  { id: "rsvp", key: "rsvp", Icon: CalendarCheck },
  { id: "wishes", key: "wishes", Icon: Send },
  { id: "closing", key: "closing", Icon: MailOpen },
];

/** The hero's own peacock feather (already cached once the palace is shown). */
const FEATHER = "/assets/palace/morpichh";

/** Faint mandala (16 petals in two rings) for the drawer's corners. */
function Mandala({ className }) {
  const petals = (n, r, len, w) =>
    Array.from({ length: n }, (_, i) => (
      <path key={i} d={`M0 ${-r} C${w} ${-r - len * 0.35} ${w} ${-r - len * 0.75} 0 ${-r - len} C${-w} ${-r - len * 0.75} ${-w} ${-r - len * 0.35} 0 ${-r}Z`} transform={`rotate(${(360 / n) * i})`} />
    ));
  return (
    <svg className={className} viewBox="-100 -100 200 200" aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" strokeWidth="0.9">
        <circle r="14" />
        <circle r="22" strokeDasharray="1.5 3" />
        {petals(8, 24, 26, 9)}
        <circle r="54" />
        {petals(16, 56, 26, 6)}
        <circle r="86" strokeDasharray="2 4" />
        <circle r="96" />
      </g>
    </svg>
  );
}

/** Thin gold rule with a central bud, under the couple's names. */
function NameDivider() {
  return (
    <svg className="rmenu__rule" viewBox="0 0 200 16" aria-hidden="true" focusable="false">
      <path d="M8 8 H80 M120 8 H192" stroke="currentColor" strokeWidth="0.9" />
      <path d="M80 8 c5 -5 10 -5 13 0 c-3 5 -8 5 -13 0Z M120 8 c-5 -5 -10 -5 -13 0 c3 5 8 5 13 0Z" fill="currentColor" />
      <path d="M100 1.5 C104 5 104 11 100 14.5 C96 11 96 5 100 1.5Z" fill="currentColor" />
      <circle cx="5" cy="8" r="1.6" fill="currentColor" />
      <circle cx="195" cy="8" r="1.6" fill="currentColor" />
    </svg>
  );
}

/** Lotus between two golden lines, closing the drawer. */
function LotusRule() {
  const petals = [-58, -30, 0, 30, 58];
  return (
    <svg className="rmenu__lotus" viewBox="0 0 220 40" aria-hidden="true" focusable="false">
      <path d="M6 30 H78 M142 30 H214" stroke="currentColor" strokeWidth="0.9" />
      <circle cx="4" cy="30" r="1.8" fill="currentColor" />
      <circle cx="216" cy="30" r="1.8" fill="currentColor" />
      <g transform="translate(110 31)" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinejoin="round">
        {petals.map((a) => (
          <path key={a} d="M0 0 C8 -6 8 -20 0 -26 C-8 -20 -8 -6 0 0Z" transform={`rotate(${a}) scale(${a === 0 ? 1 : Math.abs(a) > 40 ? 0.72 : 0.88})`} />
        ))}
        <path d="M-28 2 Q0 12 28 2" />
      </g>
    </svg>
  );
}

/**
 * Royal section menu: a golden-rimmed toggle (top-left) opening a slide-in
 * emerald drawer with scroll-spy highlighting of the current section.
 */
export default function NavMenu({ sections, mounted, onNavigate }) {
  const { t, config } = useApp();
  const items = ITEMS.filter((it) => sections.includes(it.id));
  const [active, setActive] = useState(items[0]?.id);
  const [open, setOpen] = useState(false);
  const toggleRef = useRef(null);
  const drawerRef = useRef(null);
  const drawerId = useId();
  const [a, b] = coupleOrder(config);

  // scroll-spy: highlight the section in the middle band of the screen
  useEffect(() => {
    const els = items.map((it) => document.getElementById(it.id)).filter(Boolean);
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((x, y) => y.intersectionRatio - x.intersectionRatio)[0];
        if (visible) setActive(visible.target.id);
      },
      { rootMargin: "-40% 0px -50% 0px", threshold: [0, 0.25, 0.5] }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
    // sections mount progressively: observe each one as it arrives
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sections.join(","), mounted]);

  // lock the page behind the open drawer (layout effect: unlocked before any jump)
  useLayoutEffect(() => {
    document.documentElement.classList.toggle("is-menu", open);
    return () => document.documentElement.classList.remove("is-menu");
  }, [open]);

  const wasOpen = useRef(false);
  useEffect(() => {
    if (open) {
      wasOpen.current = true;
      const link = drawerRef.current?.querySelector('[aria-current="true"]') || drawerRef.current?.querySelector("a");
      link?.scrollIntoView({ block: "nearest" });
      link?.focus({ preventScroll: true });
    } else if (wasOpen.current) {
      wasOpen.current = false;
      toggleRef.current?.focus({ preventScroll: true });
    }
  }, [open]);

  // Escape closes; Tab cycles within the toggle and the drawer
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
        return;
      }
      if (e.key !== "Tab") return;
      // moved by hand: Safari's default Tab order skips links
      e.preventDefault();
      const focusables = [toggleRef.current, ...drawerRef.current.querySelectorAll("a[href]")].filter(Boolean);
      const n = focusables.length;
      const i = focusables.indexOf(document.activeElement);
      const next = i === -1 ? (e.shiftKey ? n - 1 : 0) : (i + (e.shiftKey ? -1 : 1) + n) % n;
      focusables[next].focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const go = (id) => (e) => {
    e.preventDefault();
    setActive(id);
    flushSync(() => setOpen(false));
    onNavigate(id);
  };

  return (
    <div className={`rmenu ${open ? "is-open" : ""}`}>
      <button
        ref={toggleRef}
        type="button"
        className="rmenu__toggle"
        aria-expanded={open}
        aria-controls={drawerId}
        aria-label={open ? t("menuClose") : t("menuOpen")}
        title={open ? t("menuClose") : t("menuOpen")}
        onClick={() => setOpen((o) => !o)}
      >
        <span className="rmenu__bars" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
      </button>

      <div className="rmenu__backdrop" onClick={() => setOpen(false)} aria-hidden="true" />

      <div ref={drawerRef} id={drawerId} className="rmenu__drawer" role="dialog" aria-modal="true" aria-label={t("sectionNav")} inert={!open}>
        <Mandala className="rmenu__mandala rmenu__mandala--top" />
        <Mandala className="rmenu__mandala rmenu__mandala--bottom" />
        <div className="rmenu__scroll">
          <header className="rmenu__head">
            <picture className="rmenu__feather" aria-hidden="true">
              <source media="(max-aspect-ratio: 1/1)" srcSet={`${FEATHER}-m.webp`} />
              <img src={`${FEATHER}-d.webp`} alt="" decoding="async" draggable="false" />
            </picture>
            <p className="rmenu__names" lang="en">
              {a.name.en} <span className="rmenu__amp">&amp;</span> {b.name.en}
            </p>
            <NameDivider />
          </header>

          <nav className="rmenu__nav" aria-label={t("sectionNav")}>
            <ul>
              {items.map(({ id, key, Icon }, i) => (
                <li key={id} style={{ "--i": i }}>
                  <a href={`#${id}`} onClick={go(id)} className={active === id ? "is-active" : ""} aria-current={active === id ? "true" : undefined}>
                    <Icon className="rmenu__icon" size={20} strokeWidth={1.6} aria-hidden="true" />
                    <span className="rmenu__label">{t(`nav.${key}`)}</span>
                    <ChevronRight className="rmenu__chev" size={16} strokeWidth={1.8} aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <footer className="rmenu__foot" aria-hidden="true">
            <LotusRule />
          </footer>
        </div>
      </div>
    </div>
  );
}
