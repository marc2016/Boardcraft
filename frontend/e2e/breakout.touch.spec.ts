import { boxOf, openBoard } from './board'
import { room } from './boardServer'
import { ada, expect, test } from './fixtures'

/** The breakout bar (#270) on a phone or tablet. */

test('the bar keeps the room name readable and every button in reach (#295)', async ({
  page,
  boardServer,
}) => {
  boardServer.has(
    'b-sprint',
    room('r1', { x: 0, y: 0, w: 1200, h: 800, label: 'Gruppe Nord-Ost' }),
    room('r2', { x: 1300, y: 0, w: 1200, h: 800, label: 'Gruppe Süd' }),
  )
  boardServer.hasBreakout('b-sprint', {
    state: 'running',
    rooms: ['r1', 'r2'],
    members: [{ person: ada.id, name: ada.name, room: 'r1' }],
    timerRun: null,
    startedBy: null,
  })
  await openBoard(page)

  const bar = page.locator('[data-slot="breakout-bar"]')
  await expect(bar).toContainText('You’re in Gruppe Nord-Ost')
  const name = bar.locator('[data-slot="breakout-room"]')
  await expect
    .poll(() => name.evaluate((span) => span.scrollWidth <= span.clientWidth))
    .toBe(true)
  const width = page.viewportSize()!.width
  for (const button of await bar.getByRole('button').all()) {
    const box = await boxOf(button)
    expect(box.x + box.width).toBeLessThanOrEqual(width)
  }
  await expect(
    bar.getByRole('button', { name: 'Bring everyone back' }),
  ).toBeVisible()
})
