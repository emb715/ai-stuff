// @ts-check
// Contract check. Mock mode: every endpoint has a handler and a backend note,
// the scenario axes in checks/config.mjs match the demo, and no mock response
// breaks its schema. Real mode: no real response breaks its schema. The typed
// client validates every response and logs "contract-violation" when one
// fails; seeds are validated when the demo loads.
import { test, expect } from "@playwright/test";
import { config, discoverRoutes } from "./config.mjs";
import { open, urlFor, watchErrors } from "./lib.mjs";

test("coverage: every endpoint has a handler and a backend note", async ({ page }) => {
  test.skip(config.mode !== "mock", "mock mode only");
  await open(page, urlFor(config.routes[0] ?? "/", config.defaults));
  const coverage = await page.evaluate(() => window.__demo?.coverage());
  expect(coverage, "window.__demo is missing: is this the demo build?").toBeTruthy();
  expect(coverage).toEqual({ missingHandler: [], missingBackendNote: [] });
});

test("scenario axes in checks/config.mjs match the demo", async ({ page }) => {
  test.skip(config.mode !== "mock", "mock mode only");
  await open(page, "/");
  const axes = await page.evaluate(() => window.__demo?.axes);
  expect(axes).toEqual(config.axes);
});

for (const route of discoverRoutes()) {
  for (const data of config.mode === "mock" ? config.axes.data : ["(seeded)"]) {
    test(`responses match the contract: ${route} data=${data}`, async ({ page }) => {
      const errors = watchErrors(page);
      await open(page, urlFor(route, { ...config.defaults, data }));
      expect(errors.filter((error) => /contract-violation|does not match the contract/.test(error))).toEqual([]);
    });
  }
}
