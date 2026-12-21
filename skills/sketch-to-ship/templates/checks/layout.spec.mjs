// @ts-check
// Layout check: every route, theme and scenario renders without text spill,
// a blank screen, or an uncaught error.
//   Fast:  CHECK_SPEED=fast CHECK_ROUTES=/items  (default + empty data, desktop)
//   Full:  every scenario from config.matrix, desktop and mobile
import { test, expect } from "@playwright/test";
import { config, discoverRoutes } from "./config.mjs";
import { label, layoutProblems, open, scenarioList, urlFor, watchErrors } from "./lib.mjs";

const speed = process.env.CHECK_SPEED === "fast" ? "fast" : "full";
const only = process.env.CHECK_ROUTES?.split(",").filter(Boolean);
const routes = only?.length ? only : discoverRoutes();
const scenarios = config.mode === "real" ? [config.defaults] : scenarioList(speed);

for (const route of routes) {
  for (const theme of config.themes) {
    for (const scenario of scenarios) {
      test(`layout ${route} ${theme} ${label(scenario)}`, async ({ page }) => {
        const errors = watchErrors(page);
        await config.setTheme(page, theme);
        await open(page, urlFor(route, scenario));
        const problems = await layoutProblems(page);
        expect([...problems, ...errors], "layout problems").toEqual([]);
      });
    }
  }
}
