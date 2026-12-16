/**
 * Timezone-safe date helpers. Wedding times are configured as local wall-clock
 * times in `wedding.timezone`; guests may be anywhere in the world.
 */

/**
 * Intl.DateTimeFormat instances are costly to build and these helpers run on
 * every render (and every countdown tick): build each distinct one once.
 */
const formatters = new Map();
function dtf(loc, opts) {
  const key = loc + JSON.stringify(opts);
  let f = formatters.get(key);
  if (!f) formatters.set(key, (f = new Intl.DateTimeFormat(loc, opts)));
  return f;
}

function offsetMs(utcMs, timeZone) {
  const f = dtf("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const p = Object.fromEntries(f.formatToParts(new Date(utcMs)).map((x) => [x.type, x.value]));
  const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second);
  return asUtc - utcMs;
}

/** "2027-02-24" + "19:30" in "Asia/Kolkata" → Date (absolute instant). */
export function zonedToDate(date, time = "00:00", timeZone = "UTC") {
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  const guess = Date.UTC(y, m - 1, d, hh, mm);
  let ts = guess - offsetMs(guess, timeZone);
  // second pass handles DST edges
  ts = guess - offsetMs(ts, timeZone);
  return new Date(ts);
}

/** End time that may roll past midnight (e.g. 20:00 → 00:30). */
export function eventRange(ev, timeZone) {
  const start = zonedToDate(ev.date, ev.startTime || "00:00", timeZone);
  let end = ev.endTime ? zonedToDate(ev.date, ev.endTime, timeZone) : new Date(start.getTime() + 2 * 3600e3);
  if (end <= start) end = new Date(end.getTime() + 24 * 3600e3);
  return { start, end };
}

const locale = (lang) => (lang === "gu" ? "gu-IN" : "en-GB");

export function formatDate(date, lang, timeZone, opts = {}) {
  return dtf(locale(lang), {
    timeZone,
    day: "numeric",
    month: "long",
    year: "numeric",
    ...opts,
  }).format(date);
}

export function formatWeekday(date, lang, timeZone, style = "long") {
  return dtf(locale(lang), { timeZone, weekday: style }).format(date);
}

/**
 * Gujarati time, as a kankotri writes it: "રાત્રે 8:30 કલાકે",
 * "વહેલી સવારે 5:00 કલાકે". (Intl's gu-IN prints an English "AM/PM".)
 */
function gujaratiTime(date, timeZone) {
  const p = Object.fromEntries(
    dtf("en-US", { timeZone, hourCycle: "h23", hour: "2-digit", minute: "2-digit" })
      .formatToParts(date)
      .map((x) => [x.type, x.value])
  );
  const h = +p.hour % 24;
  const period = h < 4 ? "રાત્રે" : h < 6 ? "વહેલી સવારે" : h < 11 ? "સવારે" : h < 16 ? "બપોરે" : h < 20 ? "સાંજે" : "રાત્રે";
  return `${period} ${h % 12 || 12}:${p.minute} કલાકે`;
}

export function formatTime(date, lang, timeZone) {
  if (lang === "gu") return gujaratiTime(date, timeZone);
  return dtf("en-IN", {
    timeZone,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}

/** Friendly timezone label, e.g. "India Standard Time". */
export function timeZoneName(timeZone, lang) {
  try {
    const parts = dtf(locale(lang), { timeZone, timeZoneName: "long" }).formatToParts(new Date());
    return parts.find((p) => p.type === "timeZoneName")?.value || timeZone;
  } catch {
    return timeZone;
  }
}

/** Day parts for the scratch card / save-the-date tiles. */
export function dateParts(date, lang, timeZone) {
  const get = (o) => dtf(locale(lang), { timeZone, ...o }).format(date);
  return {
    day: get({ day: "numeric" }),
    month: get({ month: "long" }),
    monthShort: get({ month: "short" }),
    year: get({ year: "numeric" }),
    weekday: get({ weekday: "long" }),
  };
}

/** Calendar-day key in the wedding timezone (for grouping). */
export function dayKey(date, timeZone) {
  return dtf("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}
