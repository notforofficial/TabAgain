import { describe, expect, it } from "vitest";
import {
  defaultSessionNameFormat,
  formatSessionName,
  nextGeneratedSessionName,
  normalizeSessionNameFormat,
  safeSessionName
} from "../src/shared/session-name";

const fixedDate = new Date(2026, 7, 23, 9, 5, 7);

describe("session name formatting", () => {
  it("expands the default format with the selected browser and local date", () => {
    expect(formatSessionName(defaultSessionNameFormat, "edge", fixedDate))
      .toBe("Edge-2026-0823-0905");
    expect(formatSessionName(defaultSessionNameFormat, "chrome", fixedDate))
      .toBe("Chrome-2026-0823-0905");
  });

  it("supports custom text and the documented tokens", () => {
    expect(formatSessionName("papers-{browser}-{date}", "chrome", fixedDate))
      .toBe("papers-Chrome-2026-0823");
  });

  it("increments the sequence for the same generated minute", () => {
    const baseName = "Edge-2026-0823-1145";
    expect(nextGeneratedSessionName(baseName, [])).toBe(`${baseName}-01`);
    expect(nextGeneratedSessionName(baseName, [
      `${baseName}-01.json`,
      `${baseName}-03.json`,
      "Edge-2026-0823-1146-01.json",
      `${baseName}-random.json`
    ])).toBe(`${baseName}-04`);
  });

  it("restarts the sequence for a different minute", () => {
    expect(nextGeneratedSessionName("Edge-2026-0823-1146", [
      "Edge-2026-0823-1145-01.json",
      "Edge-2026-0823-1145-02.json"
    ])).toBe("Edge-2026-0823-1146-01");
  });

  it("removes characters that are unsafe in file names", () => {
    expect(safeSessionName(" papers / SSO: review? ")).toBe("papers-SSO-review");
  });

  it("uses the default format when a custom format is empty", () => {
    expect(normalizeSessionNameFormat("  ")).toBe(defaultSessionNameFormat);
  });
});
