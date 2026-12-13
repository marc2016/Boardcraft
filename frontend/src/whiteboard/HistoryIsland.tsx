import {
  mdiFitToScreenOutline,
  mdiMapOutline,
  mdiMinus,
  mdiPlus,
  mdiRedo,
  mdiUndo,
} from '@mdi/js'

import { useT } from '@/i18n/LanguageContext'
import { cn } from '@/lib/utils'

import { resetZoom, showEverything, zoomIn, zoomOut } from './actions'
import { useBoard } from './BoardContext'
import { IconButton, Island, IslandDivider } from './Island'
import { Minimap } from './Minimap'
import { MAX_ZOOM, MIN_ZOOM } from './store'

/**
 * Undo and redo, the zoom, and the minimap when it is on. Its place is the
 * bottom left corner. Where the toolbar at the bottom and its flyout need that
 * room, it lies below the island of the board instead. The minimap is stacked
 * beside the island in one column, so the two never lie on each other.
 */
export function HistoryIsland({ atTheTop }: { atTheTop: boolean }) {
  const { store } = useBoard()
  const t = useT()
  const percent = Math.round(store.view.zoom * 100)

  return (
    <div
      className={cn(
        'pointer-events-none absolute left-3 z-10 flex items-start gap-2',
        atTheTop ? 'top-[4.25rem] flex-col' : 'bottom-3 flex-col-reverse',
      )}
    >
      <Island
        role="toolbar"
        aria-label={t.board.zoom.island}
        data-place={atTheTop ? 'top' : 'bottom'}
        className="relative"
      >
        {(store.canEdit || store.canUndo || store.canRedo) && (
          <>
            <IconButton
              icon={mdiUndo}
              name={t.board.zoom.undo}
              disabled={!store.canUndo}
              onClick={() => store.undo()}
            />
            <IconButton
              icon={mdiRedo}
              name={t.board.zoom.redo}
              disabled={!store.canRedo}
              onClick={() => store.redo()}
            />
            <IslandDivider />
          </>
        )}
        <IconButton
          icon={mdiMinus}
          name={t.board.zoom.out}
          disabled={store.view.zoom <= MIN_ZOOM}
          onClick={() => zoomOut(store)}
        />
        <button
          type="button"
          aria-label={t.board.zoom.level(percent)}
          title={t.board.zoom.reset}
          className="pressable h-9 min-w-13 rounded-md px-1.5 text-sm font-medium tabular-nums outline-none hover:bg-accent focus-ring"
          onClick={() => resetZoom(store)}
        >
          {percent} %
        </button>
        <IconButton
          icon={mdiPlus}
          name={t.board.zoom.in}
          disabled={store.view.zoom >= MAX_ZOOM}
          onClick={() => zoomIn(store)}
        />
        <IslandDivider />
        <IconButton
          icon={mdiFitToScreenOutline}
          name={t.boardView.showEverything}
          shortcut="Shift+1"
          onClick={() => showEverything(store)}
        />
        <IconButton
          icon={mdiMapOutline}
          name={t.board.minimap.name}
          pressed={store.minimap}
          className="max-sm:hidden"
          onClick={() => store.setMinimap(!store.minimap)}
        />
      </Island>
      {store.minimap && <Minimap atTheTop={atTheTop} />}
    </div>
  )
}
