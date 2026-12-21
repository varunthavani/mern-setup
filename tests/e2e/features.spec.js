import { test, expect } from "@playwright/test";
import fs from "node:fs";
import { seenIntro, waitSiteReady, watchErrors } from "./helpers.js";

/*
 * Guest features: personal links (?to=…), RSVP & blessings over WhatsApp,
 * "save the date" calendar files, the share sheet's personal link, and the
 * schedule's "up next" badge during the celebrations.
 */

const setLang = (page, lang) => page.addInitScript((l) => localStorage.setItem("wedding:lang", l), lang);

/** Records window.open instead of opening WhatsApp. */
const captureOpen = (page) =>
  page.addInitScript(() => {
    window.__opened = [];
    window.open = (url) => {
      window.__opened.push(String(url));
      return null;
    };
  });
const lastOpened = async (page) => new URL((await page.evaluate(() => window.__opened)).at(-1));

/** The RSVP / blessings fallback: the first number under "શુભ સ્થળ", with 91. */
const FAMILY_WA = "919909658738";

test.describe("personal invitation link", () => {
  test("the kankotri greets the guest by name, in both languages", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/?to=" + encodeURIComponent("પટેલ પરિવાર"));
    await expect(page.locator(".kk-title")).toHaveText("પ્રિય પટેલ પરિવાર", { timeout: 20_000 });
    await expect(page.locator(".kk-sub")).toHaveText("આપનું હાર્દિક આમંત્રણ");
    await page.locator(".lang-switch button", { hasText: "EN" }).click();
    await expect(page.locator(".kk-title")).toHaveText("Dear પટેલ પરિવાર");
    await expect(page.locator(".kk-sub")).toHaveText("Your heartfelt invitation");
    // the name stays on the card
    const fits = await page.locator(".kk-title").evaluate((el) => {
      const r = document.createRange();
      r.selectNodeContents(el);
      const text = r.getBoundingClientRect();
      const card = document.querySelector(".kk-card").getBoundingClientRect();
      return text.left >= card.left && text.right <= card.right;
    });
    expect(fits).toBe(true);
    await page.locator(".kk-cta").click();
    await waitSiteReady(page);
    expect(errors).toEqual([]);
  });

  test("a plain link keeps the original invitation line", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".kk-title")).toHaveText("આપનું હાર્દિક આમંત્રણ", { timeout: 20_000 });
    await expect(page.locator(".kk-sub")).toHaveCount(0);
  });

  test("markup and very long names are cleaned and capped", async ({ page }) => {
    const raw = "<b>Shri</b>  Rameshbhai\n Chavda and all the family members from Sarsai village";
    await page.goto("/?to=" + encodeURIComponent(raw));
    const title = page.locator(".kk-title");
    await expect(title).toHaveText(/^પ્રિય Shri Rameshbhai Chavda and all/, { timeout: 20_000 });
    expect(await title.locator("b").count()).toBe(0);
    const name = (await title.textContent()).replace("પ્રિય ", "");
    expect(name.length).toBeLessThanOrEqual(40);
  });

  test("the RSVP form is filled in with the guest's name", async ({ page }) => {
    await seenIntro(page);
    await page.goto("/?to=Patel%20Parivar#rsvp");
    await waitSiteReady(page);
    await expect(page.locator("#rsvp input[autocomplete='name']")).toHaveValue("Patel Parivar");
  });
});

test.describe("RSVP & blessings", () => {
  test.beforeEach(async ({ page }) => {
    await seenIntro(page);
    await captureOpen(page);
  });

  test("gu: a reply opens WhatsApp to the family with every detail", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/#rsvp");
    await waitSiteReady(page);
    const sec = page.locator("#rsvp");
    await expect(sec.locator("h2")).toHaveText("હાજરી અને આશીર્વાદ");
    await expect(sec.locator(".rsv-deadline")).toContainText("8 ફેબ્રુઆરી, 2027");

    // the name is required
    await sec.getByRole("button", { name: "વોટ્સએપ પર જવાબ મોકલો" }).click();
    await expect(sec.getByRole("alert")).toHaveText("કૃપા કરી આપનું નામ લખો");
    expect(await page.evaluate(() => window.__opened.length)).toBe(0);

    await sec.getByLabel("આપનું નામ").fill("રમેશભાઈ ચાવડા");
    await sec.getByRole("button", { name: "+" }).click();
    await sec.getByRole("button", { name: "+" }).click();
    await expect(sec.locator(".rsv-stepper output")).toHaveText("3");
    await sec.locator(".rsv-chip", { hasText: "હસ્ત મેળાપ" }).click();
    await sec.locator(".rsv-chip", { hasText: "દાંડિયા રાસ" }).click();
    await sec.getByLabel("સંદેશ (વૈકલ્પિક)").fill("ખૂબ ખૂબ અભિનંદન!");
    await sec.getByRole("button", { name: "વોટ્સએપ પર જવાબ મોકલો" }).click();

    const wa = await lastOpened(page);
    expect(wa.hostname).toBe("wa.me");
    expect(wa.pathname).toBe("/" + FAMILY_WA);
    const text = wa.searchParams.get("text");
    expect(text).toContain("મૌલિક અને રાધિકા");
    expect(text).toContain("આપનું નામ: રમેશભાઈ ચાવડા");
    expect(text).toContain("આપ પધારશો? હા, જરૂર આવીશ!");
    expect(text).toContain("મહેમાનોની સંખ્યા: 3");
    // ceremonies in date order, whichever order they were picked in
    expect(text.indexOf("• દાંડિયા રાસ")).toBeGreaterThan(-1);
    expect(text.indexOf("• દાંડિયા રાસ")).toBeLessThan(text.indexOf("• હસ્ત મેળાપ"));
    expect(text).toContain("ખૂબ ખૂબ અભિનંદન!");

    // the diya lights, with the directions at hand; the reply can be changed
    await expect(sec.locator(".rsv-thanks__title")).toHaveText("આપના સ્વાગત માટે અમે આતુર છીએ!");
    await expect(sec.locator(".rsv-thanks__title")).toBeFocused();
    await expect(sec.locator(".rsv-directions")).toHaveAttribute("href", /google\.com\/maps\/dir/);
    // the thank-you's glow never blocks the tabs
    await sec.getByRole("tab", { name: "આશીર્વાદ" }).click({ timeout: 5_000 });
    await sec.getByRole("tab", { name: "હાજરી" }).click({ timeout: 5_000 });
    await expect(sec.locator(".rsv-thanks__title")).toHaveText("આપના સ્વાગત માટે અમે આતુર છીએ!");
    await sec.getByRole("button", { name: "જવાબ બદલો" }).click();
    await expect(sec.getByLabel("આપનું નામ")).toHaveValue("રમેશભાઈ ચાવડા");
    await expect(sec.locator(".rsv-stepper output")).toHaveText("3");
    expect(errors).toEqual([]);
  });

  test("en: declining hides the guest count and ceremonies", async ({ page }) => {
    await setLang(page, "en");
    await page.goto("/#rsvp");
    await waitSiteReady(page);
    const sec = page.locator("#rsvp");
    await sec.getByLabel("Your name").fill("Asha");
    await sec.locator(".rsv-choice", { hasText: "Sorry, I can't make it" }).click();
    await expect(sec.locator(".rsv-stepper")).toHaveCount(0);
    await expect(sec.locator(".rsv-chip")).toHaveCount(0);
    await sec.getByRole("button", { name: "Send RSVP on WhatsApp" }).click();
    const text = (await lastOpened(page)).searchParams.get("text");
    expect(text).toContain("Will you attend? Sorry, I can't make it");
    expect(text).not.toContain("Number of guests");
    await expect(sec.locator(".rsv-thanks__title")).toHaveText("You'll be missed. Thank you for letting us know.");
    await expect(sec.locator(".rsv-directions")).toHaveCount(0);
  });

  test("blessings: pick one, send it, write another; tabs work by keyboard", async ({ page }) => {
    await page.goto("/#rsvp");
    await waitSiteReady(page);
    const sec = page.locator("#rsvp");
    const rsvpTab = sec.getByRole("tab", { name: "હાજરી" });
    const blessTab = sec.getByRole("tab", { name: "આશીર્વાદ" });
    await expect(rsvpTab).toHaveAttribute("aria-selected", "true");
    await rsvpTab.focus();
    await page.keyboard.press("ArrowRight");
    await expect(blessTab).toHaveAttribute("aria-selected", "true");
    await expect(blessTab).toBeFocused();

    // an empty blessing is not sent
    await sec.getByRole("button", { name: "વોટ્સએપ પર આશીર્વાદ મોકલો" }).click();
    await expect(sec.getByRole("alert")).toHaveText("કૃપા કરી આશીર્વાદ લખો કે પસંદ કરો");

    const idea = "સદા સાથે રહો, સદા સુખી રહો.";
    await sec.getByRole("button", { name: idea }).click();
    await expect(sec.getByRole("button", { name: idea })).toHaveAttribute("aria-pressed", "true");
    await expect(sec.locator("textarea")).toHaveValue(idea);
    await sec.getByLabel("આપનું નામ").fill("નીલા માસી");
    await sec.getByRole("button", { name: "વોટ્સએપ પર આશીર્વાદ મોકલો" }).click();
    const wa = await lastOpened(page);
    expect(wa.pathname).toBe("/" + FAMILY_WA);
    expect(wa.searchParams.get("text")).toBe(`🌸 આશીર્વાદ — મૌલિક અને રાધિકા\n\n${idea}\n\n— નીલા માસી`);
    await expect(sec.locator(".rsv-thanks__title")).toHaveText("આપના આશીર્વાદ બદલ હૃદયપૂર્વક આભાર!");
    await sec.getByRole("button", { name: "બીજા આશીર્વાદ લખો" }).click();
    await expect(sec.locator("textarea")).toHaveValue("");
    // the RSVP tab kept its own state
    await rsvpTab.click();
    await expect(sec.getByLabel("આપનું નામ")).toHaveValue("નીલા માસી");
  });

  test("the menu lists the section", async ({ page }) => {
    await page.goto("/");
    await waitSiteReady(page);
    await page.locator(".rmenu__toggle").click();
    await page.locator(".rmenu__nav").getByText("હાજરી").click();
    await expect(page.locator("#rsvp")).toBeInViewport();
  });
});

test.describe("save the date", () => {
  test.beforeEach(async ({ page }) => seenIntro(page));

  test("Google Calendar, Apple (.ics) and every ceremony", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/#countdown");
    await waitSiteReady(page);
    const sec = page.locator("#countdown");
    await expect(sec.locator(".shubh-cal__title")).toHaveText("શુભ તારીખ આપના કેલેન્ડરમાં સાચવો");

    // Google: હસ્ત મેળાપ, 22 Feb 2027 11:00 IST = 05:30 UTC, at the venue
    const g = new URL(await sec.getByRole("link", { name: "ગૂગલ કેલેન્ડર" }).getAttribute("href"));
    expect(g.hostname).toBe("calendar.google.com");
    expect(g.searchParams.get("dates")).toBe("20270222T053000Z/20270222T073000Z");
    expect(g.searchParams.get("text")).toBe("હસ્ત મેળાપ · મૌલિક અને રાધિકા");
    expect(g.searchParams.get("location")).toBe("અપરાસરા ચોક, સુથાર શેરી, ગામ – સરસઈ, તા. વિસાવદર, જિ. જૂનાગઢ");

    // Apple / iPhone: one event in an .ics file
    const [one] = await Promise.all([page.waitForEvent("download"), sec.getByRole("button", { name: /એપલ કેલેન્ડર/ }).click()]);
    expect(one.suggestedFilename()).toBe("maulik-radhika-wedding.ics");
    const ics = fs.readFileSync(await one.path(), "utf8");
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(1);
    expect(ics).toContain("DTSTART:20270222T053000Z");
    expect(ics.replace(/\r\n /g, "")).toContain("LOCATION:અપરાસરા ચોક\\, સુથાર શેરી");

    // all six dated ceremonies
    const [all] = await Promise.all([page.waitForEvent("download"), sec.getByRole("button", { name: /બધા પ્રસંગો/ }).click()]);
    const allIcs = fs.readFileSync(await all.path(), "utf8");
    expect(allIcs.match(/BEGIN:VEVENT/g)).toHaveLength(6);
    expect(errors).toEqual([]);
  });

  test("after the muhurat, the buttons give way to the celebration", async ({ page }) => {
    await page.clock.setFixedTime(new Date("2027-02-22T12:00:00+05:30"));
    await page.goto("/#countdown");
    await waitSiteReady(page);
    await expect(page.locator("#countdown .shubh__done")).toBeVisible();
    await expect(page.locator("#countdown .shubh-cal")).toHaveCount(0);
  });
});

test.describe("schedule during the celebrations", () => {
  test.beforeEach(async ({ page }) => seenIntro(page));

  const badge = (page) => page.locator("#timeline .tlx-card__now");
  const card = (page) => page.locator("#timeline .tlx-ev.is-current .tlx-card__name");

  test("no badge weeks before the wedding", async ({ page }) => {
    await page.clock.setFixedTime(new Date("2027-01-10T10:00:00+05:30"));
    await page.goto("/#timeline");
    await waitSiteReady(page);
    await expect(page.locator("#timeline .tlx-card").first()).toBeVisible();
    await expect(badge(page)).toHaveCount(0);
  });

  test("the next ceremony, then the one happening now", async ({ page }) => {
    await page.clock.setFixedTime(new Date("2027-02-21T10:00:00+05:30"));
    await page.goto("/#timeline");
    await waitSiteReady(page);
    await expect(badge(page)).toHaveText("હવે પછી");
    await expect(card(page)).toHaveText("ભોજન સમારંભ");

    await page.clock.setFixedTime(new Date("2027-02-21T11:30:00+05:30"));
    await page.reload();
    await waitSiteReady(page);
    await expect(badge(page)).toHaveText("અત્યારે ચાલુ");
    await expect(card(page)).toHaveText("ભોજન સમારંભ");
  });

  test("the evening before: Geet Gunjan is up next", async ({ page }) => {
    await page.clock.setFixedTime(new Date("2027-02-20T09:00:00+05:30"));
    await page.goto("/#timeline");
    await waitSiteReady(page);
    await expect(card(page)).toHaveText("ગીત ગૂંજન");
  });
});

test.describe("share a personal invitation", () => {
  test.beforeEach(async ({ page }) => {
    await seenIntro(page);
    await captureOpen(page);
  });

  test("the link and message are addressed to the guest", async ({ page }) => {
    await page.goto("/#closing");
    await waitSiteReady(page);
    const sec = page.locator("#closing");
    await sec.scrollIntoViewIfNeeded();
    await expect(sec.locator(".ty-btn--share")).toHaveCSS("opacity", "1", { timeout: 15_000 });
    await sec.locator(".ty-btn--share").click();
    const dialog = page.locator("dialog.ty-share");
    await expect(dialog).toBeVisible();
    const origin = new URL(page.url()).origin;
    await expect(dialog.locator(".ty-share__url")).toHaveText(origin + "/");

    await dialog.getByLabel("કોના માટે? (વૈકલ્પિક)").fill("  પટેલ   પરિવાર ");
    const personal = `${origin}/?to=${encodeURIComponent("પટેલ પરિવાર").replace(/%20/g, "+")}`;
    // shown in Gujarati script; sent encoded
    await expect(dialog.locator(".ty-share__url")).toHaveText(`${origin}/?to=પટેલ પરિવાર`);
    await dialog.getByRole("button", { name: "વોટ્સએપ પર મોકલો" }).click();
    const text = (await lastOpened(page)).searchParams.get("text");
    expect(text.startsWith("પ્રિય પટેલ પરિવાર,\n\n🙏 શુભ લગ્ન આમંત્રણ 🙏")).toBe(true);
    expect(text).toContain(personal);

    // the personal link opens the kankotri with the name on it
    const guest = await page.context().newPage();
    await guest.goto(personal);
    await expect(guest.locator(".kk-title")).toHaveText("પ્રિય પટેલ પરિવાર", { timeout: 20_000 });
    await guest.close();
  });
});
