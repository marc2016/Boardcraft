import { mdiRefresh } from '@mdi/js'
import { useContext, useEffect, useState } from 'react'

import { currentMessages } from '@/i18n'
import { useT } from '@/i18n/LanguageContext'

import { TEXT_COLOR, type WheelElement } from './model'
import { FONT_FAMILY, textWidth } from './text'
import { LiveTimers } from './timerReading'
import { reducedMotion } from './notices'
import {
  SLICE_COLORS,
  SPIN_MS,
  candidatesOf,
  restAngle,
  slicesOf,
  spinAngle,
  wheelLayout,
  winnerOf,
} from './wheel'

/** Spins already told to screen readers, by wheel and time, so that each is said once. */
const announced = new Set<string>()

/** How long after a spin its pick is still told to a browser that missed the end, in milliseconds. */
const STILL_NEWS = 3000

/** The colour of the disc without entries. */
const EMPTY_COLOR = '#e5e7eb'

/** The grey of hints. */
const HINT_COLOR = '#6b7280'

/** The text cut with an ellipsis where it is wider than `width` at `size`. */
function cut(text: string, width: number, size: number): string {
  if (textWidth(text, size) <= width) {
    return text
  }
  let end = text.length
  while (end > 1 && textWidth(`${text.slice(0, end)}…`, size) > width) {
    end--
  }
  return `${text.slice(0, end).trimEnd()}…`
}

/**
 * The size, at most `size` and at least two thirds of it, at which the text
 * fits the width. Text does not widen exactly in step with its size, so the
 * size steps down until the measure agrees.
 */
function fitted(text: string, width: number, size: number): number {
  const least = size * (2 / 3)
  let fit = Math.min(size, (size * width) / textWidth(text, size))
  while (fit > least && textWidth(text, fit) > width) {
    fit *= 0.98
  }
  return Math.max(least, fit)
}

/** A point on the rim at an angle, in degrees clockwise from the top. */
function at(cx: number, cy: number, r: number, degrees: number) {
  const radians = (degrees * Math.PI) / 180
  return { x: cx + r * Math.sin(radians), y: cy - r * Math.cos(radians) }
}

/**
 * A wheel of fortune as SVG: a disc of slices with the entries along their
 * radius, a pointer on top, the spin button in the middle and the line below
 * that names the last pick. While the server's spin is fresh, the slices turn,
 * frame by frame, and slow down to the pick; with reduced motion, in exported
 * pictures and in the board picture, the wheel rests on it at once.
 */
export function WheelBody({ element }: { element: WheelElement }) {
  const store = useContext(LiveTimers)
  const t = useT()
  const { data } = element
  const layout = wheelLayout(element)
  const { cx, cy, r, hub, lineY, lineSize } = layout
  const slices = slicesOf(data)
  const rest = restAngle(data)
  const spin = data.spin
  const now = store?.clock.now() ?? Number.POSITIVE_INFINITY
  const live =
    store !== null &&
    spin !== undefined &&
    !reducedMotion() &&
    now - spin.at < SPIN_MS
  // Where the wheel rested before the spin that turns now: it turns on from there.
  const [rested, setRested] = useState(rest)
  if (!live && rested !== rest) {
    setRested(rest)
  }
  const [, setFrame] = useState(0)

  useEffect(() => {
    if (!live || store === null || spin === undefined) {
      return
    }
    let frame = 0
    const tick = () => {
      setFrame((count) => count + 1)
      if (store.clock.now() - spin.at < SPIN_MS) {
        frame = requestAnimationFrame(tick)
      }
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [live, store, spin])

  useEffect(() => {
    if (live) {
      return
    }
    const winner = winnerOf(data)
    if (store === null || spin === undefined || winner === undefined) {
      return
    }
    const key = `${element.id}:${spin.at}`
    if (
      !announced.has(key) &&
      store.clock.now() - spin.at < SPIN_MS + STILL_NEWS
    ) {
      announced.add(key)
      store.announce(currentMessages().board.announce.wheelPicked(winner.text))
    }
  })

  const angle =
    live && spin !== undefined
      ? spinAngle(rested, rest, spin.turns, (now - spin.at) / SPIN_MS)
      : rest
  const words = t.board.bar
  const winner = live ? undefined : winnerOf(data)
  const canSpin = store?.canEdit === true
  const line = live
    ? ''
    : winner !== undefined
      ? winner.text
      : store === null
        ? ''
        : data.entries.length === 0
          ? canSpin
            ? words.wheelEmpty
            : ''
          : candidatesOf(data).length === 0
            ? words.wheelAllPicked
            : canSpin
              ? words.wheelTap
              : ''
  const step = slices.length === 0 ? 360 : 360 / slices.length
  const textSize = Math.max(
    4,
    Math.min(
      r * 0.12,
      slices.length === 0 ? r : (Math.PI * r * 0.62 * step) / 360,
    ),
  )
  const textRoom = r * 0.9 - hub * 1.35
  const lineRoom = element.data.w * 0.96
  // A hint shrinks to fit, down to two thirds, so that a long language keeps
  // all of it (#406); a name that is still too wide is cut.
  const lineFont =
    winner === undefined && line !== ''
      ? fitted(line, lineRoom, lineSize)
      : lineSize
  const pointer = Math.max(4, r * 0.1)
  return (
    <>
      <circle
        className="note-shadow"
        cx={cx}
        cy={cy + 3}
        r={r}
        fill="rgb(17 24 39 / 0.14)"
      />
      <g data-wheel-disc="" transform={`rotate(${angle} ${cx} ${cy})`}>
        {slices.length <= 1 ? (
          <circle
            cx={cx}
            cy={cy}
            r={r}
            fill={slices.length === 0 ? EMPTY_COLOR : SLICE_COLORS[0]}
          />
        ) : (
          slices.map((entry, index) => {
            const start = at(cx, cy, r, index * step)
            const end = at(cx, cy, r, (index + 1) * step)
            return (
              <path
                key={entry.id}
                data-wheel-slice={entry.id}
                d={`M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${step > 180 ? 1 : 0} 1 ${end.x} ${end.y} Z`}
                fill={
                  SLICE_COLORS[
                    // The last slice never meets the first in the same colour.
                    index === slices.length - 1 &&
                    index % SLICE_COLORS.length === 0 &&
                    index > 0
                      ? 1
                      : index % SLICE_COLORS.length
                  ]
                }
                stroke="#ffffff"
                strokeWidth={Math.max(0.5, r / 120)}
              />
            )
          })
        )}
        {textRoom > 4 &&
          slices.map((entry, index) => (
            <text
              key={entry.id}
              data-wheel-entry={entry.id}
              x={cx + r * 0.9}
              y={cy}
              transform={`rotate(${(index + 0.5) * step - 90} ${cx} ${cy})`}
              textAnchor="end"
              dominantBaseline="central"
              fontFamily={FONT_FAMILY}
              fontSize={textSize}
              fontWeight={600}
              fill={TEXT_COLOR}
            >
              {cut(entry.text, textRoom, textSize)}
            </text>
          ))}
      </g>
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill="none"
        stroke="#ffffff"
        strokeWidth={Math.max(1.5, r / 40)}
      />
      <circle
        cx={cx}
        cy={cy}
        r={r + Math.max(1.5, r / 40) / 2}
        fill="none"
        stroke="rgb(17 24 39 / 0.18)"
        strokeWidth={Math.max(0.5, r / 160)}
      />
      <path
        data-wheel-pointer=""
        d={`M ${cx - pointer} ${cy - r - pointer * 0.7} L ${cx + pointer} ${cy - r - pointer * 0.7} L ${cx} ${cy - r + pointer * 1.2} Z`}
        fill={TEXT_COLOR}
        stroke="#ffffff"
        strokeWidth={Math.max(1, pointer / 5)}
        strokeLinejoin="round"
      />
      <g data-wheel-hub="">
        <circle
          cx={cx}
          cy={cy}
          r={hub}
          fill="#ffffff"
          stroke="rgb(17 24 39 / 0.2)"
          strokeWidth={Math.max(0.5, hub / 14)}
        />
        <svg
          x={cx - hub * 0.62}
          y={cy - hub * 0.62}
          width={hub * 1.24}
          height={hub * 1.24}
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path d={mdiRefresh} fill={TEXT_COLOR} />
        </svg>
        {canSpin && <title>{words.wheelSpin}</title>}
      </g>
      {line !== '' && (
        <text
          data-wheel-line={winner !== undefined ? 'pick' : 'hint'}
          x={cx}
          y={lineY}
          textAnchor="middle"
          dominantBaseline="central"
          fontFamily={FONT_FAMILY}
          fontSize={lineFont}
          fontWeight={winner !== undefined ? 700 : 400}
          fill={winner !== undefined ? TEXT_COLOR : HINT_COLOR}
        >
          {cut(line, lineRoom, lineFont)}
        </text>
      )}
    </>
  )
}
