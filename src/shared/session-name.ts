import type { BrowserKind } from "./types";

export const defaultSessionNameFormat = "{browser}-{date}-{time}";

const maximumFormatLength = 120;

export function normalizeSessionNameFormat(value: unknown): string {
  if (typeof value !== "string") return defaultSessionNameFormat;
  const normalized = value.trim().normalize("NFKC")
    .replace(/[\u0000-\u001F]/g, "")
    .slice(0, maximumFormatLength);
  return normalized || defaultSessionNameFormat;
}

export function formatSessionName(
  format: string,
  browser: BrowserKind,
  date = new Date()
): string {
  const expanded = normalizeSessionNameFormat(format)
    .replaceAll("{browser}", browser === "edge" ? "Edge" : "Chrome")
    .replaceAll("{date}", formatDate(date))
    .replaceAll("{time}", formatTime(date));
  return safeSessionName(expanded);
}

export function nextGeneratedSessionName(
  baseName: string,
  existingFileNames: Iterable<string>
): string {
  const safeBaseName = safeSessionName(baseName);
  const pattern = new RegExp(`^${escapeRegularExpression(safeBaseName)}-(\\d+)\\.json$`);
  let highestSequence = 0;

  for (const fileName of existingFileNames) {
    const match = pattern.exec(fileName);
    if (!match) continue;
    const sequence = Number(match[1]);
    if (Number.isSafeInteger(sequence)) highestSequence = Math.max(highestSequence, sequence);
  }

  return `${safeBaseName}-${String(highestSequence + 1).padStart(2, "0")}`;
}

export function safeSessionName(value: string): string {
  const normalized = value.trim().normalize("NFKC")
    .replace(/[\\/:*?"<>|\u0000-\u001F]/g, "-")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^[.-]+|[.-]+$/g, "")
    .slice(0, 80)
    .replace(/[.-]+$/g, "");
  return normalized || "session";
}

function formatDate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}${pad(date.getDate())}`;
}

function formatTime(date: Date): string {
  return `${pad(date.getHours())}${pad(date.getMinutes())}`;
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function escapeRegularExpression(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
