import { EventEmitter } from "node:events";
import { chmod, unlink } from "node:fs/promises";
import { createServer, type Server, type Socket } from "node:net";
import { randomUUID } from "node:crypto";
import {
  isBrowserHello,
  isBrowserResponse,
  type BrowserMethod,
  type BrowserRequest
} from "../shared/protocol";
import type { BrowserConnectionStatus, BrowserDescriptor, BrowserKind } from "../shared/types";

const normalRequestTimeoutMilliseconds = 30_000;
const restoreRequestTimeoutMilliseconds = 60 * 60 * 1_000;
const maximumMessageBytes = 4 * 1024 * 1024;

interface BrowserConnection {
  descriptor: BrowserDescriptor;
  socket: Socket;
  pendingIds: Set<string>;
}

interface PendingRequest {
  browser: BrowserKind;
  resolve: (value: unknown) => void;
  reject: (error: Error) => void;
  timeout: ReturnType<typeof setTimeout>;
}

export class BrowserBridge extends EventEmitter {
  private server: Server | undefined;
  private readonly connections = new Map<BrowserKind, BrowserConnection>();
  private readonly pending = new Map<string, PendingRequest>();

  constructor(private readonly endpoint: string) {
    super();
  }

  async start(): Promise<void> {
    if (this.server) return;
    if (process.platform !== "win32") {
      await unlink(this.endpoint).catch((error: NodeJS.ErrnoException) => {
        if (error.code !== "ENOENT") throw error;
      });
    }

    this.server = createServer((socket) => this.accept(socket));
    await new Promise<void>((resolve, reject) => {
      this.server!.once("error", reject);
      this.server!.listen(this.endpoint, () => {
        this.server!.off("error", reject);
        resolve();
      });
    });
    if (process.platform !== "win32") await chmod(this.endpoint, 0o600);
  }

  status(): BrowserConnectionStatus {
    const edge = this.connections.get("edge")?.descriptor;
    const chrome = this.connections.get("chrome")?.descriptor;
    return {
      ...(edge ? { edge } : {}),
      ...(chrome ? { chrome } : {})
    };
  }

  isConnected(browser: BrowserKind): boolean {
    return this.connections.has(browser);
  }

  async request<T>(browser: BrowserKind, method: BrowserMethod, params?: unknown): Promise<T> {
    const connection = this.connections.get(browser);
    if (!connection) {
      throw new Error(
        `${browser === "edge" ? "Microsoft Edge" : "Google Chrome"} is not connected. `
        + "Install and enable the TabAgain browser extension, then try again."
      );
    }

    const id = randomUUID();
    const request: BrowserRequest = {
      id,
      method,
      ...(params === undefined ? {} : { params })
    };
    const promise = new Promise<T>((resolve, reject) => {
      const timeout = setTimeout(() => {
        this.pending.delete(id);
        connection.pendingIds.delete(id);
        reject(new Error(`The browser did not respond to ${method} in time.`));
      }, method === "restoreSession"
        ? restoreRequestTimeoutMilliseconds
        : normalRequestTimeoutMilliseconds);
      this.pending.set(id, {
        browser,
        resolve: resolve as (value: unknown) => void,
        reject,
        timeout
      });
      connection.pendingIds.add(id);
    });
    connection.socket.write(`${JSON.stringify(request)}\n`);
    return promise;
  }

  async stop(): Promise<void> {
    for (const connection of this.connections.values()) connection.socket.destroy();
    this.connections.clear();
    for (const pending of this.pending.values()) {
      clearTimeout(pending.timeout);
      pending.reject(new Error("TabAgain is closing."));
    }
    this.pending.clear();
    if (this.server) {
      await new Promise<void>((resolve) => this.server!.close(() => resolve()));
      this.server = undefined;
    }
    if (process.platform !== "win32") await unlink(this.endpoint).catch(() => undefined);
  }

  private accept(socket: Socket): void {
    socket.setEncoding("utf8");
    let buffer = "";
    let connection: BrowserConnection | undefined;

    socket.on("data", (chunk: string) => {
      buffer += chunk;
      if (Buffer.byteLength(buffer) > maximumMessageBytes) {
        socket.destroy(new Error("Browser bridge message exceeded the size limit."));
        return;
      }
      let newlineIndex = buffer.indexOf("\n");
      while (newlineIndex >= 0) {
        const line = buffer.slice(0, newlineIndex);
        buffer = buffer.slice(newlineIndex + 1);
        newlineIndex = buffer.indexOf("\n");
        if (!line.trim()) continue;
        try {
          const message: unknown = JSON.parse(line);
          if (isBrowserHello(message)) {
            connection = this.setConnection(message.browser, socket);
          } else if (isBrowserResponse(message)) {
            this.resolveResponse(message.id, message.ok, message.result, message.error);
          }
        } catch {
          socket.destroy(new Error("Browser bridge received invalid JSON."));
          return;
        }
      }
    });

    socket.on("close", () => {
      if (!connection) return;
      if (this.connections.get(connection.descriptor.kind)?.socket === socket) {
        this.connections.delete(connection.descriptor.kind);
        this.rejectConnectionRequests(connection, "The browser extension disconnected.");
        this.emit("connections-changed", this.status());
      }
    });
  }

  private setConnection(descriptor: BrowserDescriptor, socket: Socket): BrowserConnection {
    const previous = this.connections.get(descriptor.kind);
    if (previous && previous.socket !== socket) previous.socket.destroy();
    const connection = { descriptor, socket, pendingIds: new Set<string>() };
    this.connections.set(descriptor.kind, connection);
    this.emit("connections-changed", this.status());
    return connection;
  }

  private resolveResponse(
    id: string,
    ok: boolean,
    result: unknown,
    error?: string
  ): void {
    const pending = this.pending.get(id);
    if (!pending) return;
    clearTimeout(pending.timeout);
    this.pending.delete(id);
    this.connections.get(pending.browser)?.pendingIds.delete(id);
    if (ok) pending.resolve(result);
    else pending.reject(new Error(error || "The browser extension reported an unknown error."));
  }

  private rejectConnectionRequests(connection: BrowserConnection, reason: string): void {
    for (const id of connection.pendingIds) {
      const pending = this.pending.get(id);
      if (!pending) continue;
      clearTimeout(pending.timeout);
      pending.reject(new Error(reason));
      this.pending.delete(id);
    }
    connection.pendingIds.clear();
  }
}
