import {
  mdiChevronDown,
  mdiCogOutline,
  mdiImageOutline,
  mdiPencilOutline,
} from '@mdi/js'
import { Link } from 'react-router'

import { Icon } from '@/components/Icon'
import { LogoMark } from '@/components/Logo'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

import { useBoard } from './BoardContext'
import { Island } from './Island'
import type { Background } from './model'

export type BoardCommand = 'rename' | 'export' | 'settings'

/** The way back to the overview and the board's name, with a menu of what concerns the board as a whole. */
export function BoardIsland({
  onCommand,
  onBackground,
}: {
  onCommand: (command: BoardCommand, opener: HTMLElement | null) => void
  onBackground: (background: Background) => void
}) {
  const { store } = useBoard()

  return (
    <Island className="top-3 left-3 max-w-[calc(100vw-11.5rem)] md:max-w-[min(26rem,calc(100vw-24rem))]">
      <Link
        to="/"
        aria-label="All boards"
        title="All boards"
        className="pressable flex size-9 shrink-0 items-center justify-center rounded-md outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <LogoMark className="size-7" />
      </Link>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            id="board-menu-button"
            className="pressable flex h-9 min-w-0 items-center gap-1 rounded-md pr-1.5 pl-2 text-sm font-semibold outline-none [--press-lift:-1px] hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <span className="truncate">{store.name}</span>
            <span className="sr-only">, board menu</span>
            <Icon path={mdiChevronDown} className="text-muted-foreground" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="min-w-52">
          {store.canEdit && (
            <>
              <DropdownMenuItem
                onSelect={() =>
                  onCommand(
                    'rename',
                    document.getElementById('board-menu-button'),
                  )
                }
              >
                <Icon path={mdiPencilOutline} />
                Rename
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuLabel>Background</DropdownMenuLabel>
              <DropdownMenuRadioGroup
                value={store.background}
                onValueChange={(value) => onBackground(value as Background)}
              >
                <DropdownMenuRadioItem value="grid">Grid</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="plain">
                  Plain
                </DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
              <DropdownMenuSeparator />
            </>
          )}
          {store.size > 0 && (
            <DropdownMenuItem onSelect={() => onCommand('export', null)}>
              <Icon path={mdiImageOutline} />
              Export as image
            </DropdownMenuItem>
          )}
          <DropdownMenuItem
            onSelect={() =>
              onCommand(
                'settings',
                document.getElementById('board-menu-button'),
              )
            }
          >
            <Icon path={mdiCogOutline} />
            Board settings
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </Island>
  )
}
