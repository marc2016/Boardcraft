import { currentMessages } from '@/i18n'
import { resolveBoardVideo } from '@/lib/api'

import type { Point } from './geometry'
import { viewCenter } from './images'
import { newId, VIDEO_SIZE, type VideoElement } from './model'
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
