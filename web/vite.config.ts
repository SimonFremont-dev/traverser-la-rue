import react from "@vitejs/plugin-react";
import { defaultExclude, defineConfig } from "vitest/config";

// The Go API serves the built files from web/static: `/` returns
// web/static/index.html and `/static/*` the assets (see internal/api/handlers.go).
// In dev (docker-compose.dev.yml), the Vite dev server proxies /api to the
// Go backend container so the frontend can call the API directly.
const apiProxyTarget =
  (import.meta.env?.VITE_API_PROXY as string | undefined) ??
  "http://localhost:8080";

export default defineConfig({
  base: "/static/",
  plugins: [react()],
  server: {
    proxy: {
      "/api": {
        target: apiProxyTarget,
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: "static",
    emptyOutDir: true,
  },
  test: {
    environment: "jsdom",
    // e2e/ specs run under Playwright, not Vitest
    exclude: [...defaultExclude, "e2e/**"],
    coverage: {
      provider: "v8",
      reporter: ["text", "html", "lcov"],
      reportsDirectory: "coverage",
      include: ["src/**/*.{ts,tsx}"],
      exclude: ["src/**/*.test.{ts,tsx}"],
    },
  },
});
