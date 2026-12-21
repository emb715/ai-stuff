// @ts-check
// The agreed states, saved as screenshot baselines at the gate
// (`npm run baselines`) and compared on every full run after it.
// Add one entry per state the person signed off.

/** @type {{ name: string, route: string, scenario: import("./config.mjs").Scenario, theme: "light" | "dark" }[]} */
export const baselines = [
  { name: "items-default-light", route: "/items", scenario: {}, theme: "light" },
  { name: "items-default-dark", route: "/items", scenario: {}, theme: "dark" },
  { name: "items-empty-light", route: "/items", scenario: { data: "empty" }, theme: "light" },
  { name: "items-loading-light", route: "/items", scenario: { net: "loading" }, theme: "light" },
  { name: "items-error-light", route: "/items", scenario: { net: "5xx" }, theme: "light" },
  { name: "items-viewer-light", route: "/items", scenario: { as: "viewer" }, theme: "light" },
  { name: "item-not-found-light", route: "/items/$itemId", scenario: { net: "items.get:not-found" }, theme: "light" },
];
