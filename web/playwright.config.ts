import { defineConfig, devices } from "@playwright/test";

/**
 * E2E against the production build (`vite preview`, port 4173). The API is mocked per test with `page.route`,
 * so no backend, no model and no network are needed. Browsers: `npx playwright install chromium`.
 */
const PORT = 4173;
const BASE_URL = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "./e2e",
  outputDir: "test-results",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  workers: Number(process.env.PLAYWRIGHT_WORKERS ?? 3),
  retries: 0,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : [["list"]],
  use: {
    baseURL: BASE_URL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    // CI uses the Google Chrome already on the runner image, so no browser download per run (test-speed #10).
    // Locally, the Chromium from `make e2e-browsers`.
    channel: process.env.CI ? "chrome" : undefined,
  },
  webServer: {
    command: "npm run build && npm run preview",
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    stdout: "ignore",
    stderr: "pipe",
  },
  projects: [
    {
      name: "desktop",
      testIgnore: [/mobile\.spec\.ts/, /audit\//],
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } },
    },
    {
      name: "mobile",
      testMatch: /mobile\.spec\.ts/,
      use: { ...devices["Desktop Chrome"], viewport: { width: 390, height: 844 } },
    },
    {
      // Not in `make e2e`: screenshots of every screen for the frontend audit (`make audit-shots`).
      name: "audit",
      testMatch: /audit\/capture\.spec\.ts/,
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 900 } },
    },
  ],
});
