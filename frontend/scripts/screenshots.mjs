// Retakes the pictures of the app that the README and the product website show.
// Run it with `npm run screenshots` after the look of the app has changed.
//
// It serves the built app and opens it in Chromium. The server's answers are
// mocked: a build from source with one person signed in, so no backend is needed.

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
  {
    file: `${readme}sign-in.png`,
    viewport: wide,
    path: '/sign-in',
    anonymous: true,
  },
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

const account = {
  id: '0b6f8a0e-0000-4000-8000-000000000001',
  email: 'ada@example.com',
  name: 'Ada Lovelace',
  admin: false,
  hasPassword: true,
  oidcConnected: false,
}
const passkeys = [
  {
    id: 'cGFzc2tleQ',
    name: 'Passkey on Mac',
    createdAt: '2026-11-02T09:30:00Z',
    lastUsedAt: '2026-12-01T18:00:00Z',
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
    await page.route('**/api/session', (route) =>
      route.fulfill({
        json: {
          account: shot.anonymous ? null : account,
          registrationOpen: true,
          oidc: null,
          emailDelivery: false,
        },
      }),
    )
    await page.route('**/api/account/passkeys', (route) =>
      route.fulfill({ json: passkeys }),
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
    if (shot.path === '/settings') {
      await page.getByText(passkeys[0].name).waitFor()
    }
    if (shot.path === '/sign-in') {
      await page.getByText('0.0.0-dev').waitFor()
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
