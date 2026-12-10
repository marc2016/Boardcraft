// Retakes the pictures of the app that the README and the product website show.
// Run it with `npm run screenshots` after the look of the app has changed.
//
// It serves the built app and opens it in Chromium. The server's answer is
// mocked with what a build from source reports, so no backend is needed.

import { mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

import { chromium } from '@playwright/test'
import { preview } from 'vite'

const readme = fileURLToPath(
  new URL('../../docs/screenshots/', import.meta.url),
)
const website = fileURLToPath(new URL('../../website/assets/', import.meta.url))

const wide = { width: 1280, height: 800 }
const phone = { width: 390, height: 780 }

const shots = [
  { file: `${readme}start.png`, viewport: wide, path: '/' },
  { file: `${readme}settings-glass.png`, viewport: wide, path: '/settings' },
  {
    file: `${readme}settings-plain.png`,
    viewport: wide,
    path: '/settings',
    glass: false,
  },
  { file: `${readme}phone-start.png`, viewport: phone, path: '/' },
  {
    file: `${readme}phone-navigation.png`,
    viewport: phone,
    path: '/settings',
    navigation: true,
  },
  {
    file: `${website}app-settings-wide.png`,
    viewport: { width: 1200, height: 720 },
    path: '/settings',
  },
  {
    file: `${website}app-settings-phone.png`,
    viewport: { width: 390, height: 720 },
    path: '/settings',
    glass: false,
  },
]

const server = await preview({
  preview: { port: 4174, strictPort: true },
  logLevel: 'silent',
})
const browser = await chromium.launch()

try {
  await mkdir(readme, { recursive: true })
  for (const shot of shots) {
    const context = await browser.newContext({
      baseURL: 'http://localhost:4174',
      viewport: shot.viewport,
      deviceScaleFactor: 2,
      // Nothing is caught halfway through an animation.
      reducedMotion: 'reduce',
    })
    const page = await context.newPage()
    await page.route('**/api/info', (route) =>
      route.fulfill({
        json: { name: 'Boardcraft', version: '0.0.0-dev', commit: 'unknown' },
      }),
    )
    await page.goto(shot.path)
    await page.evaluate(() => document.fonts.ready)
    if (shot.glass === false) {
      await page.goto('/settings')
      await page.getByRole('switch', { name: 'Glass look' }).click()
      await page.goto(shot.path)
    }
    if (shot.path === '/') {
      await page.getByText('Connected').waitFor()
    }
    if (shot.navigation) {
      await page.getByRole('button', { name: 'Open navigation' }).click()
      await page.getByRole('dialog').waitFor()
    }
    await page.screenshot({ path: shot.file })
    await context.close()
    console.log(`wrote ${shot.file}`)
  }
} finally {
  await browser.close()
  await server.close()
}
