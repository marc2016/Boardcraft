import { boxOf, drag, element, openBoard, withoutSnapping } from './board'
import { type BoardServer, type StoredElement } from './boardServer'
import { ada, expect, test } from './fixtures'

/** Mood meters (#323): everybody moves their own slider, named or anonymous. */

const BOARD = 'b-sprint'

function meter(id: string, data: Record<string, unknown> = {}): StoredElement {
  return {
    id,
    type: 'mood',
    z: 1,
    version: 1,
    data: { x: -200, y: -60, w: 400, h: 136, votes: [], ...data },
  }
}

/** Sliders of others, as they would lie on a meter after a round of answers. */
const OTHERS = [12, 35, 38, 41, 62, 66, 70, 71, 88].map((value, index) => ({
  key: String(index).repeat(32),
  value,
}))

const votes = (boardServer: BoardServer) =>
  (boardServer.elements(BOARD).find((one) => one.id === 'm')?.data?.votes ??
    []) as { key: string; value: number; name?: string }[]

/** Where a value lies on the scale of the meter, as drawn. */
async function scale(page: import('@playwright/test').Page) {
  const box = await boxOf(page.locator('[data-mood-scale]'))
  return (value: number) => ({
    x: box.x + box.height / 2 + ((box.width - box.height) * value) / 100,
    y: box.y + box.height / 2,
  })
}

test('everybody places their own slider, anonymously or with names', async ({
  page,
  boardServer,
}) => {
  await withoutSnapping(page)
  boardServer.has(BOARD, meter('m', { votes: OTHERS }))
  await openBoard(page)
  const at = await scale(page)
  await expect(page.locator('[data-mood-knob="ghost"]')).toHaveCount(1)

  // Anonymous: the pointer is hidden from the others while the slider moves.
  await drag(page, at(20), at(80))
  await expect.poll(() => votes(boardServer).length).toBe(OTHERS.length + 1)
  expect(boardServer.hiddenCursors(BOARD)).toBe(1)
  const mine = votes(boardServer).find(
    (vote) => !OTHERS.some((other) => other.key === vote.key),
  )
  expect(mine?.value).toBeGreaterThanOrEqual(78)
  expect(mine?.value).toBeLessThanOrEqual(82)
  expect(mine).not.toHaveProperty('name')
  await expect(page.locator('[data-mood-knob="ghost"]')).toHaveCount(0)
  await expect(page.locator('[data-mood-knob="mine"]')).toHaveCount(1)
  await page.mouse.move(10, 300)
  await page.screenshot({ path: 'test-results/mood-meter.png' })

  // Moving it again keeps one slider.
  await drag(page, at(80), at(55))
  await expect
    .poll(
      () => votes(boardServer).find((vote) => vote.key === mine!.key)?.value,
    )
    .toBeLessThan(60)
  expect(votes(boardServer)).toHaveLength(OTHERS.length + 1)

  // Named: selected by its strip, the settings write names from then on.
  const box = await boxOf(element(page, 'm'))
  await page.mouse.click(box.x + box.width / 2, box.y + 8)
  await page.getByRole('button', { name: 'Mood meter settings' }).click()
  await page.getByRole('switch', { name: 'Show names on sliders' }).click()
  await expect
    .poll(
      () =>
        boardServer.elements(BOARD).find((one) => one.id === 'm')?.data?.named,
    )
    .toBe(true)
  await page.screenshot({ path: 'test-results/mood-meter-settings.png' })
  await page.keyboard.press('Escape')
  await page.mouse.click(10, 300)
  await drag(page, at(55), at(30))
  await expect
    .poll(() => votes(boardServer).find((vote) => vote.key === mine!.key)?.name)
    .toBeTruthy()
  await expect(page.locator('[data-mood-knob="mine"] text')).toBeVisible()
})

test('a mood meter in German', async ({ page, boardServer }) => {
  await page.route('**/api/session', (route) =>
    route.fulfill({
      json: {
        account: { ...ada, admin: false, language: 'de' },
        registrationOpen: true,
        oidc: null,
        emailDelivery: false,
        videos: true,
      },
      headers: { 'Set-Cookie': 'XSRF-TOKEN=e2e-token; Path=/; SameSite=Lax' },
    }),
  )
  boardServer.has(BOARD, meter('m', { votes: OTHERS }))
  await openBoard(page)
  const box = await boxOf(element(page, 'm'))
  await page.mouse.click(box.x + box.width / 2, box.y + 8)
  await page
    .getByRole('button', { name: 'Einstellungen des Stimmungsbarometers' })
    .click()
  await expect(page.getByRole('slider', { name: 'Dein Regler' })).toBeVisible()
  await expect(
    page.getByRole('switch', { name: 'Namen an den Reglern zeigen' }),
  ).toBeVisible()
  await page.waitForTimeout(500)
  await page.screenshot({ path: 'test-results/mood-meter-settings-de.png' })
})
