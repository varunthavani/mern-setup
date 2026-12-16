import { test, expect } from "@playwright/test";
import { seenIntro, waitSiteReady, watchErrors } from "./helpers.js";
import relatives from "../../src/config/relatives.js";

/*
 * The kankotri's details, in both languages: every ceremony's day, date, time
 * and host, every relative's name in its order and group, the venue and its
 * phone numbers. Expected values are written out here (not read from the
 * config) so a wrong edit to the config fails the test.
 */

const setLang = (page, lang) => page.addInitScript((l) => localStorage.setItem("wedding:lang", l), lang);

/** [gu title, en title, gu date line, gu time, en date line, en time, gu host, en host] — kankotri order */
const EVENTS = [
  ["ગીત ગૂંજન", "Geet Gunjan", "શનિવાર, 20 ફેબ્રુઆરી, 2027", "રાત્રે 8:30 કલાકે", "Saturday, 20 February 2027", "8:30 pm", "અ.સૌ. રસીલાબેન મનસુખભાઈ", "A.Sau. Rasilaben Mansukhbhai"],
  ["મંડપ મુહૂર્ત", "Mandap Muhurat", "રવિવાર, 21 ફેબ્રુઆરી, 2027", "સવારે 6:30 કલાકે", "Sunday, 21 February 2027", "6:30 am", "અ.સૌ. સંજનાબેન સાવનભાઈ", "A.Sau. Sanjanaben Savanbhai"],
  ["બેન - બનેવી", "Sisters & Brothers-in-law"],
  ["દાંડિયા રાસ", "Dandiya Raas", "રવિવાર, 21 ફેબ્રુઆરી, 2027", "રાત્રે 8:30 કલાકે", "Sunday, 21 February 2027", "8:30 pm", "અ.સૌ. વિલાસબેન નરેશભાઈ", "A.Sau. Vilasben Nareshbhai"],
  ["ભાણેજ", "Nephews"],
  ["ભોજન સમારંભ", "Bhojan Samarambh", "રવિવાર, 21 ફેબ્રુઆરી, 2027", "બપોરે 11:00 કલાકે", "Sunday, 21 February 2027", "11:00 am", "અ.સૌ. સરોજબેન રમેશભાઈ", "A.Sau. Sarojben Rameshbhai"],
  ["હસ્ત મેળાપ", "Hast Melap", "સોમવાર, 22 ફેબ્રુઆરી, 2027", "બપોરે 11:00 કલાકે", "Monday, 22 February 2027", "11:00 am", "અ.સૌ. વિલાસબેન મુકેશભાઈ", "A.Sau. Vilasben Mukeshbhai"],
  ["જાન પ્રસ્થાન", "Jaan Prasthan", "સોમવાર, 22 ફેબ્રુઆરી, 2027", "વહેલી સવારે 5:00 કલાકે", "Monday, 22 February 2027", "5:00 am", "અ.સૌ. દિવ્યાબેન હરસુખભાઈ", "A.Sau. Divyaben Harsukhbhai"],
];
const NAME_LISTS = {
  "ben-banevi": [["જીગ્નાબેન પ્રકાશકુમાર ચાવડા", "ભાવિકાબેન ચિરાગકુમાર સાદુળકા"], ["Jignaben Prakashkumar Chavda", "Bhavikaben Chiragkumar Sadulka"]],
  bhanej: [["ધ્રુવભાઈ", "દિવ્યાંશ"], ["Dhruvbhai", "Divyansh"]],
};

test.beforeEach(async ({ page }) => {
  await seenIntro(page);
});

for (const lang of ["gu", "en"]) {
  test(`${lang}: the eight kankotri entries, in order, with date, day, time and host`, async ({ page }) => {
    const errors = watchErrors(page);
    await setLang(page, lang);
    await page.goto("/#ceremonies");
    await waitSiteReady(page);
    const sec = page.locator("#ceremonies");
    await expect(sec.locator(".vidhi__title")).toHaveText(lang === "gu" ? "મંગલિક પ્રસંગો" : "Auspicious Ceremonies");
    await expect(sec.locator(".vidhi-card__label")).toHaveText(EVENTS.map((e) => (lang === "gu" ? e[0] : e[1])));

    const slides = sec.locator(".vidhi-slide");
    await expect(slides).toHaveCount(8);
    for (const [i, e] of EVENTS.entries()) {
      const slide = slides.nth(i);
      await expect(slide.locator(".vidhi-slide__title-gu")).toHaveText(e[0]);
      if (e.length === 2) {
        const id = await slide.getAttribute("id");
        const [gu, en] = NAME_LISTS[id.replace("ritual-", "")];
        await expect(slide.locator(".vidhi-slide__names li")).toHaveText(lang === "gu" ? gu : en);
        await expect(slide.locator(".vidhi-slide__facts")).toHaveCount(0);
        continue;
      }
      const [date, time, host] = lang === "gu" ? [e[2], e[3], e[6]] : [e[4], e[5], e[7]];
      await expect(slide.locator(".vidhi-slide__facts li")).toHaveText([date, time, host]);
    }
    expect(errors).toEqual([]);
  });

  test(`${lang}: the schedule lists the six dated ceremonies by day, in time order`, async ({ page }) => {
    await setLang(page, lang);
    await page.goto("/#timeline");
    await waitSiteReady(page);
    const sec = page.locator("#timeline");
    await expect(sec.locator(".tlx-day")).toHaveCount(3);
    const order = lang === "gu"
      ? ["ગીત ગૂંજન", "મંડપ મુહૂર્ત", "ભોજન સમારંભ", "દાંડિયા રાસ", "જાન પ્રસ્થાન", "હસ્ત મેળાપ"]
      : ["Geet Gunjan", "Mandap Muhurat", "Bhojan Samarambh", "Dandiya Raas", "Jaan Prasthan", "Hast Melap"];
    await expect(sec.locator(".tlx-card__name")).toHaveText(order);
    await expect(sec.locator(".tlx-card__host")).toHaveCount(6);
    await expect(sec).not.toContainText(lang === "gu" ? "તારીખ હવે પછી" : "to be announced");
  });

  test(`${lang}: every relative's name, in order and in its group`, async ({ page }) => {
    const errors = watchErrors(page);
    await setLang(page, lang);
    await page.goto("/#invitees");
    await waitSiteReady(page);
    const sec = page.locator("#invitees");
    const cards = sec.locator(".invitee-card");
    await expect(cards).toHaveCount(3);

    // the source's own counts, independent of the config
    const [mosal, darshan, sneh] = relatives;
    expect(mosal.names).toHaveLength(4);
    expect(darshan.names).toHaveLength(26);
    expect(sneh.groups.map((g) => g.names.length)).toEqual([5, 6, 6, 5]);
    expect(new Set(darshan.names.map((n) => n.gu)).size).toBe(26);

    await expect(cards.nth(0).locator(".invitee-card__title")).toContainText(lang === "gu" ? "મોસાળ પક્ષ" : "Mosal Paksh");
    await expect(cards.nth(0).locator(".invitee-names__name")).toHaveText(mosal.names.map((n) => n[lang]));
    await expect(cards.nth(1).locator(".invitee-card__title")).toContainText(lang === "gu" ? "દર્શનાભિલાષી" : "Eagerly Awaiting");
    await expect(cards.nth(1).locator(".invitee-names__name")).toHaveText(darshan.names.map((n) => n[lang]));
    await expect(cards.nth(1).locator(".invitee-names__no")).toHaveText(darshan.names.map((_, i) => String(i + 1)));
    await expect(cards.nth(2).locator(".invitee-card__title")).toContainText(lang === "gu" ? "લી. સ્નેહાધિન" : "Yours Affectionately");

    const fams = cards.nth(2).locator(".invitee-family");
    await expect(fams.locator(".invitee-family__no")).toHaveText(lang === "gu" ? ["૧.", "૨.", "૩.", "૪."] : ["1.", "2.", "3.", "4."]);
    for (const [i, g] of sneh.groups.entries()) {
      await expect(fams.nth(i).locator("li")).toHaveText(g.names.map((n) => n[lang]));
    }
    await expect(cards.nth(2).locator(".invitee-card__footer")).toHaveText(lang === "gu" ? "શ્રી ઉકાભાઈ તથા લીલાબાના જય શ્રી કૃષ્ણ..." : "Jai Shri Krishna from Shri Ukabhai and Lilaba...");

    // spot-check names against the kankotri text itself
    if (lang === "gu") {
      await expect(cards.nth(0).locator("li").first()).toContainText("સ્વ. ચંદુભાઈ નાનજીભાઈ ગોહિલ");
      await expect(cards.nth(1).locator("li").nth(15)).toContainText("હેતાશ નરેશભાઈ પાથર");
      await expect(cards.nth(1).locator("li").last()).toContainText("શ્રી ક્રીશ અનિલભાઈ પાથર");
      await expect(fams.nth(2).locator("li").nth(2)).toHaveText("સ્વ. ભીખાભાઈ ભુરાભાઈ પાથર");
      await expect(fams.nth(3).locator("li").last()).toHaveText("શ્રી જયંતિભાઈ મનજીભાઈ પાથર");
    }

    // nothing is cut off or spills sideways
    const clipped = await sec.evaluate((root) =>
      [...root.querySelectorAll(".invitee-card li, .invitee-card__title, .invitee-card__footer")]
        .filter((el) => el.scrollWidth > el.clientWidth + 1 || el.getBoundingClientRect().right > document.documentElement.clientWidth + 1)
        .map((el) => el.textContent)
    );
    expect(clipped).toEqual([]);
    expect(errors).toEqual([]);
  });

  test(`${lang}: the venue shows its hosts, address and three tap-to-call numbers`, async ({ page }) => {
    await setLang(page, lang);
    await page.goto("/#venue");
    await waitSiteReady(page);
    const sec = page.locator("#venue");
    await expect(sec.locator(".vn-card__hosts > span")).toHaveText(
      lang === "gu" ? ["શ્રી મુકેશભાઈ ઉકાભાઈ પાથર", "શ્રી ઉકાભાઈ હીરાભાઈ પાથર"] : ["Shri Mukeshbhai Ukabhai Pathar", "Shri Ukabhai Hirabhai Pathar"]
    );
    await expect(sec.locator(".vn-facts__address > span")).toHaveText(
      lang === "gu"
        ? ["અપરાસરા ચોક, સુથાર શેરી,", "ગામ – સરસઈ, તા. વિસાવદર,", "જિ. જૂનાગઢ."]
        : ["Aparasara Chowk, Suthar Sheri,", "Village – Sarsai, Ta. Visavadar,", "Dist. Junagadh."]
    );
    const phones = sec.locator("a.vn-phones__num");
    await expect(phones).toHaveText(["9909658738", "9712636204", "7201944748"]);
    expect(await phones.evaluateAll((as) => as.map((a) => a.getAttribute("href")))).toEqual(["tel:+919909658738", "tel:+919712636204", "tel:+917201944748"]);
  });

  test(`${lang}: kankotri sections hold no placeholder or other-language text`, async ({ page }) => {
    await setLang(page, lang);
    await page.goto("/#invitees");
    await waitSiteReady(page);
    const text = await page.evaluate(() =>
      ["ceremonies", "timeline", "venue", "invitees"]
        .map((id) => document.getElementById(id))
        .map((sec) => {
          const copy = sec.cloneNode(true);
          // the ceremony slides intentionally carry both names of the ceremony
          copy.querySelectorAll(".vidhi-slide__title, .visually-hidden").forEach((el) => el.remove());
          return copy.textContent;
        })
        .join("\n")
    );
    expect(text).not.toMatch(/\[|\]|SAMPLE/);
    if (lang === "gu") expect(text.match(/[A-Za-z]+/g)).toBeNull();
    else expect(text.match(/[઀-૿]+/g)).toBeNull();
  });
}

test("switching language keeps the reader's place", async ({ page }) => {
  await page.goto("/#invitees");
  await waitSiteReady(page);
  const buttons = page.locator(".lang-switch button");
  // read the lower family list, with the long name lists above the reading line
  await page.locator("#invitees .invitee-family").nth(2).scrollIntoViewIfNeeded();
  // put that family's names on the reading line (35% down the screen)
  await page.evaluate(() => {
    const li = document.querySelectorAll("#invitees .invitee-family")[2].querySelector("li:nth-child(2)");
    window.scrollBy(0, Math.round(li.getBoundingClientRect().top - window.innerHeight * 0.35 + 4));
  });
  await page.waitForTimeout(300);
  for (const label of ["EN", "ગુ", "EN"]) {
    // the name on the reading line stays on it
    const before = await page.evaluate(() => {
      const el = document.elementFromPoint(window.innerWidth / 2, window.innerHeight * 0.35);
      window.__probe = el;
      return el.getBoundingClientRect().top;
    });
    await buttons.filter({ hasText: label }).click();
    await page.waitForTimeout(1200);
    const after = await page.evaluate(() => window.__probe.getBoundingClientRect().top);
    expect(Math.abs(after - before)).toBeLessThan(30);
  }
});
