# Packaging Notes

TabAgain now has a native Xcode project. Local app and DMG builds require a compatible full Xcode installation selected by `xcode-select`.

## Open In Xcode

From the repository root:

```zsh
open TabAgain.xcodeproj
```

Choose the shared `TabAgain` scheme. Use Run to launch the app or Product -> Test to run the test target. Archive is available later when distribution signing is configured. The native Xcode project is the only app build system and owns the application, core-library, and test targets directly.

## Build The .app

From the repository root:

```zsh
./build-app.sh
```

By default, packaging requires a clean working tree and an exact Git version
tag on `HEAD`, such as `v1.1.0`. This prevents newer source code from being
packaged with an older release version. To build uncommitted or untagged code
for local development, set the version explicitly:

```zsh
APP_VERSION=1.0.1 ./build-app.sh
```

This script:

- builds the shared `TabAgain` scheme in Xcode's Release configuration
- passes the Git-derived version into the Xcode build
- keeps DerivedData under `DerivedData/TabAgain/`
- lets Xcode create the standard macOS app bundle and localized resources
- copies the existing shell and AppleScript resources into `Contents/Resources/Scripts/`
- copies `assets/AppIcon.icns` into `Contents/Resources/AppIcon.icns` when it exists
- removes the previous `dist/TabAgain.app` and copies the finished Xcode product there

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

If you already have a finished `.icns` icon from a macOS icon tool, use that file directly. The Xcode build phase copies it into the app bundle as:

```text
dist/TabAgain.app/Contents/Resources/AppIcon.icns
```

If `assets/AppIcon.icns` is missing, the app still builds and Xcode prints a warning that it is using no custom icon.

Finder may cache old app icons. If a rebuilt app still appears with an old icon, rename the app bundle, move it to another folder, or relaunch Finder.

## Create The .dmg

From the repository root:

```zsh
./build-dmg.sh
```

For an uncommitted or untagged local development build, pass the same explicit
version override used by `build-app.sh`:

```zsh
APP_VERSION=1.0.1 ./build-dmg.sh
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

Shell script executable permissions are applied by the Xcode resource build phase and verified by `build-app.sh`.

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
