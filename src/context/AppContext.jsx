import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import config from "../config/weddingConfig.js";
import translations from "../config/translations.js";
import { pick } from "../utils/content.js";
import { useMusic } from "../hooks/useMusic.js";
import { useReducedMotion } from "../hooks/useReducedMotion.js";

const AppContext = createContext(null);
const PhaseContext = createContext(null);
const MusicPlayingContext = createContext(false);

const LANG_KEY = "wedding:lang";
const INTRO_KEY = "wedding:intro";

function readStorage(store, key) {
  try {
    return window[store].getItem(key);
  } catch {
    return null;
  }
}
function writeStorage(store, key, value) {
  try {
    window[store].setItem(key, value);
  } catch {
    /* storage unavailable (private mode) — ignore */
  }
}

function detectQuality() {
  const pref = config.animation.quality;
  if (pref === "full" || pref === "lite") return pref;
  const nav = typeof navigator !== "undefined" ? navigator : {};
  const lowCpu = (nav.hardwareConcurrency || 8) <= 4;
  const lowMem = (nav.deviceMemory || 8) <= 4;
  const saveData = nav.connection?.saveData;
  return saveData || (lowCpu && lowMem) ? "lite" : "full";
}

/**
 * The intro phase lives in a tiny store rather than in the app context: it
 * changes four times while the kankotri opens, and each component re-renders
 * only when the value it selects changes (most sections only care whether the
 * site is ready), instead of the whole invitation re-rendering mid-animation.
 */
function createPhaseStore(initial) {
  let state = initial;
  const subs = new Set();
  return {
    get: () => state,
    set(patch) {
      const next = { ...state, ...patch };
      if (next.phase === state.phase && next.introSettled === state.introSettled) return;
      state = next;
      subs.forEach((fn) => fn());
    },
    subscribe(fn) {
      subs.add(fn);
      return () => subs.delete(fn);
    },
  };
}

/**
 * Intro phases:
 *  "cover"   – closed invitation card is showing
 *  "opening" – flaps are opening (curtains behind)
 *  "curtain" – silk curtains are parting
 *  "done"    – the invitation site is visible and scrollable
 */
export function AppProvider({ children }) {
  const reducedMotion = useReducedMotion();
  const [lang, setLangState] = useState(() => {
    const saved = readStorage("localStorage", LANG_KEY);
    return config.language.available.includes(saved) ? saved : config.language.default;
  });
  // The cinematic intro plays once per browser session; reloads go straight
  // to the revealed palace.
  // `introSettled`: the closed kankotri has finished its entry and simply waits
  // for the guest's tap, the quiet moment used to prepare the rest of the site.
  const [store] = useState(() =>
    createPhaseStore({
      phase: config.animation.showIntro && readStorage("sessionStorage", INTRO_KEY) !== "seen" ? "cover" : "done",
      introSettled: false,
    })
  );
  const phase = useSyncExternalStore(store.subscribe, () => store.get().phase);
  const setPhase = useCallback((p) => store.set({ phase: p }), [store]);
  const setIntroSettled = useCallback((v) => store.set({ introSettled: v }), [store]);
  const [introRun, setIntroRun] = useState(0);
  const quality = useMemo(() => (reducedMotion ? "lite" : detectQuality()), [reducedMotion]);
  const { actions: music, playing } = useMusic(config.music);

  useEffect(() => {
    if (phase === "done") writeStorage("sessionStorage", INTRO_KEY, "seen");
  }, [phase]);

  // When the intro was skipped for this session there is no "tap to open"
  // gesture, so music starts on the guest's first interaction instead
  // (browsers block audio before one). A previous "off" choice is respected
  // inside music.start(), and taps on the controls are left to the toggle.
  const musicStart = music.start;
  const [startedRevealed] = useState(() => phase === "done");
  const introSkipped = startedRevealed && introRun === 0;
  useEffect(() => {
    if (!introSkipped) return undefined;
    const onFirst = (e) => {
      if (e.target?.closest?.(".controls")) return;
      cleanup();
      musicStart();
    };
    const events = ["pointerdown", "keydown"];
    const cleanup = () => events.forEach((n) => window.removeEventListener(n, onFirst, true));
    events.forEach((n) => window.addEventListener(n, onFirst, true));
    return cleanup;
  }, [introSkipped, musicStart]);

  /*
   * Gujarati and English wrap to different heights, so text above the guest
   * would push the page under them. Before switching, note the element at the
   * reading line; once the new language is laid out (before paint), scroll by
   * however far it moved, so the guest stays exactly where they were.
   */
  const langAnchor = useRef(null);
  const setLang = useCallback((l) => {
    if (window.scrollY > 0) {
      // the smallest element on the reading line (a name, not the card around it)
      const y = window.innerHeight * 0.35;
      const hits = [0.5, 0.3, 0.7, 0.15, 0.85]
        .map((x) => document.elementFromPoint(window.innerWidth * x, y))
        .filter((el) => el?.closest("main section[id]"));
      // the centre of the reading line wins, unless it is a large block (a card's padding)
      const small = (el) => el.getBoundingClientRect().height < window.innerHeight * 0.25;
      const target = hits[0] && small(hits[0]) ? hits[0] : hits.sort((a, b) => a.getBoundingClientRect().height - b.getBoundingClientRect().height)[0];
      if (target) langAnchor.current = { el: target, top: target.getBoundingClientRect().top };
    }
    setLangState(l);
    writeStorage("localStorage", LANG_KEY, l);
  }, []);

  useLayoutEffect(() => {
    const a = langAnchor.current;
    langAnchor.current = null;
    if (!a || !a.el.isConnected) return undefined;
    const hold = () => {
      const shift = a.el.getBoundingClientRect().top - a.top;
      if (Math.abs(shift) > 0.5) window.scrollTo({ top: window.scrollY + shift, behavior: "instant" });
    };
    hold();
    // frames drawn to their measured size and late font swaps settle over the
    // next frames: keep the anchor in place briefly, unless the guest scrolls
    let raf = 0;
    const end = performance.now() + 900;
    const stop = () => {
      cancelAnimationFrame(raf);
      ["wheel", "touchstart", "keydown"].forEach((n) => window.removeEventListener(n, stop));
    };
    const tick = () => {
      if (!a.el.isConnected || performance.now() > end) return stop();
      hold();
      raf = requestAnimationFrame(tick);
    };
    ["wheel", "touchstart", "keydown"].forEach((n) => window.addEventListener(n, stop, { passive: true }));
    raf = requestAnimationFrame(tick);
    return stop;
  }, [lang]);

  useEffect(() => {
    document.documentElement.lang = lang === "gu" ? "gu" : "en";
    document.documentElement.dataset.lang = lang;
  }, [lang]);

  // Lock scrolling while the intro overlay is showing.
  useEffect(() => {
    const locked = phase !== "done";
    document.documentElement.classList.toggle("is-locked", locked);
  }, [phase]);

  const t = useCallback(
    (key, vars) => {
      const node = key.split(".").reduce((o, k) => o?.[k], translations);
      let s = pick(node, lang) || key;
      if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, v);
      return s;
    },
    [lang]
  );
  const tx = useCallback((value) => pick(value, lang), [lang]);

  const replay = useCallback(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    setIntroRun((n) => n + 1);
    setPhase(config.animation.showIntro ? "cover" : "done");
  }, [setPhase]);

  const value = useMemo(
    () => ({ config, lang, setLang, t, tx, setPhase, introRun, setIntroSettled, replay, reducedMotion, quality, music }),
    [lang, setLang, t, tx, setPhase, introRun, setIntroSettled, replay, reducedMotion, quality, music]
  );
  return (
    <AppContext.Provider value={value}>
      <PhaseContext.Provider value={store}>
        <MusicPlayingContext.Provider value={playing}>{children}</MusicPlayingContext.Provider>
      </PhaseContext.Provider>
    </AppContext.Provider>
  );
}

/**
 * The intro phase, or a value derived from it: `usePhase((s) => s.phase === "done")`.
 * The selector must return a primitive; the caller re-renders when it changes.
 */
export function usePhase(select = (s) => s.phase) {
  const store = useContext(PhaseContext);
  return useSyncExternalStore(store.subscribe, () => select(store.get()));
}

/** The phase store itself, for reading the current phase outside render. */
export const usePhaseStore = () => useContext(PhaseContext);

/** True once the invitation is revealed and scrollable. */
export const useSiteReady = () => usePhase((s) => s.phase === "done");

/** Whether the background music is playing (only the toggle needs this). */
export const useMusicPlaying = () => useContext(MusicPlayingContext);

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside <AppProvider>");
  return ctx;
}
