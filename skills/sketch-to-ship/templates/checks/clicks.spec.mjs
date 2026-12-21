// @ts-check
// Click check: on every route, press every enabled control in the main area,
// one per fresh page load. A click fails if it throws, blanks the screen, or
// changes nothing visible (URL, open dialogs, body text, aria state, input
// values). Controls inside a dialog are pressed after reopening the dialog.
import { test, expect } from "@playwright/test";
import { config, discoverRoutes } from "./config.mjs";
import { changedWithin, clickControl, layoutProblems, listControls, open, urlFor, visibleState, watchErrors } from "./lib.mjs";

const DIALOG = "[role=dialog]";

/**
 * @param {import("@playwright/test").Browser} browser
 * @param {string} url
 * @param {{ scope: string, index: number }[]} path clicks to replay; the last one is checked
 */
async function pressPath(browser, url, path) {
  const context = await browser.newContext();
  const page = await context.newPage();
  const errors = watchErrors(page);
  try {
    await open(page, url);
    for (const step of path.slice(0, -1)) {
      await clickControl(page, step.scope, step.index);
      await page.waitForTimeout(300);
    }
    const last = /** @type {{ scope: string, index: number }} */ (path.at(-1));
    const before = await visibleState(page);
    await clickControl(page, last.scope, last.index);
    const changed = await changedWithin(page, before, config.clickChangeMs);
    const blank = (await layoutProblems(page)).filter((problem) => problem.startsWith("blank screen"));
    const dialogControls = (await page.locator(DIALOG).count()) > 0 ? await listControls(page, DIALOG) : [];
    return { changed, problems: [...blank, ...errors], dialogControls };
  } finally {
    await context.close();
  }
}

for (const route of discoverRoutes()) {
  for (const persona of config.mode === "mock" ? config.clickAs : ["(seeded user)"]) {
    test(`clicks ${route} as ${persona}`, async ({ browser, page }) => {
      test.setTimeout(240_000);
      const url = urlFor(route, { ...config.defaults, as: persona }, { clock: "frozen" });
      await open(page, url);
      const controls = await listControls(page, config.mainSelector);
      /** @type {string[]} */
      const failures = [];

      for (const control of controls) {
        const path = [{ scope: config.mainSelector, index: control.index }];
        const result = await pressPath(browser, url, path);
        if (!result.changed) failures.push(`${control.label}: nothing visible changed`);
        for (const problem of result.problems) failures.push(`${control.label}: ${problem}`);

        // The control opened a dialog: press each dialog control on a fresh load.
        for (const inner of result.dialogControls) {
          const innerResult = await pressPath(browser, url, [...path, { scope: DIALOG, index: inner.index }]);
          const name = `${control.label} > ${inner.label}`;
          if (!innerResult.changed) failures.push(`${name}: nothing visible changed`);
          for (const problem of innerResult.problems) failures.push(`${name}: ${problem}`);
        }
      }
      test.info().annotations.push({ type: "controls", description: String(controls.length) });
      expect(failures, "controls that failed").toEqual([]);
    });
  }
}
