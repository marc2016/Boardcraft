import { describe, expect, it } from 'vitest'

import { pdfDocument, pdfLayout } from './pdf'

const MM = 25.4 / 96

describe('laying out a board on pages', () => {
  it('puts the whole board on one page of its own size', () => {
    const layout = pdfLayout({ x: 0, y: 0, w: 904, h: 504 }, 'fit', 'portrait')

    expect(layout.pages).toHaveLength(1)
    expect(layout.margin).toBe(0)
    expect(layout.pages[0].box).toEqual({ x: -48, y: -48, w: 1000, h: 600 })
    expect(layout.page.width).toBeCloseTo(1000 * MM)
    expect(layout.page.height).toBeCloseTo(600 * MM)
  })

  it('makes a very large board smaller to fit the largest page', () => {
    const layout = pdfLayout(
      { x: 0, y: 0, w: 20_000, h: 1_000 },
      'fit',
      'portrait',
    )
    expect(layout.page.width).toBeCloseTo(1189)
  })

  it('splits the board onto pages of the paper at its own size', () => {
    // A4 landscape: 277 × 190 mm inside the margins, about 1047 × 718 board pixels.
    const layout = pdfLayout({ x: 0, y: 0, w: 1904, h: 504 }, 'a4', 'landscape')

    expect(layout.page).toEqual({ width: 297, height: 210 })
    expect(layout.columns).toBe(2)
    expect(layout.pages).toHaveLength(2)
    expect(layout.pages[0].width).toBeCloseTo(277)
    expect(layout.pages[0].box.x).toBe(-48)
    expect(layout.pages[1].box.x).toBeCloseTo(-48 + 277 / MM)
    expect(layout.pages[1].box.x + layout.pages[1].box.w).toBeCloseTo(1952)
    expect(layout.pages[0].height).toBeCloseTo(600 * MM)
  })

  it('makes the board smaller rather than print more than 64 pages', () => {
    const layout = pdfLayout(
      { x: 0, y: 0, w: 40_000, h: 40_000 },
      'a4',
      'portrait',
    )
    expect(layout.pages.length).toBeLessThanOrEqual(64)
    expect(layout.pages.length).toBeGreaterThan(40)
  })
})

describe('the printed document', () => {
  it('sets the paper and puts every page on its own sheet', () => {
    const layout = pdfLayout({ x: 0, y: 0, w: 1904, h: 504 }, 'a4', 'portrait')
    const html = pdfDocument(
      'Plan <A>',
      layout,
      layout.pages.map(() => '<svg/>'),
    )

    expect(html).toContain('<title>Plan &lt;A&gt;</title>')
    expect(html).toContain('@page{size:210mm 297mm;margin:10mm}')
    expect(html.match(/class="page"/g)).toHaveLength(layout.pages.length)
  })
})
