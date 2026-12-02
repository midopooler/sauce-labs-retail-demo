# Retail demo on Sauce Labs, driven from Claude Code

This repo tests the Couchbase Lite Retail Demo on Sauce Labs. It has a Playwright suite for the web app and an Appium suite for the Android app on a real device. Claude Code wrote and ran every test, deployed the app, injected a bug, read the failure from Sauce, fixed it and showed green again. The whole loop ran on a Sauce free trial in the EU Central 1 data center. The friction log records every point where the trial or docs slowed us down.

![Bug caught on Sauce: header says 1 low stock, card shows no badge](docs/bug-sauce-failure.png)

## Results

| Step | Suite | Platform | Result | Sauce job |
|---|---|---|---|---|
| 1. Baseline | Web, 3 Playwright tests | Chrome 153, Windows 11 | Pass 3/3 | [job](https://app.eu-central-1.saucelabs.com/tests/fa5ba1f0364b44968209818f8b019def) |
| 2. Baseline | Android, login and inventory | Samsung Galaxy S23 FE, Android 16, real device | Pass | [job](https://app.eu-central-1.saucelabs.com/tests/6064220ef7c349a3a546ebb7be075d2d) |
| 2. Baseline | Android, search | Samsung Galaxy S23 FE, Android 16, real device | Pass | [job](https://app.eu-central-1.saucelabs.com/tests/1f810fcae1ed4d65ba27f80a9180ffec) |
| 3. Bug injected | Web, 3 Playwright tests | Chrome 153, Windows 11 | Fail 2/3 | [job](https://app.eu-central-1.saucelabs.com/tests/31e3cbfd9e5947c38dd4fdf9eca92b62) |
| 4. Bug fixed | Web, 3 Playwright tests | Chrome 153, Windows 11 | Pass 3/3 | [job](https://app.eu-central-1.saucelabs.com/tests/0e502927c5b04d979000d1ef820f9893) |

Sauce job pages need a Sauce login to open. Real-device jobs cannot be shared outside the account at all, because Sauce supports sharing only for virtual-device jobs. These frames are taken from the two real-device job videos:

![Android real device on Sauce: login, inventory, search for salmon](docs/android-real-device.png)

Every run, including two failed first tries caused by test setup, is in [docs/RESULTS.md](docs/RESULTS.md).

## What the tests check

Web (`tests/web/tests/inventory.spec.ts`), against https://midopooler.github.io/couchbase-lite-retail-demo/:

1. An associate logs in and sees all 16 items in 4 categories, with 0 low stock.
2. Searching "juice" shows exactly Apple, Cranberry and Orange Juice.
3. Lowering Cranberry Juice from 12 to 10 shows a "Low Stock" badge and "1 low stock" in the header.

Android (`tests/android/tests/inventory.test.js`), on a real device:

1. The store manager logs in and the bundled inventory loads.
2. Searching "salmon" shows Fresh Salmon and hides other products.

Selectors are roles, labels, test IDs, resource IDs and accessibility IDs. There is no XPath.

## The bug demo

1. A commit that looks like a clean refactor moved the low-stock threshold into a constant. It used `<` on the item card, while the header still counts `<=`. At exactly 10 units the header says "1 low stock" but the card shows no badge.
2. The Playwright suite on Sauce failed on test 3. The other two passed.
3. Diagnosis came from the Sauce job artifacts: the failure screenshot and the page snapshot showed the header and card disagreeing at 10. The branch diff confirmed `<` against `<=`.
4. The hosted Sauce MCP server confirmed the failed job from Claude Code. It could not explain the failure: the job error field was empty, and Failure Analysis and Insights had no data for it yet. Details are in the friction log.
5. The fix makes the card and the header share one `isLowStock()` helper, so they cannot drift apart again. Sauce went green.

| Before | After |
|---|---|
| ![Bug](docs/bug-sauce-failure.png) | ![Fixed](docs/bug-fixed.png) |

## How to run

You need Node 20 or later, a Sauce Labs account and the GitHub CLI for deploys.

```bash
cp .env.example .env   # add SAUCE_USERNAME, SAUCE_ACCESS_KEY and SAUCE_REGION
```

Web, locally. This starts the app from `../../app/web`:

```bash
cd tests/web && npm install && npx playwright install chromium && npm test
```

Web, on Sauce:

```bash
cd tests/web && set -a && . ../../.env && set +a && npx saucectl run
```

Android, on a Sauce real device. First build the APK from the `android-sauce-demo` branch with JDK 17 (`./gradlew assembleDebug`), then upload it:

```bash
curl -u "$SAUCE_USERNAME:$SAUCE_ACCESS_KEY" -X POST "https://api.eu-central-1.saucelabs.com/v1/storage/upload" -F "payload=@app-debug.apk" -F "name=retail-demo-debug.apk"
```

```bash
cd tests/android && npm install && set -a && . ../../.env && set +a && npm test
```

Deploy any branch of the web app to GitHub Pages, and call the Sauce MCP server without any client setup:

```bash
scripts/deploy-pages.sh
```

```bash
scripts/sauce-mcp.sh tools/call '{"name":"get_job_details","arguments":{"job_id":"<job id>"}}'
```

The app checkouts in `./app` and `./app-android` are not part of this repo. Clone the fork into those folders to run everything end to end.

## Every change to the app

All changes live on branches of the fork https://github.com/midopooler/couchbase-lite-retail-demo. Nothing was changed on `main`.

Web, branch [`sauce-demo`](https://github.com/midopooler/couchbase-lite-retail-demo/tree/sauce-demo) (based on the fork's `main`, which has a standalone mock-data web app):

- `web/src/components/InventoryItem.tsx`: `aria-label`s on the icon-only +/- buttons, `data-testid` on each item card and on the count.
- `web/src/App.tsx`: router `basename` from `import.meta.env.BASE_URL`, so the app works under the GitHub Pages subpath.

Web, branch [`bug/cart-total`](https://github.com/midopooler/couchbase-lite-retail-demo/tree/bug/cart-total) (based on `sauce-demo`):

- Commit `6dac752`: the deliberate bug, a threshold constant used with `<` instead of `<=`.
- Commit `8353942`: the fix, a shared `isLowStock()` in `web/src/lib/stock.ts`, used by `InventoryItem.tsx` and `pages/Inventory.tsx`.

Android, branch [`android-sauce-demo`](https://github.com/midopooler/couchbase-lite-retail-demo/tree/android-sauce-demo) (based on upstream `couchbase-examples/main`, because the fork's `main` has no Kotlin app):

- `AppConfig.kt`: local dataset seeding on, App Services sync off, P2P sync off. No Capella backend is needed, and cloud devices get no permission prompts.
- `DatabaseManager.kt`: seed the logged-in store's data after login when sync is off.
- `LoginScreen.kt`, `InventoryScreen.kt`: Compose `testTag`s on the username, password, sign-in button and search box.
- `MainActivity.kt`: `testTagsAsResourceId = true`, so Appium sees those tags as resource IDs.

## Repo layout

- `tests/web`: Playwright suite and `.sauce/config.yml` for saucectl.
- `tests/android`: Appium suite with WebdriverIO and Node's test runner.
- `scripts`: Pages deploy and Sauce MCP helper.
- `docs`: screenshots and the full run log.
- [FRICTION_LOG.md](FRICTION_LOG.md): timestamped trial friction and 5 suggestions.
- [DEMO_SCRIPT.md](DEMO_SCRIPT.md): 2-minute voiceover for the screen recording.

Credentials are read only from `SAUCE_USERNAME` and `SAUCE_ACCESS_KEY`. `.env`, APKs and test artifacts are git-ignored.
