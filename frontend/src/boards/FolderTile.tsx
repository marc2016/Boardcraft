import { useRef } from 'react'
import {
  mdiDotsHorizontal,
  mdiFolderMoveOutline,
  mdiFolderOutline,
  mdiPencilOutline,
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
import type { Folder } from '@/lib/api'
import { cn } from '@/lib/utils'

import { useBoardDrop } from './boardDrag'

export type FolderAction = 'rename' | 'move' | 'delete'

/** One folder in the overview: a flat tile that opens the folder. */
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
  const trigger = useRef<HTMLButtonElement>(null)
  const drop = useBoardDrop(folder)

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
        <Icon path={mdiFolderOutline} className="size-6 text-primary" />
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold">
            {folder.name}
          </span>
          <span className="block text-xs text-muted-foreground">
            {folderCount > 0 &&
              `${folderCount} ${folderCount === 1 ? 'folder' : 'folders'}, `}
            {boardCount} {boardCount === 1 ? 'board' : 'boards'}
          </span>
        </span>
      </Link>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger
          ref={trigger}
          aria-label={`Menu of folder ${folder.name}`}
          className="pressable absolute top-1/2 right-2 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground outline-none [--press-lift:0px] hover:bg-accent hover:text-foreground focus-ring data-[state=open]:bg-accent"
        >
          <Icon path={mdiDotsHorizontal} className="size-5" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem
            onSelect={() => onAction('rename', trigger.current)}
          >
            <Icon path={mdiPencilOutline} />
            Rename
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => onAction('move', trigger.current)}>
            <Icon path={mdiFolderMoveOutline} />
            Move to folder
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() => onAction('delete', trigger.current)}
          >
            <Icon path={mdiTrashCanOutline} />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  )
}
