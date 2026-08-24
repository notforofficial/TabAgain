import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { defaultSessionNameFormat, normalizeSessionNameFormat } from "../shared/session-name";
import type { AppSettings } from "../shared/types";

export const defaultSettings: AppSettings = {
  language: "system",
  preferredBrowser: "auto",
  defaultSessionNameFormat,
  skipAlreadyOpen: false,
  delaySeconds: 0,
  windowPlacement: "current-screen"
};

export class SettingsStore {
  constructor(private readonly filePath: string) {}

  async read(): Promise<AppSettings> {
    try {
      const value: unknown = JSON.parse(await readFile(this.filePath, "utf8"));
      return parseSettings(value);
    } catch (error) {
      if (isMissingFile(error)) return { ...defaultSettings };
      return { ...defaultSettings };
    }
  }

  async update(patch: Partial<AppSettings>): Promise<AppSettings> {
    const current = await this.read();
    const next = parseSettings({ ...current, ...patch });
    await mkdir(dirname(this.filePath), { recursive: true });
    const temporaryPath = `${this.filePath}.${process.pid}.tmp`;
    await writeFile(temporaryPath, `${JSON.stringify(next, null, 2)}\n`, { mode: 0o600 });
    await rename(temporaryPath, this.filePath);
    return next;
  }
}

function parseSettings(value: unknown): AppSettings {
  const record = isRecord(value) ? value : {};
  const language = ["system", "en", "zh-Hans", "zh-Hant", "ja", "ko", "fr", "es", "it"]
    .includes(String(record.language))
    ? record.language as AppSettings["language"]
    : defaultSettings.language;
  const preferredBrowser = ["auto", "edge", "chrome"].includes(String(record.preferredBrowser))
    ? record.preferredBrowser as AppSettings["preferredBrowser"]
    : defaultSettings.preferredBrowser;
  const delaySeconds = [0, 1, 3, 5].includes(Number(record.delaySeconds))
    ? Number(record.delaySeconds) as AppSettings["delaySeconds"]
    : defaultSettings.delaySeconds;
  const windowPlacement = ["current-screen", "saved-bounds", "main-display"]
    .includes(String(record.windowPlacement))
    ? record.windowPlacement as AppSettings["windowPlacement"]
    : defaultSettings.windowPlacement;
  return {
    language,
    preferredBrowser,
    defaultSessionNameFormat: normalizeSessionNameFormat(record.defaultSessionNameFormat),
    delaySeconds,
    windowPlacement,
    skipAlreadyOpen: record.skipAlreadyOpen === true
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isMissingFile(error: unknown): boolean {
  return isRecord(error) && error.code === "ENOENT";
}
