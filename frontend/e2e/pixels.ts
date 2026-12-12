import type { Page } from '@playwright/test'

type Rgb = [number, number, number]
type Box = { x: number; y: number; width: number; height: number }

/** The distinct colours of each box in a screenshot of the page as it is now. */
async function coloursIn(page: Page, boxes: Box[]): Promise<Rgb[][]> {
  const png = (await page.screenshot()).toString('base64')
  // Decoded in a blank page of its own: no image library is needed for that.
  const decoder = await page.context().newPage()
  try {
    return await decoder.evaluate(
      async ({ png, boxes }) => {
        const image = new Image()
        image.src = `data:image/png;base64,${png}`
        await image.decode()
        const canvas = document.createElement('canvas')
        canvas.width = image.width
        canvas.height = image.height
        const context = canvas.getContext('2d', { willReadFrequently: true })!
        context.drawImage(image, 0, 0)
        return boxes.map((box) => {
          const x = Math.max(0, Math.floor(box.x))
          const y = Math.max(0, Math.floor(box.y))
          const width = Math.min(Math.ceil(box.width), image.width - x)
          const height = Math.min(Math.ceil(box.height), image.height - y)
          if (width <= 0 || height <= 0) return []
          const data = context.getImageData(x, y, width, height).data
          const seen = new Set<number>()
          for (let i = 0; i < data.length; i += 4) {
            seen.add((data[i] << 16) | (data[i + 1] << 8) | data[i + 2])
          }
          return [...seen].map(
            (c) =>
              [c >> 16, (c >> 8) & 255, c & 255] as [number, number, number],
          )
        })
      },
      { png, boxes },
    )
  } finally {
    await decoder.close()
  }
}

export async function distinctColours(page: Page, box: Box) {
  return (await coloursIn(page, [box]))[0]
}

function luminance([r, g, b]: Rgb) {
  const channel = (value: number) => {
    const c = value / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}

/** The WCAG contrast ratio of two colours. */
export function contrastRatio(a: Rgb, b: Rgb) {
  const [lighter, darker] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (lighter + 0.05) / (darker + 0.05)
}

export type ContrastResult = {
  what: 'text' | 'icon'
  text: string
  colour: Rgb
  /** The lowest ratio against any pixel that is rendered behind it. */
  ratio: number
  against: Rgb
}

/**
 * Measures every visible text and icon on the page against what is actually
 * painted behind it: the page is photographed with the text made invisible, so
 * translucent surfaces, blur and grid lines are all part of the measurement.
 */
export async function measureContrast(page: Page): Promise<ContrastResult[]> {
  const items = await page.evaluate(() => {
    const rgb = (value: string) =>
      value
        .match(/[\d.]+/g)!
        .slice(0, 3)
        .map(Number) as [number, number, number]
    const found: {
      what: 'text' | 'icon'
      text: string
      colour: [number, number, number]
      box: { x: number; y: number; width: number; height: number }
    }[] = []
    for (const element of document.querySelectorAll('body *')) {
      if (
        element.closest('[aria-hidden="true"]:not(svg), .sr-only, :disabled')
      ) {
        continue
      }
      const isIcon = element.matches('svg[data-slot="icon"]')
      const textNodes = [...element.childNodes].filter(
        (node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim(),
      )
      if (!isIcon && textNodes.length === 0) continue
      const style = getComputedStyle(element)
      if (style.visibility === 'hidden') continue

      let left = Infinity
      let top = Infinity
      let right = -Infinity
      let bottom = -Infinity
      const include = (rect: DOMRect) => {
        left = Math.min(left, rect.left)
        top = Math.min(top, rect.top)
        right = Math.max(right, rect.right)
        bottom = Math.max(bottom, rect.bottom)
      }
      if (isIcon) {
        include(element.getBoundingClientRect())
      } else {
        // The glyphs themselves, not the element with its padding and round corners.
        const range = document.createRange()
        for (const node of textNodes) {
          range.selectNodeContents(node)
          for (const rect of range.getClientRects()) include(rect)
        }
      }
      // What a scrolling or clipping ancestor cuts off is not there to be read.
      // The body's own `overflow` (set while a menu or dialog is open) applies
      // to the window, not to the body's box: the search ends below it.
      for (
        let ancestor = element.parentElement;
        ancestor && ancestor !== document.body;
        ancestor = ancestor.parentElement
      ) {
        const { overflowX, overflowY } = getComputedStyle(ancestor)
        if (overflowX !== 'visible' || overflowY !== 'visible') {
          const rect = ancestor.getBoundingClientRect()
          left = Math.max(left, rect.left)
          top = Math.max(top, rect.top)
          right = Math.min(right, rect.right)
          bottom = Math.min(bottom, rect.bottom)
        }
      }
      // Nor is what lies outside the window, scrolled away.
      left = Math.max(left, 0)
      top = Math.max(top, 0)
      right = Math.min(right, window.innerWidth)
      bottom = Math.min(bottom, window.innerHeight)
      if (right - left < 4 || bottom - top < 4) continue
      found.push({
        what: isIcon ? 'icon' : 'text',
        text: isIcon
          ? `icon beside "${element.parentElement?.textContent?.trim().slice(0, 30)}"`
          : (element.textContent ?? '').trim().slice(0, 40),
        colour: rgb(style.color),
        box: { x: left, y: top, width: right - left, height: bottom - top },
      })
    }
    return found
  })

  const hide = await page.addStyleTag({
    content:
      '* { color: transparent !important; caret-color: transparent !important; transition: none !important } svg { opacity: 0 !important }',
  })
  const backgrounds = await coloursIn(
    page,
    items.map((item) => item.box),
  )
  await hide.evaluate((node) => (node as Element).remove())

  return items.flatMap((item, index) => {
    let ratio = Infinity
    let against: Rgb = [0, 0, 0]
    for (const pixel of backgrounds[index]) {
      const candidate = contrastRatio(item.colour, pixel)
      if (candidate < ratio) {
        ratio = candidate
        against = pixel
      }
    }
    if (ratio === Infinity) return []
    return [
      { what: item.what, text: item.text, colour: item.colour, ratio, against },
    ]
  })
}

/** The colours of a PNG file, decoded in a page of its own. */
export async function coloursOfPng(page: Page, bytes: Buffer) {
  const decoder = await page.context().newPage()
  try {
    return await decoder.evaluate(async (png) => {
      const image = new Image()
      image.src = `data:image/png;base64,${png}`
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width = image.width
      canvas.height = image.height
      const context = canvas.getContext('2d')!
      context.drawImage(image, 0, 0)
      const data = context.getImageData(0, 0, image.width, image.height).data
      const seen = new Set<number>()
      for (let i = 0; i < data.length; i += 4) {
        seen.add((data[i] << 16) | (data[i + 1] << 8) | data[i + 2])
      }
      return [...seen].map((c) => [c >> 16, (c >> 8) & 255, c & 255])
    }, bytes.toString('base64'))
  } finally {
    await decoder.close()
  }
}

// The picker opens on the tab used last; these tests are about icons.
