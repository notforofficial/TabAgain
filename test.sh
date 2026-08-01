#!/bin/zsh
set -euo pipefail

ROOT_DIR="${0:A:h}"
DEVELOPER_DIRECTORY="${DEVELOPER_DIR:-$(xcode-select -p)}"
TESTING_FRAMEWORKS="$DEVELOPER_DIRECTORY/Library/Developer/Frameworks"
TESTING_RUNTIME="$DEVELOPER_DIRECTORY/Library/Developer/usr/lib"
MODULE_CACHE="$ROOT_DIR/.build/test-module-cache"

cd "$ROOT_DIR"
mkdir -p "$MODULE_CACHE/swift" "$MODULE_CACHE/clang"
export SWIFT_MODULECACHE_PATH="$MODULE_CACHE/swift"
export CLANG_MODULE_CACHE_PATH="$MODULE_CACHE/clang"

if [[ -d "$TESTING_FRAMEWORKS/Testing.framework" ]]; then
  exec swift test \
    -Xswiftc -F \
    -Xswiftc "$TESTING_FRAMEWORKS" \
    -Xlinker -F \
    -Xlinker "$TESTING_FRAMEWORKS" \
    -Xlinker -rpath \
    -Xlinker "$TESTING_FRAMEWORKS" \
    -Xlinker -rpath \
    -Xlinker "$TESTING_RUNTIME" \
    "$@"
fi

exec swift test "$@"
