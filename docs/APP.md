# TabAgain GUI App

## Goal

Build a local-only macOS GUI for saving, previewing, and restoring Microsoft Edge reading sessions while preserving the existing shell and AppleScript workflow. The user-facing app name is TabAgain; the CLI remains usable for debugging and automation.

## MVP Scope

- Show the app-managed sessions and logs directories.
- Save the current Edge session by calling `save-edge-session.sh`.
- List current Edge windows by calling `save-edge-session.sh --list-windows`.
- Save selected Edge windows by stable Edge window ID, with `--windows 1,3` retained for CLI compatibility.
- List saved session JSON files newest first.
- Decode and show metadata: `createdAt`, `windowCount`, `tabCount`, `edgeVersion`, and `macOSVersion`.
- Preview a selected session by calling `restore-edge-session.sh --dry-run`.
- Restore a selected session by calling `restore-edge-session.sh`.
- Expose restore options for `--dedupe` and `--window-placement`.
- Expose safer restore pacing options for `--active-only` and `--delay`.
- Show stdout/stderr and clear errors in the UI.

## Storage Locations

The GUI stores app-managed data under:

```text
~/Library/Application Support/Edge Reading Session/sessions/
~/Library/Application Support/Edge Reading Session/logs/
~/Library/Application Support/Edge Reading Session/temporary-sessions/
```

The pre-rename bundle identifier and Application Support directory are intentionally retained so TabAgain can continue using existing restore settings, sessions, and logs. macOS may still ask for Automation permission again if it treats the renamed app bundle as a new copy.

The CLI still defaults to repo-local `sessions/` and `logs/`. The GUI points the same scripts at Application Support using environment variables:

```text
EDGE_READING_SESSION_SESSIONS_DIR
EDGE_READING_SESSION_LOGS_DIR
```

User data must not be stored inside the `.app` bundle. Filtered selected-tab
session files are removed after each preview/open command; the Settings cleanup
control remains available for leftovers from interrupted or older runs.

## SwiftUI Implementation Approach

The first app skeleton is a Swift Package with:

- `EdgeReadingSessionCore`: session metadata decoding, session listing, script location, and script execution helpers.
- `EdgeReadingSession`: a SwiftUI macOS executable target.
- `EdgeReadingSessionTests`: lightweight validation for metadata decoding, command construction, process output, and README examples. Run it through `./test.sh` on Command Line Tools-only installations.

Script execution uses `Process` with an executable URL and argument array. User input is passed as an argument, not interpolated into a shell command.

During development, the app locates scripts in the repository root. When packaged, scripts should be copied into:

```text
TabAgain.app/Contents/Resources/Scripts/
```

The current app code checks both locations.

## Permissions Model

The app requests no unrelated permissions. macOS may ask for Automation permission when the app or terminal controls Microsoft Edge through AppleScript.

The packaged app includes localized `InfoPlist.strings` files for every supported language. Custom SwiftUI text follows the language selected inside TabAgain immediately; macOS-owned menus and permission prompts follow the system-selected bundle localization and may require an app relaunch after a system language change.

User-facing guidance should point to:

```text
System Settings -> Privacy & Security -> Automation
```

## Packaging Plan

1. Build the Swift executable locally.
2. Create an `.app` bundle.
3. Copy the executable into `Contents/MacOS/`.
4. Copy the existing shell and AppleScript files into `Contents/Resources/Scripts/`.
5. Create a `.dmg` for personal distribution.
6. Add Developer ID signing and notarization later if needed.

See `docs/PACKAGING.md` for command examples.

## Privacy Model

The GUI does not add background networking, telemetry, analytics, cloud sync, or remote APIs. The Help menu has explicit commands that open the project's GitHub page or latest Release page in the user's default browser. It does not read Edge profile databases and does not access cookies, passwords, tokens, localStorage, sessionStorage, browsing history, or form contents.

Active-tabs-only and delayed restore modes only change URL opening scope and pacing. They do not bypass Cloudflare, CAPTCHA, MFA, SSO, VPN, proxy, or site risk checks.

Session JSON and restore logs may still contain sensitive URLs, query parameters, page titles, or local file paths. Treat Application Support `sessions/` and `logs/` as private user data.

## Non-Goals For v1

- No cookie, token, localStorage, sessionStorage, or Edge profile backup.
- No browser extension.
- No cloud sync.
- No background monitoring.
- No login bypass, MFA bypass, CAPTCHA bypass, or institution policy bypass.
- No full replacement of the shell/AppleScript workflow.
- No polished signed/notarized release pipeline unless Developer ID credentials are already configured.
