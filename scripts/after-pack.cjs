const { execFileSync } = require("node:child_process");
const { rmSync } = require("node:fs");
const { join } = require("node:path");

/** @param {import("electron-builder").AfterPackContext} context */
module.exports = async function afterPack(context) {
  if (context.electronPlatformName !== "darwin") return;

  const appName = context.packager.appInfo.productFilename;
  const contents = join(context.appOutDir, `${appName}.app`, "Contents");
  const infoPlist = join(contents, "Info.plist");
  const unwantedInfoKeys = [
    "NSAppTransportSecurity",
    "NSAudioCaptureUsageDescription",
    "NSBluetoothAlwaysUsageDescription",
    "NSBluetoothPeripheralUsageDescription",
    "NSCameraUsageDescription",
    "NSMicrophoneUsageDescription"
  ];

  for (const key of unwantedInfoKeys) {
    try {
      execFileSync("/usr/bin/plutil", ["-remove", key, infoPlist], { stdio: "ignore" });
    } catch {
      // The key is already absent.
    }
  }

  rmSync(join(contents, "Resources", "default_app.asar"), { force: true });

  try {
    execFileSync(
      "/usr/libexec/PlistBuddy",
      ["-c", "Delete :ElectronAsarIntegrity:Resources/default_app.asar", infoPlist],
      { stdio: "ignore" }
    );
  } catch {
    // The integrity entry is already absent.
  }
};
