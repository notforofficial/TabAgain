import {
  nativeHostName,
  type BrowserRequest,
  type BrowserResponse,
  type CaptureWindowsParams,
  type ListWindowsResult,
  type RestoreSessionParams
} from "../../src/shared/protocol";
import {
  browserKindFromUserAgent,
  resolveBrowserVersion,
  type HighEntropyBrowserVersionData
} from "../../src/shared/browser-version";
import type {
  BrowserDescriptor,
  BrowserWindowSummary,
  RestoreReport,
  SavedTab,
  SavedWindow,
  WindowBounds
} from "../../src/shared/types";

const reconnectDelayMilliseconds = 5_000;

let nativePort: chrome.runtime.Port | undefined;
let reconnectTimer: ReturnType<typeof setTimeout> | undefined;
let activeRestore: RestoreState | undefined;
let browserDescriptorPromise: Promise<BrowserDescriptor> | undefined;

interface UserAgentDataLike {
  getHighEntropyValues(hints: string[]): Promise<HighEntropyBrowserVersionData>;
}

interface RestoreState {
  cancelled: boolean;
}

connectToDesktop();

chrome.runtime.onInstalled.addListener(() => connectToDesktop());
chrome.runtime.onStartup.addListener(() => connectToDesktop());

function connectToDesktop(): void {
  if (nativePort) return;

  try {
    const port = chrome.runtime.connectNative(nativeHostName);
    nativePort = port;
    port.onMessage.addListener((message: unknown) => {
      void handleNativeMessage(message, port);
    });
    port.onDisconnect.addListener(() => {
      nativePort = undefined;
      scheduleReconnect();
    });
    void browserDescriptor().then((browser) => {
      if (nativePort === port) port.postMessage({ type: "hello", browser });
    });
  } catch {
    nativePort = undefined;
    scheduleReconnect();
  }
}

function scheduleReconnect(): void {
  if (reconnectTimer) return;
  reconnectTimer = setTimeout(() => {
    reconnectTimer = undefined;
    connectToDesktop();
  }, reconnectDelayMilliseconds);
}

async function handleNativeMessage(message: unknown, port: chrome.runtime.Port): Promise<void> {
  if (!isBrowserRequest(message)) return;

  try {
    const result = await dispatchRequest(message);
    postResponse(port, { id: message.id, ok: true, result });
  } catch (error) {
    postResponse(port, {
      id: message.id,
      ok: false,
      error: error instanceof Error ? error.message : String(error)
    });
  }
}

function postResponse(port: chrome.runtime.Port, response: BrowserResponse): void {
  try {
    port.postMessage(response);
  } catch {
    // The desktop host disconnected while the request was running.
  }
}

async function dispatchRequest(request: BrowserRequest): Promise<unknown> {
  switch (request.method) {
    case "ping":
      return browserDescriptor();
    case "listWindows":
      return listWindows();
    case "captureWindows":
      return captureWindows(parseCaptureParams(request.params));
    case "restoreSession":
      if (activeRestore) throw new Error("Another restore operation is already running.");
      activeRestore = { cancelled: false };
      try {
        return await restoreSession(parseRestoreParams(request.params), activeRestore);
      } finally {
        activeRestore = undefined;
      }
    case "cancelRestore": {
      const cancelled = activeRestore !== undefined;
      if (activeRestore) activeRestore.cancelled = true;
      return { cancelled };
    }
  }
}

async function listWindows(): Promise<ListWindowsResult> {
  const windows = await normalBrowserWindows();
  return {
    browser: await browserDescriptor(),
    windows: windows.map(toWindowSummary)
  };
}

async function captureWindows(params: CaptureWindowsParams): Promise<{
  browser: BrowserDescriptor;
  windows: SavedWindow[];
}> {
  const windows = await normalBrowserWindows();
  const byId = new Map(
    windows.flatMap((window, position) =>
      window.id === undefined ? [] : [[window.id, { window, position }] as const]
    )
  );

  const missingIds = params.windowIds.filter((id) => !byId.has(id));
  if (missingIds.length > 0) {
    throw new Error(
      `Browser window ${missingIds.join(", ")} no longer exists. Refresh the window list and try again.`
    );
  }

  const selectedWindows = params.windowIds.map((windowId) => {
    const entry = byId.get(windowId)!;
    return toSavedWindow(entry.window, entry.position);
  });

  return { browser: await browserDescriptor(), windows: selectedWindows };
}

async function restoreSession(
  params: RestoreSessionParams,
  state: RestoreState
): Promise<RestoreReport> {
  const report: RestoreReport = {
    restoredWindows: 0,
    restoredTabs: 0,
    skippedDuplicates: 0,
    skippedUnsupported: [],
    failures: []
  };
  const existingURLs = params.options.skipAlreadyOpen
    ? await collectExistingURLs()
    : new Set<string>();
  const displays = params.options.windowPlacement === "current-screen"
    ? []
    : await chrome.system.display.getInfo();

  for (const [windowPosition, savedWindow] of params.session.windows.entries()) {
    if (state.cancelled) return cancelledReport(report);
    const candidates = savedWindow.tabs.flatMap((tab, tabPosition) => {
      const normalizedURL = normalizeRestorableURL(tab.url);
      if (!normalizedURL) {
        report.skippedUnsupported.push({
          url: tab.url,
          reason: "The browser extension cannot safely open this URL scheme."
        });
        return [];
      }
      if (params.options.skipAlreadyOpen && existingURLs.has(normalizedURL)) {
        report.skippedDuplicates += 1;
        return [];
      }
      return [{ tab, tabPosition, url: normalizedURL }];
    });

    if (candidates.length === 0) continue;

    const createData: chrome.windows.CreateData = {
      url: candidates[0]!.url,
      focused: true,
      ...placementFor(savedWindow, params.options.windowPlacement, displays)
    };

    try {
      await waitBetweenTabs(report.restoredTabs, params.options.delaySeconds);
      if (state.cancelled) return cancelledReport(report);
      const createdWindow = await chrome.windows.create(createData);
      if (!createdWindow) throw new Error("The browser did not return the created window.");
      const windowId = createdWindow.id;
      const firstTabId = createdWindow.tabs?.[0]?.id;
      if (windowId === undefined || firstTabId === undefined) {
        throw new Error("The browser created a window without a usable tab.");
      }

      report.restoredWindows += 1;
      report.restoredTabs += 1;
      existingURLs.add(candidates[0]!.url);
      const restoredTabs = [{ tabId: firstTabId, tabPosition: candidates[0]!.tabPosition }];

      for (const candidate of candidates.slice(1)) {
        if (state.cancelled) return cancelledReport(report);
        try {
          await waitBetweenTabs(report.restoredTabs, params.options.delaySeconds);
          if (state.cancelled) return cancelledReport(report);
          const createdTab = await chrome.tabs.create({
            windowId,
            url: candidate.url,
            active: false
          });
          if (createdTab.id === undefined) throw new Error("The browser did not return a tab ID.");
          restoredTabs.push({ tabId: createdTab.id, tabPosition: candidate.tabPosition });
          report.restoredTabs += 1;
          existingURLs.add(candidate.url);
        } catch (error) {
          report.failures.push({
            url: candidate.url,
            reason: errorMessage(error)
          });
        }
      }

      const desiredActivePosition = normalizedActivePosition(savedWindow);
      const activeTab = restoredTabs.find((item) => item.tabPosition === desiredActivePosition)
        ?? restoredTabs[0];
      if (activeTab) await chrome.tabs.update(activeTab.tabId, { active: true });
      await chrome.windows.update(windowId, { focused: true });
    } catch (error) {
      const firstURL = candidates[0]?.url;
      report.failures.push({
        ...(firstURL ? { url: firstURL } : {}),
        reason: `Window ${windowPosition + 1}: ${errorMessage(error)}`
      });
    }
  }

  return report;
}

function cancelledReport(report: RestoreReport): RestoreReport {
  return { ...report, cancelled: true };
}

async function normalBrowserWindows(): Promise<chrome.windows.Window[]> {
  const windows = await chrome.windows.getAll({ populate: true, windowTypes: ["normal"] });
  return windows.filter((window) => window.incognito !== true);
}

function toWindowSummary(window: chrome.windows.Window, position: number): BrowserWindowSummary {
  if (window.id === undefined) throw new Error("The browser returned a window without an ID.");
  const tabs = orderedTabs(window.tabs);
  const activePosition = Math.max(0, tabs.findIndex((tab) => tab.active));
  const activeTab = tabs[activePosition];
  const bounds = windowBounds(window);
  return {
    windowId: window.id,
    windowIndex: position + 1,
    tabCount: tabs.length,
    activeTabIndex: activePosition + 1,
    activeTabTitle: activeTab?.title ?? "",
    activeTabURL: tabURL(activeTab),
    tabs: tabs.map((tab, tabPosition) => ({
      tabIndex: tabPosition + 1,
      title: tab.title ?? tabURL(tab),
      url: tabURL(tab),
      active: tabPosition === activePosition
    })),
    ...(bounds ? { bounds } : {})
  };
}

function toSavedWindow(window: chrome.windows.Window, sourcePosition: number): SavedWindow {
  const tabs = orderedTabs(window.tabs);
  const activePosition = Math.max(0, tabs.findIndex((tab) => tab.active));
  const bounds = windowBounds(window);
  return {
    index: sourcePosition + 1,
    activeTabIndex: activePosition + 1,
    ...(bounds
      ? { bounds: [bounds.left, bounds.top, bounds.left + bounds.width, bounds.top + bounds.height] }
      : {}),
    tabs: tabs.map((tab, tabPosition) => ({
      index: tabPosition + 1,
      title: tab.title ?? tabURL(tab),
      url: tabURL(tab),
      active: tabPosition === activePosition
    }))
  };
}

function orderedTabs(tabs?: chrome.tabs.Tab[]): chrome.tabs.Tab[] {
  return [...(tabs ?? [])].sort((first, second) => first.index - second.index);
}

function tabURL(tab?: chrome.tabs.Tab): string {
  return tab?.url ?? tab?.pendingUrl ?? "about:blank";
}

function windowBounds(window: chrome.windows.Window): WindowBounds | undefined {
  if (
    window.left === undefined
    || window.top === undefined
    || window.width === undefined
    || window.height === undefined
  ) return undefined;
  return { left: window.left, top: window.top, width: window.width, height: window.height };
}

function placementFor(
  window: SavedWindow,
  placement: RestoreSessionParams["options"]["windowPlacement"],
  displays: chrome.system.display.DisplayUnitInfo[]
): Partial<chrome.windows.CreateData> {
  if (placement === "current-screen") return {};
  if (placement === "main-display") {
    const primary = displays.find((display) => display.isPrimary) ?? displays[0];
    if (!primary) return {};
    const area = primary.workArea;
    return {
      left: Math.round(area.left),
      top: Math.round(area.top),
      width: Math.max(400, Math.round(area.width)),
      height: Math.max(300, Math.round(area.height))
    };
  }

  const bounds = legacyBounds(window.bounds);
  if (!bounds || !isVisible(bounds, displays)) return {};
  return bounds;
}

function legacyBounds(value?: number[]): WindowBounds | undefined {
  if (!value || value.length !== 4) return undefined;
  const [left, top, right, bottom] = value;
  if ([left, top, right, bottom].some((item) => !Number.isFinite(item))) return undefined;
  const width = right! - left!;
  const height = bottom! - top!;
  if (width < 200 || height < 150) return undefined;
  return { left: left!, top: top!, width, height };
}

function isVisible(bounds: WindowBounds, displays: chrome.system.display.DisplayUnitInfo[]): boolean {
  return displays.some((display) => {
    const area = display.workArea;
    const overlapWidth = Math.min(bounds.left + bounds.width, area.left + area.width)
      - Math.max(bounds.left, area.left);
    const overlapHeight = Math.min(bounds.top + bounds.height, area.top + area.height)
      - Math.max(bounds.top, area.top);
    return overlapWidth >= 100 && overlapHeight >= 100;
  });
}

async function collectExistingURLs(): Promise<Set<string>> {
  const windows = await normalBrowserWindows();
  return new Set(
    windows.flatMap((window) => orderedTabs(window.tabs).map(tabURL)).filter(Boolean)
  );
}

function normalizeRestorableURL(rawURL: string): string | undefined {
  const value = rawURL.trim();
  if (!value) return undefined;
  try {
    const url = new URL(value);
    return ["http:", "https:", "file:", "about:"].includes(url.protocol) ? value : undefined;
  } catch {
    return undefined;
  }
}

function normalizedActivePosition(window: SavedWindow): number {
  const fromIndex = (window.activeTabIndex ?? 1) - 1;
  if (window.tabs[fromIndex]) return fromIndex;
  const fromFlag = window.tabs.findIndex((tab) => tab.active === true);
  return fromFlag >= 0 ? fromFlag : 0;
}

async function waitBetweenTabs(openedTabCount: number, seconds: number): Promise<void> {
  if (openedTabCount === 0 || seconds === 0) return;
  await new Promise((resolve) => setTimeout(resolve, seconds * 1_000));
}

function browserDescriptor(): Promise<BrowserDescriptor> {
  browserDescriptorPromise ??= loadBrowserDescriptor();
  return browserDescriptorPromise;
}

async function loadBrowserDescriptor(): Promise<BrowserDescriptor> {
  const userAgent = navigator.userAgent;
  const kind = browserKindFromUserAgent(userAgent);
  const userAgentData = (navigator as typeof navigator & {
    userAgentData?: UserAgentDataLike;
  }).userAgentData;
  const highEntropyData = userAgentData
    ? await readHighEntropyBrowserVersion(userAgentData)
    : undefined;

  const version = resolveBrowserVersion(kind, highEntropyData, userAgent);
  return {
    kind,
    name: kind === "edge" ? "Microsoft Edge" : "Google Chrome",
    ...(version ? { version } : {}),
    platform: navigator.platform,
    extensionId: chrome.runtime.id
  };
}

async function readHighEntropyBrowserVersion(
  userAgentData: UserAgentDataLike
): Promise<HighEntropyBrowserVersionData | undefined> {
  const data: HighEntropyBrowserVersionData = {};

  try {
    const fullVersionData = await userAgentData.getHighEntropyValues(["fullVersionList"]);
    if (fullVersionData.fullVersionList) {
      data.fullVersionList = fullVersionData.fullVersionList;
    }
  } catch {
    // Older browsers and privacy policies may not expose this value.
  }

  try {
    const legacyVersionData = await userAgentData.getHighEntropyValues(["uaFullVersion"]);
    if (legacyVersionData.uaFullVersion) {
      data.uaFullVersion = legacyVersionData.uaFullVersion;
    }
  } catch {
    // uaFullVersion is deprecated but remains useful as a compatibility fallback.
  }

  return data.fullVersionList || data.uaFullVersion ? data : undefined;
}

function parseCaptureParams(value: unknown): CaptureWindowsParams {
  if (!isRecord(value) || !Array.isArray(value.windowIds)) {
    throw new Error("captureWindows requires a windowIds array.");
  }
  const windowIds = value.windowIds.filter(
    (item): item is number => typeof item === "number" && Number.isInteger(item) && item >= 0
  );
  if (windowIds.length !== value.windowIds.length || windowIds.length === 0) {
    throw new Error("Select one or more valid browser windows.");
  }
  return { windowIds: [...new Set(windowIds)] };
}

function parseRestoreParams(value: unknown): RestoreSessionParams {
  if (!isRecord(value) || !isRecord(value.session) || !isRecord(value.options)) {
    throw new Error("restoreSession requires a session and restore options.");
  }
  const session = value.session as unknown as RestoreSessionParams["session"];
  const options = value.options as unknown as RestoreSessionParams["options"];
  if (!Array.isArray(session.windows)) throw new Error("The session must contain a windows array.");
  if (![0, 1, 3, 5].includes(options.delaySeconds)) throw new Error("Unsupported restore delay.");
  if (!["current-screen", "saved-bounds", "main-display"].includes(options.windowPlacement)) {
    throw new Error("Unsupported window placement.");
  }
  return { session, options };
}

function isBrowserRequest(value: unknown): value is BrowserRequest {
  return isRecord(value)
    && typeof value.id === "string"
    && ["ping", "listWindows", "captureWindows", "restoreSession", "cancelRestore"]
      .includes(String(value.method));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
