#!/bin/zsh
set -euo pipefail

ROOT_DIR="${0:A:h}"
SCRIPT_PATH="$ROOT_DIR/scripts/save-edge-session.applescript"
SESSION_DIR="${EDGE_READING_SESSION_SESSIONS_DIR:-$ROOT_DIR/sessions}"
EDGE_APP="/Applications/Microsoft Edge.app"

usage() {
  cat <<'USAGE'
Usage:
  ./save-edge-session.sh [--windows 1,3] [session name]
  ./save-edge-session.sh [--window-id ID ...] [session name]
  ./save-edge-session.sh --list-windows

Examples:
  ./save-edge-session.sh "literature review"
  ./save-edge-session.sh --windows 1,3 "literature review"
  ./save-edge-session.sh --list-windows
  ./save-edge-session.sh "ai papers"

Session names may contain spaces. Quote them for predictable shell behavior.
USAGE
}

slugify() {
  local raw="$1"
  local slug
  slug="$(printf "%s" "$raw" | sed -E 's/[[:space:]\/:*?"<>|\\]+/-/g; s/-+/-/g; s/^-+//; s/-+$//; s/^\.+//')"
  slug="${slug%.json}"
  slug="${slug%-}"
  if [[ -z "$slug" ]]; then
    slug="edge-session"
  fi
  printf "%s" "$slug"
}

iso_timestamp() {
  date '+%Y-%m-%dT%H:%M:%S%z' | sed -E 's/([+-][0-9]{2})([0-9]{2})$/\1:\2/'
}

validate_windows_csv() {
  local value="$1"
  if [[ ! "$value" =~ '^[1-9][0-9]*(,[1-9][0-9]*)*$' ]]; then
    echo "--windows must be comma-separated positive integers, e.g. --windows 1,3" >&2
    exit 1
  fi
}

reserve_output_file() {
  local base_path="$1"
  local candidate="${base_path}.json"
  local suffix=0

  while true; do
    if (setopt noclobber; : > "$candidate") 2>/dev/null; then
      printf "%s" "$candidate"
      return 0
    fi
    if [[ ! -e "$candidate" ]]; then
      echo "Could not reserve session output file: $candidate" >&2
      return 1
    fi
    suffix=$((suffix + 1))
    candidate="${base_path}-${suffix}.json"
  done
}

list_windows=false
selected_windows=""
selected_window_ids=()
session_name_parts=()

if [[ "${1:-}" == "--help" || "${1:-}" == "-h" ]]; then
  usage
  exit 0
fi

while [[ $# -gt 0 ]]; do
  case "$1" in
    --list-windows)
      list_windows=true
      shift
      ;;
    --windows)
      if [[ $# -lt 2 ]]; then
        echo "--windows requires a comma-separated value, e.g. --windows 1,3" >&2
        exit 1
      fi
      selected_windows="$2"
      validate_windows_csv "$selected_windows"
      shift 2
      ;;
    --windows=*)
      selected_windows="${1#--windows=}"
      validate_windows_csv "$selected_windows"
      shift
      ;;
    --window-id)
      if [[ $# -lt 2 || -z "$2" || "$2" == *$'\n'* || "$2" == *$'\r'* ]]; then
        echo "--window-id requires a non-empty Edge window ID." >&2
        exit 1
      fi
      selected_window_ids+=("$2")
      shift 2
      ;;
    --*)
      echo "Unknown option: $1" >&2
      usage >&2
      exit 1
      ;;
    *)
      session_name_parts+=("$1")
      shift
      ;;
  esac
done

if [[ -n "$selected_windows" && ${#selected_window_ids[@]} -gt 0 ]]; then
  echo "--windows cannot be combined with --window-id." >&2
  exit 1
fi

if $list_windows && [[ -n "$selected_windows" || ${#selected_window_ids[@]} -gt 0 || ${#session_name_parts[@]} -gt 0 ]]; then
  echo "--list-windows cannot be combined with session names, --windows, or --window-id." >&2
  exit 1
fi

if ! command -v osascript >/dev/null 2>&1; then
  echo "osascript is not available. This tool requires macOS AppleScript support." >&2
  exit 1
fi

if [[ ! -d "$EDGE_APP" ]]; then
  echo "Microsoft Edge was not found at $EDGE_APP" >&2
  echo "Install Edge or update EDGE_APP in this script if Edge lives elsewhere." >&2
  exit 1
fi

if [[ "$(osascript -e 'application "/Applications/Microsoft Edge.app" is running')" != "true" ]]; then
  echo "Microsoft Edge does not appear to be running. Open Edge and your reading windows first." >&2
  exit 1
fi

if $list_windows; then
  if ! output="$(osascript "$SCRIPT_PATH" --list-windows 2>&1)"; then
    echo "Could not list Edge windows." >&2
    echo "$output" >&2
    echo "" >&2
    echo "If macOS blocked automation, allow your terminal app to control Microsoft Edge:" >&2
    echo "System Settings -> Privacy & Security -> Automation" >&2
    exit 1
  fi
  echo "$output"
  exit 0
fi

mkdir -p "$SESSION_DIR"

timestamp="$(date +%Y-%m-%d-%H%M%S)"
created_at="$(iso_timestamp)"
raw_name="${session_name_parts[*]:-edge-session}"
safe_name="$(slugify "$raw_name")"
output_file="$(reserve_output_file "$SESSION_DIR/${safe_name}-${timestamp}")"
save_succeeded=false
cleanup_reserved_output() {
  if ! $save_succeeded; then
    rm -f "$output_file"
  fi
}
trap cleanup_reserved_output EXIT

script_args=(--timestamp "$created_at")
if [[ -n "$selected_windows" ]]; then
  script_args+=(--windows "$selected_windows")
fi
for window_id in "${selected_window_ids[@]}"; do
  script_args+=(--window-id "$window_id")
done
script_args+=("$output_file")

if ! output="$(osascript "$SCRIPT_PATH" "${script_args[@]}" 2>&1)"; then
  echo "Could not save the Edge session." >&2
  echo "$output" >&2
  if [[ -n "$selected_windows" || ${#selected_window_ids[@]} -gt 0 ]]; then
    echo "" >&2
    echo "The selected Edge window list may be stale. Refresh the Edge window list and try again." >&2
  fi
  echo "" >&2
  echo "If macOS blocked automation, allow your terminal app to control Microsoft Edge:" >&2
  echo "System Settings -> Privacy & Security -> Automation" >&2
  exit 1
fi

save_succeeded=true
trap - EXIT
echo "$output_file"
