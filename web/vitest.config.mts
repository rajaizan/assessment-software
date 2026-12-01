import { tmpdir } from "node:os";
import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  // Keep the test cache outside the project so `next dev` (Turbopack) does not see it change.
  cacheDir: path.join(tmpdir(), "assessment-web-vitest"),
  resolve: {
    tsconfigPaths: true,
    // "server-only" throws outside the React server build; tests run server code directly.
    alias: { "server-only": path.resolve(import.meta.dirname, "node_modules/server-only/empty.js") },
  },
  test: {
    environment: "node",
  },
});
