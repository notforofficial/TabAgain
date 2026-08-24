import { createConnection } from "node:net";
import { developmentExtensionId } from "../shared/protocol";

const maximumMessageBytes = 4 * 1024 * 1024;

export function nativeHostOrigin(argv = process.argv): string | undefined {
  return argv.find((argument) => /^chrome-extension:\/\/[a-p]{32}\/$/.test(argument));
}

export function isNativeHostLaunch(argv = process.argv): boolean {
  return nativeHostOrigin(argv) !== undefined;
}

export function runNativeMessagingHost(endpoint: string): void {
  const origin = nativeHostOrigin();
  if (origin !== `chrome-extension://${developmentExtensionId}/`) {
    process.stderr.write("TabAgain refused an unknown extension origin.\n");
    process.exitCode = 1;
    return;
  }

  const socket = createConnection(endpoint);
  let nativeBuffer = Buffer.alloc(0);
  let socketBuffer = "";

  process.stdin.pause();
  socket.setEncoding("utf8");
  socket.once("connect", () => process.stdin.resume());
  socket.once("error", () => {
    process.stderr.write("Open TabAgain before connecting the browser extension.\n");
    process.exit(1);
  });
  socket.on("close", () => process.exit(0));

  process.stdin.on("data", (chunk: Buffer) => {
    nativeBuffer = Buffer.concat([nativeBuffer, chunk]);
    while (nativeBuffer.length >= 4) {
      const length = nativeBuffer.readUInt32LE(0);
      if (length > maximumMessageBytes) {
        process.stderr.write("Native message exceeded the size limit.\n");
        process.exit(1);
      }
      if (nativeBuffer.length < length + 4) return;
      const payload = nativeBuffer.subarray(4, length + 4);
      nativeBuffer = nativeBuffer.subarray(length + 4);
      try {
        JSON.parse(payload.toString("utf8"));
        socket.write(`${payload.toString("utf8")}\n`);
      } catch {
        process.stderr.write("Native message was not valid JSON.\n");
        process.exit(1);
      }
    }
  });
  process.stdin.on("end", () => socket.end());
  process.stdin.on("error", () => socket.destroy());

  socket.on("data", (chunk: string) => {
    socketBuffer += chunk;
    if (Buffer.byteLength(socketBuffer) > maximumMessageBytes) {
      process.stderr.write("Desktop response exceeded the size limit.\n");
      process.exit(1);
    }
    let newlineIndex = socketBuffer.indexOf("\n");
    while (newlineIndex >= 0) {
      const line = socketBuffer.slice(0, newlineIndex);
      socketBuffer = socketBuffer.slice(newlineIndex + 1);
      newlineIndex = socketBuffer.indexOf("\n");
      if (!line.trim()) continue;
      writeNativeMessage(line);
    }
  });
}

function writeNativeMessage(json: string): void {
  const payload = Buffer.from(json, "utf8");
  const header = Buffer.alloc(4);
  header.writeUInt32LE(payload.length, 0);
  process.stdout.write(Buffer.concat([header, payload]));
}
