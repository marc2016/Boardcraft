/**
 * A results document written by the assistant (#360), laid out on A4 pages and
 * handed to the print dialog like a board as PDF (#65): headings, paragraphs and
 * lists of the answer in the app's typeface, optionally a picture of the whole
 * board as an appendix. No PDF library is needed.
 */

import { answerBlocks, type Inline, type ListItem } from './assistantText'
import { printHtml } from './pdf'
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

/** The page: A4 upright with a border of 20 mm, in millimetres. */
const PAGE = { width: 210, height: 297, margin: 20 }

/** The margin around the board's content in the picture, in board pixels. */
const PICTURE_MARGIN = 48

function escape(text: string): string {
  return text.replace(
    /[&<>"]/g,
    (char) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char]!,
  )
}

function words(parts: readonly Inline[]): string {
  return parts
    .map((part) => {
      switch (part.kind) {
        case 'bold':
          return `<strong>${words(part.parts)}</strong>`
        case 'italic':
          return `<em>${words(part.parts)}</em>`
        case 'code':
          return `<code>${escape(part.text)}</code>`
        default:
          // A pointer is its words: a document leads to nothing on the board.
          return escape(part.text).replace(/\n/g, '<br>')
      }
    })
    .join('')
}

function list(items: readonly ListItem[], ordered: boolean): string {
  const tag = ordered ? 'ol' : 'ul'
  return `<${tag}>${items
    .map(
      (item) =>
        `<li>${words(item.parts)}${item.items.length > 0 ? list(item.items, item.ordered) : ''}</li>`,
    )
    .join('')}</${tag}>`
}

/** The parts of a results document besides its text. */
export interface ResultsDocument {
  /** The Markdown the assistant wrote. */
  text: string
  /** The line under the title: the board and the date. */
  meta: string
  /** The typeface's rules, as the board's picture holds them. */
  styles: string
  /** A picture of the board with its heading, if it goes along. */
  appendix?: { heading: string; svg: string }
}

/**
 * The document that is printed. The first heading of the text is its title;
 * a text without one gets `fallbackTitle`.
 */
export function resultsHtml(
  document: ResultsDocument,
  fallbackTitle: string,
): string {
  const blocks = answerBlocks(document.text)
  const first = blocks[0]
  const titled = first?.kind === 'heading' && first.level === 1
  const title = titled ? words(first.parts) : escape(fallbackTitle)
  const body = (titled ? blocks.slice(1) : blocks)
    .map((block) => {
      switch (block.kind) {
        case 'heading': {
          // The title is the only first-level heading; sections are the second level.
          const level = Math.max(2, block.level)
          return `<h${level}>${words(block.parts)}</h${level}>`
        }
        case 'list':
          return list(block.items, block.ordered)
        default:
          return `<p>${words(block.parts)}</p>`
      }
    })
    .join('')
  const appendix =
    document.appendix === undefined
      ? ''
      : `<section class="appendix"><h2>${escape(document.appendix.heading)}</h2>${document.appendix.svg}</section>`
  return `<!doctype html><html><head><meta charset="utf-8"><title>${title.replace(/<[^>]*>/g, '')}</title><style>${document.styles}
@page{size:${PAGE.width}mm ${PAGE.height}mm;margin:${PAGE.margin}mm}
html,body{margin:0;padding:0;background:#fff;color:#1f2328}
body{font-family:'Inter Variable',system-ui,sans-serif;font-size:10.5pt;line-height:1.5}
h1{font-size:20pt;line-height:1.2;margin:0 0 2mm}
.meta{color:#59636e;margin:0 0 8mm}
h2{font-size:14pt;margin:7mm 0 2mm;break-after:avoid;page-break-after:avoid}
h3{font-size:11.5pt;margin:5mm 0 1.5mm;break-after:avoid;page-break-after:avoid}
p{margin:0 0 2.5mm}
ul,ol{margin:0 0 2.5mm;padding-left:6mm}
li{margin:0 0 1mm;break-inside:avoid;page-break-inside:avoid}
code{font-family:ui-monospace,monospace;font-size:9.5pt;background:#f0f1f3;padding:0 1mm;border-radius:1mm}
.appendix{break-before:page;page-break-before:always}
.appendix svg{display:block;max-width:100%;height:auto}
*{-webkit-print-color-adjust:exact;print-color-adjust:exact}
</style></head><body><h1>${title}</h1><p class="meta">${escape(document.meta)}</p>${body}${appendix}</body></html>`
}

/** The whole board as a picture that fits the width of a page and the height left below a heading. */
async function boardPicture(
  store: BoardStore,
  styles: string,
): Promise<string | null> {
  const content = everything(store)
  if (content === null) {
    return null
  }
  const [images] = await Promise.all([
    embeddedImages(store),
    iconsOf(store),
    emojiOf(store),
  ])
  const box = {
    x: Math.floor(content.x - PICTURE_MARGIN),
    y: Math.floor(content.y - PICTURE_MARGIN),
    w: Math.ceil(content.w + 2 * PICTURE_MARGIN),
    h: Math.ceil(content.h + 2 * PICTURE_MARGIN),
  }
  const room = {
    w: PAGE.width - 2 * PAGE.margin,
    h: PAGE.height - 2 * PAGE.margin - 15,
  }
  const scale = Math.min(room.w / box.w, room.h / box.h)
  return pictureSvg(store, box, box.w, box.h, styles, images).replace(
    /^<svg([^>]*?) width="[^"]*" height="[^"]*"/,
    `<svg$1 width="${(box.w * scale).toFixed(1)}mm" height="${(box.h * scale).toFixed(1)}mm"`,
  )
}

/** Opens the print dialog with the results document; there it can be saved as PDF. */
export async function printResults(
  store: BoardStore,
  text: string,
  options: {
    meta: string
    fallbackTitle: string
    /** The heading of the board's picture, when it goes along. */
    picture?: string
  },
): Promise<void> {
  const styles = await embeddedTypeface(store)
  const svg =
    options.picture === undefined ? null : await boardPicture(store, styles)
  const html = resultsHtml(
    {
      text,
      meta: options.meta,
      styles,
      appendix:
        svg === null || options.picture === undefined
          ? undefined
          : { heading: options.picture, svg },
    },
    options.fallbackTitle,
  )
  const name = fileName(store.name).replace(/\.png$/, '')
  await printHtml(name, html)
}
