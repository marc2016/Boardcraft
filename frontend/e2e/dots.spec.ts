import {
  boxOf,
  centreOf,
  drag,
  element,
  openBoard,
  withoutSnapping,
} from './board'
import { note, type BoardServer, type StoredElement } from './boardServer'
import { ada, expect, test } from './fixtures'

/** Dot pools for dot voting (#314). */

const BOARD = 'b-sprint'

function pool(id: string, data: Record<string, unknown> = {}): StoredElement {
  return {
    id,
    type: 'dotpool',
    z: 1,
    version: 1,
    data: {
      x: -420,
      y: -40,
      w: 176,
      h: 176,
      colors: ['blue', 'pink', 'green'],
      ...data,
    },
  }
}

const dots = (boardServer: BoardServer) =>
  boardServer.elements(BOARD).filter((element) => element.type === 'dot')

test('dots are pulled out of a pool onto notes, anonymously or with names', async ({
  page,
  boardServer,
}) => {
  await withoutSnapping(page)
  boardServer.has(
    BOARD,
    pool('p'),
    note('a', { x: -120, y: 0, text: 'Shorter stand-ups' }),
    note('b', { x: 120, y: 0, color: 'green', text: 'Pair on reviews' }),
  )
  await openBoard(page)

  const box = await boxOf(element(page, 'p'))
  const column = box.width / 3
  const pile = (index: number) => ({
    x: box.x + column * (index + 0.5),
    y: box.y + box.height * 0.6,
  })
  const first = await centreOf(element(page, 'a'))
  const second = await centreOf(element(page, 'b'))

  // Anonymous: the pointer is hidden from the others while the dot is pulled.
  const before = boardServer.cursors(BOARD).length
  await drag(page, pile(0), { x: first.x - 20, y: first.y + 30 })
  await expect.poll(() => dots(boardServer).length).toBe(1)
  expect(boardServer.hiddenCursors(BOARD)).toBe(1)
  // Only the move onto the pile, before the press, went out: none on the way to the note.
  expect(boardServer.cursors(BOARD).length).toBeLessThanOrEqual(before + 1)
  expect(dots(boardServer)[0].data).toMatchObject({ color: 'blue' })
  expect(dots(boardServer)[0].data).not.toHaveProperty('name')
  await drag(page, pile(1), { x: first.x + 20, y: first.y + 30 })
  await drag(page, pile(2), { x: second.x, y: second.y + 30 })
  await expect.poll(() => dots(boardServer).length).toBe(3)

  // Named: each new dot carries the name and shows the initials.
  // A click on a pile selects the pool without taking a dot.
  await page.mouse.click(10, 300)
  await page.mouse.click(pile(0).x, pile(0).y)
  await expect(
    page.getByRole('button', { name: 'Dot pool settings' }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Dot pool settings' }).click()
  await page.getByRole('switch', { name: 'Show names on dots' }).click()
  await expect
    .poll(
      () =>
        boardServer.elements(BOARD).find((element) => element.id === 'p')?.data
          ?.named,
    )
    .toBe(true)
  await page.screenshot({ path: 'test-results/dot-pool-settings.png' })
  await page.mouse.click(10, 300)
  await drag(page, pile(1), { x: second.x + 30, y: second.y - 30 })
  await expect.poll(() => dots(boardServer).length).toBe(4)
  const named = dots(boardServer).find((dot) => dot.data?.name !== undefined)
  expect(named?.data?.name).toBeTruthy()
  await page.mouse.click(10, 10)
  await page.screenshot({ path: 'test-results/dot-pool.png' })
})

test('the settings of a pool in German', async ({ page, boardServer }) => {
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
  boardServer.has(BOARD, pool('p', { x: -88, y: 40 }))
  await openBoard(page)
  const box = await boxOf(element(page, 'p'))
  await page.mouse.click(box.x + box.width / 2, box.y + 8)
  await page
    .getByRole('button', { name: 'Einstellungen des Punkte-Pools' })
    .click()
  await expect(
    page.getByRole('switch', { name: 'Namen an den Punkten zeigen' }),
  ).toBeVisible()
  await page.waitForTimeout(500)
  await page.screenshot({ path: 'test-results/dot-pool-settings-de.png' })
})
