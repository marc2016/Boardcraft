import { useT } from '@/i18n/LanguageContext'
import { mdiOpenInNew } from '@mdi/js'

import { Icon } from '@/components/Icon'

import { useBoard } from './BoardContext'
import { isCovered } from './covered'
import { LINK_OPEN_SIZE } from './linkLayout'
import { hostOf } from './linkAddress'
import type { LinkElement } from './model'

/** Below this width on the screen, in pixels, a card has no open button: it is too small to aim at. */
const SMALLEST_CARD = 72
/** How far the button lies from the card's corner, in board units. */
const INSET = 6

/**
 * The buttons that open link cards, above the board (#390): a real link in
 * the top right corner of each card, which opens the page in a new tab
 * without giving it the board. Everybody who sees the board can use them.
 */
export function LinkButtons() {
  const { store } = useBoard()
  const cards = store
    .all()
    .filter((element): element is LinkElement => element.type === 'link')
  if (cards.length === 0 || store.busy) {
    return null
  }
  return (
    <div
      data-slot="link-buttons"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {cards.map((card) => (
        <OpenButton key={card.id} card={card} />
      ))}
    </div>
  )
}

function OpenButton({ card }: { card: LinkElement }) {
  const t = useT()
  const { store } = useBoard()
  const { zoom } = store.view
  const { x, y, w, url, title } = card.data
  if (w * zoom < SMALLEST_CARD) {
    return null
  }
  // The button keeps a size that can be hit, and shrinks only with small cards.
  const size = Math.max(24, Math.min(36, LINK_OPEN_SIZE * zoom))
  const at = store.toScreen({ x: x + w - INSET, y: y + INSET })
  const left = at.x - size
  const top = at.y
  if (
    left > window.innerWidth ||
    top > window.innerHeight ||
    left + size < 0 ||
    top + size < 0
  ) {
    return null
  }
  const button = size / zoom
  if (
    isCovered(store.all(), store.scene, card.id, {
      x: x + w - INSET - button,
      y: y + INSET,
      w: button,
      h: button,
    })
  ) {
    return null
  }
  const name = title.trim() !== '' ? title : hostOf(url)
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      data-open-of={card.id}
      aria-label={t.board.link.open(name)}
      title={t.board.link.openShort}
      className="pointer-events-auto absolute flex items-center justify-center rounded-full bg-white/90 text-gray-700 shadow-sm ring-1 ring-black/10 outline-none hover:bg-white hover:text-gray-900 focus-visible:ring-[3px] focus-visible:ring-ring/50"
      style={{ left, top, width: size, height: size }}
      onPointerDown={(event) => event.stopPropagation()}
      onPointerUp={(event) => event.stopPropagation()}
      onDoubleClick={(event) => event.stopPropagation()}
    >
      <Icon path={mdiOpenInNew} className="size-[55%]" />
    </a>
  )
}
