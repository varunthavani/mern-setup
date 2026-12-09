import { test, expect } from "@playwright/test";
import { watchErrors, waitSiteReady } from "./helpers.js";

test.describe("kankotri intro", () => {
  test("opens the card and reveals the palace hero", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/");
    await expect(page.locator(".intro")).toBeVisible();
    await expect(page.locator("html")).toHaveClass(/is-locked/);
    const cta = page.locator(".kk-cta");
    await expect(cta).toBeVisible({ timeout: 20_000 });
    await cta.click();
    await waitSiteReady(page);
    await expect(page.locator("#welcome")).toBeVisible();
    await expect(page.locator(".controls")).toBeVisible();
    await expect(page.locator(".rmenu__toggle")).toBeVisible();
    expect(await page.evaluate(() => sessionStorage.getItem("wedding:intro"))).toBe("seen");
    expect(errors).toEqual([]);
  });

  test("the medallion also opens the card", async ({ page }) => {
    await page.goto("/");
    await page.locator(".kk-medallion").click();
    await waitSiteReady(page);
    await expect(page.locator("#welcome")).toBeVisible();
  });

  test("skip goes straight to the site", async ({ page }) => {
    await page.goto("/");
    await page.locator(".kk-skip").click();
    await waitSiteReady(page);
    await expect(page.locator("#welcome")).toBeVisible();
  });

  test("a reload in the same tab does not replay the intro", async ({ page }) => {
    await page.goto("/");
    await page.locator(".kk-skip").click();
    await waitSiteReady(page);
    await page.reload();
    await expect(page.locator(".intro")).toHaveCount(0);
    await expect(page.locator(".site-footer")).toBeAttached();
  });

  test("reduced motion shows the content", async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: "reduce" });
    const page = await ctx.newPage();
    const errors = watchErrors(page);
    await page.goto("/");
    await page.locator(".kk-cta").click();
    await waitSiteReady(page);
    await expect(page.locator("#welcome")).toBeVisible();
    await page.locator("#blessings").scrollIntoViewIfNeeded();
    const hidden = await page.$$eval("[data-reveal]", (els) => els.filter((el) => getComputedStyle(el).opacity === "0").length);
    expect(hidden).toBe(0);
    expect(errors).toEqual([]);
    await ctx.close();
  });
});
