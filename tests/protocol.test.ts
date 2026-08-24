import { describe, expect, it } from "vitest";
import { isListWindowsResult } from "../src/shared/protocol";

const windowSummary = {
  windowId: 42,
  windowIndex: 1,
  tabCount: 2,
  activeTabIndex: 2,
  activeTabTitle: "Second page",
  activeTabURL: "https://example.com/second"
};

describe("browser window list protocol", () => {
  it("accepts window summaries with expandable tab details", () => {
    expect(isListWindowsResult({
      browser: { kind: "edge", name: "Microsoft Edge" },
      windows: [{
        ...windowSummary,
        tabs: [
          { tabIndex: 1, title: "First page", url: "https://example.com/first", active: false },
          { tabIndex: 2, title: "Second page", url: "https://example.com/second", active: true }
        ]
      }]
    })).toBe(true);
  });

  it("keeps older extension summaries readable without tab details", () => {
    expect(isListWindowsResult({
      browser: { kind: "chrome", name: "Google Chrome" },
      windows: [windowSummary]
    })).toBe(true);
  });

  it("rejects malformed tab details", () => {
    expect(isListWindowsResult({
      browser: { kind: "edge", name: "Microsoft Edge" },
      windows: [{ ...windowSummary, tabs: [{ tabIndex: 1, title: "Broken" }] }]
    })).toBe(false);
  });
});
