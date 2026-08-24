import {
  app, BrowserWindow, clipboard, ipcMain, Menu, shell, type IpcMainInvokeEvent
} from "electron";
import { mkdir } from "node:fs/promises";
import { release } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { BrowserBridge } from "./browser-bridge";
import { applicationMenuLabels } from "./menu-labels";
import { isNativeHostLaunch, runNativeMessagingHost } from "./native-host";
import { prepareBrowserIntegration } from "./native-host-registration";
import { appPaths, applicationSupportRoot, bridgeEndpoint } from "./paths";
import { SessionStore } from "./session-store";
import { SettingsStore } from "./settings-store";
import {
  ipcChannels,
  isCaptureResult,
  isListWindowsResult,
  isRestoreReport,
  type CaptureWindowsParams,
  type RestoreSessionParams
} from "../shared/protocol";
import type { ExternalPage, RevealPathKind } from "../shared/desktop-api";
import { filterSession } from "../shared/session";
import type {
  AppBootstrap,
  AppSettings,
  BrowserKind,
  BrowserWindowSummary,
  CaptureResult,
  RestoreSavedSessionRequest,
  SaveSessionRequest
} from "../shared/types";

const supportRoot = applicationSupportRoot();
const paths = appPaths(supportRoot);
const endpoint = bridgeEndpoint();

if (isNativeHostLaunch()) {
  if (process.platform === "darwin") {
    app.setActivationPolicy("prohibited");
    app.dock?.hide();
  }
  runNativeMessagingHost(endpoint);
} else {
  app.setPath("userData", supportRoot);
  void runDesktopApp();
}

async function runDesktopApp(): Promise<void> {
  if (!app.requestSingleInstanceLock()) {
    app.quit();
    return;
  }

  const bridge = new BrowserBridge(endpoint);
  const sessionStore = new SessionStore(
    paths.sessions,
    paths.temporarySessions,
    paths.recentlyDeleted
  );
  const settingsStore = new SettingsStore(join(paths.applicationSupport, "settings.json"));
  let mainWindow: BrowserWindow | undefined;

  app.on("second-instance", () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
  });

  await app.whenReady();
  await Promise.all([
    sessionStore.prepare(),
    mkdir(paths.logs, { recursive: true, mode: 0o700 }),
    bridge.start()
  ]);

  try {
    await prepareBrowserIntegration(paths);
  } catch (error) {
    process.stderr.write(`Browser integration setup failed: ${errorMessage(error)}\n`);
  }

  mainWindow = createMainWindow();
  registerIPC({ bridge, sessionStore, settingsStore, getWindow: () => mainWindow });
  const initialSettings = await settingsStore.read();
  installApplicationMenu(mainWindow, initialSettings.language);

  bridge.on("connections-changed", (status) => {
    const window = mainWindow;
    if (window && !window.isDestroyed()) {
      window.webContents.send(ipcChannels.browsersChanged, status);
    }
  });

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      mainWindow = createMainWindow();
    }
    else mainWindow?.show();
    void settingsStore.read().then((settings) => {
      if (mainWindow) installApplicationMenu(mainWindow, settings.language);
    });
  });
  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
  });
  app.on("will-quit", () => {
    void bridge.stop();
  });
}

function createMainWindow(): BrowserWindow {
  const window = new BrowserWindow({
    title: "TabAgain",
    width: 980,
    height: 680,
    minWidth: 820,
    minHeight: 620,
    show: false,
    backgroundColor: "#f5f5f7",
    webPreferences: {
      preload: join(__dirname, "../preload/preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });
  window.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  window.webContents.on("will-navigate", (event, url) => {
    if (!isTrustedRendererURL(url)) event.preventDefault();
  });
  window.once("ready-to-show", () => window.show());

  const developmentURL = process.env.TABAGAIN_DEV_SERVER_URL;
  if (developmentURL) void window.loadURL(developmentURL);
  else void window.loadFile(join(__dirname, "../renderer/index.html"));
  return window;
}

function registerIPC(context: {
  bridge: BrowserBridge;
  sessionStore: SessionStore;
  settingsStore: SettingsStore;
  getWindow: () => BrowserWindow | undefined;
}): void {
  const handle = <T extends unknown[], R>(
    channel: string,
    handler: (...args: T) => Promise<R> | R
  ): void => {
    ipcMain.handle(channel, async (event: IpcMainInvokeEvent, ...args: T) => {
      assertTrustedSender(event);
      return handler(...args);
    });
  };

  handle(ipcChannels.bootstrap, async (): Promise<AppBootstrap> => ({
    paths,
    settings: await context.settingsStore.read(),
    sessions: await context.sessionStore.list(),
    deletedSessions: await context.sessionStore.listDeleted(),
    browsers: context.bridge.status(),
    systemLocale: preferredSystemLocale()
  }));
  handle(ipcChannels.browserConnections, () => context.bridge.status());
  handle(ipcChannels.browserCancelRestore, async (browser: BrowserKind) => {
    assertBrowserKind(browser);
    return context.bridge.request<{ cancelled: boolean }>(browser, "cancelRestore");
  });
  handle(ipcChannels.browserListWindows, async (browser: BrowserKind) => {
    assertBrowserKind(browser);
    const result = await context.bridge.request(browser, "listWindows");
    if (!isListWindowsResult(result)) throw new Error("The browser returned an invalid window list.");
    if (result.windows.every((window) => window.tabs !== undefined)) return result;
    try {
      const params: CaptureWindowsParams = {
        windowIds: result.windows.map((window) => window.windowId)
      };
      const capture = await context.bridge.request(browser, "captureWindows", params);
      if (isCaptureResult(capture)) {
        return { ...result, windows: mergeCapturedTabs(result.windows, capture) };
      }
    } catch (error) {
      process.stderr.write(`Could not load expanded tab details: ${errorMessage(error)}\n`);
    }
    return result;
  });
  handle(ipcChannels.sessionList, () => context.sessionStore.list());
  handle(ipcChannels.sessionDeletedList, () => context.sessionStore.listDeleted());
  handle(ipcChannels.sessionRead, (sessionId: string) => context.sessionStore.read(sessionId));
  handle(ipcChannels.sessionSave, async (request: SaveSessionRequest) => {
    assertBrowserKind(request.browser);
    const params: CaptureWindowsParams = { windowIds: request.windowIds };
    const capture = await context.bridge.request(request.browser, "captureWindows", params);
    if (!isCaptureResult(capture)) throw new Error("The browser returned invalid session data.");
    return context.sessionStore.save(capture, request.sessionName, {
      platform: process.platform,
      osVersion: systemVersion()
    }, {
      generatedName: request.useDefaultNameFormat === true
    });
  });
  handle(ipcChannels.sessionRestore, async (request: RestoreSavedSessionRequest) => {
    assertBrowserKind(request.browser);
    const original = await context.sessionStore.read(request.sessionId);
    const session = request.selectedTabIds
      ? filterSession(original, request.selectedTabIds)
      : original;
    const params: RestoreSessionParams = { session, options: request.options };
    const report = await context.bridge.request(request.browser, "restoreSession", params);
    if (!isRestoreReport(report)) throw new Error("The browser returned an invalid restore report.");
    return report;
  });
  handle(ipcChannels.sessionMoveToRecentlyDeleted, (sessionId: string) =>
    context.sessionStore.moveToRecentlyDeleted(sessionId));
  handle(ipcChannels.sessionRestoreDeleted, (sessionId: string) =>
    context.sessionStore.restoreDeleted(sessionId));
  handle(ipcChannels.sessionPermanentlyDelete, (sessionId: string) =>
    context.sessionStore.permanentlyDelete(sessionId));
  handle(ipcChannels.settingsUpdate, async (patch: Partial<AppSettings>) => {
    const settings = await context.settingsStore.update(patch);
    const window = context.getWindow();
    if (window && !window.isDestroyed()) installApplicationMenu(window, settings.language);
    return settings;
  });
  handle(ipcChannels.revealPath, async (kind: RevealPathKind) => {
    const allowed: Record<RevealPathKind, string> = {
      sessions: paths.sessions,
      logs: paths.logs,
      temporarySessions: paths.temporarySessions,
      extension: paths.extension
    };
    if (!(kind in allowed)) throw new Error("Unknown folder.");
    await shell.openPath(allowed[kind]);
  });
  handle(ipcChannels.clearTemporarySessions, () => context.sessionStore.clearTemporarySessions());
  handle(ipcChannels.openExternal, async (page: ExternalPage) => {
    const urls: Record<ExternalPage, string> = {
      github: "https://github.com/notforofficial/TabAgain",
      releases: "https://github.com/notforofficial/TabAgain/releases/latest"
    };
    if (!(page in urls)) throw new Error("Unknown external page.");
    await shell.openExternal(urls[page]);
  });
  handle(ipcChannels.showURLContextMenu, (url: string, copyLabel: string) => {
    if (typeof url !== "string" || url.length === 0 || url.length > 131_072) {
      throw new Error("Invalid URL text.");
    }
    const label = typeof copyLabel === "string" && copyLabel.trim().length > 0
      ? copyLabel.trim().slice(0, 80)
      : "Copy URL";
    const window = context.getWindow();
    if (!window || window.isDestroyed()) return;
    Menu.buildFromTemplate([{
      label,
      click: () => clipboard.writeText(url)
    }]).popup({ window });
  });
}

function installApplicationMenu(window: BrowserWindow, language: AppSettings["language"]): void {
  const labels = applicationMenuLabels(language, preferredSystemLocale());
  const template: Electron.MenuItemConstructorOptions[] = [
    ...(process.platform === "darwin" ? [{
      label: app.name,
      submenu: [
        { label: labels.settings, accelerator: "CmdOrCtrl+,", click: () => window.webContents.send(ipcChannels.openSettings) },
        { type: "separator" as const },
        { role: "hide" as const },
        { role: "hideOthers" as const },
        { role: "unhide" as const },
        { type: "separator" as const },
        { role: "quit" as const }
      ]
    }] : []),
    { role: "editMenu", label: labels.edit },
    { role: "windowMenu", label: labels.window },
    {
      role: "help",
      label: labels.help,
      submenu: [
        { label: labels.checkUpdates, click: () => void shell.openExternal("https://github.com/notforofficial/TabAgain/releases/latest") },
        { label: labels.github, click: () => void shell.openExternal("https://github.com/notforofficial/TabAgain") }
      ]
    }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function assertTrustedSender(event: IpcMainInvokeEvent): void {
  const url = event.senderFrame?.url;
  if (!url || !isTrustedRendererURL(url)) throw new Error("Untrusted renderer request.");
}

function isTrustedRendererURL(url: string): boolean {
  const developmentURL = process.env.TABAGAIN_DEV_SERVER_URL;
  if (developmentURL) {
    try {
      return new URL(url).origin === new URL(developmentURL).origin;
    } catch {
      return false;
    }
  }
  const rendererURL = pathToFileURL(join(__dirname, "../renderer/")).href;
  return url.startsWith(rendererURL);
}

function assertBrowserKind(value: unknown): asserts value is BrowserKind {
  if (value !== "edge" && value !== "chrome") throw new Error("Unknown browser.");
}

function mergeCapturedTabs(
  windows: BrowserWindowSummary[],
  capture: CaptureResult
): BrowserWindowSummary[] {
  return windows.map((window, windowPosition) => {
    const savedWindow = capture.windows[windowPosition];
    if (!savedWindow) return window;
    const activePosition = Math.max(0, (savedWindow.activeTabIndex ?? 1) - 1);
    return {
      ...window,
      tabs: savedWindow.tabs.map((tab, tabPosition) => ({
        tabIndex: tab.index ?? tabPosition + 1,
        title: tab.title || tab.url,
        url: tab.url,
        active: tab.active ?? (tabPosition === activePosition)
      }))
    };
  });
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function systemVersion(): string {
  const electronProcess = process as NodeJS.Process & {
    getSystemVersion?: () => string;
  };
  return electronProcess.getSystemVersion?.() ?? release();
}

function preferredSystemLocale(): string {
  return app.getPreferredSystemLanguages()[0]
    ?? app.getSystemLocale()
    ?? app.getLocale();
}
