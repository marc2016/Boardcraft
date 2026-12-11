import type { Page } from '@playwright/test'

import {
  colours,
  css,
  expect,
  forcePressed,
  mainNavigation,
  test,
  transformOf,
} from './fixtures'

const settingsEntry = (page: Page) =>
  mainNavigation(page).getByRole('link', { name: 'Settings' })
/** The button that follows the alert of the overview when the server gives no answer. */
const RETRY_BUTTON = 'main [role="alert"] + button'
const retryButton = (page: Page) =>
  page.getByRole('button', { name: 'Try again' })

/** Records the names of the CSS animations that start from now on. */
async function recordAnimations(page: Page) {
  await page.evaluate(() => {
    const started: string[] = []
    ;(window as unknown as { animationsStarted: string[] }).animationsStarted =
      started
    document.addEventListener(
      'animationstart',
      (event) => started.push(event.animationName),
      true,
    )
  })
  return () =>
    page.evaluate(
      () =>
        (window as unknown as { animationsStarted: string[] })
          .animationsStarted,
    )
}

test.describe('buttons respond with playful motion', () => {
  test('pointer over a navigation entry: it lifts and its icon tilts', async ({
    page,
  }) => {
    await page.goto('/')
    const entry = settingsEntry(page)
    expect(await css(entry, 'transform')).toBe('none')

    await entry.hover()

    await expect(entry).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, -2)')
    await expect
      .poll(async () => (await transformOf(entry.locator('svg'))).scale)
      .toBeCloseTo(1.16, 2)
    expect((await transformOf(entry.locator('svg'))).rotation).toBeCloseTo(
      -8,
      1,
    )

    await page.mouse.move(700, 500)

    await expect(entry).toHaveCSS('transform', 'none')
  })

  test('the motion overshoots a little instead of moving evenly', async ({
    page,
  }) => {
    await page.goto('/')

    const timing = await css(settingsEntry(page), 'transition-timing-function')

    expect(timing).toContain('cubic-bezier(0.34, 1.56, 0.64, 1)')
  })

  test.describe('on a plain button', () => {
    test.use({ server: 'unreachable' })

    test('pointer over it: it lifts', async ({ page }) => {
      await page.goto('/')

      await retryButton(page).hover()

      await expect(retryButton(page)).toHaveCSS(
        'transform',
        'matrix(1, 0, 0, 1, 0, -2)',
      )
    })

    test('a disabled button does not move under the pointer or when pressed', async ({
      page,
    }) => {
      await page.goto('/')
      const button = retryButton(page)
      await button.evaluate((element: HTMLButtonElement) => {
        element.disabled = true
      })
      const box = (await button.boundingBox())!

      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
      await page.waitForTimeout(350)
      expect(await css(button, 'transform')).toBe('none')

      await page.mouse.down()
      await page.waitForTimeout(350)
      expect(await css(button, 'transform')).toBe('none')
      await page.mouse.up()

      await forcePressed(page, RETRY_BUTTON, true)
      await page.waitForTimeout(350)
      expect(await css(button, 'transform')).toBe('none')
      await forcePressed(page, RETRY_BUTTON, false)
    })
  })

  test('pressing gives way, and the action does not wait for the motion', async ({
    page,
  }) => {
    await page.goto('/')
    const entry = settingsEntry(page)
    await entry.hover()

    await page.mouse.down()

    await expect(entry).toHaveCSS('transform', 'matrix(0.94, 0, 0, 0.94, 0, 0)')
    expect(await css(entry, 'filter')).toContain('brightness')

    await page.mouse.up()
    // Checked at once: the page has changed although the button is still moving.
    expect(new URL(page.url()).pathname).toBe('/settings')
    await expect(
      page.getByRole('heading', { name: 'Settings', level: 1 }),
    ).toBeVisible()
  })

  test('becoming the selected entry pops it and its icon into place', async ({
    page,
  }) => {
    await page.goto('/')
    const animations = await recordAnimations(page)

    await settingsEntry(page).click()

    await expect(settingsEntry(page)).toHaveAttribute('aria-current', 'page')
    await expect
      .poll(animations)
      .toEqual(expect.arrayContaining(['pop', 'pop-icon']))
    await expect(settingsEntry(page)).toHaveCSS(
      'background-color',
      colours.primary,
    )
  })

  test.describe('icon-only buttons move a little more', () => {
    test.use({ viewport: { width: 390, height: 800 } })

    test('lift by 3 px and give way further', async ({ page }) => {
      await page.goto('/')
      const button = page.getByRole('button', { name: 'Open navigation' })

      await button.hover()
      await expect(button).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, -3)')

      await page.mouse.down()
      await expect(button).toHaveCSS(
        'transform',
        'matrix(0.86, 0, 0, 0.86, 0, 0)',
      )
      await page.mouse.up()
    })
  })
})

test.describe('touch input', () => {
  test.use({
    viewport: { width: 390, height: 800 },
    hasTouch: true,
    isMobile: true,
    server: 'unreachable',
  })

  test('a tapped button gives way and does not stay lifted afterwards', async ({
    page,
  }) => {
    await page.goto('/')
    const button = retryButton(page)
    await expect(button).toBeVisible()
    expect(
      await page.evaluate(() => matchMedia('(hover: hover)').matches),
    ).toBe(false)

    // Headless Chromium does not mark an element as pressed during an emulated
    // touch, so that state is forced: the rule has to apply where hover does not.
    await forcePressed(page, RETRY_BUTTON, true)
    await expect(button).toHaveCSS(
      'transform',
      'matrix(0.94, 0, 0, 0.94, 0, 0)',
    )
    await forcePressed(page, RETRY_BUTTON, false)

    await button.tap()

    await expect(button).toBeVisible()
    await page.waitForTimeout(350)
    expect((await transformOf(button)).y).toBe(0)
    expect((await transformOf(button)).scale).toBe(1)
  })
})

test.describe('reduced motion is respected', () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
  })

  test('buttons do not move, tilt or pop, and their states still differ by colour', async ({
    page,
  }) => {
    await page.goto('/')
    const entry = settingsEntry(page)
    const look = async () =>
      `${await css(entry, 'background-color')} ${await css(entry, 'filter')}`
    const atRest = await look()
    const animations = await recordAnimations(page)

    await entry.hover()
    await expect(entry).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
    const hovered = await look()
    expect(await css(entry, 'transform')).toBe('none')
    expect(await css(entry.locator('svg'), 'transform')).toBe('none')

    await page.mouse.down()
    await expect(entry).not.toHaveCSS('filter', 'none')
    const pressed = await look()
    expect(await css(entry, 'transform')).toBe('none')

    await page.mouse.up()
    await expect(entry).toHaveAttribute('aria-current', 'page')
    await page.mouse.move(700, 500)
    await expect(entry).toHaveCSS('filter', 'none')
    const selected = await look()
    expect(await css(entry, 'transform')).toBe('none')
    expect(await css(entry, 'animation-name')).toBe('none')
    expect(await css(entry.locator('svg'), 'animation-name')).toBe('none')
    expect(await animations()).toEqual([])

    expect(new Set([atRest, hovered, pressed, selected]).size).toBe(4)
  })

  test.describe('on a narrow screen', () => {
    test.use({ viewport: { width: 390, height: 800 } })

    test('the navigation opens without sliding in', async ({ page }) => {
      await page.goto('/')

      await page.getByRole('button', { name: 'Open navigation' }).click()

      const dialog = page.getByRole('dialog', { name: 'Navigation' })
      await expect(dialog).toBeVisible()
      expect(await css(dialog, 'animation-name')).toBe('none')
    })
  })
})
