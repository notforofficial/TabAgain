import { build } from "esbuild";
import { execFile } from "node:child_process";
import { copyFile, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const outputDirectory = resolve(root, "dist/native-host");
const bundledHost = resolve(outputDirectory, "native-host.cjs");

await build({
  entryPoints: [resolve(root, "src/main/native-host-entry.ts")],
  outfile: bundledHost,
  bundle: true,
  format: "cjs",
  platform: "node",
  target: "node20",
  legalComments: "none"
});

if (process.platform === "win32") {
  await buildWindowsExecutable();
}

async function buildWindowsExecutable() {
  const require = createRequire(import.meta.url);
  const { inject } = require("postject");
  const executable = resolve(outputDirectory, "tabagain-native-host.exe");
  const seaConfig = resolve(outputDirectory, "sea-config.json");
  const seaBlob = resolve(outputDirectory, "native-host.blob");

  await mkdir(outputDirectory, { recursive: true });
  await writeFile(seaConfig, `${JSON.stringify({
    main: bundledHost,
    output: seaBlob,
    disableExperimentalSEAWarning: true,
    useSnapshot: false,
    useCodeCache: false
  }, null, 2)}\n`);

  try {
    await promisify(execFile)(process.execPath, ["--experimental-sea-config", seaConfig]);
    await copyFile(process.execPath, executable);
    await inject(executable, "NODE_SEA_BLOB", await readFile(seaBlob), {
      sentinelFuse: "NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2"
    });
  } finally {
    await Promise.all([
      rm(seaConfig, { force: true }),
      rm(seaBlob, { force: true })
    ]);
  }
}
