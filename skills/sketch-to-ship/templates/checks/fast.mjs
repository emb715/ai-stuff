// @ts-check
// The fast check, run after each live change (seconds, not minutes):
//   node checks/fast.mjs /items        layout of one route + boundary lint
//   node checks/fast.mjs               every route
// Default and empty data, light and dark, desktop width.
import { spawnSync } from "node:child_process";

const routes = process.argv.slice(2);

/** @param {string} command @param {string[]} args @param {Record<string, string>} [env] */
function run(command, args, env = {}) {
  const result = spawnSync(command, args, { stdio: "inherit", env: { ...process.env, ...env } });
  return result.status ?? 1;
}

const lint = run("npx", ["eslint", "src"]);
const layout = run(
  "npx",
  ["playwright", "test", "-c", "checks/playwright.config.mjs", "layout", "--project=desktop"],
  { CHECK_SPEED: "fast", CHECK_ROUTES: routes.join(",") },
);
process.exit(lint || layout);
