/**
 * Putting images on a board: the files are uploaded first, then placed at
 * their proportions in one step and selected.
 */

import { currentMessages } from '@/i18n'
import { uploadBoardImage, type UploadedImage } from '@/lib/api'

import type { Box, Point } from './geometry'
import {
  IMAGE_MAX_SIZE,
  newId,
  type BoardElement,
  type ImageElement,
} from './model'
import type { BoardStore } from './store'

/** The space between images placed side by side. */
const GAP = 24
/** No image takes more of the visible board than this, on either side. */
const VIEW_SHARE = 0.8

/** The files among these that are images, as far as the browser can tell. */
export function imageFiles(files: Iterable<File>): File[] {
  return [...files].filter((file) => file.type.startsWith('image/'))
}

/** The size an image is placed at: its own, made smaller to fit `IMAGE_MAX_SIZE` and the visible board. */
export function placedSize(
  width: number,
  height: number,
  visible: { w: number; h: number },
): { w: number; h: number } {
  const scale = Math.min(
    1,
    IMAGE_MAX_SIZE / Math.max(width, height),
    (visible.w * VIEW_SHARE) / width,
    (visible.h * VIEW_SHARE) / height,
  )
  return {
    w: Math.max(1, Math.round(width * scale)),
    h: Math.max(1, Math.round(height * scale)),
  }
}

/** Boxes for images of these sizes, side by side in a row whose middle is `center`. */
export function rowAt(
  sizes: readonly { w: number; h: number }[],
  center: Point,
): Box[] {
  const width =
    sizes.reduce((sum, size) => sum + size.w, 0) +
    GAP * Math.max(0, sizes.length - 1)
  let x = center.x - width / 2
  return sizes.map((size) => {
    const box = {
      x: Math.round(x),
      y: Math.round(center.y - size.h / 2),
      w: size.w,
      h: size.h,
    }
    x += size.w + GAP
    return box
  })
}

/** The part of the board the window shows, in board units. */
function visibleSize(store: BoardStore): { w: number; h: number } {
  return {
    w: window.innerWidth / store.view.zoom,
    h: window.innerHeight / store.view.zoom,
  }
}

/** The middle of the window on the board. */
export function viewCenter(store: BoardStore): Point {
  return store.toBoard({ x: window.innerWidth / 2, y: window.innerHeight / 2 })
}

/**
 * Uploads the files and places those the server took, centred at `center`
 * on the board. Resolves with the reason of the first refusal, or null.
 */
export async function placeImages(
  store: BoardStore,
  boardId: string,
  files: readonly File[],
  center: Point,
): Promise<unknown> {
  if (!store.canEdit || files.length === 0) {
    return null
  }
  const results = await Promise.allSettled(
    files.map((file) => uploadBoardImage(boardId, file)),
  )
  const uploaded: { file: File; image: UploadedImage }[] = []
  let failure: unknown = null
  results.forEach((result, index) => {
    if (result.status === 'fulfilled') {
      uploaded.push({ file: files[index], image: result.value })
    } else {
      failure ??= result.reason
    }
  })
  if (uploaded.length === 0 || !store.canEdit) {
    return failure
  }
  const visible = visibleSize(store)
  const boxes = rowAt(
    uploaded.map(({ image }) => placedSize(image.width, image.height, visible)),
    center,
  )
  const top = store.top()
  const elements: ImageElement[] = uploaded.map(({ file, image }, index) => ({
    id: newId(),
    type: 'image',
    z: top + index,
    version: 0,
    data: {
      ...boxes[index],
      image: image.id,
      name: fileName(file),
    },
  }))
  store.run(() =>
    elements.forEach((element: BoardElement) => store.set(element)),
  )
  store.select(elements.map((element) => element.id))
  store.setTool('select')
  store.announce(currentMessages().board.announce.imagesPlaced(elements.length))
  return failure
}

/** A name for the file: its own, or one for an image pasted without a name. */
function fileName(file: File): string {
  const name = file.name.trim()
  return (
    name === '' ? currentMessages().board.announce.pastedImage : name
  ).slice(0, 255)
}
