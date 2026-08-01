# Packaging Notes

These notes describe local packaging for the SwiftUI GUI using only Command Line Tools. Full Xcode and opening Xcode are not required.

## Build The .app

From the repository root:

```zsh
./build-app.sh
```

The app version defaults to an exact Git version tag such as `v0.1.3`. On an
untagged commit, the nearest version tag is used with a warning. Builds from a
working tree with uncommitted changes also print a warning. To set the version
explicitly for a local build:

```zsh
APP_VERSION=0.1.4 ./build-app.sh
```

This script:

- runs `swift build -c release`
- removes any previous `dist/TabAgain.app`
- creates a standard macOS app bundle
- copies the release executable into `Contents/MacOS/`
- copies the existing shell and AppleScript resources into `Contents/Resources/Scripts/`
- copies localized `InfoPlist.strings` files into the corresponding `.lproj` resource directories
- copies `assets/AppIcon.icns` into `Contents/Resources/AppIcon.icns` when it exists
- generates `Contents/Info.plist`

Output:

```text
dist/TabAgain.app
```

Run the app:

```zsh
open "dist/TabAgain.app"
```

The first run may trigger macOS Automation permission. Allow the app to control Microsoft Edge.

## App Icon

To build the app with a custom icon, place a prepared macOS icon file at:

```text
assets/AppIcon.icns
```

The project keeps the original 1024 x 1024 artwork at
`assets/AppIcon-source.png` and its provenance notes at `assets/ICON.md`.
These files are for review and future editing; the build uses the prepared
`.icns` file directly.

If you already have a finished `.icns` icon from a macOS icon tool, use that file directly. `build-app.sh` copies it into the app bundle as:

```text
dist/TabAgain.app/Contents/Resources/AppIcon.icns
```

If `assets/AppIcon.icns` is missing, the app still builds and prints a warning that it is using no custom icon.

Finder may cache old app icons. If a rebuilt app still appears with an old icon, rename the app bundle, move it to another folder, or relaunch Finder.

## Create The .dmg

From the repository root:

```zsh
./build-dmg.sh
```

This script calls `./build-app.sh`, removes any previous DMG, and creates:

```text
dist/TabAgain.dmg
```

It uses the readable volume name:

```text
TabAgain
```

## Bundle Layout

The generated app uses this layout:

```text
dist/TabAgain.app/
  Contents/
    Info.plist
    MacOS/
      TabAgain
    Resources/
      AppIcon.icns
      en.lproj/InfoPlist.strings
      zh-Hans.lproj/InfoPlist.strings
      ...
      Scripts/
        save-edge-session.sh
        restore-edge-session.sh
        scripts/
          save-edge-session.applescript
          restore-edge-session.applescript
```

Shell script executable permissions are preserved by `build-app.sh`.

## Personal Unsigned Usage

This is unsigned local-use packaging. Unsigned apps may show Gatekeeper warnings, especially after being copied between machines. For personal use on the same Mac, launching from Finder or `open` may be enough. If macOS blocks the app, use System Settings privacy/security controls for local apps you trust.

## Future Developer ID Signing And Notarization

Developer ID signing and notarization are future distribution steps. If Developer ID credentials are available later:

```zsh
codesign --deep --force --options runtime \
  --sign "Developer ID Application: Your Name (TEAMID)" \
  "dist/TabAgain.app"

ditto -c -k --keepParent \
  "dist/TabAgain.app" \
  "dist/TabAgain.zip"

xcrun notarytool submit \
  "dist/TabAgain.zip" \
  --keychain-profile "notary-profile" \
  --wait

xcrun stapler staple "dist/TabAgain.app"
```

Do not attempt this unless signing identities and notarization credentials are already configured.

## Why Application Support

Do not store sessions or logs inside the `.app` bundle:

- Apps may be read-only after installation.
- App updates replace the bundle and can delete bundled data.
- User data remains under `~/Library/Application Support/Edge Reading Session/` for compatibility with versions released before the TabAgain rename.
- Keeping user data outside the bundle helps preserve the local-only privacy model and makes backup/removal behavior clearer.
