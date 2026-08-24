import type { AppLanguage } from "../shared/types";

type GuidanceMessages = {
  startupFailed: string;
  refreshWindowsFailed: string;
  refreshSessionsFailed: string;
  saveFailed: string;
  openFailed: string;
  partialOpenFailed: string;
  trashFailed: string;
  cancelOpenFailed: string;
  retryAction: string;
};

const guidance: Record<Exclude<AppLanguage, "system">, GuidanceMessages> = {
  en: {
    startupFailed: "TabAgain could not start. Quit the app and open it again.",
    refreshWindowsFailed: "Could not read browser windows. Connect the TabAgain extension in {browser}, then try again.",
    refreshSessionsFailed: "Could not load saved sessions. Reopen TabAgain and try again.",
    saveFailed: "Could not save. Refresh the window list, select the windows again, and retry.",
    openFailed: "Could not open tabs. Make sure the TabAgain extension is connected in {browser}, then try again.",
    partialOpenFailed: "Some tabs could not be opened. Check the saved URLs or try fewer tabs.",
    trashFailed: "Could not move the session to Trash. Make sure the session file still exists.",
    cancelOpenFailed: "Could not stop opening tabs. Close any unwanted tabs manually.",
    retryAction: "The change was not saved. Please try again."
  },
  "zh-Hans": {
    startupFailed: "TabAgain 无法启动，请退出后重新打开。",
    refreshWindowsFailed: "无法读取浏览器窗口。请先在 {browser} 中连接 TabAgain 扩展，然后重试。",
    refreshSessionsFailed: "无法载入已保存会话。请重新打开 TabAgain 后重试。",
    saveFailed: "保存失败。请刷新窗口列表，重新选择后再试。",
    openFailed: "无法打开标签页。请确认 {browser} 中的 TabAgain 扩展已连接，然后重试。",
    partialOpenFailed: "部分标签页未能打开。请检查已保存的网址，或减少选择后重试。",
    trashFailed: "无法移到废纸篓。请确认会话文件仍然存在。",
    cancelOpenFailed: "未能停止打开标签页。请手动关闭不需要的标签页。",
    retryAction: "更改未保存，请重试。"
  },
  "zh-Hant": {
    startupFailed: "TabAgain 無法啟動，請結束後重新開啟。",
    refreshWindowsFailed: "無法讀取瀏覽器視窗。請先在 {browser} 中連接 TabAgain 擴充功能，然後重試。",
    refreshSessionsFailed: "無法載入已儲存工作階段。請重新開啟 TabAgain 後重試。",
    saveFailed: "儲存失敗。請重新整理視窗列表、重新選取後再試。",
    openFailed: "無法開啟分頁。請確認 {browser} 中的 TabAgain 擴充功能已連接，然後重試。",
    partialOpenFailed: "部分分頁未能開啟。請檢查已儲存的網址，或減少選取後重試。",
    trashFailed: "無法移到垃圾桶。請確認工作階段檔案仍然存在。",
    cancelOpenFailed: "未能停止開啟分頁。請手動關閉不需要的分頁。",
    retryAction: "變更未儲存，請重試。"
  },
  ja: {
    startupFailed: "TabAgain を起動できません。アプリを終了して、もう一度開いてください。",
    refreshWindowsFailed: "ブラウザのウインドウを読み取れません。{browser} で TabAgain 拡張機能を接続してから、もう一度お試しください。",
    refreshSessionsFailed: "保存済みセッションを読み込めません。TabAgain を開き直して、もう一度お試しください。",
    saveFailed: "保存できませんでした。ウインドウ一覧を更新し、選択し直してからもう一度お試しください。",
    openFailed: "タブを開けませんでした。{browser} で TabAgain 拡張機能が接続されていることを確認してください。",
    partialOpenFailed: "一部のタブを開けませんでした。保存済み URL を確認するか、選択するタブを減らしてください。",
    trashFailed: "セッションをゴミ箱へ移動できません。セッションファイルが存在することを確認してください。",
    cancelOpenFailed: "タブを開く処理を停止できませんでした。不要なタブを手動で閉じてください。",
    retryAction: "変更を保存できませんでした。もう一度お試しください。"
  },
  ko: {
    startupFailed: "TabAgain을 시작할 수 없습니다. 앱을 종료한 후 다시 여세요.",
    refreshWindowsFailed: "브라우저 창을 읽을 수 없습니다. {browser}에서 TabAgain 확장 프로그램을 연결한 후 다시 시도하세요.",
    refreshSessionsFailed: "저장된 세션을 불러올 수 없습니다. TabAgain을 다시 열고 시도하세요.",
    saveFailed: "저장하지 못했습니다. 창 목록을 새로 고치고 다시 선택한 후 시도하세요.",
    openFailed: "탭을 열 수 없습니다. {browser}에서 TabAgain 확장 프로그램이 연결되어 있는지 확인하세요.",
    partialOpenFailed: "일부 탭을 열지 못했습니다. 저장된 URL을 확인하거나 선택한 탭 수를 줄이세요.",
    trashFailed: "세션을 휴지통으로 이동할 수 없습니다. 세션 파일이 아직 있는지 확인하세요.",
    cancelOpenFailed: "탭 열기를 중지하지 못했습니다. 필요하지 않은 탭을 직접 닫으세요.",
    retryAction: "변경 사항을 저장하지 못했습니다. 다시 시도하세요."
  },
  fr: {
    startupFailed: "TabAgain n’a pas pu démarrer. Quittez l’app puis rouvrez-la.",
    refreshWindowsFailed: "Impossible de lire les fenêtres. Connectez l’extension TabAgain dans {browser}, puis réessayez.",
    refreshSessionsFailed: "Impossible de charger les sessions. Rouvrez TabAgain puis réessayez.",
    saveFailed: "Enregistrement impossible. Actualisez les fenêtres, refaites votre sélection, puis réessayez.",
    openFailed: "Impossible d’ouvrir les onglets. Vérifiez que l’extension TabAgain est connectée dans {browser}.",
    partialOpenFailed: "Certains onglets n’ont pas pu être ouverts. Vérifiez les URL ou sélectionnez moins d’onglets.",
    trashFailed: "Impossible de placer la session dans la Corbeille. Vérifiez que son fichier existe encore.",
    cancelOpenFailed: "Impossible d’arrêter l’ouverture. Fermez manuellement les onglets inutiles.",
    retryAction: "La modification n’a pas été enregistrée. Réessayez."
  },
  es: {
    startupFailed: "TabAgain no pudo iniciarse. Cierra la app y vuelve a abrirla.",
    refreshWindowsFailed: "No se pueden leer las ventanas. Conecta la extensión TabAgain en {browser} y vuelve a intentarlo.",
    refreshSessionsFailed: "No se pueden cargar las sesiones. Vuelve a abrir TabAgain e inténtalo de nuevo.",
    saveFailed: "No se pudo guardar. Actualiza las ventanas, vuelve a seleccionarlas e inténtalo de nuevo.",
    openFailed: "No se pueden abrir las pestañas. Comprueba que la extensión TabAgain esté conectada en {browser}.",
    partialOpenFailed: "Algunas pestañas no se abrieron. Comprueba las URL o selecciona menos pestañas.",
    trashFailed: "No se pudo mover la sesión a la Papelera. Comprueba que el archivo todavía exista.",
    cancelOpenFailed: "No se pudo detener la apertura. Cierra manualmente las pestañas que no necesites.",
    retryAction: "El cambio no se guardó. Vuelve a intentarlo."
  },
  it: {
    startupFailed: "TabAgain non si è avviato. Chiudi l’app e riaprila.",
    refreshWindowsFailed: "Impossibile leggere le finestre. Collega l’estensione TabAgain in {browser} e riprova.",
    refreshSessionsFailed: "Impossibile caricare le sessioni. Riapri TabAgain e riprova.",
    saveFailed: "Salvataggio non riuscito. Aggiorna le finestre, selezionale di nuovo e riprova.",
    openFailed: "Impossibile aprire le schede. Verifica che l’estensione TabAgain sia collegata in {browser}.",
    partialOpenFailed: "Alcune schede non si sono aperte. Controlla gli URL o seleziona meno schede.",
    trashFailed: "Impossibile spostare la sessione nel Cestino. Verifica che il file esista ancora.",
    cancelOpenFailed: "Impossibile interrompere l’apertura. Chiudi manualmente le schede non necessarie.",
    retryAction: "La modifica non è stata salvata. Riprova."
  }
};

const english = {
  subtitle: "Save and reopen Edge and Chrome windows and tabs.",
  saveWindows: "Save Windows",
  openSavedTabs: "Open Saved Tabs",
  settings: "Settings",
  browser: "Browser",
  automatic: "Automatic",
  edge: "Microsoft Edge",
  chrome: "Google Chrome",
  connected: "Connected",
  notConnected: "Not connected",
  sessionName: "Session name",
  sessionNamePlaceholder: "e.g. literature review",
  refreshWindows: "Refresh browser windows",
  selectAll: "Select all",
  selectNone: "Select none",
  noWindows: "No browser windows loaded. Click the refresh button.",
  window: "Window",
  tabs: "tabs",
  active: "Active",
  selectedWindows: "{count} selected",
  saveSelectedWindows: "Save Selected Windows",
  session: "Session",
  refreshSessions: "Refresh saved sessions",
  deleteSession: "Move selected session to Trash",
  noSessions: "No saved sessions",
  noSessionSelected: "No saved session selected.",
  unreadableSession: "This saved session cannot be read.",
  title: "Title",
  url: "URL",
  copyURL: "Copy URL",
  reloadExtensionForTabDetails: "Reload the TabAgain browser extension, then refresh this list.",
  selectedTabs: "{count} selected",
  openSelectedTabs: "Open Selected Tabs",
  openAllTabs: "Open All Tabs",
  noSavedTabs: "This session contains no saved tabs.",
  loading: "Loading…",
  savedWindowsStatus: "Saved {windows} window(s) and {tabs} tab(s).",
  openedTabsStatus: "Opened {tabs} tab(s) in {windows} window(s).",
  moveToTrashTitle: "Move this saved session to Trash?",
  moveToTrashMessage: "This removes {file} from TabAgain. The file will be moved to Trash when possible.",
  cancel: "Cancel",
  moveToTrash: "Move to Trash",
  settingsTitle: "Settings",
  close: "Close",
  language: "Language",
  followSystem: "Follow System",
  browserDefaults: "Browser",
  preferredBrowser: "Preferred browser",
  saveDefaults: "Save Options",
  defaultSessionNameFormat: "Default name format",
  sessionNameFormatHelp: "Use {browser}, {date}, and {time} (for example, 2026-0823 and 1145). Leave the session name empty to use this format; -01, -02, and later sequence numbers are added automatically.",
  sessionNameFormatExample: "Example: {name}",
  restoreDefaults: "Open Options",
  skipAlreadyOpen: "Skip URLs already open",
  delay: "Delay between opened tabs",
  seconds: "sec",
  windowPlacement: "Window placement",
  currentScreen: "Current screen",
  savedPositions: "Saved window positions",
  mainDisplay: "Main display",
  storage: "Storage",
  sessionsFolder: "Sessions",
  logsFolder: "Logs",
  temporaryFolder: "Temporary",
  extensionFolder: "Browser extension",
  reveal: "Open Folder",
  clearTemporary: "Clear Temporary Sessions",
  integration: "Browser Extension",
  integrationHelp: "In Edge or Chrome, open the Extensions page, enable Developer mode, choose Load unpacked, then select this folder.",
  revealExtension: "Open Extension Folder",
  extensionLanguageNote: "The extension follows the browser's interface language, which may differ from the language selected in TabAgain.",
  permissions: "Extension Permissions",
  permissionsText: "The extension uses tabs, native messaging, and display information to save and reopen browser windows. TabAgain does not request access to page contents, cookies, passwords, or browser profiles.",
  privacy: "Privacy & Safety",
  privacyFiles: "Session files may contain sensitive URLs, query parameters, page titles, or local file paths. Treat them as private.",
  privacyBoundary: "TabAgain does not save cookies, passwords, tokens, localStorage, sessionStorage, browsing history, form contents, browser profile databases, or authentication state.",
  privacyChecks: "TabAgain cannot bypass Cloudflare, CAPTCHA, MFA, SSO, VPN, proxy, or site risk checks.",
  github: "GitHub",
  checkUpdates: "Check for Updates",
  unknown: "Unknown",
  malformed: "Unreadable",
  extensionRequired: "Connect the TabAgain extension in {browser} before continuing.",
  extensionConnected: "The TabAgain extension is connected.",
  trashSuccess: "Moved session to Trash: {file}",
  temporaryCleared: "Temporary sessions cleared.",
  chooseTabs: "Select one or more tabs first.",
  chooseWindows: "Select one or more windows first.",
  saveInProgress: "Saving selected windows…",
  openInProgress: "Opening saved tabs…"
} as const;

const recentlyDeletedEnglish = {
  recentlyDeleted: "Recently Deleted",
  refreshRecentlyDeleted: "Refresh recently deleted sessions",
  recentlyDeletedRetention: "Sessions are permanently deleted 7 days after they are moved here.",
  sessionFile: "Session",
  deletedAt: "Deleted",
  deletesAfter: "Deletes after",
  noRecentlyDeleted: "No recently deleted sessions",
  noDeletedSessionSelected: "No deleted session selected",
  restoreSession: "Restore",
  deletePermanently: "Delete Permanently",
  permanentDeleteTitle: "Permanently delete this session?",
  permanentDeleteMessage: "This permanently deletes {file}. This action cannot be undone.",
  moveToRecentlyDeletedTitle: "Move this session to Recently Deleted?",
  moveToRecentlyDeletedMessage: "This removes {file} from saved sessions. You can restore it for 7 days.",
  moveToRecentlyDeleted: "Move",
  movedToRecentlyDeleted: "Moved to Recently Deleted: {file}",
  restoredDeletedSession: "Restored session: {file}",
  permanentlyDeletedSession: "Permanently deleted: {file}",
  moveToRecentlyDeletedFailed: "Could not move the session. Refresh saved sessions and try again.",
  recentlyDeletedLoadFailed: "Could not load Recently Deleted. Reopen TabAgain and try again.",
  restoreDeletedFailed: "Could not restore the session. Refresh Recently Deleted and try again.",
  permanentDeleteFailed: "Could not permanently delete the session. Refresh Recently Deleted and try again."
} as const;

type RecentlyDeletedMessageKey = keyof typeof recentlyDeletedEnglish;
type RecentlyDeletedDictionary = Record<RecentlyDeletedMessageKey, string>;

const recentlyDeletedMessages: Record<
  Exclude<AppLanguage, "system">,
  RecentlyDeletedDictionary
> = {
  en: recentlyDeletedEnglish,
  "zh-Hans": {
    recentlyDeleted: "最近删除",
    refreshRecentlyDeleted: "刷新最近删除",
    recentlyDeletedRetention: "会话移到这里 7 天后会被自动彻底删除。",
    sessionFile: "会话",
    deletedAt: "删除时间",
    deletesAfter: "彻底删除时间",
    noRecentlyDeleted: "最近删除中没有会话",
    noDeletedSessionSelected: "尚未选择已删除会话",
    restoreSession: "恢复",
    deletePermanently: "彻底删除",
    permanentDeleteTitle: "彻底删除这个会话？",
    permanentDeleteMessage: "将永久删除 {file}，此操作无法撤销。",
    moveToRecentlyDeletedTitle: "将这个会话移到最近删除？",
    moveToRecentlyDeletedMessage: "这会从已保存会话中移除 {file}，7 天内可以恢复。",
    moveToRecentlyDeleted: "移入最近删除",
    movedToRecentlyDeleted: "已移到最近删除：{file}",
    restoredDeletedSession: "已恢复会话：{file}",
    permanentlyDeletedSession: "已彻底删除：{file}",
    moveToRecentlyDeletedFailed: "无法删除会话。请刷新已保存会话后重试。",
    recentlyDeletedLoadFailed: "无法载入最近删除。请重新打开 TabAgain 后重试。",
    restoreDeletedFailed: "无法恢复会话。请刷新最近删除后重试。",
    permanentDeleteFailed: "无法彻底删除会话。请刷新最近删除后重试。"
  },
  "zh-Hant": {
    recentlyDeleted: "最近刪除",
    refreshRecentlyDeleted: "重新整理最近刪除",
    recentlyDeletedRetention: "工作階段移到這裡 7 天後會自動永久刪除。",
    sessionFile: "工作階段",
    deletedAt: "刪除時間",
    deletesAfter: "永久刪除時間",
    noRecentlyDeleted: "最近刪除中沒有工作階段",
    noDeletedSessionSelected: "尚未選取已刪除的工作階段",
    restoreSession: "復原",
    deletePermanently: "永久刪除",
    permanentDeleteTitle: "永久刪除這個工作階段？",
    permanentDeleteMessage: "將永久刪除 {file}，此操作無法復原。",
    moveToRecentlyDeletedTitle: "將這個工作階段移到最近刪除？",
    moveToRecentlyDeletedMessage: "這會從已儲存工作階段中移除 {file}，7 天內可以復原。",
    moveToRecentlyDeleted: "移到最近刪除",
    movedToRecentlyDeleted: "已移到最近刪除：{file}",
    restoredDeletedSession: "已復原工作階段：{file}",
    permanentlyDeletedSession: "已永久刪除：{file}",
    moveToRecentlyDeletedFailed: "無法刪除工作階段。請重新整理已儲存工作階段後重試。",
    recentlyDeletedLoadFailed: "無法載入最近刪除。請重新開啟 TabAgain 後重試。",
    restoreDeletedFailed: "無法復原工作階段。請重新整理最近刪除後重試。",
    permanentDeleteFailed: "無法永久刪除工作階段。請重新整理最近刪除後重試。"
  },
  ja: {
    recentlyDeleted: "最近削除した項目",
    refreshRecentlyDeleted: "最近削除した項目を更新",
    recentlyDeletedRetention: "ここへ移動したセッションは 7 日後に完全に削除されます。",
    sessionFile: "セッション",
    deletedAt: "削除日時",
    deletesAfter: "完全削除日時",
    noRecentlyDeleted: "最近削除したセッションはありません",
    noDeletedSessionSelected: "削除済みセッションが選択されていません",
    restoreSession: "復元",
    deletePermanently: "完全に削除",
    permanentDeleteTitle: "このセッションを完全に削除しますか？",
    permanentDeleteMessage: "{file} を完全に削除します。この操作は取り消せません。",
    moveToRecentlyDeletedTitle: "このセッションを最近削除した項目へ移動しますか？",
    moveToRecentlyDeletedMessage: "{file} を保存済みセッションから削除します。7 日以内なら復元できます。",
    moveToRecentlyDeleted: "移動",
    movedToRecentlyDeleted: "最近削除した項目へ移動しました：{file}",
    restoredDeletedSession: "セッションを復元しました：{file}",
    permanentlyDeletedSession: "完全に削除しました：{file}",
    moveToRecentlyDeletedFailed: "セッションを移動できません。保存済みセッションを更新して再試行してください。",
    recentlyDeletedLoadFailed: "最近削除した項目を読み込めません。TabAgain を開き直してください。",
    restoreDeletedFailed: "復元できません。最近削除した項目を更新して再試行してください。",
    permanentDeleteFailed: "完全に削除できません。最近削除した項目を更新して再試行してください。"
  },
  ko: {
    recentlyDeleted: "최근 삭제됨",
    refreshRecentlyDeleted: "최근 삭제된 세션 새로 고침",
    recentlyDeletedRetention: "여기로 이동한 세션은 7일 후 영구 삭제됩니다.",
    sessionFile: "세션",
    deletedAt: "삭제 시간",
    deletesAfter: "영구 삭제 시간",
    noRecentlyDeleted: "최근 삭제된 세션이 없습니다",
    noDeletedSessionSelected: "삭제된 세션을 선택하지 않았습니다",
    restoreSession: "복원",
    deletePermanently: "영구 삭제",
    permanentDeleteTitle: "이 세션을 영구 삭제할까요?",
    permanentDeleteMessage: "{file}을 영구 삭제합니다. 이 작업은 취소할 수 없습니다.",
    moveToRecentlyDeletedTitle: "이 세션을 최근 삭제됨으로 이동할까요?",
    moveToRecentlyDeletedMessage: "저장된 세션에서 {file}을 제거합니다. 7일 동안 복원할 수 있습니다.",
    moveToRecentlyDeleted: "이동",
    movedToRecentlyDeleted: "최근 삭제됨으로 이동했습니다: {file}",
    restoredDeletedSession: "세션을 복원했습니다: {file}",
    permanentlyDeletedSession: "영구 삭제했습니다: {file}",
    moveToRecentlyDeletedFailed: "세션을 이동하지 못했습니다. 저장된 세션을 새로 고친 후 다시 시도하세요.",
    recentlyDeletedLoadFailed: "최근 삭제됨을 불러오지 못했습니다. TabAgain을 다시 여세요.",
    restoreDeletedFailed: "세션을 복원하지 못했습니다. 최근 삭제됨을 새로 고친 후 다시 시도하세요.",
    permanentDeleteFailed: "세션을 영구 삭제하지 못했습니다. 최근 삭제됨을 새로 고친 후 다시 시도하세요."
  },
  fr: {
    recentlyDeleted: "Supprimés",
    refreshRecentlyDeleted: "Actualiser les suppressions récentes",
    recentlyDeletedRetention: "Les sessions déplacées ici sont supprimées définitivement après 7 jours.",
    sessionFile: "Session",
    deletedAt: "Supprimée",
    deletesAfter: "Suppression définitive",
    noRecentlyDeleted: "Aucune session supprimée récemment",
    noDeletedSessionSelected: "Aucune session supprimée sélectionnée",
    restoreSession: "Restaurer",
    deletePermanently: "Supprimer définitivement",
    permanentDeleteTitle: "Supprimer définitivement cette session ?",
    permanentDeleteMessage: "{file} sera supprimé définitivement. Cette action est irréversible.",
    moveToRecentlyDeletedTitle: "Déplacer cette session vers les suppressions récentes ?",
    moveToRecentlyDeletedMessage: "{file} sera retiré des sessions enregistrées et pourra être restauré pendant 7 jours.",
    moveToRecentlyDeleted: "Déplacer",
    movedToRecentlyDeleted: "Déplacée vers les suppressions récentes : {file}",
    restoredDeletedSession: "Session restaurée : {file}",
    permanentlyDeletedSession: "Supprimée définitivement : {file}",
    moveToRecentlyDeletedFailed: "Impossible de déplacer la session. Actualisez les sessions puis réessayez.",
    recentlyDeletedLoadFailed: "Impossible de charger les suppressions récentes. Rouvrez TabAgain.",
    restoreDeletedFailed: "Impossible de restaurer la session. Actualisez la liste puis réessayez.",
    permanentDeleteFailed: "Impossible de supprimer définitivement la session. Actualisez la liste puis réessayez."
  },
  es: {
    recentlyDeleted: "Eliminados",
    refreshRecentlyDeleted: "Actualizar sesiones eliminadas",
    recentlyDeletedRetention: "Las sesiones movidas aquí se eliminan definitivamente después de 7 días.",
    sessionFile: "Sesión",
    deletedAt: "Eliminada",
    deletesAfter: "Eliminación definitiva",
    noRecentlyDeleted: "No hay sesiones eliminadas recientemente",
    noDeletedSessionSelected: "No hay ninguna sesión eliminada seleccionada",
    restoreSession: "Restaurar",
    deletePermanently: "Eliminar definitivamente",
    permanentDeleteTitle: "¿Eliminar definitivamente esta sesión?",
    permanentDeleteMessage: "{file} se eliminará definitivamente. Esta acción no se puede deshacer.",
    moveToRecentlyDeletedTitle: "¿Mover esta sesión a Eliminado recientemente?",
    moveToRecentlyDeletedMessage: "{file} se quitará de las sesiones guardadas y podrá restaurarse durante 7 días.",
    moveToRecentlyDeleted: "Mover",
    movedToRecentlyDeleted: "Movida a Eliminado recientemente: {file}",
    restoredDeletedSession: "Sesión restaurada: {file}",
    permanentlyDeletedSession: "Eliminada definitivamente: {file}",
    moveToRecentlyDeletedFailed: "No se pudo mover la sesión. Actualiza las sesiones e inténtalo de nuevo.",
    recentlyDeletedLoadFailed: "No se pudo cargar Eliminado recientemente. Vuelve a abrir TabAgain.",
    restoreDeletedFailed: "No se pudo restaurar la sesión. Actualiza la lista e inténtalo de nuevo.",
    permanentDeleteFailed: "No se pudo eliminar definitivamente. Actualiza la lista e inténtalo de nuevo."
  },
  it: {
    recentlyDeleted: "Eliminati di recente",
    refreshRecentlyDeleted: "Aggiorna le sessioni eliminate",
    recentlyDeletedRetention: "Le sessioni spostate qui vengono eliminate definitivamente dopo 7 giorni.",
    sessionFile: "Sessione",
    deletedAt: "Eliminata",
    deletesAfter: "Eliminazione definitiva",
    noRecentlyDeleted: "Nessuna sessione eliminata di recente",
    noDeletedSessionSelected: "Nessuna sessione eliminata selezionata",
    restoreSession: "Ripristina",
    deletePermanently: "Elimina definitivamente",
    permanentDeleteTitle: "Eliminare definitivamente questa sessione?",
    permanentDeleteMessage: "{file} verrà eliminata definitivamente. L’azione non può essere annullata.",
    moveToRecentlyDeletedTitle: "Spostare questa sessione in Eliminati di recente?",
    moveToRecentlyDeletedMessage: "{file} verrà rimossa dalle sessioni salvate e potrà essere ripristinata per 7 giorni.",
    moveToRecentlyDeleted: "Sposta",
    movedToRecentlyDeleted: "Spostata in Eliminati di recente: {file}",
    restoredDeletedSession: "Sessione ripristinata: {file}",
    permanentlyDeletedSession: "Eliminata definitivamente: {file}",
    moveToRecentlyDeletedFailed: "Impossibile spostare la sessione. Aggiorna le sessioni e riprova.",
    recentlyDeletedLoadFailed: "Impossibile caricare Eliminati di recente. Riapri TabAgain.",
    restoreDeletedFailed: "Impossibile ripristinare la sessione. Aggiorna l’elenco e riprova.",
    permanentDeleteFailed: "Impossibile eliminare definitivamente. Aggiorna l’elenco e riprova."
  }
};

type CoreMessageKey = keyof typeof english;
export type MessageKey = CoreMessageKey | RecentlyDeletedMessageKey | keyof GuidanceMessages;
type CoreDictionary = Record<CoreMessageKey, string>;
type Dictionary = Record<MessageKey, string>;

const zhHans: CoreDictionary = {
  subtitle: "保存并重新打开 Edge 和 Chrome 窗口与标签页。", saveWindows: "保存窗口", openSavedTabs: "打开已存标签页", settings: "设置", browser: "浏览器", automatic: "自动", edge: "Microsoft Edge", chrome: "Google Chrome", connected: "已连接", notConnected: "未连接", sessionName: "会话名称", sessionNamePlaceholder: "例如：文献阅读", refreshWindows: "刷新浏览器窗口", selectAll: "全选", selectNone: "全不选", noWindows: "尚未载入浏览器窗口，请点击刷新按钮。", window: "窗口", tabs: "个标签页", active: "活动", selectedWindows: "已选择 {count} 个", saveSelectedWindows: "保存所选窗口", session: "会话", refreshSessions: "刷新已保存会话", deleteSession: "将所选会话移到废纸篓", noSessions: "没有已保存会话", noSessionSelected: "尚未选择已保存会话。", unreadableSession: "无法读取这个已保存会话。", title: "标题", url: "URL", copyURL: "复制 URL", reloadExtensionForTabDetails: "请重新加载 TabAgain 浏览器扩展，然后刷新此列表。", selectedTabs: "已选择 {count} 个", openSelectedTabs: "打开所选标签页", openAllTabs: "打开全部标签页", noSavedTabs: "这个会话没有已保存标签页。", loading: "正在载入…", savedWindowsStatus: "已保存 {windows} 个窗口、{tabs} 个标签页。", openedTabsStatus: "已在 {windows} 个窗口中打开 {tabs} 个标签页。", moveToTrashTitle: "将这个已保存会话移到废纸篓？", moveToTrashMessage: "这会从 TabAgain 中移除 {file}，并尽可能把文件移到废纸篓。", cancel: "取消", moveToTrash: "移到废纸篓", settingsTitle: "设置", close: "关闭", language: "选择语言", followSystem: "跟随系统", browserDefaults: "浏览器", preferredBrowser: "首选浏览器", saveDefaults: "保存选项", defaultSessionNameFormat: "默认名称格式", sessionNameFormatHelp: "可使用 {browser}、{date} 和 {time}（例如 2026-0823、1145）。保存时将会话名称留空即会使用此格式，并自动添加 -01、-02 等序号。", sessionNameFormatExample: "示例：{name}", restoreDefaults: "打开选项", skipAlreadyOpen: "跳过已经打开的 URL", delay: "打开标签页的间隔", seconds: "秒", windowPlacement: "窗口位置", currentScreen: "当前屏幕", savedPositions: "保存时的窗口位置", mainDisplay: "主显示器", storage: "存储", sessionsFolder: "会话", logsFolder: "日志", temporaryFolder: "临时文件", extensionFolder: "浏览器扩展", reveal: "打开文件夹", clearTemporary: "清除临时会话", integration: "浏览器扩展", integrationHelp: "在 Edge 或 Chrome 中打开扩展管理页，开启开发人员模式，选择“加载解压缩的扩展”，然后选择此文件夹。", revealExtension: "打开扩展文件夹", extensionLanguageNote: "浏览器扩展会跟随浏览器的界面语言，可能与 TabAgain 中选择的语言不同。", permissions: "扩展权限", permissionsText: "扩展使用标签页、本地消息和显示器信息权限来保存并重新打开浏览器窗口。TabAgain 不会请求访问网页正文、Cookie、密码或浏览器配置文件。", privacy: "隐私与安全", privacyFiles: "会话文件可能包含敏感 URL、查询参数、页面标题或本地文件路径，请将其视为私人文件。", privacyBoundary: "TabAgain 不会保存 Cookie、密码、令牌、localStorage、sessionStorage、浏览历史、表单内容、浏览器配置文件数据库或身份验证状态。", privacyChecks: "TabAgain 不能绕过 Cloudflare、验证码、MFA、SSO、VPN、代理或网站风险检查。", github: "GitHub", checkUpdates: "检查更新", unknown: "未知", malformed: "无法读取", extensionRequired: "请先在 {browser} 中连接 TabAgain 扩展。", extensionConnected: "TabAgain 扩展已连接。", trashSuccess: "已将会话移到废纸篓：{file}", temporaryCleared: "已清除临时会话。", chooseTabs: "请先选择一个或多个标签页。", chooseWindows: "请先选择一个或多个窗口。", saveInProgress: "正在保存所选窗口…", openInProgress: "正在打开已存标签页…"
};

const zhHant: CoreDictionary = {
  ...zhHans,
  subtitle: "儲存並重新開啟 Edge 和 Chrome 視窗與分頁。", saveWindows: "儲存視窗", openSavedTabs: "開啟已儲存分頁", settings: "設定", automatic: "自動", connected: "已連線", notConnected: "未連線", sessionName: "工作階段名稱", sessionNamePlaceholder: "例如：文獻閱讀", refreshWindows: "重新整理瀏覽器視窗", selectAll: "全選", selectNone: "全部取消", noWindows: "尚未載入瀏覽器視窗，請按一下重新整理按鈕。", window: "視窗", tabs: "個分頁", active: "使用中", selectedWindows: "已選取 {count} 個", saveSelectedWindows: "儲存所選視窗", session: "工作階段", refreshSessions: "重新整理已儲存工作階段", deleteSession: "將所選工作階段移到垃圾桶", noSessions: "沒有已儲存工作階段", noSessionSelected: "尚未選取已儲存工作階段。", unreadableSession: "無法讀取這個已儲存工作階段。", title: "標題", copyURL: "複製 URL", reloadExtensionForTabDetails: "請重新載入 TabAgain 瀏覽器擴充功能，然後重新整理此列表。", selectedTabs: "已選取 {count} 個", openSelectedTabs: "開啟所選分頁", openAllTabs: "開啟全部分頁", noSavedTabs: "這個工作階段沒有已儲存分頁。", loading: "正在載入…", savedWindowsStatus: "已儲存 {windows} 個視窗、{tabs} 個分頁。", openedTabsStatus: "已在 {windows} 個視窗中開啟 {tabs} 個分頁。", moveToTrashTitle: "將這個已儲存工作階段移到垃圾桶？", moveToTrashMessage: "這會從 TabAgain 移除 {file}，並盡可能把檔案移到垃圾桶。", cancel: "取消", moveToTrash: "移到垃圾桶", settingsTitle: "設定", close: "關閉", language: "選擇語言", followSystem: "跟隨系統", preferredBrowser: "偏好瀏覽器", saveDefaults: "儲存選項", defaultSessionNameFormat: "預設名稱格式", sessionNameFormatHelp: "可使用 {browser}、{date} 和 {time}（例如 2026-0823、1145）。儲存時將工作階段名稱留空即會使用此格式，並自動加入 -01、-02 等序號。", sessionNameFormatExample: "範例：{name}", restoreDefaults: "開啟選項", skipAlreadyOpen: "略過已開啟的 URL", delay: "開啟分頁的間隔", seconds: "秒", windowPlacement: "視窗位置", currentScreen: "目前螢幕", savedPositions: "儲存時的視窗位置", mainDisplay: "主顯示器", storage: "儲存空間", sessionsFolder: "工作階段", logsFolder: "記錄", temporaryFolder: "暫存檔案", extensionFolder: "瀏覽器擴充功能", reveal: "開啟資料夾", clearTemporary: "清除暫存工作階段", integration: "瀏覽器擴充功能", integrationHelp: "在 Edge 或 Chrome 中開啟擴充功能管理頁，啟用開發人員模式，選擇「載入未封裝項目」，然後選取此資料夾。", revealExtension: "開啟擴充功能資料夾", extensionLanguageNote: "瀏覽器擴充功能會跟隨瀏覽器的介面語言，可能與 TabAgain 中選擇的語言不同。", permissions: "擴充功能權限", permissionsText: "擴充功能會使用分頁、原生訊息和顯示器資訊權限來儲存並重新開啟瀏覽器視窗。TabAgain 不會要求存取網頁內容、Cookie、密碼或瀏覽器設定檔。", privacy: "隱私權與安全性", privacyFiles: "工作階段檔案可能包含敏感 URL、查詢參數、頁面標題或本機檔案路徑，請視為私人檔案。", privacyBoundary: "TabAgain 不會儲存 Cookie、密碼、權杖、localStorage、sessionStorage、瀏覽記錄、表單內容、瀏覽器設定檔資料庫或驗證狀態。", privacyChecks: "TabAgain 無法略過 Cloudflare、驗證碼、MFA、SSO、VPN、Proxy 或網站風險檢查。", checkUpdates: "檢查更新", unknown: "未知", malformed: "無法讀取", extensionRequired: "請先在 {browser} 中連線 TabAgain 擴充功能。", extensionConnected: "TabAgain 擴充功能已連線。", trashSuccess: "已將工作階段移到垃圾桶：{file}", temporaryCleared: "已清除暫存工作階段。", chooseTabs: "請先選取一個或多個分頁。", chooseWindows: "請先選取一個或多個視窗。", saveInProgress: "正在儲存所選視窗…", openInProgress: "正在開啟已儲存分頁…"
};

const ja: CoreDictionary = {
  ...english, subtitle: "Edge と Chrome のウインドウとタブを保存して再度開きます。", saveWindows: "ウインドウを保存", openSavedTabs: "保存済みタブを開く", settings: "設定", browser: "ブラウザ", automatic: "自動", connected: "接続済み", notConnected: "未接続", sessionName: "セッション名", sessionNamePlaceholder: "例：文献調査", refreshWindows: "ブラウザウインドウを更新", selectAll: "すべて選択", selectNone: "選択解除", noWindows: "ブラウザウインドウが読み込まれていません。更新ボタンを押してください。", window: "ウインドウ", tabs: "タブ", active: "アクティブ", selectedWindows: "{count} 件選択", saveSelectedWindows: "選択したウインドウを保存", session: "セッション", refreshSessions: "保存済みセッションを更新", deleteSession: "選択したセッションをゴミ箱へ移動", noSessions: "保存済みセッションはありません", noSessionSelected: "保存済みセッションが選択されていません。", unreadableSession: "このセッションを読み取れません。", title: "タイトル", copyURL: "URL をコピー", reloadExtensionForTabDetails: "TabAgain ブラウザ拡張機能を再読み込みしてから、この一覧を更新してください。", selectedTabs: "{count} 件選択", openSelectedTabs: "選択したタブを開く", openAllTabs: "すべてのタブを開く", noSavedTabs: "このセッションに保存済みタブはありません。", loading: "読み込み中…", savedWindowsStatus: "{windows} 個のウインドウと {tabs} 個のタブを保存しました。", openedTabsStatus: "{windows} 個のウインドウで {tabs} 個のタブを開きました。", moveToTrashTitle: "このセッションをゴミ箱に移動しますか？", moveToTrashMessage: "{file} を TabAgain から削除し、可能な場合はゴミ箱へ移動します。", cancel: "キャンセル", moveToTrash: "ゴミ箱へ移動", settingsTitle: "設定", close: "閉じる", language: "言語を選択", followSystem: "システム設定に従う", preferredBrowser: "優先ブラウザ", saveDefaults: "保存オプション", defaultSessionNameFormat: "既定の名前形式", sessionNameFormatHelp: "{browser}、{date}、{time} を使用できます（例：2026-0823、1145）。保存時にセッション名を空欄にするとこの形式が使われ、-01、-02 などの連番が自動で追加されます。", sessionNameFormatExample: "例：{name}", restoreDefaults: "開く設定", skipAlreadyOpen: "開いている URL をスキップ", delay: "タブを開く間隔", seconds: "秒", windowPlacement: "ウインドウの配置", currentScreen: "現在の画面", savedPositions: "保存した位置", mainDisplay: "メインディスプレイ", storage: "ストレージ", sessionsFolder: "セッション", logsFolder: "ログ", temporaryFolder: "一時ファイル", extensionFolder: "ブラウザ拡張機能", reveal: "フォルダを開く", clearTemporary: "一時セッションを消去", integration: "ブラウザ拡張機能", integrationHelp: "Edge または Chrome の拡張機能ページでデベロッパーモードを有効にし、「パッケージ化されていない拡張機能を読み込む」からこのフォルダを選択します。", revealExtension: "拡張機能フォルダを開く", extensionLanguageNote: "拡張機能の言語はブラウザの表示言語に従うため、TabAgain で選択した言語と異なる場合があります。", permissions: "拡張機能の権限", permissionsText: "この拡張機能は、タブ、ネイティブメッセージング、ディスプレイ情報の権限を使用して、ブラウザのウインドウを保存し、再度開きます。TabAgain は、ページ本文、Cookie、パスワード、ブラウザプロファイルへのアクセスを要求しません。", privacy: "プライバシーと安全性", privacyFiles: "セッションファイルには機密性のある URL、検索パラメータ、ページタイトル、ローカルパスが含まれる場合があります。非公開として扱ってください。", privacyBoundary: "TabAgain は Cookie、パスワード、トークン、localStorage、sessionStorage、履歴、フォーム内容、ブラウザプロファイルデータベース、認証状態を保存しません。", privacyChecks: "TabAgain は Cloudflare、CAPTCHA、MFA、SSO、VPN、プロキシ、サイトのリスクチェックを回避できません。", checkUpdates: "アップデートを確認", unknown: "不明", malformed: "読み取り不可", extensionRequired: "続行する前に {browser} で TabAgain 拡張機能を接続してください。", extensionConnected: "TabAgain 拡張機能が接続されています。", trashSuccess: "セッションをゴミ箱へ移動しました：{file}", temporaryCleared: "一時セッションを消去しました。", chooseTabs: "先にタブを選択してください。", chooseWindows: "先にウインドウを選択してください。", saveInProgress: "選択したウインドウを保存中…", openInProgress: "保存済みタブを開いています…"
};

const ko: CoreDictionary = {
  ...english, subtitle: "Edge와 Chrome 창 및 탭을 저장하고 다시 엽니다.", saveWindows: "창 저장", openSavedTabs: "저장된 탭 열기", settings: "설정", browser: "브라우저", automatic: "자동", connected: "연결됨", notConnected: "연결되지 않음", sessionName: "세션 이름", sessionNamePlaceholder: "예: 문헌 조사", refreshWindows: "브라우저 창 새로 고침", selectAll: "모두 선택", selectNone: "선택 해제", noWindows: "브라우저 창을 불러오지 않았습니다. 새로 고침 버튼을 누르세요.", window: "창", tabs: "개 탭", active: "활성", selectedWindows: "{count}개 선택", saveSelectedWindows: "선택한 창 저장", session: "세션", refreshSessions: "저장된 세션 새로 고침", deleteSession: "선택한 세션을 휴지통으로 이동", noSessions: "저장된 세션 없음", noSessionSelected: "저장된 세션을 선택하지 않았습니다.", unreadableSession: "이 세션을 읽을 수 없습니다.", title: "제목", copyURL: "URL 복사", reloadExtensionForTabDetails: "TabAgain 브라우저 확장 프로그램을 다시 로드한 후 이 목록을 새로 고치세요.", selectedTabs: "{count}개 선택", openSelectedTabs: "선택한 탭 열기", openAllTabs: "모든 탭 열기", noSavedTabs: "이 세션에는 저장된 탭이 없습니다.", loading: "불러오는 중…", savedWindowsStatus: "창 {windows}개와 탭 {tabs}개를 저장했습니다.", openedTabsStatus: "창 {windows}개에서 탭 {tabs}개를 열었습니다.", moveToTrashTitle: "이 세션을 휴지통으로 이동할까요?", moveToTrashMessage: "TabAgain에서 {file}을 제거하고 가능하면 휴지통으로 이동합니다.", cancel: "취소", moveToTrash: "휴지통으로 이동", settingsTitle: "설정", close: "닫기", language: "언어 선택", followSystem: "시스템 설정 따르기", preferredBrowser: "기본 브라우저", saveDefaults: "저장 옵션", defaultSessionNameFormat: "기본 이름 형식", sessionNameFormatHelp: "{browser}, {date}, {time}을 사용할 수 있습니다(예: 2026-0823, 1145). 저장할 때 세션 이름을 비워 두면 이 형식을 사용하며 -01, -02 등의 번호가 자동으로 추가됩니다.", sessionNameFormatExample: "예: {name}", restoreDefaults: "열기 옵션", skipAlreadyOpen: "이미 열린 URL 건너뛰기", delay: "탭 열기 간격", seconds: "초", windowPlacement: "창 위치", currentScreen: "현재 화면", savedPositions: "저장된 창 위치", mainDisplay: "주 디스플레이", storage: "저장 공간", sessionsFolder: "세션", logsFolder: "로그", temporaryFolder: "임시 파일", extensionFolder: "브라우저 확장 프로그램", reveal: "폴더 열기", clearTemporary: "임시 세션 지우기", integration: "브라우저 확장 프로그램", integrationHelp: "Edge 또는 Chrome의 확장 프로그램 페이지에서 개발자 모드를 켜고 '압축해제된 확장 프로그램을 로드합니다'를 선택한 다음 이 폴더를 지정하세요.", revealExtension: "확장 프로그램 폴더 열기", extensionLanguageNote: "확장 프로그램 언어는 브라우저의 인터페이스 언어를 따르므로 TabAgain에서 선택한 언어와 다를 수 있습니다.", permissions: "확장 프로그램 권한", permissionsText: "확장 프로그램은 탭, 네이티브 메시징 및 디스플레이 정보 권한을 사용하여 브라우저 창을 저장하고 다시 엽니다. TabAgain은 페이지 본문, 쿠키, 비밀번호 또는 브라우저 프로필에 대한 접근 권한을 요청하지 않습니다.", privacy: "개인정보 및 안전", privacyFiles: "세션 파일에는 민감한 URL, 쿼리 매개변수, 페이지 제목 또는 로컬 파일 경로가 포함될 수 있습니다. 비공개로 취급하세요.", privacyBoundary: "TabAgain은 쿠키, 비밀번호, 토큰, localStorage, sessionStorage, 방문 기록, 양식 내용, 브라우저 프로필 데이터베이스 또는 인증 상태를 저장하지 않습니다.", privacyChecks: "TabAgain은 Cloudflare, CAPTCHA, MFA, SSO, VPN, 프록시 또는 사이트 위험 검사를 우회할 수 없습니다.", checkUpdates: "업데이트 확인", unknown: "알 수 없음", malformed: "읽을 수 없음", extensionRequired: "계속하기 전에 {browser}에서 TabAgain 확장 프로그램을 연결하세요.", extensionConnected: "TabAgain 확장 프로그램이 연결되었습니다.", trashSuccess: "세션을 휴지통으로 이동했습니다: {file}", temporaryCleared: "임시 세션을 지웠습니다.", chooseTabs: "먼저 탭을 하나 이상 선택하세요.", chooseWindows: "먼저 창을 하나 이상 선택하세요.", saveInProgress: "선택한 창을 저장하는 중…", openInProgress: "저장된 탭을 여는 중…"
};

const fr: CoreDictionary = {
  ...english, subtitle: "Enregistrez et rouvrez les fenêtres et onglets Edge et Chrome.", saveWindows: "Enregistrer", openSavedTabs: "Onglets enregistrés", settings: "Réglages", browser: "Navigateur", automatic: "Automatique", connected: "Connecté", notConnected: "Non connecté", sessionName: "Nom de la session", sessionNamePlaceholder: "p. ex. revue de littérature", refreshWindows: "Actualiser les fenêtres du navigateur", selectAll: "Tout sélectionner", selectNone: "Tout désélectionner", noWindows: "Aucune fenêtre chargée. Cliquez sur le bouton d’actualisation.", window: "Fenêtre", tabs: "onglets", active: "Actif", selectedWindows: "{count} sélectionnée(s)", saveSelectedWindows: "Enregistrer les fenêtres sélectionnées", session: "Session", refreshSessions: "Actualiser les sessions enregistrées", deleteSession: "Déplacer la session sélectionnée vers la Corbeille", noSessions: "Aucune session enregistrée", noSessionSelected: "Aucune session enregistrée sélectionnée.", unreadableSession: "Cette session est illisible.", title: "Titre", copyURL: "Copier l’URL", reloadExtensionForTabDetails: "Rechargez l’extension TabAgain du navigateur, puis actualisez cette liste.", selectedTabs: "{count} sélectionné(s)", openSelectedTabs: "Ouvrir les onglets sélectionnés", openAllTabs: "Ouvrir tous les onglets", noSavedTabs: "Cette session ne contient aucun onglet.", loading: "Chargement…", savedWindowsStatus: "{windows} fenêtre(s) et {tabs} onglet(s) enregistrés.", openedTabsStatus: "{tabs} onglet(s) ouverts dans {windows} fenêtre(s).", moveToTrashTitle: "Placer cette session dans la Corbeille ?", moveToTrashMessage: "{file} sera retiré de TabAgain et placé dans la Corbeille si possible.", cancel: "Annuler", moveToTrash: "Placer dans la Corbeille", settingsTitle: "Réglages", close: "Fermer", language: "Choisir la langue", followSystem: "Suivre le système", preferredBrowser: "Navigateur préféré", saveDefaults: "Options d’enregistrement", defaultSessionNameFormat: "Format de nom par défaut", sessionNameFormatHelp: "Utilisez {browser}, {date} et {time} (par exemple 2026-0823 et 1145). Laissez le nom vide pour utiliser ce format ; les numéros -01, -02, etc. sont ajoutés automatiquement.", sessionNameFormatExample: "Exemple : {name}", restoreDefaults: "Options d’ouverture", skipAlreadyOpen: "Ignorer les URL déjà ouvertes", delay: "Délai entre les onglets", seconds: "s", windowPlacement: "Position des fenêtres", currentScreen: "Écran actuel", savedPositions: "Positions enregistrées", mainDisplay: "Écran principal", storage: "Stockage", sessionsFolder: "Sessions", logsFolder: "Journaux", temporaryFolder: "Fichiers temporaires", extensionFolder: "Extension du navigateur", reveal: "Ouvrir le dossier", clearTemporary: "Effacer les sessions temporaires", integration: "Extension du navigateur", integrationHelp: "Dans Edge ou Chrome, ouvrez la page Extensions, activez le mode développeur, choisissez « Charger l’extension non empaquetée », puis sélectionnez ce dossier.", revealExtension: "Ouvrir le dossier de l’extension", extensionLanguageNote: "La langue de l’extension suit celle de l’interface du navigateur et peut différer de celle choisie dans TabAgain.", permissions: "Accès de l’extension", permissionsText: "L’extension utilise les autorisations relatives aux onglets, à la messagerie native et aux écrans pour enregistrer et rouvrir les fenêtres du navigateur. TabAgain ne demande pas l’accès au contenu des pages, aux cookies, aux mots de passe ni aux profils du navigateur.", privacy: "Confidentialité et sécurité", privacyFiles: "Les fichiers de session peuvent contenir des URL, paramètres de requête, titres de pages ou chemins locaux sensibles. Gardez-les privés.", privacyBoundary: "TabAgain n’enregistre ni cookies, mots de passe, jetons, localStorage, sessionStorage, historique, formulaires, bases de profils du navigateur ou état d’authentification.", privacyChecks: "TabAgain ne peut contourner Cloudflare, CAPTCHA, MFA, SSO, VPN, proxy ou contrôles de risque des sites.", checkUpdates: "Rechercher les mises à jour", unknown: "Inconnu", malformed: "Illisible", extensionRequired: "Connectez l’extension TabAgain dans {browser} avant de continuer.", extensionConnected: "L’extension TabAgain est connectée.", trashSuccess: "Session placée dans la Corbeille : {file}", temporaryCleared: "Sessions temporaires effacées.", chooseTabs: "Sélectionnez d’abord un ou plusieurs onglets.", chooseWindows: "Sélectionnez d’abord une ou plusieurs fenêtres.", saveInProgress: "Enregistrement des fenêtres…", openInProgress: "Ouverture des onglets…"
};

const es: CoreDictionary = {
  ...english, subtitle: "Guarda y vuelve a abrir ventanas y pestañas de Edge y Chrome.", saveWindows: "Guardar", openSavedTabs: "Pestañas guardadas", settings: "Ajustes", browser: "Navegador", automatic: "Automático", connected: "Conectado", notConnected: "Sin conexión", sessionName: "Nombre de sesión", sessionNamePlaceholder: "p. ej., revisión bibliográfica", refreshWindows: "Actualizar ventanas del navegador", selectAll: "Seleccionar todo", selectNone: "Anular selección", noWindows: "No hay ventanas cargadas. Pulsa el botón de actualizar.", window: "Ventana", tabs: "pestañas", active: "Activa", selectedWindows: "{count} seleccionada(s)", saveSelectedWindows: "Guardar ventanas seleccionadas", session: "Sesión", refreshSessions: "Actualizar sesiones guardadas", deleteSession: "Mover la sesión seleccionada a la Papelera", noSessions: "No hay sesiones guardadas", noSessionSelected: "No hay ninguna sesión seleccionada.", unreadableSession: "No se puede leer esta sesión.", title: "Título", copyURL: "Copiar URL", reloadExtensionForTabDetails: "Vuelve a cargar la extensión TabAgain del navegador y actualiza esta lista.", selectedTabs: "{count} seleccionada(s)", openSelectedTabs: "Abrir pestañas seleccionadas", openAllTabs: "Abrir todas las pestañas", noSavedTabs: "Esta sesión no contiene pestañas.", loading: "Cargando…", savedWindowsStatus: "Se guardaron {windows} ventana(s) y {tabs} pestaña(s).", openedTabsStatus: "Se abrieron {tabs} pestaña(s) en {windows} ventana(s).", moveToTrashTitle: "¿Mover esta sesión a la Papelera?", moveToTrashMessage: "Se eliminará {file} de TabAgain y se moverá a la Papelera cuando sea posible.", cancel: "Cancelar", moveToTrash: "Mover a la Papelera", settingsTitle: "Ajustes", close: "Cerrar", language: "Elegir idioma", followSystem: "Seguir el sistema", preferredBrowser: "Navegador preferido", saveDefaults: "Opciones de guardado", defaultSessionNameFormat: "Formato de nombre predeterminado", sessionNameFormatHelp: "Usa {browser}, {date} y {time} (por ejemplo, 2026-0823 y 1145). Deja vacío el nombre para usar este formato; los números -01, -02, etc. se añaden automáticamente.", sessionNameFormatExample: "Ejemplo: {name}", restoreDefaults: "Opciones de apertura", skipAlreadyOpen: "Omitir URL ya abiertas", delay: "Intervalo entre pestañas", seconds: "s", windowPlacement: "Posición de ventanas", currentScreen: "Pantalla actual", savedPositions: "Posiciones guardadas", mainDisplay: "Pantalla principal", storage: "Almacenamiento", sessionsFolder: "Sesiones", logsFolder: "Registros", temporaryFolder: "Temporales", extensionFolder: "Extensión del navegador", reveal: "Abrir carpeta", clearTemporary: "Borrar sesiones temporales", integration: "Extensión del navegador", integrationHelp: "En Edge o Chrome, abre Extensiones, activa el modo de desarrollador, elige «Cargar descomprimida» y selecciona esta carpeta.", revealExtension: "Abrir carpeta de la extensión", extensionLanguageNote: "El idioma de la extensión sigue el idioma de la interfaz del navegador y puede ser distinto del elegido en TabAgain.", permissions: "Permisos de la extensión", permissionsText: "La extensión usa permisos de pestañas, mensajería nativa e información de pantallas para guardar y volver a abrir ventanas del navegador. TabAgain no solicita acceso al contenido de las páginas, las cookies, las contraseñas ni los perfiles del navegador.", privacy: "Privacidad y seguridad", privacyFiles: "Los archivos de sesión pueden contener URL, parámetros, títulos o rutas locales sensibles. Trátalos como privados.", privacyBoundary: "TabAgain no guarda cookies, contraseñas, tokens, localStorage, sessionStorage, historial, formularios, bases de perfiles del navegador ni estado de autenticación.", privacyChecks: "TabAgain no puede eludir Cloudflare, CAPTCHA, MFA, SSO, VPN, proxy ni controles de riesgo del sitio.", checkUpdates: "Buscar actualizaciones", unknown: "Desconocido", malformed: "Ilegible", extensionRequired: "Conecta la extensión TabAgain en {browser} antes de continuar.", extensionConnected: "La extensión TabAgain está conectada.", trashSuccess: "Sesión movida a la Papelera: {file}", temporaryCleared: "Sesiones temporales borradas.", chooseTabs: "Selecciona primero una o más pestañas.", chooseWindows: "Selecciona primero una o más ventanas.", saveInProgress: "Guardando ventanas…", openInProgress: "Abriendo pestañas…"
};

const it: CoreDictionary = {
  ...english, subtitle: "Salva e riapri finestre e schede di Edge e Chrome.", saveWindows: "Salva finestre", openSavedTabs: "Apri schede salvate", settings: "Impostazioni", browser: "Browser", automatic: "Automatico", connected: "Connesso", notConnected: "Non connesso", sessionName: "Nome sessione", sessionNamePlaceholder: "es. revisione bibliografica", refreshWindows: "Aggiorna finestre del browser", selectAll: "Seleziona tutto", selectNone: "Deseleziona tutto", noWindows: "Nessuna finestra caricata. Premi il pulsante Aggiorna.", window: "Finestra", tabs: "schede", active: "Attiva", selectedWindows: "{count} selezionata/e", saveSelectedWindows: "Salva finestre selezionate", session: "Sessione", refreshSessions: "Aggiorna sessioni salvate", deleteSession: "Sposta la sessione selezionata nel Cestino", noSessions: "Nessuna sessione salvata", noSessionSelected: "Nessuna sessione selezionata.", unreadableSession: "Impossibile leggere questa sessione.", title: "Titolo", copyURL: "Copia URL", reloadExtensionForTabDetails: "Ricarica l’estensione TabAgain del browser, quindi aggiorna questo elenco.", selectedTabs: "{count} selezionata/e", openSelectedTabs: "Apri schede selezionate", openAllTabs: "Apri tutte le schede", noSavedTabs: "Questa sessione non contiene schede.", loading: "Caricamento…", savedWindowsStatus: "Salvate {windows} finestra/e e {tabs} scheda/e.", openedTabsStatus: "Aperte {tabs} scheda/e in {windows} finestra/e.", moveToTrashTitle: "Spostare questa sessione nel Cestino?", moveToTrashMessage: "{file} verrà rimossa da TabAgain e spostata nel Cestino quando possibile.", cancel: "Annulla", moveToTrash: "Sposta nel Cestino", settingsTitle: "Impostazioni", close: "Chiudi", language: "Scegli lingua", followSystem: "Segui il sistema", preferredBrowser: "Browser preferito", saveDefaults: "Opzioni di salvataggio", defaultSessionNameFormat: "Formato nome predefinito", sessionNameFormatHelp: "Usa {browser}, {date} e {time} (ad esempio 2026-0823 e 1145). Lascia vuoto il nome per usare questo formato; i numeri -01, -02 e successivi vengono aggiunti automaticamente.", sessionNameFormatExample: "Esempio: {name}", restoreDefaults: "Opzioni di apertura", skipAlreadyOpen: "Salta URL già aperti", delay: "Intervallo tra le schede", seconds: "s", windowPlacement: "Posizione finestre", currentScreen: "Schermo attuale", savedPositions: "Posizioni salvate", mainDisplay: "Schermo principale", storage: "Archiviazione", sessionsFolder: "Sessioni", logsFolder: "Log", temporaryFolder: "File temporanei", extensionFolder: "Estensione browser", reveal: "Apri cartella", clearTemporary: "Cancella sessioni temporanee", integration: "Estensione browser", integrationHelp: "In Edge o Chrome apri la pagina Estensioni, attiva la modalità sviluppatore, scegli «Carica estensione non pacchettizzata» e seleziona questa cartella.", revealExtension: "Apri cartella estensione", extensionLanguageNote: "La lingua dell’estensione segue la lingua dell’interfaccia del browser e può essere diversa da quella scelta in TabAgain.", permissions: "Permessi estensione", permissionsText: "L’estensione usa le autorizzazioni per schede, messaggistica nativa e informazioni sugli schermi per salvare e riaprire le finestre del browser. TabAgain non richiede accesso ai contenuti delle pagine, ai cookie, alle password o ai profili del browser.", privacy: "Privacy e sicurezza", privacyFiles: "I file di sessione possono contenere URL, parametri, titoli o percorsi locali sensibili. Trattali come privati.", privacyBoundary: "TabAgain non salva cookie, password, token, localStorage, sessionStorage, cronologia, moduli, database dei profili browser o stato di autenticazione.", privacyChecks: "TabAgain non può aggirare Cloudflare, CAPTCHA, MFA, SSO, VPN, proxy o controlli di rischio dei siti.", checkUpdates: "Controlla aggiornamenti", unknown: "Sconosciuto", malformed: "Illeggibile", extensionRequired: "Connetti l’estensione TabAgain in {browser} prima di continuare.", extensionConnected: "L’estensione TabAgain è connessa.", trashSuccess: "Sessione spostata nel Cestino: {file}", temporaryCleared: "Sessioni temporanee cancellate.", chooseTabs: "Seleziona prima una o più schede.", chooseWindows: "Seleziona prima una o più finestre.", saveInProgress: "Salvataggio finestre…", openInProgress: "Apertura schede…"
};

const dictionaries: Record<Exclude<AppLanguage, "system">, Dictionary> = {
  en: { ...english, ...recentlyDeletedMessages.en, ...guidance.en },
  "zh-Hans": { ...zhHans, ...recentlyDeletedMessages["zh-Hans"], ...guidance["zh-Hans"] },
  "zh-Hant": { ...zhHant, ...recentlyDeletedMessages["zh-Hant"], ...guidance["zh-Hant"] },
  ja: { ...ja, ...recentlyDeletedMessages.ja, ...guidance.ja },
  ko: { ...ko, ...recentlyDeletedMessages.ko, ...guidance.ko },
  fr: { ...fr, ...recentlyDeletedMessages.fr, ...guidance.fr },
  es: { ...es, ...recentlyDeletedMessages.es, ...guidance.es },
  it: { ...it, ...recentlyDeletedMessages.it, ...guidance.it }
};

export const languageOptions: Array<{ value: AppLanguage; label: string }> = [
  { value: "system", label: "System" }, { value: "en", label: "English" },
  { value: "zh-Hans", label: "简体中文" }, { value: "zh-Hant", label: "繁體中文" },
  { value: "ja", label: "日本語" }, { value: "ko", label: "한국어" },
  { value: "fr", label: "Français" }, { value: "es", label: "Español" },
  { value: "it", label: "Italiano" }
];

export function resolvedLanguage(
  language: AppLanguage,
  systemLocale = navigator.language
): Exclude<AppLanguage, "system"> {
  if (language !== "system") return language;
  const locale = systemLocale.toLowerCase();
  if (locale.startsWith("zh-hant") || locale.includes("tw") || locale.includes("hk")) return "zh-Hant";
  if (locale.startsWith("zh")) return "zh-Hans";
  if (locale.startsWith("ja")) return "ja";
  if (locale.startsWith("ko")) return "ko";
  if (locale.startsWith("fr")) return "fr";
  if (locale.startsWith("es")) return "es";
  if (locale.startsWith("it")) return "it";
  return "en";
}

export function documentLanguage(language: AppLanguage, systemLocale: string): string {
  return language === "system" ? systemLocale : language;
}

export function translator(
  language: AppLanguage,
  systemLocale = navigator.language
): (key: MessageKey, values?: Record<string, string | number>) => string {
  const dictionary = dictionaries[resolvedLanguage(language, systemLocale)];
  return (key, values = {}) => Object.entries(values).reduce(
    (text, [name, value]) => text.replaceAll(`{${name}}`, String(value)),
    dictionary[key]
  );
}
