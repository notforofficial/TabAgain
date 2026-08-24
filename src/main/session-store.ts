import {
  lstat, mkdir, readFile, readdir, rename, rm, stat, unlink, utimes, writeFile
} from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { basename, dirname, extname, join, resolve, sep } from "node:path";
import {
  createSavedSession,
  localTimestamp,
  metadataFromSession,
  parseSavedSession
} from "../shared/session";
import { nextGeneratedSessionName, safeSessionName } from "../shared/session-name";
import type {
  CaptureResult,
  DeletedSessionListItem,
  HostEnvironment,
  SavedSession,
  SessionListItem
} from "../shared/types";

export const recentlyDeletedRetentionMilliseconds = 7 * 24 * 60 * 60 * 1_000;

export class SessionStore {
  constructor(
    readonly sessionsDirectory: string,
    readonly temporarySessionsDirectory: string,
    readonly recentlyDeletedDirectory: string
  ) {}

  async prepare(now = new Date()): Promise<void> {
    await Promise.all([
      mkdir(this.sessionsDirectory, { recursive: true, mode: 0o700 }),
      mkdir(this.temporarySessionsDirectory, { recursive: true, mode: 0o700 }),
      mkdir(this.recentlyDeletedDirectory, { recursive: true, mode: 0o700 })
    ]);
    await this.purgeExpiredDeletedSessions(now);
  }

  async list(): Promise<SessionListItem[]> {
    await this.prepare();
    const entries = await readdir(this.sessionsDirectory, { withFileTypes: true });
    const items = await Promise.all(entries
      .filter((entry) => entry.isFile() && extname(entry.name).toLowerCase() === ".json")
      .map(async (entry): Promise<SessionListItem> => {
        const filePath = join(this.sessionsDirectory, entry.name);
        const fileStat = await stat(filePath);
        try {
          const session = await this.read(entry.name);
          return {
            id: entry.name,
            fileName: entry.name,
            modifiedAt: fileStat.mtime.toISOString(),
            metadata: metadataFromSession(session)
          };
        } catch (error) {
          return {
            id: entry.name,
            fileName: entry.name,
            modifiedAt: fileStat.mtime.toISOString(),
            error: errorMessage(error)
          };
        }
      }));
    return items.sort((first, second) => second.modifiedAt.localeCompare(first.modifiedAt));
  }

  async read(sessionId: string): Promise<SavedSession> {
    const filePath = await this.validSessionPath(sessionId);
    const value: unknown = JSON.parse(await readFile(filePath, "utf8"));
    return parseSavedSession(value);
  }

  async listDeleted(now = new Date()): Promise<DeletedSessionListItem[]> {
    await this.prepare(now);
    const entries = await readdir(this.recentlyDeletedDirectory, { withFileTypes: true });
    const items = await Promise.all(entries
      .filter((entry) => entry.isFile() && extname(entry.name).toLowerCase() === ".json")
      .map(async (entry): Promise<DeletedSessionListItem> => {
        const filePath = join(this.recentlyDeletedDirectory, entry.name);
        const fileStat = await stat(filePath);
        const deletedAt = localTimestamp(fileStat.mtime);
        const expiresAt = localTimestamp(new Date(
          fileStat.mtimeMs + recentlyDeletedRetentionMilliseconds
        ));
        try {
          const session = await readSavedSession(filePath);
          return {
            id: entry.name,
            fileName: entry.name,
            modifiedAt: deletedAt,
            deletedAt,
            expiresAt,
            metadata: metadataFromSession(session)
          };
        } catch (error) {
          return {
            id: entry.name,
            fileName: entry.name,
            modifiedAt: deletedAt,
            deletedAt,
            expiresAt,
            error: errorMessage(error)
          };
        }
      }));
    return items.sort((first, second) => second.deletedAt.localeCompare(first.deletedAt));
  }

  async save(
    capture: CaptureResult,
    sessionName: string,
    host?: HostEnvironment,
    options: { generatedName?: boolean } = {}
  ): Promise<SessionListItem> {
    await this.prepare();
    const session = createSavedSession(capture, undefined, host);
    const safeName = safeSessionName(sessionName);
    const fileName = options.generatedName === true
      ? `${nextGeneratedSessionName(safeName, await readdir(this.sessionsDirectory))}.json`
      : `${safeName}-${fileTimestamp()}-${randomUUID().slice(0, 6)}.json`;
    const filePath = join(this.sessionsDirectory, fileName);
    await atomicJSONWrite(filePath, session);
    const fileStat = await stat(filePath);
    return {
      id: fileName,
      fileName,
      modifiedAt: fileStat.mtime.toISOString(),
      metadata: metadataFromSession(session)
    };
  }

  async validSessionPath(sessionId: string): Promise<string> {
    if (basename(sessionId) !== sessionId || extname(sessionId).toLowerCase() !== ".json") {
      throw new Error("Only JSON files directly inside the sessions folder are allowed.");
    }
    const root = resolve(this.sessionsDirectory);
    const filePath = resolve(root, sessionId);
    if (!filePath.startsWith(`${root}${sep}`)) {
      throw new Error("The selected session is outside the sessions folder.");
    }
    const fileInfo = await lstat(filePath);
    if (!fileInfo.isFile() || fileInfo.isSymbolicLink()) {
      throw new Error("The selected session must be a regular JSON file.");
    }
    return filePath;
  }

  async moveToRecentlyDeleted(sessionId: string, now = new Date()): Promise<void> {
    await this.prepare(now);
    const sourcePath = await this.validSessionPath(sessionId);
    const destinationName = await uniqueJSONFileName(
      this.recentlyDeletedDirectory,
      sessionId,
      "deleted"
    );
    const destinationPath = join(this.recentlyDeletedDirectory, destinationName);
    await rename(sourcePath, destinationPath);
    await utimes(destinationPath, now, now);
  }

  async restoreDeleted(sessionId: string, now = new Date()): Promise<SessionListItem> {
    await this.prepare(now);
    const sourcePath = await this.validDeletedSessionPath(sessionId);
    const session = await readSavedSession(sourcePath);
    const destinationName = await uniqueJSONFileName(
      this.sessionsDirectory,
      sessionId,
      "restored"
    );
    const destinationPath = join(this.sessionsDirectory, destinationName);
    await rename(sourcePath, destinationPath);
    const fileStat = await stat(destinationPath);
    return {
      id: destinationName,
      fileName: destinationName,
      modifiedAt: fileStat.mtime.toISOString(),
      metadata: metadataFromSession(session)
    };
  }

  async permanentlyDelete(sessionId: string): Promise<void> {
    await this.prepare();
    const filePath = await this.validDeletedSessionPath(sessionId);
    await unlink(filePath);
  }

  async validDeletedSessionPath(sessionId: string): Promise<string> {
    return validManagedJSONPath(
      this.recentlyDeletedDirectory,
      sessionId,
      "recently deleted"
    );
  }

  async purgeExpiredDeletedSessions(now = new Date()): Promise<number> {
    await mkdir(this.recentlyDeletedDirectory, { recursive: true, mode: 0o700 });
    const cutoff = now.getTime() - recentlyDeletedRetentionMilliseconds;
    const entries = await readdir(this.recentlyDeletedDirectory, { withFileTypes: true });
    let removed = 0;
    for (const entry of entries) {
      if (!entry.isFile() || extname(entry.name).toLowerCase() !== ".json") continue;
      const filePath = join(this.recentlyDeletedDirectory, entry.name);
      const fileInfo = await lstat(filePath);
      if (!fileInfo.isFile() || fileInfo.isSymbolicLink() || fileInfo.mtimeMs > cutoff) continue;
      await unlink(filePath);
      removed += 1;
    }
    return removed;
  }

  async clearTemporarySessions(): Promise<void> {
    await mkdir(this.temporarySessionsDirectory, { recursive: true, mode: 0o700 });
    const entries = await readdir(this.temporarySessionsDirectory, { withFileTypes: true });
    await Promise.all(entries.map((entry) => rm(join(this.temporarySessionsDirectory, entry.name), {
      recursive: true,
      force: true
    })));
  }
}

async function readSavedSession(filePath: string): Promise<SavedSession> {
  const value: unknown = JSON.parse(await readFile(filePath, "utf8"));
  return parseSavedSession(value);
}

async function validManagedJSONPath(
  directory: string,
  sessionId: string,
  label: string
): Promise<string> {
  if (basename(sessionId) !== sessionId || extname(sessionId).toLowerCase() !== ".json") {
    throw new Error(`Only JSON files directly inside the ${label} folder are allowed.`);
  }
  const root = resolve(directory);
  const filePath = resolve(root, sessionId);
  if (!filePath.startsWith(`${root}${sep}`)) {
    throw new Error(`The selected session is outside the ${label} folder.`);
  }
  const fileInfo = await lstat(filePath);
  if (!fileInfo.isFile() || fileInfo.isSymbolicLink()) {
    throw new Error("The selected session must be a regular JSON file.");
  }
  return filePath;
}

async function uniqueJSONFileName(
  directory: string,
  preferredName: string,
  suffix: "deleted" | "restored"
): Promise<string> {
  const existing = new Set(await readdir(directory));
  if (!existing.has(preferredName)) return preferredName;
  const stem = preferredName.slice(0, -extname(preferredName).length);
  for (let sequence = 1; sequence <= 9_999; sequence += 1) {
    const candidate = `${stem}-${suffix}-${String(sequence).padStart(2, "0")}.json`;
    if (!existing.has(candidate)) return candidate;
  }
  throw new Error("Could not create a unique session file name.");
}

async function atomicJSONWrite(filePath: string, value: unknown): Promise<void> {
  await mkdir(dirname(filePath), { recursive: true, mode: 0o700 });
  const temporaryPath = `${filePath}.${process.pid}.tmp`;
  await writeFile(temporaryPath, `${JSON.stringify(value, null, 2)}\n`, { mode: 0o600 });
  await rename(temporaryPath, filePath);
}

function fileTimestamp(date = new Date()): string {
  const pad = (number: number): string => String(number).padStart(2, "0");
  return [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate())
  ].join("") + `-${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
