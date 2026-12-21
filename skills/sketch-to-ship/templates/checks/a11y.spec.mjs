// @ts-check
// Basic accessibility scan per route and theme: no violations at the
// configured impact levels (critical by default).
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { config, discoverRoutes } from "./config.mjs";
import { open, urlFor } from "./lib.mjs";

for (const route of discoverRoutes()) {
  for (const theme of config.themes) {
    test(`a11y ${route} ${theme}`, async ({ page }) => {
      await config.setTheme(page, theme);
      await open(page, urlFor(route, config.defaults));
      const results = await new AxeBuilder({ page }).exclude(config.ignoreSelector).analyze();
      const serious = results.violations
        .filter((violation) => config.a11yImpacts.includes(violation.impact ?? ""))
        .map((violation) => `${violation.id}: ${violation.help} (${violation.nodes.length} nodes)`);
      expect(serious, "accessibility violations").toEqual([]);
    });
  }
}
