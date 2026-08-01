#!/bin/zsh
set -euo pipefail
setopt NULL_GLOB

ROOT_DIR="${0:A:h}"
SCRIPT_PATH="$ROOT_DIR/scripts/restore-edge-session.applescript"
SESSION_DIR="${EDGE_READING_SESSION_SESSIONS_DIR:-$ROOT_DIR/sessions}"
LOG_DIR="${EDGE_READING_SESSION_LOGS_DIR:-$ROOT_DIR/logs}"
EDGE_APP="/Applications/Microsoft Edge.app"

usage() {
  cat <<'USAGE'
Usage:
  ./restore-edge-session.sh [options] [session.json]

Options:
  --dry-run        Validate and preview the session without opening tabs.
  --list          List saved sessions.
  --dedupe        Skip URLs already open in Edge or already restored in this run.
  --window-placement MODE
                  Window placement mode: current-screen, saved-bounds, or main-display.
                  Default: current-screen.
  --ignore-bounds Compatibility alias for --window-placement current-screen.
  --active-only   Restore only each saved window's active tab.
  --delay SECONDS Wait between restored tabs. Use 0, 1, 3, or 5 for common pacing.
  -h, --help      Show this help.

If no session file is provided, the most recently modified .json file in sessions/ is used.
USAGE
}

require_osascript() {
  if ! command -v osascript >/dev/null 2>&1; then
    echo "osascript is not available. This tool requires macOS AppleScript support." >&2
    exit 1
  fi
}

latest_session() {
  session_files=("$SESSION_DIR"/*.json(N.om))
  if [[ ${#session_files[@]} -eq 0 ]]; then
    echo "No saved sessions found in $SESSION_DIR" >&2
    exit 1
  fi
  printf "%s" "${session_files[1]}"
}

list_sessions() {
  mkdir -p "$SESSION_DIR"
  session_files=("$SESSION_DIR"/*.json(N.om))
  if [[ ${#session_files[@]} -eq 0 ]]; then
    echo "No saved sessions found in $SESSION_DIR"
    return 0
  fi

  printf "%-27s %-42s %s\n" "Created" "File" "Size"
  printf "%-27s %-42s %s\n" "-------" "----" "----"
  for file in "${session_files[@]}"; do
    if summary="$(osascript "$SCRIPT_PATH" --summary "$file" 2>/dev/null)"; then
      IFS=$'\t' read -r created_at windows tabs first_url <<< "$summary"
      printf "%-27s %-42s %s windows / %s tabs\n" "$created_at" "${file:t}" "$windows" "$tabs"
    else
      printf "%-27s %-42s %s\n" "invalid" "${file:t}" "unreadable"
    fi
  done
}

dry_run=false
dedupe=false
window_placement="current-screen"
window_placement_explicit=false
ignore_bounds_alias=false
active_only=false
delay_seconds=0
list_only=false
input_file=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    --dry-run)
      dry_run=true
      ;;
    --dedupe)
      dedupe=true
      ;;
    --ignore-bounds)
      ignore_bounds_alias=true
      ;;
    --window-placement)
      if [[ $# -lt 2 ]]; then
        echo "--window-placement requires one of: current-screen, saved-bounds, main-display." >&2
        exit 1
      fi
      window_placement="$2"
      window_placement_explicit=true
      shift
      ;;
    --window-placement=*)
      window_placement="${1#--window-placement=}"
      window_placement_explicit=true
      ;;
    --active-only)
      active_only=true
      ;;
    --delay)
      if [[ $# -lt 2 || ! "$2" =~ '^[0-9]+$' ]]; then
        echo "--delay requires a non-negative integer number of seconds." >&2
        exit 1
      fi
      delay_seconds="$2"
      shift
      ;;
    --delay=*)
      delay_seconds="${1#--delay=}"
      if [[ ! "$delay_seconds" =~ '^[0-9]+$' ]]; then
        echo "--delay requires a non-negative integer number of seconds." >&2
        exit 1
      fi
      ;;
    --list)
      list_only=true
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    --*)
      echo "Unknown option: $1" >&2
      usage >&2
      exit 1
      ;;
    *)
      if [[ -n "$input_file" ]]; then
        echo "Only one session file can be restored at a time." >&2
        exit 1
      fi
      input_file="$1"
      ;;
  esac
  shift
done

case "$window_placement" in
  current-screen|saved-bounds|main-display)
    ;;
  *)
    echo "--window-placement must be one of: current-screen, saved-bounds, main-display." >&2
    exit 1
    ;;
esac

if $ignore_bounds_alias && $window_placement_explicit; then
  echo "--ignore-bounds cannot be combined with --window-placement." >&2
  exit 1
fi

if $ignore_bounds_alias; then
  window_placement="current-screen"
fi

require_osascript

if $list_only; then
  list_sessions
  exit 0
fi

if [[ ! -d "$EDGE_APP" ]]; then
  echo "Microsoft Edge was not found at $EDGE_APP" >&2
  echo "Install Edge or update EDGE_APP in this script if Edge lives elsewhere." >&2
  exit 1
fi

mkdir -p "$SESSION_DIR"

if [[ -z "$input_file" ]]; then
  input_file="$(latest_session)"
  echo "No session file provided; using latest: $input_file"
fi

if [[ ! -f "$input_file" ]]; then
  echo "Session file not found: $input_file" >&2
  exit 1
fi

script_args=()
$dry_run && script_args+=(--dry-run)
$dedupe && script_args+=(--dedupe)
script_args+=(--window-placement "$window_placement")
$active_only && script_args+=(--active-only)
script_args+=(--delay "$delay_seconds")
script_args+=("$input_file")

if $dry_run; then
  if ! output="$(osascript "$SCRIPT_PATH" "${script_args[@]}" 2>&1)"; then
    echo "Session validation failed." >&2
    echo "$output" >&2
    exit 1
  fi
  echo "$output"
  exit 0
fi

echo "Restoring session into additional Edge windows: $input_file"
if ! output="$(osascript "$SCRIPT_PATH" "${script_args[@]}" 2>&1)"; then
  echo "Could not restore the Edge session." >&2
  echo "$output" >&2
  echo "" >&2
  echo "If macOS blocked automation, allow your terminal app to control Microsoft Edge:" >&2
  echo "System Settings -> Privacy & Security -> Automation" >&2
  exit 1
fi

echo "$output"
if [[ "$output" == *"Failed:"* ]]; then
  mkdir -p "$LOG_DIR"
  log_file="$LOG_DIR/restore-$(date +%Y-%m-%d-%H%M%S).log"
  {
    echo "Session: $input_file"
    echo "Options: dedupe=$dedupe window_placement=$window_placement active_only=$active_only delay_seconds=$delay_seconds"
    echo ""
    echo "$output"
  } > "$log_file"
  echo "Failure log: $log_file"
fi
