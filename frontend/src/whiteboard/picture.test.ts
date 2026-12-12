import { describe, expect, it, vi } from 'vitest'

import { icon, image, parking } from '@/test/elements'
import { server } from '@/test/server'

import { iconUrl } from './icons'
import { embeddedImages, iconsOf, pictureSvg } from './picture'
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
    expect(svg).toContain('stroke-dasharray="10 6"')
    expect(svg).not.toContain('Grace')
    expect(svg).not.toContain(' of 0 done')
  })
})

function storeWith(...elements: ReturnType<typeof image>[]) {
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
