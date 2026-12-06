import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// The Go API serves the built files from web/static: `/` returns
// web/static/index.html and `/static/*` the assets (see internal/api/handlers.go).
// In dev (docker-compose.dev.yml), the Vite dev server proxies /api to the
// Go backend container so the frontend can call the API directly.
const apiProxyTarget =
  process.env.VITE_API_PROXY ?? "http://localhost:8080";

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
  },
});
