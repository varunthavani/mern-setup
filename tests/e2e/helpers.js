import { expect } from "@playwright/test";

export const SECTIONS = [
  "welcome", "blessings", "couple", "familyTree", "family", "reveal", "countdown",
  "ceremonies", "timeline", "saptapadi", "gallery", "venue", "rsvp", "invitees", "closing",
];

/** Collects console errors, page errors and failed same-origin requests. */
export function watchErrors(page) {
  const errors = [];
  page.on("console", (m) => m.type() === "error" && errors.push(`console: ${m.text()}`));
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("response", (r) => {
    const url = r.url();
    if (url.startsWith("http://localhost") && r.status() >= 400) errors.push(`${r.status()} ${url}`);
  });
  return errors;
}

/** Skip the kankotri as a returning visitor in the same tab would. */
export async function seenIntro(page) {
  await page.addInitScript(() => sessionStorage.setItem("wedding:intro", "seen"));
}

/** Wait until the site is fully revealed (intro gone, scrolling unlocked). */
export async function waitSiteReady(page) {
  await expect(page.locator(".intro")).toHaveCount(0, { timeout: 30_000 });
  await expect(page.locator("html")).not.toHaveClass(/is-locked/);
  // MainSite is a lazy chunk: wait for it, not just for the overlay to go
  await expect(page.locator("#welcome")).toBeVisible();
  await expect(page.locator(".rmenu__toggle")).toBeVisible();
}

/** Scroll down until every section and the footer have mounted. */
export async function mountAll(page) {
  for (let i = 0; i < 80; i += 1) {
    if (await page.locator(".site-footer").count()) break;
    await page.evaluate(() => window.scrollBy(0, window.innerHeight * 1.5));
    await page.waitForTimeout(150);
  }
  await expect(page.locator(".site-footer")).toBeVisible();
}
