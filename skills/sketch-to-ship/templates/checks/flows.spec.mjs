// @ts-check
// Runs every named flow in checks/flows/*.flows.mjs, in the current mode.
// Each test title carries the acceptance criterion it proves, so the PR's
// spec table can be built from the report.
import { readdirSync } from "node:fs";
import { existsSync } from "node:fs";
import { test, expect } from "@playwright/test";
import { config } from "./config.mjs";
import { urlFor, watchErrors } from "./lib.mjs";

/**
 * @typedef {object} Flow
 * @property {string} name
 * @property {string} spec Acceptance criterion id, for example "AC-3".
 * @property {("mock" | "real")[]} modes
 * @property {import("./config.mjs").Scenario} [scenario]
 * @property {(ctx: { page: import("@playwright/test").Page, expect: typeof expect, goto: (route: string) => Promise<void> }) => Promise<void>} run
 */

const dir = new URL("./flows/", import.meta.url);
/** @type {Flow[]} */
const flows = [];
for (const file of readdirSync(dir).filter((name) => name.endsWith(".flows.mjs"))) {
  const module = await import(new URL(file, dir).href);
  flows.push(...module.flows);
}

for (const flow of flows) {
  const runs = flow.modes.includes(config.mode);
  test(`[${flow.spec}] ${flow.name}`, async ({ browser, request }) => {
    test.skip(!runs, `flow runs in ${flow.modes.join(", ")} only`);
    if (config.mode === "real" && config.realResetUrl) await request.post(config.realResetUrl);

    const persona = flow.scenario?.as ?? config.defaults.as;
    const authFile = `${config.realAuthDir}/${persona}.json`;
    const context = await browser.newContext(
      config.mode === "real" && existsSync(authFile) ? { storageState: authFile } : {},
    );
    const page = await context.newPage();
    const errors = watchErrors(page);
    const scenario = { ...config.defaults, ...flow.scenario };
    await flow.run({
      page,
      expect,
      goto: async (route) => {
        await page.goto(urlFor(route, scenario));
      },
    });
    expect(errors.filter((error) => error.includes("contract-violation") || error.startsWith("uncaught"))).toEqual([]);
    await context.close();
  });
}
