/** Derived, read-only views over weddingConfig. */
import { dayKey, eventRange } from "./time.js";
import translations from "../config/translations.js";

/** Pick a localised value: string | { en, gu }. */
export function pick(value, lang) {
  if (value == null) return "";
  if (typeof value === "string" || typeof value === "number") return String(value);
  return value[lang] ?? value.en ?? value.gu ?? "";
}

export function coupleOrder(config) {
  const { groom, bride, nameOrder } = config.couple;
  return nameOrder === "bride-first" ? [bride, groom] : [groom, bride];
}

/** "Maulik & Radhika" / "મૌલિક અને રાધિકા" — the couple's names in one line. */
export function coupleNames(config, lang) {
  const [a, b] = coupleOrder(config);
  return `${pick(a.name, lang)} ${pick(translations.and, lang)} ${pick(b.name, lang)}`;
}

export function enabledCeremonies(config) {
  const tz = config.wedding.timezone;
  return config.ceremonies
    .filter((c) => c.enabled !== false)
    .map((c) => ({ ...c, ...(c.date ? eventRange(c, tz) : {}), venue: config.venues[c.venueId] || null }));
}

/** The rituals featured in "લગ્નની વિધિઓ", in `config.ritualIds` order (enabled ones only). */
export function ritualCeremonies(config) {
  const byId = new Map(enabledCeremonies(config).map((c) => [c.id, c]));
  return (config.ritualIds || []).map((id) => byId.get(id)).filter(Boolean);
}

/** A list of relatives in the ceremonies list (બેન - બનેવી, ભાણેજ), not a dated ceremony. */
export const isNamesEntry = (c) => c.kind === "names";

/**
 * The "લગ્નોત્સવ કાર્યક્રમ" schedule: the same ceremonies as "મંગલિક પ્રસંગો" (without
 * the lists of relatives), grouped by day in chronological order. Ceremonies
 * without a confirmed date follow in a last group with `start: null`, so
 * nothing is guessed for them.
 */
export function scheduleDays(config) {
  const tz = config.wedding.timezone;
  const list = ritualCeremonies(config).filter((c) => !isNamesEntry(c));
  const dated = list.filter((c) => c.confirmed && c.start).sort((a, b) => a.start - b.start);
  const days = new Map();
  for (const c of dated) {
    const k = dayKey(c.start, tz);
    if (!days.has(k)) days.set(k, { key: k, start: c.start, events: [] });
    days.get(k).events.push(c);
  }
  const out = [...days.values()];
  const tba = list.filter((c) => !(c.confirmed && c.start));
  if (tba.length) out.push({ key: "tba", start: null, events: tba });
  return out;
}

/** Confirmed ceremonies, sorted chronologically. */
export function confirmedCeremonies(config) {
  return enabledCeremonies(config)
    .filter((c) => !isNamesEntry(c) && c.confirmed && c.start)
    .sort((a, b) => a.start - b.start);
}

export function visibleSections(config) {
  const hidden = new Set(config.sections.hidden || []);
  return config.sections.order.filter((id) => !hidden.has(id));
}

/** Calendar payload for a ceremony. */
export function toCalendarEvent(c, config, lang) {
  const venue = config.venues[c.venueId];
  return {
    id: c.id,
    title: `${pick(c.name, lang)} · ${coupleNames(config, lang)}`,
    description: pick(c.description, lang),
    location: venue ? `${pick(venue.name, lang)}, ${pick(venue.address, lang)}` : "",
    date: c.date,
    startTime: c.startTime,
    endTime: c.endTime,
  };
}
