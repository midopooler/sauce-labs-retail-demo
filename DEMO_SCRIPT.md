# Demo script (2 minutes)

Read the voiceover at a calm pace. About 240 words. Screen cues are in brackets.

## 0:00 Setup (20 s)

[Claude Code open next to the retail app at the GitHub Pages URL.]

This is the Couchbase retail demo, a store inventory app on web and Android. I asked Claude Code to test it on Sauce Labs from a fresh free trial. It wrote three Playwright tests for the web app and two Appium tests for Android. My Sauce credentials stay in environment variables.

## 0:20 Tests passing (25 s)

[Run `npx saucectl run` in `tests/web`. Show the green result, then the Sauce job page and video.]

The web tests log in, search for juice, and lower a product's stock to ten to check the low-stock flag. They run on Chrome on Windows 11 in Sauce's EU data center. Three of three pass.

[Show the Android job page with the Galaxy S23 video.]

The Android tests run on a real Samsung Galaxy in the Sauce cloud: login, then search. Both pass.

## 0:45 Bug caught (25 s)

[Show the `bug/cart-total` commit diff, then run saucectl again. Show the red result.]

Now a realistic bug. This commit looks like a clean refactor. It moves the low-stock threshold into a constant. But it uses less than, not less than or equal. I deploy it and rerun on Sauce. Two tests pass. The low-stock test fails.

## 1:10 Diagnosis (25 s)

[Show the failure screenshot from the Sauce job. Then the MCP call in the terminal.]

The Sauce screenshot tells the story. The header says one item is low on stock. The card at ten shows no badge. The two parts of the page disagree. I also asked the Sauce MCP server from Claude Code. It confirmed the failed job, but the reason was in the artifacts, not in the MCP. That is in my friction log.

## 1:35 Fix and green (25 s)

[Show the fix diff, then the green saucectl run.]

The fix gives the card and the header one shared helper, so they cannot drift apart again. Redeploy, rerun, and Sauce is green. From bug to green took about five minutes.
