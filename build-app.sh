#!/bin/zsh
set -euo pipefail

ROOT_DIR="${0:A:h}"
APP_NAME="TabAgain"
PROJECT_PATH="$ROOT_DIR/TabAgain.xcodeproj"
SCHEME_NAME="TabAgain"
DERIVED_DATA="$ROOT_DIR/DerivedData/TabAgain"
MODULE_CACHE_ROOT="$DERIVED_DATA/ModuleCache"
BUILT_APP="$DERIVED_DATA/Build/Products/Release/$APP_NAME.app"
APP_DIR="$ROOT_DIR/dist/$APP_NAME.app"
APP_VERSION_OVERRIDE="${APP_VERSION:-}"

fail() {
  echo "build-app.sh: $*" >&2
  exit 1
}

require_file() {
  [[ -f "$1" ]] || fail "Required file not found: $1"
}

require_directory() {
  [[ -d "$1" ]] || fail "Required directory not found: $1"
}

require_executable() {
  command -v "$1" >/dev/null 2>&1 || fail "Required command not found: $1"
}

detect_app_version() {
  local version_tag=""

  if [[ -n "$APP_VERSION_OVERRIDE" ]]; then
    printf "%s" "$APP_VERSION_OVERRIDE"
    return 0
  fi

  command -v git >/dev/null 2>&1 || fail "Git is required to determine the app version. Set APP_VERSION for a local development build."
  git -C "$ROOT_DIR" rev-parse --is-inside-work-tree >/dev/null 2>&1 || fail "The repository is not available. Set APP_VERSION for a local development build."

  if [[ -n "$(git -C "$ROOT_DIR" status --porcelain 2>/dev/null)" ]]; then
    fail "The working tree has uncommitted changes. Commit and tag the release, or set APP_VERSION for a local development build."
  fi

  version_tag="$(git -C "$ROOT_DIR" describe --tags --exact-match --match 'v[0-9]*' HEAD 2>/dev/null || true)"
  if [[ -z "$version_tag" ]]; then
    fail "HEAD does not have an exact version tag. Create a release tag, or set APP_VERSION for a local development build."
  fi

  printf "%s" "${version_tag#v}"
}

cd "$ROOT_DIR"

APP_VERSION="$(detect_app_version)"
if [[ ! "$APP_VERSION" =~ '^[0-9]+(\.[0-9]+){1,2}$' ]]; then
  fail "App version must contain two or three numeric components, for example 1.0.0: $APP_VERSION"
fi
if [[ -z "$APP_VERSION_OVERRIDE" ]] && command -v git >/dev/null 2>&1 &&
   [[ -n "$(git -C "$ROOT_DIR" status --porcelain 2>/dev/null)" ]]; then
  echo "Warning: building version $APP_VERSION from a working tree with uncommitted changes." >&2
fi

require_executable xcodebuild
require_executable ditto
require_directory "$PROJECT_PATH"
require_file "$ROOT_DIR/Resources/Info.plist"
require_file "$ROOT_DIR/save-edge-session.sh"
require_file "$ROOT_DIR/restore-edge-session.sh"
require_file "$ROOT_DIR/scripts/save-edge-session.applescript"
require_file "$ROOT_DIR/scripts/restore-edge-session.applescript"
require_directory "$ROOT_DIR/Resources/Localizations"

mkdir -p "$DERIVED_DATA"
mkdir -p "$MODULE_CACHE_ROOT/clang" "$MODULE_CACHE_ROOT/swift"

echo "Building $APP_NAME $APP_VERSION with Xcode..."
xcodebuild \
  -quiet \
  -project "$PROJECT_PATH" \
  -scheme "$SCHEME_NAME" \
  -configuration Release \
  -destination "platform=macOS,arch=$(uname -m)" \
  -derivedDataPath "$DERIVED_DATA" \
  "MARKETING_VERSION=$APP_VERSION" \
  "CURRENT_PROJECT_VERSION=1" \
  "CODE_SIGNING_ALLOWED=NO" \
  "CLANG_MODULE_CACHE_PATH=$MODULE_CACHE_ROOT/clang" \
  "SWIFT_MODULE_CACHE_PATH=$MODULE_CACHE_ROOT/swift" \
  "MODULE_CACHE_DIR=$MODULE_CACHE_ROOT/clang" \
  build

require_directory "$BUILT_APP"
require_file "$BUILT_APP/Contents/Info.plist"

echo "Copying Xcode product to: $APP_DIR"
rm -rf "$APP_DIR"
mkdir -p "$ROOT_DIR/dist"
/usr/bin/ditto "$BUILT_APP" "$APP_DIR"

[[ -x "$APP_DIR/Contents/MacOS/$APP_NAME" ]] || fail "App executable is missing or not executable"
[[ -x "$APP_DIR/Contents/Resources/Scripts/save-edge-session.sh" ]] || fail "Bundled save script is missing or not executable"
[[ -x "$APP_DIR/Contents/Resources/Scripts/restore-edge-session.sh" ]] || fail "Bundled restore script is missing or not executable"
/usr/bin/plutil -lint "$APP_DIR/Contents/Info.plist" >/dev/null

echo "Created: $APP_DIR"
