/**
 * The small surfaces next to the toolbar with what a tool has to choose from,
 * and the choices in them, which can be dragged onto the board.
 */

import { cn } from '@/lib/utils'

import type { Edge } from './toolbarEdge'
import { useDragOut } from './useDragOut'

const FLYOUT_PLACE: Record<Edge, string> = {
  bottom: 'bottom-full mb-2',
  top: 'top-full mt-2',
  left: 'left-full ml-2 flex-col',
  right: 'right-full mr-2 flex-col',
}

/** Along the toolbar: in its middle, or lined up with one end near an end of the screen. */
const FLYOUT_ALIGN: Record<'across' | 'upright', Record<Align, string>> = {
  across: {
    start: 'left-0',
    centre: 'left-1/2 -translate-x-1/2',
    end: 'right-0',
  },
  upright: {
    start: 'top-0',
    centre: 'top-1/2 -translate-y-1/2',
    end: 'bottom-0',
  },
}

export type Align = 'start' | 'centre' | 'end'

/** The small surface next to the toolbar with what a tool has to choose from. */
export function Flyout({
  edge,
  align = 'centre',
  label,
  className,
  children,
}: {
  /** The edge the toolbar faces away from: the flyout opens on the other side. */
  edge: Edge
  align?: Align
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
        FLYOUT_ALIGN[
          edge === 'left' || edge === 'right' ? 'upright' : 'across'
        ][align],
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
export function Choice({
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
  const { handlers, ghostView } = useDragOut(onDrop, ghost)
  return (
    <>
      <button
        type="button"
        aria-label={name}
        aria-pressed={chosen}
        title={name}
        className="pressable flex size-9 touch-none items-center justify-center rounded-md outline-none hover:bg-accent focus-ring aria-pressed:bg-accent aria-pressed:shadow-[inset_0_0_0_2px_var(--primary)]"
        onClick={onChoose}
        {...handlers}
      >
        {children}
      </button>
      {ghostView}
    </>
  )
}
