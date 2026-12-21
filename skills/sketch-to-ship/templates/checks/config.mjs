// @ts-check
// One place to describe the app to the checks. Edit this file, not the specs.
import { existsSync, readFileSync } from "node:fs";

/** @typedef {{ data?: string, net?: string, as?: string }} Scenario */

export const config = {
  /** "mock" runs against the demo; "real" against the product on a seeded backend. */
  mode: /** @type {"mock" | "real"} */ (process.env.CHECK_MODE === "real" ? "real" : "mock"),
  demoUrl: process.env.DEMO_URL ?? "http://localhost:5174",
  realUrl: process.env.REAL_URL ?? "http://localhost:5173",
  /** Optional: POSTed before each real-mode flow to reseed the backend. */
  realResetUrl: process.env.REAL_RESET_URL,
  /** Optional: Playwright storage state per persona for real mode, e.g. checks/.auth/admin.json. */
  realAuthDir: process.env.REAL_AUTH_DIR ?? "checks/.auth",

  /**
   * Product routes to check. Dynamic segments ($name) are filled from `params`.
   * With file-based routing, read them from the generated route tree instead.
   */
  routes: ["/items", "/items/$itemId"],
  /** Labs routes are read from this file (mock mode only). */
  labsFile: "src/mocks/labs.tsx",
  params: /** @type {Record<string, string>} */ ({ itemId: "item-0001" }),

  mainSelector: "main",
  /** Elements whose edges text must not cross. */
  cardSelector: "[data-card]",
  /** Ignored by the layout check, the click check and screenshots. */
  ignoreSelector: "#demo-toolbar",
  /** Controls the click check must not press (add the attribute in the app). */
  clickSkipSelector: "[data-check-skip]",

  themes: /** @type {const} */ (["light", "dark"]),
  /** How to switch theme. Default: the OS colour scheme the design system follows. */
  setTheme: async (/** @type {import("@playwright/test").Page} */ page, /** @type {"light" | "dark"} */ theme) => {
    await page.emulateMedia({ colorScheme: theme });
  },

  /** Keep in sync with src/mocks/scenarios.ts. The contract check fails on drift. */
  axes: {
    data: ["default", "empty", "large", "long-text"],
    net: ["ok", "loading", "slow", "5xx", "unreachable", "not-found", "write-fails"],
    as: ["signed-out", "viewer", "member", "admin"],
  },
  defaults: { data: "default", net: "ok", as: "member" },
  /**
   * "axes": vary one axis at a time, the others at their default (sum of axis sizes).
   * "full": every combination (product of axis sizes). Slow; use for a nightly run.
   */
  matrix: /** @type {"axes" | "full"} */ (process.env.CHECK_MATRIX === "full" ? "full" : "axes"),
  /** Personas the click check runs as. The most privileged one sees the most controls. */
  clickAs: ["admin"],

  /** Time to let a screen settle after load. Above the mock's 600 ms max latency. */
  settleMs: 900,
  /** How long a click has to produce a visible change. */
  clickChangeMs: 1500,
  a11yImpacts: ["critical"],
  /** Console errors matching these are not failures. */
  ignoreConsole: [/Download the React DevTools/],
};

export const baseUrl = config.mode === "real" ? config.realUrl : config.demoUrl;

/** Product routes, plus labs routes in mock mode. Runs at test collection, no server needed. */
export function discoverRoutes() {
  if (config.mode !== "mock" || !existsSync(config.labsFile)) return config.routes;
  const source = readFileSync(config.labsFile, "utf8");
  const labs = [...source.matchAll(/path:\s*"(\/labs\/[^"]+)"/g)].map((match) => /** @type {string} */ (match[1]));
  return [...config.routes, ...labs];
}
