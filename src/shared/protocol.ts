import type {
  BrowserDescriptor,
  BrowserWindowSummary,
  CaptureResult,
  RestoreOptions,
  RestoreReport,
  SavedSession
} from "./types";

export const nativeHostName = "app.tabagain.bridge";
export const developmentExtensionId = "bicglalofkkagibpmldhkkngoglhodba";

export type BrowserMethod =
  | "ping"
  | "listWindows"
  | "captureWindows"
  | "restoreSession"
  | "cancelRestore";

export interface BrowserRequest {
  id: string;
  method: BrowserMethod;
  params?: unknown;
}

export interface BrowserResponse {
  id: string;
  ok: boolean;
  result?: unknown;
  error?: string;
}

export interface BrowserHello {
  type: "hello";
  browser: BrowserDescriptor;
}

export type NativeBrowserMessage = BrowserHello | BrowserResponse;

export interface ListWindowsResult {
  browser: BrowserDescriptor;
  windows: BrowserWindowSummary[];
}

export interface CaptureWindowsParams {
  windowIds: number[];
}

export interface RestoreSessionParams {
  session: SavedSession;
  options: RestoreOptions;
}

export const ipcChannels = {
  bootstrap: "tabagain:bootstrap",
  browserListWindows: "tabagain:browser-list-windows",
  browserConnections: "tabagain:browser-connections",
  browserCancelRestore: "tabagain:browser-cancel-restore",
  sessionList: "tabagain:session-list",
  sessionDeletedList: "tabagain:session-deleted-list",
  sessionRead: "tabagain:session-read",
  sessionSave: "tabagain:session-save",
  sessionRestore: "tabagain:session-restore",
  sessionMoveToRecentlyDeleted: "tabagain:session-move-to-recently-deleted",
  sessionRestoreDeleted: "tabagain:session-restore-deleted",
  sessionPermanentlyDelete: "tabagain:session-permanently-delete",
  settingsUpdate: "tabagain:settings-update",
  revealPath: "tabagain:reveal-path",
  clearTemporarySessions: "tabagain:clear-temporary-sessions",
  openExternal: "tabagain:open-external",
  showURLContextMenu: "tabagain:show-url-context-menu",
  browsersChanged: "tabagain:browsers-changed",
  openSettings: "tabagain:open-settings"
} as const;

export function isBrowserResponse(value: unknown): value is BrowserResponse {
  if (!isRecord(value)) return false;
  return typeof value.id === "string" && typeof value.ok === "boolean";
}

export function isBrowserHello(value: unknown): value is BrowserHello {
  if (!isRecord(value) || value.type !== "hello" || !isRecord(value.browser)) return false;
  return value.browser.kind === "edge" || value.browser.kind === "chrome";
}

export function isListWindowsResult(value: unknown): value is ListWindowsResult {
  return isRecord(value)
    && isRecord(value.browser)
    && (value.browser.kind === "edge" || value.browser.kind === "chrome")
    && Array.isArray(value.windows)
    && value.windows.every(isBrowserWindowSummary);
}

export function isCaptureResult(value: unknown): value is CaptureResult {
  return isRecord(value) && isRecord(value.browser) && Array.isArray(value.windows);
}

export function isRestoreReport(value: unknown): value is RestoreReport {
  return isRecord(value)
    && typeof value.restoredWindows === "number"
    && typeof value.restoredTabs === "number"
    && typeof value.skippedDuplicates === "number"
    && Array.isArray(value.skippedUnsupported)
    && Array.isArray(value.failures);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isBrowserWindowSummary(value: unknown): boolean {
  if (!isRecord(value)) return false;
  if (
    typeof value.windowId !== "number"
    || typeof value.windowIndex !== "number"
    || typeof value.tabCount !== "number"
    || typeof value.activeTabIndex !== "number"
    || typeof value.activeTabTitle !== "string"
    || typeof value.activeTabURL !== "string"
  ) return false;
  if (value.tabs === undefined) return true;
  return Array.isArray(value.tabs) && value.tabs.every((tab) =>
    isRecord(tab)
    && typeof tab.tabIndex === "number"
    && typeof tab.title === "string"
    && typeof tab.url === "string"
    && typeof tab.active === "boolean"
  );
}
