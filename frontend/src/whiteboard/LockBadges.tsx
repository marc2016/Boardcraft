import { useT } from '@/i18n/LanguageContext'
import { mdiLock } from '@mdi/js'

import { Icon } from '@/components/Icon'
import { useCoarsePointer } from '@/lib/useMediaQuery'
import { cn } from '@/lib/utils'

import { lockSelection } from './actions'
import { useBoard } from './BoardContext'
import { boundsOf } from './geometry'
import { isLocked } from './model'

/**
 * The lock at the top-right corner of a locked element that is selected or
 * that the pointer is over. For editors it is a button that unlocks the
 * element; for viewers only a sign. It lies above the board, like the
 * buttons of timers, and is not part of the picture of the board.
 */
export function LockBadges({ hovered }: { hovered: string | null }) {
  const t = useT()
  const { store } = useBoard()
  const coarse = useCoarsePointer()
  if (store.busy) {
    return null
  }
  const ids = new Set(store.selection)
  if (hovered !== null) {
    ids.add(hovered)
  }
  const locked = [...ids]
    .map((id) => store.get(id))
    .filter((element) => element !== undefined && isLocked(element))
  if (locked.length === 0) {
    return null
  }
  const size = coarse ? 44 : 24
  return (
    <div
      data-slot="lock-badges"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      {locked.map((element) => {
        const box = store.boxToScreen(boundsOf(element!, store.scene))
        const style = {
          left: box.x + box.w - size / 2,
          top: box.y - size / 2,
          width: size,
          height: size,
        }
        const look =
          'absolute flex items-center justify-center rounded-full border border-black/10 bg-white text-gray-700 shadow-sm'
        if (!store.canEdit) {
          return (
            <span
              key={element!.id}
              role="img"
              aria-label={t.board.announce.locked}
              title={t.board.announce.locked}
              data-lock-of={element!.id}
              className={look}
              style={style}
            >
              <Icon path={mdiLock} className="size-3.5" />
            </span>
          )
        }
        return (
          <button
            key={element!.id}
            type="button"
            aria-label={t.board.menu.unlock}
            title={t.board.menu.unlock}
            data-lock-of={element!.id}
            className={cn(
              look,
              'pointer-events-auto outline-none hover:bg-gray-50 focus-visible:ring-[3px] focus-visible:ring-ring/50',
            )}
            style={style}
            onPointerDown={(event) => event.stopPropagation()}
            onPointerUp={(event) => event.stopPropagation()}
            onDoubleClick={(event) => event.stopPropagation()}
            onClick={() => {
              store.select([element!.id])
              lockSelection(store, false)
            }}
          >
            <Icon path={mdiLock} className="size-3.5" />
          </button>
        )
      })}
    </div>
  )
}
