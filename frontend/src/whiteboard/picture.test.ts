import { describe, expect, it, vi } from 'vitest'

import { icon, image, parking, timer, video } from '@/test/elements'
import { server } from '@/test/server'

import { iconUrl } from './icons'
import { embeddedImages, iconsOf, pictureSvg } from './picture'
import type { BoardElement } from './model'
import { BoardStore } from './store'

describe('a picture of a board', () => {
  it('holds the drawings of its icons, in their colour, once they are loaded', async () => {
    const fetch = vi.fn((url: string) =>
      Promise.resolve(
        url === iconUrl('rocket-launch')
          ? new Response('<svg><path d="M5,5L9,9Z" /></svg>')
          : new Response('', { status: 404 }),
      ),
    )
    vi.stubGlobal('fetch', fetch)
    const store = new BoardStore()
    store.applyRemote(icon('i', { icon: 'rocket-launch', color: 'red' }), false)

    await iconsOf(store)
    const svg = pictureSvg(store, { x: 0, y: 0, w: 48, h: 48 }, 96, 96, '')

    expect(fetch).toHaveBeenCalledWith(iconUrl('rocket-launch'))
    expect(svg).toContain('d="M5,5L9,9Z"')
    expect(svg).toContain('fill="#dc2626"')
  })
})

describe('a picture of a board with a parking lot', () => {
  it('shows its box and label, but nobody parked in it', () => {
    const store = new BoardStore()
    store.applyRemote(parking('p', { label: 'Task 1 done' }), false)
    store.applyParking('p', [{ accountId: 'grace', name: 'Grace' }])

    const svg = pictureSvg(store, { x: 0, y: 0, w: 320, h: 200 }, 320, 200, '')

    expect(svg).toContain('Task 1 done')
    expect(svg).toContain('data-slot="parking-bay"')
    expect(svg).toContain('data-slot="parking-sign"')
    expect(svg).not.toContain('Grace')
    expect(svg).not.toContain(' of 0 done')
  })
})

function storeWith(...elements: BoardElement[]) {
  const store = new BoardStore()
  store.setRole('editor')
  store.run(() => elements.forEach((element) => store.set(element)))
  return store
}

describe('pictures of a board with images', () => {
  it('carry the files of the images inside them', async () => {
    server.on(
      'GET',
      '/api/images/img-p',
      () =>
        new Response(new Uint8Array([137, 80, 78, 71]), {
          headers: { 'Content-Type': 'image/png' },
        }),
    )
    const store = storeWith(image('p'), image('q', { image: 'img-p' }))

    const images = await embeddedImages(store)
    const svg = pictureSvg(
      store,
      { x: 0, y: 0, w: 100, h: 100 },
      100,
      100,
      '',
      images,
    )

    expect([...images.keys()]).toEqual(['img-p'])
    expect(server.requests('GET', '/api/images/img-p')).toHaveLength(1)
    expect(svg).toContain('href="data:image/png;base64,')
    expect(svg).not.toContain('/api/images/')
  })

  it('show the placeholder for an image that cannot be loaded', async () => {
    const store = storeWith(image('gone'))

    const images = await embeddedImages(store)
    const svg = pictureSvg(
      store,
      { x: 0, y: 0, w: 100, h: 100 },
      100,
      100,
      '',
      images,
    )

    expect(images.size).toBe(0)
    expect(svg).toContain('data-slot="image-placeholder"')
    expect(svg).not.toContain('<image')
  })
})

describe('pictures of a board with videos', () => {
  it('carry the preview picture, the title and a play symbol, never a player', async () => {
    server.on(
      'GET',
      '/api/images/img-v',
      () =>
        new Response(new Uint8Array([137, 80, 78, 71]), {
          headers: { 'Content-Type': 'image/png' },
        }),
    )
    const store = storeWith(video('v'), video('w', { image: null, x: 600 }))
    store.setElementVideo('v', { state: 'playing', positionMs: 0, since: 0 })

    const images = await embeddedImages(store)
    const svg = pictureSvg(
      store,
      { x: 0, y: 0, w: 1100, h: 300 },
      1100,
      300,
      '',
      images,
    )

    expect([...images.keys()]).toEqual(['img-v'])
    expect(svg).toContain('href="data:image/png;base64,')
    expect(svg).toContain('A song')
    // The one without a picture names its provider.
    expect(svg).toContain('YouTube')
    expect(svg).not.toContain('<iframe')
    expect(svg).not.toContain('youtube-nocookie')
  })
})

describe('pictures of a board with timers', () => {
  it('show the label and the set time, never a running clock', () => {
    const store = new BoardStore()
    store.applyRemote(
      timer('t', { label: 'Station 2', seconds: 600, color: 'teal' }),
      false,
    )
    store.applyRemote(timer('s', { mode: 'stopwatch', x: 300 }), false)
    store.setElementTimers([
      {
        element: 't',
        timer: {
          mode: 'countdown',
          run: 'r1',
          state: 'running',
          durationMs: 600_000,
          endsAt: Date.now() + 245_000,
          remainingMs: 245_000,
        },
      },
    ])

    const svg = pictureSvg(store, { x: 0, y: 0, w: 500, h: 120 }, 500, 120, '')

    expect(svg).toContain('Station 2')
    expect(svg).toContain('10:00')
    expect(svg).not.toContain('4:05')
    expect(svg).toContain('0:00')
    expect(svg).not.toContain('<button')
  })
})
