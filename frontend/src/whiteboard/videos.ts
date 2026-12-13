import { currentMessages } from '@/i18n'
import {
  resolveBoardVideo,
  uploadBoardImage,
  uploadBoardVideoFile,
} from '@/lib/api'

import type { Point } from './geometry'
import { viewCenter } from './images'
import {
  newId,
  VIDEO_FRAME,
  VIDEO_MIN_RATIO,
  VIDEO_MIN_SIZE,
  VIDEO_SIZE,
  type VideoElement,
} from './model'
import type { BoardStore } from './store'
import { parseVideoLink } from './videoLinks'

/**
 * Asks the server for the video behind a link and puts it on the board,
 * centred at `center`, selected. Rejects with the server's reason, such as a
 * link to no video.
 */
export async function placeVideo(
  store: BoardStore,
  boardId: string,
  url: string,
  center: Point = viewCenter(store),
): Promise<void> {
  const resolved = await resolveBoardVideo(boardId, url.trim())
  if (!store.canEdit) {
    return
  }
  const element: VideoElement = {
    id: newId(),
    type: 'video',
    z: store.top(),
    version: 0,
    data: {
      x: Math.round(center.x - VIDEO_SIZE.w / 2),
      y: Math.round(center.y - VIDEO_SIZE.h / 2),
      w: VIDEO_SIZE.w,
      h: VIDEO_SIZE.h,
      provider: resolved.provider,
      video: resolved.video,
      hash: resolved.hash,
      start: resolved.start,
      title: resolved.title,
      image: resolved.image,
      together: false,
    },
  }
  store.run(() => store.set(element))
  store.select([element.id])
  store.setTool('select')
  store.announce(currentMessages().board.announce.videoPlaced)
}

/** The video link that pasted text is, as a whole, or null. */
export function pastedVideoLink(data: DataTransfer): string | null {
  // Some clipboards hold only files.
  const text =
    typeof data.getData === 'function' ? data.getData('text/plain') : ''
  return parseVideoLink(text) !== null ? text.trim() : null
}

/** The formats of video files that are uploaded as they are. */
const VIDEO_TYPES = ['video/mp4', 'video/webm']

/** How long the browser may take to read a file's first frame, in milliseconds. */
const INSPECT_WITHIN = 15_000

/** A video file that is not uploaded, with the sentence to show. */
export class VideoFileError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'VideoFileError'
  }
}

/** The files among these that are MP4 or WebM videos, as far as the browser can tell. */
export function videoFiles(files: Iterable<File>): File[] {
  return [...files].filter(
    (file) =>
      VIDEO_TYPES.includes(file.type) || /\.(mp4|m4v|webm)$/i.test(file.name),
  )
}

/** What the browser found in a video file: its size in pixels and a still of it, if it could take one. */
export interface InspectedVideo {
  width: number
  height: number
  still: Blob | null
}

/**
 * Plays a video file in the browser, without showing it, far enough to know its
 * size and to take a still from it. Rejects if the browser cannot play it.
 */
export function inspectVideoFile(file: Blob): Promise<InspectedVideo> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const video = document.createElement('video')
    video.muted = true
    video.playsInline = true
    video.preload = 'auto'
    let done = false
    const finish = (result: InspectedVideo | null) => {
      if (done) {
        return
      }
      done = true
      clearTimeout(timeout)
      video.removeAttribute('src')
      video.load()
      URL.revokeObjectURL(url)
      if (result === null) {
        reject(new VideoFileError(currentMessages().board.video.notPlayable))
      } else {
        resolve(result)
      }
    }
    const timeout = setTimeout(() => finish(null), INSPECT_WITHIN)
    video.addEventListener('error', () => finish(null))
    video.addEventListener('loadedmetadata', () => {
      if (video.videoWidth === 0 || video.videoHeight === 0) {
        finish(null)
        return
      }
      // A still a little way in, where most videos show more than a black frame.
      const duration = Number.isFinite(video.duration) ? video.duration : 0
      video.currentTime = Math.min(1, duration / 10)
    })
    video.addEventListener('seeked', () => {
      const width = video.videoWidth
      const height = video.videoHeight
      const scale = Math.min(1, 1280 / Math.max(width, height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(width * scale)
      canvas.height = Math.round(height * scale)
      const context = canvas.getContext('2d')
      if (context === null) {
        finish({ width, height, still: null })
        return
      }
      try {
        context.drawImage(video, 0, 0, canvas.width, canvas.height)
      } catch {
        finish({ width, height, still: null })
        return
      }
      canvas.toBlob(
        (still) => finish({ width, height, still }),
        'image/jpeg',
        0.85,
      )
    })
    video.src = url
  })
}

/** The box of a video of this size on the board: as wide as a video from a link, within the proportions the server takes. */
export function videoBox(
  width: number,
  height: number,
  center: Point,
): { x: number; y: number; w: number; h: number } {
  const ratio = Math.min(
    1 / VIDEO_MIN_RATIO,
    Math.max(VIDEO_MIN_RATIO, width / height),
  )
  // The frame with the title sits above the picture.
  let w = ratio >= 1 ? VIDEO_SIZE.w : Math.round(VIDEO_SIZE.h * ratio)
  let h = Math.round(w / ratio) + VIDEO_FRAME
  const grow = Math.max(1, VIDEO_MIN_SIZE.w / w, VIDEO_MIN_SIZE.h / h)
  w = Math.round(w * grow)
  h = Math.round(h * grow)
  // What the server checks are the proportions of the whole box.
  if (w / h < VIDEO_MIN_RATIO) {
    w = Math.ceil(h * VIDEO_MIN_RATIO)
  }
  return {
    x: Math.round(center.x - w / 2),
    y: Math.round(center.y - h / 2),
    w,
    h,
  }
}

/**
 * Checks a video file in the browser, uploads it and a still of it as its
 * preview picture, and puts it on the board centred at `center`, selected.
 * `onProgress` hears the share of the file sent, from 0 to 1.
 */
export async function placeVideoFile(
  store: BoardStore,
  boardId: string,
  file: File,
  limit: number,
  options: {
    center?: Point
    images?: boolean
    onProgress?: (share: number) => void
    signal?: AbortSignal
  } = {},
): Promise<void> {
  const t = currentMessages().board.video
  if (limit <= 0) {
    throw new VideoFileError(currentMessages().errors.codes.video_uploads_off)
  }
  if (file.size > limit) {
    throw new VideoFileError(t.tooLarge(Math.floor(limit / (1024 * 1024))))
  }
  if (videoFiles([file]).length === 0) {
    throw new VideoFileError(t.notPlayable)
  }
  const inspected = await inspectVideoFile(file)
  const uploaded = await uploadBoardVideoFile(
    boardId,
    file,
    options.onProgress,
    options.signal,
  )
  let image: string | null = null
  if (inspected.still !== null && options.images !== false) {
    try {
      image = (await uploadBoardImage(boardId, inspected.still)).id
    } catch {
      // The video plays without its picture.
    }
  }
  if (!store.canEdit) {
    return
  }
  const box = videoBox(
    inspected.width,
    inspected.height,
    options.center ?? viewCenter(store),
  )
  const element: VideoElement = {
    id: newId(),
    type: 'video',
    z: store.top(),
    version: 0,
    data: {
      ...box,
      provider: 'file',
      video: uploaded.id,
      hash: null,
      start: 0,
      title: titleOf(file),
      image,
      together: false,
    },
  }
  store.run(() => store.set(element))
  store.select([element.id])
  store.setTool('select')
  store.announce(currentMessages().board.announce.videoPlaced)
}

/** The name of the file without its extension, as the video's title. */
function titleOf(file: File): string {
  return file.name
    .replace(/\.[^.]+$/, '')
    .trim()
    .slice(0, 200)
}
