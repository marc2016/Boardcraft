import {
  lazy,
  Suspense,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import {
  mdiDotsHorizontal,
  mdiDragHorizontal,
  mdiDragVertical,
  mdiEllipseOutline,
  mdiHandBackRightOffOutline,
  mdiRectangleOutline,
  mdiRhombusOutline,
  mdiTuneVariant,
  mdiViewGridOutline,
} from '@mdi/js'

import { Icon } from '@/components/Icon'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useT } from '@/i18n/LanguageContext'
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
import { ToolbarCustomizerDialog } from './ToolbarCustomizer'
import { nearestEdge, readDouble, storeDouble, type Edge } from './toolbarEdge'
import { arrange, TOOLBAR_ENTRIES, type ToolbarEntry } from './toolbarLayout'
import { useToolbarLayout } from './useToolbarLayout'

/** The most buttons the toolbar shows where there is little room, a menu for the rest included. */
const CRAMPED_BUTTONS = 8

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
  const t = useT()
  const fileInput = useRef<HTMLInputElement>(null)
  const { store } = useBoard()
  // In two rows, or two columns at a side; remembered on the device like the edge.
  const [chosenDouble, setDouble] = useState(readDouble)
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
  const { layout } = useToolbarLayout()
  // Viewers have a short bar and no need to fold it.
  const foldable = store.canEdit
  const double = chosenDouble && foldable
  // The dialog for customizing, with the button to give the focus back to.
  const [customizing, setCustomizing] = useState<HTMLElement | null | false>(
    false,
  )
  const moreButton = useRef<HTMLButtonElement>(null)
  const available = TOOLBAR_ENTRIES.filter(({ item }) =>
    item === 'image'
      ? store.canEdit && onImages !== undefined
      : item === 'video'
        ? store.canEdit && onVideo !== undefined
        : store.canEdit || item === 'select' || item === 'hand',
  )
  // Viewers keep the bar as it is; editors get the order and the choice they saved.
  const arranged = store.canEdit
    ? arrange(layout, available)
    : { shown: available, hidden: [] }
  // Where there is little room, the buttons that do not fit go into the menu as well.
  // In two rows there is room for twice as many; the switch comes on top.
  const room = double ? 2 * CRAMPED_BUTTONS : CRAMPED_BUTTONS
  const crowded = fixed && arranged.shown.length > room
  const shown = crowded ? arranged.shown.slice(0, room - 1) : arranged.shown
  const more = [
    ...(crowded ? arranged.shown.slice(room - 1) : []),
    ...arranged.hidden,
  ]

  function choose({ item }: ToolbarEntry, opener: HTMLElement | null) {
    if (item === 'image') {
      fileInput.current?.click()
    } else if (item === 'video') {
      onVideo?.(opener)
    } else if (store.tool === item && WITH_FLYOUT.has(item)) {
      setFolded(!folded)
    } else {
      store.setTool(item)
    }
  }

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
      aria-label={t.board.toolbar.tools}
      aria-orientation={upright ? 'vertical' : 'horizontal'}
      data-edge={edge}
      data-double={double || undefined}
      className={cn(
        PLACE[edge],
        upright && !double && 'flex-col',
        // At the side of a low window the buttons give up some height, to stay clear of the corners.
        upright &&
          !double &&
          'max-h-[calc(100vh-10rem)] [&>button]:min-h-7 [&>button]:shrink',
        // On a narrow window the buttons give up some width rather than the toolbar leaving it.
        !upright &&
          !double &&
          'max-w-[calc(100vw-1.5rem)] [&>button]:min-w-7 [&>button]:shrink',
        // Folded in two: the buttons in pairs across the bar, in the person's order;
        // the handle, the dividers and the switch span both rows or columns.
        double &&
          (upright
            ? 'grid grid-flow-row grid-cols-2 [&>[data-span]]:col-span-2'
            : 'grid grid-flow-col grid-rows-2 [&>[data-span]]:row-span-2'),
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
            data-span=""
            aria-label={t.board.toolbar.move}
            title={t.board.toolbar.moveHint}
            className={cn(
              'flex cursor-grab touch-none items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-accent focus-ring',
              upright ? 'h-5 w-9' : 'h-9 w-5',
              // Folded in two, the handle runs along both rows or columns.
              double && (upright ? 'w-auto' : 'h-auto'),
            )}
            onPointerDown={onHandleDown}
            onPointerMove={onHandleMove}
            onPointerUp={onHandleUp}
            onPointerCancel={onHandleUp}
            onKeyDown={onHandleKey}
          >
            <Icon path={upright ? mdiDragHorizontal : mdiDragVertical} />
          </button>
          <IslandDivider vertical={upright} span />
        </>
      )}
      {shown.map((entry) => {
        const { item, name, shortcut, icon } = entry
        const tool = item === 'image' || item === 'video' ? null : item
        return (
          <IconButton
            key={item}
            icon={icon}
            name={name}
            shortcut={shortcut}
            pressed={tool === null ? undefined : store.tool === tool}
            aria-expanded={
              tool !== null && WITH_FLYOUT.has(tool) && store.tool === tool
                ? !folded
                : undefined
            }
            aria-busy={(item === 'image' && uploading) || undefined}
            className={cn(item === 'image' && uploading && 'animate-pulse')}
            onClick={(event) => choose(entry, event.currentTarget)}
          />
        )
      })}
      {more.length > 0 && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <IconButton
              ref={moreButton}
              icon={mdiDotsHorizontal}
              name={t.board.toolbar.more}
              pressed={more.some(({ item }) => item === store.tool)}
              aria-busy={
                (uploading && more.some(({ item }) => item === 'image')) ||
                undefined
              }
              className={cn(
                uploading &&
                  more.some(({ item }) => item === 'image') &&
                  'animate-pulse',
              )}
            />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {more.map((entry) => (
              <DropdownMenuItem
                key={entry.item}
                onSelect={() => choose(entry, null)}
              >
                <Icon path={entry.icon} className="size-5" />
                {entry.name}
              </DropdownMenuItem>
            ))}
            {store.canEdit && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onSelect={() => setCustomizing(moreButton.current)}
                >
                  <Icon path={mdiTuneVariant} className="size-5" />
                  {t.board.toolbar.customize}
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      {foldable && (
        <>
          <IslandDivider vertical={upright} span />
          <IconButton
            data-span=""
            icon={mdiViewGridOutline}
            name={
              upright ? t.board.toolbar.twoColumns : t.board.toolbar.twoRows
            }
            pressed={double}
            className={cn(
              // Pressed, it looks quieter than a chosen tool: it is no tool.
              'aria-pressed:bg-accent aria-pressed:text-foreground aria-pressed:hover:bg-accent/80',
              double && (upright ? 'justify-self-center' : 'self-center'),
            )}
            onClick={() => {
              storeDouble(!double)
              setDouble(!double)
            }}
          />
        </>
      )}
      {customizing !== false && (
        <ToolbarCustomizerDialog
          opener={customizing}
          onClose={() => setCustomizing(false)}
        />
      )}
      {onImages !== undefined && (
        <input
          ref={fileInput}
          type="file"
          accept="image/png,image/jpeg,image/gif,image/webp,image/svg+xml"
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
      )}
      {store.tool === 'note' && flyout && (
        <Flyout edge={edge} label={t.board.toolbar.noteColour}>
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
        <Flyout edge={edge} label={t.board.tools.shape}>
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
            <Flyout edge={edge} label={t.board.tools.icon}>
              <p className="px-2 py-1.5 text-sm text-muted-foreground">
                {t.common.loading}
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
          label={t.board.tools.pen}
          // The colours and the widths in two rows, or two columns beside an
          // upright toolbar, so that the flyout stays narrow on a phone.
          className={upright ? 'flex-row' : 'flex-col'}
        >
          <div
            role="group"
            aria-label={t.board.toolbar.penColour}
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
              aria-label={t.board.toolbar.penWidth}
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
                  name={t.board.toolbar.stylusOnly}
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
