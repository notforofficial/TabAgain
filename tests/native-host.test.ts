import { describe, expect, it } from "vitest";
import { isNativeHostLaunch, nativeHostOrigin } from "../src/main/native-host";
import {
  nativeHostWrapperScript,
  windowsNativeHostPath
} from "../src/main/native-host-registration";
import { developmentExtensionId } from "../src/shared/protocol";

describe("native host launch detection", () => {
  it("recognizes the fixed TabAgain extension origin", () => {
    const origin = `chrome-extension://${developmentExtensionId}/`;
    expect(nativeHostOrigin(["TabAgain", origin])).toBe(origin);
    expect(isNativeHostLaunch(["TabAgain", origin])).toBe(true);
  });

  it("does not mistake a normal desktop launch for native messaging", () => {
    expect(nativeHostOrigin(["TabAgain"])).toBeUndefined();
    expect(isNativeHostLaunch(["TabAgain"])).toBe(false);
  });
});

describe("native host wrapper", () => {
  it("starts the bridge without launching the Electron GUI", () => {
    const script = nativeHostWrapperScript(
      "/Applications/TabAgain.app/Contents/MacOS/TabAgain",
      "/Applications/TabAgain.app/Contents/Resources/native-host/native-host.cjs"
    );

    expect(script).toContain("ELECTRON_RUN_AS_NODE=1");
    expect(script).toContain("native-host/native-host.cjs");
    expect(script).toContain('"$@"');
  });

  it("uses the dedicated Windows native messaging executable", () => {
    expect(windowsNativeHostPath("C:\\Program Files\\TabAgain\\resources"))
      .toBe("C:\\Program Files\\TabAgain\\resources\\native-host\\tabagain-native-host.exe");
  });
});
