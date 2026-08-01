#!/bin/zsh
set -euo pipefail

ROOT_DIR="${0:A:h}"
APP_NAME="TabAgain"
EXECUTABLE_NAME="EdgeReadingSession"
APP_DIR="$ROOT_DIR/dist/$APP_NAME.app"
CONTENTS_DIR="$APP_DIR/Contents"
MACOS_DIR="$CONTENTS_DIR/MacOS"
RESOURCES_DIR="$CONTENTS_DIR/Resources"
SCRIPTS_DIR="$RESOURCES_DIR/Scripts"
RELEASE_EXECUTABLE="$ROOT_DIR/.build/release/$EXECUTABLE_NAME"
ICON_SOURCE="$ROOT_DIR/assets/AppIcon.icns"
ICON_OUTPUT="$RESOURCES_DIR/AppIcon.icns"
LOCALIZATIONS_SOURCE_DIR="$ROOT_DIR/Resources/Localizations"
APP_VERSION_OVERRIDE="${APP_VERSION:-}"

fail() {
  echo "build-app.sh: $*" >&2
  exit 1
}

require_file() {
  [[ -f "$1" ]] || fail "Required file not found: $1"
}

require_executable() {
  command -v "$1" >/dev/null 2>&1 || fail "Required command not found: $1"
}

generate_app_icon() {
  mkdir -p "$ROOT_DIR/assets"

  if [[ ! -e "$ICON_SOURCE" ]]; then
    echo "Warning: icon source not found: assets/AppIcon.icns; building without a custom icon." >&2
    return 0
  fi

  [[ -f "$ICON_SOURCE" ]] || fail "Icon source exists but is not a file: assets/AppIcon.icns"
  echo "Copying designer-provided assets/AppIcon.icns..."
  cp "$ICON_SOURCE" "$ICON_OUTPUT"
}

detect_app_version() {
  local version_tag=""

  if [[ -n "$APP_VERSION_OVERRIDE" ]]; then
    printf "%s" "$APP_VERSION_OVERRIDE"
    return 0
  fi

  if command -v git >/dev/null 2>&1; then
    version_tag="$(git -C "$ROOT_DIR" describe --tags --exact-match --match 'v[0-9]*' HEAD 2>/dev/null || true)"
    if [[ -z "$version_tag" ]]; then
      version_tag="$(git -C "$ROOT_DIR" describe --tags --abbrev=0 --match 'v[0-9]*' HEAD 2>/dev/null || true)"
      if [[ -n "$version_tag" ]]; then
        echo "Warning: HEAD is not version-tagged; using nearest tag $version_tag for the app version." >&2
      fi
    fi
  fi

  if [[ -z "$version_tag" ]]; then
    echo "Warning: no app version tag found; using 0.1.0. Set APP_VERSION to override." >&2
    printf "0.1.0"
    return 0
  fi

  printf "%s" "${version_tag#v}"
}

cd "$ROOT_DIR"

APP_VERSION="$(detect_app_version)"
if [[ ! "$APP_VERSION" =~ '^[0-9]+(\.[0-9]+){1,2}$' ]]; then
  fail "App version must contain two or three numeric components, for example 0.1.3: $APP_VERSION"
fi
if [[ -z "$APP_VERSION_OVERRIDE" ]] && command -v git >/dev/null 2>&1 &&
   [[ -n "$(git -C "$ROOT_DIR" status --porcelain 2>/dev/null)" ]]; then
  echo "Warning: building version $APP_VERSION from a working tree with uncommitted changes." >&2
fi

require_executable swift
require_file "$ROOT_DIR/save-edge-session.sh"
require_file "$ROOT_DIR/restore-edge-session.sh"
require_file "$ROOT_DIR/scripts/save-edge-session.applescript"
require_file "$ROOT_DIR/scripts/restore-edge-session.applescript"
[[ -d "$LOCALIZATIONS_SOURCE_DIR" ]] || fail "Required localization directory not found: $LOCALIZATIONS_SOURCE_DIR"

echo "Building release executable..."
swift build -c release

require_file "$RELEASE_EXECUTABLE"

echo "Rebuilding app bundle: $APP_DIR"
rm -rf "$APP_DIR"
mkdir -p "$MACOS_DIR"
mkdir -p "$SCRIPTS_DIR/scripts"

cp "$RELEASE_EXECUTABLE" "$MACOS_DIR/$APP_NAME"
chmod 755 "$MACOS_DIR/$APP_NAME"

cp "$ROOT_DIR/save-edge-session.sh" "$SCRIPTS_DIR/"
cp "$ROOT_DIR/restore-edge-session.sh" "$SCRIPTS_DIR/"
chmod 755 "$SCRIPTS_DIR/save-edge-session.sh"
chmod 755 "$SCRIPTS_DIR/restore-edge-session.sh"

cp "$ROOT_DIR/scripts/save-edge-session.applescript" "$SCRIPTS_DIR/scripts/"
cp "$ROOT_DIR/scripts/restore-edge-session.applescript" "$SCRIPTS_DIR/scripts/"
cp -R "$LOCALIZATIONS_SOURCE_DIR"/. "$RESOURCES_DIR/"

generate_app_icon

cat > "$CONTENTS_DIR/Info.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN"
  "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleDevelopmentRegion</key>
  <string>en</string>
  <key>CFBundleLocalizations</key>
  <array>
    <string>en</string>
    <string>zh-Hans</string>
    <string>zh-Hant</string>
    <string>ja</string>
    <string>ko</string>
    <string>fr</string>
    <string>es</string>
    <string>it</string>
  </array>
  <key>CFBundleExecutable</key>
  <string>TabAgain</string>
  <key>CFBundleIdentifier</key>
  <string>local.edge-reading-session.app</string>
  <key>CFBundleIconFile</key>
  <string>AppIcon</string>
  <key>CFBundleDisplayName</key>
  <string>TabAgain</string>
  <key>CFBundleInfoDictionaryVersion</key>
  <string>6.0</string>
  <key>CFBundleName</key>
  <string>TabAgain</string>
  <key>CFBundlePackageType</key>
  <string>APPL</string>
  <key>CFBundleShortVersionString</key>
  <string>$APP_VERSION</string>
  <key>CFBundleVersion</key>
  <string>1</string>
  <key>LSMinimumSystemVersion</key>
  <string>14.0</string>
  <key>NSAppleEventsUsageDescription</key>
  <string>TabAgain uses AppleScript to read Microsoft Edge window and tab URLs and reopen saved tabs.</string>
</dict>
</plist>
PLIST

/usr/bin/plutil -lint "$CONTENTS_DIR/Info.plist" >/dev/null

echo "Created: $APP_DIR"
