/// <reference types="vitest/config" />
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// The API runs on 8771 here (another project of this machine uses 8010). Same paths in dev and production:
// Caddy proxies /api and /health there, so the app never needs CORS.
const API = process.env.API_URL ?? "http://localhost:8771";
const PROXY = {
  "/health": { target: API, changeOrigin: true },
  "/api": { target: API, changeOrigin: true },
};

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5173, proxy: PROXY },
  preview: { proxy: PROXY },
  build: {
    rollupOptions: {
      output: {
        // Function form: Vite 8 (rolldown) does not accept the object form.
        manualChunks(id: string) {
          if (
            /node_modules\/(react|react-dom|scheduler|@tanstack\/react-router|@tanstack\/react-query)\//.test(
              id,
            )
          )
            return "react";
          return undefined;
        },
      },
    },
  },
  test: {
    environment: "jsdom",
    pool: "threads",
    globals: false,
    setupFiles: ["./tests/setup.ts"],
    include: ["tests/**/*.test.{ts,tsx}"],
    css: false,
    testTimeout: 20_000,
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}"],
      exclude: ["src/api/types.ts", "src/main.tsx", "src/**/*.d.ts"],
      reporter: ["text-summary", "html"],
      // Floors, not targets: a change that arrives without tests lowers a number below its floor and fails.
      thresholds: { lines: 60, statements: 60, functions: 60, branches: 60 },
    },
  },
});
