import { useT } from '@/i18n/LanguageContext'
import {
  mdiChevronDown,
  mdiCogOutline,
  mdiDoorOpen,
  mdiFileDownloadOutline,
  mdiFileDocumentOutline,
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
  | 'breakout'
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
  const t = useT()
  const { store } = useBoard()

  return (
    <Island className="top-3 left-3 max-w-[calc(100vw-14rem)] md:max-w-[min(26rem,calc(100vw-24rem))]">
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
          aria-label={t.nav.allBoards}
          title={t.nav.allBoards}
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
              <span className="sr-only">{t.board.island.boardMenu}</span>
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
                  {t.boards.menu.rename}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuLabel>
                  {t.board.island.background}
                </DropdownMenuLabel>
                <DropdownMenuRadioGroup
                  value={store.background}
                  onValueChange={(value) => onBackground(value as Background)}
                >
                  <DropdownMenuRadioItem value="grid">
                    {t.board.island.grid}
                  </DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="plain">
                    {t.board.island.plain}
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
                    {t.board.island.timer}
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem
                  onSelect={() =>
                    onCommand(
                      'breakout',
                      document.getElementById('board-menu-button'),
                    )
                  }
                >
                  <Icon path={mdiDoorOpen} />
                  {t.board.breakout.menu}
                </DropdownMenuItem>
              </>
            )}
            {store.size > 0 && (
              <DropdownMenuItem onSelect={() => onCommand('export', null)}>
                <Icon path={mdiImageOutline} />
                {t.board.island.exportImage}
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
                {t.board.island.exportPdf}
              </DropdownMenuItem>
            )}
            {store.size > 0 && store.assistant?.available === true && (
              <DropdownMenuItem onSelect={() => store.askAssistant('document')}>
                <Icon path={mdiFileDocumentOutline} />
                {t.board.island.resultsPdf}
              </DropdownMenuItem>
            )}
            <DropdownMenuItem onSelect={() => onCommand('export-file', null)}>
              <Icon path={mdiFileDownloadOutline} />
              {t.board.island.exportFile}
            </DropdownMenuItem>
            {history && (
              <DropdownMenuItem onSelect={() => onCommand('history', null)}>
                <Icon path={mdiHistory} />
                {t.boards.settings.history.title}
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
              {t.boards.settings.title}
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
  const t = useT()
  const { store } = useBoard()
  const on = store.snapToGrid || store.snapToElements
  const noGrid = store.background !== 'grid'
  // The icon shows on or off; this tells it to those who do not see it.
  const state = store.snapToGrid
    ? store.snapToElements
      ? t.board.island.snapsBoth
      : t.board.island.snapsGrid
    : store.snapToElements
      ? t.board.island.snapsElements
      : t.board.island.snapsOff

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <IconButton
          icon={on ? mdiMagnetOn : mdiMagnet}
          name={t.board.island.snapping}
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
          {t.board.island.snapGrid}
        </DropdownMenuCheckboxItem>
        {noGrid && (
          <p
            id="snap-grid-hint"
            className="-mt-1 pr-2.5 pb-2 pl-9 text-xs text-muted-foreground"
          >
            {t.board.island.noGrid}
          </p>
        )}
        <DropdownMenuCheckboxItem
          checked={store.snapToElements}
          onCheckedChange={(checked) => store.setSnapToElements(checked)}
          onSelect={(event) => event.preventDefault()}
        >
          {t.board.island.snapElements}
        </DropdownMenuCheckboxItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
