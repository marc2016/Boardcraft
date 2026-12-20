/**
 * Pictures of a board: the image a member downloads and the small preview for
 * the overview. Both are made the same way: the elements are drawn as a
 * standalone SVG, with the app's typeface inside it so that the picture does
 * not depend on the page, and the browser turns that into a PNG.
 */

import { createElement } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import interItalicLatinExtended from '@fontsource-variable/inter/files/inter-latin-ext-wght-italic.woff2?url'
import interItalicLatin from '@fontsource-variable/inter/files/inter-latin-wght-italic.woff2?url'
import latinExtended from '@fontsource-variable/inter/files/inter-latin-ext-wght-normal.woff2?url'
import latin from '@fontsource-variable/inter/files/inter-latin-wght-normal.woff2?url'
import serifLatinExtended from '@fontsource-variable/source-serif-4/files/source-serif-4-latin-ext-wght-normal.woff2?url'
import serifLatin from '@fontsource-variable/source-serif-4/files/source-serif-4-latin-wght-normal.woff2?url'
import serifItalicLatinExtended from '@fontsource-variable/source-serif-4/files/source-serif-4-latin-ext-wght-italic.woff2?url'
import serifItalicLatin from '@fontsource-variable/source-serif-4/files/source-serif-4-latin-wght-italic.woff2?url'
import monoLatinExtended from '@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-ext-wght-normal.woff2?url'
import monoLatin from '@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2?url'
import monoItalicLatinExtended from '@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-ext-wght-italic.woff2?url'
import monoItalicLatin from '@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-italic.woff2?url'
import handLatinExtended from '@fontsource-variable/caveat/files/caveat-latin-ext-wght-normal.woff2?url'
import handLatin from '@fontsource-variable/caveat/files/caveat-latin-wght-normal.woff2?url'

import { BoardPicture } from './BoardPicture'
import { loadEmoji } from './emoji'
import { loadIcons } from './icons'
import { boundsOf, union, type Box } from './geometry'
import { imageUrl } from './model'
import { formatOf, type TextFont } from './textFormat'
import type { BoardStore } from './store'

const LATIN_EXTENDED =
  'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF'
const LATIN =
  'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD'

/** A typeface file the pictures can embed: one family in one style, for one range of characters. */
interface Typeface {
  family: string
  italic: boolean
  url: string
  range: string
}

/** The files of each font of the app, upright and, where the font has one, italic. */
const TYPEFACES: Record<TextFont, readonly Typeface[]> = {
  sans: [
    {
      family: 'Inter Variable',
      italic: false,
      url: latinExtended,
      range: LATIN_EXTENDED,
    },
    { family: 'Inter Variable', italic: false, url: latin, range: LATIN },
    {
      family: 'Inter Variable',
      italic: true,
      url: interItalicLatinExtended,
      range: LATIN_EXTENDED,
    },
    {
      family: 'Inter Variable',
      italic: true,
      url: interItalicLatin,
      range: LATIN,
    },
  ],
  serif: [
    {
      family: 'Source Serif 4 Variable',
      italic: false,
      url: serifLatinExtended,
      range: LATIN_EXTENDED,
    },
    {
      family: 'Source Serif 4 Variable',
      italic: false,
      url: serifLatin,
      range: LATIN,
    },
    {
      family: 'Source Serif 4 Variable',
      italic: true,
      url: serifItalicLatinExtended,
      range: LATIN_EXTENDED,
    },
    {
      family: 'Source Serif 4 Variable',
      italic: true,
      url: serifItalicLatin,
      range: LATIN,
    },
  ],
  mono: [
    {
      family: 'JetBrains Mono Variable',
      italic: false,
      url: monoLatinExtended,
      range: LATIN_EXTENDED,
    },
    {
      family: 'JetBrains Mono Variable',
      italic: false,
      url: monoLatin,
      range: LATIN,
    },
    {
      family: 'JetBrains Mono Variable',
      italic: true,
      url: monoItalicLatinExtended,
      range: LATIN_EXTENDED,
    },
    {
      family: 'JetBrains Mono Variable',
      italic: true,
      url: monoItalicLatin,
      range: LATIN,
    },
  ],
  hand: [
    {
      family: 'Caveat Variable',
      italic: false,
      url: handLatinExtended,
      range: LATIN_EXTENDED,
    },
    { family: 'Caveat Variable', italic: false, url: handLatin, range: LATIN },
  ],
}

export const PREVIEW_WIDTH = 640
export const PREVIEW_HEIGHT = 400
/** The server takes no preview larger than this. */
const PREVIEW_LIMIT = 512 * 1024
/** Browsers refuse canvases beyond a size; this is well inside it. */
const MAX_SIDE = 8_000

/** The style rule of each typeface file, by its address, once it has been loaded. */
const rules = new Map<string, Promise<string>>()

function asDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('The file could not be read.'))
    reader.readAsDataURL(blob)
  })
}

/** Bytes as a data address of their type. */
function dataUrl(type: string, bytes: ArrayBuffer): string {
  const all = new Uint8Array(bytes)
  let binary = ''
  // In pieces, since a whole photo is too many arguments for one call.
  for (let i = 0; i < all.length; i += 0x8000) {
    binary += String.fromCharCode(...all.subarray(i, i + 0x8000))
  }
  return `data:${type};base64,${btoa(binary)}`
}

/** The style rule that carries one typeface file inside a picture, or nothing if it cannot be loaded. */
function embedded(face: Typeface): Promise<string> {
  let rule = rules.get(face.url)
  if (rule === undefined) {
    rule = (async () => {
      const response = await fetch(face.url)
      if (!response.ok) {
        throw new Error('The typeface could not be loaded.')
      }
      const data = (await asDataUrl(await response.blob())).replace(
        /^data:[^;,]*/,
        'data:font/woff2',
      )
      return `@font-face{font-family:'${face.family}';font-style:${face.italic ? 'italic' : 'normal'};font-weight:100 900;src:url(${data}) format('woff2-variations');unicode-range:${face.range}}`
    })().catch(() => {
      rules.delete(face.url)
      return ''
    })
    rules.set(face.url, rule)
  }
  return rule
}

/**
 * The style rules that carry the app's typefaces inside a picture. Without them
 * the picture falls back on the system's. The app's typeface is always there;
 * the other fonts, and italics, only when shapes on the board use them.
 */
export async function embeddedTypeface(store?: BoardStore): Promise<string> {
  const used = new Set<string>(['sans'])
  for (const element of store?.all() ?? []) {
    if (element.type === 'shape') {
      const format = formatOf(element.data)
      used.add(format.font)
      if (format.italic) {
        used.add(`${format.font} italic`)
      }
    }
  }
  const faces = (Object.keys(TYPEFACES) as TextFont[]).flatMap((font) =>
    TYPEFACES[font].filter(
      (face) => used.has(font) && (!face.italic || used.has(`${font} italic`)),
    ),
  )
  return (await Promise.all(faces.map(embedded))).join('')
}

/** The drawings of the icons on the board, which a picture holds inline. */
export function iconsOf(store: BoardStore): Promise<void> {
  return loadIcons(
    store
      .all()
      .flatMap((element) =>
        element.type === 'icon' ? [element.data.icon] : [],
      ),
  )
}

/** The drawings of the emoji on the board, which a picture holds inline. */
export function emojiOf(store: BoardStore): Promise<void> {
  return loadEmoji(
    store
      .all()
      .flatMap((element) =>
        element.type === 'emoji' ? [element.data.emoji] : [],
      ),
  )
}

/**
 * The files of the images on the board, as data addresses by image id. An
 * image that cannot be loaded is left out, and its placeholder is drawn.
 */
export async function embeddedImages(
  store: BoardStore,
): Promise<Map<string, string>> {
  const ids = new Set<string>()
  for (const element of store.all()) {
    if (element.type === 'image') {
      ids.add(element.data.image)
    } else if (
      (element.type === 'video' || element.type === 'link') &&
      element.data.image !== null
    ) {
      ids.add(element.data.image)
    }
  }
  const found = await Promise.all(
    [...ids].map(async (id): Promise<[string, string] | null> => {
      try {
        const response = await fetch(imageUrl(id), {
          credentials: 'same-origin',
        })
        if (!response.ok) {
          return null
        }
        const type =
          response.headers.get('Content-Type') ?? 'application/octet-stream'
        return [id, dataUrl(type, await response.arrayBuffer())]
      } catch {
        return null
      }
    }),
  )
  return new Map(found.filter((entry) => entry !== null))
}

/** The picture as the text of an SVG file. */
export function pictureSvg(
  store: BoardStore,
  box: Box,
  width: number,
  height: number,
  styles: string,
  images: ReadonlyMap<string, string> = new Map(),
): string {
  const host = document.createElement('div')
  const root = createRoot(host)
  flushSync(() =>
    root.render(
      createElement(BoardPicture, {
        store,
        box,
        width,
        height,
        styles,
        images,
      }),
    ),
  )
  const svg = new XMLSerializer().serializeToString(host.firstElementChild!)
  root.unmount()
  return svg
}

async function png(svg: string, width: number, height: number): Promise<Blob> {
  const image = new Image()
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  await image.decode()
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (context === null) {
    throw new Error('This browser cannot draw the picture.')
  }
  context.drawImage(image, 0, 0, width, height)
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) =>
        blob !== null
          ? resolve(blob)
          : reject(new Error('This browser cannot draw the picture.')),
      'image/png',
    ),
  )
}

export function everything(store: BoardStore): Box | null {
  return union(store.all().map((element) => boundsOf(element, store.scene)))
}

/** What the downloaded image shows: everything with a margin, at twice its size where that is not too large. */
export function exportFrame(store: BoardStore): {
  box: Box
  width: number
  height: number
} | null {
  const all = everything(store)
  if (all === null) {
    return null
  }
  const margin = 48
  const box = {
    x: Math.floor(all.x - margin),
    y: Math.floor(all.y - margin),
    w: Math.ceil(all.w + 2 * margin),
    h: Math.ceil(all.h + 2 * margin),
  }
  const scale = Math.min(2, MAX_SIDE / box.w, MAX_SIDE / box.h)
  return {
    box,
    width: Math.round(box.w * scale),
    height: Math.round(box.h * scale),
  }
}

/** What the preview shows: everything, made smaller until it fits, in the middle. */
export function previewFrame(store: BoardStore): Box {
  const all = everything(store) ?? { x: 0, y: 0, w: 0, h: 0 }
  const margin = 24
  const scale = Math.min(
    1,
    (PREVIEW_WIDTH - 2 * margin) / Math.max(all.w, 1),
    (PREVIEW_HEIGHT - 2 * margin) / Math.max(all.h, 1),
  )
  const w = PREVIEW_WIDTH / scale
  const h = PREVIEW_HEIGHT / scale
  return { x: all.x + all.w / 2 - w / 2, y: all.y + all.h / 2 - h / 2, w, h }
}

/** A name a file can have on every system. */
export function fileName(boardName: string): string {
  const safe = boardName
    // eslint-disable-next-line no-control-regex
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, '-')
    .replace(/^[.\s]+|[.\s]+$/g, '')
  return `${safe === '' ? 'board' : safe}.png`
}

/** Downloads the board as a PNG named after it. */
export async function exportBoard(store: BoardStore): Promise<void> {
  const [styles, images] = await Promise.all([
    embeddedTypeface(store),
    embeddedImages(store),
    iconsOf(store),
    emojiOf(store),
  ])
  const frame = exportFrame(store)
  if (frame === null) {
    return
  }
  const svg = pictureSvg(
    store,
    frame.box,
    frame.width,
    frame.height,
    styles,
    images,
  )
  const image = await png(svg, frame.width, frame.height)
  const url = URL.createObjectURL(image)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName(store.name)
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

/** The preview picture for the overview, or null if it came out larger than the server takes. */
export async function previewOf(store: BoardStore): Promise<Blob | null> {
  const [styles, images] = await Promise.all([
    embeddedTypeface(store),
    embeddedImages(store),
    iconsOf(store),
    emojiOf(store),
  ])
  const svg = pictureSvg(
    store,
    previewFrame(store),
    PREVIEW_WIDTH,
    PREVIEW_HEIGHT,
    styles,
    images,
  )
  const image = await png(svg, PREVIEW_WIDTH, PREVIEW_HEIGHT)
  return image.size <= PREVIEW_LIMIT ? image : null
}
