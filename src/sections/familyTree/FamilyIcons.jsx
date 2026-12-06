/**
 * Traditional line-drawn busts for the nameplates, in the warm sepia of the
 * reference: a gentleman with a kurta collar, a lady with parted hair and a
 * saree pallu, and the elders together. Pure SVG, so they stay crisp.
 */
const INK = "#5a2e1c";
const SKIN = "#f9e3cc";

function Man({ x = 0, hair = "#3a2219" }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <path d="M8.5 40c.6-6.8 4.6-10 9-11l2.5 4 2.5-4c4.4 1 8.4 4.2 9 11Z" fill="#fff6e8" stroke={INK} strokeWidth="1" strokeLinejoin="round" />
      <path d="M17.5 29l2.5 6 2.5-6M20 35v5" fill="none" stroke={INK} strokeWidth="0.9" strokeLinecap="round" />
      <path d="M17.6 24.5v4.2c1.5 1 3.3 1 4.8 0v-4.2" fill={SKIN} stroke={INK} strokeWidth="0.9" />
      <ellipse cx="20" cy="17" rx="6.4" ry="7.6" fill={SKIN} stroke={INK} strokeWidth="1" />
      <path d="M13.6 16.4C13 10.4 16 8 20.2 8c4.4 0 7 2.6 6.3 8.4-.9-2.8-2.5-4.2-6.3-4.2-3.4 0-5.6 1.4-6.6 4.2Z" fill={hair} />
      <path d="M17.6 18.2h.01M22.4 18.2h.01" stroke={INK} strokeWidth="1.4" strokeLinecap="round" />
      <path d="M18.6 21.6c.9.6 1.9.6 2.8 0" fill="none" stroke={INK} strokeWidth="0.8" strokeLinecap="round" />
    </g>
  );
}

function Woman({ x = 0, hair = "#5b2417" }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <path d="M12.6 17c-.4-7 3-10 7.4-10s7.8 3 7.4 10l1.4 11.6c-2.2.4-4.2-.6-5.2-2.4h-7.2c-1 1.8-3 2.8-5.2 2.4Z" fill={hair} />
      <path d="M8.5 40c.6-6.6 4.4-10 9-10.8L20 32l2.5-2.8c4.6.8 8.4 4.2 9 10.8Z" fill="#f2c39a" stroke={INK} strokeWidth="1" strokeLinejoin="round" />
      <path d="M23 29.4c3.4 2.6 5.2 6 5.6 10.6" fill="none" stroke="#b5452f" strokeWidth="1.6" strokeLinecap="round" opacity="0.75" />
      <path d="M17.8 24.6v4c1.4 1 3 1 4.4 0v-4" fill={SKIN} stroke={INK} strokeWidth="0.9" />
      <ellipse cx="20" cy="17.6" rx="6" ry="7.3" fill={SKIN} stroke={INK} strokeWidth="1" />
      <path d="M14 16.4c.6-4.6 3-6.6 6-6.6s5.4 2 6 6.6c-1.8-2.6-3.8-3.6-6-3.4-2.2-.2-4.2.8-6 3.4Z" fill={hair} />
      <path d="M20 9.8v3.2" stroke="#c0392b" strokeWidth="0.9" strokeLinecap="round" />
      <circle cx="20" cy="15" r="0.75" fill="#c0392b" />
      <path d="M17.8 18.6h.01M22.2 18.6h.01" stroke={INK} strokeWidth="1.3" strokeLinecap="round" />
      <path d="M18.8 21.8c.8.5 1.6.5 2.4 0" fill="none" stroke="#a8442c" strokeWidth="0.8" strokeLinecap="round" />
    </g>
  );
}

/** Round medallion with the bust(s) for a relation's icon key. */
export default function FamilyIcon({ type }) {
  if (!type || type === "none") return null;
  const wide = type === "elders";
  return (
    <span className={`ftm__icon${wide ? " ftm__icon--wide" : ""}`} aria-hidden="true">
      <svg viewBox={wide ? "0 0 64 40" : "0 0 40 40"} focusable="false">
        {wide ? (
          <>
            <ellipse cx="18" cy="21" rx="16" ry="18" className="ftm__halo" />
            <ellipse cx="46" cy="21" rx="16" ry="18" className="ftm__halo" />
            <Man x={-2} hair="#d9d2c8" />
            <Woman x={26} hair="#cfc6bb" />
          </>
        ) : (
          <>
            <circle cx="20" cy="20" r="18.5" className="ftm__halo" />
            {type === "woman" ? <Woman /> : <Man />}
          </>
        )}
      </svg>
    </span>
  );
}
