/**
 * Boards as PDF: the same standalone SVG as the downloaded image, laid out on
 * pages in a hidden frame and handed to the browser's print dialog, where
 * "Save as PDF" makes the file. So notes, shapes, strokes and text stay vector
 * graphics, text stays text in the app's typeface, and no PDF library is needed.
 */

import { translated } from '@/i18n'

import type { Box } from './geometry'
import {
  embeddedImages,
  embeddedTypeface,
  emojiOf,
  everything,
  fileName,
  iconsOf,
  pictureSvg,
} from './picture'
import type { BoardStore } from './store'

export type Paper = 'fit' | 'a4' | 'a3' | 'letter'
export type Orientation = 'portrait' | 'landscape'

export const PAPER_NAMES: Record<Paper, string> = translated(
  (texts) => texts.board.pdf.papers,
)

/** Width and height in millimetres, upright. */
const PAPER_SIZES: Record<Exclude<Paper, 'fit'>, [number, number]> = {
  a4: [210, 297],
  a3: [297, 420],
  letter: [215.9, 279.4],
}

/** Millimetres of one CSS pixel, so that the board prints at its own size. */
const MM_PER_PX = 25.4 / 96

/** The white border of every page, in millimetres. */
const PAGE_MARGIN = 10

/** The margin around the board's content, in board pixels. */
const CONTENT_MARGIN = 48

/** Browsers handle pages up to about the size of A0; a larger board is made smaller. */
const LARGEST_PAGE = 1189

/** More pages than this would rather be a poster: the board is made smaller to fit. */
const MOST_PAGES = 64

/** One page: the piece of the board it shows and how large that is printed, in millimetres. */
export type PdfPage = { box: Box; width: number; height: number }

export type PdfLayout = {
  /** The paper, in millimetres. */
  page: { width: number; height: number }
  margin: number
  pages: PdfPage[]
  columns: number
}

/** How the board is split onto pages of the chosen paper. */
export function pdfLayout(
  content: Box,
  paper: Paper,
  orientation: Orientation,
): PdfLayout {
  const box = {
    x: Math.floor(content.x - CONTENT_MARGIN),
    y: Math.floor(content.y - CONTENT_MARGIN),
    w: Math.ceil(content.w + 2 * CONTENT_MARGIN),
    h: Math.ceil(content.h + 2 * CONTENT_MARGIN),
  }
  if (paper === 'fit') {
    const scale = Math.min(
      MM_PER_PX,
      LARGEST_PAGE / box.w,
      LARGEST_PAGE / box.h,
    )
    const width = box.w * scale
    const height = box.h * scale
    return {
      page: { width, height },
      margin: 0,
      pages: [{ box, width, height }],
      columns: 1,
    }
  }
  const [short, long] = PAPER_SIZES[paper]
  const page =
    orientation === 'portrait'
      ? { width: short, height: long }
      : { width: long, height: short }
  const areaWidth = page.width - 2 * PAGE_MARGIN
  const areaHeight = page.height - 2 * PAGE_MARGIN
  let scale = MM_PER_PX
  const count = (s: number) =>
    Math.ceil((box.w * s) / areaWidth) * Math.ceil((box.h * s) / areaHeight)
  while (count(scale) > MOST_PAGES) {
    scale *= 0.9
  }
  const columns = Math.ceil((box.w * scale) / areaWidth)
  const rows = Math.ceil((box.h * scale) / areaHeight)
  const tileWidth = areaWidth / scale
  const tileHeight = areaHeight / scale
  const pages: PdfPage[] = []
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const x = box.x + column * tileWidth
      const y = box.y + row * tileHeight
      const w = Math.min(tileWidth, box.x + box.w - x)
      const h = Math.min(tileHeight, box.y + box.h - y)
      pages.push({ box: { x, y, w, h }, width: w * scale, height: h * scale })
    }
  }
  return { page, margin: PAGE_MARGIN, pages, columns }
}

function escape(text: string) {
  return text.replace(
    /[&<>"]/g,
    (char) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char]!,
  )
}

/** The document that is printed: one SVG per page. */
export function pdfDocument(
  title: string,
  layout: PdfLayout,
  svgs: string[],
): string {
  const { page, margin } = layout
  return `<!doctype html><html><head><meta charset="utf-8"><title>${escape(title)}</title><style>
@page{size:${page.width}mm ${page.height}mm;margin:${margin}mm}
html,body{margin:0;padding:0;background:#fff}
.page{break-after:page;page-break-after:always;overflow:hidden}
.page:last-child{break-after:auto;page-break-after:auto}
.page svg{display:block}
*{-webkit-print-color-adjust:exact;print-color-adjust:exact}
</style></head><body>${svgs
    .map(
      (svg, index) =>
        `<div class="page" style="width:${layout.pages[index].width}mm;height:${layout.pages[index].height}mm">${svg}</div>`,
    )
    .join('')}</body></html>`
}

/** Opens the print dialog with the board laid out on pages; there it can be saved as PDF. */
export async function printBoard(
  store: BoardStore,
  paper: Paper,
  orientation: Orientation,
): Promise<void> {
  const content = everything(store)
  if (content === null) {
    return
  }
  const [styles, images] = await Promise.all([
    embeddedTypeface(store),
    embeddedImages(store),
    iconsOf(store),
    emojiOf(store),
  ])
  const layout = pdfLayout(content, paper, orientation)
  const svgs = layout.pages.map((piece) =>
    pictureSvg(store, piece.box, piece.box.w, piece.box.h, styles, images)
      // Printed at the page's size in millimetres, whatever the pixels say.
      .replace(
        /^<svg([^>]*?) width="[^"]*" height="[^"]*"/,
        `<svg$1 width="${piece.width}mm" height="${piece.height}mm"`,
      ),
  )
  const title = fileName(store.name).replace(/\.png$/, '')
  await printHtml(title, pdfDocument(title, layout, svgs))
}

/**
 * Hands a whole HTML document to the print dialog from a hidden frame, where
 * it can be saved as PDF; `title` suggests the file's name.
 */
export async function printHtml(title: string, html: string): Promise<void> {
  const frame = document.createElement('iframe')
  frame.setAttribute('aria-hidden', 'true')
  frame.tabIndex = -1
  frame.style.cssText =
    'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden'
  document.body.append(frame)
  const loaded = new Promise<void>((resolve) =>
    frame.addEventListener('load', () => resolve(), { once: true }),
  )
  frame.srcdoc = html
  await loaded
  const printed = frame.contentWindow
  if (printed === null) {
    frame.remove()
    throw new Error('This browser cannot print the board.')
  }
  // The suggested file name comes from the title of the printing page in most browsers.
  const before = document.title
  document.title = title
  await printed.document.fonts?.ready
  printed.focus()
  printed.print()
  document.title = before
  // print() returns once the dialog is closed; some browsers return at once.
  setTimeout(() => frame.remove(), 60_000)
}
