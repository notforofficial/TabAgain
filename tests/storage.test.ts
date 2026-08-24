import { mkdtemp, readFile, readdir, rm, symlink, utimes, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  recentlyDeletedRetentionMilliseconds,
  SessionStore
} from "../src/main/session-store";
import { localTimestamp } from "../src/shared/session";
import { SettingsStore, defaultSettings } from "../src/main/settings-store";
import type { CaptureResult } from "../src/shared/types";

const temporaryRoots: string[] = [];

afterEach(async () => {
  await Promise.all(temporaryRoots.splice(0).map((root) => rm(root, { recursive: true, force: true })));
});

async function temporaryRoot(): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), "tabagain-test-"));
  temporaryRoots.push(root);
  return root;
}

async function createSymlinkWhenPermitted(target: string, path: string): Promise<boolean> {
  try {
    await symlink(target, path);
    return true;
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (process.platform === "win32" && (code === "EPERM" || code === "EACCES")) {
      return false;
    }
    throw error;
  }
}

function sessionStore(root: string): SessionStore {
  return new SessionStore(
    join(root, "sessions"),
    join(root, "temporary"),
    join(root, "recently-deleted")
  );
}

const capture: CaptureResult = {
  browser: { kind: "edge", name: "Microsoft Edge", version: "151.0" },
  windows: [{
    activeTabIndex: 1,
    tabs: [{ title: "Example", url: "https://example.com", active: true }]
  }]
};

describe("settings storage", () => {
  it("uses safe defaults for missing or malformed settings", async () => {
    const root = await temporaryRoot();
    const file = join(root, "settings.json");
    const store = new SettingsStore(file);
    expect(await store.read()).toEqual(defaultSettings);
    await writeFile(file, "not json");
    expect(await store.read()).toEqual(defaultSettings);
  });

  it("persists validated local settings", async () => {
    const root = await temporaryRoot();
    const file = join(root, "settings.json");
    const store = new SettingsStore(file);
    const settings = await store.update({
      language: "zh-Hans",
      preferredBrowser: "chrome",
      defaultSessionNameFormat: "research-{browser}-{date}",
      delaySeconds: 3,
      windowPlacement: "saved-bounds",
      skipAlreadyOpen: true
    });
    expect(settings.delaySeconds).toBe(3);
    expect(settings.defaultSessionNameFormat).toBe("research-{browser}-{date}");
    expect(JSON.parse(await readFile(file, "utf8"))).toEqual(settings);
  });

  it("falls back to the default name format when a stored format is blank", async () => {
    const root = await temporaryRoot();
    const file = join(root, "settings.json");
    const store = new SettingsStore(file);
    await writeFile(file, JSON.stringify({ defaultSessionNameFormat: "   " }));

    expect((await store.read()).defaultSessionNameFormat).toBe(defaultSettings.defaultSessionNameFormat);
  });
});

describe("session file safety", () => {
  it("does not overwrite rapid saves with the same session name", async () => {
    const root = await temporaryRoot();
    const sessions = join(root, "sessions");
    const store = sessionStore(root);

    const first = await store.save(capture, "same name");
    const second = await store.save(capture, "same name");

    expect(first.id).not.toBe(second.id);
    expect((await readdir(sessions)).filter((name) => name.endsWith(".json"))).toHaveLength(2);
  });

  it("increments generated names within the same minute", async () => {
    const root = await temporaryRoot();
    const sessions = join(root, "sessions");
    const store = sessionStore(root);

    const first = await store.save(capture, "Edge-2026-0823-1145", undefined, { generatedName: true });
    const second = await store.save(capture, "Edge-2026-0823-1145", undefined, { generatedName: true });
    const nextMinute = await store.save(capture, "Edge-2026-0823-1146", undefined, { generatedName: true });

    expect(first.fileName).toBe("Edge-2026-0823-1145-01.json");
    expect(second.fileName).toBe("Edge-2026-0823-1145-02.json");
    expect(nextMinute.fileName).toBe("Edge-2026-0823-1146-01.json");
  });

  it("refuses traversal, non-JSON files, and symbolic links", async () => {
    const root = await temporaryRoot();
    const sessions = join(root, "sessions");
    const store = sessionStore(root);
    await store.prepare();
    await writeFile(join(root, "outside.json"), "{}");
    await writeFile(join(sessions, "notes.txt"), "not a session");
    const linked = await createSymlinkWhenPermitted(
      join(root, "outside.json"),
      join(sessions, "linked.json")
    );

    await expect(store.validSessionPath("../outside.json")).rejects.toThrow(/directly inside/);
    await expect(store.validSessionPath("notes.txt")).rejects.toThrow(/Only JSON/);
    if (linked) {
      await expect(store.validSessionPath("linked.json")).rejects.toThrow(/regular JSON/);
    }
  });

  it("reports malformed session JSON as an error list item", async () => {
    const root = await temporaryRoot();
    const sessions = join(root, "sessions");
    const store = sessionStore(root);
    await store.prepare();
    await writeFile(join(sessions, "broken.json"), "{not json");
    const items = await store.list();
    expect(items).toHaveLength(1);
    expect(items[0]?.error).toBeTruthy();
  });

  it("moves sessions to Recently Deleted and restores them", async () => {
    const root = await temporaryRoot();
    const store = sessionStore(root);
    const deletedAt = new Date();
    const saved = await store.save(capture, "recoverable");

    await store.moveToRecentlyDeleted(saved.id, deletedAt);

    expect(await store.list()).toHaveLength(0);
    const deleted = await store.listDeleted(deletedAt);
    expect(deleted).toHaveLength(1);
    expect(deleted[0]?.deletedAt).toBe(localTimestamp(deletedAt));
    expect(deleted[0]?.expiresAt).toBe(localTimestamp(new Date(
      deletedAt.getTime() + recentlyDeletedRetentionMilliseconds
    )));

    const restored = await store.restoreDeleted(deleted[0]!.id, deletedAt);
    expect(restored.fileName).toBe(saved.fileName);
    expect(await store.listDeleted()).toHaveLength(0);
    expect(await store.list()).toHaveLength(1);
  });

  it("uses a safe restored suffix when the original file name already exists", async () => {
    const root = await temporaryRoot();
    const store = sessionStore(root);
    const saved = await store.save(capture, "collision");
    const original = await readFile(join(root, "sessions", saved.fileName));
    await store.moveToRecentlyDeleted(saved.id);
    await writeFile(join(root, "sessions", saved.fileName), original);

    const restored = await store.restoreDeleted(saved.id);

    expect(restored.fileName).toMatch(/-restored-01\.json$/);
    expect((await store.list()).map((item) => item.fileName)).toContain(saved.fileName);
  });

  it("leaves an unreadable deleted session in place when restore validation fails", async () => {
    const root = await temporaryRoot();
    const store = sessionStore(root);
    const now = new Date();
    await store.prepare(now);
    const brokenPath = join(root, "recently-deleted", "broken.json");
    await writeFile(brokenPath, "{not json");
    await utimes(brokenPath, now, now);

    await expect(store.restoreDeleted("broken.json", now)).rejects.toThrow();

    expect(await readdir(join(root, "recently-deleted"))).toContain("broken.json");
    expect(await store.list()).toHaveLength(0);
  });

  it("purges expired JSON sessions but keeps fresh and unrelated files", async () => {
    const root = await temporaryRoot();
    const store = sessionStore(root);
    const now = new Date();
    const expired = await store.save(capture, "expired");
    await store.moveToRecentlyDeleted(
      expired.id,
      new Date(now.getTime() - recentlyDeletedRetentionMilliseconds - 1)
    );
    const fresh = await store.save(capture, "fresh");
    await store.moveToRecentlyDeleted(fresh.id, now);
    const notePath = join(root, "recently-deleted", "keep.txt");
    await writeFile(notePath, "not a session");
    await utimes(notePath, new Date(0), new Date(0));

    const deleted = await store.listDeleted(now);

    expect(deleted.map((item) => item.fileName)).toEqual([fresh.fileName]);
    expect(await readdir(join(root, "recently-deleted"))).toContain("keep.txt");
  });

  it("permanently deletes only regular JSON files in Recently Deleted", async () => {
    const root = await temporaryRoot();
    const store = sessionStore(root);
    const saved = await store.save(capture, "permanent");
    await store.moveToRecentlyDeleted(saved.id);
    await writeFile(join(root, "outside.json"), "{}");
    await writeFile(join(root, "recently-deleted", "notes.txt"), "not a session");
    const linked = await createSymlinkWhenPermitted(
      join(root, "outside.json"),
      join(root, "recently-deleted", "linked.json")
    );

    await expect(store.validDeletedSessionPath("../outside.json")).rejects.toThrow(/directly inside/);
    await expect(store.validDeletedSessionPath("notes.txt")).rejects.toThrow(/Only JSON/);
    if (linked) {
      await expect(store.validDeletedSessionPath("linked.json")).rejects.toThrow(/regular JSON/);
    }

    await store.permanentlyDelete(saved.id);
    expect(await store.listDeleted()).toHaveLength(0);
    expect(await readFile(join(root, "outside.json"), "utf8")).toBe("{}");
  });
});
