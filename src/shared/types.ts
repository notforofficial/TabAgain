export type BrowserKind = "edge" | "chrome";

export interface BrowserDescriptor {
  kind: BrowserKind;
  name: string;
  version?: string;
  platform?: string;
  extensionId?: string;
}

export interface WindowBounds {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface BrowserTabSummary {
  tabIndex: number;
  title: string;
  url: string;
  active: boolean;
}

export interface BrowserWindowSummary {
  windowId: number;
  windowIndex: number;
  tabCount: number;
  activeTabIndex: number;
  activeTabTitle: string;
  activeTabURL: string;
  tabs?: BrowserTabSummary[];
  bounds?: WindowBounds;
}

export interface SavedTab {
  index?: number;
  title: string;
  url: string;
  active?: boolean;
}

export interface SavedWindow {
  index?: number;
  title?: string;
  activeTabIndex?: number;
  bounds?: number[];
  tabs: SavedTab[];
}

export interface SavedSession {
  format?: string;
  schemaVersion?: number;
  app?: string;
  browser?: string;
  browserVersion?: string;
  platform?: string;
  osVersion?: string;
  createdAt?: string;
  savedAt?: string;
  macOSVersion?: string;
  edgeVersion?: string;
  windowCount?: number;
  tabCount?: number;
  windows: SavedWindow[];
}

export interface SessionMetadata {
  schemaVersion?: number;
  app?: string;
  browser?: string;
  browserVersion?: string;
  platform?: string;
  osVersion?: string;
  createdAt?: string;
  savedAt?: string;
  macOSVersion?: string;
  edgeVersion?: string;
  windowCount?: number;
  tabCount?: number;
}

export interface SessionListItem {
  id: string;
  fileName: string;
  modifiedAt: string;
  metadata?: SessionMetadata;
  error?: string;
}

export interface DeletedSessionListItem extends SessionListItem {
  deletedAt: string;
  expiresAt: string;
}

export interface SavedTabId {
  windowPosition: number;
  tabPosition: number;
}

export type WindowPlacement = "current-screen" | "saved-bounds" | "main-display";

export interface RestoreOptions {
  skipAlreadyOpen: boolean;
  delaySeconds: 0 | 1 | 3 | 5;
  windowPlacement: WindowPlacement;
}

export interface AppSettings extends RestoreOptions {
  language: AppLanguage;
  preferredBrowser: BrowserKind | "auto";
  defaultSessionNameFormat: string;
}

export type AppLanguage =
  | "system"
  | "en"
  | "zh-Hans"
  | "zh-Hant"
  | "ja"
  | "ko"
  | "fr"
  | "es"
  | "it";

export interface AppPaths {
  applicationSupport: string;
  sessions: string;
  recentlyDeleted: string;
  logs: string;
  temporarySessions: string;
  extension: string;
}

export interface BrowserConnectionStatus {
  edge?: BrowserDescriptor;
  chrome?: BrowserDescriptor;
}

export interface AppBootstrap {
  paths: AppPaths;
  settings: AppSettings;
  sessions: SessionListItem[];
  deletedSessions: DeletedSessionListItem[];
  browsers: BrowserConnectionStatus;
  systemLocale: string;
}

export interface SaveSessionRequest {
  browser: BrowserKind;
  windowIds: number[];
  sessionName: string;
  useDefaultNameFormat: boolean;
}

export interface RestoreSavedSessionRequest {
  browser: BrowserKind;
  sessionId: string;
  selectedTabIds?: SavedTabId[];
  options: RestoreOptions;
}

export interface RestoreReport {
  restoredWindows: number;
  restoredTabs: number;
  skippedDuplicates: number;
  skippedUnsupported: Array<{ url: string; reason: string }>;
  failures: Array<{ url?: string; reason: string }>;
  cancelled?: boolean;
}

export interface HostEnvironment {
  platform: string;
  osVersion: string;
}

export interface CaptureResult {
  browser: BrowserDescriptor;
  windows: SavedWindow[];
}
