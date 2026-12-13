import { boxOf, element, history, middle, openBoard, overlap } from './board'
import { note } from './boardServer'
import { expect, test } from './fixtures'

const minimap = (page: import('@playwright/test').Page) =>
  page.getByRole('group', { name: 'Minimap' })

test.describe('minimap', () => {
  test('is turned on and kept, jumps to a far note, and follows the zoom', async ({
    page,
    boardServer,
  }) => {
    boardServer.has(
      'b-sprint',
      note('near', { x: -88, y: -88 }),
      note('far', { x: 3000, y: 1500, color: 'blue' }),
    )
    await openBoard(page)
    await expect(minimap(page)).toHaveCount(0)
    const toggle = history(page).getByRole('button', { name: 'Minimap' })
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-pressed', 'true')
    await expect(minimap(page)).toBeVisible()

    await page.reload()
    await expect(minimap(page)).toBeVisible()

    // The frame of the view measured against the drawn note, which keeps its size on the board.
    const viewFrame = minimap(page).locator('[data-view]')
    const drawnNote = minimap(page).locator('[data-id="near"]')
    const ratio = async () =>
      (await viewFrame.boundingBox())!.width /
      (await drawnNote.boundingBox())!.width
    const before = await ratio()
    await history(page).getByRole('button', { name: 'Zoom out' }).click()
    await expect.poll(ratio).toBeGreaterThan(before * 1.1)

    const far = (await minimap(page).locator('[data-id="far"]').boundingBox())!
    await page.mouse.click(far.x + far.width / 2, far.y + far.height / 2)
    const box = (await element(page, 'far').boundingBox())!
    const centre = middle(page)
    expect(Math.abs(box.x + box.width / 2 - centre.x)).toBeLessThan(20)
    expect(Math.abs(box.y + box.height / 2 - centre.y)).toBeLessThan(20)

    await toggle.click()
    await expect(minimap(page)).toHaveCount(0)
  })

  test('lies apart from the zoom island, with the toolbar at the top or the bottom', async ({
    page,
  }) => {
    for (const width of [1400, 900]) {
      await page.setViewportSize({ width, height: 800 })
      await openBoard(page)
      if ((await minimap(page).count()) === 0) {
        await history(page).getByRole('button', { name: 'Minimap' }).click()
      }
      await expect(minimap(page)).toBeVisible()
      expect(
        overlap(await boxOf(minimap(page)), await boxOf(history(page))),
      ).toBe(false)
    }
  })

  test('“Show everything” and Shift+1 bring every element into view', async ({
    page,
    boardServer,
  }) => {
    boardServer.has(
      'b-sprint',
      note('near', { x: -88, y: -88 }),
      note('far', { x: 3000, y: 1500, color: 'blue' }),
    )
    await openBoard(page)
    const inView = async (id: string) => {
      const box = (await element(page, id).boundingBox())!
      const { width, height } = page.viewportSize()!
      return (
        box.x >= 0 &&
        box.y >= 0 &&
        box.x + box.width <= width &&
        box.y + box.height <= height
      )
    }
    const button = history(page).getByRole('button', {
      name: 'Show everything',
    })
    await expect(button).toHaveAttribute('aria-keyshortcuts', 'Shift+1')

    for (const show of [
      () => button.click(),
      () => page.keyboard.press('Shift+Digit1'),
    ]) {
      await history(page)
        .getByRole('button', { name: /^Zoom \d+ %/ })
        .click()
      await page.mouse.move(400, 400)
      await page.mouse.wheel(0, 3000)
      await expect.poll(() => inView('near')).toBe(false)
      await show()
      await expect.poll(() => inView('near')).toBe(true)
      await expect.poll(() => inView('far')).toBe(true)
    }
  })
})
