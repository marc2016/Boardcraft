import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { createPortal } from 'react-dom'

/**
 * Lets a control be dragged onto the board: past a few pixels a ghost follows
 * the pointer, and letting go outside every island calls `onDrop` with the
 * point on the screen. Without `onDrop` nothing can be dragged.
 */
export function useDragOut(
  onDrop: ((point: { x: number; y: number }) => void) | undefined,
  ghost: React.ReactNode,
) {
  const start = useRef<{ x: number; y: number } | null>(null)
  const [dragged, setDragged] = useState<{ x: number; y: number } | null>(null)

  const handlers = {
    onPointerDown(event: ReactPointerEvent<HTMLElement>) {
      event.currentTarget.setPointerCapture(event.pointerId)
      start.current = { x: event.clientX, y: event.clientY }
    },
    onPointerMove(event: ReactPointerEvent<HTMLElement>) {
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
    },
    onPointerUp(event: ReactPointerEvent<HTMLElement>) {
      if (dragged !== null) {
        const under = document.elementFromPoint(event.clientX, event.clientY)
        // Let go over the toolbar or another island, the drag is given up.
        if (under?.closest('[data-island]') == null) {
          onDrop?.({ x: event.clientX, y: event.clientY })
        }
      }
      start.current = null
      setDragged(null)
    },
    onPointerCancel() {
      start.current = null
      setDragged(null)
    },
  }

  const ghostView =
    dragged !== null &&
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
    )

  return { handlers, ghostView }
}
