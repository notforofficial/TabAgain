#!/bin/zsh
set -euo pipefail

ROOT_DIR="${0:A:h}"
APP_NAME="TabAgain"
APP_DIR="$ROOT_DIR/dist/$APP_NAME.app"
DMG_PATH="$ROOT_DIR/dist/$APP_NAME.dmg"

fail() {
  echo "build-dmg.sh: $*" >&2
  exit 1
}

command -v hdiutil >/dev/null 2>&1 || fail "Required command not found: hdiutil"

cd "$ROOT_DIR"

echo "Building app bundle first..."
"$ROOT_DIR/build-app.sh"

[[ -d "$APP_DIR" ]] || fail "App bundle was not created: $APP_DIR"

echo "Rebuilding DMG: $DMG_PATH"
rm -f "$DMG_PATH"

hdiutil create \
  -volname "$APP_NAME" \
  -srcfolder "$APP_DIR" \
  -ov \
  -format UDZO \
  "$DMG_PATH"

echo "Created: $DMG_PATH"
