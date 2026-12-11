import {
  test as base,
  expect,
  type CDPSession,
  type Locator,
  type Page,
} from '@playwright/test'

export const GLASS_STORAGE_KEY = 'boardcraft.appearance.glass'

/** The token values from `src/index.css` that the tests look for. */
export const colours = {
  background: 'rgb(238, 241, 245)',
  foreground: 'rgb(17, 24, 39)',
  primary: 'rgb(47, 91, 234)',
  white: 'rgb(255, 255, 255)',
  glassSurface: 'rgba(255, 255, 255, 0.4)',
}

export const serverInfo = {
  name: 'Boardcraft',
  version: '1.2.3',
  commit: 'abcdef1234567890',
}

export const ada = {
  id: '0b6f8a0e-0000-4000-8000-000000000001',
  email: 'ada@example.com',
  name: 'Ada Lovelace',
  admin: false,
  hasPassword: true,
  oidcConnected: false,
}

type Options = {
  /** How the mocked backend answers `/api/info`. */
  server: 'connected' | 'unreachable'
  /** Who is signed in when the test starts: an ordinary person, an administrator or nobody. */
  account: 'user' | 'administrator' | 'none'
  /** An appearance choice already stored in the browser before the first visit. */
  storedGlass: 'on' | 'off' | null
}

/**
 * Puts mocked answers in the place of the backend for one page. The mock
 * remembers who is signed in, so that a test can sign in and out.
 */
export async function mockBackend(
  page: Page,
  { server = 'connected', account = 'user' }: Partial<Options> = {},
) {
  await page.route('**/api/info', (route) =>
    server === 'connected'
      ? route.fulfill({ json: serverInfo })
      : route.abort('connectionrefused'),
  )
  const person = { ...ada, admin: account === 'administrator' }
  let signedIn = account !== 'none'
  await page.route('**/api/session', (route) =>
    route.fulfill({
      json: {
        account: signedIn ? person : null,
        registrationOpen: true,
        oidc: null,
        emailDelivery: false,
      },
      headers: { 'Set-Cookie': 'XSRF-TOKEN=e2e-token; Path=/; SameSite=Lax' },
    }),
  )
  await page.route('**/api/auth/sign-in', (route) => {
    signedIn = true
    return route.fulfill({ json: { account: person } })
  })
  await page.route('**/api/auth/sign-out', (route) => {
    signedIn = false
    return route.fulfill({ status: 204 })
  })
  await page.route('**/api/account/passkeys', (route) =>
    route.fulfill({ json: [] }),
  )
}

export const test = base.extend<Options>({
  server: ['connected', { option: true }],
  storedGlass: [null, { option: true }],
  account: ['user', { option: true }],

  page: async ({ page, server, storedGlass, account }, provide) => {
    await mockBackend(page, { server, account })
    if (storedGlass) {
      // Once per tab, so that a reload keeps what the test changed since.
      await page.addInitScript(
        ([key, value]) => {
          if (sessionStorage.getItem('e2e-seeded')) return
          sessionStorage.setItem('e2e-seeded', '1')
          localStorage.setItem(key, value)
        },
        [GLASS_STORAGE_KEY, storedGlass] as const,
      )
    }
    await provide(page)
  },
})

export { expect }

/** The state the styles react to: the `data-glass` attribute of the document. */
export function glassAttribute(page: Page) {
  return page.evaluate(() => document.documentElement.dataset.glass)
}

export function storedGlassChoice(page: Page) {
  return page.evaluate((key) => localStorage.getItem(key), GLASS_STORAGE_KEY)
}

// One DevTools session per page, kept open: what it emulates ends when it closes.
const sessions = new WeakMap<Page, Promise<CDPSession>>()

function devtools(page: Page) {
  if (!sessions.has(page)) {
    sessions.set(page, page.context().newCDPSession(page))
  }
  return sessions.get(page)!
}

/** Makes the browser report (or stop reporting) the system's wish for reduced transparency. */
export async function emulateReducedTransparency(page: Page, reduced: boolean) {
  const session = await devtools(page)
  await session.send('Emulation.setEmulatedMedia', {
    features: reduced
      ? [{ name: 'prefers-reduced-transparency', value: 'reduce' }]
      : [],
  })
}

/** Makes the browser treat an element as being pressed, without a pointer. */
export async function forcePressed(
  page: Page,
  selector: string,
  pressed: boolean,
) {
  const session = await devtools(page)
  await session.send('DOM.enable')
  await session.send('CSS.enable')
  const { root } = await session.send('DOM.getDocument')
  const { nodeId } = await session.send('DOM.querySelector', {
    nodeId: root.nodeId,
    selector,
  })
  await session.send('CSS.forcePseudoState', {
    nodeId,
    forcedPseudoClasses: pressed ? ['active'] : [],
  })
}

/** Waits until no transition or animation is running any more. */
export async function settled(page: Page) {
  await page.waitForFunction(() =>
    document.getAnimations().every((a) => a.playState !== 'running'),
  )
}

export function css(locator: Locator, property: string) {
  return locator.evaluate(
    (element, name) => getComputedStyle(element).getPropertyValue(name),
    property,
  )
}

/** Scale and rotation (in degrees) of an element's computed transform. */
export async function transformOf(locator: Locator) {
  const value = await css(locator, 'transform')
  if (value === 'none') return { scale: 1, rotation: 0, x: 0, y: 0 }
  const [a, b, , , x, y] = value
    .slice(value.indexOf('(') + 1, -1)
    .split(',')
    .map(Number)
  return {
    scale: Math.hypot(a, b),
    rotation: (Math.atan2(b, a) * 180) / Math.PI,
    x,
    y,
  }
}

export const sidebar = (page: Page) => page.getByRole('complementary')
export const mainContent = (page: Page) => page.getByRole('main')
export const mainNavigation = (page: Page) =>
  page.getByRole('navigation', { name: 'Main' })
export const glassSwitch = (page: Page) =>
  page.getByRole('switch', { name: 'Glass look' })
