import { mdiTimerOutline } from '@mdi/js'
import { useContext } from 'react'

import { currentMessages } from '@/i18n'

import type { Rgb } from './contrast'
import { TEXT_COLOR, shapeBackground, type TimerElement } from './model'
import { FONT_FAMILY } from './text'
import {
  LETTER,
  LiveTimers,
  TIMER_END_COLOR,
  TIMER_RADIUS,
  timerAccent,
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

/** The grey of a paused timer's chip and bar. */
const PAUSED_COLOR = '#9ca3af'

/**
 * A timer as SVG: a raised card like a sticky note, in a pale tint of its
 * colour, with an icon and the label at the top, the time large below it and,
 * for a started countdown, a bar of the time left. Only the time and the bar
 * change every second, in parts of their own, so that the element stays still.
 */
export function TimerBody({ element }: { element: TimerElement }) {
  const store = useContext(LiveTimers)
  const reading = useTimerReading(store, element)
  const { x, y, w, h, color, label } = element.data
  const layout = timerLayout(element, reading.time)
  const accent = timerAccent(element)
  const ended = reading.status === 'ended'
  const paused = reading.status === 'paused'
  const status = ended
    ? currentMessages().board.announce.timesUp('')
    : paused
      ? currentMessages().board.timerUi.paused
      : null
  const chipSize = layout.labelSize * 0.72
  const chipHeight = chipSize * 1.6
  const chipWidth =
    status === null ? 0 : status.length * chipSize * LETTER + chipSize * 1.4
  const { bar } = layout
  return (
    <>
      <rect
        className="note-shadow"
        x={x + 1}
        y={y + 3}
        width={w - 2}
        height={h}
        rx={TIMER_RADIUS}
        fill="rgb(17 24 39 / 0.14)"
      />
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={TIMER_RADIUS}
        fill={css(shapeBackground(color, 20))}
      />
      {layout.iconSize > 0 && (
        <svg
          data-slot="timer-icon"
          x={layout.iconX}
          y={layout.iconY}
          width={layout.iconSize}
          height={layout.iconSize}
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path d={mdiTimerOutline} fill={ended ? TIMER_END_COLOR : accent} />
        </svg>
      )}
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
            layout.labelRight -
              layout.labelX -
              (status === null ? 0 : chipWidth + 6),
            layout.labelSize,
          )}
        </text>
      )}
      {status !== null && (
        <g data-slot="timer-status">
          <rect
            x={layout.labelRight - chipWidth}
            y={layout.labelBaseline - layout.labelSize * 0.45 - chipHeight / 2}
            width={chipWidth}
            height={chipHeight}
            rx={chipHeight / 2}
            fill={ended ? TIMER_END_COLOR : 'rgb(17 24 39 / 0.08)'}
          />
          <text
            x={layout.labelRight - chipWidth / 2}
            y={layout.labelBaseline - layout.labelSize * 0.45 + chipSize * 0.36}
            textAnchor="middle"
            fontFamily={FONT_FAMILY}
            fontSize={chipSize}
            fontWeight={600}
            fill={ended ? '#ffffff' : '#4b5563'}
          >
            {status}
          </text>
        </g>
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
        fillOpacity={paused ? 0.55 : undefined}
        style={{ fontVariantNumeric: 'tabular-nums' }}
      >
        {reading.time}
      </text>
      {reading.progress !== null && bar.w > 0 && (
        <g
          data-slot="timer-progress"
          data-progress={reading.progress.toFixed(3)}
        >
          <rect
            x={bar.x}
            y={bar.y}
            width={bar.w}
            height={bar.h}
            rx={bar.h / 2}
            fill={ended ? TIMER_END_COLOR : 'rgb(17 24 39 / 0.08)'}
          />
          {!ended && reading.progress > 0 && (
            <rect
              x={bar.x}
              y={bar.y}
              width={Math.max(bar.h, bar.w * reading.progress)}
              height={bar.h}
              rx={bar.h / 2}
              fill={paused ? PAUSED_COLOR : accent}
            />
          )}
        </g>
      )}
      {ended && (
        <rect
          data-slot="timer-end"
          x={x}
          y={y}
          width={w}
          height={h}
          rx={TIMER_RADIUS}
          fill="none"
          stroke={TIMER_END_COLOR}
          strokeWidth={3}
          className="timer-ended"
        />
      )}
    </>
  )
}
