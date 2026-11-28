import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// The Go API serves the built files from web/static: `/` returns
// web/static/index.html and `/static/*` the assets (see internal/api/handlers.go).
export default defineConfig({
  base: "/static/",
  plugins: [react()],
  build: {
    outDir: "static",
    emptyOutDir: true,
  },
  test: {
    environment: "jsdom",
  },
});
