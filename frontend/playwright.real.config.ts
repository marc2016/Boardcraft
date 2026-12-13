import { defineConfig, devices } from '@playwright/test'

/**
 * Browser tests against the real server (#5): the web app, the server and a
 * database run as the containers that are shipped, and nothing is mocked.
 * `scripts/smoke-test.sh --browser` starts them and runs these tests;
 * BOARDCRAFT_REAL_URL names a running instance otherwise. The tests register
 * accounts of their own, so they need an instance that may be written to.
 */
export default defineConfig({
  testDir: './e2e-real',
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  timeout: 60_000,
  use: {
    baseURL: process.env.BOARDCRAFT_REAL_URL ?? 'http://127.0.0.1:18080',
    trace: process.env.CI ? 'retain-on-failure' : 'off',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1440, height: 900 },
      },
    },
  ],
})
