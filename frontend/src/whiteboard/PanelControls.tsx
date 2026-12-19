import { useT } from '@/i18n/LanguageContext'
import { cn } from '@/lib/utils'
import { mdiDockRight, mdiDrag } from '@mdi/js'
import { Icon } from '@/components/Icon'
import type { Edges } from './panelBox'
import type { FloatingPanel } from './useFloatingPanel'

/** The grip to move a panel and, once moved, the button that puts it back; for the panel's header. */
export function PanelGrip({ panel }: { panel: FloatingPanel }) {
  const t = useT().floatingPanel
  if (!panel.enabled) {
    return null
  }
  return (
    <>
      <button
        type="button"
        data-panel-grip=""
        aria-label={t.move}
        title={t.move}
        className="-ml-1 inline-flex size-7 cursor-grab touch-none items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground focus-ring active:cursor-grabbing"
        onPointerDown={panel.startMove}
        onKeyDown={panel.keyMove}
      >
        <Icon path={mdiDrag} className="size-4" />
      </button>
      {panel.box !== null && (
        <button
          type="button"
          aria-label={t.reset}
          title={t.reset}
          className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground focus-ring"
          onClick={panel.reset}
        >
          <Icon path={mdiDockRight} className="size-4" />
        </button>
      )}
    </>
  )
}

const EDGES: { edges: Edges; className: string }[] = [
  {
    edges: { left: true },
    className: 'inset-y-3 left-0 w-2 cursor-ew-resize',
  },
  {
    edges: { right: true },
    className: 'inset-y-3 right-0 w-2 cursor-ew-resize',
  },
  { edges: { top: true }, className: 'inset-x-3 top-0 h-2 cursor-ns-resize' },
  {
    edges: { bottom: true },
    className: 'inset-x-3 bottom-0 h-2 cursor-ns-resize',
  },
  {
    edges: { left: true, top: true },
    className: 'top-0 left-0 size-4 cursor-nwse-resize',
  },
  {
    edges: { right: true, top: true },
    className: 'top-0 right-0 size-4 cursor-nesw-resize',
  },
  {
    edges: { left: true, bottom: true },
    className: 'bottom-0 left-0 size-4 cursor-nesw-resize',
  },
]

/** The edges and corners to drag, and the grip in the corner that the keyboard reaches too. */
export function PanelResizer({ panel }: { panel: FloatingPanel }) {
  const t = useT().floatingPanel
  if (!panel.enabled) {
    return null
  }
  return (
    <>
      {EDGES.map(({ edges, className }) => (
        <div
          key={className}
          aria-hidden
          data-panel-edge={Object.keys(edges).join('-')}
          className={cn('absolute z-10 touch-none', className)}
          onPointerDown={(event) => panel.startResize(event, edges)}
        />
      ))}
      <button
        type="button"
        data-panel-resize=""
        aria-label={t.resize}
        title={t.resize}
        className="absolute right-0 bottom-0 z-10 size-5 cursor-nwse-resize touch-none rounded-sm focus-ring"
        onPointerDown={(event) =>
          panel.startResize(event, { right: true, bottom: true })
        }
        onKeyDown={panel.keyResize}
      >
        <svg
          viewBox="0 0 10 10"
          className="size-full text-muted-foreground"
          aria-hidden
        >
          <path
            d="M9 4 L4 9 M9 7 L7 9"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </svg>
      </button>
    </>
  )
}
