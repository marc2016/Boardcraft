import { currentMessages } from '@/i18n'
import { resolveBoardLink, type ResolvedLink } from '@/lib/api'

import type { Point } from './geometry'
import { viewCenter } from './images'
import {
  LINK_BARE_SIZE,
  LINK_PLAIN_SIZE,
  LINK_SIZE,
  newId,
  type LinkElement,
} from './model'
import type { BoardStore } from './store'
import { parseVideoLink } from './videoLinks'
import { webAddress } from './linkAddress'

export { hostOf, webAddress } from './linkAddress'

/** The web address that pasted text is, as a whole, unless it is a video; or null. */
export function pastedWebAddress(data: DataTransfer): string | null {
  const text =
    typeof data.getData === 'function' ? data.getData('text/plain') : ''
  const address = webAddress(text)
  return address !== null && parseVideoLink(address) === null ? address : null
}

/** The size of a new card for what the server read. */
function sizeFor(read: { image: string | null; title: string }): {
  w: number
  h: number
} {
  return read.image !== null
    ? LINK_SIZE
    : read.title.trim() !== ''
      ? LINK_PLAIN_SIZE
      : LINK_BARE_SIZE
}

/** The data of a card from what the server read: the box keeps its place. */
function cardData(
  resolved: ResolvedLink,
  box: { x: number; y: number; w: number; h: number },
): LinkElement['data'] {
  return {
    ...box,
    url: resolved.url,
    title: resolved.title,
    description: resolved.description,
    site: resolved.site,
    image: resolved.image,
    favicon: resolved.favicon,
  }
}

/**
 * Asks the server to read the page behind an address and puts a card for it on
 * the board, centred at `center`, selected. Rejects with the server's reason.
 */
export async function placeLink(
  store: BoardStore,
  boardId: string,
  url: string,
  center: Point = viewCenter(store),
): Promise<void> {
  const resolved = await resolveBoardLink(boardId, url.trim())
  if (!store.canEdit) {
    return
  }
  const size = sizeFor(resolved)
  const element: LinkElement = {
    id: newId(),
    type: 'link',
    z: store.top(),
    version: 0,
    data: cardData(resolved, {
      x: Math.round(center.x - size.w / 2),
      y: Math.round(center.y - size.h / 2),
      w: size.w,
      h: size.h,
    }),
  }
  store.run(() => store.set(element))
  store.select([element.id])
  store.setTool('select')
  store.announce(currentMessages().board.announce.linkPlaced)
}

/**
 * Gives a card another address: the server reads the new page, and the card
 * takes it as one change that can be undone.
 */
export async function changeLink(
  store: BoardStore,
  boardId: string,
  id: string,
  url: string,
): Promise<void> {
  const resolved = await resolveBoardLink(boardId, url.trim())
  const card = store.get(id)
  if (!store.canEdit || card?.type !== 'link') {
    return
  }
  const { x, y, w } = card.data
  let { h } = card.data
  // A card that gains or loses its picture or title takes the height of a new one, at its width.
  const before = sizeFor(card.data)
  const after = sizeFor(resolved)
  if (before !== after) {
    h = Math.round((after.h * w) / after.w)
  }
  store.run(() =>
    store.set({
      ...card,
      data: { ...card.data, ...cardData(resolved, { x, y, w, h }) },
    }),
  )
  store.announce(currentMessages().board.announce.linkChanged)
}
