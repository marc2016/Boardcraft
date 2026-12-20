import type { Page } from '@playwright/test'

import {
  centreOf,
  clickAt,
  element,
  elements,
  openBoard,
  selectionBar,
} from './board'
import type { StoredElement } from './boardServer'
import { expect, test } from './fixtures'

/** A blue preview picture, 191 × 100 pixels. */
const TEASER = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAL8AAABkCAIAAABYcXa9AAAAyElEQVR42u3SQQ0AAAjEsJODOnQiCw/wbVIFy1I9cBMJcA/uwT24B9yDe3AP7gH34B7cg3twD7gH9+Ae3APuwT24B/fgHnAP7sE9uAfcg3twD+7BPeAe3IN7cA+4B/fgHtyDe1TAPbgH9+AecA/uwT24B9yDe3AP7sE94B7cg3twD7gH9+Ae3IN7wD24B/fgHnAP7sE9uAf3gHtwD+7BPeAe3IN7cA/uAffgHtyDe8A9uAf34B5wD+7BPbgH94B7cA/uwT3gHt4WFvAHQ8tYkuUAAAAASUVORK5CYII=',
  'base64',
)

function card(id: string, data: Record<string, unknown> = {}): StoredElement {
  return {
    id,
    type: 'link',
    z: 1,
    version: 1,
    data: {
      x: -160,
      y: -132,
      w: 320,
      h: 288,
      url: 'https://example.com/article',
      title: 'A good read',
      description: 'What it is about, in a sentence or two.',
      site: 'Example',
      image: 'i-teaser',
      favicon: null,
      ...data,
    },
  }
}

/** Answers the board's request for a page as the server would, and counts the requests. */
async function server(page: Page, answer: Record<string, unknown>) {
  const asked: string[] = []
  await page.route('**/api/boards/b-sprint/links', async (route) => {
    const { url } = route.request().postDataJSON() as { url: string }
    asked.push(url)
    await route.fulfill({
      json: {
        url,
        title: '',
        description: '',
        site: new URL(url).hostname,
        image: null,
        favicon: null,
        ...answer,
      },
    })
  })
  await page.route('**/api/images/i-teaser', (route) =>
    route.fulfill({ contentType: 'image/png', body: TEASER }),
  )
  return asked
}

/** Every request this page makes to the linked site. */
function siteRequests(page: Page): string[] {
  const seen: string[] = []
  page.on('request', (request) => {
    if (new URL(request.url()).hostname.endsWith('example.com')) {
      seen.push(request.url())
    }
  })
  return seen
}

async function paste(page: Page, text: string) {
  await page.evaluate((text) => {
    const data = new DataTransfer()
    data.setData('text/plain', text)
    // Firefox leaves out the data given to a ClipboardEvent made by a page.
    const event = new Event('paste', { bubbles: true, cancelable: true })
    Object.defineProperty(event, 'clipboardData', { value: data })
    document.dispatchEvent(event)
  }, text)
}

test.describe('link cards', () => {
  test('a card added from the toolbar shows the page the server read', async ({
    page,
    boardServer,
  }) => {
    const asked = await server(page, {
      title: 'A good read',
      description: 'What it is about',
      site: 'Example',
      image: 'i-teaser',
    })
    const site = siteRequests(page)
    await openBoard(page)

    await page.getByRole('button', { name: 'Link', exact: true }).click()
    await page.getByLabel('Address').fill('javascript:alert(1)')
    await page.getByRole('button', { name: 'Add link' }).click()
    await expect(page.getByRole('alert')).toContainText('Only web addresses')
    await page.getByLabel('Address').fill('https://example.com/article')
    await page.getByRole('button', { name: 'Add link' }).click()

    await expect(elements(page, 'link')).toHaveCount(1)
    await expect(elements(page, 'link')).toContainText('A good read')
    await expect(elements(page, 'link')).toContainText('What it is about')
    await expect(page.locator('[data-slot="link-picture"]')).toHaveAttribute(
      'href',
      /i-teaser/,
    )
    expect(asked).toEqual(['https://example.com/article'])
    await expect
      .poll(() => boardServer.elements('b-sprint')[0]?.data?.url)
      .toBe('https://example.com/article')
    // The browser never asks the linked site.
    expect(site).toHaveLength(0)
    await page.screenshot({ path: 'test-results/link-card.png' })
  })

  test('a pasted address becomes a card, a pasted video link a video', async ({
    page,
  }) => {
    await server(page, {})
    await page.route('**/api/boards/b-sprint/videos', (route) =>
      route.fulfill({
        json: {
          provider: 'youtube',
          video: 'dQw4w9WgXcQ',
          hash: null,
          start: 0,
          title: 'A song',
          image: null,
          width: null,
          height: null,
        },
      }),
    )
    await openBoard(page)

    await paste(page, 'https://docs.example.com/guide')
    await expect(elements(page, 'link')).toHaveCount(1)
    // Without anything read from the page, the card shows the domain and the address.
    await expect(elements(page, 'link')).toContainText('docs.example.com')
    await expect(elements(page, 'link')).toContainText(
      'https://docs.example.com/guide',
    )

    await paste(page, 'https://youtu.be/dQw4w9WgXcQ')
    await expect(elements(page, 'video')).toHaveCount(1)
    await expect(elements(page, 'link')).toHaveCount(1)

    // Text that is no address is no card.
    await paste(page, 'see https://example.com')
    await page.waitForTimeout(300)
    await expect(elements(page, 'link')).toHaveCount(1)
  })

  test('the open button opens the page in a new tab, for viewers too', async ({
    page,
    boardServer,
  }) => {
    boardServer.has('b-sprint', card('c'))
    await server(page, {})
    await openBoard(page)
    const button = page.getByRole('link', {
      name: 'Open A good read in a new tab',
    })
    await expect(button).toHaveAttribute('href', 'https://example.com/article')
    await expect(button).toHaveAttribute('target', '_blank')
    await expect(button).toHaveAttribute('rel', 'noopener noreferrer')
    await page
      .context()
      .route('https://example.com/**', (route) =>
        route.fulfill({ contentType: 'text/html', body: '<title>Hi</title>' }),
      )
    const [tab] = await Promise.all([
      page.context().waitForEvent('page'),
      button.click(),
    ])
    await expect(tab).toHaveURL('https://example.com/article')
    // The board stays as it is.
    await expect(elements(page, 'link')).toHaveCount(1)
  })

  test('editors change the address, and undo brings the old card back', async ({
    page,
    boardServer,
  }) => {
    boardServer.has('b-sprint', card('c'))
    await server(page, { title: 'Another page', site: 'Other' })
    await openBoard(page)

    await clickAt(page, await centreOf(element(page, 'c')))
    await selectionBar(page).getByRole('button', { name: 'Edit link' }).click()
    await expect(page.getByLabel('Address')).toHaveValue(
      'https://example.com/article',
    )
    await page.getByLabel('Address').fill('https://example.org/other')
    await page.getByRole('button', { name: 'Save' }).click()

    await expect(elements(page, 'link')).toContainText('Another page')
    await expect
      .poll(() => boardServer.elements('b-sprint')[0]?.data?.url)
      .toBe('https://example.org/other')
    await page.keyboard.press('ControlOrMeta+z')
    await expect(elements(page, 'link')).toContainText('A good read')

    // A double click opens the same dialog.
    await page.mouse.dblclick(
      ...(Object.values(await centreOf(element(page, 'c'))) as [
        number,
        number,
      ]),
    )
    await expect(page.getByLabel('Address')).toHaveValue(
      'https://example.com/article',
    )
  })
})
