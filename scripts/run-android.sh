#!/usr/bin/env bash
# Runs the Android tests on the connected emulator. Usage: scripts/run-android.sh <app.apk> [playwright options]
set -euo pipefail
apk="$1"
shift
appium --log-level info --log appium.log --log-timestamp > /dev/null &
appium_pid=$!
# Stop Appium on exit, or the emulator step waits for it and never ends.
trap 'kill "$appium_pid" 2>/dev/null || true' EXIT
for _ in $(seq 1 60); do
  if curl -sf http://127.0.0.1:4723/status > /dev/null; then break; fi
  sleep 2
done
# On a busy machine the emulator's home screen can stop responding, and Android then shows a box over
# the app under test. Hide such boxes: the tests notice by themselves when the app crashes.
adb shell settings put global hide_error_dialogs 1
adb install -r "$apk"
npx playwright test "$@"
