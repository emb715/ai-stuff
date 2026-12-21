// @ts-check
// Shared helpers for the checks. Small on purpose: read it before trusting it.
import { config } from "./config.mjs";

/** @typedef {import("@playwright/test").Page} Page */
/** @typedef {import("./config.mjs").Scenario} Scenario */

/** Fills $name segments. */
export function resolveRoute(/** @type {string} */ route) {
  return route.replace(/\$([A-Za-z0-9_]+)/g, (/** @type {string} */ _, /** @type {string} */ name) => {
    const value = config.params[name];
    if (!value) throw new Error(`No fixture for $${name} in checks/config.mjs params (route ${route})`);
    return value;
  });
}

/** URL for a route under a scenario. Real mode ignores scenarios. */
export function urlFor(/** @type {string} */ route, /** @type {Scenario} */ scenario = {}, extra = {}) {
  const url = new URL(resolveRoute(route), "http://x");
  if (config.mode === "mock") {
    for (const [key, value] of Object.entries({ ...scenario, ...extra })) {
      if (value) url.searchParams.set(key, value);
    }
  }
  return url.pathname + url.search;
}

/** The scenarios to run. "fast" is default and empty data only. */
export function scenarioList(/** @type {"fast" | "full"} */ speed) {
  const d = config.defaults;
  if (speed === "fast") return [{ ...d }, { ...d, data: "empty" }];
  if (config.matrix === "full") {
    const out = [];
    for (const data of config.axes.data)
      for (const net of config.axes.net) for (const as of config.axes.as) out.push({ data, net, as });
    return out;
  }
  const seen = new Set();
  const out = [];
  for (const [axis, values] of Object.entries(config.axes)) {
    for (const value of values) {
      const scenario = { ...d, [axis]: value };
      const key = JSON.stringify(scenario);
      if (!seen.has(key)) seen.add(key), out.push(scenario);
    }
  }
  return out;
}

export function label(/** @type {Scenario} */ scenario) {
  return `data=${scenario.data} net=${scenario.net} as=${scenario.as}`;
}

/** Collects uncaught errors and console errors on a page. */
export function watchErrors(/** @type {Page} */ page) {
  /** @type {string[]} */
  const errors = [];
  page.on("pageerror", (error) => errors.push(`uncaught: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    const text = message.text();
    if (config.ignoreConsole.some((pattern) => pattern.test(text))) return;
    // Failed requests are expected under 5xx/not-found scenarios; the screen
    // must handle them, which the layout check sees. Contract violations are not.
    if (/Failed to load resource/.test(text)) return;
    errors.push(`console: ${text}`);
  });
  return errors;
}

/** Opens a URL and waits for it to settle. */
export async function open(/** @type {Page} */ page, /** @type {string} */ url) {
  await page.goto(url, { waitUntil: "load" });
  await page.waitForTimeout(config.settleMs);
}

/** Text spill, text past a card edge, and a blank main area. Runs in the page. */
export async function layoutProblems(/** @type {Page} */ page) {
  return page.evaluate(({ mainSelector, cardSelector, ignoreSelector }) => {
    /** @type {string[]} */
    const problems = [];
    const describe = (/** @type {Element} */ el) => {
      const cls = typeof el.className === "string" && el.className.trim() ? `.${el.className.trim().split(/\s+/).join(".")}` : "";
      return `<${el.tagName.toLowerCase()}${cls}> "${(el.textContent ?? "").trim().slice(0, 50)}"`;
    };
    const ignored = (/** @type {Element} */ el) => Boolean(ignoreSelector && el.closest(ignoreSelector));

    const main = document.querySelector(mainSelector);
    if (!main || !(main instanceof HTMLElement) || main.innerText.trim() === "") {
      problems.push(`blank screen: ${mainSelector} has no visible text`);
    }
    if (document.documentElement.scrollWidth > window.innerWidth + 1) {
      problems.push(`page scrolls sideways: ${document.documentElement.scrollWidth}px wide in a ${window.innerWidth}px window`);
    }

    // 1. Elements whose content is wider than their box, with overflow visible.
    /** @type {HTMLElement[]} */
    const spilled = [];
    for (const el of document.body.querySelectorAll("*")) {
      if (!(el instanceof HTMLElement) || ignored(el)) continue;
      if (!el.textContent?.trim() || el.clientWidth === 0) continue;
      const style = getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden" || style.display === "inline") continue;
      if (style.overflowX !== "visible") continue; // clipping or scrolling on purpose
      if (el.scrollWidth > el.clientWidth + 1) spilled.push(el);
    }
    // Report the deepest element only, not every ancestor.
    for (const el of spilled) {
      if (!spilled.some((other) => other !== el && el.contains(other))) {
        problems.push(`text spills out of ${describe(el)} (${el.scrollWidth}px in ${el.clientWidth}px)`);
      }
    }

    // 2. Text whose visible part crosses a card edge.
    for (const card of document.querySelectorAll(cardSelector)) {
      if (ignored(card)) continue;
      const box = card.getBoundingClientRect();
      const walker = document.createTreeWalker(card, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const node = walker.currentNode;
        if (!node.textContent?.trim() || !node.parentElement) continue;
        // Visible right edge: clipped by any clipping ancestor inside the card.
        let clipRight = Infinity;
        for (let el = /** @type {HTMLElement | null} */ (node.parentElement); el && el !== card; el = el.parentElement) {
          if (getComputedStyle(el).overflowX !== "visible") clipRight = Math.min(clipRight, el.getBoundingClientRect().right);
        }
        const range = document.createRange();
        range.selectNodeContents(node);
        for (const rect of range.getClientRects()) {
          if (Math.min(rect.right, clipRight) > box.right + 1) {
            problems.push(`text crosses the card edge: "${node.textContent.trim().slice(0, 50)}"`);
            break;
          }
        }
      }
    }
    return [...new Set(problems)];
  }, { mainSelector: config.mainSelector, cardSelector: config.cardSelector, ignoreSelector: config.ignoreSelector });
}

/** Everything a person could see change after a click. */
export async function visibleState(/** @type {Page} */ page) {
  return page.evaluate((ignoreSelector) => {
    const ignored = (/** @type {Element} */ el) => Boolean(ignoreSelector && el.closest(ignoreSelector));
    const states = [...document.querySelectorAll("[aria-pressed],[aria-selected],[aria-checked],[aria-expanded]")]
      .filter((el) => !ignored(el))
      .map((el) => ["aria-pressed", "aria-selected", "aria-checked", "aria-expanded"].map((a) => el.getAttribute(a)).join("|"));
    const inputs = [...document.querySelectorAll("input, select, textarea")]
      .filter((el) => !ignored(el))
      .map((el) => (el instanceof HTMLInputElement && (el.type === "checkbox" || el.type === "radio") ? String(el.checked) : /** @type {HTMLInputElement} */ (el).value));
    const toolbar = ignoreSelector ? document.querySelector(ignoreSelector) : null;
    const text = document.body.innerText.replace(toolbar instanceof HTMLElement ? toolbar.innerText : "\u0000", "");
    return JSON.stringify({
      url: location.pathname + location.search + location.hash,
      dialogs: document.querySelectorAll("[role=dialog],dialog[open]").length,
      text,
      states,
      inputs,
    });
  }, config.ignoreSelector);
}

const CONTROL_SELECTOR = [
  "button",
  "[role=button]",
  "[role=tab]",
  "[role=switch]",
  "input[type=checkbox]",
  "input[type=radio]",
  "a[href]",
  "summary",
].join(",");

/**
 * Enabled, visible controls in a scope, in document order. Returned as
 * indexes plus labels, so a fresh page load can find control N again.
 */
export async function listControls(/** @type {Page} */ page, /** @type {string} */ scope) {
  return page.evaluate(({ scope, selector, skip }) => {
    const root = document.querySelector(scope);
    if (!root) return [];
    return [...root.querySelectorAll(selector)]
      .filter((el) => {
        if (!(el instanceof HTMLElement)) return false;
        if (skip && el.closest(skip)) return false;
        if (el.matches(":disabled") || el.getAttribute("aria-disabled") === "true") return false;
        if (el instanceof HTMLAnchorElement && new URL(el.href, location.href).origin !== location.origin) return false;
        const rect = el.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0 && getComputedStyle(el).visibility !== "hidden";
      })
      .map((el, index) => ({
        index,
        label: `${el.tagName.toLowerCase()} "${(el.getAttribute("aria-label") ?? el.textContent ?? "").trim().slice(0, 40)}"`,
      }));
  }, { scope, selector: CONTROL_SELECTOR, skip: config.clickSkipSelector });
}

/** Clicks control N of a scope (same filtering as listControls). */
export async function clickControl(/** @type {Page} */ page, /** @type {string} */ scope, /** @type {number} */ index) {
  const handle = await page.evaluateHandle(({ scope, selector, skip, index }) => {
    const root = document.querySelector(scope);
    const all = root
      ? [...root.querySelectorAll(selector)].filter((el) => {
          if (!(el instanceof HTMLElement)) return false;
          if (skip && el.closest(skip)) return false;
          if (el.matches(":disabled") || el.getAttribute("aria-disabled") === "true") return false;
          if (el instanceof HTMLAnchorElement && new URL(el.href, location.href).origin !== location.origin) return false;
          const rect = el.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0 && getComputedStyle(el).visibility !== "hidden";
        })
      : [];
    return all[index] ?? null;
  }, { scope, selector: CONTROL_SELECTOR, skip: config.clickSkipSelector, index });
  const element = handle.asElement();
  if (!element) throw new Error(`control ${index} not found in ${scope} after reload`);
  await element.click();
}

/** Waits until the visible state differs from `before`. Returns true if it did. */
export async function changedWithin(/** @type {Page} */ page, /** @type {string} */ before, /** @type {number} */ ms) {
  const deadline = Date.now() + ms;
  while (Date.now() < deadline) {
    if ((await visibleState(page)) !== before) return true;
    await page.waitForTimeout(100);
  }
  return false;
}
