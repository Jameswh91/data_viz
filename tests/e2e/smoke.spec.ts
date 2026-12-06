import { test, expect, Page } from "@playwright/test";

// One real id of each kind, taken from the committed data (see data/matches, data/extras).
const MATCH = "/matches/3930158";
const TEAM = "/teams/germany";
const PLAYER = "/players/10955";

const PAGES: { name: string; path: string; heading: RegExp }[] = [
  { name: "home", path: "/", heading: /The tournament, as the data saw it/ },
  { name: "story", path: "/story", heading: /Spain won everything/ },
  { name: "matches", path: "/matches", heading: /Every match/ },
  { name: "teams", path: "/teams", heading: /best football/ },
  { name: "players", path: "/players", heading: /Scorers, creators/ },
];

// Collect anything the page shouts about while loading.
function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && errors.push(`console: ${m.text()}`));
  page.on("response", (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));
  return errors;
}

for (const p of PAGES) {
  test(`${p.name} loads with its heading, no errors, no sideways scroll`, async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(p.path);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(p.heading);
    await page.waitForLoadState("networkidle");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, "page scrolls sideways").toBeLessThanOrEqual(1);
    expect(errors).toEqual([]);
  });
}

test("a match page draws charts", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto(MATCH);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(await page.locator("main svg").count()).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});

test("a team page and a player page load", async ({ page }) => {
  const errors = watchErrors(page);
  for (const path of [TEAM, PLAYER]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }
  expect(errors).toEqual([]);
});

test("each position board lists players", async ({ page }) => {
  for (const grp of ["goalkeepers", "defenders", "midfielders", "forwards"]) {
    await page.goto(`/players/positions/${grp}`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await page.locator("main a[href^='/players/']").count(), grp).toBeGreaterThan(0);
  }
});

test("main navigation reaches every section", async ({ page }) => {
  await page.goto("/");
  for (const label of ["Story", "Matches", "Teams", "Players", "About"]) {
    await page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: label }).click();
    await expect(page).toHaveURL(new RegExp(`/${label.toLowerCase()}$`));
  }
});

test("an unknown page shows the not-found screen", async ({ page }) => {
  const res = await page.goto("/matches/does-not-exist");
  expect(res?.status()).toBe(404);
});

test("StatsBomb is credited in the footer on every page", async ({ page }) => {
  for (const p of PAGES) {
    await page.goto(p.path);
    await expect(page.locator("footer").getByRole("link", { name: /Hudl StatsBomb/ }).first()).toBeVisible();
  }
});
