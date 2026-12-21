/**
 * Copying elements to the clipboard and pasting them, on the same board or on
 * another one, also in another tab. The elements travel as JSON under a type of
 * their own; other apps get their texts as plain text. Firefox does not always
 * hand a type of its own back on paste, so the JSON also rides along in the
 * HTML version, in an attribute (#3).
 */

import { currentMessages } from '@/i18n'
import { copyBoardImages, copyBoardVideoFiles } from '@/lib/api'

import { deleteSelection } from './actions'
import { boundsOf, centerOf, moved, union, type Point } from './geometry'
import { regrouped } from './groups'
import { withInk } from './ink'
import { copiedCell } from './tableLayout'
import { copiedDate } from './timelineLayout'
import { relayoutAround } from './mindmapActions'
import { hasText, newId, withLock, type BoardElement } from './model'
import type { BoardStore } from './store'

export const ELEMENTS_TYPE = 'application/x-boardcraft-elements'

/** What is put on the clipboard. */
export interface CopiedElements {
  format: 'boardcraft-elements'
  version: 1
  /** The board the elements come from. */
  board: string
  elements: BoardElement[]
}

/** The selection with its ink and branches, as it goes onto the clipboard; null when nothing is selected. */
export function copiedSelection(
  store: BoardStore,
  boardId: string,
): CopiedElements | null {
  const selected = new Set(store.selection)
  const chosen = store.all().filter((element) => selected.has(element.id))
  if (chosen.length === 0) {
    return null
  }
  return {
    format: 'boardcraft-elements',
    version: 1,
    board: boardId,
    elements: withInk(chosen, store.everything(), store.scene),
  }
}

/** The texts of the elements, one per line, for other apps. */
export function plainTextOf(elements: readonly BoardElement[]): string {
  return elements
    .flatMap((element) =>
      hasText(element) && element.data.text.trim() !== ''
        ? [element.data.text]
        : [],
    )
    .join('\n')
}

const HTML_ATTRIBUTE = 'data-boardcraft-elements'

/** Puts the elements on the clipboard of a copy or cut, with their texts for other apps. */
export function writeCopied(data: DataTransfer, copied: CopiedElements) {
  const json = JSON.stringify(copied)
  const text = plainTextOf(copied.elements)
  data.setData(ELEMENTS_TYPE, json)
  data.setData('text/plain', text)
  const html = document.createElement('div')
  html.setAttribute(HTML_ATTRIBUTE, json)
  for (const line of text === '' ? [] : text.split('\n')) {
    const paragraph = document.createElement('p')
    paragraph.textContent = line
    html.append(paragraph)
  }
  data.setData('text/html', html.outerHTML)
}

/** Reads elements a copy on a board put on the clipboard, or null for anything else. */
export function readCopiedFrom(data: DataTransfer): CopiedElements | null {
  const own = readCopied(data.getData(ELEMENTS_TYPE))
  if (own !== null) {
    return own
  }
  const html = data.getData('text/html')
  if (!html.includes(HTML_ATTRIBUTE)) {
    return null
  }
  // Parsed as an inert document: nothing in it runs or loads.
  const carrier = new DOMParser()
    .parseFromString(html, 'text/html')
    .querySelector(`[${HTML_ATTRIBUTE}]`)
  return readCopied(carrier?.getAttribute(HTML_ATTRIBUTE) ?? '')
}

/** Reads what `copiedSelection` put on the clipboard, or null for anything else. */
export function readCopied(text: string): CopiedElements | null {
  try {
    const value = JSON.parse(text) as Partial<CopiedElements> | null
    if (
      value !== null &&
      typeof value === 'object' &&
      value.format === 'boardcraft-elements' &&
      value.version === 1 &&
      typeof value.board === 'string' &&
      Array.isArray(value.elements) &&
      value.elements.every(
        (element) =>
          typeof element === 'object' &&
          element !== null &&
          typeof element.id === 'string' &&
          typeof element.type === 'string' &&
          typeof element.data === 'object',
      )
    ) {
      return value as CopiedElements
    }
  } catch {
    // Not ours.
  }
  return null
}

/** The image an element shows from the board's own images, if any. */
function imageOf(element: BoardElement): string | null {
  if (element.type === 'image') {
    return element.data.image
  }
  if (element.type === 'video' || element.type === 'link') {
    return element.data.image
  }
  return null
}

/**
 * The copies of `elements` with new ids, centred at `at`: lines between copied
 * elements stay docked to the copies, others keep their place on the board
 * but lose the element; topics whose parent was not copied become centres;
 * ink keeps its note only if the note came along; groups become new groups;
 * locks are left behind. `images` gives the image ids to use on this board;
 * elements whose image has none are left out.
 */
export function pastedElements(
  elements: readonly BoardElement[],
  at: Point,
  top: number,
  scene: Parameters<typeof boundsOf>[1],
  images: ReadonlyMap<string, string> | null,
): BoardElement[] {
  const kept = elements.filter((element) => {
    const image = imageOf(element)
    return image === null || images === null || images.has(image)
  })
  const ids = new Map(kept.map((element) => [element.id, newId()]))
  const area = union(kept.map((element) => boundsOf(element, scene)))
  const middle = area === null ? at : centerOf(area)
  const dx = Math.round(at.x - middle.x)
  const dy = Math.round(at.y - middle.y)
  const copies = kept.map((element, index): BoardElement => {
    const copy = {
      ...withLock(moved(element, dx, dy), false),
      id: ids.get(element.id)!,
      z: top + index + 1,
      version: 0,
    } as BoardElement
    switch (copy.type) {
      case 'line': {
        const end = (lineEnd: typeof copy.data.from) => {
          if (lineEnd.element !== undefined && ids.has(lineEnd.element)) {
            return { ...lineEnd, element: ids.get(lineEnd.element) }
          }
          return { x: lineEnd.x, y: lineEnd.y }
        }
        return {
          ...copy,
          data: {
            ...copy.data,
            from: end(copy.data.from),
            to: end(copy.data.to),
          },
        }
      }
      case 'topic': {
        const parent = copy.data.parent
        if (parent === undefined) {
          return copy
        }
        if (ids.has(parent)) {
          return { ...copy, data: { ...copy.data, parent: ids.get(parent) } }
        }
        const data = { ...copy.data }
        delete data.parent
        return { ...copy, data }
      }
      case 'pen': {
        const note = copy.data.note
        if (note === undefined) {
          return copy
        }
        if (ids.has(note)) {
          return { ...copy, data: { ...copy.data, note: ids.get(note) } }
        }
        const data = { ...copy.data }
        delete data.note
        return { ...copy, data }
      }
      case 'note':
        return copiedDate(copiedCell(copy, ids), ids)
      case 'image':
        return images === null
          ? copy
          : {
              ...copy,
              data: { ...copy.data, image: images.get(copy.data.image)! },
            }
      case 'link': {
        const image = copy.data.image
        return image === null || images === null
          ? copy
          : { ...copy, data: { ...copy.data, image: images.get(image)! } }
      }
      case 'video': {
        const image = copy.data.image
        return image === null || images === null
          ? copy
          : { ...copy, data: { ...copy.data, image: images.get(image)! } }
      }
      default:
        return copy
    }
  })
  return regrouped(copies)
}

/** Puts the copies on the board as one step and selects them. */
function place(store: BoardStore, copies: readonly BoardElement[]) {
  store.run(() => {
    copies.forEach((copy) => store.set(copy))
    relayoutAround(
      store,
      store.forest(),
      copies.filter((copy) => copy.type === 'topic').map((copy) => copy.id),
    )
  })
  store.select(copies.map((copy) => copy.id))
  store.announce(currentMessages().board.announce.pasted(copies.length))
}

/**
 * Pastes copied elements centred where the pointer was last on the board, or in
 * the middle of the window. Images from another board are copied to this one
 * first; if that fails, the elements without them are pasted.
 */
export async function pasteElements(
  store: BoardStore,
  boardId: string,
  copied: CopiedElements,
  at: Point,
) {
  if (!store.canEdit || copied.elements.length === 0) {
    return
  }
  let images: Map<string, string> | null = null
  const shown = [
    ...new Set(
      copied.elements.flatMap((element) => {
        const image = imageOf(element)
        return image === null ? [] : [image]
      }),
    ),
  ]
  if (copied.board !== boardId && shown.length > 0) {
    try {
      const answer = await copyBoardImages(boardId, shown)
      images = new Map(Object.entries(answer.images))
    } catch {
      images = new Map()
    }
  }
  // Uploaded video files of another board are copied too; a video whose file is not is left out.
  let elements = copied.elements
  const files = [
    ...new Set(
      elements.flatMap((element) =>
        element.type === 'video' && element.data.provider === 'file'
          ? [element.data.video]
          : [],
      ),
    ),
  ]
  if (copied.board !== boardId && files.length > 0) {
    let videos = new Map<string, string>()
    try {
      const answer = await copyBoardVideoFiles(boardId, files)
      videos = new Map(Object.entries(answer.videos))
    } catch {
      // Pasted without them.
    }
    elements = elements.flatMap((element) => {
      if (element.type !== 'video' || element.data.provider !== 'file') {
        return [element]
      }
      const copy = videos.get(element.data.video)
      return copy === undefined
        ? []
        : [{ ...element, data: { ...element.data, video: copy } }]
    })
  }
  const copies = pastedElements(elements, at, store.top(), store.scene, images)
  if (copies.length === 0) {
    store.announce(currentMessages().board.announce.imagesNotPasted)
    return
  }
  place(store, copies)
  if (copies.length < copied.elements.length) {
    store.announce(currentMessages().board.announce.pastedWithoutImages)
  }
}

/** Cut: copied by the caller, then deleted as Delete does. */
export function cutSelection(store: BoardStore) {
  deleteSelection(store)
}
