// @ts-check
import { defineConfig, devices } from "@playwright/test";
import { baseUrl, config } from "./config.mjs";

export default defineConfig({
  testDir: ".",
  testMatch: /.*\.spec\.mjs/,
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  snapshotPathTemplate: "{testDir}/__baselines__/{arg}{ext}",
  use: {
    baseURL: baseUrl,
    trace: "off",
    // Set CHROMIUM_PATH to use a Chromium that is already installed (for example in CI images).
    launchOptions: process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {},
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } } },
    // Mobile width runs the layout check only.
    { name: "mobile", testMatch: /layout\.spec\.mjs/, use: { ...devices["Pixel 7"] } },
  ],
  webServer:
    config.mode === "mock"
      ? { command: "npm run demo", url: config.demoUrl, reuseExistingServer: true, timeout: 60_000 }
      : undefined,
});
