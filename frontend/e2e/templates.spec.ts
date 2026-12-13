import type { Page, Route } from '@playwright/test'

import {
  expect,
  expectFocusRing,
  mainContent,
  mainNavigation,
  test,
} from './fixtures'

type Template = {
  id: string
  name: string
  description: string
  author: { id: string; name: string } | null
  mine: boolean
  sourceBoardId: string | null
  publishedAt: string
  updatedAt: string
  previewVersion: number | null
  average: number | null
  ratingCount: number
  myStars: number | null
}

function template(changes: Partial<Template>): Template {
  return {
    id: 't-retro',
    name: 'Team retrospective',
    description: 'Start, stop, keep: one column each.',
    author: { id: 'u-grace', name: 'Grace Hopper' },
    mine: false,
    sourceBoardId: null,
    publishedAt: '2026-12-05T10:00:00Z',
    updatedAt: '2026-12-05T10:00:00Z',
    previewVersion: null,
    average: null,
    ratingCount: 0,
    myStars: null,
    ...changes,
  }
}

/** Answers `/api/templates` from a list; ratings and new boards are worked out as the server would. */
async function mockTemplates(page: Page, templates: Template[]) {
  const created: { id: string; name: string }[] = []
  await page.route(/\/api\/templates(\/.*)?$/, async (route: Route) => {
    const request = route.request()
    const [, , id, part] = new URL(request.url()).pathname.split('/').slice(1)
    const found = templates.find((entry) => entry.id === id)
    if (id === undefined) {
      return route.fulfill({ json: templates })
    }
    if (part === 'rating' && found) {
      const stars =
        request.method() === 'PUT'
          ? (request.postDataJSON() as { stars: number }).stars
          : null
      found.myStars = stars
      found.ratingCount = stars === null ? 0 : 1
      found.average = stars
      return route.fulfill({ json: found })
    }
    if (part === 'boards' && found) {
      const board = {
        id: `b-from-${id}`,
        name: (request.postDataJSON() as { name: string }).name,
      }
      created.push(board)
      return route.fulfill({ status: 201, json: board })
    }
    return route.fulfill({ status: 404 })
  })
  return created
}

test.describe('templates', () => {
  test('lists templates as tiles, best rated first, and rates one with the keyboard', async ({
    page,
    browserName,
  }) => {
    await mockTemplates(page, [
      template({}),
      template({
        id: 't-planning',
        name: 'Sprint planning',
        description: 'Goals, capacity and risks.',
        average: 4.5,
        ratingCount: 2,
      }),
    ])
    await page.goto('/')

    await mainNavigation(page).getByRole('link', { name: 'Templates' }).click()

    await expect(
      mainContent(page).getByRole('heading', { level: 1, name: 'Templates' }),
    ).toBeVisible()
    const tiles = page
      .getByRole('list', { name: 'Templates' })
      .getByRole('listitem')
    await expect(tiles).toHaveCount(2)
    await expect(tiles.first()).toHaveAccessibleName('Sprint planning')
    await expect(tiles.first()).toContainText('4.5 · 2 ratings')

    const stars = page.getByRole('radiogroup', {
      name: 'Your rating of Team retrospective',
    })
    await stars.getByRole('radio', { name: '3 stars' }).click()
    await expect(stars.getByRole('radio', { name: '3 stars' })).toBeChecked()
    await page.keyboard.press('ArrowRight')
    await expect(stars.getByRole('radio', { name: '4 stars' })).toBeChecked()
    // Firefox shows no ring when an arrow key moves the focus after a click,
    // only once the keyboard alone brought it there.
    if (browserName !== 'firefox') {
      await expectFocusRing(stars.getByRole('radio', { name: '4 stars' }))
    }
    await expect(
      page.getByRole('listitem', { name: 'Team retrospective' }),
    ).toContainText('4 · 1 rating')
  })

  test('shows a larger picture and starts a board from a template', async ({
    page,
  }) => {
    const created = await mockTemplates(page, [template({})])
    await page.goto('/templates')

    await page.getByRole('button', { name: 'Show Team retrospective' }).click()
    const shown = page.getByRole('dialog', { name: 'Team retrospective' })
    await expect(shown).toContainText('By Grace Hopper')
    await shown.getByRole('button', { name: 'Use template' }).click()

    const dialog = page.getByRole('dialog', {
      name: 'Start a board from this template',
    })
    await dialog.getByLabel('Name').fill('Retro March')
    await dialog.getByRole('button', { name: 'Create board' }).click()

    await expect(page).toHaveURL(/\/b\/b-from-t-retro$/)
    expect(created).toEqual([{ id: 'b-from-t-retro', name: 'Retro March' }])
  })
})
