/**
 * Personal invitations: a link such as  https://…/?to=Patel%20Parivar
 * greets that guest by name on the kankotri and fills in their name on the
 * RSVP and blessing forms. `?guest=` is accepted as well.
 *
 * The name is only ever rendered as text (React escapes it), trimmed,
 * stripped of control characters and capped in length.
 */
const PARAMS = ["to", "guest"];
const MAX = 40;

export function cleanGuestName(raw) {
  return String(raw || "")
    .replace(/<[^>]*>/g, "")
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f<>]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX)
    .trim();
}

let cached;
/** The guest named in the page's address, or "" (read once per page load). */
export function guestName() {
  if (cached !== undefined) return cached;
  if (typeof window === "undefined") return "";
  const q = new URLSearchParams(window.location.search);
  const raw = PARAMS.map((k) => q.get(k)).find(Boolean);
  cached = cleanGuestName(raw);
  return cached;
}

/** The invitation link addressed to `name` (the plain link when it is empty). */
export function personalLink(base, name) {
  const n = cleanGuestName(name);
  if (!n) return base;
  const url = new URL(base, typeof window !== "undefined" ? window.location.href : "http://localhost/");
  url.searchParams.set("to", n);
  return url.toString();
}
