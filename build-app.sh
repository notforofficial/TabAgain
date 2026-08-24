#!/bin/zsh
set -euo pipefail

ROOT_DIR="${0:A:h}"
APP_NAME="TabAgain"
APP_DIR="$ROOT_DIR/dist/$APP_NAME.app"

fail() {
  echo "build-app.sh: $*" >&2
  exit 1
}

command -v pnpm >/dev/null 2>&1 || fail "pnpm is required. Install it before building TabAgain."
command -v ditto >/dev/null 2>&1 || fail "ditto is required on macOS."
[[ "$(uname -s)" == "Darwin" ]] || fail "This helper builds the macOS app and must run on macOS."

cd "$ROOT_DIR"
echo "Building the Electron app..."
pnpm run package:dir

BUILT_APP="$(find "$ROOT_DIR/release" -maxdepth 2 -type d -name "$APP_NAME.app" -print -quit)"
[[ -n "$BUILT_APP" && -d "$BUILT_APP" ]] || fail "electron-builder did not create $APP_NAME.app"

mkdir -p "$ROOT_DIR/dist"
rm -rf "$APP_DIR"
/usr/bin/ditto "$BUILT_APP" "$APP_DIR"

[[ -x "$APP_DIR/Contents/MacOS/$APP_NAME" ]] || fail "App executable is missing or not executable."
[[ -f "$APP_DIR/Contents/Resources/app.asar" ]] || fail "Packaged application code is missing."
[[ -f "$APP_DIR/Contents/Resources/extension/manifest.json" ]] || fail "Bundled browser extension is missing."
[[ -f "$APP_DIR/Contents/Resources/native-host/native-host.cjs" ]] || fail "Headless browser bridge is missing."
/usr/bin/plutil -lint "$APP_DIR/Contents/Info.plist" >/dev/null

echo "Created: $APP_DIR"
