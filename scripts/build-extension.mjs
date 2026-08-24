import { build } from "esbuild";
import { cp, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const output = resolve(root, "dist/extension");

await mkdir(output, { recursive: true });
await build({
  entryPoints: [resolve(root, "extension/src/background.ts")],
  outfile: resolve(output, "service-worker.js"),
  bundle: true,
  format: "iife",
  platform: "browser",
  target: "chrome120",
  sourcemap: true,
  legalComments: "none"
});
await Promise.all([
  cp(resolve(root, "extension/manifest.json"), resolve(output, "manifest.json")),
  cp(resolve(root, "extension/_locales"), resolve(output, "_locales"), { recursive: true }),
  cp(resolve(root, "extension/icons"), resolve(output, "icons"), { recursive: true })
]);
