import { describe, expect, it, vi } from 'vitest'

import { icon } from '@/test/elements'

import { iconUrl } from './icons'
import { iconsOf, pictureSvg } from './picture'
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
