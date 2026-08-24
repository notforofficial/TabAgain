import { app } from "electron";
import { execFile } from "node:child_process";
import { chmod, cp, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve, win32 } from "node:path";
import { promisify } from "node:util";
import { developmentExtensionId, nativeHostName } from "../shared/protocol";
import type { AppPaths } from "../shared/types";

const execFileAsync = promisify(execFile);

export async function prepareBrowserIntegration(paths: AppPaths): Promise<void> {
  await copyBundledExtension(paths.extension);
  const executablePath = await nativeHostExecutable(paths.applicationSupport);
  const manifestPath = join(paths.applicationSupport, "native-host", `${nativeHostName}.json`);
  await mkdir(dirname(manifestPath), { recursive: true, mode: 0o700 });
  await writeFile(manifestPath, `${JSON.stringify({
    name: nativeHostName,
    description: "Local bridge between TabAgain and its Edge/Chrome extension.",
    path: executablePath,
    type: "stdio",
    allowed_origins: [`chrome-extension://${developmentExtensionId}/`]
  }, null, 2)}\n`, { mode: 0o600 });

  if (process.platform === "darwin") {
    await registerMacOSManifest(manifestPath);
  } else if (process.platform === "win32") {
    await registerWindowsManifest(manifestPath);
  }
}

async function copyBundledExtension(destination: string): Promise<void> {
  const source = app.isPackaged
    ? join(process.resourcesPath, "extension")
    : resolve(__dirname, "../extension");
  if (await extensionFilesMatch(source, destination)) return;
  await mkdir(dirname(destination), { recursive: true, mode: 0o700 });
  await mkdir(destination, { recursive: true, mode: 0o700 });
  await cp(source, destination, { recursive: true, force: true });
}

async function extensionFilesMatch(source: string, destination: string): Promise<boolean> {
  const requiredFiles = [
    "manifest.json",
    "service-worker.js",
    "icons/icon16.png",
    "icons/icon32.png",
    "icons/icon48.png",
    "icons/icon128.png",
    ...["en", "zh_CN", "zh_TW", "ja", "ko", "fr", "es", "it"]
      .map((locale) => `_locales/${locale}/messages.json`)
  ];
  try {
    const comparisons = await Promise.all(requiredFiles.map(async (fileName) => {
      const [sourceFile, destinationFile] = await Promise.all([
        readFile(join(source, fileName)),
        readFile(join(destination, fileName))
      ]);
      return sourceFile.equals(destinationFile);
    }));
    return comparisons.every(Boolean);
  } catch {
    return false;
  }
}

async function nativeHostExecutable(applicationSupport: string): Promise<string> {
  if (process.platform === "win32") {
    return app.isPackaged
      ? windowsNativeHostPath(process.resourcesPath)
      : resolve(__dirname, "../native-host/tabagain-native-host.exe");
  }
  if (process.platform !== "darwin") {
    throw new Error("Browser extension integration is supported on macOS and Windows.");
  }

  const wrapperPath = join(applicationSupport, "native-host", "tabagain-native-host");
  await mkdir(dirname(wrapperPath), { recursive: true, mode: 0o700 });
  const hostScriptPath = app.isPackaged
    ? join(process.resourcesPath, "native-host", "native-host.cjs")
    : resolve(__dirname, "../native-host/native-host.cjs");
  const script = nativeHostWrapperScript(process.execPath, hostScriptPath);
  await writeFile(wrapperPath, script, { mode: 0o700 });
  await chmod(wrapperPath, 0o700);
  return wrapperPath;
}

export function windowsNativeHostPath(resourcesPath: string): string {
  return win32.join(resourcesPath, "native-host", "tabagain-native-host.exe");
}

export function nativeHostWrapperScript(
  electronExecutable: string,
  hostScriptPath: string
): string {
  return [
    "#!/bin/sh",
    `exec /usr/bin/env ELECTRON_RUN_AS_NODE=1 ${shellQuote(electronExecutable)} ${shellQuote(hostScriptPath)} \"$@\"`,
    ""
  ].join("\n");
}

async function registerMacOSManifest(sourceManifest: string): Promise<void> {
  const home = process.env.HOME;
  if (!home) throw new Error("HOME is not available.");
  const destinations = [
    join(home, "Library", "Application Support", "Google", "Chrome", "NativeMessagingHosts"),
    join(home, "Library", "Application Support", "Microsoft Edge", "NativeMessagingHosts")
  ];
  await Promise.all(destinations.map(async (directory) => {
    await mkdir(directory, { recursive: true });
    await cp(sourceManifest, join(directory, `${nativeHostName}.json`));
  }));
}

async function registerWindowsManifest(manifestPath: string): Promise<void> {
  const registryKeys = [
    `HKCU\\Software\\Google\\Chrome\\NativeMessagingHosts\\${nativeHostName}`,
    `HKCU\\Software\\Microsoft\\Edge\\NativeMessagingHosts\\${nativeHostName}`
  ];
  for (const key of registryKeys) {
    await execFileAsync("reg.exe", ["ADD", key, "/ve", "/t", "REG_SZ", "/d", manifestPath, "/f"], {
      windowsHide: true
    });
  }
}

function shellQuote(value: string): string {
  return `'${value.replaceAll("'", `'\\''`)}'`;
}
