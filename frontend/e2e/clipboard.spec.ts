import { canvas, elements, middle, openBoard } from './board'
import { line, note } from './boardServer'
import type { BrowserContext } from '@playwright/test'

import { expect, test } from './fixtures'

/**
 * Lets the page read and write the clipboard. Each browser knows other
 * permissions for it: Firefox none, WebKit only reading.
 */
async function allowClipboard(context: BrowserContext, browserName: string) {
  const permissions: Record<string, string[]> = {
    chromium: ['clipboard-read', 'clipboard-write'],
    webkit: ['clipboard-read'],
  }
  await context.grantPermissions(permissions[browserName] ?? [])
}

test.describe('copy and paste', () => {
  test('notes and the arrow between them go to another board, at the pointer', async ({
    page,
    boardServer,
    context,
    browserName,
  }) => {
    await allowClipboard(context, browserName)
    boardServer.has(
      'b-sprint',
      note('n1', { x: 0, y: 0, text: 'First' }),
      note('n2', { x: 300, y: 0, text: 'Second' }),
      line('l', {
        from: { x: 176, y: 88, element: 'n1', side: 'right' },
        to: { x: 300, y: 88, element: 'n2', side: 'left' },
      }),
    )
    await openBoard(page)
    await canvas(page).focus()
    await page.keyboard.press('ControlOrMeta+a')
    await page.keyboard.press('ControlOrMeta+c')
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      'First\nSecond',
    )

    await openBoard(page, 'b-roadmap')
    const at = { x: middle(page).x + 100, y: middle(page).y + 50 }
    await page.mouse.move(at.x, at.y)
    await page.keyboard.press('ControlOrMeta+v')

    await expect(elements(page, 'note')).toHaveCount(2)
    await expect(elements(page, 'line')).toHaveCount(1)
    await expect
      .poll(() => {
        const stored = boardServer.elements('b-roadmap')
        const notes = stored.filter((e) => e.type === 'note')
        const ends = (stored.find((e) => e.type === 'line')?.data ?? {}) as {
          from?: { element?: string }
          to?: { element?: string }
        }
        return {
          texts: notes.map((e) => e.data?.text).sort(),
          // The three together span 0..476 × 0..176: their middle goes to the pointer.
          first: notes
            .filter((e) => e.data?.text === 'First')
            .map((e) => [e.data?.x, e.data?.y]),
          docked: [ends.from?.element, ends.to?.element].every((id) =>
            notes.some((e) => e.id === id),
          ),
        }
      })
      .toEqual({
        texts: ['First', 'Second'],
        first: [[100 - 238, 50 - 88]],
        docked: true,
      })
    // The originals stay where they were.
    expect(boardServer.elements('b-sprint')).toHaveLength(3)
  })

  test('cut takes the elements away, and paste on the same board brings copies back', async ({
    page,
    boardServer,
    context,
    browserName,
  }) => {
    await allowClipboard(context, browserName)
    boardServer.has('b-sprint', note('n1', { x: 0, y: 0, text: 'Moving' }))
    await openBoard(page)
    await canvas(page).focus()
    await page.keyboard.press('ControlOrMeta+a')
    await page.keyboard.press('ControlOrMeta+x')
    await expect(elements(page, 'note')).toHaveCount(0)
    await page.keyboard.press('ControlOrMeta+v')
    await expect(elements(page, 'note')).toHaveCount(1)
    await expect
      .poll(() => boardServer.elements('b-sprint').map((e) => e.data?.text))
      .toEqual(['Moving'])
  })
})
