import { Link } from 'react-router'

import type { Board } from '@/lib/api'
import { useT } from '@/i18n/LanguageContext'
import { formatDate } from '@/lib/format'

import { boardDragProps } from './boardDrag'
import { BoardMenu, type BoardAction } from './BoardMenu'
import { BoardPreview } from './BoardPreview'

/** One board in the overview: its preview on top, its name and details below. */
export function BoardTile({
  board,
  onAction,
}: {
  board: Board
  onAction: (action: BoardAction, opener: HTMLElement | null) => void
}) {
  const t = useT()
  return (
    <li className="surface group relative overflow-hidden">
      <Link
        to={`/b/${board.id}`}
        {...boardDragProps(board)}
        className="pressable block rounded-[inherit] outline-none [--press-scale:0.98] focus-ring"
      >
        <BoardPreview board={board} />
        <span className="block border-t border-(--surface-border) px-3.5 py-3">
          <span className="block truncate text-sm font-semibold">
            {board.name}
          </span>
          <span className="mt-0.5 block truncate text-xs text-muted-foreground">
            {board.role !== 'owner' && <>{board.owner.name} · </>}
            {t.boards.edited(formatDate(board.lastEditedAt))}
          </span>
        </span>
      </Link>
      <BoardMenu
        board={board}
        onAction={onAction}
        className="paper absolute top-2 right-2"
      />
    </li>
  )
}
