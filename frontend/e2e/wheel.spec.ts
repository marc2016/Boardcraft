import { boxOf, element, openBoard, withoutSnapping } from './board'
import { type BoardServer, type StoredElement } from './boardServer'
import { ada, expect, test } from './fixtures'

/** Wheels of fortune (#388): the server picks, the wheel turns and stops on the pick. */

const BOARD = 'b-sprint'

const NAMES = ['Ada', 'Bob', 'Cyd', 'Dana', 'Eli', 'Finn', 'Gus', 'Hanne']

function wheel(id: string, data: Record<string, unknown> = {}): StoredElement {
  return {
    id,
    type: 'wheel',
    z: 1,
    version: 1,
    data: {
      x: -200,
      y: -230,
      w: 400,
      h: 460,
      entries: NAMES.map((text, index) => ({ id: `e${index}`, text })),
      ...data,
    },
  }
}

const stored = (boardServer: BoardServer) =>
  boardServer.elements(BOARD).find((one) => one.id === 'w')?.data as
    { spin?: { winner: string }; out?: string[] } | undefined

/** The middle of the disc, where the spin button is. */
async function hub(page: import('@playwright/test').Page) {
  const box = await boxOf(page.locator('[data-wheel-hub] circle'))
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}

test('a wheel spins for everybody and stops on the server’s pick', async ({
  page,
  boardServer,
}) => {
  await withoutSnapping(page)
  boardServer.has(BOARD, wheel('w'))
  await openBoard(page)
  await expect(page.locator('[data-wheel-slice]')).toHaveCount(NAMES.length)
  await page.mouse.move(10, 300)
  await page.screenshot({ path: 'test-results/wheel.png' })

  const middle = await hub(page)
  await page.mouse.click(middle.x, middle.y)
  await expect.poll(() => stored(boardServer)?.spin?.winner).toBeTruthy()
  const winner = NAMES[Number(stored(boardServer)!.spin!.winner.slice(1))]

  // It turns: the line below names nobody until it stops.
  await expect(page.locator('[data-wheel-line]')).toHaveCount(0)
  await page.waitForTimeout(1200)
  await page.screenshot({ path: 'test-results/wheel-spinning.png' })
  await expect(page.locator('[data-wheel-line="pick"]')).toHaveText(winner, {
    timeout: 8000,
  })
  await page.screenshot({ path: 'test-results/wheel-picked.png' })

  // The pointer at the top lies on the winner's slice.
  const pointer = await boxOf(page.locator('[data-wheel-pointer]'))
  const under = await page.evaluate(
    ([x, y]) =>
      document
        .elementsFromPoint(x, y)
        .map((one) => one.getAttribute('data-wheel-slice'))
        .find((id) => id !== null) ?? null,
    [pointer.x + pointer.width / 2, pointer.y + pointer.height + 6],
  )
  expect(under).toBe(stored(boardServer)!.spin!.winner)
})

test('the wheel’s settings fill it and take picks out', async ({
  page,
  boardServer,
}) => {
  await withoutSnapping(page)
  boardServer.has(BOARD, wheel('w', { entries: [] }))
  await openBoard(page)
  const box = await boxOf(element(page, 'w'))
  await page.mouse.click(box.x + 12, box.y + 12)
  await page.getByRole('button', { name: 'Wheel settings' }).click()
  await page.getByLabel('Entries').fill(NAMES.slice(0, 4).join('\n'))
  await page.getByRole('button', { name: 'Add people on the board' }).click()
  await page.getByRole('switch', { name: 'Each only once' }).click()
  await expect.poll(() => stored(boardServer)).toMatchObject({ once: true })
  await expect(page.getByText('5 of 5 left')).toBeVisible()
  await page.screenshot({ path: 'test-results/wheel-settings.png' })
})

test('a wheel in German', async ({ page, boardServer }) => {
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
  boardServer.has(BOARD, wheel('w', { once: true }))
  await openBoard(page)
  const box = await boxOf(element(page, 'w'))
  await page.mouse.click(box.x + 12, box.y + 12)
  await page
    .getByRole('button', { name: 'Einstellungen des Glücksrads' })
    .click()
  await expect(page.getByLabel('Einträge')).toBeVisible()
  await expect(
    page.getByRole('switch', { name: 'Jeden nur einmal' }),
  ).toBeChecked()
  await page.waitForTimeout(500)
  await page.screenshot({ path: 'test-results/wheel-settings-de.png' })
})

test('the hint of an empty wheel is whole in German (#406)', async ({
  page,
  boardServer,
}) => {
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
  boardServer.has(BOARD, wheel('w', { entries: [] }))
  await openBoard(page)
  const hint = page.locator('[data-wheel-line="hint"]')
  await expect(hint).toHaveText('Füge Einträge hinzu, um zu drehen')
  // It is no wider than the wheel. (WebKit places the box of a centred SVG
  // text wrongly, so only the widths are compared.)
  const box = await boxOf(element(page, 'w'))
  const line = await boxOf(hint)
  expect(line.width).toBeLessThanOrEqual(box.width)
})
