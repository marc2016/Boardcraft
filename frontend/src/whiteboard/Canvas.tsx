import {
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'

import { cn } from '@/lib/utils'

import { newLine, newShape, newText, placeNote, placeShape } from './actions'
import { useBoard } from './BoardContext'
import { ElementView } from './ElementView'
import {
  boundsOf,
  boxFrom,
  elementAt,
  grownToFitText,
  intersects,
  lineEnds,
  moved,
  resized,
  union,
  type Box,
  type Point,
} from './geometry'
import {
  isBox,
  MIN_SIZE,
  newId,
  PERSON_COLORS,
  STROKE_WIDTH,
  type BoardElement,
  type LineEnd,
  type PenElement,
} from './model'
import { RemoteCursors } from './RemoteCursors'
import type { BoardStore } from './store'
import { TextEditor } from './TextEditor'

const HANDLES = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'] as const
type Handle = (typeof HANDLES)[number]

/** How close, in pixels of the screen, the pointer has to be to something to hit it. */
const HANDLE_REACH = 9
const HIT_TOLERANCE = 6
/** A pointer that moved less than this was not dragged. */
const DRAG_THRESHOLD = 4
const MAX_PEN_POINTS = 5_000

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
  | { kind: 'pan'; last: Point }
  /** Pressed on an element: becomes a move once the pointer is dragged. */
  | {
      kind: 'move'
      startScreen: Point
      start: Point
      originals: BoardElement[] | null
      /** Pressed without dragging on one of several selected elements: only it stays selected. */
      collapse: string | null
    }
  | {
      kind: 'resize'
      handle: Handle
      from: Box
      originals: BoardElement[]
      started: boolean
    }
  | { kind: 'end'; id: string; which: 'from' | 'to'; started: boolean }
  | { kind: 'marquee'; start: Point; base: readonly string[] }
  | { kind: 'shape'; startScreen: Point; start: Point; id: string | null }
  | { kind: 'pen'; element: PenElement }
  | { kind: 'arrow'; startScreen: Point; from: LineEnd; id: string | null }
  /** Tools that act where the pointer is let go without having been dragged. */
  | { kind: 'click'; startScreen: Point }
  | { kind: 'none' }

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

/** What the selection looks like, for drawing it and for hitting its handles. */
function selectionOf(store: BoardStore) {
  const selected = store.selected()
  const single = selected.length === 1 ? selected[0] : null
  const box = union(selected.map((element) => boundsOf(element, store.scene)))
  const line = single?.type === 'line' ? single : null
  const handles: readonly Handle[] =
    line !== null || box === null || !store.canEdit
      ? []
      : single?.type === 'text'
        ? ['e', 'w']
        : HANDLES
  return { selected, box, line, handles }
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
 * The board itself: its background, its elements, and everything a pointer
 * does to them. It fills its parent, which is the window.
 */
export function Canvas() {
  const { store, sync } = useBoard()
  const surface = useRef<HTMLDivElement>(null)
  const gesture = useRef<Gesture | null>(null)
  const touches = useRef(new Map<number, Point>())
  const pinch = useRef<{ distance: number; center: Point } | null>(null)
  const [marquee, setMarquee] = useState<Box | null>(null)
  const [target, setTarget] = useState<string | null>(null)
  const [spaceHeld, setSpaceHeld] = useState(false)

  const { x, y, zoom } = store.view
  const selection = selectionOf(store)

  function at(event: { clientX: number; clientY: number }): Point {
    const rect = surface.current!.getBoundingClientRect()
    return { x: event.clientX - rect.left, y: event.clientY - rect.top }
  }

  function boxUnder(point: Point, except?: string): BoardElement | undefined {
    return elementAt(
      store.all(),
      point,
      HIT_TOLERANCE / store.view.zoom,
      store.scene,
      (element) => isBox(element) && element.id !== except,
    )
  }

  /** An end of a line at the pointer: attached to the note, shape or text there, free otherwise. */
  function endAt(point: Point, other: LineEnd): LineEnd {
    const under = boxUnder(point, other.element)
    setTarget(under?.id ?? null)
    return under !== undefined
      ? { x: point.x, y: point.y, element: under.id }
      : { x: point.x, y: point.y }
  }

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
    }
    element.addEventListener('wheel', onWheel, { passive: false })
    return () => element.removeEventListener('wheel', onWheel)
  }, [store])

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

  function startSelecting(
    event: ReactPointerEvent,
    screen: Point,
    point: Point,
  ): Gesture {
    if (selection.line !== null && store.canEdit) {
      const ends = lineEnds(selection.line, store.scene)
      for (const which of ['to', 'from'] as const) {
        const end = store.toScreen(ends[which === 'from' ? 0 : 1])
        if (distance(screen, end) <= HANDLE_REACH) {
          return { kind: 'end', id: selection.line.id, which, started: false }
        }
      }
    }
    if (selection.box !== null) {
      const box = store.boxToScreen(selection.box)
      for (const handle of selection.handles) {
        if (distance(screen, handlePoint(box, handle)) <= HANDLE_REACH) {
          return {
            kind: 'resize',
            handle,
            from: selection.box,
            originals: selection.selected,
            started: false,
          }
        }
      }
    }
    const hit = elementAt(
      store.all(),
      point,
      HIT_TOLERANCE / store.view.zoom,
      store.scene,
    )
    if (hit === undefined) {
      const base = event.shiftKey ? [...store.selection] : []
      store.select(base)
      return { kind: 'marquee', start: point, base }
    }
    if (event.shiftKey) {
      store.select(
        store.selection.includes(hit.id)
          ? store.selection.filter((id) => id !== hit.id)
          : [...store.selection, hit.id],
      )
      return { kind: 'none' }
    }
    let collapse: string | null = null
    if (!store.selection.includes(hit.id)) {
      store.select([hit.id])
    } else if (store.selection.length > 1) {
      collapse = hit.id
    }
    return store.canEdit
      ? {
          kind: 'move',
          startScreen: screen,
          start: point,
          originals: null,
          collapse,
        }
      : { kind: 'none' }
  }

  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    // Whatever was being typed is finished before anything else happens.
    surface.current!.focus({ preventScroll: true })
    store.stopEditing()
    const screen = at(event)
    const point = store.toBoard(screen)

    if (event.pointerType === 'touch') {
      touches.current.set(event.pointerId, screen)
      if (touches.current.size === 2) {
        // A second finger: whatever the first one began gives way to pinching.
        store.cancel()
        gesture.current = null
        setMarquee(null)
        setTarget(null)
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
    if (event.button === 1 || spaceHeld || store.tool === 'hand') {
      gesture.current = { kind: 'pan', last: screen }
    } else if (event.button !== 0) {
      return
    } else {
      switch (store.tool) {
        case 'select':
          gesture.current = startSelecting(event, screen, point)
          break
        case 'note':
        case 'text':
          gesture.current = { kind: 'click', startScreen: screen }
          break
        case 'shape':
          gesture.current = {
            kind: 'shape',
            startScreen: screen,
            start: point,
            id: null,
          }
          break
        case 'pen': {
          const element: PenElement = {
            id: newId(),
            type: 'pen',
            z: store.top(),
            version: 0,
            data: {
              points: [round(point.x), round(point.y)],
              color: 'ink',
              width: STROKE_WIDTH,
            },
          }
          store.begin()
          store.set(element)
          gesture.current = { kind: 'pen', element }
          break
        }
        case 'arrow': {
          const under = boxUnder(point)
          gesture.current = {
            kind: 'arrow',
            startScreen: screen,
            from:
              under !== undefined
                ? { x: point.x, y: point.y, element: under.id }
                : { x: point.x, y: point.y },
            id: null,
          }
          break
        }
      }
    }
    store.setBusy(true)
  }

  function onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const screen = at(event)
    const point = store.toBoard(screen)
    sync?.pointerAt(point)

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
    if (current === null) {
      return
    }
    switch (current.kind) {
      case 'pan':
        store.panBy(screen.x - current.last.x, screen.y - current.last.y)
        current.last = screen
        break
      case 'move': {
        if (current.originals === null) {
          if (distance(screen, current.startScreen) < DRAG_THRESHOLD) {
            return
          }
          current.originals = store.selected()
          store.begin()
        }
        const dx = round(point.x - current.start.x)
        const dy = round(point.y - current.start.y)
        for (const original of current.originals) {
          store.set(moved(original, dx, dy))
        }
        break
      }
      case 'resize': {
        if (!current.started) {
          current.started = true
          store.begin()
        }
        const to = dragged(current.from, current.handle, point)
        for (const original of current.originals) {
          store.set(
            grownToFitText(resized(original, current.from, to, store.scene)),
          )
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
          data: { ...line.data, [current.which]: endAt(point, other) },
        })
        break
      }
      case 'marquee': {
        const box = boxFrom(current.start, point)
        setMarquee(box)
        const inside = store
          .all()
          .filter((element) => intersects(boundsOf(element, store.scene), box))
          .map((element) => element.id)
        store.select([...new Set([...current.base, ...inside])])
        break
      }
      case 'shape': {
        if (current.id === null) {
          if (distance(screen, current.startScreen) < DRAG_THRESHOLD) {
            return
          }
          current.id = newId()
          store.begin()
        }
        const box = boxFrom(current.start, point)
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
        const { points } = current.element.data
        const last = { x: points.at(-2)!, y: points.at(-1)! }
        if (
          points.length >= MAX_PEN_POINTS * 2 ||
          distance(point, last) * store.view.zoom < 1.5
        ) {
          return
        }
        current.element = {
          ...current.element,
          data: {
            ...current.element.data,
            points: [...points, round(point.x), round(point.y)],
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
        )
        store.set({
          ...line,
          id: current.id,
          data: { ...line.data, to: endAt(point, current.from) },
        })
        break
      }
      case 'click':
      case 'none':
        break
    }
  }

  function onPointerUp(event: ReactPointerEvent<HTMLDivElement>) {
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
    setTarget(null)
    const screen = at(event)
    const point = store.toBoard(screen)
    switch (current.kind) {
      case 'move':
        if (current.originals !== null) {
          store.commit()
        } else if (current.collapse !== null) {
          store.select([current.collapse])
        }
        break
      case 'resize':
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
        } else {
          placeShape(store, point, store.shapeKind)
        }
        break
      case 'pen':
        store.commit()
        break
      case 'arrow':
        if (current.id !== null) {
          store.commit()
          store.select([current.id])
          store.setTool('select')
        }
        break
      case 'click':
        if (distance(screen, current.startScreen) < DRAG_THRESHOLD * 2) {
          if (store.tool === 'note') {
            placeNote(store, point, store.noteColor)
          } else if (store.tool === 'text') {
            const text = newText(point, store.top())
            store.startEditing(text.id, text)
            store.select([text.id])
            store.setTool('select')
          }
        }
        break
      case 'pan':
      case 'marquee':
      case 'none':
        break
    }
    store.setBusy(false)
  }

  function onPointerCancel(event: ReactPointerEvent<HTMLDivElement>) {
    touches.current.delete(event.pointerId)
    if (touches.current.size < 2) {
      pinch.current = null
    }
    if (gesture.current !== null) {
      gesture.current = null
      store.cancel()
    }
    setMarquee(null)
    setTarget(null)
    store.setBusy(false)
  }

  function onDoubleClick(event: ReactMouseEvent<HTMLDivElement>) {
    if (store.tool !== 'select' || !store.canEdit) {
      return
    }
    const hit = elementAt(
      store.all(),
      store.toBoard(at(event)),
      HIT_TOLERANCE / store.view.zoom,
      store.scene,
    )
    if (hit !== undefined && isBox(hit)) {
      store.select([hit.id])
      store.startEditing(hit.id)
    }
  }

  const cursor =
    spaceHeld || store.tool === 'hand'
      ? 'grab'
      : store.tool === 'select'
        ? 'default'
        : store.tool === 'text'
          ? 'text'
          : 'crosshair'
  const selectionBox =
    selection.box !== null ? store.boxToScreen(selection.box) : null
  const targetElement = target !== null ? store.get(target) : undefined

  return (
    <div className="absolute inset-0 overflow-hidden">
      <div
        ref={surface}
        data-board-canvas=""
        data-tool={store.tool}
        role="application"
        aria-label="Board"
        aria-describedby="board-canvas-description"
        tabIndex={0}
        className={cn(
          'absolute inset-0 touch-none outline-none select-none',
          'focus-visible:shadow-[inset_0_0_0_3px_color-mix(in_srgb,var(--ring)_50%,transparent)]',
        )}
        style={{ cursor }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        onDoubleClick={onDoubleClick}
        onContextMenu={(event) => event.preventDefault()}
      >
        <svg className="block size-full" aria-hidden="true">
          <Background store={store} />
          <g transform={`translate(${x} ${y}) scale(${zoom})`}>
            {store.all().map((element) => {
              if (element.type !== 'line') {
                return (
                  <ElementView
                    key={element.id}
                    element={element}
                    hideText={store.editing === element.id}
                  />
                )
              }
              const [from, to] = lineEnds(element, store.scene)
              return (
                <ElementView
                  key={element.id}
                  element={element}
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                />
              )
            })}
          </g>

          {/* Everything below is drawn in pixels of the screen, so that it stays as fine as it is at any zoom. */}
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
          {selection.line === null && selectionBox !== null && (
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
            selection.handles.map((handle) => {
              const point = handlePoint(
                {
                  x: selectionBox.x - 3,
                  y: selectionBox.y - 3,
                  w: selectionBox.w + 6,
                  h: selectionBox.h + 6,
                },
                handle,
              )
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
      </div>
      <p id="board-canvas-description" className="sr-only">
        The board. Elements are created, moved and resized with a pointer. The
        arrow keys move what is selected, Enter edits its text, Delete removes
        it.
      </p>
      <TextEditor
        onDone={() => surface.current?.focus({ preventScroll: true })}
      />
      <RemoteCursors />
    </div>
  )
}

/** One decimal is finer than any screen shows and keeps strokes short to send. */
function round(value: number): number {
  return Math.round(value * 10) / 10
}
