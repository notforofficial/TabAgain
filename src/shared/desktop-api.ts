import type { ListWindowsResult } from "./protocol";
import type {
  AppBootstrap,
  AppPaths,
  AppSettings,
  BrowserConnectionStatus,
  BrowserKind,
  DeletedSessionListItem,
  RestoreReport,
  RestoreSavedSessionRequest,
  SaveSessionRequest,
  SavedSession,
  SessionListItem
} from "./types";

export type RevealPathKind = keyof Pick<AppPaths, "sessions" | "logs" | "temporarySessions" | "extension">;
export type ExternalPage = "github" | "releases";

export interface TabAgainDesktopAPI {
  bootstrap(): Promise<AppBootstrap>;
  listBrowserWindows(browser: BrowserKind): Promise<ListWindowsResult>;
  browserConnections(): Promise<BrowserConnectionStatus>;
  cancelRestore(browser: BrowserKind): Promise<{ cancelled: boolean }>;
  listSessions(): Promise<SessionListItem[]>;
  listDeletedSessions(): Promise<DeletedSessionListItem[]>;
  readSession(sessionId: string): Promise<SavedSession>;
  saveSession(request: SaveSessionRequest): Promise<SessionListItem>;
  restoreSession(request: RestoreSavedSessionRequest): Promise<RestoreReport>;
  moveSessionToRecentlyDeleted(sessionId: string): Promise<void>;
  restoreDeletedSession(sessionId: string): Promise<SessionListItem>;
  permanentlyDeleteSession(sessionId: string): Promise<void>;
  updateSettings(patch: Partial<AppSettings>): Promise<AppSettings>;
  revealPath(kind: RevealPathKind): Promise<void>;
  clearTemporarySessions(): Promise<void>;
  openExternal(page: ExternalPage): Promise<void>;
  showURLContextMenu(url: string, copyLabel: string): Promise<void>;
  onBrowsersChanged(listener: (status: BrowserConnectionStatus) => void): () => void;
  onOpenSettings(listener: () => void): () => void;
}
