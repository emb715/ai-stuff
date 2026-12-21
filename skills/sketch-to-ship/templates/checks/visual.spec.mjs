// @ts-check
// Visual check: compares the agreed states with the baselines saved at the gate.
import { test, expect } from "@playwright/test";
import { config } from "./config.mjs";
import { baselines } from "./baselines.mjs";
import { open, urlFor } from "./lib.mjs";

for (const state of baselines) {
  test(`visual ${state.name}`, async ({ page }) => {
    test.skip(config.mode !== "mock", "baselines are taken on the demo");
    await config.setTheme(page, state.theme);
    await open(page, urlFor(state.route, { ...config.defaults, ...state.scenario }, { clock: "frozen" }));
    await expect(page).toHaveScreenshot(`${state.name}.png`, {
      fullPage: true,
      animations: "disabled",
      mask: [page.locator(config.ignoreSelector)],
    });
  });
}
