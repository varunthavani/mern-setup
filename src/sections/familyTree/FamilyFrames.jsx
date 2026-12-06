import { PLATE_PATH, PENDANT_PATH, BANNER_PATH, COUPLE_PATH } from "./shapes.js";

const PATHS = { plate: PLATE_PATH, pendant: PENDANT_PATH, banner: BANNER_PATH, couple: COUPLE_PATH };

/**
 * Gradients shared by every frame of the section (rendered once per section,
 * so the ids are unique on the page).
 */
export function FrameDefs() {
  return (
    <svg className="ft-defs" width="0" height="0" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="ft-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#9a6a1c" />
          <stop offset="0.22" stopColor="#f6dc8e" />
          <stop offset="0.45" stopColor="#c89432" />
          <stop offset="0.7" stopColor="#fbe7a6" />
          <stop offset="1" stopColor="#a5741f" />
        </linearGradient>
        <linearGradient id="ft-ivory" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fffcf3" />
          <stop offset="0.55" stopColor="#fff5e2" />
          <stop offset="1" stopColor="#f9e6c4" />
        </linearGradient>
        <radialGradient id="ft-ivory-r" cx="0.5" cy="0.42" r="0.62">
          <stop offset="0" stopColor="#fffdf6" />
          <stop offset="0.7" stopColor="#fff4de" />
          <stop offset="1" stopColor="#f6e0b8" />
        </radialGradient>
        <linearGradient id="ft-maroon" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a21d1d" />
          <stop offset="0.5" stopColor="#800b0b" />
          <stop offset="1" stopColor="#5c0808" />
        </linearGradient>
      </defs>
    </svg>
  );
}

/**
 * A stretchable frame drawn from one of the outlines in shapes.js: filled
 * panel, a gold border and a thin inner gold line. Strokes keep their width
 * however the frame is stretched.
 */
export function Frame({ shape, className = "" }) {
  const d = PATHS[shape];
  const fill = shape === "banner" ? "url(#ft-maroon)" : shape === "couple" ? "url(#ft-ivory-r)" : "url(#ft-ivory)";
  return (
    <svg className={`ft-frame ft-frame--${shape} ${className}`} viewBox="0 0 200 120" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path d={d} fill={fill} stroke="url(#ft-gold)" strokeWidth={shape === "couple" ? 3.4 : 2.4} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
      <path
        d={d}
        transform="translate(100 60) scale(0.95 0.9) translate(-100 -60)"
        fill="none"
        stroke="url(#ft-gold)"
        strokeWidth="0.9"
        vectorEffect="non-scaling-stroke"
        opacity={shape === "banner" ? 0.9 : 0.75}
      />
    </svg>
  );
}

/** Tiny gold-and-maroon scroll under a name, as on the reference plates. */
export function Flourish({ className = "" }) {
  return (
    <svg className={`ft-flourish ${className}`} viewBox="0 0 80 10" aria-hidden="true" focusable="false">
      <path d="M2 5h26M52 5h26" stroke="url(#ft-gold)" strokeWidth="0.9" strokeLinecap="round" />
      <path d="M28 5c3-3.4 6-3.4 8 0-2 3.4-5 3.4-8 0ZM52 5c-3-3.4-6-3.4-8 0 2 3.4 5 3.4 8 0Z" fill="none" stroke="url(#ft-gold)" strokeWidth="0.9" />
      <path d="M40 1.2 43 5l-3 3.8L37 5Z" fill="#8a1a1a" />
      <circle cx="24" cy="5" r="1" fill="#8a1a1a" />
      <circle cx="56" cy="5" r="1" fill="#8a1a1a" />
    </svg>
  );
}

/** The small golden crown above each family's title frame. */
export function Crown({ className = "" }) {
  return (
    <svg className={`ft-crown ${className}`} viewBox="0 0 64 34" aria-hidden="true" focusable="false">
      <path
        d="M6 28 3 9l12 9 8-15 9 13 9-13 8 15 12-9-3 19Z"
        fill="url(#ft-gold)"
        stroke="#8a5c12"
        strokeWidth="0.8"
        strokeLinejoin="round"
      />
      <path d="M6 28h52v4H6Z" fill="url(#ft-gold)" stroke="#8a5c12" strokeWidth="0.8" />
      <circle cx="3" cy="8" r="2.4" fill="url(#ft-gold)" stroke="#8a5c12" strokeWidth="0.6" />
      <circle cx="23" cy="2.8" r="2.4" fill="url(#ft-gold)" stroke="#8a5c12" strokeWidth="0.6" />
      <circle cx="41" cy="2.8" r="2.4" fill="url(#ft-gold)" stroke="#8a5c12" strokeWidth="0.6" />
      <circle cx="61" cy="8" r="2.4" fill="url(#ft-gold)" stroke="#8a5c12" strokeWidth="0.6" />
      <circle cx="32" cy="20" r="2.6" fill="#b3122a" />
      <circle cx="17" cy="22" r="1.6" fill="#1d6b46" />
      <circle cx="47" cy="22" r="1.6" fill="#1d6b46" />
    </svg>
  );
}

/** Symmetric gold scroll used beside the subtitle and as the mobile divider. */
export function Scroll({ className = "", flip = false }) {
  return (
    <svg className={`ft-scroll${flip ? " ft-scroll--r" : ""} ${className}`} viewBox="0 0 120 30" aria-hidden="true" focusable="false">
      <path
        d="M118 15H58c-8 0-12-7-6-10 5-2.4 9 2 6 5.4M58 15c-10 0-16 9-26 9-9 0-14-6-11-11 3-4.4 10-3 10 2 0 3-3 4.6-5.4 3.4M32 24c-8 0-14 4-22 4M30 9C22 6 14 7 4 4"
        fill="none"
        stroke="url(#ft-gold)"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path d="M8 4c-3 0-5 2-5 4M10 28c-3 0-5-1.6-6-3.6" fill="none" stroke="url(#ft-gold)" strokeWidth="1.2" strokeLinecap="round" />
      <circle cx="118" cy="15" r="2.2" fill="url(#ft-gold)" />
    </svg>
  );
}
