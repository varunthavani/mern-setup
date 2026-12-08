import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end tests against the production build (`npm run build` first).
 *   npm run test:e2e                 every browser
 *   npx playwright test --project=chrome
 * Chrome and Edge use the installed browsers; Firefox and WebKit (Safari's
 * engine) come from `npx playwright install firefox webkit`.
 *
 * WebKit runs at 1x pixel density: Playwright's Windows WebKit build has no
 * GPU compositing and renders the 3D kankotri opening at ~1 fps at 2-3x,
 * which real Safari (GPU-composited) does not.
 */
const WEBKIT_1X = { deviceScaleFactor: 1 };
const PORT = 4300;

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 90_000,
  expect: { timeout: 15_000 },
  fullyParallel: true,
  workers: 3,
  retries: 1,
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
  },
  webServer: {
    command: `npx vite preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: true,
  },
  projects: [
    { name: "chrome", use: { ...devices["Desktop Chrome"], channel: "chrome" } },
    { name: "edge", use: { ...devices["Desktop Edge"], channel: "msedge" } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"], ...WEBKIT_1X } },
    { name: "mobile-chrome", use: { ...devices["Pixel 7"], channel: "chrome" } },
    { name: "mobile-safari", use: { ...devices["iPhone 14"], ...WEBKIT_1X } },
  ],
});
