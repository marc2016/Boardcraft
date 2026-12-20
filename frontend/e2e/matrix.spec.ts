import {
  boxOf,
  canvas,
  centreOf,
  clickAt,
  drag,
  element,
  history,
  middle,
  openBoard,
  withoutSnapping,
} from './board'
import { note, type BoardServer } from './boardServer'
import { ada, expect, test } from './fixtures'

/** 2×2 matrices that sticky notes are dropped into (#387). */

const BOARD = 'b-sprint'

type Data = {
  x: number
  y: number
  w: number
  h: number
  xAxis: string
  yAxis: string
  quadrants: { title: string; color?: string }[]
}

const matrices = (boardServer: BoardServer) =>
  boardServer.elements(BOARD).filter((element) => element.type === 'matrix')

/** The data of a stored element, as far as these tests read it. */
const stored = (boardServer: BoardServer, id: string): Data =>
  (boardServer.elements(BOARD).find((element) => element.id === id)?.data ??
    {}) as unknown as Data

const counts = (page: import('@playwright/test').Page) =>
  page.locator('[data-slot="matrix-count"]').allTextContents()

test('places a matrix, takes notes in, moves them along, and changes its template and titles', async ({
  page,
  boardServer,
}) => {
  await withoutSnapping(page)
  boardServer.has(
    BOARD,
    note('a', { x: -700, y: -300, w: 144, h: 144, text: 'Dark mode' }),
    note('b', { x: -700, y: -100, w: 144, h: 144, text: 'Rewrite' }),
    note('c', { x: -700, y: 100, w: 144, h: 144, text: 'Tooltips' }),
  )
  await openBoard(page)
  // Room beside the notes for a whole matrix.
  for (let step = 0; step < 3; step++) {
    await history(page).getByRole('button', { name: 'Zoom out' }).click()
  }
  const beside = await centreOf(element(page, 'b'))

  // X and a click place an "Effort / value" matrix, its middle at the click.
  await canvas(page).focus()
  await page.keyboard.press('x')
  await clickAt(page, {
    x: Math.min(beside.x + 400, page.viewportSize()!.width - 320),
    y: beside.y,
  })
  await expect.poll(() => matrices(boardServer).length).toBe(1)
  const id = matrices(boardServer)[0].id
  const data = stored(boardServer, id)
  expect(data).toMatchObject({ xAxis: 'Effort', yAxis: 'Value' })
  expect(data.quadrants.map((quadrant) => quadrant.title)).toEqual([
    'Quick wins',
    'Big bets',
    'Fill-ins',
    'Time sinks',
  ])
  await expect.poll(() => counts(page)).toEqual(['0', '0', '0', '0'])

  // Notes dropped into quadrants stay where they are let go, and are counted.
  const box = await boxOf(element(page, id))
  const band = 44
  // Every point used below lies inside the window: Firefox drops what lies outside it.
  expect(box.x + box.width).toBeLessThan(page.viewportSize()!.width)
  expect(box.x).toBeGreaterThan((await boxOf(element(page, 'b'))).x + 150)
  const zoomNow = box.width / data.w
  const at = (fx: number, fy: number) => ({
    x: box.x + band * zoomNow + (box.width - band * zoomNow) * fx,
    y: box.y + (box.height - band * zoomNow) * fy,
  })
  await drag(page, await centreOf(element(page, 'a')), at(0.2, 0.3))
  await drag(page, await centreOf(element(page, 'b')), at(0.85, 0.8))
  await drag(page, await centreOf(element(page, 'c')), at(0.3, 0.15))
  await expect.poll(() => counts(page)).toEqual(['2', '0', '0', '1'])
  const dropped = stored(boardServer, 'a')
  const where = await centreOf(element(page, 'a'))
  expect(where.x).toBeCloseTo(at(0.2, 0.3).x, -1)
  expect(where.y).toBeCloseTo(at(0.2, 0.3).y, -1)
  await page.screenshot({ path: 'test-results/matrix-notes.png' })

  // Inside a quadrant the board stays free: a drag there draws a selection frame and moves nothing.
  await drag(page, at(0.6, 0.6), at(0.7, 0.7))
  expect(stored(boardServer, id).x).toBe(data.x)

  // Moving the matrix by its axis band moves its notes along.
  await drag(
    page,
    { x: box.x + 20, y: box.y + box.height / 2 },
    { x: box.x + 120, y: box.y + box.height / 2 + 40 },
  )
  const zoom = box.width / data.w
  await expect
    .poll(() => stored(boardServer, id).x)
    .toBeCloseTo(data.x + 100 / zoom, -1)
  const shift = {
    x: stored(boardServer, id).x - data.x,
    y: stored(boardServer, id).y - data.y,
  }
  await expect
    .poll(() => stored(boardServer, 'a').x)
    .toBeCloseTo(dropped.x + shift.x, 3)
  expect(stored(boardServer, 'a').y).toBeCloseTo(dropped.y + shift.y, 3)
  await expect.poll(() => counts(page)).toEqual(['2', '0', '0', '1'])

  // A template in the bar sets the axes and titles; the notes stay.
  await page.getByRole('button', { name: 'Matrix settings' }).click()
  await page.getByRole('button', { name: 'Urgent / important' }).click()
  await expect
    .poll(() => stored(boardServer, id).quadrants[1]?.title)
    .toBe('Do now')
  expect(stored(boardServer, id).xAxis).toBe('Urgency')
  expect(stored(boardServer, 'a').x).toBeCloseTo(dropped.x + shift.x, 3)
  await page.keyboard.press('Escape')

  // A double click on a title opens it for typing.
  const moved = await boxOf(element(page, id))
  await page.mouse.dblclick(moved.x + (band + 60) * zoom, moved.y + 22 * zoom)
  const field = page.getByRole('textbox', { name: 'Title of the quadrant' })
  await expect(field).toBeFocused()
  await page.keyboard.press('ControlOrMeta+a')
  await page.keyboard.type('Plan it')
  await page.keyboard.press('Tab')
  await expect(field).toHaveValue('Do now')
  await page.keyboard.press('Enter')
  await expect
    .poll(() => stored(boardServer, id).quadrants[0]?.title)
    .toBe('Plan it')

  // Screen readers hear the axes and the counts.
  await expect(
    page.locator('[data-slot="board-content"]').getByText(/^2×2 matrix, /),
  ).toHaveText(
    '2×2 matrix, Urgency across, Importance up; top left: Plan it, 2 notes; top right: Do now, 0 notes; bottom left: Drop, 0 notes; bottom right: Delegate, 1 note',
  )
})

test('a matrix in German, for the pull request', async ({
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
  boardServer.has(
    BOARD,
    note('a', { x: -380, y: -300, w: 144, h: 144, text: 'Dunkler Modus' }),
    note('b', { x: -200, y: -250, w: 144, h: 144, text: 'Tooltips' }),
    note('c', { x: 230, y: -280, w: 144, h: 144, text: 'Neue Suche' }),
    note('d', { x: -330, y: 120, w: 144, h: 144, text: 'Logo-Farbe' }),
    note('e', { x: 260, y: 150, w: 144, h: 144, text: 'Alles neu schreiben' }),
  )
  await openBoard(page)
  const origin = middle(page)
  await canvas(page).focus()
  await page.keyboard.press('x')
  await clickAt(page, origin)
  await expect.poll(() => matrices(boardServer).length).toBe(1)
  await expect.poll(() => counts(page)).toEqual(['2', '1', '1', '1'])
  await expect(page.locator('[data-slot="matrix-title"]').first()).toHaveText(
    'Schnelle Erfolge',
  )
  await page.getByRole('button', { name: 'Einstellungen der Matrix' }).click()
  await expect(
    page.getByRole('button', { name: 'Dringend / wichtig' }),
  ).toBeVisible()
  await page.waitForTimeout(400)
  await page.screenshot({ path: 'test-results/matrix-de.png' })
})
