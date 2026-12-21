import { useT } from '@/i18n/LanguageContext'
import { lazy, Suspense, useLayoutEffect, useRef, useState } from 'react'
import {
  mdiAccountGroupOutline,
  mdiCardMultipleOutline,
  mdiNotePlusOutline,
  mdiPlusCircleOutline,
  mdiCommentOutline,
  mdiViewGridOutline,
  mdiAccountMultipleRemoveOutline,
  mdiArrangeBringToFront,
  mdiArrangeSendToBack,
  mdiBullseyeArrow,
  mdiContentDuplicate,
  mdiEmoticonHappyOutline,
  mdiEyeOffOutline,
  mdiEyeOutline,
  mdiFormatSize,
  mdiFormatText,
  mdiGroup,
  mdiLock,
  mdiUngroup,
  mdiLockOpenVariant,
  mdiPaletteOutline,
  mdiPlus,
  mdiResize,
  mdiSelectionMultiple,
  mdiTagTextOutline,
  mdiTextBoxEditOutline,
  mdiThumbsUpDownOutline,
  mdiCloseCircleOutline,
  mdiTrashCanOutline,
  mdiLinkEdit,
} from '@mdi/js'

import { selectedPad, tearOffBeside } from './pads'
import { selectedPool, takeDotBeside } from './dots'
import { DotPoolSettings } from './DotPoolSettings'
import { selectedMeter } from './mood'
import { TimelineSettings } from './TimelineSettings'
import { selectedWheel } from './wheel'
import { WheelSettings } from './WheelSettings'
import { MoodSettings } from './MoodSettings'
import { selectedRanking } from './rankingActions'
import { RankingSettings } from './RankingSettings'
import { selectedPoll } from './poll'
import { PollSettings } from './PollSettings'
import { selectedMatrix } from './matrix'
import { MatrixSettings } from './MatrixSettings'
import { canSpread, canStack, spreadSelection, stackSelection } from './stacks'
import {
  canGroup,
  canUngroup,
  groupSelection,
  ungroupSelection,
} from './groups'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Icon } from '@/components/Icon'
import {
  Popover,
  PopoverAnchor,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { useCoarsePointer } from '@/lib/useMediaQuery'

import {
  bringToFront,
  colorSelection,
  cycleTextSize,
  defaultNoteSize,
  setDoneHidden,
  setPlayedTogether,
  deleteSelection,
  duplicateSelection,
  lockSelection,
  selectionLocked,
  sendToBack,
  unlocked,
} from './actions'
import { useBoard } from './BoardContext'
import { EmojiImage } from './EmojiParts'
import { dockableSelection } from './docking'
import { boundsOf, union } from './geometry'
import { IconButton, Island, IslandDivider } from './Island'
import { HeadPicker, LinePicker } from './LineOptions'
import { markTopics, selectedTopics } from './mindmapActions'
import { selectedLot } from './parking'
import { toggleReaction } from './reactions'
import { canComment } from './comments'
import type { BoardStore } from './store'
import {
  COLOR_NAMES,
  INK_COLORS,
  colorsFor,
  NOTE_COLORS,
  reactionFor,
  REACTION_EMOJI,
  REACTION_NAMES,
  REACTIONS,
  hasText,
  isLocked,
  type InkColor,
  type NoteColor,
} from './model'
import { IconPalette } from './IconPalette'
import { ShapePalette } from './ShapePalette'
import { TextFormatPanel } from './TextFormatPanel'
import { TimerSettings } from './TimerSettings'

/** The space kept free around the bar: towards the selection, and towards the islands at the top. */
const GAP = 12
/** The space towards a selection that shows the markers of its docking points, which stay free. */
const GAP_WITH_MARKERS = 36
const TOP_ISLANDS = 64
const EDGE = 8

/** The emoji picker for reactions, loaded when it is opened first. */
/** Shows the comments of the element, with how many it holds. */
function CommentsButton({
  store,
  element,
}: {
  store: BoardStore
  element: string
}) {
  const t = useT()
  const count = store.commentsOn(element).length
  return (
    <IconButton
      icon={mdiCommentOutline}
      name={t.board.bar.comments(count)}
      pressed={store.commentsOf === element}
      onClick={() =>
        store.showComments(store.commentsOf === element ? null : element)
      }
    />
  )
}

const ReactionPicker = lazy(() => import('./ReactionPicker'))
const TopicMarkPicker = lazy(() => import('./TopicMarkPicker'))

/**
 * The bar next to the selection with what can be done to it. It lies above the
 * selection where there is room, below it otherwise, and never leaves the window.
 */
export function SelectionBar() {
  const t = useT()
  const { store } = useBoard()
  const bar = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 280, h: 46 })
  const coarse = useCoarsePointer()
  const selected = store.selected()
  const note =
    selected.length === 1 && selected[0].type === 'note' ? selected[0] : null
  // Guests have no account to comment with.
  const commentable =
    selected.length === 1 && canComment(selected[0]) && !store.isGuest
      ? selected[0]
      : null
  // Viewers get the bar only to react, comment, or show the selection to everyone.
  const shown = selected.length > 0 && !store.busy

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
        aria-label={t.board.menu.selection}
        data-slot="selection-bar"
        style={{ left, top }}
      >
        {note !== null && <ReactMenu store={store} note={note.id} />}
        {commentable !== null && (
          <CommentsButton store={store} element={commentable.id} />
        )}
        <IconButton
          icon={mdiBullseyeArrow}
          name={t.highlight.menu}
          shortcut="Shift+P"
          onClick={() => store.highlight(store.selection)}
        />
      </Island>
    )
  }

  // Locked elements take no changes: what is offered is for the rest.
  const open = unlocked(selected)
  const locked = selectionLocked(store)
  // Images and emoji have no colour: the palette is for the rest, and is not
  // offered when nothing else is selected.
  const colorable = open.filter((element) => colorsFor(element.type).length > 0)
  // To-do lists and note pads take the colours of sticky notes.
  const notes = open.filter(
    (element) =>
      element.type === 'note' ||
      element.type === 'todo' ||
      element.type === 'pad',
  )
  const todos = open.filter((element) => element.type === 'todo')
  const allDoneHidden =
    todos.length > 0 && todos.every((element) => element.data.hideDone)
  const colors: readonly (NoteColor | InkColor)[] =
    notes.length === colorable.length
      ? (Object.keys(NOTE_COLORS) as NoteColor[])
      : (Object.keys(INK_COLORS) as InkColor[])
  const shapes = open.filter((element) => element.type === 'shape')
  const lines = open.filter((element) => element.type === 'line')
  const texts = open.filter((element) => element.type === 'text')
  // Icons and timers take the colours of shapes, drawn as icons are.
  const icons = open.filter(
    (element) =>
      element.type === 'icon' ||
      element.type === 'timer' ||
      element.type === 'table' ||
      element.type === 'timeline' ||
      element.type === 'matrix' ||
      element.type === 'dot',
  )
  const timer =
    open.length === 1 && selected.length === 1 && open[0].type === 'timer'
      ? open[0]
      : null
  const videos = open.filter((element) => element.type === 'video')
  const wheel = store.canEdit ? selectedWheel(store) : undefined
  const allTogether =
    videos.length > 0 && videos.every((element) => element.data.together)
  const lot = selectedLot(store)
  const pad = store.canEdit ? selectedPad(store) : undefined
  const pool = store.canEdit ? selectedPool(store) : undefined
  const meter = store.canEdit ? selectedMeter(store) : undefined
  const timeline =
    store.canEdit &&
    selected.length === 1 &&
    selected[0].type === 'timeline' &&
    !isLocked(selected[0])
      ? selected[0]
      : undefined
  const ranking = store.canEdit ? selectedRanking(store) : undefined
  const poll = store.canEdit ? selectedPoll(store) : undefined
  const matrix = store.canEdit ? selectedMatrix(store) : undefined

  return (
    <Island
      ref={bar}
      role="toolbar"
      aria-label={t.board.menu.selection}
      data-slot="selection-bar"
      style={{ left, top }}
    >
      {colorable.length === 0 ? null : icons.length === colorable.length ? (
        <Popover>
          <PopoverTrigger asChild>
            <IconButton icon={mdiPaletteOutline} name={t.board.bar.colour} />
          </PopoverTrigger>
          <PopoverContent
            align="start"
            aria-label={
              timer !== null ? t.board.bar.timerColour : t.board.bar.iconColour
            }
            data-slot="icon-palette"
          >
            <IconPalette />
          </PopoverContent>
        </Popover>
      ) : shapes.length === colorable.length ? (
        <Popover>
          <PopoverTrigger asChild>
            <IconButton icon={mdiPaletteOutline} name={t.board.bar.colour} />
          </PopoverTrigger>
          <PopoverContent
            align="start"
            aria-label={t.board.bar.shapeColour}
            data-slot="shape-palette"
          >
            <ShapePalette />
          </PopoverContent>
        </Popover>
      ) : (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <IconButton icon={mdiPaletteOutline} name={t.board.bar.colour} />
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
                      color in NOTE_COLORS && notes.length === colorable.length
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
      {shapes.length > 0 && (
        <Popover>
          <PopoverTrigger asChild>
            <IconButton icon={mdiFormatText} name={t.textFormat.title} />
          </PopoverTrigger>
          <PopoverContent
            align="start"
            aria-label={t.textFormat.title}
            data-slot="text-format-panel"
            className="w-max"
          >
            <TextFormatPanel />
          </PopoverContent>
        </Popover>
      )}
      {lines.length > 0 && (
        <>
          <HeadPicker lines={lines} end="start" />
          <HeadPicker lines={lines} end="end" />
          <LinePicker lines={lines} />
          {lines.length === 1 && selected.length === 1 && (
            <IconButton
              icon={mdiTagTextOutline}
              name={t.board.menu.editLabel}
              onClick={() => store.startEditing(lines[0].id)}
            />
          )}
        </>
      )}
      {timer !== null && <TimerSettings timer={timer} />}
      {videos.length > 0 && store.videosEnabled && (
        <IconButton
          icon={mdiAccountGroupOutline}
          name={t.board.bar.playTogether}
          pressed={allTogether}
          onClick={() => setPlayedTogether(store, !allTogether)}
        />
      )}
      {open.length === 1 &&
        selected.length === 1 &&
        open[0].type === 'link' && (
          <IconButton
            icon={mdiLinkEdit}
            name={t.board.bar.editLink}
            onClick={() => store.setLinkEditing(open[0].id)}
          />
        )}
      {texts.length > 0 && (
        <IconButton
          icon={mdiFormatSize}
          name={t.board.bar.textSize}
          onClick={() => cycleTextSize(store)}
        />
      )}
      {todos.length > 0 && (
        <IconButton
          icon={allDoneHidden ? mdiEyeOutline : mdiEyeOffOutline}
          name={allDoneHidden ? t.board.bar.showDone : t.board.bar.hideDone}
          onClick={() => setDoneHidden(store, !allDoneHidden)}
        />
      )}
      {open.length > 0 &&
        selected.every((element) => element.type === 'note') && (
          <IconButton
            icon={mdiResize}
            name={t.board.bar.defaultSize}
            onClick={() => defaultNoteSize(store)}
          />
        )}
      {open.length > 0 && selectedTopics(store).length > 0 && (
        <MarkMenu store={store} />
      )}
      {note !== null && <ReactMenu store={store} note={note.id} />}
      {commentable !== null && (
        <CommentsButton store={store} element={commentable.id} />
      )}
      {lot !== null && !store.isGuest && (
        <IconButton
          icon={mdiAccountMultipleRemoveOutline}
          name={t.board.menu.unparkAll}
          disabled={store.parkedIn(lot.id).length === 0}
          onClick={() => store.unparkAll(lot.id)}
        />
      )}
      {pad !== undefined && (
        <IconButton
          icon={mdiNotePlusOutline}
          name={t.board.menu.tearOff}
          onClick={() => tearOffBeside(store)}
        />
      )}
      {pool !== undefined && (
        <>
          {!isLocked(pool) && <DotPoolSettings pool={pool} />}
          <IconButton
            icon={mdiPlusCircleOutline}
            name={t.board.menu.takeDot}
            onClick={() => takeDotBeside(store)}
          />
        </>
      )}
      {meter !== undefined && <MoodSettings meter={meter} />}
      {timeline !== undefined && <TimelineSettings timeline={timeline} />}
      {ranking !== undefined && <RankingSettings ranking={ranking} />}
      {poll !== undefined && <PollSettings key={poll.id} poll={poll} />}
      {wheel !== undefined && (
        <WheelSettings wheel={wheel.wheel} notes={wheel.notes} />
      )}
      {matrix !== undefined && <MatrixSettings matrix={matrix} />}
      {coarse && <TouchActions store={store} />}
      <IslandDivider />
      {canStack(store) && (
        <IconButton
          icon={mdiCardMultipleOutline}
          name={t.board.menu.stack}
          onClick={() => stackSelection(store)}
        />
      )}
      {canSpread(store) && (
        <IconButton
          icon={mdiViewGridOutline}
          name={t.board.bar.spreadOut}
          onClick={() => spreadSelection(store, 'grid')}
        />
      )}
      {canGroup(store) && (
        <IconButton
          icon={mdiGroup}
          name={t.board.menu.group}
          onClick={() => groupSelection(store)}
        />
      )}
      {canUngroup(store) && (
        <IconButton
          icon={mdiUngroup}
          name={t.board.menu.ungroup}
          onClick={() => ungroupSelection(store)}
        />
      )}
      <IconButton
        icon={mdiBullseyeArrow}
        name={t.highlight.menu}
        shortcut="Shift+P"
        onClick={() => store.highlight(store.selection)}
      />
      <IconButton
        icon={locked ? mdiLockOpenVariant : mdiLock}
        name={locked ? t.board.menu.unlock : t.board.menu.lock}
        onClick={() => lockSelection(store, !locked)}
      />
      <IconButton
        icon={mdiContentDuplicate}
        name={t.board.menu.duplicate}
        onClick={() => duplicateSelection(store)}
      />
      {open.length > 0 && (
        <>
          <IconButton
            icon={mdiArrangeBringToFront}
            name={t.board.menu.toFront}
            onClick={() => bringToFront(store)}
          />
          <IconButton
            icon={mdiArrangeSendToBack}
            name={t.board.menu.toBack}
            onClick={() => sendToBack(store)}
          />
          <IslandDivider />
          <IconButton
            icon={mdiTrashCanOutline}
            name={t.board.menu.delete}
            onClick={() => deleteSelection(store)}
          />
        </>
      )}
    </Island>
  )
}

/**
 * "React": the six quick emoji, each giving the person's reaction to the note
 * or taking it back, and "More emoji…", which opens the emoji picker.
 */
function ReactMenu({ store, note }: { store: BoardStore; note: string }) {
  const t = useT()
  const [picking, setPicking] = useState(false)
  // The picker opens once the menu has closed, so that closing does not close it again.
  const pickNext = useRef(false)
  return (
    <Popover open={picking} onOpenChange={setPicking}>
      <DropdownMenu>
        <PopoverAnchor asChild>
          <DropdownMenuTrigger asChild>
            <IconButton
              icon={mdiEmoticonHappyOutline}
              name={t.board.bar.react}
            />
          </DropdownMenuTrigger>
        </PopoverAnchor>
        <DropdownMenuContent
          align="start"
          className="flex min-w-0 flex-wrap gap-0.5 p-1"
          aria-label={t.board.bar.reactions}
          onCloseAutoFocus={(event) => {
            if (pickNext.current) {
              pickNext.current = false
              event.preventDefault()
              setPicking(true)
            }
          }}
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
              <EmojiImage emoji={REACTION_EMOJI[emoji]} className="size-5" />
            </DropdownMenuItem>
          ))}
          <DropdownMenuItem
            aria-label={t.board.bar.moreEmoji}
            title={t.board.bar.moreEmoji}
            className="size-9 justify-center p-0"
            onSelect={() => {
              pickNext.current = true
            }}
          >
            <Icon path={mdiPlus} className="size-5" />
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <PopoverContent
        align="start"
        aria-label={t.board.bar.reactWith}
        data-slot="reaction-picker"
        className="w-[17.5rem] max-w-[calc(100vw-1.5rem)]"
        // The search field takes the focus itself.
        onOpenAutoFocus={(event) => event.preventDefault()}
      >
        <Suspense
          fallback={
            <p className="px-1 py-1.5 text-sm text-muted-foreground">
              {t.common.loading}
            </p>
          }
        >
          <ReactionPicker
            onReact={(emoji) => {
              store.react(note, reactionFor(emoji), true)
              setPicking(false)
            }}
            onClose={() => setPicking(false)}
          />
        </Suspense>
      </PopoverContent>
    </Popover>
  )
}

/** The quick marks for topics, for pros and cons and the like: fully qualified emoji of the set. */
const QUICK_MARKS = [
  ['plus', '➕'],
  ['minus', '➖'],
  ['thumbsUp', '👍'],
  ['thumbsDown', '👎'],
  ['check', '✅'],
  ['cross', '❌'],
  ['question', '❓'],
  ['star', '⭐'],
  ['warning', '⚠️'],
  ['idea', '💡'],
] as const

/**
 * "Mark": the quick marks for the selected topics, "More emoji and icons…",
 * which opens the picker, and "Remove mark" when a topic has one.
 */
function MarkMenu({ store }: { store: BoardStore }) {
  const t = useT()
  const [picking, setPicking] = useState(false)
  // The picker opens once the menu has closed, so that closing does not close it again.
  const pickNext = useRef(false)
  const topics = selectedTopics(store)
  const marked = topics.some(
    (topic) => topic.data.emoji !== undefined || topic.data.icon !== undefined,
  )
  const every = (emoji: string) =>
    topics.every((topic) => topic.data.emoji === emoji)
  return (
    <Popover open={picking} onOpenChange={setPicking}>
      <DropdownMenu>
        <PopoverAnchor asChild>
          <DropdownMenuTrigger asChild>
            <IconButton icon={mdiThumbsUpDownOutline} name={t.board.bar.mark} />
          </DropdownMenuTrigger>
        </PopoverAnchor>
        <DropdownMenuContent
          align="start"
          className="flex w-[12.5rem] min-w-0 flex-wrap gap-0.5 p-1"
          aria-label={t.board.bar.marks}
          data-slot="mark-menu"
          onCloseAutoFocus={(event) => {
            if (pickNext.current) {
              pickNext.current = false
              event.preventDefault()
              setPicking(true)
            }
          }}
        >
          {QUICK_MARKS.map(([name, emoji]) => (
            <DropdownMenuItem
              key={name}
              aria-label={t.board.bar.markNames[name]}
              title={t.board.bar.markNames[name]}
              data-mark={emoji}
              data-given={every(emoji) || undefined}
              className="size-9 justify-center p-0 data-given:bg-accent"
              onSelect={() => markTopics(store, { emoji })}
            >
              <EmojiImage emoji={emoji} className="size-5" />
            </DropdownMenuItem>
          ))}
          <DropdownMenuItem
            aria-label={t.board.bar.moreMarks}
            title={t.board.bar.moreMarks}
            className="size-9 justify-center p-0"
            onSelect={() => {
              pickNext.current = true
            }}
          >
            <Icon path={mdiPlus} className="size-5" />
          </DropdownMenuItem>
          {marked && (
            <DropdownMenuItem
              aria-label={t.board.bar.removeMark}
              title={t.board.bar.removeMark}
              className="size-9 justify-center p-0"
              onSelect={() => markTopics(store, null)}
            >
              <Icon path={mdiCloseCircleOutline} className="size-5" />
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      <PopoverContent
        align="start"
        aria-label={t.board.bar.markWith}
        data-slot="mark-picker"
        className="w-[17.5rem] max-w-[calc(100vw-1.5rem)]"
        // The search field takes the focus itself.
        onOpenAutoFocus={(event) => event.preventDefault()}
      >
        <Suspense
          fallback={
            <p className="px-1 py-1.5 text-sm text-muted-foreground">
              {t.common.loading}
            </p>
          }
        >
          <TopicMarkPicker
            onMark={(mark) => {
              markTopics(store, mark)
              setPicking(false)
            }}
            onClose={() => setPicking(false)}
          />
        </Suspense>
      </PopoverContent>
    </Popover>
  )
}

/**
 * What a mouse does with a double click and Shift, as buttons for fingers: editing the text of the
 * one element selected, and picking several elements with taps.
 */
function TouchActions({ store }: { store: BoardStore }) {
  const t = useT()
  const selected = store.selected()
  const box =
    selected.length === 1 && hasText(selected[0]) && !isLocked(selected[0])
      ? selected[0]
      : undefined
  return (
    <>
      {box !== undefined && (
        <IconButton
          icon={mdiTextBoxEditOutline}
          name={t.board.bar.editText}
          onClick={() => store.startEditing(box.id)}
        />
      )}
      <IconButton
        icon={mdiSelectionMultiple}
        name={t.board.menu.selectSeveral}
        pressed={store.multiSelect}
        onClick={() => store.setMultiSelect(!store.multiSelect)}
      />
    </>
  )
}
