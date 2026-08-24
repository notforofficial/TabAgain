import type {
  BrowserDescriptor,
  CaptureResult,
  HostEnvironment,
  SavedSession,
  SavedTab,
  SavedTabId,
  SavedWindow,
  SessionMetadata
} from "./types";

const missingValue = "missing value";

export class SessionValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SessionValidationError";
  }
}

export function parseSavedSession(value: unknown): SavedSession {
  if (!isRecord(value) || !Array.isArray(value.windows)) {
    throw new SessionValidationError("Session JSON must contain a windows array.");
  }

  const windows = value.windows.map((window, windowPosition) => parseWindow(window, windowPosition));
  return {
    ...optionalSessionFields(value),
    windows
  };
}

export function metadataFromSession(session: SavedSession): SessionMetadata {
  return {
    ...(session.schemaVersion === undefined ? {} : { schemaVersion: session.schemaVersion }),
    ...(session.app === undefined ? {} : { app: session.app }),
    ...(session.browser === undefined ? {} : { browser: session.browser }),
    ...(session.browserVersion === undefined ? {} : { browserVersion: session.browserVersion }),
    ...(session.platform === undefined ? {} : { platform: session.platform }),
    ...(session.osVersion === undefined ? {} : { osVersion: session.osVersion }),
    ...(session.createdAt === undefined ? {} : { createdAt: session.createdAt }),
    ...(session.savedAt === undefined ? {} : { savedAt: session.savedAt }),
    ...(session.macOSVersion === undefined ? {} : { macOSVersion: session.macOSVersion }),
    ...(session.edgeVersion === undefined ? {} : { edgeVersion: session.edgeVersion }),
    windowCount: session.windows.length,
    tabCount: countTabs(session)
  };
}

export function createSavedSession(
  capture: CaptureResult,
  timestamp = localTimestamp(),
  host?: HostEnvironment
): SavedSession {
  const browser = capture.browser;
  const windows = capture.windows.map(normalizeWindow);
  return {
    format: "tabagain-session/v2",
    schemaVersion: 2,
    app: browser.name,
    browser: browser.name,
    ...(browser.version ? { browserVersion: browser.version } : {}),
    ...(browser.kind === "edge" && browser.version ? { edgeVersion: browser.version } : {}),
    ...(host?.platform || browser.platform ? { platform: host?.platform ?? browser.platform } : {}),
    ...(host?.osVersion ? { osVersion: host.osVersion } : {}),
    createdAt: timestamp,
    savedAt: timestamp,
    windowCount: windows.length,
    tabCount: windows.reduce((total, window) => total + window.tabs.length, 0),
    windows
  };
}

export function filterSession(
  session: SavedSession,
  selectedIds: readonly SavedTabId[],
  timestamp = localTimestamp()
): SavedSession {
  if (selectedIds.length === 0) {
    throw new SessionValidationError("Select one or more saved tabs first.");
  }

  const selected = new Set(selectedIds.map(tabIdKey));
  const windows: SavedWindow[] = [];

  session.windows.forEach((window, windowPosition) => {
    const originalActive = normalizedActivePosition(window);
    const selectedPositions = window.tabs
      .map((_, tabPosition) => tabPosition)
      .filter((tabPosition) => selected.has(tabIdKey({ windowPosition, tabPosition })));

    if (selectedPositions.length === 0) return;

    const activePosition = Math.max(0, selectedPositions.indexOf(originalActive));
    const tabs = selectedPositions.map((position, filteredPosition) => ({
      ...window.tabs[position]!,
      index: filteredPosition + 1,
      active: filteredPosition === activePosition
    }));

    windows.push({
      ...(window.index === undefined ? {} : { index: window.index }),
      ...(window.title === undefined ? {} : { title: window.title }),
      ...(window.bounds === undefined ? {} : { bounds: [...window.bounds] }),
      activeTabIndex: activePosition + 1,
      tabs
    });
  });

  if (windows.length === 0) {
    throw new SessionValidationError("The selected tabs no longer exist in this session.");
  }

  return {
    ...session,
    createdAt: timestamp,
    savedAt: timestamp,
    windowCount: windows.length,
    tabCount: windows.reduce((total, window) => total + window.tabs.length, 0),
    windows
  };
}

export function allTabIds(session: SavedSession): SavedTabId[] {
  return session.windows.flatMap((window, windowPosition) =>
    window.tabs.map((_, tabPosition) => ({ windowPosition, tabPosition }))
  );
}

export function tabIdKey(id: SavedTabId): string {
  return `${id.windowPosition}:${id.tabPosition}`;
}

export function parseTabIdKey(value: string): SavedTabId | undefined {
  const match = /^(\d+):(\d+)$/.exec(value);
  if (!match) return undefined;
  return { windowPosition: Number(match[1]), tabPosition: Number(match[2]) };
}

export function normalizedActivePosition(window: SavedWindow): number {
  const fromIndex = (window.activeTabIndex ?? 1) - 1;
  if (window.tabs[fromIndex]) return fromIndex;
  const fromFlag = window.tabs.findIndex((tab) => tab.active === true);
  return fromFlag >= 0 ? fromFlag : 0;
}

export function countTabs(session: SavedSession): number {
  return session.windows.reduce((total, window) => total + window.tabs.length, 0);
}

export function localTimestamp(date = new Date()): string {
  const offsetMinutes = -date.getTimezoneOffset();
  const sign = offsetMinutes >= 0 ? "+" : "-";
  const absolute = Math.abs(offsetMinutes);
  const hours = String(Math.floor(absolute / 60)).padStart(2, "0");
  const minutes = String(absolute % 60).padStart(2, "0");
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 19);
  return `${local}${sign}${hours}:${minutes}`;
}

export function displayTimestamp(value?: string): string {
  const clean = displayValue(value);
  if (!clean) return "Unknown";
  const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2}:\d{2})(?:\.\d+)?(Z|[+-]\d{2}:\d{2})$/.exec(clean);
  if (!match) return clean;
  return `${match[1]} ${match[2]} ${displayGMTOffset(match[3]!)}`;
}

export function displayOSVersion(value?: string): string | undefined {
  const clean = displayValue(value);
  if (!clean) return undefined;
  const normalized = clean.replaceAll("（", "(").replaceAll("）", ")");
  const version = /(?:^|[^A-Za-z0-9])(\d+(?:\.\d+)+)(?![A-Za-z0-9])/.exec(normalized)?.[1];
  if (version) return version;

  const withoutBuild = normalized
    .replace(/\s*\([^)]*(?:build|版号|[0-9]+[A-Za-z][0-9A-Za-z]*)[^)]*\)/gi, "")
    .replace(/^\s*(?:macOS|Windows|Version|版本)\s*/i, "")
    .trim();
  return withoutBuild && !/\b[0-9]+[A-Za-z][0-9A-Za-z]*\b/.test(withoutBuild)
    ? withoutBuild
    : undefined;
}

export function compactSessionSummary(
  metadata: SessionMetadata,
  labels: {
    unknown: string;
    window: (count: number) => string;
    tab: (count: number) => string;
  }
): string {
  const segments = [
    displayTimestamp(metadata.createdAt ?? metadata.savedAt).replace("Unknown", labels.unknown),
    labels.window(metadata.windowCount ?? 0),
    labels.tab(metadata.tabCount ?? 0)
  ];
  const browserVersion = displayValue(metadata.browserVersion ?? metadata.edgeVersion);
  if (browserVersion) {
    const browserName = metadata.browser ?? metadata.app ?? (metadata.edgeVersion ? "Edge" : "Browser");
    segments.push(`${browserName} ${browserVersion}`);
  }
  const osVersion = displayOSVersion(metadata.osVersion ?? metadata.macOSVersion);
  if (osVersion) segments.push(`${metadata.platform === "win32" ? "Windows" : "macOS"} ${osVersion}`);
  return segments.join(" · ");
}

function parseWindow(value: unknown, windowPosition: number): SavedWindow {
  if (!isRecord(value) || !Array.isArray(value.tabs)) {
    throw new SessionValidationError(`Window ${windowPosition + 1} must contain a tabs array.`);
  }
  const tabs = value.tabs.map((tab, tabPosition) => parseTab(tab, windowPosition, tabPosition));
  return {
    ...(optionalInteger(value.index) === undefined ? {} : { index: optionalInteger(value.index) }),
    ...(optionalString(value.title) === undefined ? {} : { title: optionalString(value.title) }),
    ...(optionalInteger(value.activeTabIndex) === undefined
      ? {}
      : { activeTabIndex: optionalInteger(value.activeTabIndex) }),
    ...(numberArray(value.bounds) === undefined ? {} : { bounds: numberArray(value.bounds) }),
    tabs
  } as SavedWindow;
}

function parseTab(value: unknown, windowPosition: number, tabPosition: number): SavedTab {
  if (!isRecord(value) || typeof value.url !== "string" || value.url.trim() === "") {
    throw new SessionValidationError(
      `Window ${windowPosition + 1}, tab ${tabPosition + 1} must contain a URL.`
    );
  }
  return {
    ...(optionalInteger(value.index) === undefined ? {} : { index: optionalInteger(value.index) }),
    title: optionalString(value.title) ?? value.url,
    url: value.url,
    ...(typeof value.active === "boolean" ? { active: value.active } : {})
  } as SavedTab;
}

function optionalSessionFields(value: Record<string, unknown>): Omit<SavedSession, "windows"> {
  const output: Omit<SavedSession, "windows"> = {};
  const stringKeys = [
    "format", "app", "browser", "browserVersion", "platform", "osVersion", "createdAt", "savedAt",
    "macOSVersion", "edgeVersion"
  ] as const;
  const integerKeys = ["schemaVersion", "windowCount", "tabCount"] as const;
  for (const key of stringKeys) {
    const field = optionalString(value[key]);
    if (field !== undefined) Object.assign(output, { [key]: field });
  }
  for (const key of integerKeys) {
    const field = optionalInteger(value[key]);
    if (field !== undefined) Object.assign(output, { [key]: field });
  }
  return output;
}

function normalizeWindow(window: SavedWindow, windowPosition: number): SavedWindow {
  const active = normalizedActivePosition(window);
  return {
    ...window,
    index: window.index ?? windowPosition + 1,
    activeTabIndex: active + 1,
    tabs: window.tabs.map((tab, tabPosition) => ({
      ...tab,
      index: tabPosition + 1,
      active: tabPosition === active
    }))
  };
}

function displayGMTOffset(offset: string): string {
  if (offset === "Z") return "GMT+0";
  const sign = offset[0];
  const [hours = "0", minutes = "0"] = offset.slice(1).split(":");
  return Number(minutes) === 0
    ? `GMT${sign}${Number(hours)}`
    : `GMT${sign}${Number(hours)}:${minutes}`;
}

function displayValue(value?: string): string | undefined {
  const clean = value?.trim();
  return clean && clean.toLowerCase() !== missingValue ? clean : undefined;
}

function optionalString(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

function optionalInteger(value: unknown): number | undefined {
  return typeof value === "number" && Number.isInteger(value) ? value : undefined;
}

function numberArray(value: unknown): number[] | undefined {
  return Array.isArray(value) && value.every((item) => typeof item === "number")
    ? value
    : undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
