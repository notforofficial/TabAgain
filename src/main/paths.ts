import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import type { AppPaths } from "../shared/types";

export function applicationSupportRoot(platform = process.platform): string {
  if (platform === "darwin") {
    return join(homedir(), "Library", "Application Support", "TabAgain");
  }
  if (platform === "win32") {
    return join(process.env.APPDATA ?? join(homedir(), "AppData", "Roaming"), "TabAgain");
  }
  return join(process.env.XDG_CONFIG_HOME ?? join(homedir(), ".config"), "TabAgain");
}

export function appPaths(root = applicationSupportRoot()): AppPaths {
  return {
    applicationSupport: root,
    sessions: join(root, "sessions"),
    recentlyDeleted: join(root, "recently-deleted"),
    logs: join(root, "logs"),
    temporarySessions: join(root, "temporary-sessions"),
    extension: join(root, "extension")
  };
}

export function bridgeEndpoint(platform = process.platform): string {
  if (platform === "win32") return String.raw`\\.\pipe\tabagain-browser-bridge`;
  return join(tmpdir(), `tabagain-browser-bridge-${process.getuid?.() ?? "user"}.sock`);
}
