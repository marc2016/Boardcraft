import { mdiCommentTextOutline } from '@mdi/js'

import { Icon } from '@/components/Icon'
import { useCoarsePointer } from '@/lib/useMediaQuery'

import { useBoard } from './BoardContext'
import { boundsOf } from './geometry'

/**
 * A badge at the top-left corner of every element that holds comments, with
 * how many. It opens the comments of the element. It lies above the board,
 * like the lock badges, and is not part of the picture of the board.
 */
export function CommentBadges() {
  const { store } = useBoard()
  const coarse = useCoarsePointer()
  if (store.busy || store.isGuest) {
    return null
  }
  const commented = store
    .all()
    .filter((element) => store.commentsOn(element.id).length > 0)
  if (commented.length === 0) {
    return null
  }
  const size = coarse ? 44 : 24
  return (
    <div
      data-slot="comment-badges"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      {commented.map((element) => {
        const box = store.boxToScreen(boundsOf(element, store.scene))
        const count = store.commentsOn(element.id).length
        return (
          <button
            key={element.id}
            type="button"
            aria-label={count === 1 ? '1 comment' : `${count} comments`}
            title={count === 1 ? '1 comment' : `${count} comments`}
            data-comments-of={element.id}
            aria-pressed={store.commentsOf === element.id}
            className="paper pointer-events-auto absolute flex items-center justify-center gap-0.5 rounded-full border border-black/10 bg-white px-1.5 text-xs font-medium text-gray-700 shadow-sm outline-none hover:bg-gray-50 focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-pressed:border-primary"
            style={{
              left: box.x - size / 2,
              top: box.y - size / 2,
              minWidth: size,
              height: size,
            }}
            onPointerDown={(event) => event.stopPropagation()}
            onPointerUp={(event) => event.stopPropagation()}
            onDoubleClick={(event) => event.stopPropagation()}
            onClick={() => {
              store.select([element.id])
              store.showComments(element.id)
            }}
          >
            <Icon path={mdiCommentTextOutline} className="size-3.5" />
            {count}
          </button>
        )
      })}
    </div>
  )
}
