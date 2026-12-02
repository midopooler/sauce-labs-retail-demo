// Appium tests for the Retail Demo Android app on a Sauce Labs real device.
// Credentials come from SAUCE_USERNAME and SAUCE_ACCESS_KEY. Region from SAUCE_REGION.
// Selectors: resource IDs (Compose testTags) and accessibility IDs only. No XPath.
import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { remote } from "webdriverio";
import { mkdirSync, writeFileSync } from "node:fs";

const region = process.env.SAUCE_REGION ?? "eu-central-1";
const build = `retail-demo-android-${process.env.BUILD_LABEL ?? "local"}`;

// Demo login built into the app (AuthenticationManager.kt). Not a real secret.
const DEMO_USER = "nyc-store-01@supermarket.com";
const DEMO_PASSWORD = "P@ssword1";

const byId = (id) => `android=new UiSelector().resourceId("${id}")`;
const byA11y = (label) => `~${label}`;

let driver;

// For real devices the WebDriver session ID is not the Sauce job ID.
// Look up the newest real-device job with this test's name instead.
async function printJobUrl(name) {
  const auth = Buffer.from(`${process.env.SAUCE_USERNAME}:${process.env.SAUCE_ACCESS_KEY}`).toString("base64");
  const res = await fetch(`https://api.${region}.saucelabs.com/v1/rdc/jobs?limit=10`, {
    headers: { Authorization: `Basic ${auth}` },
  });
  const job = (await res.json()).entities?.find((e) => e.name === name);
  if (job) console.log(`  Sauce job (${job.device_name} Android ${job.os_version}): https://app.${region}.saucelabs.com/tests/${job.id}`);
}

async function startSession(name) {
  driver = await remote({
    protocol: "https",
    hostname: `ondemand.${region}.saucelabs.com`,
    port: 443,
    path: "/wd/hub",
    user: process.env.SAUCE_USERNAME,
    key: process.env.SAUCE_ACCESS_KEY,
    logLevel: "warn",
    connectionRetryTimeout: 300_000,
    capabilities: {
      platformName: "Android",
      "appium:automationName": "UiAutomator2",
      "appium:app": "storage:filename=retail-demo-debug.apk",
      "appium:deviceName": "Samsung Galaxy.*|Google Pixel.*",
      "appium:autoGrantPermissions": true,
      "appium:newCommandTimeout": 180,
      "sauce:options": {
        appiumVersion: "latest",
        name,
        build,
        tags: ["retail-demo", "appium", "real-device"],
      },
    },
  });
}

async function login() {
  const user = await driver.$(byId("login_username"));
  await user.waitForDisplayed({ timeout: 60_000 });
  await user.setValue(DEMO_USER);
  await driver.$(byId("login_password")).setValue(DEMO_PASSWORD);
  await driver.$(byId("login_button")).click();
  // Inventory is the default tab after login.
  await driver.$(byId("inventory_search")).waitForDisplayed({ timeout: 30_000 });
}

beforeEach(async (t) => {
  await startSession(t.name);
});

afterEach(async (t) => {
  if (!driver) return;
  const passed = !t.error && t.passed !== false;
  try {
    if (!passed) {
      // Keep evidence locally next to the Sauce video and logs.
      const dir = "artifacts";
      mkdirSync(dir, { recursive: true });
      const slug = t.name.replace(/[^a-z0-9]+/gi, "-");
      writeFileSync(`${dir}/${slug}.xml`, await driver.getPageSource());
      await driver.saveScreenshot(`${dir}/${slug}.png`);
    }
    await driver.execute(`sauce:job-result=${passed ? "passed" : "failed"}`);
  } finally {
    await driver.deleteSession();
    driver = undefined;
    await printJobUrl(t.name).catch(() => {});
  }
});

test("store manager logs in and sees the bundled inventory", async () => {
  await login();

  // Inventory is sorted by name, so the first product should be on screen.
  const first = await driver.$(byA11y("AeroStride Runner"));
  await first.waitForDisplayed({ timeout: 30_000 });
  assert.ok(await driver.$(byId("inventory_search")).isDisplayed(), "search box should be visible");
});

test("searching for salmon shows only matching products", async () => {
  await login();
  await driver.$(byA11y("AeroStride Runner")).waitForDisplayed({ timeout: 30_000 });

  await driver.$(byId("inventory_search")).setValue("salmon");

  await driver.$(byA11y("Fresh Salmon")).waitForDisplayed({ timeout: 15_000 });
  await driver.$(byA11y("AeroStride Runner")).waitForDisplayed({ reverse: true, timeout: 15_000 });
});
