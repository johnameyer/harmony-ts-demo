import { defineConfig, devices } from '@playwright/test';

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  testDir: './e2e',
  // solving and playback take a few seconds each, more in slower browsers
  timeout: 60_000,
  fullyParallel: true,
  // Fail the build on CI if test.only is accidentally left in
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 2 : 0,
  workers: process.env['CI'] ? 1 : undefined,
  reporter: 'html',
  use: {
    baseURL: process.env['PLAYWRIGHT_TEST_BASE_URL'] ?? 'http://localhost:4200',
    trace: 'on-first-retry',
  },
  projects: [
    // (the tests silence audio themselves, see e2e/fixtures.ts)
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    {
      // Safari has no requestIdleCallback, so this also covers the idle fallback
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },
  ],
});
