# mobile-ai-testing

Appium tests of the Flaky Test Radar Android app under real phone conditions, written with Claude Code.

## Source of truth

- `docs/requirements.md` holds this repo's requirements (`REQ-PHONE`, `REQ-SRV`, `REQ-APP`, `REQ-RUN`, `REQ-PLANT`).
  Update it first when behaviour changes. Every test title starts with a requirement ID.
- The app's rules (`REQ-MOB-…`) live in flaky-test-radar's `specs/`. Never re-define them here.
- `app-under-test.json` pins the app commit.

## Rules for tests

- When a test fails, find out whether the test or the app is wrong before changing anything. An app bug is fixed in
  flaky-test-radar, then the pin moves to the fix.
- No retries, no skipped tests, no fixed sleeps. Wait on the screen or on what the server has answered. To check
  that something does not change, use `firstChange`.
- Tests never touch the live radar. Locators live in `src/screens/`, phone actions in `src/phone/`.
- Never change `caught_by` in `planted-bugs.yaml` to make a bug count as caught without saying why in the PR.
- All tests share one emulator, so there is one worker.

## Stack

- TypeScript (strict, ES modules, `tsx`), Playwright Test as the runner, WebdriverIO and Appium, Vitest, ESLint,
  `yaml`, `zod`. Node 22+. Ask before adding a dependency.
- Pure logic goes in `src/lib/` with unit tests. No `any`. Validate external input with zod.
- No paid services and no API keys. All data is made up.

## Commands

- `npm run lint` / `npm run typecheck` / `npm test` / `npm run contract` before every commit.
- `scripts/build-app.sh <app checkout> <apk>` builds the app, `scripts/run-android.sh <apk>` runs the Android tests.
  Both need the Android SDK, so in a cloud session leave them to CI.
- The label `planted-bugs` on a pull request runs the suite against every planted bug.

## Git workflow

- Small Conventional Commits. Keep the `Co-Authored-By: Claude` trailer. PR descriptions list the requirement IDs
  covered and how the change was verified. Never merge with CI red or running.
