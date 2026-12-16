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

/** Native share sheet when available, otherwise WhatsApp / clipboard. */
export async function shareInvitation({ title, text, url }) {
  if (navigator.share) {
    try {
      await navigator.share({ title, text, url });
      return "shared";
    } catch (e) {
      if (e?.name === "AbortError") return "cancelled";
    }
  }
  try {
    await navigator.clipboard.writeText(`${text}\n${url}`);
    return "copied";
  } catch {
    window.open(whatsappUrl("", `${text}\n${url}`), "_blank", "noopener");
    return "whatsapp";
  }
}
