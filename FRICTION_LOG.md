# Friction log

Timestamped notes on every point where the Sauce Labs free trial, its docs or the setup slowed us down.
Times are IST. Each line says what happened, how long it cost and what we did.

## Log

| Time (IST) | Area | What happened | Cost | Resolution |
|---|---|---|---|---|
| 2026-12-02 00:26 | App prep (not Sauce) | The fork's `main` is 212 commits behind upstream. Its `Android/` folder holds an Xcode project, not Kotlin. | 5 min | Used the fork's standalone web for Playwright and upstream's Kotlin app for Appium, each on its own branch. |
| 2026-12-02 00:26 | App prep (not Sauce) | Upstream web and Android both expect a Capella App Services backend. Web cannot log in without it. | 5 min | Web: fork's mock-data build. Android: turned on the app's own local seeding flag and turned off sync. |
| 2026-12-02 00:30 | Sauce trial onboarding | Logged-in trial user could not find which data-center region the account is in. Region matters for every API, saucectl and Appium endpoint. | 5 min | Found via the browser: app.saucelabs.com (US West) loads for a logged-in EU user but shows "You currently do not have access to this data center" plus a "Change Data Center" link. Account is EU Central 1. |
| 2026-12-02 00:33 | Sauce trial onboarding | The default URL app.saucelabs.com does not redirect an EU account to its region. The user lands on a page they cannot use, and the region is only named in a small notice. | 2 min | Saved SAUCE_REGION=eu-central-1 in .env. All endpoints must use the eu-central-1 hosts. |
| 2026-12-02 00:34 | Docs: free trial | No docs page lists free-trial limits (minutes, concurrency, real devices, AI features). Found them only by calling the concurrency API: 1 real device and 3 VMs at a time. | 5 min | Used the REST API `/rest/v1.2/users/{user}/concurrency` on the EU host. |
| 2026-12-02 00:34 | Docs: Playwright | The Playwright quickstart page looks years old, while the main Playwright page is recent. A new user cannot tell which one is current. | 3 min | Followed the main page and the YAML reference. saucectl with `.sauce/config.yml` is still the documented path. |
| 2026-12-02 00:34 | Docs: Playwright | The docs do not say how saucectl reports job URLs, so it is unclear how to collect links for a report. | 2 min | Resolved: saucectl prints the job URL on suite start and the build link at the end. |
| 2026-12-02 00:34 | Docs: Sauce MCP | The Claude Code setup needs a hand-built Base64 `Authorization` header. The docs suggest a `SAUCE_AUTH_TOKEN` variable, but the config snippets never use it. | 3 min | `scripts/sauce-mcp.sh` builds the header from `SAUCE_USERNAME` and `SAUCE_ACCESS_KEY` at call time. |
| 2026-12-02 00:34 | Docs: Sauce MCP | Failure Analysis (`get_root_causes`) and Test Authoring are listed as paid Enterprise add-ons. The docs do not say what a trial user gets from the MCP. | 3 min | Tested in the bug demo: all 51 tools were listed and the ones we called answered. See the 11:27 to 11:30 rows. |
| 2026-12-02 00:36 | App prep (not Sauce) | The web app's +/- buttons are icon-only with no accessible name, so tests could not target them by role. | 2 min | Added `aria-label`s and `data-testid`s on the `sauce-demo` branch. |
| 2026-12-02 00:39 | GitHub Pages (not Sauce) | The fork already had legacy Pages on, serving an old Jekyll build of `main`. Switching the source to `gh-pages` did not start a new build. | 4 min | Triggered a build with `gh api -X POST .../pages/builds`. |
| 2026-12-02 00:43 | saucectl + Playwright | First Sauce run failed: "Cannot use --browser option when configuration file defines projects." saucectl passes `--browser` from `params.browserName`, which clashes with the standard Playwright `projects` setup that `npm init playwright` generates. The error only shows with `--show-console-log` or on the job page. | 3 min | Defined `projects` only for local runs, using a `SAUCE_VM` env var set in `.sauce/config.yml`. |
| 2026-12-02 00:44 | saucectl + Playwright | First green run on Sauce: 3/3 passed in 10 s on Chrome / Windows 11. Time from valid credentials to first green: about 15 min, including writing the tests. | none | |
| 2026-12-02 00:46 | Android build (not Sauce) | Debug APK is 295 MB because of bundled ML models. Upload to EU App Storage still took only 25 s. | none | |
| 2026-12-02 00:49 | Appium (own mistake) | `node --test tests/` does not accept a folder on Node 23. | 1 min | Used a glob pattern. |
| 2026-12-02 00:50 | Appium on real devices | First device run failed: the bottom tab label "Inventory" is not exposed as an accessibility ID in Compose. The test error alone did not say why. | 6 min | Device log on the Sauce job showed "Login successful", so the app was fine and the selector was wrong. Switched to a testTag resource ID. |
| 2026-12-02 00:52 | Sauce real-device API | The Appium session ID that WebDriverIO returns is not the Sauce job ID for real devices, so `app.../tests/<sessionId>` links are wrong. The VM docs pattern does not carry over. | 4 min | Looked up the job by name with `GET /v1/rdc/jobs`. Test now prints the correct link. |
| 2026-12-02 00:52 | Sauce real-device API | Job and log endpoints are not linked from the job page. `/v1/rdc/jobs/{id}/deviceLogs` and `/appiumLogs` worked, but had to be guessed from the API reference. | 3 min | Used them to diagnose the failure from Claude Code. |
| 2026-12-02 00:53 | Appium on real devices | First green real-device run: 2/2 passed on Samsung Galaxy S23 FE, Android 16. Each test took 45 to 55 s including device allocation and a 295 MB install. | none | |
| 2026-12-02 11:27 | Sauce MCP | The hosted MCP server worked on the free trial with no client install: 51 tools over plain HTTP with Basic auth and `X-Sauce-Region: EU_CENTRAL`. `get_job_details` confirmed the failure. | 3 min | Called it from Claude Code with `scripts/sauce-mcp.sh`. |
| 2026-12-02 11:27 | Sauce MCP, failure diagnosis | For a failed Playwright job, `get_job_details` has `error: null` and `get_log_json_file` returns `[]`. The assertion message, screenshot and page snapshot exist only as job assets, so the MCP alone could not say why the job failed. | 5 min | Diagnosed from the saucectl artifacts instead: `test-failed-1.png` and `error-context.md` showed "1 low stock" in the header but no badge on the card at 10. |
| 2026-12-02 11:28 | Sauce MCP, Failure Analysis | `get_root_causes` returned no results for the failed build, and `get_errors` returned 0 errors. Unclear whether Failure Analysis is off on the trial or needs more history. | 2 min | Logged. Worth asking Sauce. |
| 2026-12-02 11:30 | Sauce MCP, Insights | `ask_insights` answers plain-English questions on the trial, but a job from 3 minutes earlier was missing. Insights data lags, so it cannot help with a failure that just happened. | 2 min | Logged. |
| 2026-12-02 11:30 | Bug demo | Full loop: bug deployed, caught on Sauce (2/3), diagnosed from Sauce artifacts, fixed, green on Sauce (3/3). About 5 minutes of clock time from deploy to green. | none | |

## Time to first green, measured

- Valid credentials to first green Playwright run on Sauce: about 15 minutes, including writing 3 tests. One failed run on the way, caused by the `--browser` and `projects` clash.
- APK built to first green real-device run: about 10 minutes. One failed run on the way, plus a second issue with wrong job links.
- Injected bug to green on Sauce: about 5 minutes. The Sauce artifacts made the bug obvious. The MCP did not add to the diagnosis.

## Suggestions to improve time to first green test

1. **Send every user to their own region automatically.** Redirect `app.saucelabs.com` to the data center the account lives in, and show the region next to the access key. Let saucectl and the MCP server work out the region from the credentials, so `region` and `X-Sauce-Region` become optional. Today a new EU user lands on a page they cannot use.
2. **Publish the free-trial limits in one place.** List minutes, concurrency (1 real device, 3 VMs for this account), which real devices are included, and which MCP and AI features work on the trial. Show the same numbers on the trial dashboard. Today the only source is the concurrency API.
3. **Make saucectl accept a standard Playwright config.** When `playwright.config.ts` defines `projects`, map `browserName` to the matching project or tell the user how to fix it before the upload. When a suite fails before any test runs, print the runner's error in the CLI by default, not only with `--show-console-log`.
4. **Give real-device jobs the same links as VM jobs.** Return the Sauce job ID and URL in the Appium session response, and link the job's logs and API endpoints from the job page. Today the WebDriver session ID does not match the job ID, so links built from it are wrong.
5. **Let the MCP explain a failure, not only report it.** For Playwright jobs, `get_job_details` should include the failing test name, assertion message, failure screenshot and page snapshot, which already exist as job assets. Make Insights near real time, or say how far behind it is. Ship a one-line `claude mcp add` that reads `SAUCE_USERNAME` and `SAUCE_ACCESS_KEY`, so nobody builds a Base64 header by hand.
