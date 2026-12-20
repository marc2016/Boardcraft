import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import type { Page } from '@playwright/test'

import { elements, openBoard } from './board'
import { video } from './boardServer'
import { ada, expect, test } from './fixtures'

/** A WebM clip of three seconds, 180 wide and 320 high, as recorded upright on a phone. */
const CLIP = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  'media',
  'clip.webm',
)

/** A session that takes video files of up to 200 MB, and a server that keeps them. */
async function uploads(page: Page, limit = 200 * 1024 * 1024) {
  const uploaded: Record<string, string>[] = []
  await page.route('**/api/session', (route) =>
    route.fulfill({
      json: {
        account: ada,
        registrationOpen: true,
        oidc: null,
        emailDelivery: false,
        images: true,
        videos: true,
        videoUploadLimit: limit,
      },
      headers: { 'Set-Cookie': 'XSRF-TOKEN=e2e-token; Path=/; SameSite=Lax' },
    }),
  )
  await page.route('**/api/boards/b-sprint/video-files', (route) => {
    uploaded.push(route.request().headers())
    return route.fulfill({
      status: 201,
      json: { id: 'f-clip', contentType: 'video/webm', size: 15502 },
    })
  })
  await page.route('**/api/boards/b-sprint/images', (route) =>
    route.fulfill({
      status: 201,
      json: {
        id: 'i-still',
        contentType: 'image/jpeg',
        width: 180,
        height: 320,
      },
    }),
  )
  await page.route('**/api/video-files/f-clip', (route) =>
    route.fulfill({ contentType: 'video/webm', body: readFileSync(CLIP) }),
  )
  await page.route('**/api/images/i-still', (route) =>
    route.fulfill({ status: 404 }),
  )
  return uploaded
}

test.describe('own video files on the board', () => {
  test('a video file is uploaded from the dialog, placed upright and played', async ({
    page,
    boardServer,
  }) => {
    const uploaded = await uploads(page)
    await openBoard(page)

    await page.getByRole('button', { name: 'Video', exact: true }).click()
    await expect(page.getByText('MP4 or WebM, at most 200 MB.')).toBeVisible()
    await page.getByLabel('Or upload a video file').setInputFiles(CLIP)
    await page.getByRole('button', { name: 'Upload video' }).click()

    await expect(elements(page, 'video')).toHaveCount(1)
    await expect(elements(page, 'video')).toContainText('clip')
    expect(uploaded).toHaveLength(1)
    expect(uploaded[0]['content-type']).toBe('video/webm')
    expect(uploaded[0]['x-xsrf-token']).toBe('e2e-token')
    await expect
      .poll(() => boardServer.elements('b-sprint')[0]?.data)
      .toMatchObject({ provider: 'file', video: 'f-clip', image: 'i-still' })
    const { w, h } = boardServer.elements('b-sprint')[0].data as {
      w: number
      h: number
    }
    expect(h).toBeGreaterThan(w)

    await page.getByRole('button', { name: 'Play clip (video file)' }).click()
    const player = page.locator('video[data-player-of]')
    await expect(player).toHaveCount(1)
    await expect
      .poll(() =>
        player.evaluate((element: HTMLVideoElement) => element.currentTime),
      )
      .toBeGreaterThan(0)
    await page.screenshot({ path: 'test-results/video-file-playing.png' })
  })

  test('a file larger than the limit is not uploaded', async ({ page }) => {
    const uploaded = await uploads(page, 1000)
    await openBoard(page)

    await page.getByRole('button', { name: 'Video', exact: true }).click()
    await page.getByLabel('Or upload a video file').setInputFiles(CLIP)
    await page.getByRole('button', { name: 'Upload video' }).click()

    await expect(page.getByRole('alert')).toContainText('larger than 0 MB')
    expect(uploaded).toHaveLength(0)
  })

  test('the dialog offers only links while uploads are off', async ({
    page,
  }) => {
    await uploads(page, 0)
    await openBoard(page)

    await page.getByRole('button', { name: 'Video', exact: true }).click()
    await expect(page.getByRole('textbox', { name: 'Link' })).toBeVisible()
    await expect(page.getByLabel('Or upload a video file')).toHaveCount(0)
  })

  test('a video whose file is missing says that it cannot be played', async ({
    page,
    boardServer,
  }) => {
    await uploads(page)
    await page.route('**/api/video-files/f-gone', (route) =>
      route.fulfill({ status: 404 }),
    )
    boardServer.has(
      'b-sprint',
      video('v', { provider: 'file', video: 'f-gone', title: 'Gone' }),
    )
    await openBoard(page)

    await page.getByRole('button', { name: 'Play Gone (video file)' }).click()

    await expect(
      page.getByRole('status').filter({ hasText: 'cannot be played here' }),
    ).toBeVisible()
  })
})
