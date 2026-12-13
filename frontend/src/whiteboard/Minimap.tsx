/**
 * A small overview of the whole board: every element as a box and the part
 * of the board in view as a frame. Pressing or dragging on it moves the view.
 */

import { useRef, type PointerEvent } from 'react'

import { cn } from '@/lib/utils'

import { useBoard } from './BoardContext'
import { boundsOf, type Point } from './geometry'
import {
  MINIMAP_SIZE,
  fromMinimap,
  minimapFrame,
  toMinimap,
  type MinimapFrame,
} from './minimap'
import { NOTE_COLORS } from './model'

export function Minimap({ atTheTop }: { atTheTop: boolean }) {
  const { store } = useBoard()
  const pressed = useRef<number | null>(null)

  const corner = store.toBoard({ x: 0, y: 0 })
  const far = store.toBoard({ x: window.innerWidth, y: window.innerHeight })
  const view = {
    x: corner.x,
    y: corner.y,
    w: far.x - corner.x,
    h: far.y - corner.y,
  }
  const elements = store
    .all()
    .filter((element) => element.type !== 'line')
    .map((element) => ({ element, box: boundsOf(element, store.scene) }))
  const frame = minimapFrame(
    elements.map(({ box }) => box),
    view,
  )
  const shownView = toMinimap(frame, view)

  function moveTo(event: PointerEvent<SVGSVGElement>, at: MinimapFrame) {
    const rect = event.currentTarget.getBoundingClientRect()
    const point: Point = fromMinimap(at, {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    })
    const zoom = store.view.zoom
    store.setView({
      zoom,
      x: window.innerWidth / 2 - point.x * zoom,
      y: window.innerHeight / 2 - point.y * zoom,
    })
  }

  return (
    <div
      role="group"
      aria-label="Minimap"
      aria-description="An overview of the whole board. Pressing on it moves the view there."
      data-island=""
      data-place={atTheTop ? 'top' : 'bottom'}
      className={cn(
        'surface surface-raised pointer-events-auto absolute left-3 z-10 p-1 max-sm:hidden',
        atTheTop ? 'top-[7.25rem]' : 'bottom-16',
      )}
    >
      <svg
        aria-hidden="true"
        data-minimap=""
        width={MINIMAP_SIZE.w}
        height={MINIMAP_SIZE.h}
        className="block cursor-pointer touch-none text-muted-foreground"
        onPointerDown={(event) => {
          pressed.current = event.pointerId
          event.currentTarget.setPointerCapture(event.pointerId)
          // The frame of this moment: the view moves, the extent must not jump under the pointer.
          moveTo(event, frame)
        }}
        onPointerMove={(event) => {
          if (pressed.current === event.pointerId) {
            moveTo(event, frame)
          }
        }}
        onPointerUp={() => (pressed.current = null)}
        onPointerCancel={() => (pressed.current = null)}
      >
        {elements.map(({ element, box }) => {
          const drawn = toMinimap(frame, box)
          return (
            <rect
              key={element.id}
              data-id={element.id}
              x={drawn.x}
              y={drawn.y}
              width={Math.max(drawn.w, 1.5)}
              height={Math.max(drawn.h, 1.5)}
              rx={1}
              fill={
                element.type === 'note'
                  ? NOTE_COLORS[element.data.color]
                  : 'currentColor'
              }
              fillOpacity={element.type === 'note' ? 1 : 0.35}
            />
          )
        })}
        <rect
          data-view=""
          x={shownView.x}
          y={shownView.y}
          width={shownView.w}
          height={shownView.h}
          fill="var(--primary)"
          fillOpacity={0.08}
          stroke="var(--primary)"
          strokeWidth={1.5}
          rx={2}
        />
      </svg>
    </div>
  )
}
