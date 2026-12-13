import { useRef } from 'react'
import {
  mdiBookmarkPlusOutline,
  mdiCogOutline,
  mdiContentCopy,
  mdiDotsHorizontal,
  mdiExitToApp,
  mdiFolderMoveOutline,
  mdiPencilOutline,
  mdiRefresh,
  mdiTrashCanOutline,
} from '@mdi/js'

import { Icon } from '@/components/Icon'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useT } from '@/i18n/LanguageContext'
import type { Board } from '@/lib/api'
import { cn } from '@/lib/utils'

import { atLeast } from './roles'

export type BoardAction =
  | 'rename'
  | 'duplicate'
  | 'move'
  | 'settings'
  | 'publish'
  | 'update-template'
  | 'delete'
  | 'leave'

/** The three-dot menu of a board. What it offers depends on the person's role. */
export function BoardMenu({
  board,
  onAction,
  className,
}: {
  board: Board
  /** Called with the chosen entry and the button, which gets the focus back afterwards. */
  onAction: (action: BoardAction, opener: HTMLElement | null) => void
  className?: string
}) {
  const t = useT()
  const trigger = useRef<HTMLButtonElement>(null)
  const choose = (action: BoardAction) => () =>
    onAction(action, trigger.current)
  // A board that comes with a shared folder lies where the folder's owner put it, and goes with the
  // folder; an editor of the folder moves it between the owner's folders.
  const throughFolder = Boolean(board.viaFolder)

  return (
    // Not modal: an entry opens a dialog, which takes over the page itself.
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger
        ref={trigger}
        aria-label={t.templates.menu(board.name)}
        className={cn(
          'pressable inline-flex size-8 items-center justify-center rounded-md bg-white/85 text-muted-foreground shadow-xs outline-none [--press-lift:-1px] hover:bg-white hover:text-foreground focus-ring data-[state=open]:bg-white data-[state=open]:text-foreground',
          className,
        )}
      >
        <Icon path={mdiDotsHorizontal} className="size-5" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {atLeast(board.role, 'editor') && (
          <DropdownMenuItem onSelect={choose('rename')}>
            <Icon path={mdiPencilOutline} />
            {t.boards.menu.rename}
          </DropdownMenuItem>
        )}
        {atLeast(board.role, 'editor') && (
          <DropdownMenuItem onSelect={choose('duplicate')}>
            <Icon path={mdiContentCopy} />
            {t.boards.menu.duplicate}
          </DropdownMenuItem>
        )}
        {(!throughFolder || board.role === 'editor') && (
          <DropdownMenuItem onSelect={choose('move')}>
            <Icon path={mdiFolderMoveOutline} />
            {t.boards.menu.move}
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onSelect={choose('settings')}>
          <Icon path={mdiCogOutline} />
          {t.boards.menu.settings}
        </DropdownMenuItem>
        {board.role === 'owner' &&
          (board.templateId === null ? (
            <DropdownMenuItem onSelect={choose('publish')}>
              <Icon path={mdiBookmarkPlusOutline} />
              {t.boards.menu.publish}
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem onSelect={choose('update-template')}>
              <Icon path={mdiRefresh} />
              {t.boards.menu.updateTemplate}
            </DropdownMenuItem>
          ))}
        {board.role === 'owner' ? (
          <DropdownMenuItem onSelect={choose('delete')}>
            <Icon path={mdiTrashCanOutline} />
            {t.boards.menu.delete}
          </DropdownMenuItem>
        ) : (
          !throughFolder && (
            <DropdownMenuItem onSelect={choose('leave')}>
              <Icon path={mdiExitToApp} />
              {t.boards.menu.leave}
            </DropdownMenuItem>
          )
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
