# Packaging TabAgain

TabAgain uses Electron and electron-builder. Xcode is not part of the current
build.

## Prerequisites

The current development environment uses:

- Node.js 24
- pnpm 11
- macOS Command Line Tools for `hdiutil` and `ditto`

Install dependencies once from the repository root:

```zsh
pnpm install
```

The repository's `pnpm-workspace.yaml` allows the required Electron and
esbuild install scripts and rejects the unused electron-winstaller script.

## Validation

```zsh
pnpm typecheck
pnpm test
pnpm build
```

`pnpm build` compiles the Electron main process, bundles the sandboxed preload
script, builds the React renderer, and builds the shared browser extension.

## Build The macOS App

```zsh
./build-app.sh
```

The helper runs `pnpm run package:dir`, finds the unpacked electron-builder
product, and copies it to:

```text
dist/TabAgain.app
```

The app bundle contains the browser extension under
`Contents/Resources/extension/`. On first launch, TabAgain copies that folder
to Application Support and registers the per-user Native Messaging host for
Edge and Chrome.

## Build The DMG

```zsh
./build-dmg.sh
```

This rebuilds the app and creates:

```text
dist/TabAgain.dmg
```

The DMG is unsigned and intended for local testing. Finder and Dock may cache
old icons after repeated local builds.

## Build On Windows

Run the Windows build on a Windows machine:

```powershell
pnpm install
pnpm typecheck
pnpm test
pnpm run package:win
```

electron-builder writes the NSIS installer under `release/`. The Native
Messaging manifest is registered under the current user's Edge and Chrome
registry keys. The installer is unsigned until Windows code-signing credentials
are configured.

## Build The Standalone Browser Extension

From macOS, run:

```zsh
./build-extension-zip.sh
```

The script rebuilds the shared extension and creates:

```text
release/TabAgain-extension-v<version>.zip
```

The archive contains a top-level `TabAgain-extension/` folder with
`manifest.json`, the compiled service worker, localized messages, and icons.
After extracting it, choose **Load unpacked** in Edge or Chrome and select that
folder. This is the same extension bundled with the desktop installers. It
requires the running TabAgain desktop app and does not work as a standalone
session manager.

## Icons

- macOS uses `assets/AppIcon.icns`
- Windows uses `assets/AppIcon-source.png`

The build uses these prepared assets directly and does not redesign the icon.

## Packaging Security

The after-pack hook removes Electron's unused camera, microphone, Bluetooth,
audio-capture, and permissive network declarations from the macOS Info.plist.
It also removes Electron's default sample application archive.

The packaged renderer keeps:

- `sandbox: true`
- `contextIsolation: true`
- `nodeIntegration: false`
- a restrictive Content Security Policy

## Signing And Distribution

Current packages are unsigned. Public macOS distribution should later add:

- Developer ID Application signing
- hardened runtime
- Apple notarization and stapling

Public Windows distribution should later add an appropriate code-signing
certificate. Do not claim signed or trusted distribution until those steps are
configured and verified.

## Why User Data Is Outside The App

Sessions, settings, extension copies, and temporary restore files live under
the current user's Application Support or AppData directory. Updates can
replace the app without replacing user data, and no private session file is
copied into an APP, DMG, or installer artifact.
