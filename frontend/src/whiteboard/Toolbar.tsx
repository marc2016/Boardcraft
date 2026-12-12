import {
  lazy,
  Suspense,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import {
  mdiArrowTopRight,
  mdiDotsHorizontal,
  mdiCursorDefaultOutline,
  mdiDragHorizontal,
  mdiDragVertical,
  mdiEllipseOutline,
  mdiFormatListChecks,
  mdiEmoticonHappyOutline,
  mdiEraser,
  mdiFormatText,
  mdiGraphOutline,
  mdiHandBackRightOffOutline,
  mdiHandBackRightOutline,
  mdiFilmstrip,
  mdiImageOutline,
  mdiNoteOutline,
  mdiPencilOutline,
  mdiRectangleOutline,
  mdiRhombusOutline,
  mdiShapeOutline,
  mdiTimerOutline,
  mdiParking,
  mdiQrcode,
} from '@mdi/js'

import { Icon } from '@/components/Icon'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'

import { gridPlacement, placeNote, placeShape } from './actions'
import { useBoard } from './BoardContext'
import { Choice, Flyout } from './Flyout'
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

/** The most buttons the toolbar shows where there is little room, a menu for the rest included. */
const CRAMPED_BUTTONS = 8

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
  { tool: 'eraser', name: 'Eraser', shortcut: 'E', icon: mdiEraser },
  { tool: 'arrow', name: 'Arrow', shortcut: 'A', icon: mdiArrowTopRight },
  {
    tool: 'icon',
    name: 'Emoji and icons',
    shortcut: 'I',
    icon: mdiEmoticonHappyOutline,
  },
  { tool: 'timer', name: 'Timer', shortcut: 'C', icon: mdiTimerOutline },
  {
    tool: 'todo',
    name: 'To-do list',
    shortcut: 'K',
    icon: mdiFormatListChecks,
  },
  { tool: 'parking', name: 'Parking lot', shortcut: 'L', icon: mdiParking },
  { tool: 'inbox', name: 'Note inbox', shortcut: 'Q', icon: mdiQrcode },
  { tool: 'mindmap', name: 'Mind map', shortcut: 'M', icon: mdiGraphOutline },
]

/** The picker and its lists are loaded when the tool for emoji and icons is chosen first. */
const GlyphPicker = lazy(() => import('./GlyphPicker'))

/** The tools with a flyout next to the toolbar. */
const WITH_FLYOUT: ReadonlySet<Tool> = new Set(['note', 'shape', 'pen', 'icon'])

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

/**
 * The tools. The toolbar can be dragged by its handle to another edge of the
 * window, where it snaps into place; the edge is remembered on the device.
 */
export function Toolbar({
  edge,
  fixed,
  onMove,
  onImages,
  onVideo,
  uploading = false,
}: {
  edge: Edge
  /** Where there is too little room, the toolbar cannot be moved. */
  fixed: boolean
  onMove: (edge: Edge) => void
  /** Takes the image files the person chose. Without it, there is no "Image" button. */
  onImages?: (files: File[]) => void
  /** Opens the dialog that puts a video on the board. Without it, there is no "Video" button. */
  onVideo?: (opener: HTMLElement | null) => void
  /** Images are being uploaded. */
  uploading?: boolean
}) {
  const fileInput = useRef<HTMLInputElement>(null)
  const { store } = useBoard()
  const [drag, setDrag] = useState<{ dx: number; dy: number } | null>(null)
  const dragStart = useRef<{ x: number; y: number } | null>(null)
  const upright = edge === 'left' || edge === 'right'
  // Pressing the chosen tool again closes its flyout, and once more opens it;
  // choosing a tool, here or by its key, opens the flyout again.
  const [folded, setFolded] = useState(false)
  const [foldedFor, setFoldedFor] = useState(store.tool)
  if (foldedFor !== store.tool) {
    setFoldedFor(store.tool)
    setFolded(false)
  }
  const flyout = drag === null && !folded
  const tools = store.canEdit
    ? TOOLS
    : TOOLS.filter(({ tool }) => tool === 'select' || tool === 'hand')
  // Where there is little room, the tools that do not fit go into a menu of their own.
  const crowded =
    fixed &&
    tools.length +
      (onImages !== undefined ? 1 : 0) +
      (onVideo !== undefined ? 1 : 0) >
      CRAMPED_BUTTONS
  const shown = crowded ? tools.slice(0, CRAMPED_BUTTONS - 1) : tools
  const more = crowded ? tools.slice(CRAMPED_BUTTONS - 1) : []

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
        // At the side of a low window the buttons give up some height, to stay clear of the corners.
        upright &&
          'max-h-[calc(100vh-10rem)] [&>button]:min-h-7 [&>button]:shrink',
        // On a narrow window the buttons give up some width rather than the toolbar leaving it.
        !upright &&
          'max-w-[calc(100vw-1.5rem)] [&>button]:min-w-7 [&>button]:shrink',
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
      {shown.map(({ tool, name, shortcut, icon }) => (
        <IconButton
          key={tool}
          icon={icon}
          name={name}
          shortcut={shortcut}
          pressed={store.tool === tool}
          aria-expanded={
            WITH_FLYOUT.has(tool) && store.tool === tool ? !folded : undefined
          }
          onClick={() => {
            if (store.tool === tool && WITH_FLYOUT.has(tool)) {
              setFolded(!folded)
            } else {
              store.setTool(tool)
            }
          }}
        />
      ))}
      {crowded && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <IconButton
              icon={mdiDotsHorizontal}
              name="More tools"
              pressed={more.some(({ tool }) => tool === store.tool)}
              aria-busy={uploading || undefined}
              className={cn(uploading && 'animate-pulse')}
            />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {more.map(({ tool, name, icon }) => (
              <DropdownMenuItem key={tool} onSelect={() => store.setTool(tool)}>
                <Icon path={icon} className="size-5" />
                {name}
              </DropdownMenuItem>
            ))}
            {onImages !== undefined && (
              <DropdownMenuItem onSelect={() => fileInput.current?.click()}>
                <Icon path={mdiImageOutline} className="size-5" />
                Image
              </DropdownMenuItem>
            )}
            {onVideo !== undefined && (
              <DropdownMenuItem onSelect={() => onVideo(null)}>
                <Icon path={mdiFilmstrip} className="size-5" />
                Video
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      {onImages !== undefined && (
        <>
          {!crowded && (
            <IconButton
              icon={mdiImageOutline}
              name="Image"
              aria-busy={uploading || undefined}
              className={cn(uploading && 'animate-pulse')}
              onClick={() => fileInput.current?.click()}
            />
          )}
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
      {onVideo !== undefined && !crowded && (
        <IconButton
          icon={mdiFilmstrip}
          name="Video"
          onClick={(event) => onVideo(event.currentTarget)}
        />
      )}
      {store.tool === 'note' && flyout && (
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
                  'flyout',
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
      {store.tool === 'shape' && flyout && (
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
                  'flyout',
                )
              }}
              ghost={<Icon path={SHAPE_ICONS[kind]} className="size-12" />}
            >
              <Icon path={SHAPE_ICONS[kind]} className="size-5" />
            </Choice>
          ))}
        </Flyout>
      )}
      {store.tool === 'icon' && flyout && (
        <Suspense
          fallback={
            <Flyout edge={edge} label="Emoji and icons">
              <p className="px-2 py-1.5 text-sm text-muted-foreground">
                Loading…
              </p>
            </Flyout>
          }
        >
          <GlyphPicker
            edge={edge}
            onClose={() => {
              store.setTool('select')
              document
                .querySelector<HTMLElement>(
                  '[role="toolbar"] [aria-keyshortcuts="I"]',
                )
                ?.focus()
            }}
          />
        </Suspense>
      )}
      {store.tool === 'pen' && flyout && (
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
          {/* The widths, and the switch for a stylus beside them, so that the flyout keeps two rows. */}
          <div className={cn('flex gap-0.5', upright && 'flex-col')}>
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
                  <svg
                    viewBox="0 0 20 20"
                    className="size-5"
                    aria-hidden="true"
                  >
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
            {store.stylus.seen && (
              <>
                <IslandDivider vertical={upright} />
                <Choice
                  name="Only the stylus draws"
                  chosen={store.stylus.onlyStylus}
                  onChoose={() =>
                    store.setStylus({ onlyStylus: !store.stylus.onlyStylus })
                  }
                >
                  <Icon path={mdiHandBackRightOffOutline} className="size-5" />
                </Choice>
              </>
            )}
          </div>
        </Flyout>
      )}
    </Island>
  )
}
