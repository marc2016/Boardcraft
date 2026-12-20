import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { LinkBody } from './LinkCard'
import { linkLayout } from './linkLayout'
import type { LinkData, LinkElement } from './model'

const data: LinkData = {
  x: 0,
  y: 0,
  w: 320,
  h: 288,
  url: 'https://www.example.com/article',
  title: 'A good read about many things that matter',
  description: 'What it is about, in a sentence or two.',
  site: 'Example',
  image: 'picture',
  favicon: null,
}

function card(changes: Partial<LinkData> = {}): LinkElement {
  return {
    id: 'card',
    type: 'link',
    z: 1,
    version: 1,
    data: { ...data, ...changes },
  }
}

describe('linkLayout', () => {
  it('puts the picture across the top and the texts below', () => {
    const layout = linkLayout(data, true)
    expect(layout.picture).toBeGreaterThan(100)
    expect(layout.site.text).toBe('Example')
    expect(layout.title.lines.length).toBeGreaterThan(0)
    expect(layout.title.y).toBeGreaterThan(layout.picture)
  })

  it('shows the domain and the address without a title', () => {
    const layout = linkLayout(
      { ...data, title: '', description: '', site: '', h: 72, image: null },
      false,
    )
    expect(layout.picture).toBe(0)
    // The domain is named once, as the title.
    expect(layout.site.text).toBe('')
    expect(layout.title.lines).toEqual(['example.com'])
    expect(layout.description.lines.join('')).toContain('example.com/article')
  })

  it('cuts texts that do not fit with an ellipsis', () => {
    const layout = linkLayout(
      { ...data, h: 120, description: 'word '.repeat(80) },
      false,
    )
    const last = layout.description.lines.at(-1) ?? ''
    expect(last.endsWith('…')).toBe(true)
  })
})

describe('LinkBody', () => {
  it('draws the picture, the icon, the title and the description', () => {
    const { container } = render(
      <svg>
        <LinkBody
          element={card({ favicon: 'data:image/png;base64,AAAA' })}
          href="/api/images/picture"
        />
      </svg>,
    )
    expect(
      container
        .querySelector('[data-slot="link-picture"]')
        ?.getAttribute('href'),
    ).toBe('/api/images/picture')
    expect(container.querySelector('[data-slot="link-icon"]')).not.toBeNull()
    expect(container.textContent).toContain('Example')
    expect(container.textContent).toContain('A good read')
  })

  it('draws no picture without one', () => {
    const { container } = render(
      <svg>
        <LinkBody element={card({ image: null })} href={null} />
      </svg>,
    )
    expect(container.querySelector('[data-slot="link-picture"]')).toBeNull()
  })
})
