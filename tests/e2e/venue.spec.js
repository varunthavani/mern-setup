import { test, expect } from "@playwright/test";
import { seenIntro, waitSiteReady, watchErrors } from "./helpers.js";

// The "લગ્ન સ્થળ" card at every target width, in Chromium. Screenshots go to
// test-results/ for visual review.
const SIZES = [
  [320, 640], [360, 760], [375, 812], [414, 896], [480, 900], [600, 960],
  [768, 1024], [1023, 768], [1024, 768], [1280, 800], [1440, 900], [1920, 1080], [2560, 1440],
  [844, 390],
];

test.describe("venue layout", () => {
  test.skip(() => test.info().project.name !== "chrome", "chrome only");

  for (const lang of ["gu", "en"]) {
    for (const [w, h] of SIZES) {
      test(`${lang} ${w}x${h}`, async ({ page }, info) => {
        const errors = watchErrors(page);
        await page.setViewportSize({ width: w, height: h });
        await seenIntro(page);
        await page.addInitScript((l) => localStorage.setItem("wedding:lang", l), lang);
        await page.goto("/#venue");
        await waitSiteReady(page);
        const sec = page.locator("#venue");
        await sec.locator(".vn-card__lotus").scrollIntoViewIfNeeded();
        await expect(sec.locator(".vn-card__frame")).toBeAttached();
        await page.waitForTimeout(1800);

        const m = await sec.evaluate((root) => {
          const vw = document.documentElement.clientWidth;
          const r = (s) => root.querySelector(s).getBoundingClientRect();
          const card = r(".vn-card"), art = r(".vn-card__art"), info = r(".vn-card__info");
          const btn = root.querySelector(".vn-maps");
          const clipped = [...root.querySelectorAll(".vn-head__title, .vn-card__name, .vn-facts span, .vn-maps__label")]
            .filter((el) => el.scrollWidth > el.clientWidth + 1)
            .map((el) => el.className.baseVal ?? el.className);
          const out = [...root.querySelectorAll(".vn-head *, .vn-card *")]
            .map((el) => [el, el.getBoundingClientRect()])
            .filter(([, b]) => b.width && (b.left < -1 || b.right > vw + 1))
            .map(([el]) => el.className.baseVal ?? el.className);
          const img = root.querySelector(".vn-card__art img");
          return {
            scroll: document.documentElement.scrollWidth - window.innerWidth,
            centred: Math.abs(card.left + card.width / 2 - vw / 2) <= 1.5,
            side: art.right <= info.left,
            stacked: art.bottom <= info.top,
            btnInCard: btn.getBoundingClientRect().left >= card.left && btn.getBoundingClientRect().right <= card.right,
            // the palace keeps its proportions
            ratio: Math.abs(img.clientWidth / img.clientHeight - img.naturalWidth / img.naturalHeight) < 0.03,
            clipped,
            out,
            height: root.getBoundingClientRect().height,
          };
        });
        expect(m.scroll).toBeLessThanOrEqual(0);
        expect(m.out).toEqual([]);
        expect(m.clipped).toEqual([]);
        expect(m.centred).toBe(true);
        expect(m.btnInCard).toBe(true);
        expect(m.ratio).toBe(true);
        if (w >= 1024) expect(m.side).toBe(true);
        else expect(m.stacked).toBe(true);
        // compact: never a full-screen block on wide screens
        if (w >= 1024) expect(m.height).toBeLessThan(Math.max(h * 1.05, 820));
        await sec.screenshot({ path: info.outputPath(`venue-${lang}-${w}x${h}.png`) });
        // ignored: the scratch card (another section) can measure a 0 px
        // canvas when /#venue mounts every section at once under load
        expect(errors.filter((e) => !e.includes("getImageData"))).toEqual([]);
      });
    }
  }
});
