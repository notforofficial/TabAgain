import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react()],
  base: "./",
  root: resolve(root, "src/renderer"),
  build: {
    outDir: resolve(root, "dist/renderer"),
    emptyOutDir: false,
    rollupOptions: {
      input: resolve(root, "src/renderer/index.html")
    }
  },
  server: {
    host: "127.0.0.1",
    port: 5173,
    strictPort: true
  }
});
