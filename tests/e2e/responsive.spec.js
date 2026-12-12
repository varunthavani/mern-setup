import { test, expect } from "@playwright/test";
import { mountAll, seenIntro, waitSiteReady } from "./helpers.js";

// Run once, in Chromium; the layout engine differences are covered by the
// cross-browser specs. Screenshots go to test-results/ for visual review.
const SIZES = [
  [320, 640], [360, 760], [375, 812], [390, 844], [414, 896], [430, 932], [480, 900],
  [768, 1024], [1024, 768], [1024, 1366], [1280, 800], [1440, 900], [1920, 1080], [2560, 1440],
  [844, 390], [932, 430], [667, 375],
];

test.describe("responsive layout", () => {
  test.skip(() => test.info().project.name !== "chrome", "chrome only");

  for (const [w, h] of SIZES) {
    test(`${w}x${h} has no horizontal overflow`, async ({ page }, info) => {
      await page.setViewportSize({ width: w, height: h });
      // the closed kankotri first
      await page.goto("/");
      await expect(page.locator(".kk-cta")).toBeVisible({ timeout: 20_000 });
      await page.waitForTimeout(600);
      await page.screenshot({ path: info.outputPath(`intro-${w}x${h}.png`) });
      const introOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(introOverflow).toBeLessThanOrEqual(0);

      await seenIntro(page);
      await page.goto("/");
      await waitSiteReady(page);
      await mountAll(page);
      const wide = await page.evaluate(() => {
        const vw = document.documentElement.clientWidth;
        const out = [];
        for (const s of document.querySelectorAll("main > section, main section[id]")) {
          const r = s.getBoundingClientRect();
          if (r.right > vw + 1 || r.left < -1) out.push(`${s.id}: ${Math.round(r.left)}..${Math.round(r.right)}`);
        }
        return { scroll: document.documentElement.scrollWidth - window.innerWidth, out };
      });
      expect(wide.scroll, JSON.stringify(wide.out)).toBeLessThanOrEqual(0);
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(400);
      await page.screenshot({ path: info.outputPath(`site-${w}x${h}.png`), fullPage: true });

      // the blessings crest and bell rods stay clear of the menu toggle and controls
      await page.locator("#blessings").evaluate((el) => el.scrollIntoView());
      await page.waitForTimeout(300);
      const clash = await page.evaluate(() => {
        const box = (el) => el.getBoundingClientRect();
        const hit = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
        const fixed = [".rmenu__toggle", ".lang-switch", ".music-toggle"].map((s) => [s, box(document.querySelector(s))]);
        const crest = box(document.querySelector(".crest"));
        const deco = [
          [".crest__feather", box(document.querySelector(".crest__feather"))],
          // the golden scrolls and lines: the crest's lower 30 %
          ["crest lines", new DOMRect(crest.left, crest.top + crest.height * 0.7, crest.width, crest.height * 0.3)],
          ...[...document.querySelectorAll(".divine__rod")].map((r) => [".divine__rod", box(r)]),
        ];
        const feather = deco[0][1];
        const vw = document.documentElement.clientWidth;
        const [rl, rr] = [...document.querySelectorAll(".divine__rod")].map(box);
        // each bell hangs from its own rod, and each rod starts at its screen edge
        const bells = [...document.querySelectorAll(".divine__bell")].map((b) => box(b).left + box(b).width / 2);
        return {
          rods: Math.abs(rl.left) <= 1 && Math.abs(rr.right - vw) <= 1 && bells[0] > rl.left && bells[0] < rl.right && bells[1] > rr.left && bells[1] < rr.right,
          hits: deco.flatMap(([n, d]) => fixed.filter(([, f]) => hit(d, f)).map(([s]) => `${n} × ${s}`)),
          centred: Math.abs(crest.left + crest.width / 2 - document.documentElement.clientWidth / 2) <= 1,
          featherIn: feather.left >= 0 && feather.right <= document.documentElement.clientWidth,
        };
      });
      expect(clash.hits).toEqual([]);
      expect(clash.centred).toBe(true);
      expect(clash.featherIn).toBe(true);
      expect(clash.rods).toBe(true);
      await page.screenshot({ path: info.outputPath(`blessings-${w}x${h}.png`) });
      await page.evaluate(() => window.scrollTo(0, 0));

      // the open menu fits the screen at every size
      await page.locator(".rmenu__toggle").click();
      const drawer = page.locator(".rmenu__drawer");
      await expect(drawer).toBeVisible();
      await page.waitForTimeout(700);
      const box = await drawer.boundingBox();
      expect(box.x).toBeGreaterThanOrEqual(-1);
      expect(box.width).toBeLessThanOrEqual(Math.min(w * 0.88, 360) + 1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
      await page.screenshot({ path: info.outputPath(`menu-${w}x${h}.png`) });
    });
  }
});
