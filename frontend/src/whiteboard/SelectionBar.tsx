import { useLayoutEffect, useRef, useState } from 'react'
import {
  mdiArrangeBringToFront,
  mdiArrangeSendToBack,
  mdiContentDuplicate,
  mdiEmoticonHappyOutline,
  mdiEyeOffOutline,
  mdiEyeOutline,
  mdiFormatSize,
  mdiPaletteOutline,
  mdiSelectionMultiple,
  mdiTextBoxEditOutline,
  mdiTrashCanOutline,
} from '@mdi/js'

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { useCoarsePointer } from '@/lib/useMediaQuery'

import {
  bringToFront,
  colorSelection,
  cycleTextSize,
  setDoneHidden,
  deleteSelection,
  duplicateSelection,
  sendToBack,
} from './actions'
import { useBoard } from './BoardContext'
import { dockableSelection } from './docking'
import { boundsOf, union } from './geometry'
import { IconButton, Island, IslandDivider } from './Island'
import { HeadPicker, LinePicker } from './LineOptions'
import { toggleReaction } from './reactions'
import type { BoardStore } from './store'
import {
  COLOR_NAMES,
  INK_COLORS,
  NOTE_COLORS,
  REACTION_EMOJI,
  REACTION_NAMES,
  REACTIONS,
  hasText,
  type InkColor,
  type NoteColor,
} from './model'
import { IconPalette } from './IconPalette'
import { ShapePalette } from './ShapePalette'

/** The space kept free around the bar: towards the selection, and towards the islands at the top. */
const GAP = 12
/** The space towards a selection that shows the markers of its docking points, which stay free. */
const GAP_WITH_MARKERS = 36
const TOP_ISLANDS = 64
const EDGE = 8

/**
 * The bar next to the selection with what can be done to it. It lies above the
 * selection where there is room, below it otherwise, and never leaves the window.
 */
export function SelectionBar() {
  const { store } = useBoard()
  const bar = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 280, h: 46 })
  const coarse = useCoarsePointer()
  const selected = store.selected()
  const note =
    selected.length === 1 && selected[0].type === 'note' ? selected[0] : null
  // Viewers get the bar only to react to a single note.
  const shown =
    (store.canEdit ? selected.length > 0 : note !== null) && !store.busy

  // The bar is as wide as its buttons, which depend on what is selected.
  const kinds = [...new Set(selected.map((element) => element.type))]
    .sort()
    .join(' ')
  useLayoutEffect(() => {
    const rect = bar.current?.getBoundingClientRect()
    if (rect !== undefined && rect.width > 0) {
      setSize((known) =>
        Math.abs(rect.width - known.w) > 0.5 ||
        Math.abs(rect.height - known.h) > 0.5
          ? { w: rect.width, h: rect.height }
          : known,
      )
    }
  }, [shown, kinds, store.canEdit, coarse])

  const bounds = union(
    selected.map((element) => boundsOf(element, store.scene)),
  )
  if (!shown || bounds === null) {
    return null
  }
  const box = store.boxToScreen(bounds)
  const gap = dockableSelection(store) !== undefined ? GAP_WITH_MARKERS : GAP
  const maxLeft = Math.max(EDGE, window.innerWidth - size.w - EDGE)
  const left = Math.min(maxLeft, Math.max(EDGE, box.x + box.w / 2 - size.w / 2))
  const above = box.y - gap - size.h
  const below = box.y + box.h + gap
  const top =
    above >= TOP_ISLANDS
      ? above
      : below + size.h <= window.innerHeight - TOP_ISLANDS
        ? below
        : TOP_ISLANDS

  if (!store.canEdit) {
    return (
      <Island
        ref={bar}
        role="toolbar"
        aria-label="Selection"
        data-slot="selection-bar"
        style={{ left, top }}
      >
        {note !== null && <ReactMenu store={store} note={note.id} />}
      </Island>
    )
  }

  // To-do lists take the colours of sticky notes.
  const notes = selected.filter(
    (element) => element.type === 'note' || element.type === 'todo',
  )
  const todos = selected.filter((element) => element.type === 'todo')
  const allDoneHidden =
    todos.length > 0 && todos.every((element) => element.data.hideDone)
  const colors: readonly (NoteColor | InkColor)[] =
    notes.length === selected.length
      ? (Object.keys(NOTE_COLORS) as NoteColor[])
      : (Object.keys(INK_COLORS) as InkColor[])
  const shapes = selected.filter((element) => element.type === 'shape')
  const lines = selected.filter((element) => element.type === 'line')
  const texts = selected.filter((element) => element.type === 'text')
  const icons = selected.filter((element) => element.type === 'icon')

  return (
    <Island
      ref={bar}
      role="toolbar"
      aria-label="Selection"
      data-slot="selection-bar"
      style={{ left, top }}
    >
      {icons.length === selected.length ? (
        <Popover>
          <PopoverTrigger asChild>
            <IconButton icon={mdiPaletteOutline} name="Colour" />
          </PopoverTrigger>
          <PopoverContent
            align="start"
            aria-label="Colour of the icon"
            data-slot="icon-palette"
          >
            <IconPalette />
          </PopoverContent>
        </Popover>
      ) : shapes.length === selected.length ? (
        <Popover>
          <PopoverTrigger asChild>
            <IconButton icon={mdiPaletteOutline} name="Colour" />
          </PopoverTrigger>
          <PopoverContent
            align="start"
            aria-label="Colour of the shape"
            data-slot="shape-palette"
          >
            <ShapePalette />
          </PopoverContent>
        </Popover>
      ) : (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <IconButton icon={mdiPaletteOutline} name="Colour" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            {colors.map((color) => (
              <DropdownMenuItem
                key={color}
                onSelect={() => colorSelection(store, color)}
              >
                <span
                  aria-hidden="true"
                  className="size-4 rounded-sm border border-black/15"
                  style={{
                    backgroundColor:
                      color in NOTE_COLORS && notes.length === selected.length
                        ? NOTE_COLORS[color as NoteColor]
                        : INK_COLORS[color as InkColor].stroke,
                  }}
                />
                {COLOR_NAMES[color]}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      {lines.length > 0 && (
        <>
          <HeadPicker lines={lines} end="start" />
          <HeadPicker lines={lines} end="end" />
          <LinePicker lines={lines} />
        </>
      )}
      {texts.length > 0 && (
        <IconButton
          icon={mdiFormatSize}
          name="Text size"
          onClick={() => cycleTextSize(store)}
        />
      )}
      {todos.length > 0 && (
        <IconButton
          icon={allDoneHidden ? mdiEyeOutline : mdiEyeOffOutline}
          name={allDoneHidden ? 'Show done' : 'Hide done'}
          onClick={() => setDoneHidden(store, !allDoneHidden)}
        />
      )}
      {note !== null && <ReactMenu store={store} note={note.id} />}
      {coarse && <TouchActions store={store} />}
      <IslandDivider />
      <IconButton
        icon={mdiContentDuplicate}
        name="Duplicate"
        onClick={() => duplicateSelection(store)}
      />
      <IconButton
        icon={mdiArrangeBringToFront}
        name="Bring to front"
        onClick={() => bringToFront(store)}
      />
      <IconButton
        icon={mdiArrangeSendToBack}
        name="Send to back"
        onClick={() => sendToBack(store)}
      />
      <IslandDivider />
      <IconButton
        icon={mdiTrashCanOutline}
        name="Delete"
        onClick={() => deleteSelection(store)}
      />
    </Island>
  )
}

/** "React": the six emoji, each giving the person's reaction to the note or taking it back. */
function ReactMenu({ store, note }: { store: BoardStore; note: string }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <IconButton icon={mdiEmoticonHappyOutline} name="React" />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className="flex min-w-0 gap-0.5 p-1"
        aria-label="Reactions"
      >
        {REACTIONS.map((emoji) => (
          <DropdownMenuItem
            key={emoji}
            aria-label={REACTION_NAMES[emoji]}
            title={REACTION_NAMES[emoji]}
            data-given={store.hasReacted(note, emoji) || undefined}
            className="size-9 justify-center p-0 text-lg data-given:bg-accent"
            onSelect={() => toggleReaction(store, note, emoji)}
          >
            <span aria-hidden="true">{REACTION_EMOJI[emoji]}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/**
 * What a mouse does with a double click and Shift, as buttons for fingers: editing the text of the
 * one element selected, and picking several elements with taps.
 */
function TouchActions({ store }: { store: BoardStore }) {
  const selected = store.selected()
  const box =
    selected.length === 1 && hasText(selected[0]) ? selected[0] : undefined
  return (
    <>
      {box !== undefined && (
        <IconButton
          icon={mdiTextBoxEditOutline}
          name="Edit text"
          onClick={() => store.startEditing(box.id)}
        />
      )}
      <IconButton
        icon={mdiSelectionMultiple}
        name="Select several"
        pressed={store.multiSelect}
        onClick={() => store.setMultiSelect(!store.multiSelect)}
      />
    </>
  )
}
