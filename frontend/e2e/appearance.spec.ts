import type { Page } from '@playwright/test'

import {
  boardTile,
  colours,
  css,
  emulateReducedTransparency,
  expect,
  GLASS_STORAGE_KEY,
  glassAttribute,
  glassSwitch,
  mainContent,
  mockBackend,
  settled,
  sidebar,
  storedGlassChoice,
  test,
} from './fixtures'
import { distinctColours } from './pixels'

const pages = ['/', '/settings', '/no-such-page']
/** The first floating surface in the content of a page: a card, or a tile of the overview. */
const card = (page: Page) => mainContent(page).locator('.surface').first()
/** A spot beside the settings card that no surface covers. */
// The gap between the sidebar and the pane the page lies on.
const uncovered = { x: 261, y: 100, width: 6, height: 600 }

test.describe('light colour scheme', () => {
  test.use({ colorScheme: 'dark' })

  test('stays light when the system prefers dark', async ({ page }) => {
    await page.goto('/')

    await expect(page.locator('body')).toHaveCSS(
      'background-color',
      colours.background,
    )
    await expect(page.locator('body')).toHaveCSS('color', colours.foreground)
    await expect(page.locator('meta[name="color-scheme"]')).toHaveAttribute(
      'content',
      'only light',
    )
    await expect(page.locator('html')).toHaveCSS('color-scheme', 'light only')
  })
})

test.describe('dark colour scheme', () => {
  test('is chosen in the settings, kept on the device, and leaves boards light', async ({
    page,
  }) => {
    await page.goto('/settings')
    const appearance = page.getByRole('region', { name: 'Appearance' })

    await appearance.getByRole('radio', { name: 'Dark' }).click()

    await expect(page.locator('html')).toHaveAttribute('data-scheme', 'dark')
    await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark only')
    await expect(page.locator('body')).toHaveCSS(
      'background-color',
      'rgb(14, 19, 27)',
    )
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('data-scheme', 'dark')
    await expect(appearance.getByRole('radio', { name: 'Dark' })).toBeChecked()

    await page.goto('/b/b-sprint')
    await expect(page.getByRole('application', { name: 'Board' })).toBeVisible()
    await expect(page.locator('.paper').first()).toHaveCSS(
      'background-color',
      colours.background,
    )
    await expect(page.locator('[data-island]').first()).not.toHaveCSS(
      'background-color',
      'rgb(255, 255, 255)',
    )
  })

  test.describe('matching the system', () => {
    test.use({ colorScheme: 'dark' })

    test('follows the system while it is chosen', async ({ page }) => {
      await page.goto('/settings')
      await expect(page.locator('html')).toHaveAttribute('data-scheme', 'light')

      await page
        .getByRole('region', { name: 'Appearance' })
        .getByRole('radio', { name: 'Match the system' })
        .click()
      await expect(page.locator('html')).toHaveAttribute('data-scheme', 'dark')

      await page.emulateMedia({ colorScheme: 'light' })
      await expect(page.locator('html')).toHaveAttribute('data-scheme', 'light')
    })
  })
})

test.describe('drafting-board backdrop', () => {
  for (const path of pages) {
    test(`is behind the page at ${path}`, async ({ page }) => {
      await page.goto(path)
      await expect(mainContent(page).getByRole('heading').first()).toBeVisible()

      const image = await css(page.locator('body'), 'background-image')
      expect(image.match(/linear-gradient/g)).toHaveLength(4)
      expect(await css(page.locator('body'), 'background-size')).toBe(
        '120px 120px, 120px 120px, 24px 24px, 24px 24px',
      )
    })
  }

  test('shows a fine grid with stronger major lines where no surface covers it', async ({
    page,
  }) => {
    await page.goto('/settings')
    await expect(glassSwitch(page)).toBeVisible()
    // The sidebar and the pane cover nearly all of it, and their shadows tint the gaps.
    await page.addStyleTag({
      content:
        'aside, main { visibility: hidden; box-shadow: none !important }',
    })

    const seen = await distinctColours(page, {
      x: 1250,
      y: 520,
      width: 150,
      height: 150,
    })

    // The ground, minor lines, major lines, and where lines cross.
    expect(seen.length).toBeGreaterThanOrEqual(3)
    expect(seen).toContainEqual([238, 241, 245])
    const brightness = seen.map(([r, g, b]) => r + g + b).sort((a, b) => a - b)
    // Major lines are clearly darker than the ground, but stay light.
    expect(brightness[0]).toBeLessThan(238 + 241 + 245 - 40)
    expect(brightness[0]).toBeGreaterThan(450)
  })

  test('stays in place while the page scrolls', async ({ page }) => {
    await page.goto('/settings')
    await expect(glassSwitch(page)).toBeVisible()
    await page.evaluate(() => {
      document.body.style.minHeight = '3000px'
    })
    const before = await page.screenshot({ clip: uncovered })

    await page.evaluate(() => window.scrollTo(0, 37))

    expect(await page.evaluate(() => window.scrollY)).toBe(37)
    expect((await page.screenshot({ clip: uncovered })).equals(before)).toBe(
      true,
    )
  })
})

test.describe('glass look', () => {
  test('on: surfaces are translucent and soften what lies behind them', async ({
    page,
  }) => {
    await page.goto('/')

    for (const surface of [sidebar(page), card(page)]) {
      await expect(surface).toHaveCSS('background-color', colours.glassSurface)
      expect(await css(surface, 'backdrop-filter')).toContain('blur(5px)')
      expect(await css(surface, 'box-shadow')).toContain('inset')
    }
    // The grid shows through: the surface is not one flat colour.
    const box = (await sidebar(page).boundingBox())!
    const through = await distinctColours(page, {
      x: box.x + 20,
      y: box.y + 300,
      width: box.width - 40,
      height: 300,
    })
    expect(through.length).toBeGreaterThan(1)
  })

  test.describe('off', () => {
    test.use({ storedGlass: 'off' })

    test('surfaces are opaque and the backdrop is visible only around them', async ({
      page,
    }) => {
      await page.goto('/')

      for (const surface of [sidebar(page), card(page)]) {
        await expect(surface).toHaveCSS('background-color', colours.white)
        expect(await css(surface, 'backdrop-filter')).toBe('none')
      }
      const box = (await sidebar(page).boundingBox())!
      const inside = await distinctColours(page, {
        x: box.x + 20,
        // Below the navigation entries, above the account at the bottom.
        y: box.y + 360,
        width: box.width - 40,
        height: 240,
      })
      expect(inside).toEqual([[255, 255, 255]])
    })
  })

  test('surfaces float: rounded corners and a shadow in both states', async ({
    page,
  }) => {
    await page.goto('/settings')

    for (const state of ['on', 'off']) {
      await expect.poll(() => glassAttribute(page)).toBe(state)
      for (const surface of [sidebar(page), card(page)]) {
        await expect(surface).toHaveCSS('border-radius', '12px')
        await expect(surface).not.toHaveCSS('box-shadow', 'none')
      }
      if (state === 'on') await glassSwitch(page).click()
    }
  })

  test('switching changes only the look: nothing appears, disappears or moves', async ({
    page,
  }) => {
    await page.goto('/settings')
    const layout = () =>
      page.evaluate(() =>
        [...document.querySelectorAll('body *')]
          // The thumb of the switch is the control itself and has to move.
          .filter((element) => !element.closest('[data-slot="switch"]'))
          .map((element) => {
            const box = element.getBoundingClientRect()
            return `${element.tagName} ${box.x},${box.y} ${box.width}x${box.height}`
          }),
      )
    // The control is far down the page; bring it into view before measuring.
    await glassSwitch(page).scrollIntoViewIfNeeded()
    await settled(page)
    const withGlass = await layout()

    await glassSwitch(page).click()
    await expect(card(page)).toHaveCSS('background-color', colours.white)
    await settled(page)

    expect(await layout()).toEqual(withGlass)
  })

  test('has a more opaque fallback for browsers that cannot blur', async ({
    page,
  }) => {
    await page.goto('/')

    // Chromium can blur, so the rule cannot be triggered here; it has to exist
    // and raise the opacity. Its readability is measured in contrast.spec.ts.
    const fallback = await page.evaluate(() => {
      const found: string[] = []
      const visit = (rules: CSSRuleList) => {
        for (const rule of rules) {
          if (
            rule instanceof CSSSupportsRule &&
            rule.conditionText.includes('not') &&
            rule.conditionText.includes('backdrop-filter')
          ) {
            found.push(rule.cssText)
          } else if ('cssRules' in rule) {
            visit((rule as CSSGroupingRule).cssRules)
          }
        }
      }
      for (const sheet of document.styleSheets) visit(sheet.cssRules)
      return found.join('\n')
    })

    expect(fallback).toContain('[data-glass="on"]')
    // 85 % white, however the build writes it.
    expect(fallback.replaceAll(' ', '')).toMatch(
      /--surface:(#ffffffd9|[^;]*\.85\))/i,
    )
  })
})

test.describe('appearance choice is kept per device', () => {
  test('survives a reload, from the first moment the page is shown', async ({
    page,
  }) => {
    await page.goto('/settings')
    await glassSwitch(page).click()
    await expect.poll(() => glassAttribute(page)).toBe('off')

    // Record the state at every change of the page while it loads again.
    await page.addInitScript(() => {
      const seen: (string | null)[] = []
      ;(window as unknown as { glassSeen: typeof seen }).glassSeen = seen
      new MutationObserver(() => {
        if (document.getElementById('root')?.childElementCount) {
          seen.push(document.documentElement.dataset.glass ?? null)
        }
      }).observe(document, {
        attributes: true,
        childList: true,
        subtree: true,
      })
    })
    await page.reload()

    await expect(glassSwitch(page)).not.toBeChecked()
    const seen = await page.evaluate(
      () => (window as unknown as { glassSeen: (string | null)[] }).glassSeen,
    )
    expect(seen.length).toBeGreaterThan(0)
    expect([...new Set(seen)]).toEqual(['off'])
  })

  test('is not sent to the server', async ({ page }) => {
    const requests: string[] = []
    page.on('request', (request) => {
      if (request.method() !== 'GET' || request.url().includes('glass')) {
        requests.push(`${request.method()} ${request.url()}`)
      }
    })
    await page.goto('/settings')

    await glassSwitch(page).click()
    await glassSwitch(page).click()
    await page.reload()
    await expect(glassSwitch(page)).toBeVisible()

    expect(requests).toEqual([])
    // The only cookie is the one every visit gets for its requests to the server.
    const cookies = await page.context().cookies()
    expect(cookies.map((cookie) => cookie.name)).toEqual(['XSRF-TOKEN'])
    expect(cookies[0].value).toBe('e2e-token')
  })

  test('another browser is unaffected', async ({ page, browser, baseURL }) => {
    await page.goto('/settings')
    await glassSwitch(page).click()
    await expect.poll(() => storedGlassChoice(page)).toBe('off')

    const otherBrowser = await browser.newContext({ baseURL })
    const other = await otherBrowser.newPage()
    await mockBackend(other)
    await other.goto('/settings')

    await expect(glassSwitch(other)).toBeChecked()
    expect(await glassAttribute(other)).toBe('on')
    await otherBrowser.close()
  })

  test('still works when the browser refuses to store the choice', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const refuse = () => {
        throw new DOMException('The operation is insecure.', 'SecurityError')
      }
      Storage.prototype.getItem = refuse
      Storage.prototype.setItem = refuse
    })
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(String(error)))
    await page.goto('/settings')

    await expect(glassSwitch(page)).toBeChecked()
    await glassSwitch(page).click()
    await expect(glassSwitch(page)).not.toBeChecked()
    await expect(card(page)).toHaveCSS('background-color', colours.white)
    await glassSwitch(page).click()
    await expect(glassSwitch(page)).toBeChecked()
    await glassSwitch(page).click()

    // The choice lasts until the page is reloaded.
    await page.reload()
    await expect(glassSwitch(page)).toBeChecked()
    expect(errors).toEqual([])
  })

  test('ignores a stored value it does not know', async ({ page }) => {
    await page.addInitScript(
      (key) => localStorage.setItem(key, 'half'),
      GLASS_STORAGE_KEY,
    )

    await page.goto('/settings')

    await expect(glassSwitch(page)).toBeChecked()
  })
})

test.describe('strength of the glass look', () => {
  const slider = (page: Page) => page.getByRole('slider', { name: 'Strength' })

  test('makes surfaces more see-through at once and survives a reload', async ({
    page,
  }) => {
    await page.goto('/settings')
    await expect(card(page)).toHaveCSS('background-color', colours.glassSurface)
    await expect(slider(page)).toHaveAttribute('aria-valuetext', '50%')

    await slider(page).focus()
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('ArrowRight')

    // 0.7 - 0.6 × 0.8, and more softening: 2px + 6px × 0.8.
    await expect(card(page)).toHaveCSS(
      'background-color',
      'rgba(255, 255, 255, 0.22)',
    )
    expect(await css(card(page), 'backdrop-filter')).toMatch(/blur\(6\.8px\)/)

    await page.reload()

    await expect(slider(page)).toHaveAttribute('aria-valuetext', '80%')
    await expect(card(page)).toHaveCSS(
      'background-color',
      'rgba(255, 255, 255, 0.22)',
    )
  })

  test.describe('while the glass look is off', () => {
    test.use({ storedGlass: 'off' })

    test('cannot be changed', async ({ page }) => {
      await page.goto('/settings')

      await expect(slider(page)).toHaveAttribute('data-disabled', '')
    })
  })
})

test.describe('reduced transparency overrides the choice', () => {
  test.use({ storedGlass: 'on' })

  test('the browser used for these tests knows the preference', async ({
    page,
  }) => {
    await page.goto('/')

    expect(
      await page.evaluate(
        () => matchMedia('(prefers-reduced-transparency: reduce)').media,
      ),
    ).not.toBe('not all')
  })

  test('surfaces are opaque from the start and the stored choice is left alone', async ({
    page,
  }) => {
    await emulateReducedTransparency(page, true)
    await page.goto('/')

    expect(await glassAttribute(page)).toBe('off')
    await expect(sidebar(page)).toHaveCSS('background-color', colours.white)
    await expect(card(page)).toHaveCSS('background-color', colours.white)
    expect(await storedGlassChoice(page)).toBe('on')
  })

  test('takes effect and is lifted while the page is open', async ({
    page,
  }) => {
    await page.goto('/settings')
    await expect(card(page)).toHaveCSS('background-color', colours.glassSurface)

    await emulateReducedTransparency(page, true)

    await expect(card(page)).toHaveCSS('background-color', colours.white)
    await expect(glassSwitch(page)).toBeDisabled()
    await expect(glassSwitch(page)).not.toBeChecked()
    await expect(page.getByText(/reduced transparency/i)).toBeVisible()

    await emulateReducedTransparency(page, false)

    await expect(card(page)).toHaveCSS('background-color', colours.glassSurface)
    await expect(glassSwitch(page)).toBeEnabled()
    await expect(glassSwitch(page)).toBeChecked()
    await expect(page.getByText(/reduced transparency/i)).toHaveCount(0)
    expect(await storedGlassChoice(page)).toBe('on')
  })
})

test.describe('appearance assets come from the application itself', () => {
  test('no request leaves the application while visiting every page', async ({
    page,
    baseURL,
  }) => {
    const origins = new Set<string>()
    page.on('request', (request) => {
      const url = new URL(request.url())
      if (url.protocol === 'data:' || url.protocol === 'blob:') return
      origins.add(url.origin)
    })

    for (const path of pages) {
      await page.goto(path)
      await expect(mainContent(page).getByRole('heading').first()).toBeVisible()
      await page.waitForLoadState('networkidle')
    }
    await page.goto('/settings')
    await glassSwitch(page).click()
    await page.waitForLoadState('networkidle')

    expect([...origins]).toEqual([new URL(baseURL!).origin])
  })

  test('the typeface is the bundled Inter, loaded from the application', async ({
    page,
    baseURL,
  }) => {
    const fonts: string[] = []
    page.on('request', (request) => {
      if (request.resourceType() === 'font') fonts.push(request.url())
    })
    await page.goto('/')
    await expect(boardTile(page, 'Sprint planning')).toBeVisible()
    await page.evaluate(() => document.fonts.ready)

    expect(await css(page.locator('body'), 'font-family')).toContain(
      'Inter Variable',
    )
    expect(
      await page.evaluate(() => document.fonts.check('16px "Inter Variable"')),
    ).toBe(true)
    expect(fonts.length).toBeGreaterThan(0)
    for (const url of fonts) expect(url.startsWith(baseURL!)).toBe(true)
  })

  test('icons are drawn inline, not fetched', async ({ page }) => {
    await page.goto('/')

    const icons = page.locator('svg[data-slot="icon"]')
    await expect(sidebar(page)).toBeVisible()
    await expect(icons.first()).toBeVisible()
    expect(await icons.count()).toBeGreaterThanOrEqual(3)
    await expect(page.locator('img')).toHaveCount(0)
  })
})
