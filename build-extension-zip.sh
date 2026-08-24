#!/bin/zsh
set -euo pipefail

ROOT_DIR="${0:A:h}"
VERSION="$(node -p "require('$ROOT_DIR/package.json').version")"
ARCHIVE_NAME="TabAgain-extension-v$VERSION.zip"
ARCHIVE_PATH="$ROOT_DIR/release/$ARCHIVE_NAME"
TEMP_DIR="$(mktemp -d "${TMPDIR:-/tmp}/tabagain-extension.XXXXXX")"
EXTENSION_DIR="$TEMP_DIR/TabAgain-extension"

cleanup() {
  rm -rf "$TEMP_DIR"
}
trap cleanup EXIT

fail() {
  echo "build-extension-zip.sh: $*" >&2
  exit 1
}

command -v node >/dev/null 2>&1 || fail "node is required."
command -v pnpm >/dev/null 2>&1 || fail "pnpm is required."
command -v zip >/dev/null 2>&1 || fail "zip is required."

cd "$ROOT_DIR"
echo "Building the shared Edge/Chrome extension..."
pnpm run build:extension

[[ -f "$ROOT_DIR/dist/extension/manifest.json" ]] || fail "Compiled extension manifest is missing."

mkdir -p "$ROOT_DIR/release" "$EXTENSION_DIR"
cp -R "$ROOT_DIR/dist/extension/." "$EXTENSION_DIR/"
rm -f "$ARCHIVE_PATH"

(
  cd "$TEMP_DIR"
  /usr/bin/zip -q -r -X "$ARCHIVE_PATH" TabAgain-extension
)

/usr/bin/unzip -tq "$ARCHIVE_PATH" >/dev/null
echo "Created: $ARCHIVE_PATH"
