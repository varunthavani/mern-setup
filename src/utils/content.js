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
  // a ceremony without its own venue takes place at the wedding's main venue
  const venue = config.venues[c.venueId] || config.venues[config.wedding.mainVenueId];
  return {
    id: c.id,
    title: `${pick(c.name, lang)} · ${coupleNames(config, lang)}`,
    description: pick(c.description, lang),
    location: venue ? venueAddress(venue, lang) : "",
    date: c.date,
    startTime: c.startTime,
    endTime: c.endTime,
  };
}

/** A venue's address on one line: "Aparasara Chowk, Suthar Sheri, Village – Sarsai, …". */
export function venueAddress(venue, lang) {
  const lines = venue.addressLines ? venue.addressLines.map((l) => pick(l, lang)) : [pick(venue.address, lang)];
  return lines
    .map((l) => l.trim().replace(/[,.]$/, ""))
    .filter(Boolean)
    .join(", ");
}

/**
 * The WhatsApp number that receives RSVPs and blessings: `rsvp.whatsappNumber`
 * (or `wishes.whatsappNumber` for blessings) when set, otherwise the first
 * phone number printed under the main venue. A 10-digit Indian mobile number
 * gets its 91 country code.
 */
export function replyNumber(config, kind = "rsvp") {
  const own = kind === "wishes" ? config.wishes?.whatsappNumber || config.rsvp?.whatsappNumber : config.rsvp?.whatsappNumber;
  const venue = config.venues[config.wedding.mainVenueId];
  const raw = String(own || venue?.phones?.[0] || "").replace(/\D/g, "");
  return raw.length === 10 ? `91${raw}` : raw;
}

/** How long after its start a ceremony still counts as "now". */
const ONGOING_MS = 3 * 36e5;

/**
 * During the celebrations (from the day before the first ceremony until the
 * last one ends): the ceremony happening now or next, as { id, now }.
 * Otherwise null.
 */
export function currentCeremony(config, at = Date.now()) {
  const list = confirmedCeremonies(config);
  if (!list.length) return null;
  const first = list[0].start.getTime();
  if (at < first - 864e5) return null;
  const c = list.find((e) => (e.end ? e.end.getTime() : e.start.getTime() + ONGOING_MS) > at);
  return c ? { id: c.id, now: c.start.getTime() <= at } : null;
}
