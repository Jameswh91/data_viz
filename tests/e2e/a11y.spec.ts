import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// Fails on serious and critical axe violations (WCAG 2.x A/AA) on the main pages.
//
// KNOWN_ISSUES is the baseline found when this suite was first run. It is a backlog, not a licence:
// a rule listed here is tolerated on that page only, and any other serious/critical rule fails the build.
// Fix an issue, then delete its line.
const KNOWN_ISSUES: Record<string, string[]> = {
  "/": ["nested-interactive"], // chart <svg> with role/tabindex that contains focusable children
  "/story": ["aria-prohibited-attr", "label-content-name-mismatch"], // match links: aria-label doesn't contain the visible text
  "/matches": ["label-content-name-mismatch"],
  "/matches/3930158": ["nested-interactive"],
  "/teams": ["nested-interactive"],
  "/teams/germany": ["color-contrast", "label-content-name-mismatch", "nested-interactive", "scrollable-region-focusable"],
  "/players": ["nested-interactive"],
  "/players/10955": ["aria-prohibited-attr", "color-contrast", "nested-interactive"], // aria-label on <g> in the radar
  "/about": [],
};

for (const [path, known] of Object.entries(KNOWN_ISSUES)) {
  test(`axe: ${path}`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    const fresh = results.violations
      .filter((v) => (v.impact === "serious" || v.impact === "critical") && !known.includes(v.id))
      .map((v) => `${v.id} (${v.impact}): ${v.nodes.length} element(s), e.g. ${v.nodes[0]?.target.join(" ")}`);
    expect(fresh).toEqual([]);
  });
}
