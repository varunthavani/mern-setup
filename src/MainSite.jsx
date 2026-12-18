// Section styles, in cascade order after base.css and intro.css (main.jsx).
// They load with this chunk, so they never block the kankotri's first paint.
import "./styles/sections.css";
import "./styles/hero.css";
import "./styles/blessings.css";
import "./styles/couple.css";
import "./styles/familyTree.css";
import "./styles/family.css";
import "./styles/reveal.css";
import "./styles/countdown.css";
import "./styles/ceremonies.css";
import "./styles/timeline.css";
import "./styles/saptapadi.css";
import "./styles/venue.css";
import "./styles/invitees.css";
import "./styles/divider.css";
import "./styles/menu.css";

import { Fragment, lazy, memo, startTransition, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useApp, usePhase, usePhaseStore } from "./context/AppContext.jsx";
import { visibleSections } from "./utils/content.js";
import { flushScrollTriggers, refreshScrollTriggers } from "./animations/gsap.js";
import Welcome from "./sections/Welcome.jsx";
import Blessings from "./sections/Blessings.jsx";
import Couple from "./sections/Couple.jsx";
import FamilyTreeSection from "./sections/familyTree/FamilyTreeSection.jsx";
import Family from "./sections/Family.jsx";
import ScratchReveal from "./sections/ScratchReveal.jsx";
import Countdown from "./sections/Countdown.jsx";
import Ceremonies from "./sections/Ceremonies.jsx";
import Timeline from "./sections/Timeline.jsx";
import SaptapadiSection from "./sections/saptapadi/SaptapadiSection.jsx";
import Gallery from "./sections/Gallery.jsx";
import Venue from "./sections/Venue.jsx";
import Invitees from "./sections/Invitees.jsx";
import Closing from "./sections/Closing.jsx";
import NavMenu from "./components/NavMenu.jsx";
import DivineSectionDivider from "./components/DivineSectionDivider.jsx";

const SECTION_COMPONENTS = {
  welcome: Welcome,
  blessings: Blessings,
  couple: Couple,
  familyTree: FamilyTreeSection,
  family: Family,
  reveal: ScratchReveal,
  countdown: Countdown,
  ceremonies: Ceremonies,
  timeline: Timeline,
  saptapadi: SaptapadiSection,
  gallery: Gallery,
  venue: Venue,
  invitees: Invitees,
  closing: Closing,
  // Optional sections, not in the current sections.order: they stay available
  // (add the id back in weddingConfig.js) but are only downloaded when shown.
  story: lazy(() => import("./sections/LoveStory.jsx")),
  saveTheDate: lazy(() => import("./sections/SaveTheDate.jsx")),
  rsvp: lazy(() => import("./sections/Rsvp.jsx")),
  wishes: lazy(() => import("./sections/Wishes.jsx")),
};
// Sections take no props: memo keeps them from re-rendering whenever this
// component does (each intro phase, each newly mounted section).
const SECTIONS = Object.fromEntries(Object.entries(SECTION_COMPONENTS).map(([id, C]) => [id, memo(C)]));

/** How far ahead of the reader a section is mounted (it never appears late). */
const AHEAD = "0px 0px 200% 0px";
/** After the kankotri opens, the hero's own entry plays for about this long. */
const HERO_ENTRY_MS = 3200;

const idle = (fn) => {
  if (window.requestIdleCallback) {
    const id = window.requestIdleCallback(fn, { timeout: 400 });
    return () => window.cancelIdleCallback(id);
  }
  const id = setTimeout(fn, 60);
  return () => clearTimeout(id);
};

/** Reloads, back/forward and #section links need the whole page at once. */
function needsFullPage(ids) {
  const nav = performance.getEntriesByType?.("navigation")?.[0];
  const id = decodeURIComponent(window.location.hash.slice(1));
  return nav?.type === "reload" || nav?.type === "back_forward" || (id && ids.includes(id));
}

export default function MainSite() {
  const { config } = useApp();
  const phase = usePhase();
  const phaseStore = usePhaseStore();
  const introSettled = usePhase((s) => s.introSettled);
  const ids = visibleSections(config).filter((id) => {
    if (id === "rsvp") return config.rsvp?.enabled !== false;
    if (id === "wishes") return config.wishes?.enabled !== false;
    return Boolean(SECTIONS[id]);
  });
  const total = ids.length;

  /*
   * Progressive mounting. The hero is rendered at once; the other sections
   * are added one per idle moment while the guest admires the closed
   * kankotri (or right away when the intro is skipped), never while the card
   * opens or the curtains part. A sentinel keeps mounting ahead of a fast
   * scroll, so the guest never reaches a section before it exists.
   */
  const [count, setCount] = useState(() => (phase === "done" && needsFullPage(ids) ? total : 1));
  const complete = count >= total;

  // Once the palace is revealed its curtain entry plays: leave the main thread
  // to it until it ends or the guest starts scrolling.
  const [heroBusy, setHeroBusy] = useState(true);
  useEffect(() => {
    if (phase !== "done" || !heroBusy || complete) return undefined;
    const release = () => setHeroBusy(false);
    const timer = setTimeout(release, HERO_ENTRY_MS);
    window.addEventListener("scroll", release, { once: true, passive: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener("scroll", release);
    };
  }, [phase, heroBusy, complete]);

  const canMount = (phase === "done" && !heroBusy) || (phase === "cover" && introSettled);
  useEffect(() => {
    if (complete || !canMount) return undefined;
    // The update renders in the background; if the guest opens the card in
    // the meantime it is dropped (re-checked when applied), so no section is
    // committed while the card opens or the curtains part.
    const mountable = () => ["cover", "done"].includes(phaseStore.get().phase);
    return idle(() => startTransition(() => setCount((c) => (mountable() ? Math.min(total, c + 1) : c))));
  }, [count, complete, canMount, total, phaseStore]);

  const sentinel = useRef(null);
  useEffect(() => {
    const el = sentinel.current;
    if (complete || phase !== "done" || heroBusy || !el) return undefined;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setCount((c) => Math.min(total, c + 1)), { rootMargin: AHEAD });
    io.observe(el);
    return () => io.disconnect();
  }, [count, complete, phase, heroBusy, total]);

  // Every newly mounted section shifts nothing above it, but triggers near the
  // end of the page are measured against its height: re-measure once.
  useEffect(() => {
    if (count > 1) refreshScrollTriggers();
  }, [count]);

  // Re-measure scroll animations once fonts and late images settle.
  useEffect(() => {
    document.fonts?.ready.then(refreshScrollTriggers);
    window.addEventListener("load", refreshScrollTriggers);
    return () => window.removeEventListener("load", refreshScrollTriggers);
  }, []);

  // Direct links such as /#venue land on their section once it is revealed.
  const landed = useRef(false);
  useEffect(() => {
    if (landed.current || phase !== "done" || !complete) return;
    landed.current = true;
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (id && ids.includes(id)) requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: "start" }));
  }, [phase, complete, ids]);

  /** Menu jumps: make sure the target (and all above it) exist first. */
  const goTo = useCallback(
    (id) => {
      if (!document.getElementById(id)) flushSync(() => setCount(total));
      // let newly mounted sections' triggers measure first (flushScrollTriggers)
      requestAnimationFrame(() => {
        flushScrollTriggers();
        document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    },
    [total]
  );
  /** In-page links (e.g. the hero's scroll cue): mount the target before the jump. */
  const onClickCapture = (e) => {
    const href = e.target.closest?.('a[href^="#"]')?.getAttribute("href");
    const id = href?.slice(1);
    if (id && ids.includes(id) && !document.getElementById(id)) flushSync(() => setCount(total));
  };

  return (
    <>
      <main id="main" className="site" onClickCapture={onClickCapture} aria-hidden={phase !== "done" && phase !== "curtain" ? true : undefined}>
        {ids.slice(0, count).map((id, i) => {
          const Section = SECTIONS[id];
          return (
            <Fragment key={id}>
              {/* the golden lotus divider between every pair of visible sections */}
              {i > 0 && <DivineSectionDivider from={ids[i - 1]} to={id} />}
              <Suspense fallback={<section id={id} className="section section--loading" />}>
                <Section />
              </Suspense>
            </Fragment>
          );
        })}
        {complete ? (
          <footer className="site-footer">
            <p>
              {config.couple.hashtag} · <span lang="gu">શુભ વિવાહ</span>
            </p>
          </footer>
        ) : (
          <div ref={sentinel} className="site-sentinel" aria-hidden="true" />
        )}
      </main>
      {phase === "done" && <NavMenu sections={ids} mounted={count} onNavigate={goTo} />}
    </>
  );
}
