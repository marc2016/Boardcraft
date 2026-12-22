import type { Locator, Page } from '@playwright/test'

import { NOTE_COLORS } from '../src/whiteboard/model'
import {
  canvas,
  centreOf,
  clickAt,
  elements,
  history,
  middle,
  openBoard,
  type Point,
} from './board'
import { line, note } from './boardServer'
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

/**
 * Waits until the transitions and animations of an element have ended, so that
 * what is read next is where it comes to rest and not a moment on the way. On a
 * busy computer a test can otherwise read a colour that has only begun to change.
 */
async function settled(locator: Locator) {
  await expect
    .poll(() => locator.evaluate((element) => element.getAnimations().length))
    .toBe(0)
}

/** Records the path of the page right after the next click has been handled. */
async function recordPathAtClick(page: Page) {
  await page.evaluate(() => {
    // Bubbling up to the document, so it runs after the app's own handlers.
    document.addEventListener(
      'click',
      () => {
        ;(window as unknown as { pathAtClick: string }).pathAtClick =
          location.pathname
      },
      { once: true },
    )
  })
  return () =>
    page.evaluate(
      () => (window as unknown as { pathAtClick?: string }).pathAtClick,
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
    // Both at rest: the spring overshoots, so a scale that passes 1.16 on its
    // way can come with a rotation that has not come back to -8 yet (#239).
    await expect
      .poll(async () => {
        const { scale, rotation } = await transformOf(entry.locator('svg'))
        return Math.abs(scale - 1.16) < 0.005 && Math.abs(rotation + 8) < 0.05
      })
      .toBe(true)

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
    const pathAtClick = await recordPathAtClick(page)
    await entry.hover()

    await page.mouse.down()

    await expect(entry).toHaveCSS('transform', 'matrix(0.94, 0, 0, 0.94, 0, 0)')
    expect(await css(entry, 'filter')).toContain('brightness')

    await page.mouse.up()
    // The page changes while the click is handled, not once the button has
    // come to rest. Read in the page itself: what Playwright knows of the
    // address can come a little later on a busy computer.
    expect(await pathAtClick()).toBe('/settings')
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
    await settled(button)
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
    // Colours still fade from one state to the next; each look is read once that is done.
    const look = async () => {
      await settled(entry)
      return `${await css(entry, 'background-color')} ${await css(entry, 'filter')}`
    }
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

/** Samples a value on every frame for a while, starting now. */
function sampleFrames<T = number>(
  page: Page,
  read: string,
  ms: number,
): Promise<T[]> {
  return page.evaluate(
    ({ read, ms }) =>
      new Promise<T[]>((resolve) => {
        // A function from the test, run in the page on every frame.
        const value = new Function(`return (${read})`) as () => T
        const samples: T[] = []
        const start = performance.now()
        const tick = () => {
          samples.push(value())
          if (performance.now() - start < ms) {
            requestAnimationFrame(tick)
          } else {
            resolve(samples)
          }
        }
        requestAnimationFrame(tick)
      }),
    { read, ms },
  )
}

/** The largest jump between two frames that follow each other. */
function largestStep(samples: number[]): number {
  return Math.max(
    0,
    ...samples.slice(1).map((value, index) => Math.abs(value - samples[index])),
  )
}

async function pressAndMove(page: Page, from: Point, to: Point) {
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  await page.mouse.move(to.x, to.y, { steps: 6 })
}

const paper = (locator: Locator) => locator.locator('.note-paper')

test.describe('sticky notes move like paper', () => {
  test('a placed note pops in and is ready for typing at once', async ({
    page,
  }) => {
    await openBoard(page)
    const animations = await recordAnimations(page)

    await page.keyboard.press('n')
    await clickAt(page, middle(page))

    await expect(elements(page, 'note')).toHaveCount(1)
    await expect(page.getByRole('textbox', { name: 'Text' })).toBeFocused()
    await expect.poll(animations).toContain('note-enter')
  })

  test('a deleted note shrinks away and is no element while it leaves', async ({
    page,
    boardServer,
  }) => {
    boardServer.has('b-sprint', note('n1'))
    await openBoard(page)
    const animations = await recordAnimations(page)

    await clickAt(page, await centreOf(elements(page, 'note')))
    await page.keyboard.press('Delete')

    await expect(elements(page)).toHaveCount(0)
    await expect.poll(animations).toContain('note-exit-shrink')
    await expect(page.locator('[data-leaving="n1"]')).toHaveCount(0)
  })

  test('a note is plain rounded paper, without a folded corner', async ({
    page,
    boardServer,
  }) => {
    boardServer.has('b-sprint', note('n1', { color: 'pink' }))
    await openBoard(page)
    const theNote = elements(page, 'note')

    await expect(paper(theNote)).toHaveAttribute('fill', NOTE_COLORS.pink)
    await expect(paper(theNote)).toHaveAttribute('d', /A10 10/)
    await expect(theNote.locator('[class^="note-fold"]')).toHaveCount(0)
  })

  test('a dragged note lifts and tilts, and settles flat where it is let go', async ({
    page,
    boardServer,
  }) => {
    boardServer.has('b-sprint', note('n1'))
    await openBoard(page)
    const theNote = elements(page, 'note')
    const from = await centreOf(theNote)

    await pressAndMove(page, from, { x: from.x + 200, y: from.y + 40 })

    await expect(theNote).toHaveAttribute('data-lifted', '')
    await expect
      .poll(async () => (await transformOf(theNote)).rotation)
      .toBeCloseTo(-2, 1)
    expect(await css(theNote.locator('.note-shadow'), 'filter')).toContain(
      'blur',
    )
    await page.mouse.move(from.x + 260, from.y + 80, { steps: 4 })

    await page.mouse.up()

    await expect(theNote).not.toHaveAttribute('data-lifted')
    await expect.poll(async () => css(theNote, 'transform')).toBe('none')
    // Where it was let go, give or take the snapping to the grid.
    const settled = (await centreOf(paper(theNote))).x
    expect(Math.abs(settled - (from.x + 260))).toBeLessThanOrEqual(12)
  })

  test('undo glides the note back and an attached arrow follows it', async ({
    page,
    boardServer,
  }) => {
    boardServer.has(
      'b-sprint',
      note('n1'),
      line('l1', {
        from: { x: 176, y: 88, element: 'n1', side: 'right' },
        to: { x: 500, y: 88 },
      }),
    )
    await openBoard(page)
    const theNote = elements(page, 'note')
    const from = await centreOf(theNote)
    await pressAndMove(page, from, { x: from.x, y: from.y + 300 })
    await page.mouse.up()
    await page.waitForTimeout(400)

    const noteTop = `document.querySelector('[data-element="n1"] .note-paper').getBBox().y`
    // How far the start of the arrow is from the middle of the note's right side, in board units.
    const offset = `(() => {
      const paper = document.querySelector('[data-element="n1"] .note-paper')
      const d = document.querySelector('[data-element="l1"] path').getAttribute('d')
      const start = Number(d.slice(1).split(/[ L]/)[1])
      const box = paper.getBBox()
      return start - (box.y + box.height / 2)
    })()`

    const moved = await paper(theNote).evaluate(
      (node) => (node as SVGGraphicsElement).getBBox().y,
    )
    // One sampler for both, so that they come from the same frames and a busy
    // runner has half the work in each frame (#239).
    const [samples] = await Promise.all([
      sampleFrames<[number, number]>(page, `[${noteTop}, ${offset}]`, 500),
      history(page).getByRole('button', { name: 'Undo' }).click(),
    ])
    const tops = samples.map(([top]) => top)
    const offsets = samples.map(([, off]) => off)

    expect(moved).toBeGreaterThan(250)
    // Close to: Firefox and WebKit leave a rounding error of the transform,
    // a few thousandths of a unit (#407).
    expect(tops[0]).toBeCloseTo(moved, 1)
    // It ends where it was. Headless WebKit on a busy runner can stall a frame
    // long enough that the glide ends after the samples (#407).
    await expect.poll(() => page.evaluate<number>(noteTop)).toBeCloseTo(0, 1)
    // On its way back over several frames, not in one jump: even where a frame
    // comes late, as in headless WebKit on a busy runner, the glide moves on
    // only a short step (#239).
    expect(tops.filter((y) => y > 1 && y < moved - 1).length).toBeGreaterThan(2)
    expect(largestStep(tops)).toBeLessThan(moved * 0.6)
    // The arrow stays at the middle of the note's right side all along.
    expect(Math.max(...offsets.map(Math.abs))).toBeLessThan(1)
  })

  test.describe('with reduced motion', () => {
    test.beforeEach(async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' })
    })

    test('notes appear, lift and leave without moving', async ({
      page,
      boardServer,
    }) => {
      boardServer.has('b-sprint', note('n1'))
      await openBoard(page)
      const animations = await recordAnimations(page)
      const theNote = elements(page, 'note')

      const from = await centreOf(theNote)
      await pressAndMove(page, from, { x: from.x + 200, y: from.y })
      await expect(theNote).toHaveAttribute('data-lifted', '')
      expect(await css(theNote, 'transform')).toBe('none')
      await page.mouse.up()

      await page.keyboard.press('Delete')
      await expect(elements(page)).toHaveCount(0)
      await expect(page.locator('[data-leaving]')).toHaveCount(0)

      await page.keyboard.press('n')
      await clickAt(page, middle(page))
      await expect(elements(page, 'note')).toHaveCount(1)

      expect(await animations()).toEqual([])
      await expect(canvas(page)).toBeVisible()
    })
  })
})
