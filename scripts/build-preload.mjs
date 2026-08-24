import { build } from "esbuild";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

await build({
  entryPoints: [resolve(root, "src/preload/preload.ts")],
  outfile: resolve(root, "dist/preload/preload.js"),
  bundle: true,
  format: "cjs",
  platform: "node",
  target: "es2022",
  external: ["electron"],
  legalComments: "none"
});
