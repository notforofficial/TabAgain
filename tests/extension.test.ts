import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const extensionRoot = resolve("extension");
const locales = ["en", "zh_CN", "zh_TW", "ja", "ko", "fr", "es", "it"];

describe("browser extension assets", () => {
  it("uses localized metadata and the TabAgain icon", async () => {
    const manifest = JSON.parse(
      await readFile(resolve(extensionRoot, "manifest.json"), "utf8")
    ) as Record<string, unknown>;

    expect(manifest.name).toBe("__MSG_extensionName__");
    expect(manifest.description).toBe("__MSG_extensionDescription__");
    expect(manifest.default_locale).toBe("en");
    expect(manifest.icons).toEqual({
      "16": "icons/icon16.png",
      "32": "icons/icon32.png",
      "48": "icons/icon48.png",
      "128": "icons/icon128.png"
    });
  });

  it("provides complete messages for every app language", async () => {
    for (const locale of locales) {
      const messages = JSON.parse(
        await readFile(resolve(extensionRoot, "_locales", locale, "messages.json"), "utf8")
      ) as Record<string, { message?: string }>;

      expect(messages.extensionName?.message).toContain("TabAgain");
      expect(messages.extensionDescription?.message).toContain("TabAgain");
      expect(messages.actionTitle?.message).toContain("TabAgain");
    }
  });

  it("provides correctly sized PNG icons", async () => {
    for (const size of [16, 32, 48, 128]) {
      const png = await readFile(resolve(extensionRoot, "icons", `icon${size}.png`));
      expect(png.subarray(1, 4).toString("ascii")).toBe("PNG");
      expect(png.readUInt32BE(16)).toBe(size);
      expect(png.readUInt32BE(20)).toBe(size);
    }
  });
});
