import type { AppLanguage } from "../shared/types";

export interface MenuLabels {
  settings: string;
  edit: string;
  window: string;
  help: string;
  checkUpdates: string;
  github: string;
}

const labels: Record<Exclude<AppLanguage, "system">, MenuLabels> = {
  en: {
    settings: "Settings…",
    edit: "Edit",
    window: "Window",
    help: "Help",
    checkUpdates: "Check for Updates",
    github: "TabAgain on GitHub"
  },
  "zh-Hans": {
    settings: "设置…",
    edit: "编辑",
    window: "窗口",
    help: "帮助",
    checkUpdates: "检查更新",
    github: "TabAgain 的 GitHub 页面"
  },
  "zh-Hant": {
    settings: "設定…",
    edit: "編輯",
    window: "視窗",
    help: "說明",
    checkUpdates: "檢查更新",
    github: "TabAgain 的 GitHub 頁面"
  },
  ja: {
    settings: "設定…",
    edit: "編集",
    window: "ウインドウ",
    help: "ヘルプ",
    checkUpdates: "アップデートを確認",
    github: "GitHub で TabAgain を表示"
  },
  ko: {
    settings: "설정…",
    edit: "편집",
    window: "윈도우",
    help: "도움말",
    checkUpdates: "업데이트 확인",
    github: "GitHub에서 TabAgain 보기"
  },
  fr: {
    settings: "Réglages…",
    edit: "Édition",
    window: "Fenêtre",
    help: "Aide",
    checkUpdates: "Rechercher les mises à jour",
    github: "TabAgain sur GitHub"
  },
  es: {
    settings: "Ajustes…",
    edit: "Edición",
    window: "Ventana",
    help: "Ayuda",
    checkUpdates: "Buscar actualizaciones",
    github: "TabAgain en GitHub"
  },
  it: {
    settings: "Impostazioni…",
    edit: "Modifica",
    window: "Finestra",
    help: "Aiuto",
    checkUpdates: "Controlla aggiornamenti",
    github: "TabAgain su GitHub"
  }
};

export function applicationMenuLabels(
  language: AppLanguage,
  systemLocale: string
): MenuLabels {
  return labels[resolveLanguage(language, systemLocale)];
}

function resolveLanguage(
  language: AppLanguage,
  systemLocale: string
): Exclude<AppLanguage, "system"> {
  if (language !== "system") return language;
  const locale = systemLocale.toLowerCase();
  if (locale.startsWith("zh-hant") || locale.includes("tw") || locale.includes("hk")) {
    return "zh-Hant";
  }
  if (locale.startsWith("zh")) return "zh-Hans";
  if (locale.startsWith("ja")) return "ja";
  if (locale.startsWith("ko")) return "ko";
  if (locale.startsWith("fr")) return "fr";
  if (locale.startsWith("es")) return "es";
  if (locale.startsWith("it")) return "it";
  return "en";
}
