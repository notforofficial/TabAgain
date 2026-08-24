# TabAgain Application Architecture

## Goal

TabAgain is a local desktop utility for saving and reopening selected Microsoft
Edge or Google Chrome windows and tabs. The current implementation uses:

- Electron for the macOS and Windows desktop shell
- React and TypeScript for the user interface
- one shared Manifest V3 extension for Edge and Chrome
- Chromium Native Messaging plus a user-local IPC endpoint for communication

The old Swift, AppleScript, and shell implementation is retained in Git history
but is not part of this branch's build.

## Components

### Desktop main process

The Electron main process owns:

- Application Support paths
- settings and session JSON files
- the local browser-bridge endpoint
- Native Messaging host registration
- safe IPC methods exposed to the renderer
- app-managed Recently Deleted with restore, permanent deletion, and automatic cleanup after 7 days

The renderer has no Node.js access. It uses a small, bundled preload API with
`contextIsolation` and Electron sandboxing enabled.

### Browser extension

The same unpacked extension runs in Edge and Chrome. It has only these
permissions:

- `tabs`: list requested windows and their tab titles/URLs
- `nativeMessaging`: communicate with the local TabAgain app
- `system.display`: validate saved window positions against current displays

The extension excludes incognito windows. It responds only to explicit desktop
requests to list, capture, or reopen windows and tabs.

### Local bridge

The browser launches a bundled, headless Native Messaging host. On macOS, it
runs through Electron's Node mode so browser reconnects do not launch the GUI or
create another Dock icon. The host validates the fixed extension origin and relays framed JSON to
the already-running desktop app through:

- a mode-`0600` Unix-domain socket on macOS
- a user-local named pipe on Windows

No HTTP server, remote API, telemetry endpoint, or cloud service is used.

## Workflows

### Save Windows

1. The app asks the selected connected browser for its normal windows.
2. The user selects one or more stable browser window IDs.
3. The extension captures only those windows.
4. The desktop app validates and writes one session JSON file atomically.

If a window ID becomes stale, saving fails and asks the user to refresh.

### Open Saved Tabs

The desktop app reads the saved JSON and either:

- filters it to selected tab identities, or
- sends the full session to the extension.

The extension creates browser windows and tabs while applying the selected
dedupe, exact delay, and window-placement settings. Delay is applied only
between successfully opened tabs.

## Storage

On macOS:

```text
~/Library/Application Support/TabAgain/
  sessions/
  temporary-sessions/
  extension/
  native-host/
  settings.json
```

Windows uses Electron's per-user application-data directory. Session and
settings data never live inside the application bundle.

The app currently creates a reserved `logs/` directory for compatibility but
does not write user-facing log files there, so it is not shown in Settings.

Normal saves use schema `tabagain-session/v2`. The reader also accepts the
earlier Edge Reading Session JSON shape so existing local sessions remain
usable.

## Security And Privacy

TabAgain does not read, copy, export, or modify:

- cookies, passwords, tokens, or authentication state
- `localStorage` or `sessionStorage`
- browsing history or form contents
- browser profile databases
- page body content

Restore actions reopen URLs and cannot bypass Cloudflare, CAPTCHA, MFA, SSO,
VPN, proxy, or site risk checks.

Session files may contain sensitive URLs, query parameters, page titles, or
local file paths. They should be treated as private. IPC inputs, session paths,
browser identities, and message sizes are validated before use.

## Supported UI Languages

The renderer includes English, Simplified Chinese, Traditional Chinese,
Japanese, Korean, French, Spanish, and Italian. The default follows the
operating-system language; a local setting can override it.

The extension name, description, and toolbar tooltip include the same eight
languages and follow the Edge or Chrome interface language. A language selected
only inside the desktop app does not override browser-owned extension UI.

Release builds also provide the compiled unpacked extension as a standalone
ZIP. It contains the same extension bundled with the desktop installers. The
extension still requires the running TabAgain desktop app and its registered
Native Messaging host.

## Non-Goals

- no login-state backup or security-check bypass
- no browser profile manipulation
- no cloud sync or background monitoring
- no automatic extension-store publishing in this phase
- no signing or notarization without configured distribution credentials
