/** WhatsApp, maps and sharing helpers. */

export function whatsappUrl(number, text) {
  const digits = String(number || "").replace(/\D/g, "");
  const q = `text=${encodeURIComponent(text)}`;
  return digits ? `https://wa.me/${digits}?${q}` : `https://wa.me/?${q}`;
}

export function mapsSearchUrl(venue) {
  if (venue?.mapsUrl) return venue.mapsUrl;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(venue?.mapsQuery || "")}`;
}

/** Google Maps directions to the venue from wherever the guest is (or its exact mapsUrl). */
export function mapsDirectionsUrl(venue) {
  if (venue?.mapsUrl) return venue.mapsUrl;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(venue?.mapsQuery || "")}`;
}

/** tel: link for a 10-digit Indian mobile number (or one given with its country code). */
export function telUrl(number) {
  const digits = String(number || "").replace(/\D/g, "");
  return `tel:+${digits.length === 10 ? `91${digits}` : digits}`;
}

export function siteUrl(config) {
  return config.share.siteUrl || (typeof window !== "undefined" ? window.location.origin + window.location.pathname : "");
}

/** Whether this browser has a native share sheet (Web Share API) for `data`. */
export function canNativeShare(data) {
  if (typeof navigator === "undefined" || typeof navigator.share !== "function") return false;
  try {
    return navigator.canShare ? navigator.canShare(data) : true;
  } catch {
    return false;
  }
}

/**
 * Opens the native share sheet. Resolves to what happened:
 *   "shared"       the guest picked an app and shared
 *   "cancelled"    the guest closed the sheet
 *   "unsupported"  no share sheet here (offer the fallback instead)
 *   "failed"       the browser refused (offer the fallback instead)
 */
export async function nativeShare(data) {
  if (!canNativeShare(data)) return "unsupported";
  try {
    await navigator.share(data);
    return "shared";
  } catch (e) {
    return e?.name === "AbortError" ? "cancelled" : "failed";
  }
}

/**
 * Copies text to the clipboard. Resolves true only if the copy succeeded.
 * Falls back to a hidden textarea where the async Clipboard API is missing
 * or blocked (older iOS, pages served over plain http).
 */
export async function copyText(text) {
  try {
    if (navigator.clipboard?.writeText && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to the textarea
  }
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.setAttribute("readonly", "");
  Object.assign(ta.style, { position: "fixed", top: "0", left: "0", opacity: "0", pointerEvents: "none" });
  document.body.appendChild(ta);
  const active = document.activeElement;
  ta.select();
  ta.setSelectionRange(0, text.length);
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  ta.remove();
  active?.focus?.({ preventScroll: true });
  return ok;
}
