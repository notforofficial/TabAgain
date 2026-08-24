import { describe, expect, it } from "vitest";
import {
  allTabIds,
  compactSessionSummary,
  createSavedSession,
  displayOSVersion,
  displayTimestamp,
  filterSession,
  parseSavedSession,
  SessionValidationError,
  tabIdKey
} from "../src/shared/session";
import type { CaptureResult, SavedSession } from "../src/shared/types";

const legacySession: SavedSession = {
  format: "edge-reading-session/v1",
  schemaVersion: 1,
  app: "Microsoft Edge",
  createdAt: "2026-05-02T03:09:12+08:00",
  edgeVersion: "147.0.3912.86",
  macOSVersion: "版本15.7.5（版号24G624）",
  windows: [
    {
      index: 4,
      activeTabIndex: 2,
      bounds: [10, 20, 1010, 720],
      tabs: [
        { index: 1, title: "First", url: "https://example.com/first", active: false },
        { index: 2, title: "Second", url: "https://example.com/second", active: true }
      ]
    },
    {
      index: 7,
      activeTabIndex: 1,
      tabs: [{ index: 1, title: "Third", url: "https://example.org/third", active: true }]
    }
  ]
};

describe("saved session compatibility", () => {
  it("decodes legacy multi-window sessions without losing window identity", () => {
    const decoded = parseSavedSession(JSON.parse(JSON.stringify(legacySession)));
    expect(decoded.windows).toHaveLength(2);
    expect(decoded.windows[0]?.index).toBe(4);
    expect(allTabIds(decoded).map(tabIdKey)).toEqual(["0:0", "0:1", "1:0"]);
  });

  it("filters tabs across windows and normalizes one active tab per output window", () => {
    const filtered = filterSession(legacySession, [
      { windowPosition: 0, tabPosition: 0 },
      { windowPosition: 1, tabPosition: 0 }
    ], "2026-08-22T12:00:00+08:00");
    expect(filtered.windowCount).toBe(2);
    expect(filtered.tabCount).toBe(2);
    expect(filtered.windows[0]?.activeTabIndex).toBe(1);
    expect(filtered.windows[0]?.tabs[0]?.active).toBe(true);
    expect(filtered.windows[1]?.tabs[0]?.active).toBe(true);
  });

  it("rejects malformed JSON rather than crashing callers", () => {
    expect(() => parseSavedSession({ windows: [{ tabs: [{ title: "No URL" }] }] }))
      .toThrow(SessionValidationError);
  });

  it("creates schema v2 metadata from extension capture data", () => {
    const capture: CaptureResult = {
      browser: { kind: "chrome", name: "Google Chrome", version: "140.0", platform: "MacIntel" },
      windows: legacySession.windows
    };
    const session = createSavedSession(
      capture,
      "2026-08-22T12:00:00+08:00",
      { platform: "darwin", osVersion: "15.7.5" }
    );
    expect(session.format).toBe("tabagain-session/v2");
    expect(session.schemaVersion).toBe(2);
    expect(session.browser).toBe("Google Chrome");
    expect(session.browserVersion).toBe("140.0");
    expect(session.platform).toBe("darwin");
    expect(session.osVersion).toBe("15.7.5");
    expect(session.windowCount).toBe(2);
    expect(session.tabCount).toBe(3);
  });

  it("preserves the complete Edge version in saved metadata", () => {
    const session = createSavedSession({
      browser: {
        kind: "edge",
        name: "Microsoft Edge",
        version: "151.0.4129.101",
        platform: "MacIntel"
      },
      windows: legacySession.windows
    });

    expect(session.browserVersion).toBe("151.0.4129.101");
    expect(session.edgeVersion).toBe("151.0.4129.101");
  });
});

describe("metadata display", () => {
  it("formats RFC3339 timestamps without changing storage", () => {
    expect(displayTimestamp("2026-05-01T18:21:25+05:30"))
      .toBe("2026-05-01 18:21:25 GMT+5:30");
    expect(displayTimestamp("missing value")).toBe("Unknown");
  });

  it("hides localized macOS build numbers", () => {
    expect(displayOSVersion("版本15.7.5（版号24G624）")).toBe("15.7.5");
    expect(displayOSVersion("Version 15.7.5 (Build 24G624)")).toBe("15.7.5");
    expect(displayOSVersion("macOS 15.7.5 (24G624)")).toBe("15.7.5");
  });

  it("keeps filename out of the compact summary", () => {
    const summary = compactSessionSummary({
      createdAt: legacySession.createdAt,
      windowCount: 1,
      tabCount: 2,
      edgeVersion: legacySession.edgeVersion,
      macOSVersion: legacySession.macOSVersion
    }, {
      unknown: "Unknown",
      window: (count) => `${count} window`,
      tab: (count) => `${count} tabs`
    });
    expect(summary).toContain("Edge 147.0.3912.86");
    expect(summary).toContain("macOS 15.7.5");
    expect(summary).not.toContain("24G624");
    expect(summary).not.toContain(".json");
  });
});
