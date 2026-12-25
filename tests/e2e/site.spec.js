import { test, expect } from "@playwright/test";
import { SECTIONS, mountAll, seenIntro, waitSiteReady, watchErrors } from "./helpers.js";

test.beforeEach(async ({ page }) => {
  await seenIntro(page);
});

test("every section mounts, in order, with the footer", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/");
  await waitSiteReady(page);
  await mountAll(page);
  const ids = await page.$$eval("main section[id]", (s) => s.map((el) => el.id));
  expect(ids.filter((id) => SECTIONS.includes(id))).toEqual(SECTIONS);
  // every image that has been requested decoded
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(800);
  const broken = await page.$$eval("img", (imgs) => imgs.filter((i) => i.complete && i.currentSrc && i.naturalWidth === 0).map((i) => i.currentSrc));
  expect(broken).toEqual([]);
  expect(errors).toEqual([]);
});

test("language switch updates text, lang attribute and persists", async ({ page }) => {
  await page.goto("/");
  await waitSiteReady(page);
  const buttons = page.locator(".lang-switch button");
  await expect(buttons).toHaveCount(2);
  const en = buttons.filter({ hasText: "EN" });
  const gu = buttons.filter({ hasText: "ગુ" });

  await en.click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(en).toHaveAttribute("aria-pressed", "true");
  const menuText = () => page.locator(".rmenu__nav").evaluate((el) => el.textContent);
  const enLabel = await menuText();
  await expect(page.locator(".rmenu__toggle")).toHaveAttribute("aria-label", "Open menu");

  await gu.click();
  await expect(page.locator("html")).toHaveAttribute("lang", "gu");
  expect(await menuText()).not.toBe(enLabel);
  await expect(page.locator(".rmenu__toggle")).toHaveAttribute("aria-label", "મેનુ ખોલો");

  await en.click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});

const MENU = ["welcome", "couple", "familyTree", "family", "ceremonies", "timeline", "saptapadi", "gallery", "venue", "rsvp", "closing"];

test("the menu lists the eleven sections and jumps to each one", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/");
  await waitSiteReady(page);
  const toggle = page.locator(".rmenu__toggle");
  const links = page.locator(".rmenu__nav a");
  expect(await links.evaluateAll((as) => as.map((a) => a.getAttribute("href").slice(1)))).toEqual(MENU);
  for (const id of [...MENU].reverse()) {
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await page.locator(`.rmenu__nav a[href="#${id}"]`).click();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(page.locator("html")).not.toHaveClass(/is-menu/);
    const target = page.locator(`#${id}`);
    await expect
      .poll(async () => target.evaluate((el) => Math.abs(el.getBoundingClientRect().top) < window.innerHeight * 0.6), { timeout: 8000 })
      .toBe(true);
    // the scroll-spy highlights the section reached
    await expect(page.locator(`.rmenu__nav a[href="#${id}"]`)).toHaveAttribute("aria-current", "true", { timeout: 4000 });
  }
  expect(errors).toEqual([]);
});

test("the menu opens, locks the page and closes every way", async ({ page }) => {
  await page.goto("/");
  await waitSiteReady(page);
  const toggle = page.locator(".rmenu__toggle");
  const drawer = page.locator(".rmenu__drawer");
  await expect(drawer).toBeHidden();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");

  const opened = async () => {
    await toggle.click();
    await expect(drawer).toBeVisible();
    await expect(page.locator("html")).toHaveClass(/is-menu/);
    // focus moves into the drawer
    await expect.poll(() => page.evaluate(() => !!document.activeElement?.closest(".rmenu__drawer"))).toBe(true);
  };
  const closed = async () => {
    await expect(drawer).toBeHidden();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(page.locator("html")).not.toHaveClass(/is-menu/);
    await expect(toggle).toBeFocused();
  };

  // the close icon (the morphed toggle)
  await opened();
  await expect(toggle).toHaveAttribute("aria-label", /close|બંધ/i);
  await page.waitForTimeout(450);
  await toggle.click();
  await closed();

  // Escape
  await opened();
  await page.keyboard.press("Escape");
  await closed();

  // a click outside the drawer
  await opened();
  const vp = page.viewportSize();
  await page.mouse.click(vp.width - 20, vp.height / 2);
  await closed();

  // Tab stays within the toggle and the drawer
  await opened();
  for (let i = 0; i < 14; i += 1) {
    await page.keyboard.press("Tab");
    expect(await page.evaluate(() => !!document.activeElement?.closest(".rmenu"))).toBe(true);
  }
  await page.keyboard.press("Escape");
  await closed();

  // the page behind does not scroll while the menu is open
  await opened();
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflowY)).toBe("hidden");
  if (!test.info().project.name.startsWith("mobile-safari")) {
    // (mobile WebKit has no mouse wheel in Playwright)
    const y = await page.evaluate(() => window.scrollY);
    await page.mouse.wheel(0, 800);
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => window.scrollY)).toBe(y);
  }
  await page.keyboard.press("Escape");
  await closed();
});

test("a direct #venue link lands on the venue", async ({ page }) => {
  await page.goto("/#venue");
  await waitSiteReady(page);
  const venue = page.locator("#venue");
  await expect
    .poll(async () => venue.evaluate((el) => Math.abs(el.getBoundingClientRect().top) < window.innerHeight * 0.6), { timeout: 10_000 })
    .toBe(true);
});

test("countdown ticks", async ({ page }) => {
  await page.goto("/#countdown");
  await waitSiteReady(page);
  const grid = page.locator("#countdown [role=timer]");
  await expect(grid).toBeVisible();
  const read = () => grid.locator(".shubh__num").allInnerTexts();
  const a = (await read()).join("|");
  await page.waitForTimeout(2200);
  expect((await read()).join("|")).not.toBe(a);
});

test("ceremony cards, slider buttons, dots and keys stay in sync", async ({ page }) => {
  await page.goto("/#ceremonies");
  await waitSiteReady(page);
  const sec = page.locator("#ceremonies");
  const current = () => sec.locator(".vidhi-slide.is-current").getAttribute("id");
  const activeCard = () => sec.locator(".vidhi-card.is-active").getAttribute("aria-controls");
  const prev = sec.locator(".vidhi__nav--prev");
  const next = sec.locator(".vidhi__nav--next");
  await expect(prev).toBeDisabled();

  const first = await current();
  await next.click();
  await expect.poll(current).not.toBe(first);
  expect(await activeCard()).toBe(await current());

  const dots = sec.locator(".vidhi__dot");
  const total = await dots.count();
  await dots.nth(total - 1).click();
  await expect(sec.locator(".vidhi__dot").nth(total - 1)).toHaveAttribute("aria-current", "true");
  await expect(next).toBeDisabled();

  await sec.locator(".vidhi-card").nth(2).click();
  await expect.poll(current).toBe(await sec.locator(".vidhi-card").nth(2).getAttribute("aria-controls"));

  await sec.locator(".vidhi__track").focus();
  await page.keyboard.press("ArrowRight");
  await expect.poll(current).toBe(await sec.locator(".vidhi-card").nth(3).getAttribute("aria-controls"));
});

test("gallery opens a lightbox that navigates and closes", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/#gallery");
  await waitSiteReady(page);
  const cards = page.locator("#gallery .gal-card");
  await expect(cards.nth(1)).toBeAttached();
  await cards.first().click();
  const box = page.locator(".lightbox");
  await expect(box).toBeVisible();
  const count = box.locator(".lightbox__count");
  const before = await count.innerText();
  await box.locator(".lightbox__nav--next").click();
  await expect(count).not.toHaveText(before);
  await page.keyboard.press("Escape");
  await expect(box).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("music toggle switches state", async ({ page }) => {
  await page.goto("/");
  await waitSiteReady(page);
  const btn = page.locator(".music-toggle");
  await expect(btn).toBeVisible();
  const was = await btn.getAttribute("aria-pressed");
  await btn.click();
  await expect(btn).not.toHaveAttribute("aria-pressed", was);
  await btn.click();
  await expect(btn).toHaveAttribute("aria-pressed", was);
});

test("venue: one venue, bilingual, and its Google Maps button", async ({ page }) => {
  await page.goto("/#venue");
  await waitSiteReady(page);
  const sec = page.locator("#venue");
  // a single venue: no tabs or filters
  await expect(sec.locator("[role=tab], [role=tablist]")).toHaveCount(0);
  await expect(sec.locator(".vn-card")).toHaveCount(1);

  const maps = sec.locator("a.vn-maps");
  await expect(maps).toHaveCount(1);
  await expect(maps).toHaveAttribute("href", /^https:\/\/(www\.google\.com\/maps|maps\.app\.goo\.gl|goo\.gl\/maps)/);
  await expect(maps).toHaveAttribute("target", "_blank");
  await expect(maps).toHaveAttribute("rel", /noopener/);

  const buttons = page.locator(".lang-switch button");
  await buttons.filter({ hasText: "EN" }).click();
  await expect(sec.locator(".vn-head__title")).toHaveText("Auspicious Venue");
  await expect(maps).toContainText("Click here for directions");
  await buttons.filter({ hasText: "ગુ" }).click();
  await expect(sec.locator(".vn-head__title")).toHaveText("શુભ સ્થળ");
  await expect(maps).toContainText("રસ્તો જોવા અહીં ક્લિક કરો");
  await expect(maps).toHaveAttribute("href", /^https:\/\/www\.google\.com\/maps\/dir\/\?api=1&destination=Sarsai/);

  // the button opens the configured Google Maps link in a new tab (stubbed,
  // so the test needs no network)
  const href = await maps.getAttribute("href");
  await page.context().route(/google\.com\/maps|maps\.app\.goo\.gl|goo\.gl\/maps/, (r) => r.fulfill({ body: "maps", contentType: "text/plain" }));
  const [popup] = await Promise.all([page.waitForEvent("popup"), maps.click()]);
  await popup.waitForURL(href);
  await popup.close();
});

/** Opens the site straight on the thank-you section, its entrance played. */
async function openClosing(page) {
  await page.goto("/#closing");
  await waitSiteReady(page);
  const sec = page.locator("#closing");
  await sec.scrollIntoViewIfNeeded();
  await expect(sec.locator(".ty-btn--share")).toHaveCSS("opacity", "1", { timeout: 15_000 });
  return sec;
}

test("closing: replay restarts only the thank-you entrance", async ({ page }) => {
  const errors = watchErrors(page);
  const sec = await openClosing(page);
  await expect(sec.locator(".ty__title")).toHaveText("આભાર");
  const y = await page.evaluate(() => Math.round(window.scrollY));
  // clicked again and again, it restarts cleanly every time
  for (let i = 0; i < 3; i += 1) await sec.locator(".ty-btn--replay").click();
  // the title waits ~1 s into the entrance: just after a restart it is hidden again
  const title = await sec.locator(".ty__title").evaluate((el) => +getComputedStyle(el).opacity);
  expect(title).toBeLessThan(1);
  await expect(sec.locator(".ty-btn--share")).toHaveCSS("opacity", "1", { timeout: 10_000 });
  await expect(sec.locator(".ty__mandap")).toHaveCSS("opacity", "1");
  await expect(sec.locator(".ty__title")).toHaveCSS("opacity", "1");
  // the kankotri stays closed, the page does not move, the rest of the site is untouched
  await expect(page.locator(".intro")).toHaveCount(0);
  // (no jump to the top: at most the page settling around it)
  expect(Math.abs((await page.evaluate(() => Math.round(window.scrollY))) - y)).toBeLessThan(80);
  await expect(sec).toBeInViewport();
  expect(errors).toEqual([]);
});

test("closing: the phone's share sheet sends the invitation, and a cancel stays quiet", async ({ page }) => {
  await page.addInitScript(() => {
    window.__shared = [];
    window.__cancel = false;
    Object.defineProperty(Navigator.prototype, "share", {
      configurable: true,
      value: async (data) => {
        if (window.__cancel) throw new DOMException("cancelled", "AbortError");
        window.__shared.push(data);
      },
    });
    Object.defineProperty(Navigator.prototype, "canShare", { configurable: true, value: () => true });
  });
  const sec = await openClosing(page);
  const dialog = page.locator("dialog.ty-share");
  // the invitation's own sheet opens first; "more options" hands over to the phone's
  await sec.locator(".ty-btn--share").click();
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "અન્ય રીતે શેર કરો" }).click();
  const shared = await page.evaluate(() => window.__shared);
  expect(shared).toHaveLength(1);
  const origin = new URL(page.url()).origin;
  expect(shared[0].url).toBe(origin + "/");
  expect(shared[0].text).toContain("મૌલિક અને રાધિકા");
  expect(shared[0].text).toContain("2027");
  await expect(page.locator("dialog.ty-share")).not.toHaveAttribute("open", "");

  // cancelling the phone's sheet leaves ours open, without a message
  await page.evaluate(() => (window.__cancel = true));
  await sec.locator(".ty-btn--share").click();
  await dialog.getByRole("button", { name: "અન્ય રીતે શેર કરો" }).click();
  await expect(dialog).toBeVisible();
  await expect(page.locator(".ty-toast")).toHaveText("");
  expect(await page.evaluate(() => window.__shared)).toHaveLength(1);
});

test("closing: without a share sheet, WhatsApp and copy link work", async ({ page, context, browserName }) => {
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, "share", { configurable: true, value: undefined });
  });
  if (browserName === "chromium") await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const sec = await openClosing(page);
  const origin = new URL(page.url()).origin;
  const dialog = page.locator("dialog.ty-share");

  // WhatsApp: a wa.me link carrying the message and the site's own address
  await sec.locator(".ty-btn--share").click();
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("button", { name: "અન્ય રીતે શેર કરો" })).toHaveCount(0);
  await context.route(/wa.me|api.whatsapp.com|web.whatsapp.com/, (r) => r.fulfill({ body: "wa", contentType: "text/plain" }));
  const [popup] = await Promise.all([page.waitForEvent("popup"), dialog.getByRole("button", { name: "વોટ્સએપ પર મોકલો" }).click()]);
  const wa = new URL(popup.url());
  expect(wa.hostname).toBe("wa.me");
  const text = wa.searchParams.get("text");
  expect(text).toContain("મૌલિક અને રાધિકા");
  expect(text).toContain(origin + "/");
  await popup.close();
  await expect(dialog).toBeHidden();

  // copy link: the address on the clipboard, then the confirmation
  await sec.locator(".ty-btn--share").click();
  await dialog.getByRole("button", { name: "આમંત્રણની લિંક કૉપિ કરો" }).click();
  await expect(page.locator(".ty-toast")).toHaveText("આમંત્રણની લિંક સફળતાપૂર્વક કૉપિ થઈ!");
  if (browserName === "chromium") expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(origin + "/");

  // Escape closes the sheet
  await sec.locator(".ty-btn--share").click();
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("closing: a failed copy never claims success", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, "share", { configurable: true, value: undefined });
    Object.defineProperty(Navigator.prototype, "clipboard", { configurable: true, get: () => ({ writeText: () => Promise.reject(new Error("denied")) }) });
    document.execCommand = () => false;
  });
  const sec = await openClosing(page);
  await sec.locator(".ty-btn--share").click();
  await page.locator("dialog.ty-share").getByRole("button", { name: "આમંત્રણની લિંક કૉપિ કરો" }).click();
  await expect(page.locator(".ty-toast")).toHaveText(/કૉપિ થઈ શકી નહીં/);
});

test("closing: English reads in full", async ({ page }) => {
  const sec = await openClosing(page);
  await page.locator("button", { hasText: "EN" }).first().click();
  await expect(sec.locator(".ty__title")).toHaveText("Thank You");
  await expect(sec.locator(".ty__names")).toHaveText("Maulik & Radhika");
  await expect(sec.locator(".ty-btn--share")).toContainText("Share Invitation");
  await expect(sec.locator(".ty-btn--replay")).toContainText("Replay");
  await expect(sec.locator(".ty__date")).toContainText("2027");
});
