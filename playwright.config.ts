// Browser tests - Runs test/browser against the real build in Chromium, with Flashwright.
//
// Flashwright is Playwright's runner with a faster browser layer, installed under the
// @playwright/test name. Run with bun run test:browser. Each run builds and serves the page on
// its own port, never vp preview's, so it always tests what's in src.
import { defineConfig, devices } from '@playwright/test';

const port = 4180;

export default defineConfig({
  testDir: 'test/browser',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  use: { ...devices['Desktop Chrome'], baseURL: `http://localhost:${port}` },
  webServer: {
    command: `bunx vp build && bunx vp preview --port ${port} --strictPort`,
    url: `http://localhost:${port}`,
  },
});
