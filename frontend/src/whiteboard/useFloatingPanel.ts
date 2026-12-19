import { useMediaQuery } from '@/lib/useMediaQuery'
import {
  useCallback,
  useEffect,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from 'react'
import {
  fitted,
  PANEL_MARGIN,
  PANEL_STEP,
  panelKey,
  resized,
  type Edges,
  type PanelBox,
  type PanelKind,
} from './panelBox'

const WIDE = '(min-width: 48rem)'

function stored(kind: PanelKind): PanelBox | null {
  try {
    const raw = localStorage.getItem(panelKey(kind))
    if (raw === null) {
      return null
    }
    const box = JSON.parse(raw) as Partial<PanelBox>
    return [box.x, box.y, box.w, box.h].every(
      (value) => typeof value === 'number' && Number.isFinite(value),
    )
      ? (box as PanelBox)
      : null
  } catch {
    return null
  }
}

function store(kind: PanelKind, box: PanelBox | null) {
  try {
    if (box === null) {
      localStorage.removeItem(panelKey(kind))
    } else {
      localStorage.setItem(panelKey(kind), JSON.stringify(box))
    }
  } catch {
    // A browser that keeps nothing still lets the panel move for now.
  }
}

function windowSize() {
  return { w: window.innerWidth, h: window.innerHeight }
}

export interface FloatingPanel {
  /** Whether moving and resizing are offered: not on a phone. */
  enabled: boolean
  /** Where the person put the panel, or null while it sits at its edge. */
  box: PanelBox | null
  /** The inline style that places the panel, or nothing at its edge. */
  style: CSSProperties | undefined
  /** Starts a move by a drag of the header. */
  startMove: (event: ReactPointerEvent<HTMLElement>) => void
  /** Starts a resize by a drag of an edge or a corner. */
  startResize: (event: ReactPointerEvent<HTMLElement>, edges: Edges) => void
  /** Moves or resizes by the arrow keys. */
  keyMove: (event: KeyboardEvent<HTMLElement>) => void
  keyResize: (event: KeyboardEvent<HTMLElement>) => void
  /** Puts the panel back at its edge. */
  reset: () => void
}

/** A panel that can be moved and resized; `panel` is the element itself, measured where it sits at its edge. */
export function useFloatingPanel(
  kind: PanelKind,
  panel: RefObject<HTMLElement | null>,
): FloatingPanel {
  const enabled = useMediaQuery(WIDE)
  const [box, setBox] = useState<PanelBox | null>(() => {
    const kept = stored(kind)
    return kept && fitted(kept, windowSize())
  })

  const place = useCallback(
    (next: PanelBox | null) => {
      const fit = next && fitted(next, windowSize())
      setBox(fit)
      store(kind, fit)
    },
    [kind],
  )

  // A smaller window keeps the panel inside it.
  useEffect(() => {
    const refit = () =>
      setBox((now) => {
        if (now === null) {
          return now
        }
        const fit = fitted(now, windowSize())
        if (
          fit.x === now.x &&
          fit.y === now.y &&
          fit.w === now.w &&
          fit.h === now.h
        ) {
          return now
        }
        store(kind, fit)
        return fit
      })
    window.addEventListener('resize', refit)
    return () => window.removeEventListener('resize', refit)
  }, [kind])

  const current = useCallback((): PanelBox => {
    if (box !== null) {
      return box
    }
    const rect = panel.current?.getBoundingClientRect()
    return rect
      ? { x: rect.left, y: rect.top, w: rect.width, h: rect.height }
      : { x: PANEL_MARGIN, y: PANEL_MARGIN, w: 320, h: 576 }
  }, [box, panel])

  const drag = useCallback(
    (
      event: ReactPointerEvent<HTMLElement>,
      change: (start: PanelBox, dx: number, dy: number) => PanelBox,
    ) => {
      if (event.button !== 0 && event.pointerType === 'mouse') {
        return
      }
      event.preventDefault()
      const start = current()
      const from = { x: event.clientX, y: event.clientY }
      const target = event.currentTarget
      target.setPointerCapture?.(event.pointerId)
      let last = start
      const move = (moved: PointerEvent) => {
        last = fitted(
          change(start, moved.clientX - from.x, moved.clientY - from.y),
          windowSize(),
        )
        setBox(last)
      }
      const end = () => {
        target.removeEventListener('pointermove', move)
        target.removeEventListener('pointerup', end)
        target.removeEventListener('pointercancel', end)
        store(kind, last)
      }
      target.addEventListener('pointermove', move)
      target.addEventListener('pointerup', end)
      target.addEventListener('pointercancel', end)
    },
    [current, kind],
  )

  const startMove = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      // Buttons in the header keep working.
      if ((event.target as Element).closest('button, a, input, textarea')) {
        if (!(event.target as Element).closest('[data-panel-grip]')) {
          return
        }
      }
      drag(event, (start, dx, dy) => ({
        ...start,
        x: start.x + dx,
        y: start.y + dy,
      }))
    },
    [drag],
  )

  const startResize = useCallback(
    (event: ReactPointerEvent<HTMLElement>, edges: Edges) => {
      event.stopPropagation()
      drag(event, (start, dx, dy) => resized(start, edges, dx, dy))
    },
    [drag],
  )

  const arrow = (event: KeyboardEvent<HTMLElement>) => {
    const step = event.shiftKey ? PANEL_STEP * 4 : PANEL_STEP
    switch (event.key) {
      case 'ArrowLeft':
        return { dx: -step, dy: 0 }
      case 'ArrowRight':
        return { dx: step, dy: 0 }
      case 'ArrowUp':
        return { dx: 0, dy: -step }
      case 'ArrowDown':
        return { dx: 0, dy: step }
      default:
        return null
    }
  }

  const keyMove = (event: KeyboardEvent<HTMLElement>) => {
    const by = arrow(event)
    if (by === null) {
      return
    }
    event.preventDefault()
    event.stopPropagation()
    const start = current()
    place({ ...start, x: start.x + by.dx, y: start.y + by.dy })
  }

  const keyResize = (event: KeyboardEvent<HTMLElement>) => {
    const by = arrow(event)
    if (by === null) {
      return
    }
    event.preventDefault()
    event.stopPropagation()
    const start = current()
    place({ ...start, w: start.w + by.dx, h: start.h + by.dy })
  }

  const shown = enabled ? box : null
  return {
    enabled,
    box: shown,
    style:
      shown === null
        ? undefined
        : {
            position: 'fixed',
            left: shown.x,
            top: shown.y,
            right: 'auto',
            bottom: 'auto',
            width: shown.w,
            height: shown.h,
            maxWidth: 'none',
          },
    startMove,
    startResize,
    keyMove,
    keyResize,
    reset: () => place(null),
  }
}
