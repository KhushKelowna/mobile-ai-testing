#!/usr/bin/env bash
# Builds the Android app under test as a release APK that reads the stand-in server (REQ-APP-001).
# Usage: scripts/build-app.sh <app checkout> <output.apk>
# Two things differ from a store build: the server address, and permission to use plain http,
# which the stand-in server needs. The app's own code is not touched.
set -euo pipefail
mobile="$1/mobile"
output="$(realpath -m "$2")"
export EXPO_PUBLIC_RADAR_URL="http://10.0.2.2:4010"
cd "$mobile"
if [ ! -d node_modules ]; then npm ci --no-audit --no-fund; fi
if [ ! -d android ]; then
  npx expo prebuild --platform android --no-install
  sed -i 's/<application /<application android:usesCleartextTraffic="true" /' android/app/src/main/AndroidManifest.xml
  grep -q 'usesCleartextTraffic="true"' android/app/src/main/AndroidManifest.xml
fi
(cd android && ./gradlew assembleRelease -PreactNativeArchitectures=x86_64 --console=plain)
mkdir -p "$(dirname "$output")"
cp android/app/build/outputs/apk/release/app-release.apk "$output"
