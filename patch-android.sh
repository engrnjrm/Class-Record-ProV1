#!/usr/bin/env bash
# Run after `npx cap add android`: installs the custom print plugin + MainActivity.
set -euo pipefail
DEST="android/app/src/main/java/com/classrecord/pro"
mkdir -p "$DEST"
cp native-android/PrintPlugin.java native-android/MainActivity.java "$DEST/"
echo "Patched $DEST"
