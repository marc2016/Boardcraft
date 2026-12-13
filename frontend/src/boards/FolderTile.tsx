import { useRef } from 'react'
import {
  mdiAccountMultipleOutline,
  mdiDotsHorizontal,
  mdiExitToApp,
  mdiFolderAccountOutline,
  mdiFolderMoveOutline,
  mdiFolderOutline,
  mdiPencilOutline,
  mdiShareVariantOutline,
  mdiTrashCanOutline,
} from '@mdi/js'
import { Link } from 'react-router'

import { Icon } from '@/components/Icon'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useT } from '@/i18n/LanguageContext'
import type { Folder } from '@/lib/api'
import { cn } from '@/lib/utils'

import { useBoardDrop } from './boardDrag'

export type FolderAction = 'rename' | 'move' | 'share' | 'delete' | 'leave'

/**
 * One folder in the overview: a flat tile that opens the folder. A folder somebody
 * shared names its owner, and only the shared folder itself has a menu, to leave it.
 */
export function FolderTile({
  folder,
  boardCount,
  folderCount = 0,
  onAction,
}: {
  folder: Folder
  boardCount: number
  /** How many folders lie directly in it. */
  folderCount?: number
  onAction: (action: FolderAction, opener: HTMLElement | null) => void
}) {
  const t = useT()
  const trigger = useRef<HTMLButtonElement>(null)
  const drop = useBoardDrop(folder)
  const foreign = Boolean(folder.owner)
  const sharedWith = folder.sharedWith ?? 0
  // Of a folder shared with the person, the one at their top level is the one they can leave;
  // an editor renames and moves the folders inside it.
  const leaves = foreign && folder.parentId === null
  const organisesInside = foreign && !leaves && folder.role === 'editor'
  const withMenu = !foreign || leaves || organisesInside

  return (
    <li
      className={cn(
        'surface relative',
        drop.over && 'ring-2 ring-primary ring-offset-2',
      )}
      data-drop-target={drop.over || undefined}
      {...drop.props}
    >
      <Link
        to={`/folders/${folder.id}`}
        className="pressable flex items-center gap-3 rounded-[inherit] py-3 pr-12 pl-3.5 outline-none [--press-scale:0.98] focus-ring"
      >
        <Icon
          path={foreign ? mdiFolderAccountOutline : mdiFolderOutline}
          className="size-6 text-primary"
        />
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold">
            {folder.name}
          </span>
          <span className="block text-xs text-muted-foreground">
            {t.boards.folder.contents(folderCount, boardCount)}
          </span>
          {folder.owner && (
            <span className="block truncate text-xs text-muted-foreground">
              {t.boards.folder.sharedBy(folder.owner.name)}
            </span>
          )}
          {!foreign && sharedWith > 0 && (
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <Icon path={mdiAccountMultipleOutline} className="size-3.5" />
              {t.boards.folder.sharedWith(sharedWith)}
            </span>
          )}
        </span>
      </Link>
      {withMenu && (
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger
            ref={trigger}
            aria-label={t.boards.folder.menu(folder.name)}
            className="pressable absolute top-1/2 right-2 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground outline-none [--press-lift:0px] hover:bg-accent hover:text-foreground focus-ring data-[state=open]:bg-accent"
          >
            <Icon path={mdiDotsHorizontal} className="size-5" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {leaves && (
              <DropdownMenuItem
                onSelect={() => onAction('leave', trigger.current)}
              >
                <Icon path={mdiExitToApp} />
                {t.boards.folder.leave}
              </DropdownMenuItem>
            )}
            {(!foreign || organisesInside) && (
              <>
                <DropdownMenuItem
                  onSelect={() => onAction('rename', trigger.current)}
                >
                  <Icon path={mdiPencilOutline} />
                  {t.boards.menu.rename}
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() => onAction('move', trigger.current)}
                >
                  <Icon path={mdiFolderMoveOutline} />
                  {t.boards.menu.move}
                </DropdownMenuItem>
              </>
            )}
            {!foreign && (
              <>
                <DropdownMenuItem
                  onSelect={() => onAction('share', trigger.current)}
                >
                  <Icon path={mdiShareVariantOutline} />
                  {t.boards.folder.share}
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() => onAction('delete', trigger.current)}
                >
                  <Icon path={mdiTrashCanOutline} />
                  {t.boards.menu.delete}
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </li>
  )
}
