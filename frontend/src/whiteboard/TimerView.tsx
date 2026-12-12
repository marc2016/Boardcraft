import { useContext } from 'react'

import type { Rgb } from './contrast'
import {
  SHAPE_COLORS,
  TEXT_COLOR,
  shapeBackground,
  type TimerElement,
} from './model'
import { FONT_FAMILY } from './text'
import {
  LETTER,
  LiveTimers,
  TIMER_END_COLOR,
  timerLayout,
  useTimerReading,
} from './timerReading'

/** The label cut with an ellipsis where it is wider than `width` at `size`. */
function cut(label: string, width: number, size: number): string {
  const fits = Math.max(1, Math.floor(width / (size * LETTER)))
  return label.length <= fits ? label : `${label.slice(0, fits - 1).trimEnd()}…`
}

function css([r, g, b]: Rgb): string {
  return `rgb(${Math.round(r)} ${Math.round(g)} ${Math.round(b)})`
}

/**
 * A timer as SVG: a box in a pale tint of its colour with an outline in that
 * colour, the label at the top and the time large below it. Only the time
 * changes every second, in a part of its own, so that the element stays still.
 */
export function TimerBody({ element }: { element: TimerElement }) {
  const store = useContext(LiveTimers)
  const reading = useTimerReading(store, element)
  const { x, y, w, h, color, label } = element.data
  const layout = timerLayout(element, reading.time)
  const ended = reading.status === 'ended'
  const status =
    reading.status === 'ended'
      ? "Time's up"
      : reading.status === 'paused'
        ? 'Paused'
        : null
  const statusWidth =
    status === null ? 0 : status.length * layout.labelSize * LETTER * 0.9 + 8
  return (
    <>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={10}
        fill={css(shapeBackground(color, 20))}
        stroke={ended ? TIMER_END_COLOR : SHAPE_COLORS[color].stroke}
        strokeWidth={ended ? 4 : 2}
        className={ended ? 'timer-ended' : undefined}
      />
      {label.trim() !== '' && (
        <text
          data-slot="timer-label"
          x={layout.labelX}
          y={layout.labelBaseline}
          fontFamily={FONT_FAMILY}
          fontSize={layout.labelSize}
          fontWeight={600}
          fill={TEXT_COLOR}
          style={{ whiteSpace: 'pre' }}
        >
          {cut(
            label.trim(),
            layout.labelRight - layout.labelX - statusWidth,
            layout.labelSize,
          )}
        </text>
      )}
      {status !== null && (
        <text
          data-slot="timer-status"
          x={layout.labelRight}
          y={layout.labelBaseline}
          textAnchor="end"
          fontFamily={FONT_FAMILY}
          fontSize={layout.labelSize * 0.8}
          fontWeight={600}
          fill={ended ? TIMER_END_COLOR : '#4b5563'}
        >
          {status}
        </text>
      )}
      <text
        data-slot="timer-time"
        data-status={reading.status}
        x={layout.timeX}
        y={layout.timeBaseline}
        textAnchor="middle"
        fontFamily={FONT_FAMILY}
        fontSize={layout.timeSize}
        fontWeight={700}
        fill={ended ? TIMER_END_COLOR : TEXT_COLOR}
        fillOpacity={reading.status === 'paused' ? 0.55 : undefined}
        style={{ fontVariantNumeric: 'tabular-nums' }}
      >
        {reading.time}
      </text>
    </>
  )
}
