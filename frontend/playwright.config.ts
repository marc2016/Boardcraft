import { defineConfig, devices } from '@playwright/test'

/**
 * End-to-end tests: the built app in a real browser. They cover what the unit
 * tests in jsdom cannot see: styles, motion, contrast, layout and networking.
 * The server's answers are mocked in `e2e/fixtures.ts`, so no backend is needed.
 */
const port = 4173

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: {
    baseURL: `http://localhost:${port}`,
    trace: process.env.CI ? 'on-first-retry' : 'off',
  },
  projects: [
    {
      name: 'chromium',
      testIgnore: '**/*.touch.spec.ts',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1440, height: 900 },
      },
    },
    // The same desktop tests in Firefox and Safari's engine, WebKit (#3).
    ...(
      [
        ['firefox', 'Desktop Firefox'],
        ['webkit', 'Desktop Safari'],
      ] as const
    ).map(([name, device]) => ({
      name,
      testIgnore: '**/*.touch.spec.ts',
      // Headless WebKit on a busy runner now and then stops running animations
      // for a while, so that a wait for them runs out: one more try there.
      retries: process.env.CI ? (name === 'webkit' ? 2 : 1) : 0,
      // One device pixel per CSS pixel, as in Chromium, so that the tests that
      // read colours from screenshots look at the same spot.
      use: {
        ...devices[device],
        viewport: { width: 1440, height: 900 },
        deviceScaleFactor: 1,
      },
    })),
    // Phones and tablets with touch, upright and turned. They run the touch
    // specs only; Firefox and WebKit have no DevTools input for touch and pens.
    ...(
      [
        ['phone', 'Pixel 7'],
        ['phone-landscape', 'Pixel 7 landscape'],
        ['tablet', 'Galaxy Tab S4'],
        ['tablet-landscape', 'Galaxy Tab S4 landscape'],
      ] as const
    ).map(([name, device]) => ({
      name,
      testMatch: '**/*.touch.spec.ts',
      use: { ...devices[device] },
    })),
  ],
  webServer: {
    command: `npm run build && npm run preview -- --port ${port} --strictPort`,
    url: `http://localhost:${port}`,
    reuseExistingServer: !process.env.CI,
    // A release build of the version the mocked server reports, so that the web
    // app looks for updates as in production and sees no difference to the server.
    env: {
      BOARDCRAFT_VERSION: '1.2.3',
      BOARDCRAFT_COMMIT: 'abcdef1234567890',
    },
    timeout: 120_000,
  },
})
