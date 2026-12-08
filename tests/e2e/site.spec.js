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
  const enLabel = await page.locator(".bottom-nav").innerText();

  await gu.click();
  await expect(page.locator("html")).toHaveAttribute("lang", "gu");
  expect(await page.locator(".bottom-nav").innerText()).not.toBe(enLabel);

  await en.click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});

test("bottom navigation jumps to each section", async ({ page }) => {
  await page.goto("/");
  await waitSiteReady(page);
  const links = page.locator(".bottom-nav a");
  const n = await links.count();
  expect(n).toBeGreaterThan(3);
  for (const i of [n - 1, Math.floor(n / 2), 0]) {
    const href = await links.nth(i).getAttribute("href");
    await links.nth(i).click();
    const target = page.locator(href);
    await expect(target).toBeAttached();
    await expect
      .poll(async () => target.evaluate((el) => Math.abs(el.getBoundingClientRect().top) < window.innerHeight * 0.6), { timeout: 8000 })
      .toBe(true);
  }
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

test("venue tabs and map links", async ({ page }) => {
  await page.goto("/#venue");
  await waitSiteReady(page);
  const sec = page.locator("#venue");
  const tabs = sec.locator("[role=tab]");
  const n = await tabs.count();
  if (n > 1) {
    await tabs.nth(1).click();
    await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
  }
  const maps = sec.locator("a[href*='google.com/maps']");
  await expect(maps.first()).toBeAttached();
  for (const a of await maps.all()) {
    await expect(a).toHaveAttribute("target", "_blank");
    await expect(a).toHaveAttribute("rel", /noopener/);
  }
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
