import { useCallback, useEffect, useMemo, useRef, useState } from "react";

const PREF_KEY = "wedding:music";

function getPref() {
  try {
    return sessionStorage.getItem(PREF_KEY);
  } catch {
    return null;
  }
}
function setPref(v) {
  try {
    sessionStorage.setItem(PREF_KEY, v);
  } catch {
    /* ignore */
  }
}

/**
 * Background music with Howler (Web Audio → smooth fades work on iOS too).
 * Playback only ever starts from a user gesture (`start()` is called from
 * the "Tap to open" handler or the floating toggle).
 * The guest's on/off choice is remembered for the browser session.
 *
 * Returns stable `actions` ({ enabled, prepare, start, toggle }) and the `playing`
 * flag separately, so starting or stopping the music re-renders only the
 * toggle button, not everything that can start it.
 */
export function useMusic(musicConfig) {
  const howlRef = useRef(null);
  const loadingRef = useRef(null);
  const resumeOnVisible = useRef(false);
  const [playing, setPlaying] = useState(false);
  const playingRef = useRef(false);
  useEffect(() => {
    playingRef.current = playing;
  }, [playing]);
  const enabled = Boolean(musicConfig?.enabled && musicConfig?.src);

  const ensureHowl = useCallback(async () => {
    if (howlRef.current) return howlRef.current;
    if (!loadingRef.current) {
      loadingRef.current = import("howler").then(({ Howl }) => {
        howlRef.current = new Howl({
          src: [musicConfig.src],
          loop: true,
          volume: 0,
          html5: false,
          preload: true,
        });
        return howlRef.current;
      });
    }
    return loadingRef.current;
  }, [musicConfig?.src]);

  const fadeIn = useCallback(async () => {
    const howl = await ensureHowl();
    if (!howl.playing()) howl.play();
    howl.fade(howl.volume(), musicConfig.volume ?? 0.45, musicConfig.fadeMs ?? 2000);
    setPlaying(true);
  }, [ensureHowl, musicConfig?.volume, musicConfig?.fadeMs]);

  const fadeOut = useCallback(() => {
    const howl = howlRef.current;
    if (!howl) return;
    const ms = Math.min(1200, musicConfig.fadeMs ?? 1200);
    howl.fade(howl.volume(), 0, ms);
    howl.once("fade", () => {
      if (howl.volume() === 0) howl.pause();
    });
    setPlaying(false);
  }, [musicConfig?.fadeMs]);

  /**
   * Fetch the player code and the track ahead of time (while the closed card
   * waits for the tap), so the music can begin as soon as the card opens.
   * Nothing is created or played here: browsers only allow that on a tap.
   */
  const prepare = useCallback(() => {
    if (!enabled || getPref() === "off" || loadingRef.current || document.querySelector("link[data-music]")) return;
    import("howler");
    const link = document.createElement("link");
    link.rel = "prefetch";
    link.href = musicConfig.src;
    link.dataset.music = "";
    document.head.appendChild(link);
  }, [enabled, musicConfig?.src]);

  /** Called from the invitation tap: respects a previous "off" choice. */
  const start = useCallback(() => {
    if (!enabled || getPref() === "off") return;
    fadeIn();
  }, [enabled, fadeIn]);

  const toggle = useCallback(() => {
    if (!enabled) return;
    if (playingRef.current) {
      setPref("off");
      fadeOut();
    } else {
      setPref("on");
      fadeIn();
    }
  }, [enabled, fadeIn, fadeOut]);

  // Pause politely when the tab is hidden, resume when visible again.
  useEffect(() => {
    const onVis = () => {
      const howl = howlRef.current;
      if (!howl) return;
      if (document.hidden && howl.playing()) {
        resumeOnVisible.current = true;
        howl.pause();
      } else if (!document.hidden && resumeOnVisible.current) {
        resumeOnVisible.current = false;
        howl.play();
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  useEffect(() => () => howlRef.current?.unload(), []);

  const actions = useMemo(() => ({ enabled, prepare, start, toggle }), [enabled, prepare, start, toggle]);
  return { actions, playing };
}
