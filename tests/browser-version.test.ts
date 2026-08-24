import { describe, expect, it } from "vitest";
import {
  browserKindFromUserAgent,
  resolveBrowserVersion
} from "../src/shared/browser-version";

const reducedEdgeUserAgent =
  "Mozilla/5.0 AppleWebKit/537.36 Chrome/151.0.0.0 Safari/537.36 Edg/151.0.0.0";
const reducedChromeUserAgent =
  "Mozilla/5.0 AppleWebKit/537.36 Chrome/151.0.0.0 Safari/537.36";

describe("browser version detection", () => {
  it("uses the complete Microsoft Edge version from Client Hints", () => {
    expect(browserKindFromUserAgent(reducedEdgeUserAgent)).toBe("edge");
    expect(resolveBrowserVersion("edge", {
      fullVersionList: [
        { brand: "Not_A Brand", version: "99.0.0.0" },
        { brand: "Chromium", version: "151.0.4129.101" },
        { brand: "Microsoft Edge", version: "151.0.4129.101" }
      ]
    }, reducedEdgeUserAgent)).toBe("151.0.4129.101");
  });

  it("uses the complete Google Chrome version from Client Hints", () => {
    expect(browserKindFromUserAgent(reducedChromeUserAgent)).toBe("chrome");
    expect(resolveBrowserVersion("chrome", {
      fullVersionList: [
        { brand: "Chromium", version: "151.0.4129.88" },
        { brand: "Google Chrome", version: "151.0.4129.88" }
      ]
    }, reducedChromeUserAgent)).toBe("151.0.4129.88");
  });

  it("falls back to uaFullVersion when a matching brand is unavailable", () => {
    expect(resolveBrowserVersion("edge", {
      uaFullVersion: "151.0.4129.101"
    }, reducedEdgeUserAgent)).toBe("151.0.4129.101");
  });

  it("falls back to the reduced User-Agent when Client Hints are unavailable", () => {
    expect(resolveBrowserVersion("edge", undefined, reducedEdgeUserAgent)).toBe("151.0.0.0");
    expect(resolveBrowserVersion("chrome", undefined, reducedChromeUserAgent)).toBe("151.0.0.0");
  });

  it("ignores malformed Client Hint versions", () => {
    expect(resolveBrowserVersion("edge", {
      fullVersionList: [{ brand: "Microsoft Edge", version: "unknown" }],
      uaFullVersion: "missing value"
    }, reducedEdgeUserAgent)).toBe("151.0.0.0");
  });
});
