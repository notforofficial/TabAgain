import {
  Check, ChevronRight, ChevronUp, CircleAlert, CircleCheck, CheckSquare2, FolderOpen, Globe2,
  Info, Languages, Puzzle, RefreshCw, RotateCcw, Save as SaveIcon, Settings, ShieldCheck,
  SlidersHorizontal, Square, Trash2, X
} from "lucide-react";
import {
  useEffect, useRef, useState, type KeyboardEvent, type MouseEvent as ReactMouseEvent,
  type ReactNode
} from "react";
import { compactSessionSummary, displayTimestamp, normalizedActivePosition, tabIdKey } from "../shared/session";
import {
  formatSessionName,
  nextGeneratedSessionName,
  normalizeSessionNameFormat
} from "../shared/session-name";
import type {
  AppLanguage,
  AppPaths,
  AppSettings,
  BrowserConnectionStatus,
  BrowserKind,
  BrowserWindowSummary,
  DeletedSessionListItem,
  SavedSession,
  SessionListItem
} from "../shared/types";
import { languageOptions, resolvedLanguage, type MessageKey } from "./i18n";
import {
  allSessionTabKeys,
  toggleSetValue,
  useAppController,
  type AppNotice,
  type Workflow
} from "./useAppController";

type Translate = (key: MessageKey, values?: Record<string, string | number>) => string;

export function App() {
  const controller = useAppController();
  if (!controller.bootstrap || !controller.settings) {
    return (
      <div className="launch-state">
        TabAgain
        {controller.notice && <NotificationToast notice={controller.notice} />}
      </div>
    );
  }

  return (
    <div className="app-shell">
      <Sidebar
        workflow={controller.workflow}
        setWorkflow={controller.setWorkflow}
        settings={controller.settings}
        browsers={controller.browsers}
        activeBrowser={controller.activeBrowser}
        updateSettings={controller.updateSettings}
        openSettings={() => controller.setSettingsOpen(true)}
        t={controller.t}
      />
      <main className="workflow-area">
        {controller.workflow === "save" && (
          <SaveWindowsWorkflow
            t={controller.t}
            browser={controller.activeBrowser}
            connected={Boolean(controller.browsers[controller.activeBrowser])}
            busy={controller.busy}
            sessionName={controller.sessionName}
            suggestedSessionName={controller.suggestedSessionName}
            setSessionName={controller.setSessionName}
            windows={controller.browserWindows}
            selected={controller.selectedWindowIds}
            setSelected={controller.setSelectedWindowIds}
            refresh={controller.refreshWindows}
            save={controller.saveSelectedWindows}
          />
        )}
        {controller.workflow === "open" && (
          <OpenSavedTabsWorkflow
            t={controller.t}
            language={controller.language}
            systemLocale={controller.systemLocale}
            busy={controller.busy}
            restoreRunning={controller.restoreRunning}
            sessions={controller.sessions}
            selectedSessionId={controller.selectedSessionId}
            setSelectedSessionId={controller.setSelectedSessionId}
            session={controller.selectedSession}
            sessionReadError={controller.sessionReadError}
            selectedTabs={controller.selectedTabIds}
            setSelectedTabs={controller.setSelectedTabIds}
            refresh={controller.refreshSessions}
            moveToRecentlyDeleted={controller.moveSelectedSessionToRecentlyDeleted}
            openSelected={() => controller.openTabs("selected")}
            openAll={() => controller.openTabs("all")}
            cancelRestore={controller.cancelRestore}
          />
        )}
        {controller.workflow === "recentlyDeleted" && (
          <RecentlyDeletedWorkflow
            t={controller.t}
            busy={controller.busy}
            sessions={controller.deletedSessions}
            selectedSessionId={controller.selectedDeletedSessionId}
            setSelectedSessionId={controller.setSelectedDeletedSessionId}
            refresh={controller.refreshDeletedSessions}
            restore={controller.restoreSelectedDeletedSession}
            permanentlyDelete={controller.permanentlyDeleteSelectedSession}
          />
        )}
      </main>

      {controller.notice && <NotificationToast notice={controller.notice} />}

      {controller.settingsOpen && (
        <SettingsDialog
          t={controller.t}
          settings={controller.settings}
          paths={controller.bootstrap.paths}
          browsers={controller.browsers}
          updateSettings={controller.updateSettings}
          clearTemporary={controller.clearTemporarySessions}
          close={() => controller.setSettingsOpen(false)}
        />
      )}
    </div>
  );
}

function Sidebar(props: {
  workflow: Workflow;
  setWorkflow: (workflow: Workflow) => void;
  settings: AppSettings;
  browsers: BrowserConnectionStatus;
  activeBrowser: BrowserKind;
  updateSettings: (patch: Partial<AppSettings>) => void;
  openSettings: () => void;
  t: Translate;
}) {
  return (
    <aside className="app-sidebar">
      <div className="brand-block">
        <h1>TabAgain</h1>
      </div>
      <nav className="workflow-navigation">
        <button
          className={props.workflow === "save" ? "selected" : ""}
          onClick={() => props.setWorkflow("save")}
        >
          <SaveIcon size={17} />
          <span>{props.t("saveWindows")}</span>
        </button>
        <button
          className={props.workflow === "open" ? "selected" : ""}
          onClick={() => props.setWorkflow("open")}
        >
          <FolderOpen size={17} />
          <span>{props.t("openSavedTabs")}</span>
        </button>
        <button
          className={props.workflow === "recentlyDeleted" ? "selected" : ""}
          onClick={() => props.setWorkflow("recentlyDeleted")}
        >
          <Trash2 size={17} />
          <span>{props.t("recentlyDeleted")}</span>
        </button>
      </nav>
      <div className="sidebar-footer">
        <BrowserPicker
          value={props.settings.preferredBrowser}
          connected={Boolean(props.browsers[props.activeBrowser])}
          t={props.t}
          onChange={(preferredBrowser) => void props.updateSettings({ preferredBrowser })}
        />
        <button className="sidebar-settings" onClick={props.openSettings}>
          <Settings size={16} />
          <span>{props.t("settings")}</span>
        </button>
      </div>
    </aside>
  );
}

const browserPickerValues: AppSettings["preferredBrowser"][] = ["auto", "edge", "chrome"];

function BrowserPicker(props: {
  value: AppSettings["preferredBrowser"];
  connected: boolean;
  t: Translate;
  onChange: (value: AppSettings["preferredBrowser"]) => void;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const label = browserPickerLabel(props.value, props.t);

  useEffect(() => {
    if (!open) return;
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const closeOnEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      triggerRef.current?.focus();
    };
    document.addEventListener("mousedown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  const openMenu = () => {
    setOpen(true);
    requestAnimationFrame(() => {
      const selectedIndex = browserPickerValues.indexOf(props.value);
      optionRefs.current[selectedIndex]?.focus();
    });
  };

  const selectValue = (value: AppSettings["preferredBrowser"]) => {
    props.onChange(value);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const moveOptionFocus = (
    event: KeyboardEvent<HTMLButtonElement>,
    currentIndex: number
  ) => {
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    event.preventDefault();
    const direction = event.key === "ArrowUp" ? -1 : 1;
    const nextIndex = (currentIndex + direction + browserPickerValues.length)
      % browserPickerValues.length;
    optionRefs.current[nextIndex]?.focus();
  };

  return (
    <div className="browser-picker" ref={containerRef}>
      <span className={`connection-dot ${props.connected ? "online" : ""}`} />
      <button
        ref={triggerRef}
        type="button"
        className="browser-picker-trigger"
        aria-label={props.t("browser")}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => open ? setOpen(false) : openMenu()}
        onKeyDown={(event) => {
          if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
          event.preventDefault();
          openMenu();
        }}
      >
        <span className="browser-picker-label">{label}</span>
        <ChevronUp size={14} aria-hidden="true" />
      </button>
      {open && (
        <div className="browser-picker-menu" role="listbox" aria-label={props.t("browser")}>
          {browserPickerValues.map((value, index) => (
            <button
              key={value}
              ref={(element) => { optionRefs.current[index] = element; }}
              type="button"
              role="option"
              aria-selected={props.value === value}
              className={`browser-picker-option ${props.value === value ? "selected" : ""}`}
              onClick={() => selectValue(value)}
              onKeyDown={(event) => moveOptionFocus(event, index)}
            >
              <span>{browserPickerLabel(value, props.t)}</span>
              {props.value === value && <Check size={14} aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function browserPickerLabel(value: AppSettings["preferredBrowser"], t: Translate): string {
  if (value === "edge") return t("edge");
  if (value === "chrome") return t("chrome");
  return t("automatic");
}

function SaveWindowsWorkflow(props: {
  t: Translate;
  browser: BrowserKind;
  connected: boolean;
  busy: boolean;
  sessionName: string;
  suggestedSessionName: string;
  setSessionName: (value: string) => void;
  windows: BrowserWindowSummary[];
  selected: Set<number>;
  setSelected: (value: Set<number>) => void;
  refresh: () => void;
  save: () => void;
}) {
  const [expandedWindowIds, setExpandedWindowIds] = useState<Set<number>>(new Set());

  useEffect(() => {
    setExpandedWindowIds(new Set());
  }, [props.browser, props.windows]);

  return (
    <section className="workflow-page">
      <div className="workflow-toolbar">
        <label className="field-inline session-name-field">
          <span>{props.t("sessionName")}</span>
          <input
            value={props.sessionName}
            placeholder={props.suggestedSessionName}
            onChange={(event) => props.setSessionName(event.target.value)}
          />
        </label>
        <IconButton label={props.t("refreshWindows")} onClick={props.refresh} disabled={props.busy}>
          <RefreshCw size={17} />
        </IconButton>
        <div className="toolbar-spacer" />
        <IconButton
          label={props.t("selectAll")}
          onClick={() => props.setSelected(new Set(props.windows.map((window) => window.windowId)))}
          disabled={props.windows.length === 0}
        ><CheckSquare2 size={17} /></IconButton>
        <IconButton
          label={props.t("selectNone")}
          onClick={() => props.setSelected(new Set())}
          disabled={props.selected.size === 0}
        ><Square size={17} /></IconButton>
      </div>
      <ConnectionNotice connected={props.connected} browser={props.browser} t={props.t} />
      <div className="data-list window-list" role="table" aria-label={props.t("saveWindows")}>
        <div className="list-header window-grid" role="row">
          <span aria-hidden="true" />
          <span>{props.t("window")}</span>
          <span>{props.t("active")}</span>
          <span>{props.t("url")}</span>
        </div>
        <div className="list-scroll">
          {props.windows.length === 0 ? (
            <EmptyState>{props.t("noWindows")}</EmptyState>
          ) : props.windows.map((browserWindow) => {
            const expanded = expandedWindowIds.has(browserWindow.windowId);
            return (
              <div className="current-window-group" key={browserWindow.windowId}>
                <div className="list-row window-grid">
                  <input
                    type="checkbox"
                    aria-label={`${props.t("window")} ${browserWindow.windowIndex}`}
                    checked={props.selected.has(browserWindow.windowId)}
                    onChange={() => props.setSelected(
                      toggleSetValue(props.selected, browserWindow.windowId)
                    )}
                  />
                  <button
                    className={`window-disclosure${expanded ? " expanded" : ""}`}
                    type="button"
                    aria-expanded={expanded}
                    onClick={() => setExpandedWindowIds((current) =>
                      toggleSetValue(current, browserWindow.windowId)
                    )}
                  >
                    <ChevronRight size={14} aria-hidden="true" />
                    <strong>{props.t("window")} {browserWindow.windowIndex}</strong>
                  </button>
                  <span className="truncate">
                    {browserWindow.tabCount} {props.t("tabs")} · {browserWindow.activeTabTitle}
                  </span>
                  <URLValue url={browserWindow.activeTabURL} t={props.t} />
                </div>
                {expanded && (
                  <div className="current-window-tabs">
                    {browserWindow.tabs ? (
                      <>
                        <div className="current-tab-header current-tab-grid">
                          <span>#</span>
                          <span>{props.t("active")}</span>
                          <span>{props.t("title")}</span>
                          <span>{props.t("url")}</span>
                        </div>
                        {browserWindow.tabs.map((tab) => (
                          <div className="current-tab-row current-tab-grid" key={tab.tabIndex}>
                            <span className="secondary">{tab.tabIndex}</span>
                            <span className={tab.active ? "active-label" : "secondary"}>
                              {tab.active ? props.t("active") : ""}
                            </span>
                            <span className="truncate" title={tab.title}>{tab.title || tab.url}</span>
                            <URLValue url={tab.url} t={props.t} />
                          </div>
                        ))}
                      </>
                    ) : (
                      <p className="current-tabs-unavailable">
                        {props.t("reloadExtensionForTabDetails")}
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
      <div className="action-bar">
        <span>{props.t("selectedWindows", { count: props.selected.size })}</span>
        <button
          className="primary-button"
          disabled={props.selected.size === 0 || props.busy || !props.connected}
          onClick={props.save}
        >{props.t("saveSelectedWindows")}</button>
      </div>
    </section>
  );
}

function OpenSavedTabsWorkflow(props: {
  t: Translate;
  language: AppLanguage;
  systemLocale: string;
  busy: boolean;
  restoreRunning: boolean;
  sessions: SessionListItem[];
  selectedSessionId: string | undefined;
  setSelectedSessionId: (value: string | undefined) => void;
  session: SavedSession | undefined;
  sessionReadError: string | undefined;
  selectedTabs: Set<string>;
  setSelectedTabs: (value: Set<string>) => void;
  refresh: () => void;
  moveToRecentlyDeleted: () => void;
  openSelected: () => void;
  openAll: () => void;
  cancelRestore: () => void;
}) {
  const [confirmMove, setConfirmMove] = useState(false);
  const selectedItem = props.sessions.find((item) => item.id === props.selectedSessionId);
  return (
    <section className="workflow-page">
      <div className="workflow-toolbar session-toolbar">
        <label className="field-inline session-picker-field">
          <span>{props.t("session")}</span>
          <select
            value={props.selectedSessionId ?? ""}
            onChange={(event) => props.setSelectedSessionId(event.target.value || undefined)}
          >
            {props.sessions.length === 0 && <option value="">{props.t("noSessions")}</option>}
            {props.sessions.map((session) => (
              <option key={session.id} value={session.id}>{session.fileName}</option>
            ))}
          </select>
        </label>
        <IconButton label={props.t("refreshSessions")} onClick={props.refresh} disabled={props.busy}>
          <RefreshCw size={17} />
        </IconButton>
        <IconButton
          label={props.t("moveToRecentlyDeleted")}
          onClick={() => setConfirmMove(true)}
          disabled={!props.selectedSessionId || props.busy}
          danger
        ><Trash2 size={17} /></IconButton>
        <div className="toolbar-spacer" />
        <IconButton
          label={props.t("selectAll")}
          onClick={() => props.session && props.setSelectedTabs(allSessionTabKeys(props.session))}
          disabled={!props.session}
        ><CheckSquare2 size={17} /></IconButton>
        <IconButton
          label={props.t("selectNone")}
          onClick={() => props.setSelectedTabs(new Set())}
          disabled={props.selectedTabs.size === 0}
        ><Square size={17} /></IconButton>
      </div>
      <SessionSummary
        item={selectedItem}
        language={props.language}
        systemLocale={props.systemLocale}
        t={props.t}
      />
      <SavedTabsList
        session={props.session}
        error={props.sessionReadError}
        selected={props.selectedTabs}
        setSelected={props.setSelectedTabs}
        t={props.t}
      />
      <div className="action-bar">
        <span>{props.t("selectedTabs", { count: props.selectedTabs.size })}</span>
        <div className="action-buttons">
          {props.restoreRunning ? (
            <button className="danger-button" onClick={props.cancelRestore}>
              <X size={16} /> {props.t("cancel")}
            </button>
          ) : (
            <>
              <button
                disabled={props.selectedTabs.size === 0 || props.busy}
                onClick={props.openSelected}
              >{props.t("openSelectedTabs")}</button>
              <button
                className="primary-button"
                disabled={!props.session || props.busy}
                onClick={props.openAll}
              >{props.t("openAllTabs")}</button>
            </>
          )}
        </div>
      </div>
      {confirmMove && selectedItem && (
        <ConfirmDialog
          title={props.t("moveToRecentlyDeletedTitle")}
          message={props.t("moveToRecentlyDeletedMessage", { file: selectedItem.fileName })}
          cancelLabel={props.t("cancel")}
          confirmLabel={props.t("moveToRecentlyDeleted")}
          cancel={() => setConfirmMove(false)}
          confirm={() => { setConfirmMove(false); props.moveToRecentlyDeleted(); }}
        />
      )}
    </section>
  );
}

function RecentlyDeletedWorkflow(props: {
  t: Translate;
  busy: boolean;
  sessions: DeletedSessionListItem[];
  selectedSessionId: string | undefined;
  setSelectedSessionId: (value: string | undefined) => void;
  refresh: () => void;
  restore: () => void;
  permanentlyDelete: () => void;
}) {
  const [confirmPermanentDelete, setConfirmPermanentDelete] = useState(false);
  const selectedItem = props.sessions.find((item) => item.id === props.selectedSessionId);
  return (
    <section className="workflow-page">
      <div className="workflow-toolbar">
        <strong className="workflow-heading">{props.t("recentlyDeleted")}</strong>
        <div className="toolbar-spacer" />
        <IconButton
          label={props.t("refreshRecentlyDeleted")}
          onClick={props.refresh}
          disabled={props.busy}
        ><RefreshCw size={17} /></IconButton>
      </div>
      <p className="recently-deleted-note">{props.t("recentlyDeletedRetention")}</p>
      <div className="data-list recently-deleted-list">
        <div className="list-header deleted-grid">
          <span aria-hidden="true" />
          <span>{props.t("sessionFile")}</span>
          <span>{props.t("deletedAt")}</span>
          <span>{props.t("deletesAfter")}</span>
        </div>
        <div className="list-scroll">
          {props.sessions.length === 0 ? (
            <EmptyState>{props.t("noRecentlyDeleted")}</EmptyState>
          ) : props.sessions.map((item) => (
            <label
              className={`list-row deleted-grid ${item.id === props.selectedSessionId ? "selected-row" : ""}`}
              key={item.id}
            >
              <input
                type="radio"
                name="deleted-session"
                checked={item.id === props.selectedSessionId}
                onChange={() => props.setSelectedSessionId(item.id)}
              />
              <span className="truncate" title={item.fileName}>{item.fileName}</span>
              <span className="secondary truncate">{displayTimestamp(item.deletedAt)}</span>
              <span className="secondary truncate">{displayTimestamp(item.expiresAt)}</span>
            </label>
          ))}
        </div>
      </div>
      <div className="action-bar">
        <span className="truncate">
          {selectedItem ? selectedItem.fileName : props.t("noDeletedSessionSelected")}
        </span>
        <div className="action-buttons">
          <button
            disabled={!selectedItem || props.busy}
            onClick={props.restore}
          ><RotateCcw size={16} /> {props.t("restoreSession")}</button>
          <button
            className="danger-button"
            disabled={!selectedItem || props.busy}
            onClick={() => setConfirmPermanentDelete(true)}
          ><Trash2 size={16} /> {props.t("deletePermanently")}</button>
        </div>
      </div>
      {confirmPermanentDelete && selectedItem && (
        <ConfirmDialog
          title={props.t("permanentDeleteTitle")}
          message={props.t("permanentDeleteMessage", { file: selectedItem.fileName })}
          cancelLabel={props.t("cancel")}
          confirmLabel={props.t("deletePermanently")}
          cancel={() => setConfirmPermanentDelete(false)}
          confirm={() => {
            setConfirmPermanentDelete(false);
            props.permanentlyDelete();
          }}
        />
      )}
    </section>
  );
}

function SessionSummary(props: {
  item: SessionListItem | undefined;
  language: AppLanguage;
  systemLocale: string;
  t: Translate;
}) {
  if (!props.item) return <p className="session-summary">{props.t("noSessionSelected")}</p>;
  if (!props.item.metadata) return <p className="session-summary error-inline">{props.t("unreadableSession")}</p>;
  const summary = compactSessionSummary(props.item.metadata, {
    unknown: props.t("unknown"),
    window: (count) => count === 1
      && resolvedLanguage(props.language, props.systemLocale) === "en"
      ? "1 window"
      : `${count} ${resolvedLanguage(props.language, props.systemLocale) === "en"
        ? "windows"
        : props.t("window")}`,
    tab: (count) => count === 1
      && resolvedLanguage(props.language, props.systemLocale) === "en"
      ? "1 tab"
      : `${count} ${props.t("tabs")}`
  });
  return <p className="session-summary">{summary}</p>;
}

function SavedTabsList(props: {
  session: SavedSession | undefined;
  error: string | undefined;
  selected: Set<string>;
  setSelected: (value: Set<string>) => void;
  t: Translate;
}) {
  if (props.error) return <div className="data-list"><EmptyState>{props.t("unreadableSession")}</EmptyState></div>;
  if (!props.session) return <div className="data-list"><EmptyState>{props.t("noSessionSelected")}</EmptyState></div>;
  if (props.session.windows.every((window) => window.tabs.length === 0)) {
    return <div className="data-list"><EmptyState>{props.t("noSavedTabs")}</EmptyState></div>;
  }
  const multipleWindows = props.session.windows.length > 1;
  return (
    <div className="data-list saved-tabs-list">
      <div className="list-header tab-grid">
        <span aria-hidden="true" />
        <span>{props.t("active")}</span>
        <span>{props.t("title")}</span>
        <span>{props.t("url")}</span>
      </div>
      <div className="list-scroll">
        {props.session.windows.map((savedWindow, windowPosition) => {
          const activePosition = normalizedActivePosition(savedWindow);
          return (
            <div className="window-section" key={windowPosition}>
              {multipleWindows && (
                <div className="window-section-header">
                  {props.t("window")} {windowPosition + 1} · {savedWindow.tabs.length} {props.t("tabs")}
                </div>
              )}
              {savedWindow.tabs.map((tab, tabPosition) => {
                const key = tabIdKey({ windowPosition, tabPosition });
                return (
                  <label className="list-row tab-grid" key={key}>
                    <input
                      type="checkbox"
                      checked={props.selected.has(key)}
                      onChange={() => props.setSelected(toggleSetValue(props.selected, key))}
                    />
                    <span className={tabPosition === activePosition ? "active-label" : "secondary"}>
                      {tabPosition === activePosition ? props.t("active") : ""}
                    </span>
                    <span className="truncate" title={tab.title}>{tab.title || tab.url}</span>
                    <URLValue url={tab.url} t={props.t} />
                  </label>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function URLValue(props: { url: string; t: Translate }) {
  const showContextMenu = (event: ReactMouseEvent<HTMLSpanElement>): void => {
    event.preventDefault();
    if (!props.url) return;
    void window.tabAgain.showURLContextMenu(props.url, props.t("copyURL")).catch((error) => {
      console.error("TabAgain URL context menu failed", error);
    });
  };

  return (
    <span
      className="secondary truncate url-value"
      title={props.url}
      onContextMenu={showContextMenu}
    >
      {props.url}
    </span>
  );
}

function SettingsDialog(props: {
  t: Translate;
  settings: AppSettings;
  paths: AppPaths;
  browsers: BrowserConnectionStatus;
  updateSettings: (patch: Partial<AppSettings>) => void;
  clearTemporary: () => void;
  close: () => void;
}) {
  const [sessionNameFormatDraft, setSessionNameFormatDraft] = useState(
    props.settings.defaultSessionNameFormat
  );
  const showIntegrationHelp = props.settings.preferredBrowser === "edge"
    ? !props.browsers.edge
    : props.settings.preferredBrowser === "chrome"
      ? !props.browsers.chrome
      : !props.browsers.edge && !props.browsers.chrome;
  const previewBrowser: BrowserKind = props.settings.preferredBrowser === "chrome"
    || (props.settings.preferredBrowser === "auto" && !props.browsers.edge && Boolean(props.browsers.chrome))
    ? "chrome"
    : "edge";
  const normalizedNameFormat = normalizeSessionNameFormat(sessionNameFormatDraft);

  const commitSessionNameFormat = () => {
    setSessionNameFormatDraft(normalizedNameFormat);
    if (normalizedNameFormat !== props.settings.defaultSessionNameFormat) {
      props.updateSettings({ defaultSessionNameFormat: normalizedNameFormat });
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target !== event.currentTarget) return;
        commitSessionNameFormat();
        props.close();
      }}
    >
      <section className="settings-dialog" role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}>
        <div className="dialog-header">
          <h2>{props.t("settingsTitle")}</h2>
          <IconButton label={props.t("close")} onClick={props.close}><X size={18} /></IconButton>
        </div>
        <div className="settings-scroll">
          <SettingsSection icon={<Languages size={18} />} title={props.t("language")}>
            <SettingRow label={props.t("language")}>
              <select
                value={props.settings.language}
                onChange={(event) => void props.updateSettings({ language: event.target.value as AppLanguage })}
              >
                {languageOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.value === "system" ? props.t("followSystem") : option.label}
                  </option>
                ))}
              </select>
            </SettingRow>
          </SettingsSection>
          <SettingsSection icon={<Puzzle size={18} />} title={props.t("browserDefaults")}>
            <SettingRow label={props.t("preferredBrowser")}>
              <select
                value={props.settings.preferredBrowser}
                onChange={(event) => void props.updateSettings({
                  preferredBrowser: event.target.value as AppSettings["preferredBrowser"]
                })}
              >
                <option value="auto">{props.t("automatic")}</option>
                <option value="edge">{props.t("edge")}</option>
                <option value="chrome">{props.t("chrome")}</option>
              </select>
            </SettingRow>
            <div className="connection-grid">
              <ConnectionStatus name={props.t("edge")} connected={Boolean(props.browsers.edge)} t={props.t} />
              <ConnectionStatus name={props.t("chrome")} connected={Boolean(props.browsers.chrome)} t={props.t} />
            </div>
            {showIntegrationHelp && <p className="settings-note">{props.t("integrationHelp")}</p>}
            <button onClick={() => void window.tabAgain.revealPath("extension")}>
              <FolderOpen size={16} /> {props.t("revealExtension")}
            </button>
            <p className="settings-note">{props.t("extensionLanguageNote")}</p>
          </SettingsSection>
          <SettingsSection icon={<SaveIcon size={18} />} title={props.t("saveDefaults")}>
            <SettingRow label={props.t("defaultSessionNameFormat")}>
              <input
                className="settings-format-input"
                type="text"
                value={sessionNameFormatDraft}
                maxLength={120}
                spellCheck={false}
                onChange={(event) => setSessionNameFormatDraft(event.target.value)}
                onBlur={commitSessionNameFormat}
                onKeyDown={(event) => {
                  if (event.key === "Enter") event.currentTarget.blur();
                }}
              />
            </SettingRow>
            <p className="settings-note">{props.t("sessionNameFormatHelp")}</p>
            <p className="settings-example">
              {props.t("sessionNameFormatExample", {
                name: nextGeneratedSessionName(
                  formatSessionName(normalizedNameFormat, previewBrowser),
                  []
                )
              })}
            </p>
          </SettingsSection>
          <SettingsSection icon={<SlidersHorizontal size={18} />} title={props.t("restoreDefaults")}>
            <label className="toggle-row">
              <input
                type="checkbox"
                checked={props.settings.skipAlreadyOpen}
                onChange={(event) => void props.updateSettings({ skipAlreadyOpen: event.target.checked })}
              />
              <span>{props.t("skipAlreadyOpen")}</span>
            </label>
            <SettingRow label={props.t("delay")}>
              <SegmentedControl
                value={String(props.settings.delaySeconds)}
                options={[0, 1, 3, 5].map((value) => ({ value: String(value), label: String(value) }))}
                onChange={(value) => void props.updateSettings({
                  delaySeconds: Number(value) as AppSettings["delaySeconds"]
                })}
                compact
              />
              <span className="secondary">{props.t("seconds")}</span>
            </SettingRow>
            <SettingRow label={props.t("windowPlacement")}>
              <select
                value={props.settings.windowPlacement}
                onChange={(event) => void props.updateSettings({
                  windowPlacement: event.target.value as AppSettings["windowPlacement"]
                })}
              >
                <option value="current-screen">{props.t("currentScreen")}</option>
                <option value="saved-bounds">{props.t("savedPositions")}</option>
                <option value="main-display">{props.t("mainDisplay")}</option>
              </select>
            </SettingRow>
          </SettingsSection>
          <SettingsSection icon={<FolderOpen size={18} />} title={props.t("storage")}>
            <StorageRow label={props.t("sessionsFolder")} path={props.paths.sessions} kind="sessions" t={props.t} />
            <StorageRow label={props.t("temporaryFolder")} path={props.paths.temporarySessions} kind="temporarySessions" t={props.t} />
            <button onClick={props.clearTemporary}>{props.t("clearTemporary")}</button>
          </SettingsSection>
          <SettingsSection icon={<ShieldCheck size={18} />} title={props.t("permissions")}>
            <p className="settings-note">{props.t("permissionsText")}</p>
          </SettingsSection>
          <SettingsSection icon={<Globe2 size={18} />} title={props.t("privacy")}>
            <p className="settings-note">{props.t("privacyFiles")}</p>
            <p className="settings-note">{props.t("privacyBoundary")}</p>
            <p className="settings-note">{props.t("privacyChecks")}</p>
          </SettingsSection>
          <div className="settings-links">
            <button onClick={() => void window.tabAgain.openExternal("releases")}>{props.t("checkUpdates")}</button>
            <button onClick={() => void window.tabAgain.openExternal("github")}>{props.t("github")}</button>
          </div>
        </div>
      </section>
    </div>
  );
}

function ConnectionNotice(props: { connected: boolean; browser: BrowserKind; t: Translate }) {
  return (
    <div className={`connection-notice ${props.connected ? "connected" : ""}`}>
      <span className={`connection-dot ${props.connected ? "online" : ""}`} />
      {props.connected
        ? props.t("extensionConnected")
        : props.t("extensionRequired", { browser: props.browser === "edge" ? props.t("edge") : props.t("chrome") })}
    </div>
  );
}

function ConnectionStatus(props: { name: string; connected: boolean; t: Translate }) {
  return <div><span className={`connection-dot ${props.connected ? "online" : ""}`} /> {props.name}: {props.connected ? props.t("connected") : props.t("notConnected")}</div>;
}

function StorageRow(props: {
  label: string;
  path: string;
  kind: "sessions" | "temporarySessions";
  t: Translate;
}) {
  return (
    <div className="storage-row">
      <strong>{props.label}</strong>
      <code title={props.path}>{props.path}</code>
      <button onClick={() => void window.tabAgain.revealPath(props.kind)}>{props.t("reveal")}</button>
    </div>
  );
}

function SettingsSection(props: { icon?: ReactNode; title: string; children: ReactNode }) {
  return (
    <section className="settings-section">
      <h3>{props.icon}{props.title}</h3>
      <div className="settings-section-content">
        {props.children}
      </div>
    </section>
  );
}

function SettingRow(props: { label: string; children: ReactNode }) {
  return <label className="setting-row"><span>{props.label}</span><div>{props.children}</div></label>;
}

function SegmentedControl(props: {
  value: string;
  options: Array<{ value: string; label: string }>;
  onChange: (value: string) => void;
  compact?: boolean;
}) {
  return (
    <div className={`segmented-control ${props.compact ? "compact" : ""}`}>
      {props.options.map((option) => (
        <button
          key={option.value}
          className={props.value === option.value ? "selected" : ""}
          onClick={() => props.onChange(option.value)}
        >{option.label}</button>
      ))}
    </div>
  );
}

function IconButton(props: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      className={`icon-button ${props.danger ? "danger" : ""}`}
      aria-label={props.label}
      title={props.label}
      onClick={props.onClick}
      disabled={props.disabled}
    >{props.children}</button>
  );
}

function NotificationToast(props: { notice: AppNotice }) {
  const Icon = props.notice.kind === "success"
    ? CircleCheck
    : props.notice.kind === "error"
      ? CircleAlert
      : Info;
  return (
    <div className="notice-layer" aria-live={props.notice.kind === "error" ? "assertive" : "polite"}>
      <div
        className={`notice-toast ${props.notice.kind}`}
        role={props.notice.kind === "error" ? "alert" : "status"}
      >
        <Icon size={20} aria-hidden="true" />
        <span>{props.notice.message}</span>
      </div>
    </div>
  );
}

function EmptyState(props: { children: ReactNode }) {
  return <div className="empty-state">{props.children}</div>;
}

function ConfirmDialog(props: {
  title: string;
  message: string;
  cancelLabel: string;
  confirmLabel: string;
  cancel: () => void;
  confirm: () => void;
}) {
  return (
    <div className="modal-backdrop" onMouseDown={props.cancel}>
      <section className="confirm-dialog" role="alertdialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}>
        <h2>{props.title}</h2>
        <p>{props.message}</p>
        <div className="dialog-actions">
          <button onClick={props.cancel}>{props.cancelLabel}</button>
          <button className="danger-button" onClick={props.confirm}>{props.confirmLabel}</button>
        </div>
      </section>
    </div>
  );
}
