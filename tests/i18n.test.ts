import { describe, expect, it } from "vitest";
import type { AppLanguage } from "../src/shared/types";
import {
  documentLanguage,
  languageOptions,
  resolvedLanguage,
  translator
} from "../src/renderer/i18n";

describe("interface localization", () => {
  it("offers the eight requested languages plus system default", () => {
    expect(languageOptions.map((option) => option.value)).toEqual([
      "system", "en", "zh-Hans", "zh-Hant", "ja", "ko", "fr", "es", "it"
    ]);
  });

  it("has usable primary workflow labels in every explicit language", () => {
    for (const language of languageOptions.map((option) => option.value).filter(
      (value): value is Exclude<AppLanguage, "system"> => value !== "system"
    )) {
      const t = translator(language);
      expect(t("saveWindows")).not.toBe("");
      expect(t("openSavedTabs")).not.toBe("");
      expect(t("refreshWindows")).not.toBe("");
      expect(t("saveDefaults")).not.toBe("");
      expect(t("defaultSessionNameFormat")).not.toBe("");
      expect(t("sessionNameFormatHelp")).toContain("{browser}");
      expect(t("sessionNameFormatHelp")).toContain("{date}");
      expect(t("sessionNameFormatHelp")).toContain("{time}");
      expect(t("sessionNameFormatHelp")).toContain("-01");
      expect(t("sessionNameFormatExample", { name: "Edge-2026-0823-0905-01" }))
        .toContain("Edge-2026-0823-0905-01");
      expect(t("saveFailed")).not.toBe("");
      expect(t("openFailed", { browser: "Edge" })).not.toContain("{browser}");
    }
  });

  it("uses localized, cross-platform extension settings copy", () => {
    for (const language of languageOptions.map((option) => option.value).filter(
      (value): value is Exclude<AppLanguage, "system"> => value !== "system"
    )) {
      const t = translator(language);
      expect(t("extensionLanguageNote")).not.toBe("");
      expect(t("permissionsText")).not.toMatch(/unrelated macOS|无关的 macOS|無關的 macOS|macOS 権限|macOS 권한|autorisation macOS|permisos de macOS|autorizzazioni macOS/i);
      expect(t("reveal")).not.toMatch(/Finder|访达/i);
    }

    expect(translator("zh-Hans")("restoreDefaults")).toBe("打开选项");
    expect(translator("zh-Hans")("saveDefaults")).toBe("保存选项");
    expect(translator("zh-Hans")("defaultSessionNameFormat")).toBe("默认名称格式");
    expect(translator("zh-Hans")("permissions")).toBe("扩展权限");
    expect(translator("en")("reveal")).toBe("Open Folder");
  });

  it("shows concise guidance instead of internal error text", () => {
    const message = translator("zh-Hans")("refreshWindowsFailed", { browser: "Microsoft Edge" });
    expect(message).toContain("连接 TabAgain 扩展");
    expect(message).not.toContain("Error invoking remote method");
    expect(message).not.toContain("tabagain:browser-list-windows");
  });

  it("interpolates counts without unsafe HTML", () => {
    expect(translator("en")("selectedTabs", { count: 3 })).toBe("3 selected");
  });

  it("uses the desktop system locale instead of Electron's renderer fallback", () => {
    expect(resolvedLanguage("system", "zh-CN")).toBe("zh-Hans");
    expect(resolvedLanguage("system", "zh-TW")).toBe("zh-Hant");
    expect(translator("system", "ja-JP")("settings")).toBe("設定");
    expect(documentLanguage("system", "zh-Hans-CN")).toBe("zh-Hans-CN");
    expect(documentLanguage("fr", "zh-Hans-CN")).toBe("fr");
  });
});
