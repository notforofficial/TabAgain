import { contextBridge, ipcRenderer } from "electron";
import { ipcChannels } from "../shared/protocol";
import type { ExternalPage, RevealPathKind, TabAgainDesktopAPI } from "../shared/desktop-api";
import type {
  AppSettings,
  BrowserConnectionStatus,
  BrowserKind,
  RestoreSavedSessionRequest,
  SaveSessionRequest
} from "../shared/types";

const api: TabAgainDesktopAPI = {
  bootstrap: () => ipcRenderer.invoke(ipcChannels.bootstrap),
  listBrowserWindows: (browser: BrowserKind) =>
    ipcRenderer.invoke(ipcChannels.browserListWindows, browser),
  browserConnections: () => ipcRenderer.invoke(ipcChannels.browserConnections),
  cancelRestore: (browser: BrowserKind) =>
    ipcRenderer.invoke(ipcChannels.browserCancelRestore, browser),
  listSessions: () => ipcRenderer.invoke(ipcChannels.sessionList),
  listDeletedSessions: () => ipcRenderer.invoke(ipcChannels.sessionDeletedList),
  readSession: (sessionId: string) => ipcRenderer.invoke(ipcChannels.sessionRead, sessionId),
  saveSession: (request: SaveSessionRequest) => ipcRenderer.invoke(ipcChannels.sessionSave, request),
  restoreSession: (request: RestoreSavedSessionRequest) =>
    ipcRenderer.invoke(ipcChannels.sessionRestore, request),
  moveSessionToRecentlyDeleted: (sessionId: string) =>
    ipcRenderer.invoke(ipcChannels.sessionMoveToRecentlyDeleted, sessionId),
  restoreDeletedSession: (sessionId: string) =>
    ipcRenderer.invoke(ipcChannels.sessionRestoreDeleted, sessionId),
  permanentlyDeleteSession: (sessionId: string) =>
    ipcRenderer.invoke(ipcChannels.sessionPermanentlyDelete, sessionId),
  updateSettings: (patch: Partial<AppSettings>) =>
    ipcRenderer.invoke(ipcChannels.settingsUpdate, patch),
  revealPath: (kind: RevealPathKind) => ipcRenderer.invoke(ipcChannels.revealPath, kind),
  clearTemporarySessions: () => ipcRenderer.invoke(ipcChannels.clearTemporarySessions),
  openExternal: (page: ExternalPage) => ipcRenderer.invoke(ipcChannels.openExternal, page),
  showURLContextMenu: (url: string, copyLabel: string) =>
    ipcRenderer.invoke(ipcChannels.showURLContextMenu, url, copyLabel),
  onBrowsersChanged: (listener: (status: BrowserConnectionStatus) => void) => {
    const wrapped = (_event: Electron.IpcRendererEvent, status: BrowserConnectionStatus): void => {
      listener(status);
    };
    ipcRenderer.on(ipcChannels.browsersChanged, wrapped);
    return () => ipcRenderer.removeListener(ipcChannels.browsersChanged, wrapped);
  },
  onOpenSettings: (listener: () => void) => {
    const wrapped = (): void => listener();
    ipcRenderer.on(ipcChannels.openSettings, wrapped);
    return () => ipcRenderer.removeListener(ipcChannels.openSettings, wrapped);
  }
};

contextBridge.exposeInMainWorld("tabAgain", api);
