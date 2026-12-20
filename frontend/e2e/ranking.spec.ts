import { boxOf, drag, element, openBoard, withoutSnapping } from './board'
import { type BoardServer, type StoredElement } from './boardServer'
import { expect, test } from './fixtures'

/** Rankings (#391): sorted together, or each person on their own with a combined result. */

const BOARD = 'b-sprint'

const TEXTS = ['Pricing page', 'Search', 'Onboarding', 'Dark mode', 'Exports']

function ranking(data: Record<string, unknown> = {}): StoredElement {
  return {
    id: 'r',
    type: 'ranking',
    z: 1,
    version: 1,
    data: {
      x: -160,
      y: -160,
      w: 320,
      color: 'blue',
      title: 'What do we build next?',
      entries: TEXTS.map((text, index) => ({ id: `e${index}`, text })),
      top: 3,
      ranks: [],
      ...data,
    },
  }
}

const texts = (boardServer: BoardServer) =>
  (
    (boardServer.elements(BOARD).find((one) => one.id === 'r')?.data?.entries ??
      []) as { text: string }[]
  ).map((entry) => entry.text)

/** The middle of a row of the ranking as drawn, and a point just inside its top. */
async function row(page: import('@playwright/test').Page, entry: string) {
  const box = await boxOf(
    page.locator(`[data-type="ranking"] [data-entry="${entry}"] rect`).first(),
  )
  return {
    middle: { x: box.x + box.width / 2, y: box.y + box.height / 2 },
    top: { x: box.x + box.width / 2, y: box.y + 3 },
  }
}

test('an entry dragged moves for everybody', async ({ page, boardServer }) => {
  await withoutSnapping(page)
  boardServer.has(BOARD, ranking())
  await openBoard(page)
  await expect(element(page, 'r')).toBeVisible()

  const from = await row(page, 'e3')
  const to = await row(page, 'e0')
  await drag(page, from.middle, to.top)

  await expect
    .poll(() => texts(boardServer))
    .toEqual(['Dark mode', 'Pricing page', 'Search', 'Onboarding', 'Exports'])
  await page.mouse.move(10, 300)
  await page.screenshot({ path: 'test-results/ranking-shared.png' })
})

test('everyone sorts on their own and sees the result', async ({
  page,
  boardServer,
}) => {
  await withoutSnapping(page)
  boardServer.has(
    BOARD,
    ranking({
      own: true,
      ranks: [
        { key: '1'.repeat(32), order: ['e1', 'e0', 'e2', 'e3', 'e4'] },
        { key: '2'.repeat(32), order: ['e1', 'e2', 'e0', 'e4', 'e3'] },
      ],
    }),
  )
  await openBoard(page)
  await expect(element(page, 'r')).toHaveAttribute('data-view', 'mine')

  const from = await row(page, 'e4')
  const to = await row(page, 'e0')
  await drag(page, from.middle, to.top)
  await expect
    .poll(
      () =>
        (
          (boardServer.elements(BOARD).find((one) => one.id === 'r')?.data
            ?.ranks ?? []) as unknown[]
        ).length,
    )
    .toBe(3)
  // Anonymous: the others did not see the pointer while it sorted.
  expect(boardServer.hiddenCursors(BOARD)).toBeGreaterThanOrEqual(1)

  await page.locator('[data-slot="ranking-chip"]').click()
  await expect(element(page, 'r')).toHaveAttribute('data-view', 'result')
  await expect(page.locator('[data-slot="ranking-subline"]')).toHaveText(
    '3 people sorted',
  )
  await page.mouse.move(10, 300)
  await page.screenshot({ path: 'test-results/ranking-result.png' })
})
