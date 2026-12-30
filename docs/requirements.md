# Requirements

The app's own requirements (`REQ-MOB-…`) live in
[flaky-test-radar's specs](https://github.com/KhushKelowna/flaky-test-radar/blob/main/specs/04-mobile.md).
This file says what this repo tests on a real phone screen, and why.

## What a phone does to the app (REQ-PHONE)

Each line names the app requirement it comes from, or says that it is a general expectation of
mobile apps that the app's specs do not spell out.

- **REQ-PHONE-001:** The list shows the chosen project's tests in the server's order, and tapping one opens it (REQ-MOB-001, 002).
- **REQ-PHONE-002:** Pulling the list down shows the server's newest data (REQ-MOB-003).
- **REQ-PHONE-003:** Offline, both screens show the last loaded data and say "Offline" with its time, also after the app was closed (REQ-MOB-003).
- **REQ-PHONE-004:** With no saved data and no network, the app offers "Try again", which works once the network is back (general).
- **REQ-PHONE-005:** Offline, a project that was never opened never shows another project's tests (REQ-MOB-001).
- **REQ-PHONE-006:** The list always belongs to the chosen project, whatever order the server's answers arrive in (REQ-MOB-001).
- **REQ-PHONE-007:** A Wi-Fi sign-in page (status 200, HTML) counts as offline. It never crashes the app or replaces saved data (REQ-MOB-003).
- **REQ-PHONE-008:** When the server accepts a request and never answers, the app stops waiting: it shows the last data, or "Try again" (REQ-MOB-003). The test allows 45 seconds because the list needs two requests, one after the other.
- **REQ-PHONE-009:** When the server answers with an error, the last loaded data stays on screen (REQ-MOB-003).
- **REQ-PHONE-010:** The end of a long list can be reached (REQ-MOB-001).
- **REQ-PHONE-011:** Every button and link has a name with words in it for a screen reader (REQ-MOB-004 asks for an identifier; the spoken name is a general expectation).
- **REQ-PHONE-012:** The chosen project is kept when Android ends the app to free memory (general; the app does save it).
- **REQ-PHONE-013:** The phone's back button returns from a test to the same project's list (general).
- **REQ-PHONE-014:** A `flakyradar://tests/<id>` link opens that test when the app is closed (general; the app registers the link).
- **REQ-PHONE-015:** With the largest text size, a test's name, score and results stay inside the screen, and the run link can be reached (general).
- **REQ-PHONE-016:** Changing the text size while a test is open does not crash the app, and it works on (general). The app does lose its place: Android restarts the screen, and the app opens its list again. The app's specs do not say what should happen, so this is recorded here as a limit and not tested as a bug.

## Stand-in server (REQ-SRV)

- **REQ-SRV-001:** The app reads a stand-in for the radar's API that runs next to the tests and serves made-up data. The tests never touch the live radar.
- **REQ-SRV-002:** The stand-in's answers match a contract, and CI checks the live radar's answers against the same contract.
- **REQ-SRV-003:** The stand-in can be slow, silent, broken, or answer with a Wi-Fi sign-in page, for every path or for one.

## App under test (REQ-APP)

- **REQ-APP-001:** The tests run on a release APK built from the commit in `app-under-test.json`. It differs from a store build only in the server address and in allowing plain http.

## Test runs (REQ-RUN)

- **REQ-RUN-001:** Every test starts with a newly installed app, a healthy network, normal text size and fresh data.
- **REQ-RUN-002:** The Android tests run on every pull request and every push to `main`. Other repositories can call the same workflow with their own app commit.
- **REQ-RUN-003:** No retries and no skipped tests. A test that needs a second try is a finding.
- **REQ-RUN-004:** Every test keeps a screenshot of how it ended. A failed test also keeps the screen's contents and what Android logged about the app.
- **REQ-RUN-005:** Every Android run writes its results, test by test, to the run's summary page.
- **REQ-RUN-006:** The label `repeat-tests` on a pull request runs every test 20 times on the same app, to find tests that do not always give the same result.

## Planted bugs (REQ-PLANT)

- **REQ-PLANT-001:** `planted-bugs.yaml` lists bugs that are put into the app one at a time. Each edit must match exactly one place in the app's code, or the build stops.
- **REQ-PLANT-002:** The whole suite runs on each build. A bug counts as caught only when a test for a requirement in its `caught_by` list fails. A run that did not finish every test counts as "not measured", never as caught. Failures of other tests are listed apart, because each is either a side effect of the bug or a flaky test.
- **REQ-PLANT-003:** `caught_by` is written before the first run. Changing it later needs a reason in the pull request.
