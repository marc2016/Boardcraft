import {
  mdiChevronDown,
  mdiCogOutline,
  mdiFileDownloadOutline,
  mdiFilePdfBox,
  mdiHistory,
  mdiImageOutline,
  mdiMagnet,
  mdiMagnetOn,
  mdiPencilOutline,
  mdiTimerOutline,
} from '@mdi/js'
import { Link } from 'react-router'

import { Icon } from '@/components/Icon'
import { LogoMark } from '@/components/Logo'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

import { useBoard } from './BoardContext'
import { IconButton, Island } from './Island'
import type { Background } from './model'

export type BoardCommand =
  | 'rename'
  | 'timer'
  | 'export'
  | 'export-pdf'
  | 'export-file'
  | 'history'
  | 'settings'

/** The way back to the overview and the board's name, with a menu of what concerns the board as a whole. */
export function BoardIsland({
  history = false,
  onCommand,
  onBackground,
}: {
  /** Whether the board keeps a history that its time machine can show. */
  history?: boolean
  onCommand: (command: BoardCommand, opener: HTMLElement | null) => void
  onBackground: (background: Background) => void
}) {
  const { store } = useBoard()

  return (
    <Island className="top-3 left-3 max-w-[calc(100vw-11.5rem)] md:max-w-[min(26rem,calc(100vw-24rem))]">
      {store.isGuest ? (
        // A guest has no boards of their own to go back to, and no menu: everything in it needs an account.
        <>
          <span className="flex size-9 shrink-0 items-center justify-center">
            <LogoMark className="size-7" />
          </span>
          <span className="truncate px-1.5 text-sm font-semibold">
            {store.name}
          </span>
        </>
      ) : (
        <Link
          to="/"
          aria-label="All boards"
          title="All boards"
          className="pressable flex size-9 shrink-0 items-center justify-center rounded-md outline-none hover:bg-accent focus-ring"
        >
          <LogoMark className="size-7" />
        </Link>
      )}
      {!store.isGuest && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              id="board-menu-button"
              className="pressable flex h-9 min-w-0 items-center gap-1 rounded-md pr-1.5 pl-2 text-sm font-semibold outline-none [--press-lift:-1px] hover:bg-accent focus-ring"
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
                  <DropdownMenuRadioItem value="grid">
                    Grid
                  </DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="plain">
                    Plain
                  </DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
                <DropdownMenuSeparator />
                {/* While there is a timer, it is controlled on its own island. */}
                {store.timer === null && (
                  <DropdownMenuItem
                    onSelect={() =>
                      onCommand(
                        'timer',
                        document.getElementById('board-menu-button'),
                      )
                    }
                  >
                    <Icon path={mdiTimerOutline} />
                    Timer
                  </DropdownMenuItem>
                )}
              </>
            )}
            {store.size > 0 && (
              <DropdownMenuItem onSelect={() => onCommand('export', null)}>
                <Icon path={mdiImageOutline} />
                Export as image
              </DropdownMenuItem>
            )}
            {store.size > 0 && (
              <DropdownMenuItem
                onSelect={() =>
                  onCommand(
                    'export-pdf',
                    document.getElementById('board-menu-button'),
                  )
                }
              >
                <Icon path={mdiFilePdfBox} />
                Export as PDF…
              </DropdownMenuItem>
            )}
            <DropdownMenuItem onSelect={() => onCommand('export-file', null)}>
              <Icon path={mdiFileDownloadOutline} />
              Export as Boardcraft file
            </DropdownMenuItem>
            {history && (
              <DropdownMenuItem onSelect={() => onCommand('history', null)}>
                <Icon path={mdiHistory} />
                History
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
      )}
      {store.canEdit && <SnappingMenu />}
    </Island>
  )
}

/** The switches for snapping to the grid and to other elements, which the device remembers. */
function SnappingMenu() {
  const { store } = useBoard()
  const on = store.snapToGrid || store.snapToElements
  const noGrid = store.background !== 'grid'
  // The icon shows on or off; this tells it to those who do not see it.
  const state = store.snapToGrid
    ? store.snapToElements
      ? 'Snaps to the grid and to elements'
      : 'Snaps to the grid only'
    : store.snapToElements
      ? 'Snaps to elements only'
      : 'Off'

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <IconButton
          icon={on ? mdiMagnetOn : mdiMagnet}
          name="Snapping"
          data-snapping={on ? 'on' : 'off'}
          aria-describedby="snapping-state"
          className="shrink-0"
        />
      </DropdownMenuTrigger>
      <span id="snapping-state" hidden>
        {state}
      </span>
      <DropdownMenuContent align="start" className="min-w-56">
        <DropdownMenuCheckboxItem
          checked={store.snapToGrid}
          aria-describedby={noGrid ? 'snap-grid-hint' : undefined}
          onCheckedChange={(checked) => store.setSnapToGrid(checked)}
          // Keeps the menu open, so that both switches can be set in one go.
          onSelect={(event) => event.preventDefault()}
        >
          Snap to grid
        </DropdownMenuCheckboxItem>
        {noGrid && (
          <p
            id="snap-grid-hint"
            className="-mt-1 pr-2.5 pb-2 pl-9 text-xs text-muted-foreground"
          >
            This board shows no grid.
          </p>
        )}
        <DropdownMenuCheckboxItem
          checked={store.snapToElements}
          onCheckedChange={(checked) => store.setSnapToElements(checked)}
          onSelect={(event) => event.preventDefault()}
        >
          Snap to elements
        </DropdownMenuCheckboxItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
