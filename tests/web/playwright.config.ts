import { defineConfig, devices } from "@playwright/test";

// BASE_URL points at the app under test.
// Local default: the Vite dev server started below.
// On Sauce: the public GitHub Pages URL, set in .sauce/config.yml.
const baseURL = process.env.BASE_URL ?? "http://localhost:8080/";
const isLocal = baseURL.includes("localhost");

export default defineConfig({
  testDir: "./tests",
  timeout: 30_000,
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL,
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  // Sauce's runner passes --browser itself, and Playwright rejects --browser
  // when projects are defined. So define projects only for local runs.
  projects: process.env.SAUCE_VM ? undefined : [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: isLocal
    ? {
        command: "npm run dev -- --port 8080 --strictPort",
        cwd: "../../app/web",
        url: baseURL,
        reuseExistingServer: true,
        timeout: 60_000,
      }
    : undefined,
});
