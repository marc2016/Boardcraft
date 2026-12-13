import type { Page } from '@playwright/test'

import { boxOf, canvas, element, elements, openBoard, tool } from './board'
import { note } from './boardServer'
import { expect, test } from './fixtures'
import { fingers, stylus, swipe } from './touch'

/** A stylus such as the Apple Pencil on an emulated tablet or phone, next to fingers. */

/**
 * A point above the pen's flyout, which covers the middle of a phone turned sideways,
 * and right of the island "History and zoom", which reaches that height there.
 */
function free(page: Page) {
  const { width, height } = page.viewportSize()!
  return { x: Math.round(width * 0.6), y: Math.round(height * 0.25) }
}

const onlyStylus = (page: Page) =>
  page.getByRole('button', { name: 'Only the stylus draws' })

test.describe('drawing with a stylus', () => {
  test('a stroke follows the pressure of the stylus', async ({
    page,
    boardServer,
  }) => {
    await openBoard(page)
    await tool(page, 'Pen').tap()
    const { x, y } = free(page)

    await stylus.stroke(page, { x: x - 80, y }, { x: x + 80, y })

    await expect(elements(page, 'pen')).toHaveCount(1)
    await expect(canvas(page).locator('[data-pressure]')).toHaveCount(1)
    await expect
      .poll(() => boardServer.elements('b-sprint')[0]?.data?.pressures)
      .toBeDefined()
    const { points, pressures } = boardServer.elements('b-sprint')[0].data as {
      points: number[]
      pressures: number[]
    }
    expect(pressures).toHaveLength(points.length / 2)
    expect(pressures[0]).toBeLessThan(pressures.at(-1)!)
  })

  test('the eraser keeps the pressures of what remains', async ({
    page,
    boardServer,
  }) => {
    await openBoard(page)
    await tool(page, 'Pen').tap()
    const { x, y } = free(page)
    await stylus.stroke(page, { x: x - 100, y }, { x: x + 100, y })
    await expect(elements(page, 'pen')).toHaveCount(1)

    await tool(page, 'Eraser').tap()
    await stylus.stroke(page, { x, y: y - 30 }, { x, y: y + 30 })

    await expect(elements(page, 'pen')).toHaveCount(2)
    await expect(canvas(page).locator('[data-pressure]')).toHaveCount(2)
    await expect.poll(() => boardServer.elements('b-sprint').length).toBe(2)
    for (const { data } of boardServer.elements('b-sprint')) {
      const { points, pressures } = data as {
        points: number[]
        pressures: number[]
      }
      expect(pressures).toHaveLength(points.length / 2)
    }
  })

  test('after a stylus, one finger moves the view and draws nothing', async ({
    page,
    boardServer,
  }) => {
    boardServer.has('b-sprint', note('n1', { x: -40, y: -40, w: 80, h: 80 }))
    await openBoard(page)
    await tool(page, 'Pen').tap()
    const { x, y } = free(page)
    await stylus.stroke(page, { x: x - 100, y }, { x: x - 40, y })
    await expect(onlyStylus(page)).toHaveAttribute('aria-pressed', 'true')

    // Just after the stylus lifts, a finger is still taken for the hand that held it.
    await page.waitForTimeout(700)
    const before = await boxOf(element(page, 'n1'))
    await swipe(page, { x: x + 40, y: y + 20 }, { x: x + 100, y: y + 40 })

    await expect(elements(page, 'pen')).toHaveCount(1)
    const after = await boxOf(element(page, 'n1'))
    expect(after.x - before.x).toBeGreaterThan(30)
    expect(
      boardServer.elements('b-sprint').find((e) => e.id === 'n1')?.data,
    ).toMatchObject({ x: -40, y: -40 })
  })

  test('a hand resting on the board while the stylus draws is ignored', async ({
    page,
  }) => {
    await openBoard(page)
    await tool(page, 'Pen').tap()
    const { x, y } = free(page)

    await stylus.down(page, { x: x - 80, y })
    const palm = { x: x + 60, y: y + 30 }
    await fingers.down(page, [palm])
    await stylus.move(page, { x: x - 40, y }, 0.6)
    await fingers.move(page, [palm], [{ x: palm.x + 50, y: palm.y + 10 }])
    await stylus.move(page, { x, y }, 0.7)
    await stylus.up(page, { x, y })
    await fingers.up(page)

    await expect(elements(page, 'pen')).toHaveCount(1)
  })

  test('turned off, a finger draws again', async ({ page }) => {
    await openBoard(page)
    await tool(page, 'Pen').tap()
    const { x, y } = free(page)
    await stylus.stroke(page, { x: x - 100, y }, { x: x - 40, y })
    await onlyStylus(page).tap()
    await expect(onlyStylus(page)).toHaveAttribute('aria-pressed', 'false')
    // The hand that held the stylus is no longer taken for a palm.
    await page.waitForTimeout(700)

    await swipe(page, { x: x - 60, y: y + 30 }, { x: x + 60, y: y + 30 })

    await expect(elements(page, 'pen')).toHaveCount(2)
  })

  test('a stylus held above the board shows where it will land', async ({
    page,
  }) => {
    await openBoard(page)
    await tool(page, 'Pen').tap()
    const { x, y } = free(page)

    await stylus.hover(page, { x, y })
    const dot = canvas(page).locator('[data-slot="stylus-hover"]')
    await expect(dot).toBeVisible()
    await stylus.down(page, { x, y })
    await expect(dot).toHaveCount(0)
    await stylus.up(page, { x, y })
  })
})

test.describe('strokes that iPadOS takes for itself', () => {
  test('a stroke the browser cancels stays as drawn', async ({
    page,
    boardServer,
  }) => {
    await openBoard(page)
    await tool(page, 'Pen').tap()
    await page.evaluate(() => {
      window.addEventListener(
        'pointerdown',
        (event) => {
          ;(window as unknown as { penId: number }).penId = event.pointerId
        },
        { capture: true },
      )
    })
    const { x, y } = free(page)

    await stylus.down(page, { x: x - 80, y }, 0.4)
    await stylus.move(page, { x: x - 40, y }, 0.6)
    await stylus.move(page, { x, y }, 0.8)
    // Safari cancels the pointer when iPadOS takes the touch, as for handwriting.
    await canvas(page).evaluate((surface) => {
      surface.dispatchEvent(
        new PointerEvent('pointercancel', {
          pointerId: (window as unknown as { penId: number }).penId,
          pointerType: 'pen',
          bubbles: true,
        }),
      )
    })
    await stylus.up(page, { x, y })

    await expect(elements(page, 'pen')).toHaveCount(1)
    await expect.poll(() => boardServer.elements('b-sprint').length).toBe(1)
  })

  test("the stylus's touches are kept from iPadOS, a finger's are not", async ({
    page,
  }) => {
    await openBoard(page)
    const { x, y } = free(page)
    const prevented = (touchType: string) =>
      page.evaluate(
        ({ x, y, touchType }) => {
          const target = document.elementFromPoint(x, y)!
          const event = new Event('touchstart', {
            bubbles: true,
            cancelable: true,
          })
          Object.defineProperty(event, 'changedTouches', {
            value: [{ touchType }],
          })
          target.dispatchEvent(event)
          return event.defaultPrevented
        },
        { x, y, touchType },
      )

    expect(await prevented('stylus')).toBe(true)
    expect(await prevented('direct')).toBe(false)
  })
})
