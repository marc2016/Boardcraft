import { describe, expect, it } from 'vitest'

import { image } from '@/test/elements'
import { server } from '@/test/server'

import { embeddedImages, pictureSvg } from './picture'
import { BoardStore } from './store'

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
