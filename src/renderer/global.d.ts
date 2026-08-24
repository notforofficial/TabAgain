import type { TabAgainDesktopAPI } from "../shared/desktop-api";

declare global {
  interface Window {
    tabAgain: TabAgainDesktopAPI;
  }
}

export {};
