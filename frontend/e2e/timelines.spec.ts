import {
  canvas,
  centreOf,
  clickAt,
  drag,
  element,
  middle,
  openBoard,
  withoutSnapping,
} from './board'
import type { NoteElement, TimelineElement } from '../src/whiteboard/model'
import { timelineWrites } from '../src/whiteboard/timelineLayout'
import { note, type BoardServer, type StoredElement } from './boardServer'
import { ada, expect, test } from './fixtures'

/** Timelines with milestones, phases and notes at their dates (#389). */

const BOARD = 'b-sprint'

const timelines = (boardServer: BoardServer) =>
  boardServer.elements(BOARD).filter((element) => element.type === 'timeline')

type Data = {
  x: number
  y: number
  w: number
  start: string
  end: string
  scale: string
  milestones: { id: string; title: string; date: string }[]
  phases: {
    id: string
    title: string
    from: string
    to: string
    lane: number
  }[]
  dated?: { timeline: string; date: string }
}

const stored = (boardServer: BoardServer, id: string): Data =>
  (boardServer.elements(BOARD).find((element) => element.id === id)?.data ??
    {}) as unknown as Data

/** Days between two dates. */
const days = (from: string, to: string) =>
  (Date.parse(to) - Date.parse(from)) / 86_400_000

test('places a timeline, sets its range, scale, milestones and phases, and takes notes at their dates', async ({
  page,
  boardServer,
}) => {
  await withoutSnapping(page)
  boardServer.has(
    BOARD,
    note('a', { x: -400, y: 420, w: 144, h: 144, text: 'Kick-off' }),
  )
  await openBoard(page)
  const origin = middle(page)

  // Z and a click place a timeline over six months, in months, selected.
  await canvas(page).focus()
  await page.keyboard.press('z')
  await clickAt(page, { x: origin.x - 520, y: origin.y - 300 })
  await expect.poll(() => timelines(boardServer).length).toBe(1)
  const id = timelines(boardServer)[0].id
  expect(stored(boardServer, id).scale).toBe('month')
  expect(
    days(stored(boardServer, id).start, stored(boardServer, id).end),
  ).toBeGreaterThan(178)

  // The settings set the scale, the range, a milestone and a phase.
  await page.getByRole('button', { name: 'Timeline settings' }).click()
  const settings = page.getByRole('dialog', { name: 'Timeline settings' })
  await settings.getByRole('button', { name: 'Weeks' }).click()
  await settings.getByLabel('Start').fill('2026-12-01')
  await settings.getByLabel('End').fill('2027-01-31')
  await settings.getByRole('button', { name: 'Add milestone' }).click()
  const title = settings.getByRole('textbox', { name: 'Title' }).first()
  await title.fill('Launch')
  await title.press('Enter')
  await settings.getByLabel('Date', { exact: true }).fill('2027-01-15')
  await settings.getByRole('button', { name: 'Add phase' }).click()
  const phase = settings.locator('[data-slot="timeline-phase-row"]')
  await phase.getByRole('textbox', { name: 'Title' }).fill('Build')
  await phase.getByRole('textbox', { name: 'Title' }).press('Enter')
  await phase.getByLabel('From').fill('2026-12-07')
  await phase.getByLabel('To', { exact: true }).fill('2026-12-31')
  await expect
    .poll(() => {
      const data = stored(boardServer, id)
      return [
        data.scale,
        data.start,
        data.end,
        data.milestones.map((each) => [each.title, each.date]),
        data.phases.map((each) => [each.title, each.from, each.to]),
      ]
    })
    .toEqual([
      'week',
      '2026-12-01',
      '2027-01-31',
      [['Launch', '2027-01-15']],
      [['Build', '2026-12-07', '2026-12-31']],
    ])
  // A click on the empty board closes the settings.
  await page.mouse.click(60, 700)
  await expect(settings).toBeHidden()

  // 62 days of 16 and the margins.
  await expect.poll(() => stored(boardServer, id).w).toBe(62 * 16 + 64)
  const box = (await element(page, id).boundingBox())!
  const scale = box.width / (62 * 16 + 64)
  const xOf = (date: string) =>
    box.x + scale * (32 + (days('2026-12-01', date) + 0.5) * 16)

  // A note let go over 4 January belongs to it; it is grabbed where the timeline does not cover it.
  const free = (await element(page, 'a').boundingBox())!
  await drag(
    page,
    { x: free.x + free.width / 2, y: free.y + free.height - 12 },
    {
      x: xOf('2027-01-04'),
      y: box.y + box.height - 60 * scale,
    },
  )
  await expect
    .poll(() => stored(boardServer, 'a').dated)
    .toEqual({ timeline: id, date: '2027-01-04' })
  await page.screenshot({ path: 'test-results/timeline.png' })

  // The milestone is dragged by a week.
  const axisY = box.y + scale * (16 + 30 + 14)
  await drag(
    page,
    { x: xOf('2027-01-15'), y: axisY },
    { x: xOf('2027-01-22'), y: axisY },
  )
  await expect
    .poll(() => stored(boardServer, id).milestones[0].date)
    .toBe('2027-01-22')

  // Moving the start a week earlier moves the note along to the right; its date stays.
  const before = stored(boardServer, 'a').x
  await clickAt(page, { x: box.x + 10 * scale, y: box.y + box.height - 10 })
  await page.getByRole('button', { name: 'Timeline settings' }).click()
  await page
    .getByRole('dialog', { name: 'Timeline settings' })
    .getByLabel('Start')
    .fill('2026-11-24')
  await expect.poll(() => stored(boardServer, 'a').x).toBe(before + 7 * 16)
  expect(stored(boardServer, 'a').dated?.date).toBe('2027-01-04')
  // A click on the empty board closes the settings.
  await page.mouse.click(60, 700)

  // Dragged off, the note is free again.
  const grown = (await element(page, id).boundingBox())!
  await drag(page, await centreOf(element(page, 'a')), {
    x: grown.x + 120,
    y: Math.min(grown.y + grown.height + 120, origin.y * 2 - 120),
  })
  await expect.poll(() => stored(boardServer, 'a').dated).toBeUndefined()
})

/** A roadmap over this winter, laid out as the store would lay it out. */
function roadmap(words: {
  milestones: string[]
  phases: string[]
  notes: string[]
}): StoredElement[] {
  const timeline = {
    id: 't',
    type: 'timeline',
    z: 1,
    version: 1,
    data: {
      x: -560,
      y: -260,
      w: 0,
      h: 0,
      start: '2026-12-01',
      end: '2027-03-31',
      scale: 'week',
      color: 'blue',
      milestones: [
        { id: 'm1', title: words.milestones[0], date: '2026-12-18' },
        { id: 'm2', title: words.milestones[1], date: '2027-02-12' },
        { id: 'm3', title: words.milestones[2], date: '2027-03-24' },
      ],
      phases: [
        {
          id: 'p1',
          title: words.phases[0],
          from: '2026-12-01',
          to: '2026-12-31',
          lane: 0,
        },
        {
          id: 'p2',
          title: words.phases[1],
          from: '2027-01-04',
          to: '2027-02-12',
          lane: 0,
        },
        {
          id: 'p3',
          title: words.phases[2],
          from: '2027-02-15',
          to: '2027-03-31',
          lane: 1,
        },
      ],
    },
  } as TimelineElement
  const dates = ['2026-12-10', '2026-12-14', '2027-01-20', '2027-03-05']
  const colors = ['yellow', 'pink', 'blue', 'green'] as const
  const notes = dates.map(
    (date, index) =>
      ({
        id: `n${index}`,
        type: 'note',
        z: 2 + index,
        version: 1,
        data: {
          x: 0,
          y: 0,
          w: 144,
          h: 144,
          color: colors[index],
          text: words.notes[index],
          dated: { timeline: 't', date },
        },
      }) as NoteElement,
  )
  const byId = new Map<string, StoredElement>(
    [timeline, ...notes].map((each) => [
      each.id,
      each as unknown as StoredElement,
    ]),
  )
  for (const write of timelineWrites(timeline, notes)) {
    byId.set(write.id, write as unknown as StoredElement)
  }
  return [...byId.values()]
}

test('a roadmap on a timeline', async ({ page, boardServer }) => {
  boardServer.has(
    BOARD,
    ...roadmap({
      milestones: ['Beta', 'Launch', 'Review'],
      phases: ['Discovery', 'Build', 'Roll-out'],
      notes: ['Interviews', 'Personas', 'API ready', 'Pricing page'],
    }),
  )
  await openBoard(page)
  await expect(element(page, 't')).toBeVisible()
  await expect(element(page, 'n2')).toBeVisible()
  await page.waitForTimeout(400)
  await page.screenshot({ path: 'test-results/timeline-roadmap.png' })
})

test('a timeline in German', async ({ page, boardServer }) => {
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
    ...roadmap({
      milestones: ['Beta', 'Marktstart', 'Rückblick'],
      phases: ['Erkundung', 'Bauen', 'Einführung'],
      notes: ['Interviews', 'Personas', 'API fertig', 'Preisseite'],
    }),
  )
  await openBoard(page)
  const box = (await element(page, 't').boundingBox())!
  await page.mouse.click(box.x + 20, box.y + box.height - 12)
  await page
    .getByRole('button', { name: 'Einstellungen des Zeitstrahls' })
    .click()
  await expect(page.getByRole('button', { name: 'Wochen' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await page.waitForTimeout(400)
  await page.screenshot({ path: 'test-results/timeline-settings-de.png' })
  await page.mouse.click(60, 700)
  await page.waitForTimeout(300)
  await page.screenshot({ path: 'test-results/timeline-de.png' })
})
