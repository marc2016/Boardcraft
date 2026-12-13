import { element, history, middle, openBoard } from './board'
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
})
