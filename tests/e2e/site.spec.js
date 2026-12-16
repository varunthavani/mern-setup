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

const MENU = ["welcome", "couple", "familyTree", "family", "ceremonies", "timeline", "saptapadi", "gallery", "venue", "closing"];

test("the menu lists the ten sections and jumps to each one", async ({ page }) => {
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

test("closing: replay reopens the kankotri", async ({ page }) => {
  await page.goto("/#closing");
  await waitSiteReady(page);
  const sec = page.locator("#closing");
  await expect(sec.locator("button.btn").first()).toBeVisible();
  await sec.locator("button.btn--ghost").click();
  await expect(page.locator(".intro")).toBeVisible();
  await page.locator(".kk-skip").click();
  await waitSiteReady(page);
});
