import { mdiMapOutline, mdiMinus, mdiPlus, mdiRedo, mdiUndo } from '@mdi/js'

import { cn } from '@/lib/utils'

import { resetZoom, zoomIn, zoomOut } from './actions'
import { useBoard } from './BoardContext'
import { IconButton, Island, IslandDivider } from './Island'
import { MAX_ZOOM, MIN_ZOOM } from './store'

/**
 * Undo and redo, and the zoom. Its place is the bottom left corner. Where the
 * toolbar at the bottom and its flyout need that room, it lies below the
 * island of the board instead.
 */
export function HistoryIsland({ atTheTop }: { atTheTop: boolean }) {
  const { store } = useBoard()
  const percent = Math.round(store.view.zoom * 100)

  return (
    <Island
      role="toolbar"
      aria-label="History and zoom"
      data-place={atTheTop ? 'top' : 'bottom'}
      className={cn('left-3', atTheTop ? 'top-[4.25rem]' : 'bottom-3')}
    >
      {(store.canEdit || store.canUndo || store.canRedo) && (
        <>
          <IconButton
            icon={mdiUndo}
            name="Undo"
            disabled={!store.canUndo}
            onClick={() => store.undo()}
          />
          <IconButton
            icon={mdiRedo}
            name="Redo"
            disabled={!store.canRedo}
            onClick={() => store.redo()}
          />
          <IslandDivider />
        </>
      )}
      <IconButton
        icon={mdiMinus}
        name="Zoom out"
        disabled={store.view.zoom <= MIN_ZOOM}
        onClick={() => zoomOut(store)}
      />
      <button
        type="button"
        aria-label={`Zoom ${percent} %, back to 100 %`}
        title="Back to 100 %"
        className="pressable h-9 min-w-13 rounded-md px-1.5 text-sm font-medium tabular-nums outline-none hover:bg-accent focus-ring"
        onClick={() => resetZoom(store)}
      >
        {percent} %
      </button>
      <IconButton
        icon={mdiPlus}
        name="Zoom in"
        disabled={store.view.zoom >= MAX_ZOOM}
        onClick={() => zoomIn(store)}
      />
      <IslandDivider className="max-sm:hidden" />
      <IconButton
        icon={mdiMapOutline}
        name="Minimap"
        pressed={store.minimap}
        className="max-sm:hidden"
        onClick={() => store.setMinimap(!store.minimap)}
      />
    </Island>
  )
}
