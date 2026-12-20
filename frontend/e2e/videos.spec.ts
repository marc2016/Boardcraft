import type { Frame, Page, Request } from '@playwright/test'

import { elements, openBoard, selectionBar } from './board'
import { video } from './boardServer'
import { ada, expect, grace, mockBackend, test as base } from './fixtures'

/** A second browser on the same boards, in which Grace is signed in. */
const test = base.extend<{ other: Page }>({
  other: async ({ browser, baseURL, boardServer }, provide) => {
    const context = await browser.newContext({
      baseURL,
      viewport: { width: 1440, height: 900 },
    })
    const other = await context.newPage()
    await mockBackend(other, {
      boardServer,
      as: { ...grace, email: 'grace@example.com' },
    })
    await providers(other)
    await provide(other)
    await context.close()
  },
})

const PROVIDER_HOSTS =
  /youtube\.com|youtube-nocookie\.com|ytimg\.com|vimeo\.com|vimeocdn\.com|googlevideo\.com/

/**
 * YouTube's privacy-enhanced player, as far as Boardcraft talks to it: it
 * answers the messages of the IFrame API, counts its time while it plays, and
 * notes every command it got in `window.commands`.
 */
const FAKE_PLAYER = `<!doctype html><html><body style="margin:0;background:#000;color:#fff">
<p id="state">player</p>
<script>
  const params = new URLSearchParams(location.search)
  let time = Number(params.get('start') || 0)
  let state = params.get('autoplay') === '1' ? 1 : 2
  let muted = false
  window.commands = []
  const post = (message) => parent.postMessage(JSON.stringify(message), '*')
  const info = () => post({ event: 'infoDelivery', info: { currentTime: time, duration: 300, playerState: state, muted } })
  addEventListener('message', (event) => {
    const data = JSON.parse(event.data)
    if (data.event === 'listening') { post({ event: 'onReady' }); info() }
    if (data.event !== 'command') return
    window.commands.push(data.func)
    if (data.func === 'playVideo') state = 1
    if (data.func === 'pauseVideo') state = 2
    if (data.func === 'seekTo') time = data.args[0]
    if (data.func === 'mute') muted = true
    if (data.func === 'unMute') muted = false
    info()
  })
  setInterval(() => { if (state === 1) time += 0.25; document.getElementById('state').textContent = state + ' ' + time.toFixed(1); info() }, 250)
</script></body></html>`

async function providers(page: Page) {
  await page.route('https://www.youtube-nocookie.com/**', (route) =>
    route.fulfill({ contentType: 'text/html', body: FAKE_PLAYER }),
  )
}

/** Every request this page makes to YouTube, Vimeo or their picture servers. */
function providerRequests(page: Page): Request[] {
  const seen: Request[] = []
  page.on('request', (request) => {
    if (PROVIDER_HOSTS.test(new URL(request.url()).hostname)) {
      seen.push(request)
    }
  })
  return seen
}

function playerFrame(page: Page): Frame | undefined {
  return page
    .frames()
    .find((frame) => frame.url().startsWith('https://www.youtube-nocookie.com'))
}

async function commandsOf(page: Page): Promise<string[]> {
  const frame = playerFrame(page)
  return frame === undefined
    ? []
    : frame.evaluate(
        () => (window as unknown as { commands: string[] }).commands,
      )
}

/** Where the player of the page is, in seconds, or -1 while it has not loaded yet. */
async function timeOf(page: Page): Promise<number> {
  const frame = playerFrame(page)
  if (frame === undefined) {
    return -1
  }
  const text = await frame
    .locator('#state')
    .textContent({ timeout: 1000 })
    .catch(() => null)
  return text === null ? -1 : Number(text.split(' ')[1])
}

const players = (page: Page) => page.locator('iframe[data-player-of]')

test.describe('videos on the board', () => {
  test('nothing is loaded from the provider until somebody plays a video', async ({
    page,
    boardServer,
  }) => {
    await providers(page)
    boardServer.has('b-sprint', video('v', { start: 43 }))
    const requests = providerRequests(page)

    await openBoard(page)
    await expect(elements(page, 'video')).toHaveCount(1)
    await expect(elements(page, 'video')).toContainText('A song')
    await page.waitForTimeout(500)
    expect(requests).toHaveLength(0)
    await expect(players(page)).toHaveCount(0)
    await page.screenshot({ path: 'test-results/video-picture.png' })

    await page.getByRole('button', { name: 'Play A song (YouTube)' }).click()

    await expect(players(page)).toHaveCount(1)
    expect(requests.map((request) => new URL(request.url()).hostname)).toEqual([
      'www.youtube-nocookie.com',
    ])
    expect(new URL(requests[0].url()).searchParams.get('start')).toBe('43')
    await page.screenshot({ path: 'test-results/video-alone.png' })

    await page.getByRole('button', { name: 'Close A song (YouTube)' }).click()
    await expect(players(page)).toHaveCount(0)
  })

  test('a video added from a link shows its title and can be played for everybody', async ({
    page,
    boardServer,
  }) => {
    await providers(page)
    await page.route('**/api/boards/b-sprint/videos', (route) =>
      route.fulfill({
        json: {
          provider: 'youtube',
          video: 'dQw4w9WgXcQ',
          hash: null,
          start: 0,
          title: 'Workshop intro',
          image: null,
          width: null,
          height: null,
        },
      }),
    )
    await openBoard(page)

    await page.getByRole('button', { name: 'Video', exact: true }).click()
    await page
      .getByRole('textbox', { name: 'Link' })
      .fill('https://youtu.be/dQw4w9WgXcQ')
    await page.getByRole('button', { name: 'Add video' }).click()

    await expect(elements(page, 'video')).toHaveCount(1)
    await expect(elements(page, 'video')).toContainText('Workshop intro')
    await selectionBar(page)
      .getByRole('button', { name: 'Play for everybody' })
      .click()
    await expect(
      selectionBar(page).getByRole('button', { name: 'Play for everybody' }),
    ).toHaveAttribute('aria-pressed', 'true')
    await expect
      .poll(() => boardServer.elements('b-sprint')[0]?.data?.together)
      .toBe(true)
  })

  test('a video played for everybody runs in step in every browser', async ({
    page,
    other,
    boardServer,
  }) => {
    await providers(page)
    boardServer.has('b-roadmap', video('v', { together: true }))
    await openBoard(other, 'b-roadmap')
    await openBoard(page, 'b-roadmap')
    // Grace is a viewer: she follows and has no controls.
    boardServer.setRole('b-roadmap', grace.id, 'viewer')
    await expect(
      other.getByRole('button', { name: /for everybody$/ }),
    ).toHaveCount(0)

    await page
      .getByRole('button', { name: 'Play A song (YouTube) for everybody' })
      .click()

    for (const browser of [page, other]) {
      await expect(players(browser)).toHaveCount(1)
      await expect
        .poll(() => timeOf(browser), { timeout: 5000 })
        .toBeGreaterThan(1)
    }
    const controls = other.getByRole('group', {
      name: 'A song (YouTube), played for everybody',
    })
    await expect(controls).toBeVisible()
    await expect(controls.getByRole('button', { name: /^Pause/ })).toHaveCount(
      0,
    )
    await page.screenshot({ path: 'test-results/video-together.png' })

    // Pausing reaches the other browser, at about the same place.
    await page
      .getByRole('button', { name: 'Pause A song (YouTube) for everybody' })
      .click()
    await expect
      .poll(() => commandsOf(other), { timeout: 5000 })
      .toContain('pauseVideo')
    const mine = await timeOf(page)
    const theirs = await timeOf(other)
    expect(Math.abs(mine - theirs)).toBeLessThan(2)
    expect(boardServer.playback('b-roadmap', 'v')?.state).toBe('paused')

    // Somebody who comes later starts where the video is for everybody.
    await other.reload()
    await expect(players(other)).toHaveCount(1)
    await expect
      .poll(() => timeOf(other), { timeout: 5000 })
      .toBeGreaterThanOrEqual(Math.floor(mine) - 1)
    expect(ada.id).toBeTruthy()
  })
})
