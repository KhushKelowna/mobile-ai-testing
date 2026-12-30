# Mobile AI testing

What does a real phone do to an app that passes its tests? This suite takes the
[Flaky Test Radar](https://github.com/KhushKelowna/flaky-test-radar) Android app, which already had
unit tests and four [Appium tests](https://github.com/KhushKelowna/flaky-test-radar-e2e#mobile-appium-on-an-android-emulator)
of its normal screens, and puts it through airplane mode, hotel Wi-Fi, a server that goes silent,
Android ending the app, and very large text.

Claude Code wrote the suite. It runs on an Android 14 emulator on every pull request.

## What it found

The first run on the app found three bugs that the existing tests had missed:

| On a phone | What the app did | Requirement |
| --- | --- | --- |
| You tap one project, then another while the first is still loading | The first project's tests appeared under the second project's name | REQ-PHONE-006 |
| Hotel Wi-Fi answers with its own sign-in page | The app crashed on that page instead of showing the saved data | REQ-PHONE-007 |
| The server accepts the request and never answers | A spinner forever, even with saved data on the phone | REQ-PHONE-008 |

All three are fixed in the app, each with its own unit test. The suite runs against the fixed version
in [`app-under-test.json`](app-under-test.json).

One limit is written down and not fixed: if you change the phone's text size while a test is open,
the app goes back to its list.

## Can you trust the suite?

| Check | Result |
| --- | --- |
| 12 bugs planted in the app, one build each ([run](https://github.com/KhushKelowna/mobile-ai-testing/actions/runs/52736267205)) | 12 caught, each by a test chosen before the first run |
| All 17 tests repeated 20 times on the fixed app ([run](https://github.com/KhushKelowna/mobile-ai-testing/actions/runs/52736264172)) | 340 of 340 passed |

Three of the planted bugs are the real ones above, put back in.

## Where Claude got it wrong

| Mistake | How it showed | Fix |
| --- | --- | --- |
| Trusted Android's built-in search to scroll to an element | It sometimes gave up halfway: 4 unrelated failures in 12 planted-bug runs | The suite scrolls by itself and stops only when nothing moves |
| Assumed that a frozen screen meant a frozen app | One phone failed every test. The recorded phone state showed the emulator's own home screen had stopped responding, and Android had put its box over the app | Those boxes are hidden, and the emulator runs plain Android without Google's apps |
| Expected a test to stay open after a text size change | The test failed, but the app's specs never promised that | Written down as a limit, and the test now checks that the app keeps working |

## How it works

```
Playwright Test ── Appium ──▶ Android emulator ──▶ the app, a release build
      │            adb: airplane mode, text size,        │
      │            ending the app, links                 ▼
      └──────────── controls ───────────▶ stand-in server: slow, silent, broken, Wi-Fi sign-in page
```

- **The network is part of the test.** The app talks to a small stand-in server that breaks on
  demand, so a test can hold back one answer and see what the screen does. CI checks the live
  server's answers against the same contract, so the stand-in stays true to it.
- **The tests are tested.** [`planted-bugs.yaml`](planted-bugs.yaml) holds the 12 bugs. The Planted
  bugs workflow builds the app once with each and runs the whole suite, to see whether the right test fails.
- **No retries, no skipped tests, no fixed sleeps.** The label `repeat-tests` runs everything 20
  times to find flaky tests.

What each test checks, and which app requirement it comes from, is in
[docs/requirements.md](docs/requirements.md).

## Use it from another repository

A change to the app can be tested before it is merged:

```yaml
jobs:
  phone:
    uses: KhushKelowna/mobile-ai-testing/.github/workflows/android.yml@main
    with:
      app_ref: ${{ github.event.pull_request.head.sha }}
```

## Run it yourself

You need Node 22, Java 17, the Android SDK and a running emulator.

```bash
npm ci
npm install -g appium@4.1.0 && appium driver install uiautomator2@10.8.7
git clone https://github.com/KhushKelowna/flaky-test-radar .app
git -C .app checkout "$(node -p "require('./app-under-test.json').commit")"
scripts/build-app.sh .app apks/app.apk
scripts/run-android.sh apks/app.apk
```

`npm run lint`, `npm run typecheck`, `npm test` and `npm run contract` need no phone.
