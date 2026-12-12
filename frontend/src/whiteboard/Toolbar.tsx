import {
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import {
  mdiArrowTopRight,
  mdiCursorDefaultOutline,
  mdiDragHorizontal,
  mdiDragVertical,
  mdiEllipseOutline,
  mdiFormatText,
  mdiHandBackRightOutline,
  mdiImageOutline,
  mdiNoteOutline,
  mdiPencilOutline,
  mdiRectangleOutline,
  mdiRhombusOutline,
  mdiShapeOutline,
} from '@mdi/js'

import { createPortal } from 'react-dom'

import { Icon } from '@/components/Icon'
import { cn } from '@/lib/utils'

import { gridPlacement, placeNote, placeShape } from './actions'
import { useBoard } from './BoardContext'
import { IconButton, Island, IslandDivider } from './Island'
import {
  COLOR_NAMES,
  HIGHLIGHT_OPACITY,
  INK_COLORS,
  NOTE_COLORS,
  PEN_WIDTH_NAMES,
  PEN_WIDTHS,
  SHAPE_NAMES,
  type InkColor,
  type NoteColor,
  type PenWidth,
  type ShapeKind,
} from './model'
import type { Tool } from './store'
import { nearestEdge, type Edge } from './toolbarEdge'

const TOOLS: readonly {
  tool: Tool
  name: string
  shortcut: string
  icon: string
}[] = [
  {
    tool: 'select',
    name: 'Select',
    shortcut: 'V',
    icon: mdiCursorDefaultOutline,
  },
  {
    tool: 'hand',
    name: 'Move the view',
    shortcut: 'H',
    icon: mdiHandBackRightOutline,
  },
  { tool: 'note', name: 'Sticky note', shortcut: 'N', icon: mdiNoteOutline },
  { tool: 'shape', name: 'Shape', shortcut: 'S', icon: mdiShapeOutline },
  { tool: 'text', name: 'Text', shortcut: 'T', icon: mdiFormatText },
  { tool: 'pen', name: 'Pen', shortcut: 'P', icon: mdiPencilOutline },
  { tool: 'arrow', name: 'Arrow', shortcut: 'A', icon: mdiArrowTopRight },
]

const SHAPE_ICONS: Record<ShapeKind, string> = {
  rectangle: mdiRectangleOutline,
  ellipse: mdiEllipseOutline,
  diamond: mdiRhombusOutline,
}

const PLACE: Record<Edge, string> = {
  bottom: 'bottom-3 left-1/2 -translate-x-1/2',
  // Below the islands in the corners, which it would run into on a narrower window.
  top: 'top-[4.25rem] left-1/2 -translate-x-1/2',
  left: 'top-1/2 left-3 -translate-y-1/2',
  right: 'top-1/2 right-3 -translate-y-1/2',
}

const FLYOUT_PLACE: Record<Edge, string> = {
  bottom: 'bottom-full left-1/2 mb-2 -translate-x-1/2',
  top: 'top-full left-1/2 mt-2 -translate-x-1/2',
  left: 'top-1/2 left-full ml-2 -translate-y-1/2 flex-col',
  right: 'top-1/2 right-full mr-2 -translate-y-1/2 flex-col',
}

/**
 * The tools. The toolbar can be dragged by its handle to another edge of the
 * window, where it snaps into place; the edge is remembered on the device.
 */
export function Toolbar({
  edge,
  fixed,
  onMove,
  onImages,
  uploading = false,
}: {
  edge: Edge
  /** Where there is too little room, the toolbar cannot be moved. */
  fixed: boolean
  onMove: (edge: Edge) => void
  /** Takes the image files the person chose. Without it, there is no "Image" button. */
  onImages?: (files: File[]) => void
  /** Images are being uploaded. */
  uploading?: boolean
}) {
  const fileInput = useRef<HTMLInputElement>(null)
  const { store } = useBoard()
  const [drag, setDrag] = useState<{ dx: number; dy: number } | null>(null)
  const dragStart = useRef<{ x: number; y: number } | null>(null)
  const upright = edge === 'left' || edge === 'right'
  const tools = store.canEdit
    ? TOOLS
    : TOOLS.filter(({ tool }) => tool === 'select' || tool === 'hand')

  function onHandleDown(event: ReactPointerEvent<HTMLButtonElement>) {
    event.currentTarget.setPointerCapture(event.pointerId)
    dragStart.current = { x: event.clientX, y: event.clientY }
  }

  function onHandleMove(event: ReactPointerEvent<HTMLButtonElement>) {
    if (dragStart.current !== null) {
      setDrag({
        dx: event.clientX - dragStart.current.x,
        dy: event.clientY - dragStart.current.y,
      })
    }
  }

  function onHandleUp(event: ReactPointerEvent<HTMLButtonElement>) {
    if (dragStart.current !== null && drag !== null) {
      onMove(nearestEdge(event.clientX, event.clientY))
    }
    dragStart.current = null
    setDrag(null)
  }

  function onHandleKey(event: KeyboardEvent<HTMLButtonElement>) {
    const next: Partial<Record<string, Edge>> = {
      ArrowDown: 'bottom',
      ArrowUp: 'top',
      ArrowLeft: 'left',
      ArrowRight: 'right',
    }
    const target = next[event.key]
    if (target !== undefined) {
      event.preventDefault()
      event.stopPropagation()
      onMove(target)
    }
  }

  return (
    <Island
      role="toolbar"
      aria-label="Tools"
      aria-orientation={upright ? 'vertical' : 'horizontal'}
      data-edge={edge}
      className={cn(
        PLACE[edge],
        upright && 'flex-col',
        drag !== null && 'cursor-grabbing transition-none',
      )}
      style={
        drag !== null
          ? { transform: `translate(${drag.dx}px, ${drag.dy}px)` }
          : undefined
      }
    >
      {!fixed && (
        <>
          <button
            type="button"
            aria-label="Move toolbar"
            title="Drag to another edge, or use the arrow keys"
            className={cn(
              'flex cursor-grab touch-none items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-accent focus-ring',
              upright ? 'h-5 w-9' : 'h-9 w-5',
            )}
            onPointerDown={onHandleDown}
            onPointerMove={onHandleMove}
            onPointerUp={onHandleUp}
            onPointerCancel={onHandleUp}
            onKeyDown={onHandleKey}
          >
            <Icon path={upright ? mdiDragHorizontal : mdiDragVertical} />
          </button>
          <IslandDivider vertical={upright} />
        </>
      )}
      {tools.map(({ tool, name, shortcut, icon }) => (
        <IconButton
          key={tool}
          icon={icon}
          name={name}
          shortcut={shortcut}
          pressed={store.tool === tool}
          onClick={() => store.setTool(tool)}
        />
      ))}
      {onImages !== undefined && (
        <>
          <IconButton
            icon={mdiImageOutline}
            name="Image"
            aria-busy={uploading || undefined}
            className={cn(uploading && 'animate-pulse')}
            onClick={() => fileInput.current?.click()}
          />
          <input
            ref={fileInput}
            type="file"
            accept="image/png,image/jpeg,image/gif,image/webp"
            multiple
            hidden
            data-slot="image-input"
            onChange={(event) => {
              const files = [...(event.currentTarget.files ?? [])]
              // The same file can be chosen again next time.
              event.currentTarget.value = ''
              if (files.length > 0) {
                onImages(files)
              }
            }}
          />
        </>
      )}
      {store.tool === 'note' && drag === null && (
        <Flyout edge={edge} label="Colour of the sticky note">
          {(Object.keys(NOTE_COLORS) as NoteColor[]).map((color) => (
            <Choice
              key={color}
              name={COLOR_NAMES[color]}
              chosen={store.noteColor === color}
              onChoose={() => store.setNoteColor(color)}
              onDrop={(point) => {
                store.setNoteColor(color)
                placeNote(
                  store,
                  store.toBoard(point),
                  color,
                  gridPlacement(store),
                )
              }}
              ghost={
                <span
                  className="block size-12 rounded-md shadow-md"
                  style={{ backgroundColor: NOTE_COLORS[color] }}
                />
              }
            >
              <span
                className="block size-5 rounded-sm border border-black/15"
                style={{ backgroundColor: NOTE_COLORS[color] }}
              />
            </Choice>
          ))}
        </Flyout>
      )}
      {store.tool === 'shape' && drag === null && (
        <Flyout edge={edge} label="Shape">
          {(Object.keys(SHAPE_ICONS) as ShapeKind[]).map((kind) => (
            <Choice
              key={kind}
              name={SHAPE_NAMES[kind]}
              chosen={store.shapeKind === kind}
              onChoose={() => store.setShapeKind(kind)}
              onDrop={(point) => {
                store.setShapeKind(kind)
                placeShape(
                  store,
                  store.toBoard(point),
                  kind,
                  gridPlacement(store),
                )
              }}
              ghost={<Icon path={SHAPE_ICONS[kind]} className="size-12" />}
            >
              <Icon path={SHAPE_ICONS[kind]} className="size-5" />
            </Choice>
          ))}
        </Flyout>
      )}
      {store.tool === 'pen' && drag === null && (
        <Flyout
          edge={edge}
          label="Pen"
          // The colours and the widths in two rows, or two columns beside an
          // upright toolbar, so that the flyout stays narrow on a phone.
          className={upright ? 'flex-row' : 'flex-col'}
        >
          <div
            role="group"
            aria-label="Colour of the pen"
            className={cn('flex gap-0.5', upright && 'flex-col')}
          >
            {(Object.keys(INK_COLORS) as InkColor[]).map((color) => (
              <Choice
                key={color}
                name={COLOR_NAMES[color]}
                chosen={store.penStyle.color === color}
                onChoose={() => store.setPenStyle({ color })}
              >
                <span
                  className="block size-5 rounded-full border border-black/15"
                  style={{ backgroundColor: INK_COLORS[color].stroke }}
                />
              </Choice>
            ))}
          </div>
          <IslandDivider vertical={!upright} />
          <div
            role="group"
            aria-label="Width of the pen"
            className={cn('flex gap-0.5', upright && 'flex-col')}
          >
            {(Object.keys(PEN_WIDTHS) as PenWidth[]).map((width) => (
              <Choice
                key={width}
                name={PEN_WIDTH_NAMES[width]}
                chosen={store.penStyle.width === width}
                onChoose={() => store.setPenStyle({ width })}
              >
                <svg viewBox="0 0 20 20" className="size-5" aria-hidden="true">
                  <line
                    x1="4"
                    y1="16"
                    x2="16"
                    y2="4"
                    stroke={INK_COLORS[store.penStyle.color].stroke}
                    strokeOpacity={
                      width === 'highlighter' ? HIGHLIGHT_OPACITY : undefined
                    }
                    // A little thinner than drawn, so that the widest still fits.
                    strokeWidth={Math.min(PEN_WIDTHS[width], 8)}
                    strokeLinecap="round"
                  />
                </svg>
              </Choice>
            ))}
          </div>
        </Flyout>
      )}
    </Island>
  )
}

/** The small surface next to the toolbar with what a tool has to choose from. */
function Flyout({
  edge,
  label,
  className,
  children,
}: {
  edge: Edge
  label: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <div
      role="group"
      aria-label={label}
      data-slot="flyout"
      className={cn(
        'surface surface-raised absolute flex gap-0.5 p-1',
        FLYOUT_PLACE[edge],
        className,
      )}
    >
      {children}
    </div>
  )
}

/**
 * One choice in a flyout. Activating it chooses it for the next element;
 * where there is something to place, dragging it onto the board places the
 * element where it is let go.
 */
function Choice({
  name,
  chosen,
  onChoose,
  onDrop,
  ghost,
  children,
}: {
  name: string
  chosen: boolean
  onChoose: () => void
  /** Without it, the choice cannot be dragged. */
  onDrop?: (point: { x: number; y: number }) => void
  /** What follows the pointer while dragging. */
  ghost?: React.ReactNode
  children: React.ReactNode
}) {
  const start = useRef<{ x: number; y: number } | null>(null)
  const [dragged, setDragged] = useState<{ x: number; y: number } | null>(null)

  function onPointerUp(event: ReactPointerEvent<HTMLButtonElement>) {
    if (dragged !== null) {
      const under = document.elementFromPoint(event.clientX, event.clientY)
      // Let go over the toolbar or another island, the drag is given up.
      if (under?.closest('[data-island]') == null) {
        onDrop?.({ x: event.clientX, y: event.clientY })
      }
    }
    start.current = null
    setDragged(null)
  }

  return (
    <>
      <button
        type="button"
        aria-label={name}
        aria-pressed={chosen}
        title={name}
        className="pressable flex size-9 touch-none items-center justify-center rounded-md outline-none hover:bg-accent focus-ring aria-pressed:bg-accent aria-pressed:shadow-[inset_0_0_0_2px_var(--primary)]"
        onClick={onChoose}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId)
          start.current = { x: event.clientX, y: event.clientY }
        }}
        onPointerMove={(event) => {
          if (
            onDrop !== undefined &&
            start.current !== null &&
            (dragged !== null ||
              Math.hypot(
                event.clientX - start.current.x,
                event.clientY - start.current.y,
              ) > 6)
          ) {
            setDragged({ x: event.clientX, y: event.clientY })
          }
        }}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          start.current = null
          setDragged(null)
        }}
      >
        {children}
      </button>
      {dragged !== null &&
        // On the page itself: inside a surface, "fixed" would mean fixed to the surface.
        createPortal(
          <span
            aria-hidden="true"
            data-slot="drag-ghost"
            className="pointer-events-none fixed top-0 left-0 z-50 -translate-1/2 opacity-80"
            style={{ transform: `translate(${dragged.x}px, ${dragged.y}px)` }}
          >
            {ghost}
          </span>,
          document.body,
        )}
    </>
  )
}
