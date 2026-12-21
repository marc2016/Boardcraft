import { useT } from '@/i18n/LanguageContext'
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'

import { cn } from '@/lib/utils'

import {
  connectedBlank,
  connectedCopy,
  gridPlacement,
  newLine,
  newShape,
  newText,
  placedAt,
  placeGlyph,
  placeInbox,
  placeParking,
  placeTimer,
  placeNote,
  placeTodo,
  placeShape,
  unlocked,
} from './actions'
import { newAnonymousArea, placeAnonymousArea } from './anonymousAreas'
import { useBoard } from './BoardContext'
import { Bin } from './Bin'
import { BIN_FINGER_REACH, onBin } from './binArea'
import { settleStacks, stackPlaces } from './stacks'
import { onStrip, placePad, tornNote } from './pads'
import { isAnonymousMood, moodValueAt, onMoodStrip, placeMeter } from './mood'
import { onWheelHub, placeWheel } from './wheel'
import { isAnonymousPoll, placePoll, pollOptionAt, tapOp } from './poll'
import {
  keptInPlace,
  placeMatrix,
  quadrantCounts,
  quadrantDrop,
} from './matrix'
import { matrixPartAt } from './matrixLayout'
import { isContainer } from './roomContents'
import {
  columnColorAt,
  HIDE_POINTER_AFTER,
  isAnonymousPool,
  onPoolStrip,
  placePool,
  pulledDot,
} from './dots'
import {
  addColumn,
  addRow,
  canAddColumn,
  canAddRow,
  dropTarget,
  placeTable,
  removeColumn,
  removeRow,
  settleTables,
} from './tables'
import { placeTimeline, settleTimelines, timelineDrop } from './timelines'
import {
  dayAt,
  dropBox,
  timelineLayout,
  timelinePartAt,
  withPartMoved,
  type TimelinePart,
} from './timelineLayout'
import {
  notesOf,
  partAt,
  tableControlAt,
  tableControls,
  tableLayout,
  type TableControl,
} from './tableLayout'
import { TableControls } from './TableControls'
import {
  dockableSelection,
  DOCK_REACH,
  markerAt,
  markerPoint,
  MARKER_OFFSET,
  MARKER_REACH,
  MARKER_RADIUS,
} from './docking'
import { ElementView, NoteInk } from './ElementView'
import { ERASER_RADIUS, erase, sweptBox } from './eraser'
import {
  drawGroups,
  isInk,
  noteOf,
  setCarrying,
  carriedByRoom,
  moveCarried,
  settled,
  settleStrokes,
  strokeIds,
  withInk,
  visibleAt,
  withoutCarried,
} from './ink'
import {
  boundsOf,
  dockPoint,
  boxFrom,
  elementAt,
  grownToFitText,
  inProportion,
  intersects,
  lineEnds,
  linePath,
  pathKey,
  moved,
  resized,
  union,
  centerOf,
  cornersOf,
  frameOf,
  intoFrame,
  outOfFrame,
  rotationOf,
  turned,
  withRotation,
  type Box,
  type Point,
  type Scene,
} from './geometry'
import {
  canRotate,
  pivotOf,
  snappedAngle,
  turnedAround,
  turning,
} from './rotation'
import {
  isEditable,
  inOrder,
  isAttachable,
  MIN_SIZE,
  newId,
  INK_COLORS,
  MAX_PEN_POINTS,
  PEN_WIDTHS,
  PERSON_COLORS,
  SIDES,
  TEXT_COLOR,
  type BoardElement,
  type PadElement,
  type DotPoolElement,
  type ShapeColor,
  type MatrixElement,
  type TableElement,
  type TimelineElement,
  type RankingElement,
  type AttachableElement,
  type BoxElement,
  type LineEnd,
  type PenElement,
  type Side,
  isLocked,
} from './model'
import { topicColor, type Forest } from './mindmap'
import {
  addChild,
  addSibling,
  dropBranch,
  placeCentre,
  relayoutAround,
  selectedTopic,
  toggleFold,
} from './mindmapActions'
import { controlAt, topicControls, type TopicControl } from './mindmapControls'
import { BranchLines, TopicControls } from './MindMapLayer'
import { BIN_EXIT_MS, Motion, type Leaving } from './motion'
import { InboxOverlays } from './InboxOverlays'
import { ParkingLots } from './ParkingLots'
import { ReactionChips } from './ReactionChips'
import { TimerControls } from './TimerControls'
import { LockBadges } from './LockBadges'
import { CommentBadges } from './CommentBadges'
import { VideoPlayers } from './VideoPlayers'
import { LinkButtons } from './LinkButtons'
import { LiveTimers } from './timerReading'
import { RemoteCursors } from './RemoteCursors'
import {
  snapBox,
  snapPoint,
  snapTargets,
  SNAP_DISTANCE,
  WHOLE,
  type Edge,
  type Guide,
  type SnapOptions,
  type SnapTarget,
} from './snapping'
import { togglesSelection } from './platform'
import {
  collapsedTo,
  membersOf,
  openGroup,
  pickFor,
  withGroups,
} from './groups'
import { fingersOnlyMove, PALM_GRACE, storedPressure } from './stylus'
import type { BoardStore } from './store'
import { TextEditor } from './TextEditor'
import { entryBoxAt, todoFocusAt } from './todo'
import {
  dropIndexAt,
  isAnonymousRanking,
  movedOrder,
  onRankingChip,
  onRankingHeader,
  rankingHeight,
  rankingLayout,
  rowAt,
  viewOf,
} from './ranking'
import { RankingEditor } from './RankingEditor'
import {
  dropNoteIntoRanking,
  placeRanking,
  rankingDropAt,
} from './rankingActions'
import { TodoEditor } from './TodoEditor'

const HANDLES = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'] as const
type Handle = (typeof HANDLES)[number]
const CORNERS: readonly Handle[] = ['nw', 'ne', 'se', 'sw']
const OPPOSITE_HANDLE: Record<Handle, Handle> = {
  nw: 'se',
  n: 's',
  ne: 'sw',
  e: 'w',
  se: 'nw',
  s: 'n',
  sw: 'ne',
  w: 'e',
}

/** How close, in pixels of the screen, the pointer has to be to something to hit it. */
const HANDLE_REACH = 9
/** The same for a finger, which covers more than it hits: half of a 44 px target. */
const FINGER_REACH = 22
const HIT_TOLERANCE = 6
/** A pointer that moved less than this was not dragged. */
const DRAG_THRESHOLD = 4
/** How long a finger holds still on an element before the menu of the selection opens, in milliseconds. */
const LONG_PRESS = 500
/** Two taps on the same element at most this far apart in time and space are a double tap. */
const DOUBLE_TAP_TIME = 300
const DOUBLE_TAP_DISTANCE = 24

const HANDLE_CURSOR: Record<Handle, string> = {
  nw: 'nwse-resize',
  se: 'nwse-resize',
  ne: 'nesw-resize',
  sw: 'nesw-resize',
  n: 'ns-resize',
  s: 'ns-resize',
  e: 'ew-resize',
  w: 'ew-resize',
}

type Gesture =
  | {
      kind: 'pan'
      last: Point
      /** Pressed with the right mouse button: a drag moves the view, a click opens the menu. */
      right?: { start: Point; dragged: boolean; menuAsked: boolean }
    }
  /** Pressed on an element: becomes a move once the pointer is dragged. */
  | {
      kind: 'move'
      startScreen: Point
      start: Point
      originals: BoardElement[] | null
      /** The box around the originals, which is what snaps. */
      startBox: Box | null
      /** The elements it can snap to, found when the drag begins. */
      targets: SnapTarget[]
      /** Pressed without dragging on one of several selected elements: only it (or its group) stays selected. */
      collapse: readonly string[] | null
      /** Pressed on the sheet of a pad: a drag tears off a new note and moves that, not the pad. */
      tear?: PadElement
      /** Pressed on a pile of a dot pool: a drag pulls out a new dot of that colour and moves that, not the pool. */
      pull?: { pool: DotPoolElement; color: ShapeColor }
      /** What the moved rooms carry, as it was when the drag began: it moves with them. */
      carried?: BoardElement[]
    }
  | {
      kind: 'resize'
      handle: Handle
      from: Box
      /** A single turned element resizes in its own frame, not in the bounds. */
      turned: BoardElement | null
      /** How far the handle lay from where it was pressed, on the board: a finger seldom hits it exactly. */
      grab: Point
      originals: BoardElement[]
      started: boolean
      targets: SnapTarget[]
      /** A single matrix resized: it and what lay in it when the resize began, which keeps its place among the quadrants. */
      matrix?: { before: MatrixElement; carried: BoardElement[] }
    }
  | {
      kind: 'rotate'
      /** What turns, as it was when the press began: the selection and the ink of its notes. */
      originals: BoardElement[]
      pivot: Point
      /** The angle of the pointer around the pivot when pressed, in degrees. */
      startAngle: number
      /** The angle of a single turned element when pressed: steps and snapping count from upright. */
      base: number
      started: boolean
    }
  | { kind: 'end'; id: string; which: 'from' | 'to'; started: boolean }
  | {
      kind: 'marquee'
      start: Point
      base: readonly string[]
      /** The locked element the press began on: it stays selected until the pointer moves away. */
      locked?: string
    }
  | {
      kind: 'shape'
      startScreen: Point
      start: Point
      id: string | null
      targets: SnapTarget[]
    }
  | { kind: 'pen'; element: PenElement }
  /** The eraser, or the eraser end of a stylus, rubbing out strokes; `last` is where it was. */
  | { kind: 'erase'; last: Point }
  | {
      kind: 'arrow'
      startScreen: Point
      from: LineEnd
      id: string | null
      /** Pressed on the marker of a docking point: a click or an end on the empty board makes a connected copy. */
      fromMarker: { element: string; side: Side } | null
    }
  /** Pressed on the scale of a mood meter: the person's own slider follows until it is let go. */
  | { kind: 'mood'; id: string; value: number }
  /** Pressed on a milestone or a phase of a timeline: it follows by whole days; without a drag, the timeline is selected. */
  | {
      kind: 'timeline'
      original: TimelineElement
      part: TimelinePart
      grabDay: number
      startScreen: Point
      started: boolean
    }
  /**
   * Pressed on an entry of a ranking: once the pointer moves, the entry follows
   * it; let go, it lands where the line shows. Without moving, a press selects.
   */
  | {
      kind: 'rank'
      id: string
      entry: string
      startScreen: Point
      /** The ids in the order sorted, as they were at the press. */
      order: string[]
      /** Whether the shared list is sorted, or the person's own order. */
      shared: boolean
      dragging: boolean
      /** The place before which the entry lands, as an index of `order`. */
      to: number
    }
  /** Pressed on an answer of a poll: letting go on it votes for it, or takes the vote back. */
  | { kind: 'poll'; id: string; option: string }
  /** Tools that act where the pointer is let go without having been dragged. */
  | { kind: 'click'; startScreen: Point }
  | { kind: 'none' }

const NONE: ReadonlySet<string> = new Set()

/** A ranking as this screen shows it: the view the person chose, their own order, and the order while an entry is dragged. */
function shownRanking(store: BoardStore, ranking: RankingElement) {
  const preview =
    store.rankingPreview?.id === ranking.id ? store.rankingPreview.order : null
  if (store.editing === ranking.id) {
    // Written in the order of the shared list, where the fields of the editor lie.
    return rankingLayout(ranking.data, 'shared')
  }
  return rankingLayout(
    ranking.data,
    viewOf(ranking.data, store.rankingView(ranking.id)),
    store.ownOrder(ranking.id),
    preview,
  )
}

/** Where typing starts when a ranking is opened at a point: the entry there in the shared list, or the title. */
function rankingFocusAt(ranking: RankingElement, point: Point): string {
  const layout = rankingLayout(ranking.data, 'shared')
  return rowAt(layout, point.y)?.entry.id ?? 'title'
}

/** Whether a topic is shown as the centre of its map. */
function isCentre(element: BoardElement, forest: Forest): boolean {
  return forest.get(element.id)?.depth === 0
}

/** After a single sticky note was resized, new notes on this device take its size. */
function rememberNoteSize(
  store: BoardStore,
  originals: readonly BoardElement[],
) {
  if (originals.length !== 1 || originals[0].type !== 'note') {
    return
  }
  const note = store.get(originals[0].id)
  if (note?.type === 'note') {
    store.rememberNoteSize({ w: note.data.w, h: note.data.h })
  }
}

/** Whether a stylus presses with its eraser end or eraser button, which browsers report as button 5. */
function rubsOut(event: {
  pointerType: string
  button: number
  buttons: number
}): boolean {
  return (
    event.pointerType === 'pen' &&
    (event.button === 5 || (event.buttons & 32) !== 0)
  )
}

function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

function handlePoint(box: Box, handle: Handle): Point {
  return {
    x: handle.includes('w')
      ? box.x
      : handle.includes('e')
        ? box.x + box.w
        : box.x + box.w / 2,
    y: handle.includes('n')
      ? box.y
      : handle.includes('s')
        ? box.y + box.h
        : box.y + box.h / 2,
  }
}

/** The box that results from dragging a handle of `from` to `point`. */
function dragged(from: Box, handle: Handle, point: Point): Box {
  let { x, y, w, h } = from
  if (handle.includes('w')) {
    const right = x + w
    x = Math.min(point.x, right - MIN_SIZE)
    w = right - x
  } else if (handle.includes('e')) {
    w = Math.max(point.x - x, MIN_SIZE)
  }
  if (handle.includes('n')) {
    const bottom = y + h
    y = Math.min(point.y, bottom - MIN_SIZE)
    h = bottom - y
  } else if (handle.includes('s')) {
    h = Math.max(point.y - y, MIN_SIZE)
  }
  return { x, y, w, h }
}

/**
 * The pointer of a resize, moved so that the edges its handle drags snap.
 * Only those edges take part; the others stay where they are.
 */
function snappedHandle(
  from: Box,
  handle: Handle,
  point: Point,
  targets: readonly SnapTarget[],
  options: SnapOptions,
): { point: Point; guides: Guide[] } {
  const to = dragged(from, handle, point)
  const x: Edge[] = handle.includes('w')
    ? ['start']
    : handle.includes('e')
      ? ['end']
      : []
  const y: Edge[] = handle.includes('n')
    ? ['start']
    : handle.includes('s')
      ? ['end']
      : []
  const { box, guides } = snapBox(to, { x, y }, targets, options)
  return {
    point: {
      x:
        point.x +
        (x[0] === 'start' ? box.x - to.x : box.x + box.w - (to.x + to.w)),
      y:
        point.y +
        (y[0] === 'start' ? box.y - to.y : box.y + box.h - (to.y + to.h)),
    },
    guides,
  }
}

/** What the selection looks like, for drawing it and for hitting its handles. */
function selectionOf(store: BoardStore) {
  const selected = store.selected()
  const single = selected.length === 1 ? selected[0] : null
  const box = union(selected.map((element) => boundsOf(element, store.scene)))
  const line = single?.type === 'line' ? single : null
  // A single turned element shows its frame and handles turned with it.
  const turned = single !== null && rotationOf(single) !== 0 ? single : null
  // A topic of a mind map takes the size of its text: it has no handles.
  const handles: readonly Handle[] =
    line !== null ||
    box === null ||
    !store.canEdit ||
    selected.some(
      (element) =>
        element.type === 'topic' ||
        element.type === 'table' ||
        isLocked(element),
    )
      ? []
      : single?.type === 'text'
        ? ['e', 'w']
        : turned === null &&
            selected.some((element) => rotationOf(element) !== 0)
          ? // Among others, a turned element only grows evenly.
            CORNERS
          : HANDLES
  const rotates = line === null && box !== null && canRotate(store)
  return { selected, box, line, handles, turned, rotates }
}

/** Where a handle of the selection lies on the screen: on the turned frame of a single turned element. */
function handleOnScreen(
  store: BoardStore,
  selection: ReturnType<typeof selectionOf>,
  handle: Handle,
): Point {
  if (selection.turned !== null) {
    const frame = frameOf(selection.turned, store.scene)
    return store.toScreen(
      outOfFrame(selection.turned, handlePoint(frame, handle), store.scene),
    )
  }
  const box = store.boxToScreen(selection.box!)
  return handlePoint(
    { x: box.x - 3, y: box.y - 3, w: box.w + 6, h: box.h + 6 },
    handle,
  )
}

/** How far the rotation handle lies beyond the top right corner of the selection, in pixels. */
const ROTATE_HANDLE_OFFSET = 22

/** Where the rotation handle lies on the screen: beyond the top right corner, out along its diagonal. */
function rotateHandleOnScreen(
  store: BoardStore,
  selection: ReturnType<typeof selectionOf>,
): Point {
  const corner = handleOnScreen(store, selection, 'ne')
  const degrees = selection.turned !== null ? rotationOf(selection.turned) : 0
  const out = turned(
    { x: Math.SQRT1_2, y: -Math.SQRT1_2 },
    { x: 0, y: 0 },
    degrees,
  )
  return {
    x: corner.x + out.x * ROTATE_HANDLE_OFFSET,
    y: corner.y + out.y * ROTATE_HANDLE_OFFSET,
  }
}

/** The angle of a point around a centre, in degrees clockwise from the right. */
function angleAround(center: Point, point: Point): number {
  return (Math.atan2(point.y - center.y, point.x - center.x) * 180) / Math.PI
}

function Background({ store }: { store: BoardStore }) {
  const { x, y, zoom } = store.view
  if (store.background === 'plain') {
    return <rect width="100%" height="100%" fill="#ffffff" />
  }
  const minor = 24 * zoom
  const major = 120 * zoom
  return (
    <>
      <defs>
        <pattern
          id="board-grid-minor"
          width={minor}
          height={minor}
          x={x}
          y={y}
          patternUnits="userSpaceOnUse"
        >
          <path
            d={`M${minor} 0.5H0.5V${minor}`}
            fill="none"
            style={{ stroke: 'var(--grid-minor)' }}
          />
        </pattern>
        <pattern
          id="board-grid-major"
          width={major}
          height={major}
          x={x}
          y={y}
          patternUnits="userSpaceOnUse"
        >
          <path
            d={`M${major} 0.5H0.5V${major}`}
            fill="none"
            style={{ stroke: 'var(--grid-major)' }}
          />
        </pattern>
      </defs>
      <rect width="100%" height="100%" style={{ fill: 'var(--background)' }} />
      {/* Zoomed far out, the fine lines would run into one grey area. */}
      {zoom >= 0.4 && (
        <rect width="100%" height="100%" fill="url(#board-grid-minor)" />
      )}
      <rect width="100%" height="100%" fill="url(#board-grid-major)" />
    </>
  )
}

/**
 * An element that was deleted and is still leaving the board. It is no
 * element any more, so it carries `data-leaving` instead of `data-element`; how
 * it leaves is up to the keyframes in index.css, chosen by `data-exit`, and
 * where it heads for is given as `--exit-dx` and `--exit-dy` in board units.
 */
function LeavingView({
  leaving: { element, variant, toward },
  scene,
}: {
  leaving: Leaving
  scene: Scene
}) {
  let style: CSSProperties | undefined
  if (toward !== null) {
    const box = boundsOf(element, scene)
    style = {
      '--exit-dx': `${toward.x - (box.x + box.w / 2)}px`,
      '--exit-dy': `${toward.y - (box.y + box.h / 2)}px`,
    } as CSSProperties
  }
  return (
    <g
      data-leaving={element.id}
      data-motion="exit"
      data-exit={variant}
      style={style}
    >
      <ElementView
        element={element}
        leaving
        path={element.type === 'line' ? pathKey(linePath(element, scene)) : ''}
      />
    </g>
  )
}

/**
 * The board itself: its background, its elements, and everything a pointer
 * does to them. It fills its parent, which is the window.
 */
export function Canvas() {
  const t = useT()
  const { store, sync } = useBoard()
  const surface = useRef<HTMLDivElement>(null)
  /** The eraser's circle, moved by hand so that a moving pointer does not draw the board again. */
  const eraserCircle = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (store.tool !== 'eraser' && eraserCircle.current !== null) {
      eraserCircle.current.style.display = 'none'
    }
  }, [store.tool])
  const root = useRef<HTMLDivElement>(null)
  /** Whether a press that began on the board still lasts. */
  const pressed = useRef(false)
  const gesture = useRef<Gesture | null>(null)
  /** The last right press dragged the view: the menu a browser sends after the release stays shut. */
  const rightDragged = useRef(false)
  const [rightPanning, setRightPanning] = useState(false)
  const touches = useRef(new Map<number, Point>())
  const pinch = useRef<{ distance: number; center: Point } | null>(null)
  /** The stylus that touches the board, if one does. */
  const stylusDown = useRef<number | null>(null)
  /** When the stylus last lifted, in the time of `performance.now()`. */
  const stylusUpAt = useRef(-Infinity)
  /** Fingers taken for the hand that holds the stylus: they do nothing until they lift. */
  const palms = useRef(new Set<number>())
  /** Where a stylus held above the board with the pen tool will land, on the board. */
  const [stylusHover, setStylusHover] = useState<Point | null>(null)
  /** A pinch on a Mac trackpad in Safari: the zoom when it began. */
  const trackpadPinch = useRef<{ zoom: number } | null>(null)
  const [marquee, setMarquee] = useState<Box | null>(null)
  /** The guide lines of what snaps to other elements in the current gesture. */
  const [guides, setGuides] = useState<readonly Guide[]>([])
  const [target, setTarget] = useState<string | null>(null)
  /** The docking point of the target an end would dock at. */
  const [targetSide, setTargetSide] = useState<Side | null>(null)
  /** Where a connected copy would go if the end were let go now. */
  const [ghost, setGhost] = useState<BoxElement | null>(null)
  /** The note, shape or text under a mouse or a pen, whose markers are shown. */
  const [hovered, setHovered] = useState<string | null>(null)
  /** The marker under a mouse or a pen before anything is pressed, as `<element id>-<side>`: it stands out. */
  const [hoveredMarker, setHoveredMarker] = useState<string | null>(null)
  const [spaceHeld, setSpaceHeld] = useState(false)
  /** Sticky notes that are being dragged: they are drawn lifted. */
  const [lifted, setLifted] = useState<ReadonlySet<string>>(NONE)
  /** The bin, shown while elements are dragged, and whether the pointer is over it. */
  const bin = useRef<HTMLDivElement>(null)
  const [binShown, setBinShown] = useState(false)
  const [overBin, setOverBin] = useState(false)
  /** After a drop the bin stays open until the elements have fallen in. */
  const binLinger = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(
    () => () => {
      if (binLinger.current !== null) {
        clearTimeout(binLinger.current)
      }
    },
    [],
  )
  const [motion] = useState(() => new Motion({ scene: store.scene }))
  useEffect(() => {
    // Only what is on screen moves.
    motion.setVisible(() => {
      const element = surface.current
      if (element === null) {
        return null
      }
      const corner = store.toBoard({ x: 0, y: 0 })
      return {
        ...corner,
        w: element.clientWidth / store.view.zoom,
        h: element.clientHeight / store.view.zoom,
      }
    })
    return store.onChange(motion.handle)
  }, [store, motion])
  useSyncExternalStore(motion.subscribe, motion.getRevision)
  /** Whether the board itself has the focus, which the element reached with Tab shows only then. */
  const [focused, setFocused] = useState(false)
  /** A finger held on an element, which opens the menu of the selection unless it moves or lifts first. */
  const longPress = useRef<{
    timer: ReturnType<typeof setTimeout>
    at: Point
  } | null>(null)
  /** The last tap of a finger on an element, which a second one soon after makes a double tap. */
  const lastTap = useRef<{ id: string; time: number; at: Point } | null>(null)
  /** When a finger last left the board: a double click the browser makes of two taps comes after. */
  const lastTouchUp = useRef(-Infinity)
  /** Whether the last pointer on the board was a finger: the buttons to add topics are then large enough for it. */
  const [touchUsed, setTouchUsed] = useState(false)
  /** While notes are dragged over a cell of a table: the cell, on the board. */
  const [cellDrop, setCellDrop] = useState<Box | null>(null)

  const { x, y, zoom } = store.view
  const selection = selectionOf(store)

  function pointerOnBin(event: ReactPointerEvent<HTMLDivElement>): boolean {
    return onBin(
      bin.current,
      event.clientX,
      event.clientY,
      event.pointerType === 'touch' ? BIN_FINGER_REACH : 0,
    )
  }

  /**
   * Deletes the dragged elements inside the step of the drag, so that undo
   * brings them back where they were before it, and lets them fall into the bin.
   */
  function dropIntoBin(dragged: readonly BoardElement[]) {
    const ids = dragged
      .map((element) => element.id)
      .filter((id) => store.get(id) !== undefined)
    // The ink of a note goes with it, and the branch of a topic.
    const going = withInk(
      ids.map((id) => store.get(id)!),
      store.everything(),
      store.scene,
    ).map((element) => element.id)
    const forest = store.forest()
    const box = bin.current?.getBoundingClientRect()
    const toward =
      box === undefined
        ? null
        : store.toBoard(
            at({
              clientX: box.left + box.width / 2,
              clientY: box.top + box.height / 2,
            }),
          )
    going.forEach((id) => {
      const element = store.get(id)!
      motion.exitAs([id], element.type === 'note' ? 'crumple' : 'bin', toward)
    })
    store.removeWithLines(going)
    relayoutAround(store, forest, going)
    store.commit()
    motion.forgetExits(going)
    setBinShown(true)
    setOverBin(true)
    binLinger.current = setTimeout(() => {
      binLinger.current = null
      setBinShown(false)
      setOverBin(false)
    }, BIN_EXIT_MS)
    store.announce(t.board.announce.deleted(ids.length))
  }

  /**
   * Rubs out what the eraser passes over on its way from one point to the next.
   * Touched strokes are replaced by the pieces that remain. Inside a step.
   */
  function eraseAlong(from: Point, to: Point) {
    const radius = ERASER_RADIUS / store.view.zoom
    const swept = sweptBox(from, to, radius)
    const erased: string[] = []
    for (const element of store.all()) {
      if (
        element.type !== 'pen' ||
        isLocked(element) ||
        store.isHidden(element.id) ||
        !intersects(boundsOf(element, store.scene), swept)
      ) {
        continue
      }
      // Ink on a locked note is as locked as its note.
      const note = noteOf(element, store.scene)
      if (note !== undefined && isLocked(note)) {
        continue
      }
      const pieces = erase(element.data, from, to, radius)
      if (pieces === null) {
        continue
      }
      store.remove(element.id)
      for (const data of pieces) {
        store.set({ id: newId(), type: 'pen', z: element.z, version: 0, data })
      }
      erased.push(element.id)
    }
    if (erased.some((id) => store.selection.includes(id))) {
      store.select(store.selection.filter((id) => !erased.includes(id)))
    }
  }

  /** Shows the eraser's circle at a point on the screen, or hides it. */
  function showEraser(screen: Point | null) {
    const circle = eraserCircle.current
    if (circle === null) {
      return
    }
    if (screen === null) {
      circle.style.display = 'none'
      return
    }
    circle.style.display = 'block'
    circle.style.transform = `translate(${screen.x - ERASER_RADIUS}px, ${screen.y - ERASER_RADIUS}px)`
  }

  function at(event: { clientX: number; clientY: number }): Point {
    const rect = surface.current!.getBoundingClientRect()
    return { x: event.clientX - rect.left, y: event.clientY - rect.top }
  }

  /** The element under a point as it is drawn. Ink on a note counts as the note, unless the stroke is selected. */
  /**
   * Ticks the entry of a to-do list whose box is at the point, or takes the
   * tick back, without selecting the list. Only for editors; whether it did.
   */
  function tickedAt(point: Point, finger: boolean): boolean {
    if (!store.canEdit) {
      return false
    }
    const tolerance = (finger ? FINGER_REACH : HIT_TOLERANCE) / store.view.zoom
    const hit = visibleAt(store.all(), point, tolerance / 2, store.scene)
    if (hit?.type !== 'todo') {
      return false
    }
    const entry = entryBoxAt(hit.data, point, tolerance / 2)
    if (entry === undefined) {
      return false
    }
    store.changeTodo(hit.id, { op: 'done', entry: entry.id, done: !entry.done })
    store.announce(t.board.announce.todoToggled(entry.text, !entry.done))
    return true
  }

  function elementUnder(point: Point): BoardElement | undefined {
    const hit = visibleAt(
      store.all(),
      point,
      HIT_TOLERANCE / store.view.zoom,
      store.scene,
    )
    if (hit === undefined || store.selection.includes(hit.id)) {
      return hit
    }
    return noteOf(hit, store.scene) ?? hit
  }

  function boxUnder(point: Point, except?: string): BoardElement | undefined {
    return elementAt(
      store.all(),
      point,
      HIT_TOLERANCE / store.view.zoom,
      store.scene,
      (element) => isAttachable(element) && element.id !== except,
    )
  }

  /** What snaps for this pointer event: nothing while Alt is held, the grid only while the board shows it. */
  function snapOptions(event: { altKey: boolean }): SnapOptions {
    return {
      grid: !event.altKey && store.snapToGrid && store.background === 'grid',
      elements: !event.altKey && store.snapToElements,
      tolerance: SNAP_DISTANCE / store.view.zoom,
    }
  }

  /** The elements in the window to snap to, apart from those given. */
  function targetsApartFrom(ids: Iterable<string>): SnapTarget[] {
    const rect = surface.current!.getBoundingClientRect()
    const origin = store.toBoard({ x: 0, y: 0 })
    const window_ = {
      ...origin,
      w: (rect.width || window.innerWidth) / store.view.zoom,
      h: (rect.height || window.innerHeight) / store.view.zoom,
    }
    return snapTargets(store.all(), new Set(ids), window_, store.scene)
  }

  /** Where topics are drawn, so that lines and controls glide with them. */
  function shownTopic(id: string): BoardElement | undefined {
    const element = store.get(id)
    return element === undefined ? undefined : motion.displayed(element)
  }

  /** The fold buttons and the buttons to add topics, as they are drawn now. */
  function controlsNow(forest: Forest = store.forest()): TopicControl[] {
    if (store.tool !== 'select') {
      return []
    }
    return topicControls(
      forest,
      shownTopic,
      (id) => !store.isHidden(id),
      (point) => store.toScreen(point),
      {
        canEdit: store.canEdit,
        selected: selectedTopic(store)?.id,
        touch: touchUsed,
      },
    )
  }

  /** The plus and minus buttons of the one selected table, as they are drawn now. */
  function tableControlsNow(): TableControl[] {
    if (store.tool !== 'select' || !store.canEdit) {
      return []
    }
    const selected = store.selected()
    const table = selected.length === 1 ? selected[0] : undefined
    if (table?.type !== 'table' || isLocked(table)) {
      return []
    }
    return tableControls(
      table,
      tableLayout(table, notesOf(table, store.everything())),
      (point) => store.toScreen(point),
      {
        touch: touchUsed,
        canAddColumn: canAddColumn(table),
        canAddRow: canAddRow(table),
      },
    )
  }

  /** Acts on a control of a topic or a table, if the pointer pressed one. */
  function pressControl(screen: Point, finger: boolean): boolean {
    if (!store.canEdit) {
      return false
    }
    const tableControl = tableControlAt(
      tableControlsNow(),
      screen,
      finger ? FINGER_REACH : HANDLE_REACH,
    )
    if (tableControl !== undefined) {
      const { table, part } = tableControl
      if (tableControl.kind === 'add-column') {
        addColumn(store, table)
      } else if (tableControl.kind === 'add-row') {
        addRow(store, table)
      } else if (tableControl.kind === 'remove-column') {
        removeColumn(store, table, part!)
      } else {
        removeRow(store, table, part!)
      }
      return true
    }
    const control = controlAt(
      controlsNow(),
      screen,
      finger ? FINGER_REACH : HANDLE_REACH,
    )
    if (control === undefined) {
      return false
    }
    if (control.kind === 'fold') {
      toggleFold(store, control.topic)
    } else if (control.kind === 'child') {
      addChild(store, control.topic, control.side)
    } else {
      addSibling(store, control.topic)
    }
    return true
  }

  /** The elements whose markers can be pressed: the one under the pointer, and the one selected. */
  function markerElements(): AttachableElement[] {
    if (!store.canEdit || (store.tool !== 'select' && store.tool !== 'arrow')) {
      return []
    }
    // Topics of a mind map grow with their own keys and buttons, not with connected copies.
    const shown: AttachableElement[] = []
    const under = hovered !== null ? store.get(hovered) : undefined
    if (under !== undefined && isAttachable(under) && under.type !== 'topic') {
      shown.push(under)
    }
    const selected = dockableSelection(store)
    if (
      selected !== undefined &&
      selected.id !== under?.id &&
      selected.type !== 'topic'
    ) {
      shown.push(selected)
    }
    return shown
  }

  /** The marker under a point of the screen, if the pointer is on one. */
  function markerUnder(
    screen: Point,
    reach = MARKER_REACH,
  ): { element: AttachableElement; side: Side } | undefined {
    for (const element of markerElements()) {
      const side = markerAt(
        element,
        screen,
        store.scene,
        (point) => store.toScreen(point),
        reach,
      )
      if (side !== undefined) {
        return { element, side }
      }
    }
    return undefined
  }

  /** An arrow that starts docked at a marker. */
  function arrowFromMarker(
    screen: Point,
    marker: { element: AttachableElement; side: Side },
  ): Gesture {
    const dock = dockPoint(marker.element, marker.side, store.scene)
    return {
      kind: 'arrow',
      startScreen: screen,
      from: {
        x: dock.x,
        y: dock.y,
        element: marker.element.id,
        side: marker.side,
      },
      id: null,
      fromMarker: { element: marker.element.id, side: marker.side },
    }
  }

  /**
   * The docking point near a point of the screen: within reach of its marker
   * or of the middle of its side, the nearest of all, the topmost on a tie.
   */
  function dockNear(
    screen: Point,
    except?: string,
  ): { element: AttachableElement; side: Side } | undefined {
    const toScreen = (point: Point) => store.toScreen(point)
    const all = store.all()
    let nearest: { element: AttachableElement; side: Side } | undefined
    let nearestDistance = Infinity
    for (let i = all.length - 1; i >= 0; i--) {
      const element = all[i]
      if (!isAttachable(element) || element.id === except) {
        continue
      }
      for (const side of SIDES) {
        const marker = markerPoint(element, side, store.scene, toScreen)
        const middle = toScreen(dockPoint(element, side, store.scene))
        const distanceToIt = Math.min(
          distance(screen, marker),
          distance(screen, middle),
        )
        if (distanceToIt <= DOCK_REACH && distanceToIt < nearestDistance) {
          nearest = { element, side }
          nearestDistance = distanceToIt
        }
      }
    }
    return nearest
  }

  /**
   * An end of a line at the pointer: docked at a docking point near it,
   * attached loosely to the note, shape or text under it, or free. A free end
   * of an arrow from a marker shows where its connected copy would go.
   */
  function endAt(
    point: Point,
    screen: Point,
    other: LineEnd,
    copyOf: { element: string; side: Side } | null = null,
  ): LineEnd {
    const dock = dockNear(screen, other.element)
    if (dock !== undefined) {
      setTarget(dock.element.id)
      setTargetSide(dock.side)
      setGhost(null)
      const at = dockPoint(dock.element, dock.side, store.scene)
      return { x: at.x, y: at.y, element: dock.element.id, side: dock.side }
    }
    setTargetSide(null)
    const under = boxUnder(point, other.element)
    setTarget(under?.id ?? null)
    if (under !== undefined) {
      setGhost(null)
      return { x: point.x, y: point.y, element: under.id }
    }
    const source = copyOf !== null ? store.get(copyOf.element) : undefined
    setGhost(
      copyOf !== null && source !== undefined && isAttachable(source)
        ? placedAt(
            connectedBlank(source, 0, store.noteColor, store.newNoteSize()),
            copyOf.side,
            point,
            store,
          )
        : null,
    )
    return { x: point.x, y: point.y }
  }

  /** Remembers the note, shape or text under a mouse or a pen, so that its markers are shown. */
  /** Shows where a stylus held above the board will land, while the pen tool is chosen. */
  function showStylusHover(event: ReactPointerEvent, point: Point) {
    const above =
      event.pointerType === 'pen' &&
      event.buttons === 0 &&
      store.tool === 'pen' &&
      store.canEdit
    setStylusHover(above ? point : null)
  }

  function unhover() {
    setHovered(null)
    setHoveredMarker(null)
  }

  function hover(event: ReactPointerEvent, screen: Point, point: Point) {
    hoverMarker(event, screen)
    hoverElement(event, screen, point)
  }

  /** Marks the marker under a mouse or a pen. There is no hovering on a touch screen. */
  function hoverMarker(event: ReactPointerEvent, screen: Point) {
    const marker =
      event.pointerType === 'touch' || spaceHeld
        ? undefined
        : markerUnder(screen)
    setHoveredMarker(
      marker === undefined ? null : `${marker.element.id}-${marker.side}`,
    )
  }

  function hoverElement(event: ReactPointerEvent, screen: Point, point: Point) {
    if (
      event.pointerType === 'touch' ||
      spaceHeld ||
      !store.canEdit ||
      (store.tool !== 'select' && store.tool !== 'arrow')
    ) {
      unhover()
      return
    }
    const under = boxUnder(point)
    if (under !== undefined) {
      setHovered(under.id)
      return
    }
    // Off the element, it stays hovered as long as the pointer can still reach its markers.
    const current = hovered !== null ? store.get(hovered) : undefined
    if (current !== undefined && isAttachable(current)) {
      const box = store.boxToScreen(boundsOf(current, store.scene))
      const reach = MARKER_OFFSET + MARKER_REACH
      if (
        screen.x >= box.x - reach &&
        screen.x <= box.x + box.w + reach &&
        screen.y >= box.y - reach &&
        screen.y <= box.y + box.h + reach
      ) {
        return
      }
    }
    unhover()
  }

  /** The end of placing an end: nothing is marked any more. */
  function clearTarget() {
    setTarget(null)
    setTargetSide(null)
    setGhost(null)
  }

  /** Whether the pointer is hidden for an anonymous pull until it is let go. */
  const pullHidesPointer = useRef(false)

  /** After an anonymous pull, the others see the pointer again a moment later. */
  function showPointerSoon() {
    if (pullHidesPointer.current) {
      pullHidesPointer.current = false
      sync?.hidePointer(Date.now() + HIDE_POINTER_AFTER)
    }
  }

  // When the view moves under a resting pointer, the pointer is somewhere else on the board.
  // The others see it there at once, instead of with a jump at the next move.
  const pointerStays = useCallback(
    (event: { clientX: number; clientY: number }) => {
      const rect = surface.current!.getBoundingClientRect()
      sync?.pointerAt(
        store.toBoard({
          x: event.clientX - rect.left,
          y: event.clientY - rect.top,
        }),
      )
    },
    [store, sync],
  )

  // The wheel moves the view, or zooms it with Ctrl or ⌘ (which is also what a
  // pinch on a touchpad sends). React listens passively, so this is done by hand.
  useEffect(() => {
    const element = surface.current!
    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      const unit = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16 : 1
      const dx = event.deltaX * unit
      const dy = event.deltaY * unit
      if (event.ctrlKey || event.metaKey) {
        if (trackpadPinch.current !== null) {
          return
        }
        const rect = element.getBoundingClientRect()
        store.zoomAt(
          { x: event.clientX - rect.left, y: event.clientY - rect.top },
          store.view.zoom * Math.exp(-dy * 0.0025),
        )
      } else if (event.shiftKey && dx === 0) {
        store.panBy(-dy, 0)
      } else {
        store.panBy(-dx, -dy)
      }
      pointerStays(event)
    }
    element.addEventListener('wheel', onWheel, { passive: false })
    return () => element.removeEventListener('wheel', onWheel)
  }, [store, pointerStays])

  // Safari starts a text selection on a press despite select-none, on the text drawn on the board and on the layers
  // above it, and shows it until the drag is over. The board never selects text: only the editors may.
  useEffect(() => {
    const element = root.current!
    const stop = (event: Event) => {
      if (!isTyping(event.target)) {
        event.preventDefault()
      }
    }
    element.addEventListener('selectstart', stop)
    return () => element.removeEventListener('selectstart', stop)
  }, [])

  // While a press that began on the board lasts, and as it ends, no text of the page is selected:
  // picking several elements with Shift, the frame or several taps let Safari select the text of the
  // whole page, outside the board too, where the guard above does not reach.
  useEffect(() => {
    const clear = () => {
      const selection = window.getSelection()
      if (
        selection !== null &&
        selection.rangeCount > 0 &&
        !selection.isCollapsed &&
        !isTyping(document.activeElement) &&
        !isTyping(selection.anchorNode) &&
        !isTyping(selection.focusNode)
      ) {
        selection.removeAllRanges()
      }
    }
    const stop = (event: Event) => {
      if (pressed.current && !isTyping(event.target)) {
        event.preventDefault()
      }
    }
    const changed = () => {
      if (pressed.current) {
        clear()
      }
    }
    const release = () => {
      if (pressed.current) {
        pressed.current = false
        clear()
      }
    }
    document.addEventListener('selectstart', stop, true)
    document.addEventListener('selectionchange', changed)
    window.addEventListener('pointerup', release, true)
    window.addEventListener('pointercancel', release, true)
    return () => {
      document.removeEventListener('selectstart', stop, true)
      document.removeEventListener('selectionchange', changed)
      window.removeEventListener('pointerup', release, true)
      window.removeEventListener('pointercancel', release, true)
    }
  }, [])

  // iPadOS takes an Apple Pencil's touches for itself where it can: for handwriting
  // (Scribble), or as a double tap. Safari then swallows the stylus's pointerdown or
  // cancels its pointer, and a stroke is lost. Cancelling the stylus's own touch events
  // keeps them for the board; fingers and controls on the board are left alone.
  useEffect(() => {
    const element = surface.current!
    const keep = (event: TouchEvent) => {
      const stylus = [...event.changedTouches].some(
        (touch) =>
          (touch as Touch & { touchType?: string }).touchType === 'stylus',
      )
      if (stylus && !isControl(event.target)) {
        event.preventDefault()
      }
    }
    element.addEventListener('touchstart', keep, { passive: false })
    element.addEventListener('touchmove', keep, { passive: false })
    return () => {
      element.removeEventListener('touchstart', keep)
      element.removeEventListener('touchmove', keep)
    }
  }, [])

  // Safari zooms the page with two fingers even where touch-action forbids it, through its own
  // gesture events, so they are always cancelled. A pinch on a Mac trackpad comes only as these
  // events in Safari (other browsers send it as a wheel with Ctrl), so they zoom the board at the
  // fingers. On touch screens the fingers' pointers zoom it already, and the events are ignored.
  useEffect(() => {
    const element = surface.current!
    type Gesture = Event & { scale: number; clientX: number; clientY: number }
    const onGesture = (event: Event) => {
      event.preventDefault()
      const { scale, clientX, clientY } = event as Gesture
      if (event.type === 'gestureend') {
        trackpadPinch.current = null
        return
      }
      if (touches.current.size > 0 || typeof scale !== 'number') {
        return
      }
      if (event.type === 'gesturestart' || trackpadPinch.current === null) {
        trackpadPinch.current = { zoom: store.view.zoom / (scale || 1) }
      }
      if (event.type === 'gesturechange') {
        const rect = element.getBoundingClientRect()
        store.zoomAt(
          { x: clientX - rect.left, y: clientY - rect.top },
          trackpadPinch.current.zoom * scale,
        )
        pointerStays({ clientX, clientY })
      }
    }
    const kinds = ['gesturestart', 'gesturechange', 'gestureend']
    kinds.forEach((kind) => element.addEventListener(kind, onGesture))
    return () =>
      kinds.forEach((kind) => element.removeEventListener(kind, onGesture))
  }, [store, pointerStays])

  // Holding the space bar turns the pointer into the move tool.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== ' ') {
        return
      }
      const from = event.target as HTMLElement
      const onBoard =
        from === document.body || surface.current?.contains(from) === true
      if (event.type === 'keydown' && onBoard) {
        event.preventDefault()
        setSpaceHeld(true)
      } else if (event.type === 'keyup') {
        setSpaceHeld(false)
      }
    }
    const release = () => setSpaceHeld(false)
    window.addEventListener('keydown', onKey)
    window.addEventListener('keyup', onKey)
    window.addEventListener('blur', release)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('keyup', onKey)
      window.removeEventListener('blur', release)
    }
  }, [])

  useEffect(() => () => clearLongPress(), [])

  function clearLongPress() {
    if (longPress.current !== null) {
      clearTimeout(longPress.current.timer)
      longPress.current = null
    }
  }

  /**
   * Opens a menu where a finger has been held still: the menu of the selection on an element, instead
   * of moving what it holds, and the menu of the board on the empty board, instead of drawing a frame.
   */
  function startLongPress(screen: Point, client: Point) {
    clearLongPress()
    longPress.current = {
      at: screen,
      timer: setTimeout(() => {
        longPress.current = null
        const current = gesture.current
        const onElement =
          (current?.kind === 'move' && current.originals === null) ||
          (current?.kind === 'marquee' && current.locked !== undefined)
        const onBoard = current?.kind === 'marquee' && !onElement
        if (!onElement && !onBoard) {
          return
        }
        gesture.current = null
        setMarquee(null)
        store.setBusy(false)
        store.openMenu(client, onBoard ? 'board' : 'selection')
      }, LONG_PRESS),
    }
  }

  /** A right click: the menu of the selection for an element, and nothing but an empty selection for the empty board. */
  function onContextMenu(event: ReactMouseEvent<HTMLDivElement>) {
    event.preventDefault()
    // A right press moves the view when dragged: browsers that ask for the menu at the press
    // get it at the release, and those that ask after the release get none after a drag.
    const pressed = gesture.current
    if (pressed?.kind === 'pan' && pressed.right !== undefined) {
      pressed.right.menuAsked = true
      return
    }
    if (rightDragged.current) {
      rightDragged.current = false
      return
    }
    openMenuAt(event)
  }

  /** Opens the menu of what is under a point, as a right click there does. */
  function openMenuAt(event: {
    button: number
    ctrlKey: boolean
    clientX: number
    clientY: number
  }) {
    // A long press opens the menu itself, and the menu that is open already came from the keys.
    if (
      touches.current.size > 0 ||
      longPress.current !== null ||
      store.menuAt !== null
    ) {
      return
    }
    // What the keyboard sends comes with the left button and without Ctrl, at no point of its own.
    if (store.tool !== 'select' || (event.button === 0 && !event.ctrlKey)) {
      return
    }
    const current = gesture.current
    if (current !== null) {
      // Ctrl and a click on a Mac press the left button first: what that press began gives way.
      const begun =
        (current.kind === 'move' && current.originals !== null) ||
        (current.kind !== 'move' &&
          current.kind !== 'marquee' &&
          current.kind !== 'none')
      if (begun) {
        return
      }
      gesture.current = null
      setMarquee(null)
      store.setBusy(false)
    }
    const hit = elementUnder(store.toBoard(at(event)))
    if (hit === undefined) {
      store.select([])
      return
    }
    if (!store.selection.includes(hit.id)) {
      store.select(pickFor(store, hit.id, false))
    }
    // A viewer's menu offers only what changes nothing, such as showing the selection to everyone.
    store.openMenu({ x: event.clientX, y: event.clientY })
  }

  function startSelecting(
    event: ReactPointerEvent,
    screen: Point,
    point: Point,
  ): Gesture {
    const finger = event.pointerType === 'touch'
    const reach = finger ? FINGER_REACH : HANDLE_REACH
    if (selection.line !== null && store.canEdit && !isLocked(selection.line)) {
      const ends = lineEnds(selection.line, store.scene)
      for (const which of ['to', 'from'] as const) {
        const end = store.toScreen(ends[which === 'from' ? 0 : 1])
        if (distance(screen, end) <= reach) {
          return { kind: 'end', id: selection.line.id, which, started: false }
        }
      }
    }
    const marker = store.canEdit
      ? markerUnder(screen, finger ? FINGER_REACH : MARKER_REACH)
      : undefined
    if (selection.box !== null) {
      // The nearest handle wins, so that a finger on a small selection still gets the one it means.
      let nearest: { handle: Handle; distance: number } | null = null
      for (const handle of selection.handles) {
        const away = distance(screen, handleOnScreen(store, selection, handle))
        if (away <= reach && (nearest === null || away < nearest.distance)) {
          nearest = { handle, distance: away }
        }
      }
      if (selection.rotates) {
        const away = distance(screen, rotateHandleOnScreen(store, selection))
        const pivot = pivotOf(selection.selected, store.scene)
        if (
          pivot !== null &&
          away <= reach &&
          (nearest === null || away < nearest.distance)
        ) {
          return {
            kind: 'rotate',
            originals: turning(store),
            pivot,
            startAngle: angleAround(pivot, point),
            base: selection.turned !== null ? rotationOf(selection.turned) : 0,
            started: false,
          }
        }
      }
      const markerCloser =
        nearest !== null &&
        marker !== undefined &&
        distance(
          screen,
          markerPoint(marker.element, marker.side, store.scene, (p) =>
            store.toScreen(p),
          ),
        ) < nearest.distance
      if (nearest !== null && !markerCloser) {
        // A turned element is resized in its own frame: the press is taken there too.
        const from =
          selection.turned !== null
            ? frameOf(selection.turned, store.scene)
            : selection.box
        const pressed =
          selection.turned !== null
            ? intoFrame(selection.turned, point, store.scene)
            : point
        return {
          kind: 'resize',
          handle: nearest.handle,
          from,
          turned: selection.turned,
          grab: {
            x: handlePoint(from, nearest.handle).x - pressed.x,
            y: handlePoint(from, nearest.handle).y - pressed.y,
          },
          originals: selection.selected,
          started: false,
          targets: [],
        }
      }
    }
    if (marker !== undefined) {
      return arrowFromMarker(screen, marker)
    }
    // Ink on a note means the note. Once the note is selected alone, a click on its
    // ink selects that stroke, and a drag from there still moves the note.
    const under = visibleAt(
      store.all(),
      point,
      HIT_TOLERANCE / store.view.zoom,
      store.scene,
    )
    const inkNote =
      under !== undefined && !store.selection.includes(under.id)
        ? noteOf(under, store.scene)
        : undefined
    const hit = inkNote ?? under
    const strokeOfSelectedNote =
      inkNote !== undefined &&
      store.selection.length === 1 &&
      store.selection[0] === inkNote.id
        ? under!.id
        : null
    const adding =
      event.shiftKey || togglesSelection(event) || store.multiSelect
    if (hit === undefined) {
      const base = adding ? [...store.selection] : []
      store.select(base)
      return { kind: 'marquee', start: point, base }
    }
    if (
      !adding &&
      store.canEdit &&
      hit.type === 'pad' &&
      rotationOf(hit) === 0 &&
      !onStrip(hit, point)
    ) {
      // The sheet of a pad, locked or not: a click selects the pad, a drag tears off a note.
      if (!store.selection.includes(hit.id)) {
        store.select(pickFor(store, hit.id, false))
      }
      return {
        kind: 'move',
        startScreen: screen,
        start: point,
        originals: null,
        startBox: null,
        targets: [],
        collapse: store.selection.length > 1 ? [hit.id] : null,
        tear: hit,
      }
    }
    if (
      !adding &&
      store.canEdit &&
      hit.type === 'dotpool' &&
      rotationOf(hit) === 0 &&
      !onPoolStrip(hit, point)
    ) {
      // A pile of a dot pool, locked or not: a click selects the pool, a drag pulls out a dot.
      if (!store.selection.includes(hit.id)) {
        store.select(pickFor(store, hit.id, false))
      }
      if (isAnonymousPool(hit)) {
        // Nobody sees who goes for which dot.
        sync?.hidePointer(Number.POSITIVE_INFINITY)
        pullHidesPointer.current = true
      }
      return {
        kind: 'move',
        startScreen: screen,
        start: point,
        originals: null,
        startBox: null,
        targets: [],
        collapse: store.selection.length > 1 ? [hit.id] : null,
        pull: { pool: hit, color: columnColorAt(hit, point) },
      }
    }
    if (
      !adding &&
      store.canEdit &&
      hit.type === 'mood' &&
      rotationOf(hit) === 0 &&
      !onMoodStrip(hit, point) &&
      store.moodKey(hit.id) !== null
    ) {
      // The scale of a mood meter, locked or not: the person's own slider goes where it is
      // pressed and follows the pointer. The meter is not selected, which would tell who answers.
      const value = moodValueAt(hit, point)
      store.changeMood(hit.id, { op: 'set', value }, false)
      if (isAnonymousMood(hit)) {
        sync?.hidePointer(Number.POSITIVE_INFINITY)
        pullHidesPointer.current = true
      }
      return { kind: 'mood', id: hit.id, value }
    }
    if (!adding && hit.type === 'ranking' && rotationOf(hit) === 0) {
      const chosen = store.rankingView(hit.id)
      if (onRankingChip(hit.data, point)) {
        // The chip switches between one's own order and the result, on this screen only.
        store.setRankingView(
          hit.id,
          viewOf(hit.data, chosen) === 'result' ? 'mine' : 'result',
        )
        return { kind: 'none' }
      }
      const view = viewOf(hit.data, chosen)
      if (
        store.canEdit &&
        hit.data.frozen !== true &&
        view !== 'result' &&
        !onRankingHeader(hit.data, point) &&
        (view === 'shared' || store.moodKey(hit.id) !== null)
      ) {
        // An entry, locked or not: a drag sorts it, a click selects the ranking.
        const layout = rankingLayout(hit.data, view, store.ownOrder(hit.id))
        const row = rowAt(layout, point.y)
        if (row !== undefined) {
          return {
            kind: 'rank',
            id: hit.id,
            entry: row.entry.id,
            startScreen: screen,
            order: layout.rows.map((one) => one.entry.id),
            shared: view === 'shared',
            dragging: false,
            to: -1,
          }
        }
      }
    }
    if (
      !adding &&
      store.canEdit &&
      hit.type === 'poll' &&
      hit.data.closed !== true &&
      rotationOf(hit) === 0 &&
      store.moodKey(hit.id) !== null
    ) {
      // An answer of an open poll, locked or not: letting go on it votes. The poll is not
      // selected, which would tell who votes.
      const option = pollOptionAt(hit, point)
      if (option !== null) {
        if (isAnonymousPoll(hit)) {
          sync?.hidePointer(Number.POSITIVE_INFINITY)
          pullHidesPointer.current = true
        }
        return { kind: 'poll', id: hit.id, option }
      }
    }
    if (
      !adding &&
      store.canEdit &&
      hit.type === 'wheel' &&
      rotationOf(hit) === 0 &&
      onWheelHub(hit, point)
    ) {
      // The button in the middle of a wheel, locked or not, spins it; the wheel is not selected.
      store.changeWheel(hit.id, { op: 'spin' })
      return { kind: 'none' }
    }
    if (
      !adding &&
      store.canEdit &&
      hit.type === 'timeline' &&
      !isLocked(hit) &&
      rotationOf(hit) === 0
    ) {
      // A milestone or a phase is dragged along the axis; the rest of the timeline moves it.
      const layout = timelineLayout(hit)
      const part = timelinePartAt(layout, point)
      if (part !== undefined) {
        return {
          kind: 'timeline',
          original: hit,
          part,
          grabDay: dayAt(layout, point.x),
          startScreen: screen,
          started: false,
        }
      }
    }
    if (!adding && isLocked(hit)) {
      // A click selects a locked element; a drag from it selects around it, as on the empty board.
      store.select(pickFor(store, hit.id, false))
      return { kind: 'marquee', start: point, base: [], locked: hit.id }
    }
    if (adding) {
      // A group comes and goes as a whole, unless it is open.
      store.select(pickFor(store, hit.id, true))
      return { kind: 'none' }
    }
    let collapse: readonly string[] | null =
      strokeOfSelectedNote !== null ? [strokeOfSelectedNote] : null
    if (!store.selection.includes(hit.id)) {
      store.select(pickFor(store, hit.id, false))
    } else if (store.selection.length > 1) {
      // A second click on a selected group opens it at the element.
      collapse = collapsedTo(store, hit.id)
    }
    if (!store.canEdit && strokeOfSelectedNote !== null) {
      store.select([strokeOfSelectedNote])
    }
    return store.canEdit
      ? {
          kind: 'move',
          startScreen: screen,
          start: point,
          originals: null,
          startBox: null,
          targets: [],
          collapse,
        }
      : { kind: 'none' }
  }

  /**
   * Whether a pointer is the hand that holds the stylus: a finger that touches the
   * board while the stylus does, or shortly after it lifted. A stylus that touches
   * the board stops what fingers were doing, and they are ignored until they lift.
   */
  function rejectPalm(event: ReactPointerEvent): boolean {
    if (event.pointerType === 'touch') {
      if (
        stylusDown.current !== null ||
        performance.now() - stylusUpAt.current < PALM_GRACE
      ) {
        palms.current.add(event.pointerId)
        return true
      }
      return false
    }
    if (event.pointerType !== 'pen') {
      return false
    }
    store.setStylus({ seen: true })
    stylusDown.current = event.pointerId
    setStylusHover(null)
    if (touches.current.size > 0) {
      for (const id of touches.current.keys()) {
        palms.current.add(id)
      }
      touches.current.clear()
      clearLongPress()
      if (pinch.current !== null || gesture.current !== null) {
        pinch.current = null
        gesture.current = null
        store.cancel()
        setMarquee(null)
        setLifted(NONE)
        setBinShown(false)
        setOverBin(false)
        setGuides([])
        clearTarget()
        store.setBusy(false)
      }
    }
    return false
  }

  /** Forgets a pointer that lifted: a stylus starts the time in which fingers are still a palm. */
  function liftPalm(event: ReactPointerEvent): boolean {
    if (event.pointerId === stylusDown.current) {
      stylusDown.current = null
      stylusUpAt.current = performance.now()
    }
    return palms.current.delete(event.pointerId)
  }

  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (rejectPalm(event)) {
      return
    }
    // Whatever was being typed is finished before anything else happens.
    surface.current!.focus({ preventScroll: true })
    store.stopEditing()
    // A selection left from before, also outside the board, would only flicker while the pointer moves.
    window.getSelection()?.removeAllRanges()
    pressed.current = !isTyping(event.target)
    // Shift or Cmd with a click picks several elements; to the browser, it extends a text selection.
    if (
      event.pointerType === 'mouse' &&
      (event.shiftKey || togglesSelection(event)) &&
      !isTyping(event.target)
    ) {
      event.preventDefault()
    }
    // The pointer takes over from the keys.
    store.setKeyboardFocus(null)
    const screen = at(event)
    const point = store.toBoard(screen)
    setTouchUsed(event.pointerType === 'touch')

    if (event.pointerType === 'touch') {
      touches.current.set(event.pointerId, screen)
      if (touches.current.size === 2) {
        // A second finger: whatever the first one began gives way to pinching.
        clearLongPress()
        store.cancel()
        gesture.current = null
        setMarquee(null)
        setLifted(NONE)
        setGuides([])
        clearTarget()
        const [a, b] = [...touches.current.values()]
        pinch.current = {
          distance: Math.max(distance(a, b), 1),
          center: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
        }
        store.setBusy(true)
        return
      }
    }
    if (gesture.current !== null) {
      return
    }
    surface.current!.setPointerCapture(event.pointerId)
    rightDragged.current = false
    if (event.pointerType === 'mouse' && event.button === 2 && !event.ctrlKey) {
      gesture.current = {
        kind: 'pan',
        last: screen,
        right: { start: screen, dragged: false, menuAsked: false },
      }
    } else if (
      event.button === 1 ||
      spaceHeld ||
      store.tool === 'hand' ||
      // Once a stylus draws, one finger only moves the view.
      (event.pointerType === 'touch' && fingersOnlyMove(store.stylus))
    ) {
      gesture.current = { kind: 'pan', last: screen }
    } else if (
      store.canEdit &&
      (rubsOut(event) || (store.tool === 'eraser' && event.button === 0))
    ) {
      store.begin()
      gesture.current = { kind: 'erase', last: point }
      eraseAlong(point, point)
      showEraser(screen)
    } else if (event.button !== 0) {
      return
    } else {
      switch (store.tool) {
        case 'select':
          if (
            tickedAt(point, event.pointerType === 'touch') ||
            pressControl(screen, event.pointerType === 'touch')
          ) {
            gesture.current = { kind: 'none' }
            break
          }
          gesture.current = startSelecting(event, screen, point)
          if (
            event.pointerType === 'touch' &&
            (gesture.current.kind === 'move' ||
              (gesture.current.kind === 'marquee' && store.canEdit))
          ) {
            startLongPress(screen, { x: event.clientX, y: event.clientY })
          }
          break
        case 'note':
        case 'pad':
        case 'dotpool':
        case 'mood':
        case 'wheel':
        case 'poll':
        case 'table':
        case 'timeline':
        case 'matrix':
        case 'text':
        case 'icon':
        case 'mindmap':
        case 'parking':
        case 'inbox':
        case 'timer':
        case 'todo':
        case 'ranking':
          gesture.current = { kind: 'click', startScreen: screen }
          break
        case 'shape':
        case 'anonymous':
          gesture.current = {
            kind: 'shape',
            startScreen: screen,
            start: point,
            id: null,
            targets: [],
          }
          break
        case 'pen': {
          const highlight = store.penStyle.width === 'highlighter'
          const element: PenElement = {
            id: newId(),
            type: 'pen',
            z: store.top(),
            version: 0,
            data: {
              points: [round(point.x), round(point.y)],
              color: store.penStyle.color,
              width: PEN_WIDTHS[store.penStyle.width],
              ...(highlight && { highlight: true }),
              // A stylus's stroke follows how hard it is pressed; a highlighter keeps one width.
              ...(event.pointerType === 'pen' &&
                !highlight && { pressures: [storedPressure(event.pressure)] }),
            },
          }
          store.begin()
          store.set(element)
          gesture.current = { kind: 'pen', element }
          break
        }
        case 'arrow': {
          const marker = markerUnder(screen)
          if (marker !== undefined) {
            gesture.current = arrowFromMarker(screen, marker)
            break
          }
          const under = boxUnder(point)
          gesture.current = {
            kind: 'arrow',
            startScreen: screen,
            from:
              under !== undefined
                ? { x: point.x, y: point.y, element: under.id }
                : { x: point.x, y: point.y },
            id: null,
            fromMarker: null,
          }
          break
        }
      }
    }
    unhover()
    store.setBusy(true)
  }

  function onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (palms.current.has(event.pointerId)) {
      return
    }
    const screen = at(event)
    const point = store.toBoard(screen)
    showStylusHover(event, point)
    if (gesture.current === null) {
      // A pull that ended another way than by letting go.
      showPointerSoon()
    }
    // The others see one pointer: with two fingers on the screen it follows the
    // first one, instead of jumping between both.
    if (event.isPrimary) {
      sync?.pointerAt(point)
    }
    store.pointerOnBoard(point)
    if (
      longPress.current !== null &&
      distance(screen, longPress.current.at) >= DRAG_THRESHOLD
    ) {
      clearLongPress()
    }

    if (touches.current.has(event.pointerId)) {
      touches.current.set(event.pointerId, screen)
    }
    if (pinch.current !== null && touches.current.size >= 2) {
      const [a, b] = [...touches.current.values()]
      const next = {
        distance: Math.max(distance(a, b), 1),
        center: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
      }
      store.panBy(
        next.center.x - pinch.current.center.x,
        next.center.y - pinch.current.center.y,
      )
      store.zoomAt(
        next.center,
        (store.view.zoom * next.distance) / pinch.current.distance,
      )
      pinch.current = next
      return
    }

    const current = gesture.current
    // The eraser's circle follows a mouse or a stylus; a finger shows it only while it rubs.
    showEraser(
      current?.kind === 'erase' ||
        (current === null &&
          store.tool === 'eraser' &&
          event.pointerType !== 'touch')
        ? screen
        : null,
    )
    if (current === null) {
      hover(event, screen, point)
      return
    }
    switch (current.kind) {
      case 'erase':
        eraseAlong(current.last, point)
        current.last = point
        break
      case 'pan':
        if (current.right !== undefined && !current.right.dragged) {
          // A right click with a shaky hand leaves the view where it was.
          if (distance(screen, current.right.start) < DRAG_THRESHOLD) {
            return
          }
          current.right.dragged = true
          setRightPanning(true)
        }
        store.panBy(screen.x - current.last.x, screen.y - current.last.y)
        current.last = screen
        break
      case 'move': {
        if (current.originals === null) {
          if (distance(screen, current.startScreen) < DRAG_THRESHOLD) {
            return
          }
          if (current.tear !== undefined) {
            // Torn off the pad: the new note is what moves, in the same step as its making.
            store.begin()
            const note = tornNote(current.tear, store.top())
            store.set(note)
            store.select([note.id])
            current.originals = [note]
          } else if (current.pull !== undefined) {
            // Pulled out of the pool: the new dot is what moves, in the same step as its making.
            store.begin()
            const dot = pulledDot(
              current.pull.pool,
              current.pull.color,
              current.start,
              store.me?.name,
              store.top(),
            )
            store.set(dot)
            store.select([dot.id])
            current.originals = [dot]
          } else {
            // The ink of a moved note goes with the note, not on its own.
            // Locked elements of the selection stay where they are.
            current.originals = withoutCarried(
              unlocked(store.selected()),
              store.scene,
            )
          }
          // What lies in a moved room goes with it; found once, so that a room dragged over others takes nothing on the way.
          current.carried = current.originals.flatMap((element) =>
            isContainer(element)
              ? carriedByRoom(element, store.everything(), store.scene)
              : [],
          )
          const moving = [...current.originals, ...current.carried]
          // A branch of a mind map goes where it is dropped; only a centre snaps.
          const branchMoves = current.originals.some(
            (element) =>
              element.type === 'topic' && !isCentre(element, store.forest()),
          )
          current.startBox = branchMoves
            ? null
            : union(
                current.originals.map((element) =>
                  boundsOf(element, store.scene),
                ),
              )
          current.targets = targetsApartFrom(
            withInk(moving, store.all(), store.scene).map(
              (element) => element.id,
            ),
          )
          store.begin()
          if (binLinger.current !== null) {
            clearTimeout(binLinger.current)
            binLinger.current = null
          }
          setBinShown(true)
          setLifted(
            new Set(
              current.originals
                .filter((element) => element.type === 'note')
                .map((element) => element.id),
            ),
          )
        }
        let dx = point.x - current.start.x
        let dy = point.y - current.start.y
        if (current.startBox !== null) {
          const snapped = snapBox(
            {
              ...current.startBox,
              x: current.startBox.x + dx,
              y: current.startBox.y + dy,
            },
            WHOLE,
            current.targets,
            snapOptions(event),
          )
          dx = snapped.box.x - current.startBox.x
          dy = snapped.box.y - current.startBox.y
          setGuides(snapped.guides)
        }
        for (const original of current.originals) {
          const next = moved(original, round(dx), round(dy))
          // A room's or a matrix's contents move on their own below, from where they were.
          if (isContainer(next)) {
            store.set(next)
          } else {
            setCarrying(store, next)
          }
        }
        for (const original of current.carried ?? []) {
          moveCarried(store, moved(original, round(dx), round(dy)))
        }
        setOverBin(pointerOnBin(event))
        const carried = current.originals.flatMap(
          (element) => store.get(element.id) ?? [],
        )
        const intoRanking = rankingDropAt(store, carried, point)
        const onTimeline = timelineDrop(store, carried, point)
        setCellDrop(
          dropTarget(store, carried, point)?.cell.box ??
            quadrantDrop(store, carried, point) ??
            (onTimeline === undefined
              ? undefined
              : dropBox(
                  onTimeline.layout,
                  onTimeline.day,
                  onTimeline.timeline.data.y + onTimeline.timeline.data.h,
                )) ??
            (intoRanking === undefined
              ? null
              : {
                  x: intoRanking.data.x,
                  y: intoRanking.data.y,
                  w: intoRanking.data.w,
                  h: rankingHeight(intoRanking.data),
                }),
        )
        break
      }
      case 'resize': {
        if (!current.started) {
          current.started = true
          current.targets =
            current.turned !== null
              ? []
              : targetsApartFrom(current.originals.map((element) => element.id))
          const only = current.originals[0]
          if (current.originals.length === 1 && only.type === 'matrix') {
            current.matrix = {
              before: only,
              carried: carriedByRoom(only, store.everything(), store.scene),
            }
          }
          store.begin()
        }
        if (current.turned !== null) {
          // In the element's own frame, without snapping; the handle across stays where it is on the board.
          const original = current.turned
          const local = intoFrame(original, point, store.scene)
          const free = dragged(current.from, current.handle, {
            x: local.x + current.grab.x,
            y: local.y + current.grab.y,
          })
          const to =
            original.type === 'image'
              ? inProportion(current.from, current.handle, free)
              : free
          const upright = grownToFitText(
            resized(withRotation(original, 0), current.from, to, store.scene),
          )
          const degrees = rotationOf(original)
          const across = handlePoint(
            current.from,
            OPPOSITE_HANDLE[current.handle],
          )
          const oldCenter = centerOf(current.from)
          const newCenter = centerOf(frameOf(upright, store.scene))
          const before = turned(across, oldCenter, degrees)
          const after = turned(across, newCenter, degrees)
          store.set(
            withRotation(
              moved(upright, before.x - after.x, before.y - after.y),
              degrees,
            ),
          )
          break
        }
        const snapped = snappedHandle(
          current.from,
          current.handle,
          { x: point.x + current.grab.x, y: point.y + current.grab.y },
          current.targets,
          snapOptions(event),
        )
        setGuides(snapped.guides)
        const free = dragged(current.from, current.handle, snapped.point)
        // A single image or video keeps its proportions at a corner; at a side it stretches.
        // A selection with a turned element always keeps them.
        const to =
          (current.originals.length === 1 &&
            (current.originals[0].type === 'image' ||
              current.originals[0].type === 'video')) ||
          current.originals.some((element) => rotationOf(element) !== 0)
            ? inProportion(current.from, current.handle, free)
            : free
        // The ink of a note resized on its own stays where it is, so that the note gives more
        // room to draw; among several elements it keeps its place to the note's middle.
        const originals = withoutCarried(current.originals, store.scene)
        for (const original of originals) {
          const next = grownToFitText(
            resized(original, current.from, to, store.scene),
          )
          if (originals.length === 1) {
            store.set(next)
          } else {
            setCarrying(store, next)
          }
        }
        // What lies in a resized matrix keeps its place among the quadrants.
        const resizedMatrix =
          current.matrix !== undefined
            ? store.get(current.matrix.before.id)
            : undefined
        if (current.matrix !== undefined && resizedMatrix?.type === 'matrix') {
          for (const original of current.matrix.carried) {
            moveCarried(
              store,
              keptInPlace(
                original,
                current.matrix.before,
                resizedMatrix,
                store.scene,
              ),
            )
          }
        }
        break
      }
      case 'rotate': {
        if (!current.started) {
          current.started = true
          store.begin()
        }
        const free = angleAround(current.pivot, point) - current.startAngle
        // Steps and snapping count from upright for a single element, from where it was for several.
        const delta =
          snappedAngle(current.base + free, event.shiftKey) - current.base
        for (const original of current.originals) {
          store.set(turnedAround(original, current.pivot, delta, store.scene))
        }
        break
      }
      case 'end': {
        const line = store.get(current.id)
        if (line?.type !== 'line') {
          return
        }
        if (!current.started) {
          current.started = true
          store.begin()
        }
        const other = current.which === 'from' ? line.data.to : line.data.from
        store.set({
          ...line,
          data: {
            ...line.data,
            [current.which]: endAt(point, screen, other),
          },
        })
        break
      }
      case 'marquee': {
        if (current.locked !== undefined) {
          if (
            distance(screen, store.toScreen(current.start)) < DRAG_THRESHOLD
          ) {
            return
          }
          current.locked = undefined
        }
        const box = boxFrom(current.start, point)
        setMarquee(box)
        // The ink of a note comes along with the note; it is not selected on its own. Locked elements stay out.
        const inside = store
          .all()
          .filter(
            (element) =>
              !isInk(element, store.scene) &&
              !isLocked(element) &&
              intersects(boundsOf(element, store.scene), box),
          )
          .map((element) => element.id)
        // Whatever the frame touches of a group brings the whole group.
        store.select(withGroups(store, [...current.base, ...inside]))
        break
      }
      case 'shape': {
        if (current.id === null) {
          if (distance(screen, current.startScreen) < DRAG_THRESHOLD) {
            return
          }
          current.id = newId()
          current.targets = targetsApartFrom([])
          current.start = snapPoint(
            current.start,
            current.targets,
            snapOptions(event),
          ).point
          store.begin()
        }
        const corner = snapPoint(point, current.targets, snapOptions(event))
        setGuides(corner.guides)
        const box = boxFrom(current.start, corner.point)
        if (store.tool === 'anonymous') {
          // An area is never smaller than a room may be, also while it is drawn.
          store.set({
            ...newAnonymousArea(box, store.get(current.id)?.z ?? store.top()),
            id: current.id,
          })
          break
        }
        store.set({
          ...newShape(
            {
              ...box,
              w: Math.max(box.w, MIN_SIZE),
              h: Math.max(box.h, MIN_SIZE),
            },
            store.shapeKind,
            store.get(current.id)?.z ?? store.top(),
          ),
          id: current.id,
        })
        break
      }
      case 'pen': {
        // All the points the browser saw since the last event, so that a fast stroke keeps its shape.
        const steps = event.nativeEvent.getCoalescedEvents?.() ?? []
        const points = [...current.element.data.points]
        const pressures =
          current.element.data.pressures !== undefined
            ? [...current.element.data.pressures]
            : undefined
        for (const step of steps.length > 0 ? steps : [event.nativeEvent]) {
          const next = store.toBoard(at(step))
          const last = { x: points.at(-2)!, y: points.at(-1)! }
          if (
            points.length >= MAX_PEN_POINTS * 2 ||
            distance(next, last) * store.view.zoom < 1.5
          ) {
            continue
          }
          points.push(round(next.x), round(next.y))
          pressures?.push(storedPressure(step.pressure))
        }
        if (points.length === current.element.data.points.length) {
          return
        }
        current.element = {
          ...current.element,
          data: {
            ...current.element.data,
            points,
            ...(pressures !== undefined && { pressures }),
          },
        }
        store.set(current.element)
        break
      }
      case 'arrow': {
        if (current.id === null) {
          if (distance(screen, current.startScreen) < DRAG_THRESHOLD) {
            return
          }
          current.id = newId()
          store.begin()
        }
        const line = newLine(
          current.from,
          store.get(current.id)?.z ?? store.top(),
          store.lineStyle,
        )
        store.set({
          ...line,
          id: current.id,
          data: {
            ...line.data,
            to: endAt(point, screen, current.from, current.fromMarker),
          },
        })
        break
      }
      case 'timeline': {
        if (
          !current.started &&
          distance(screen, current.startScreen) < DRAG_THRESHOLD
        ) {
          break
        }
        if (!current.started) {
          current.started = true
          store.begin()
          store.select([current.original.id])
        }
        const days =
          dayAt(timelineLayout(current.original), point.x) - current.grabDay
        store.set(withPartMoved(current.original, current.part, days))
        break
      }
      case 'mood': {
        const meter = store.get(current.id)
        if (meter?.type === 'mood') {
          const value = moodValueAt(meter, point)
          if (value !== current.value) {
            current.value = value
            store.changeMood(current.id, { op: 'set', value }, false)
          }
        }
        break
      }
      case 'rank': {
        const ranking = store.get(current.id)
        if (ranking?.type !== 'ranking') {
          break
        }
        if (!current.dragging) {
          if (distance(screen, current.startScreen) < DRAG_THRESHOLD) {
            break
          }
          current.dragging = true
          store.setBusy(true)
          if (isAnonymousRanking(ranking)) {
            // Nobody sees who sorts how.
            sync?.hidePointer(Number.POSITIVE_INFINITY)
            pullHidesPointer.current = true
          }
        }
        const layout = rankingLayout(
          ranking.data,
          current.shared ? 'shared' : 'mine',
          current.shared ? null : current.order,
        )
        const to = dropIndexAt(layout, point.y)
        if (to !== current.to) {
          current.to = to
          store.previewRanking({
            id: current.id,
            entry: current.entry,
            order: movedOrder(current.order, current.entry, to),
          })
        }
        break
      }
      case 'poll':
      case 'click':
      case 'none':
        break
    }
  }

  function onPointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    if (liftPalm(event)) {
      return
    }
    clearLongPress()
    touches.current.delete(event.pointerId)
    if (pinch.current !== null) {
      if (touches.current.size < 2) {
        pinch.current = null
        store.setBusy(false)
      }
      return
    }
    const current = gesture.current
    if (current === null) {
      return
    }
    gesture.current = null
    setMarquee(null)
    setLifted(NONE)
    setBinShown(false)
    showPointerSoon()
    setOverBin(false)
    setCellDrop(null)
    setGuides([])
    clearTarget()
    const screen = at(event)
    const point = store.toBoard(screen)
    const finger = event.pointerType === 'touch'
    if (finger) {
      lastTouchUp.current = performance.now()
    }
    switch (current.kind) {
      case 'move':
        if (current.originals !== null) {
          if (pointerOnBin(event)) {
            dropIntoBin(current.originals)
            lastTap.current = null
            break
          }
          // A single note let go over a ranking becomes an entry there.
          if (
            dropNoteIntoRanking(
              store,
              current.originals.map((element) => element.id),
              point,
            )
          ) {
            store.commit()
            lastTap.current = null
            break
          }
          // Notes let go over a cell are sorted into it; notes of a table let go elsewhere leave it.
          const sorted = settleTables(
            store,
            current.originals.map((element) => element.id),
            point,
          )
          // Notes let go over a timeline belong to a date there; notes of a timeline let go elsewhere leave it.
          const dated = settleTimelines(
            store,
            current.originals
              .map((element) => element.id)
              .filter((id) => !sorted.has(id)),
            point,
          )
          // Notes let go on a note are piled on it; notes pulled off a stack leave it.
          settleStacks(
            store,
            current.originals
              .map((element) => element.id)
              .filter((id) => !sorted.has(id) && !dated.has(id)),
            point,
          )
          // A stroke moved on its own belongs to the note it now lies in, or to none.
          settleStrokes(store, strokeIds(current.originals))
          // A branch dragged alone is hung where it was let go; every moved map is laid out again.
          const forest = store.forest()
          const topics = current.originals.filter(
            (element) => element.type === 'topic',
          )
          const branches = topics.filter(
            (element) => !isCentre(element, forest),
          )
          if (current.originals.length === 1 && branches.length === 1) {
            dropBranch(store, branches[0].id, point)
          } else if (topics.length > 0) {
            relayoutAround(
              store,
              forest,
              topics.map((element) => element.id),
            )
          }
          store.commit()
          lastTap.current = null
          if (current.tear !== undefined) {
            const note = current.originals[0]
            if (store.get(note.id)?.type === 'note') {
              store.startEditing(note.id)
            }
          }
        } else if (finger && doubleTapped(screen, point)) {
          break
        } else if (current.collapse !== null) {
          store.select(current.collapse)
        }
        break
      case 'resize':
        if (current.started) {
          store.commit()
          rememberNoteSize(store, current.originals)
        }
        break
      case 'rotate':
        if (current.started) {
          store.commit()
        }
        break
      case 'end':
        if (current.started) {
          store.commit()
        }
        break
      case 'shape':
        if (current.id !== null) {
          store.commit()
          store.select([current.id])
          store.setTool('select')
        } else if (store.tool === 'anonymous') {
          placeAnonymousArea(store, point)
        } else {
          placeShape(
            store,
            point,
            store.shapeKind,
            event.altKey ? undefined : gridPlacement(store),
          )
        }
        break
      case 'erase':
        store.commit()
        if (finger || store.tool !== 'eraser') {
          showEraser(null)
        }
        break
      case 'pen': {
        // A stroke written on a sticky note belongs to it, and is sent once, with its note.
        const stroke = store.get(current.element.id)
        if (stroke?.type === 'pen') {
          const next = settled(stroke, store.all(), store.scene, {
            point: { x: stroke.data.points[0], y: stroke.data.points[1] },
            tolerance: HIT_TOLERANCE / store.view.zoom,
          })
          if (next !== stroke) {
            store.set(next)
          }
        }
        store.commit()
        break
      }
      case 'arrow': {
        const source =
          current.fromMarker !== null
            ? store.get(current.fromMarker.element)
            : undefined
        const side = current.fromMarker?.side
        const copyFrom =
          source !== undefined && isAttachable(source) && side !== undefined
            ? { source, side }
            : null
        if (current.id === null) {
          // A click on a marker: a connected copy beside the element.
          if (copyFrom !== null) {
            connectedCopy(store, copyFrom.source, copyFrom.side, null)
          }
          break
        }
        const line = store.get(current.id)
        if (
          copyFrom !== null &&
          line?.type === 'line' &&
          line.data.to.element === undefined
        ) {
          // Let go on the empty board: the copy goes where the pointer is, and typing ends the step.
          connectedCopy(store, copyFrom.source, copyFrom.side, point, line)
          break
        }
        store.commit()
        store.select([current.id])
        store.setTool('select')
        break
      }
      case 'click':
        if (distance(screen, current.startScreen) < DRAG_THRESHOLD * 2) {
          const snap = event.altKey ? undefined : gridPlacement(store)
          if (store.tool === 'note') {
            placeNote(store, point, store.noteColor, snap)
          } else if (store.tool === 'icon') {
            if (!placeGlyph(store, point, snap)) {
              store.announce(t.board.announce.chooseFirst)
            }
          } else if (store.tool === 'timer') {
            placeTimer(store, point, snap)
          } else if (store.tool === 'parking') {
            placeParking(store, point, snap)
          } else if (store.tool === 'inbox') {
            placeInbox(store, point, snap)
          } else if (store.tool === 'pad') {
            placePad(store, point, snap)
          } else if (store.tool === 'dotpool') {
            placePool(store, point, snap)
          } else if (store.tool === 'mood') {
            placeMeter(store, point, snap)
          } else if (store.tool === 'poll') {
            placePoll(store, point, snap)
          } else if (store.tool === 'wheel') {
            placeWheel(store, point, snap)
          } else if (store.tool === 'table') {
            placeTable(store, point, snap)
          } else if (store.tool === 'timeline') {
            placeTimeline(store, point, snap)
          } else if (store.tool === 'matrix') {
            placeMatrix(store, point, snap)
          } else if (store.tool === 'todo') {
            placeTodo(store, point, snap)
          } else if (store.tool === 'ranking') {
            placeRanking(store, point, snap)
          } else if (store.tool === 'mindmap') {
            placeCentre(store, point)
          } else if (store.tool === 'text') {
            const text = newText(point, store.top(), snap)
            store.startEditing(text.id, text)
            store.select([text.id])
            store.setTool('select')
          }
        }
        break
      case 'marquee':
        // A tap on the empty board while picking several ends the selection, as it does otherwise.
        if (
          store.multiSelect &&
          !event.shiftKey &&
          !togglesSelection(event) &&
          distance(screen, store.toScreen(current.start)) < DRAG_THRESHOLD * 2
        ) {
          store.select([])
        }
        break
      case 'pan':
        if (current.right !== undefined) {
          setRightPanning(false)
          if (current.right.dragged) {
            // A browser that asks for the menu after the release gets none.
            rightDragged.current = !current.right.menuAsked
          } else if (current.right.menuAsked) {
            // The browser asked for the menu at the press: it opens now, where the button came up.
            openMenuAt(event)
          }
        }
        break
      case 'timeline':
        if (current.started) {
          store.commit()
        } else {
          store.select([current.original.id])
        }
        break
      case 'mood':
        // Let go: the slider is placed for everybody.
        store.changeMood(current.id, { op: 'set', value: current.value })
        break
      case 'rank': {
        const preview = store.rankingPreview
        if (preview !== null) {
          store.previewRanking(null)
        }
        if (!current.dragging) {
          if (finger && doubleTapped(screen, point)) {
            break
          }
          store.select(pickFor(store, current.id, false))
          break
        }
        if (
          preview === null ||
          preview.order.every((id, index) => current.order[index] === id)
        ) {
          break
        }
        const place = preview.order.indexOf(current.entry)
        if (current.shared) {
          store.changeRanking(current.id, {
            op: 'move',
            entry: current.entry,
            after: place > 0 ? preview.order[place - 1] : null,
          })
        } else {
          store.changeRanking(current.id, { op: 'rank', order: preview.order })
        }
        const ranking = store.get(current.id)
        const text =
          ranking?.type === 'ranking'
            ? (ranking.data.entries.find((one) => one.id === current.entry)
                ?.text ?? '')
            : ''
        store.announce(t.board.ranking.moved(text.trim(), place + 1))
        break
      }
      case 'poll': {
        // Let go on the answer pressed: the vote changes for everybody.
        const poll = store.get(current.id)
        if (
          poll?.type === 'poll' &&
          pollOptionAt(poll, point) === current.option
        ) {
          store.changePollVotes(
            current.id,
            tapOp(poll, store.ownPollVote(current.id), current.option),
          )
        }
        break
      }
      case 'none':
        break
    }
    store.setBusy(false)
  }

  /**
   * Remembers a tap on an element, and starts editing its text when it is the second tap on the
   * same element soon enough and close enough: a double tap, which browsers do not all report.
   */
  function doubleTapped(screen: Point, point: Point): boolean {
    const hit = elementUnder(point)
    const now = performance.now()
    const before = lastTap.current
    if (
      hit !== undefined &&
      (isEditable(hit) ||
        hit.type === 'timer' ||
        hit.type === 'todo' ||
        hit.type === 'ranking' ||
        hit.type === 'table' ||
        hit.type === 'matrix' ||
        (hit.type === 'link' && store.canEdit)) &&
      before !== null &&
      before.id === hit.id &&
      now - before.time <= DOUBLE_TAP_TIME &&
      distance(screen, before.at) <= DOUBLE_TAP_DISTANCE
    ) {
      lastTap.current = null
      store.select([hit.id])
      if (hit.type === 'table') {
        editTableName(hit, point)
      } else if (hit.type === 'matrix') {
        editMatrixName(hit, point)
      } else if (hit.type === 'todo') {
        store.startEditingTodo(hit.id, todoFocusAt(hit, point))
      } else if (hit.type === 'ranking') {
        store.startEditingRanking(hit.id, rankingFocusAt(hit, point))
      } else if (hit.type === 'timer') {
        store.setTimerSettings(hit.id)
      } else if (hit.type === 'link') {
        store.setLinkEditing(hit.id)
      } else {
        store.startEditing(hit.id)
      }
      return true
    }
    lastTap.current =
      hit !== undefined ? { id: hit.id, time: now, at: screen } : null
    return false
  }

  function onPointerCancel(event: ReactPointerEvent<HTMLDivElement>) {
    if (liftPalm(event)) {
      return
    }
    // Safari cancels a stylus when iPadOS takes its touch for itself, such as for
    // handwriting: what was drawn or erased by then stays, as if the stylus had lifted.
    if (
      (event.pointerType === 'pen' &&
        (gesture.current?.kind === 'pen' ||
          gesture.current?.kind === 'erase')) ||
      gesture.current?.kind === 'mood' ||
      gesture.current?.kind === 'timeline'
    ) {
      onPointerUp(event)
      return
    }
    if (gesture.current?.kind === 'rank' && store.rankingPreview !== null) {
      store.previewRanking(null)
    }
    clearLongPress()
    touches.current.delete(event.pointerId)
    if (touches.current.size < 2) {
      pinch.current = null
    }
    if (gesture.current !== null) {
      gesture.current = null
      store.cancel()
    }
    setRightPanning(false)
    showEraser(null)
    setMarquee(null)
    setLifted(NONE)
    setBinShown(false)
    setOverBin(false)
    setCellDrop(null)
    setGuides([])
    clearTarget()
    store.setBusy(false)
  }

  /** Opens the name of the column or row of a table at the point, if there is one. */
  function editTableName(table: TableElement, point: Point) {
    const part = partAt(
      table,
      tableLayout(table, notesOf(table, store.everything())),
      point,
    )
    store.select([table.id])
    if (part !== undefined) {
      store.startEditingPart(table.id, part)
    }
  }

  function editMatrixName(matrix: MatrixElement, point: Point) {
    const part = matrixPartAt(matrix, point)
    store.select([matrix.id])
    if (part !== undefined) {
      store.startEditingPart(matrix.id, { kind: 'matrix', id: part })
    }
  }

  function onDoubleClick(event: ReactMouseEvent<HTMLDivElement>) {
    // Two taps are a double tap already; the double click a browser makes of them comes too late.
    if (
      store.tool !== 'select' ||
      !store.canEdit ||
      performance.now() - lastTouchUp.current < 500
    ) {
      return
    }
    const point = store.toBoard(at(event))
    const hit = elementUnder(point)
    if (hit?.type === 'table') {
      editTableName(hit, point)
    } else if (hit?.type === 'matrix') {
      editMatrixName(hit, point)
    } else if (hit !== undefined && isEditable(hit)) {
      store.select([hit.id])
      store.startEditing(hit.id)
    } else if (hit?.type === 'timer') {
      store.select([hit.id])
      store.setTimerSettings(hit.id)
    } else if (hit?.type === 'todo') {
      store.select([hit.id])
      store.startEditingTodo(hit.id, todoFocusAt(hit, point))
    } else if (hit?.type === 'ranking') {
      store.select([hit.id])
      store.startEditingRanking(hit.id, rankingFocusAt(hit, point))
    } else if (hit?.type === 'link') {
      store.select([hit.id])
      store.setLinkEditing(hit.id)
    }
  }

  const cursor = rightPanning
    ? 'grabbing'
    : spaceHeld || store.tool === 'hand'
      ? 'grab'
      : store.tool === 'select'
        ? 'default'
        : store.tool === 'eraser'
          ? 'none'
          : store.tool === 'text'
            ? 'text'
            : 'crosshair'
  const selectionBox =
    selection.box !== null ? store.boxToScreen(selection.box) : null
  // The group a member was picked in shows where it ends.
  const openedGroup = openGroup(store)
  const openGroupBounds =
    openedGroup === null
      ? null
      : union(
          membersOf(store.all(), openedGroup).flatMap((id) => {
            const member = store.get(id)
            return member === undefined ? [] : [boundsOf(member, store.scene)]
          }),
        )
  const openGroupBox =
    openGroupBounds !== null ? store.boxToScreen(openGroupBounds) : null
  const targetElement = target !== null ? store.get(target) : undefined
  const keyboardFocus =
    store.keyboardFocus !== null ? store.get(store.keyboardFocus) : undefined
  // While an end is placed, the target shows its markers; otherwise the hovered and the selected element do.
  const markersOf: AttachableElement[] =
    targetElement !== undefined && isAttachable(targetElement)
      ? [targetElement]
      : store.busy
        ? []
        : markerElements()

  const forest = store.forest()
  const linedMaps = new Set<string>()
  const controls = store.busy ? [] : controlsNow(forest)
  const tableButtons = store.busy ? [] : tableControlsNow()

  // What is drawn: every element where it is on its way, and the elements still leaving.
  const shownScene: Scene = (id) => {
    const element = store.get(id)
    return element === undefined ? undefined : motion.displayed(element)
  }
  const leavingNow = motion.leavingElements()
  const stacks = stackPlaces(store.all())
  const everything = store.everything()
  // The ink of a note is drawn right above it, in its group; a stroke whose note is gone is free.
  const drawn: {
    element: BoardElement
    leaving: Leaving | null
    ink: BoardElement[]
  }[] = drawGroups(
    leavingNow.length === 0
      ? store.all()
      : inOrder([...store.all(), ...leavingNow.map((entry) => entry.element)]),
    store.scene,
  ).map(({ element, ink }) => {
    const entry = leavingNow.find((other) => other.element === element)
    return entry !== undefined
      ? { element, leaving: entry, ink: [] }
      : {
          element: motion.displayed(element),
          leaving: null,
          ink: ink.map((stroke) => motion.displayed(stroke)),
        }
  })

  return (
    <div
      ref={root}
      className="paper absolute inset-0 overflow-hidden bg-background"
    >
      {binShown && <Bin ref={bin} open={overBin} />}
      <div
        ref={eraserCircle}
        data-eraser-circle=""
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 z-10 rounded-full border border-neutral-500 bg-white/40 shadow-[0_0_0_1px_rgba(255,255,255,0.8)]"
        style={{
          display: 'none',
          width: 2 * ERASER_RADIUS,
          height: 2 * ERASER_RADIUS,
        }}
      />
      <div
        ref={surface}
        data-board-canvas=""
        data-tool={store.tool}
        data-can-edit={store.canEdit ? '' : undefined}
        // Without videos, a video shows its picture and nothing that looks like it plays.
        data-videos={store.videosEnabled ? undefined : 'off'}
        role="application"
        aria-label={t.board.menu.board}
        aria-describedby="board-canvas-description"
        tabIndex={0}
        className={cn(
          'absolute inset-0 touch-none outline-none select-none [-webkit-touch-callout:none]',
          'focus-visible:shadow-[inset_0_0_0_3px_var(--ring)]',
        )}
        style={{ cursor }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        onPointerLeave={() => {
          setStylusHover(null)
          if (gesture.current === null) {
            unhover()
            showEraser(null)
          }
        }}
        onDoubleClick={onDoubleClick}
        onContextMenu={onContextMenu}
        onFocus={(event) => setFocused(event.target === event.currentTarget)}
        onBlur={() => setFocused(false)}
      >
        <LiveTimers.Provider value={store}>
          <svg
            className="block size-full"
            aria-hidden="true"
            style={
              {
                // The labels of lines lie on the colour of the board.
                '--line-label-paper':
                  store.background === 'plain'
                    ? '#ffffff'
                    : 'var(--background)',
              } as CSSProperties
            }
          >
            <Background store={store} />
            <g transform={`translate(${x} ${y}) scale(${zoom})`}>
              {drawn.map(({ element, leaving, ink }) => {
                // The branch lines of a map are drawn right below its lowest topic.
                const node =
                  element.type === 'topic' && leaving === null
                    ? forest.get(element.id)
                    : undefined
                if (node !== undefined && !linedMaps.has(node.centre)) {
                  linedMaps.add(node.centre)
                  return [
                    <BranchLines
                      key={`branches:${node.centre}`}
                      forest={forest}
                      centre={node.centre}
                      shown={shownTopic}
                      visible={(id) => !store.isHidden(id)}
                    />,
                    <ElementView
                      key={element.id}
                      element={element}
                      hideText={store.editing === element.id}
                      entering={motion.isEntering(element.id)}
                      topicDepth={node.depth}
                      topicColor={topicColor(forest, element.id)}
                    />,
                  ]
                }
                if (node !== undefined) {
                  return (
                    <ElementView
                      key={element.id}
                      element={element}
                      hideText={store.editing === element.id}
                      entering={motion.isEntering(element.id)}
                      topicDepth={node.depth}
                      topicColor={topicColor(forest, element.id)}
                    />
                  )
                }
                if (leaving !== null) {
                  return (
                    <LeavingView
                      key={`${element.id}:leaving`}
                      leaving={leaving}
                      scene={shownScene}
                    />
                  )
                }
                if (element.type !== 'line') {
                  return (
                    <ElementView
                      key={element.id}
                      element={element}
                      hideText={
                        store.editing === element.id &&
                        element.type !== 'table' &&
                        element.type !== 'matrix'
                      }
                      entering={motion.isEntering(element.id)}
                      lifted={lifted.has(element.id)}
                      stack={stacks.get(element.id)}
                      moodKey={
                        element.type === 'mood' || element.type === 'poll'
                          ? store.moodKey(element.id)
                          : undefined
                      }
                      canVote={
                        (element.type === 'mood' || element.type === 'poll') &&
                        store.canEdit
                      }
                      ranking={
                        element.type === 'ranking'
                          ? shownRanking(store, element)
                          : undefined
                      }
                      draggedEntry={
                        element.type === 'ranking' &&
                        store.rankingPreview?.id === element.id
                          ? store.rankingPreview.entry
                          : null
                      }
                      table={
                        element.type === 'table'
                          ? tableLayout(element, notesOf(element, everything))
                          : undefined
                      }
                      counts={
                        element.type === 'matrix'
                          ? quadrantCounts(element, everything, store.scene)
                          : undefined
                      }
                      ink={
                        element.type === 'note' && ink.length > 0 ? (
                          <NoteInk note={element} idPrefix="ink-">
                            {ink.map((stroke) => (
                              <ElementView key={stroke.id} element={stroke} />
                            ))}
                          </NoteInk>
                        ) : undefined
                      }
                    />
                  )
                }
                return (
                  <ElementView
                    key={element.id}
                    element={element}
                    path={pathKey(linePath(element, shownScene))}
                  />
                )
              })}
            </g>

            {/* Everything below is drawn in pixels of the screen, so that it stays as fine as it is at any zoom. */}
            {stylusHover !== null &&
              (() => {
                const tip = store.toScreen(stylusHover)
                return (
                  <circle
                    data-slot="stylus-hover"
                    cx={tip.x}
                    cy={tip.y}
                    r={Math.max(
                      (PEN_WIDTHS[store.penStyle.width] * store.view.zoom) / 2,
                      1.5,
                    )}
                    fill={INK_COLORS[store.penStyle.color].stroke}
                    fillOpacity={0.5}
                    pointerEvents="none"
                  />
                )
              })()}
            {guides.map((guide, index) => {
              const a = store.toScreen({ x: guide.x1, y: guide.y1 })
              const b = store.toScreen({ x: guide.x2, y: guide.y2 })
              // Half a pixel off the line, so that one pixel is drawn sharp.
              const crisp = (value: number) => Math.round(value) + 0.5
              return (
                <line
                  key={index}
                  data-slot="snap-guide"
                  x1={a.x === b.x ? crisp(a.x) : a.x}
                  y1={a.y === b.y ? crisp(a.y) : a.y}
                  x2={a.x === b.x ? crisp(b.x) : b.x}
                  y2={a.y === b.y ? crisp(b.y) : b.y}
                  stroke="var(--snap-guide)"
                  strokeWidth={1}
                />
              )
            })}
            {[...store.remoteSelections].flatMap(([personId, ids]) => {
              const person = store.people.find((other) => other.id === personId)
              return ids.flatMap((id) => {
                const element = store.get(id)
                if (person === undefined || element === undefined) {
                  return []
                }
                const box = store.boxToScreen(boundsOf(element, store.scene))
                return (
                  <rect
                    key={`${personId}-${id}`}
                    data-selected-by={person.name}
                    x={box.x - 4}
                    y={box.y - 4}
                    width={box.w + 8}
                    height={box.h + 8}
                    rx={4}
                    fill="none"
                    stroke={PERSON_COLORS[person.color % PERSON_COLORS.length]}
                    strokeWidth={2}
                  />
                )
              })
            })}

            {selection.line === null &&
              selection.selected.length > 1 &&
              selection.selected.map((element) => {
                const box = store.boxToScreen(boundsOf(element, store.scene))
                return (
                  <rect
                    key={element.id}
                    x={box.x}
                    y={box.y}
                    width={box.w}
                    height={box.h}
                    fill="none"
                    className="stroke-primary/50"
                    strokeWidth={1}
                  />
                )
              })}
            {openGroupBox !== null && (
              <rect
                data-slot="open-group"
                x={openGroupBox.x - 8}
                y={openGroupBox.y - 8}
                width={openGroupBox.w + 16}
                height={openGroupBox.h + 16}
                rx={6}
                fill="none"
                className="stroke-primary/60"
                strokeWidth={1}
                strokeDasharray="4 4"
              />
            )}
            {selection.turned !== null && (
              <polygon
                data-slot="selection-frame"
                points={cornersOf(selection.turned, store.scene)
                  .map((corner) => {
                    const at = store.toScreen(corner)
                    return `${at.x},${at.y}`
                  })
                  .join(' ')}
                fill="none"
                className="stroke-primary"
                strokeWidth={1.5}
              />
            )}
            {selection.line === null &&
              selection.turned === null &&
              selectionBox !== null && (
                <rect
                  data-slot="selection-frame"
                  x={selectionBox.x - 3}
                  y={selectionBox.y - 3}
                  width={selectionBox.w + 6}
                  height={selectionBox.h + 6}
                  rx={3}
                  fill="none"
                  className="stroke-primary"
                  strokeWidth={1.5}
                />
              )}
            {selectionBox !== null &&
              selection.rotates &&
              !store.busy &&
              (() => {
                const corner = handleOnScreen(store, selection, 'ne')
                const point = rotateHandleOnScreen(store, selection)
                return (
                  <g data-slot="rotate-handle" style={{ cursor: 'grab' }}>
                    <line
                      x1={corner.x}
                      y1={corner.y}
                      x2={point.x}
                      y2={point.y}
                      className="stroke-primary/60"
                      strokeWidth={1}
                    />
                    <circle
                      data-handle="rotate"
                      cx={point.x}
                      cy={point.y}
                      r={6}
                      fill="#ffffff"
                      className="stroke-primary"
                      strokeWidth={1.5}
                    />
                    <path
                      d={`M ${point.x - 2.5} ${point.y + 1.5} A 3 3 0 1 1 ${point.x + 1.5} ${point.y + 2.6}`}
                      fill="none"
                      className="stroke-primary"
                      strokeWidth={1.2}
                      strokeLinecap="round"
                    />
                  </g>
                )
              })()}
            {selectionBox !== null &&
              selection.handles.map((handle) => {
                const point = handleOnScreen(store, selection, handle)
                return (
                  <rect
                    key={handle}
                    data-handle={handle}
                    x={point.x - 4.5}
                    y={point.y - 4.5}
                    width={9}
                    height={9}
                    rx={2}
                    fill="#ffffff"
                    className="stroke-primary"
                    strokeWidth={1.5}
                    style={{ cursor: HANDLE_CURSOR[handle] }}
                  />
                )
              })}
            {selection.line !== null &&
              lineEnds(selection.line, store.scene).map((end, index) => {
                const point = store.toScreen(end)
                return (
                  <circle
                    key={index}
                    data-handle={index === 0 ? 'from' : 'to'}
                    cx={point.x}
                    cy={point.y}
                    r={store.canEdit ? 5.5 : 3}
                    fill="#ffffff"
                    className="stroke-primary"
                    strokeWidth={1.5}
                  />
                )
              })}
            {markersOf.flatMap((element) =>
              SIDES.map((side) => {
                const point = markerPoint(element, side, store.scene, (board) =>
                  store.toScreen(board),
                )
                const marked = element.id === target && side === targetSide
                // Before anything is pressed, the marker under the pointer looks as the one an end will dock to.
                const markerHovered =
                  !marked &&
                  !store.busy &&
                  hoveredMarker === `${element.id}-${side}`
                const standsOut = marked || markerHovered
                return (
                  <circle
                    key={`${element.id}-${side}`}
                    data-marker={side}
                    data-marker-of={element.id}
                    data-marked={marked ? '' : undefined}
                    data-hovered={markerHovered ? '' : undefined}
                    cx={point.x}
                    cy={point.y}
                    r={standsOut ? MARKER_RADIUS + 2 : MARKER_RADIUS}
                    fill={standsOut ? undefined : '#ffffff'}
                    className={cn(
                      'dock-marker stroke-primary',
                      standsOut && 'fill-primary',
                    )}
                    strokeWidth={1.5}
                    style={{ cursor: 'crosshair' }}
                  />
                )
              }),
            )}
            <TopicControls controls={controls} />
            <TableControls controls={tableButtons} />
            {cellDrop !== null &&
              (() => {
                const box = store.boxToScreen(cellDrop)
                return (
                  <rect
                    data-slot="cell-drop"
                    x={box.x + 2}
                    y={box.y + 2}
                    width={Math.max(box.w - 4, 0)}
                    height={Math.max(box.h - 4, 0)}
                    rx={6}
                    className="fill-primary/10 stroke-primary"
                    strokeWidth={2}
                    pointerEvents="none"
                  />
                )
              })()}
            {focused && keyboardFocus !== undefined && (
              <KeyboardFocusRing element={keyboardFocus} store={store} />
            )}
            {ghost !== null && <GhostOutline element={ghost} store={store} />}
            {targetElement !== undefined &&
              (() => {
                const box = store.boxToScreen(
                  boundsOf(targetElement, store.scene),
                )
                return (
                  <rect
                    data-slot="attach-target"
                    x={box.x - 5}
                    y={box.y - 5}
                    width={box.w + 10}
                    height={box.h + 10}
                    rx={6}
                    fill="none"
                    className="stroke-primary"
                    strokeWidth={2.5}
                  />
                )
              })()}
            {marquee !== null &&
              (() => {
                const box = store.boxToScreen(marquee)
                return (
                  <rect
                    data-slot="marquee"
                    x={box.x}
                    y={box.y}
                    width={box.w}
                    height={box.h}
                    className="fill-primary/10 stroke-primary"
                    strokeWidth={1}
                  />
                )
              })()}
          </svg>
        </LiveTimers.Provider>
      </div>
      <p id="board-canvas-description" className="sr-only">
        {t.board.canvas.description}
      </p>
      <TextEditor
        onDone={() => surface.current?.focus({ preventScroll: true })}
      />
      <TodoEditor
        onDone={() => surface.current?.focus({ preventScroll: true })}
      />
      <RankingEditor
        onDone={() => surface.current?.focus({ preventScroll: true })}
      />
      <ReactionChips />
      <TimerControls />
      <VideoPlayers />
      <LinkButtons />
      <LockBadges hovered={hovered} />
      <CommentBadges />
      <ParkingLots />
      <InboxOverlays />
      <RemoteCursors />
    </div>
  )
}

/**
 * The ring around the element reached with Tab, in pixels of the screen: dark
 * inside light, so that one of them stands out against any board and any
 * element, and wider than the frame of the selection, so that the two can be
 * told apart.
 */
function KeyboardFocusRing({
  element,
  store,
}: {
  element: BoardElement
  store: BoardStore
}) {
  const box = store.boxToScreen(boundsOf(element, store.scene))
  const frame = {
    x: box.x - 7,
    y: box.y - 7,
    width: box.w + 14,
    height: box.h + 14,
    rx: 6,
    fill: 'none',
  }
  return (
    <g data-slot="keyboard-focus" data-focus-of={element.id}>
      <rect {...frame} stroke="#ffffff" strokeWidth={5} />
      <rect {...frame} stroke={TEXT_COLOR} strokeWidth={2} />
    </g>
  )
}

/** The dashed outline of where a connected copy would go, in pixels of the screen. */
function GhostOutline({
  element,
  store,
}: {
  element: BoxElement
  store: BoardStore
}) {
  const box = store.boxToScreen(boundsOf(element, store.scene))
  const look = {
    'data-slot': 'copy-outline',
    fill: 'none',
    className: 'stroke-primary',
    strokeWidth: 1.5,
    strokeDasharray: '6 4',
  }
  if (element.type === 'shape' && element.data.shape === 'ellipse') {
    return (
      <ellipse
        {...look}
        cx={box.x + box.w / 2}
        cy={box.y + box.h / 2}
        rx={box.w / 2}
        ry={box.h / 2}
      />
    )
  }
  if (element.type === 'shape' && element.data.shape === 'diamond') {
    const cx = box.x + box.w / 2
    const cy = box.y + box.h / 2
    return (
      <polygon
        {...look}
        points={`${cx},${box.y} ${box.x + box.w},${cy} ${cx},${box.y + box.h} ${box.x},${cy}`}
      />
    )
  }
  return (
    <rect {...look} x={box.x} y={box.y} width={box.w} height={box.h} rx={4} />
  )
}

/** One decimal is finer than any screen shows and keeps strokes short to send. */
function round(value: number): number {
  return Math.round(value * 10) / 10
}

/** Whether an event comes from a control on the board, such as a button, which a stylus may press. */
function isControl(target: EventTarget | null): boolean {
  const element =
    target instanceof Element
      ? target
      : target instanceof Node
        ? target.parentElement
        : null
  return (
    element?.closest(
      'button, a, input, textarea, select, iframe, video, [contenteditable]:not([contenteditable="false"])',
    ) != null
  )
}

/** Whether an event comes from a field where text is typed, whose text may be selected. */
function isTyping(target: EventTarget | null): boolean {
  const element =
    target instanceof Element
      ? target
      : target instanceof Node
        ? target.parentElement
        : null
  return (
    element?.closest(
      'input, textarea, [contenteditable]:not([contenteditable="false"])',
    ) != null
  )
}
