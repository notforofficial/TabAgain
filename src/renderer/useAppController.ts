import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { allTabIds, parseTabIdKey, tabIdKey } from "../shared/session";
import {
  defaultSessionNameFormat,
  formatSessionName,
  nextGeneratedSessionName
} from "../shared/session-name";
import type {
  AppBootstrap,
  AppSettings,
  BrowserKind,
  BrowserWindowSummary,
  DeletedSessionListItem,
  SavedSession,
  SessionListItem
} from "../shared/types";
import { documentLanguage, translator } from "./i18n";

export type Workflow = "save" | "open" | "recentlyDeleted";
export type NoticeKind = "success" | "error" | "info";

export interface AppNotice {
  id: number;
  kind: NoticeKind;
  message: string;
}

export function useAppController() {
  const [bootstrap, setBootstrap] = useState<AppBootstrap>();
  const [workflow, setWorkflow] = useState<Workflow>("save");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [restoreRunning, setRestoreRunning] = useState(false);
  const [notice, setNotice] = useState<AppNotice>();
  const noticeSequence = useRef(0);
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [sessionName, setSessionName] = useState("");
  const [sessionNameClock, setSessionNameClock] = useState(() => new Date());
  const [browserWindows, setBrowserWindows] = useState<BrowserWindowSummary[]>([]);
  const [selectedWindowIds, setSelectedWindowIds] = useState<Set<number>>(new Set());
  const [selectedSessionId, setSelectedSessionId] = useState<string>();
  const [selectedSession, setSelectedSession] = useState<SavedSession>();
  const [sessionReadError, setSessionReadError] = useState<string>();
  const [selectedTabIds, setSelectedTabIds] = useState<Set<string>>(new Set());
  const [selectedDeletedSessionId, setSelectedDeletedSessionId] = useState<string>();

  const language = bootstrap?.settings.language ?? "system";
  const systemLocale = bootstrap?.systemLocale ?? navigator.language;
  const t = useMemo(() => translator(language, systemLocale), [language, systemLocale]);
  const sessions = bootstrap?.sessions ?? [];
  const deletedSessions: DeletedSessionListItem[] = bootstrap?.deletedSessions ?? [];
  const settings = bootstrap?.settings;
  const browsers = bootstrap?.browsers ?? {};
  const activeBrowser: BrowserKind = useMemo(() => {
    const preferred = settings?.preferredBrowser ?? "auto";
    if (preferred === "edge" || preferred === "chrome") return preferred;
    if (browsers.edge) return "edge";
    if (browsers.chrome) return "chrome";
    return "edge";
  }, [browsers.chrome, browsers.edge, settings?.preferredBrowser]);
  const sessionNameFormat = settings?.defaultSessionNameFormat ?? defaultSessionNameFormat;
  const suggestedSessionName = useMemo(
    () => nextGeneratedSessionName(
      formatSessionName(sessionNameFormat, activeBrowser, sessionNameClock),
      sessions.map((session) => session.fileName)
    ),
    [activeBrowser, sessionNameClock, sessionNameFormat, sessions]
  );

  useEffect(() => {
    const millisecondsToNextMinute = (60 - sessionNameClock.getSeconds()) * 1_000
      - sessionNameClock.getMilliseconds()
      + 50;
    const timer = setTimeout(() => setSessionNameClock(new Date()), millisecondsToNextMinute);
    return () => clearTimeout(timer);
  }, [sessionNameClock]);

  const showNotice = useCallback((message: string, kind: NoticeKind) => {
    if (noticeTimer.current) clearTimeout(noticeTimer.current);
    const id = ++noticeSequence.current;
    setNotice({ id, kind, message });
    noticeTimer.current = setTimeout(() => {
      setNotice((current) => current?.id === id ? undefined : current);
      noticeTimer.current = undefined;
    }, kind === "error" ? 5_000 : 2_800);
  }, []);

  const refreshSessions = useCallback(async (selectNewest = false) => {
    const next = await window.tabAgain.listSessions();
    setBootstrap((current) => current ? { ...current, sessions: next } : current);
    setSelectedSessionId((current) => {
      if (!selectNewest && current && next.some((item) => item.id === current)) return current;
      return next[0]?.id;
    });
  }, []);

  const refreshDeletedSessions = useCallback(async (selectNewest = false) => {
    const next = await window.tabAgain.listDeletedSessions();
    setBootstrap((current) => current ? { ...current, deletedSessions: next } : current);
    setSelectedDeletedSessionId((current) => {
      if (!selectNewest && current && next.some((item) => item.id === current)) return current;
      return next[0]?.id;
    });
  }, []);

  useEffect(() => {
    let active = true;
    void window.tabAgain.bootstrap().then((value) => {
      if (!active) return;
      setBootstrap(value);
      setSelectedSessionId(value.sessions[0]?.id);
      setSelectedDeletedSessionId(value.deletedSessions[0]?.id);
      document.documentElement.lang = documentLanguage(value.settings.language, value.systemLocale);
    }).catch((error) => {
      if (!active) return;
      console.error("TabAgain bootstrap failed", error);
      showNotice(translator("system", navigator.language)("startupFailed"), "error");
    });
    const removeBrowserListener = window.tabAgain.onBrowsersChanged((next) => {
      setBootstrap((current) => current ? { ...current, browsers: next } : current);
    });
    const removeSettingsListener = window.tabAgain.onOpenSettings(() => setSettingsOpen(true));
    const deletedCleanupTimer = setInterval(() => {
      void refreshDeletedSessions().catch((error) => {
        console.error("TabAgain recently deleted cleanup failed", error);
      });
    }, 5 * 60 * 1_000);
    return () => {
      active = false;
      if (noticeTimer.current) clearTimeout(noticeTimer.current);
      clearInterval(deletedCleanupTimer);
      removeBrowserListener();
      removeSettingsListener();
    };
  }, [refreshDeletedSessions, showNotice]);

  useEffect(() => {
    setBrowserWindows([]);
    setSelectedWindowIds(new Set());
  }, [activeBrowser]);

  useEffect(() => {
    let active = true;
    setSelectedSession(undefined);
    setSessionReadError(undefined);
    setSelectedTabIds(new Set());
    if (!selectedSessionId) return () => { active = false; };
    const item = sessions.find((candidate) => candidate.id === selectedSessionId);
    if (item?.error) {
      setSessionReadError(item.error);
      return () => { active = false; };
    }
    void window.tabAgain.readSession(selectedSessionId).then((session) => {
      if (active) setSelectedSession(session);
    }).catch((error) => {
      console.error("TabAgain session read failed", error);
      if (active) setSessionReadError("unreadable");
    });
    return () => { active = false; };
  }, [selectedSessionId, sessions]);

  const run = useCallback(async (operation: () => Promise<void>, failureMessage: string) => {
    setBusy(true);
    try {
      await operation();
    } catch (error) {
      console.error("TabAgain operation failed", error);
      showNotice(failureMessage, "error");
    } finally {
      setBusy(false);
    }
  }, [showNotice]);

  const refreshWindows = useCallback(() => run(async () => {
    const result = await window.tabAgain.listBrowserWindows(activeBrowser);
    setBrowserWindows(result.windows);
    setSelectedWindowIds(new Set());
  }, t("refreshWindowsFailed", {
    browser: activeBrowser === "edge" ? t("edge") : t("chrome")
  })), [activeBrowser, run, t]);

  const saveSelectedWindows = useCallback(() => {
    if (selectedWindowIds.size === 0) {
      showNotice(t("chooseWindows"), "info");
      return;
    }
    const useDefaultNameFormat = sessionName.trim().length === 0;
    return run(async () => {
      const item = await window.tabAgain.saveSession({
        browser: activeBrowser,
        windowIds: browserWindows
          .filter((browserWindow) => selectedWindowIds.has(browserWindow.windowId))
          .map((browserWindow) => browserWindow.windowId),
        sessionName: useDefaultNameFormat
          ? formatSessionName(sessionNameFormat, activeBrowser)
          : sessionName,
        useDefaultNameFormat
      });
      await refreshSessions(true);
      setSelectedSessionId(item.id);
      setSessionName("");
      showNotice(t("savedWindowsStatus", {
        windows: item.metadata?.windowCount ?? selectedWindowIds.size,
        tabs: item.metadata?.tabCount ?? 0
      }), "success");
    }, t("saveFailed"));
  }, [activeBrowser, browserWindows, refreshSessions, run, selectedWindowIds, sessionName, sessionNameFormat, showNotice, t]);

  const openTabs = useCallback((mode: "selected" | "all") => {
    if (!selectedSessionId || !selectedSession || !settings) {
      showNotice(t("noSessionSelected"), "info");
      return;
    }
    if (mode === "selected" && selectedTabIds.size === 0) {
      showNotice(t("chooseTabs"), "info");
      return;
    }
    return run(async () => {
      const selected = mode === "selected"
        ? [...selectedTabIds].map(parseTabIdKey).filter((value) => value !== undefined)
        : undefined;
      setRestoreRunning(true);
      const report = await window.tabAgain.restoreSession({
        browser: activeBrowser,
        sessionId: selectedSessionId,
        ...(selected ? { selectedTabIds: selected } : {}),
        options: {
          skipAlreadyOpen: settings.skipAlreadyOpen,
          delaySeconds: settings.delaySeconds,
          windowPlacement: settings.windowPlacement
        }
      }).finally(() => setRestoreRunning(false));
      if (report.cancelled) {
        showNotice(`${t("cancel")} ✓`, "info");
        return;
      }
      const openedMessage = t("openedTabsStatus", {
        tabs: report.restoredTabs,
        windows: report.restoredWindows
      });
      if (report.failures.length > 0 || report.skippedUnsupported.length > 0) {
        showNotice(t("partialOpenFailed"), "error");
      } else {
        showNotice(openedMessage, "success");
      }
    }, t("openFailed", {
      browser: activeBrowser === "edge" ? t("edge") : t("chrome")
    }));
  }, [activeBrowser, run, selectedSession, selectedSessionId, selectedTabIds, settings, showNotice, t]);

  const cancelRestore = useCallback(async () => {
    if (!restoreRunning) return;
    showNotice(`${t("cancel")}…`, "info");
    try {
      await window.tabAgain.cancelRestore(activeBrowser);
    } catch (error) {
      console.error("TabAgain restore cancellation failed", error);
      showNotice(t("cancelOpenFailed"), "error");
    }
  }, [activeBrowser, restoreRunning, showNotice, t]);

  const moveSelectedSessionToRecentlyDeleted = useCallback(() => run(async () => {
    const item = sessions.find((candidate) => candidate.id === selectedSessionId);
    if (!item) return;
    await window.tabAgain.moveSessionToRecentlyDeleted(item.id);
    showNotice(t("movedToRecentlyDeleted", { file: item.fileName }), "success");
    setSelectedSession(undefined);
    setSelectedTabIds(new Set());
    await Promise.all([refreshSessions(), refreshDeletedSessions(true)]);
  }, t("moveToRecentlyDeletedFailed")), [
    refreshDeletedSessions, refreshSessions, run, selectedSessionId, sessions, showNotice, t
  ]);

  const restoreSelectedDeletedSession = useCallback(() => run(async () => {
    const item = deletedSessions.find((candidate) => candidate.id === selectedDeletedSessionId);
    if (!item) return;
    const restored = await window.tabAgain.restoreDeletedSession(item.id);
    await Promise.all([refreshSessions(), refreshDeletedSessions()]);
    setSelectedSessionId(restored.id);
    showNotice(t("restoredDeletedSession", { file: restored.fileName }), "success");
  }, t("restoreDeletedFailed")), [
    deletedSessions, refreshDeletedSessions, refreshSessions, run,
    selectedDeletedSessionId, showNotice, t
  ]);

  const permanentlyDeleteSelectedSession = useCallback(() => run(async () => {
    const item = deletedSessions.find((candidate) => candidate.id === selectedDeletedSessionId);
    if (!item) return;
    await window.tabAgain.permanentlyDeleteSession(item.id);
    await refreshDeletedSessions();
    showNotice(t("permanentlyDeletedSession", { file: item.fileName }), "success");
  }, t("permanentDeleteFailed")), [
    deletedSessions, refreshDeletedSessions, run, selectedDeletedSessionId, showNotice, t
  ]);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => run(async () => {
    const next = await window.tabAgain.updateSettings(patch);
    setBootstrap((current) => current ? { ...current, settings: next } : current);
    document.documentElement.lang = documentLanguage(next.language, systemLocale);
  }, t("retryAction")), [run, systemLocale, t]);

  const clearTemporarySessions = useCallback(() => run(async () => {
    await window.tabAgain.clearTemporarySessions();
    showNotice(t("temporaryCleared"), "success");
  }, t("retryAction")), [run, showNotice, t]);

  return {
    bootstrap, workflow, setWorkflow, settingsOpen, setSettingsOpen, busy, restoreRunning, notice,
    t, language, systemLocale, settings, browsers, activeBrowser,
    sessionName, setSessionName, suggestedSessionName, browserWindows, selectedWindowIds, setSelectedWindowIds,
    sessions, selectedSessionId, setSelectedSessionId, selectedSession, sessionReadError,
    deletedSessions, selectedDeletedSessionId, setSelectedDeletedSessionId,
    selectedTabIds, setSelectedTabIds, refreshWindows, saveSelectedWindows,
    refreshSessions: () => run(() => refreshSessions(), t("refreshSessionsFailed")),
    refreshDeletedSessions: () => run(
      () => refreshDeletedSessions(),
      t("recentlyDeletedLoadFailed")
    ),
    openTabs, cancelRestore, moveSelectedSessionToRecentlyDeleted,
    restoreSelectedDeletedSession, permanentlyDeleteSelectedSession,
    updateSettings, clearTemporarySessions
  };
}

export function toggleSetValue<T>(current: Set<T>, value: T): Set<T> {
  const next = new Set(current);
  if (next.has(value)) next.delete(value);
  else next.add(value);
  return next;
}

export function allSessionTabKeys(session: SavedSession): Set<string> {
  return new Set(allTabIds(session).map(tabIdKey));
}
