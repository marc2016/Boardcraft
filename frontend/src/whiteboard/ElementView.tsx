import { memo } from 'react'

import { arrowHead, strokePath, textLayout, type TextLayout } from './geometry'
import {
  INK_COLORS,
  NOTE_COLORS,
  STROKE_WIDTH,
  TEXT_COLOR,
  type BoardElement,
  type BoxElement,
} from './model'
import { FONT_FAMILY, LINE_HEIGHT } from './text'

/** Where the baseline of the app's typeface lies below the top of a line, in font sizes. */
const BASELINE = 1.01

function Lines({
  layout,
  centered,
  color,
}: {
  layout: TextLayout
  centered: boolean
  color: string
}) {
  const { lines, fontSize, box } = layout
  const lineHeight = fontSize * LINE_HEIGHT
  const top = centered ? box.y + (box.h - lines.length * lineHeight) / 2 : box.y
  const x = centered ? box.x + box.w / 2 : box.x
  return (
    <text
      fontFamily={FONT_FAMILY}
      fontSize={fontSize}
      fill={color}
      textAnchor={centered ? 'middle' : 'start'}
      style={{ whiteSpace: 'pre' }}
    >
      {lines.map((line, index) => (
        <tspan
          key={index}
          x={x}
          y={top + index * lineHeight + fontSize * BASELINE}
        >
          {line}
        </tspan>
      ))}
    </text>
  )
}

function Box({
  element,
  hideText,
}: {
  element: BoxElement
  hideText: boolean
}) {
  const layout =
    hideText || element.data.text === '' ? null : textLayout(element)
  switch (element.type) {
    case 'note': {
      const { x, y, w, h, color } = element.data
      return (
        <>
          <rect
            x={x + 1}
            y={y + 3}
            width={w - 2}
            height={h}
            rx={5}
            fill="rgb(17 24 39 / 0.14)"
          />
          <rect
            x={x}
            y={y}
            width={w}
            height={h}
            rx={5}
            fill={NOTE_COLORS[color]}
          />
          {layout && <Lines layout={layout} centered color={TEXT_COLOR} />}
        </>
      )
    }
    case 'shape': {
      const { x, y, w, h, shape, color, fill } = element.data
      const paint = {
        fill: fill ? INK_COLORS[color].tint : 'none',
        stroke: INK_COLORS[color].stroke,
        strokeWidth: STROKE_WIDTH,
        strokeLinejoin: 'round' as const,
      }
      return (
        <>
          {shape === 'rectangle' && (
            <rect x={x} y={y} width={w} height={h} rx={6} {...paint} />
          )}
          {shape === 'ellipse' && (
            <ellipse
              cx={x + w / 2}
              cy={y + h / 2}
              rx={w / 2}
              ry={h / 2}
              {...paint}
            />
          )}
          {shape === 'diamond' && (
            <polygon
              points={`${x + w / 2},${y} ${x + w},${y + h / 2} ${x + w / 2},${y + h} ${x},${y + h / 2}`}
              {...paint}
            />
          )}
          {layout && <Lines layout={layout} centered color={TEXT_COLOR} />}
        </>
      )
    }
    case 'text':
      return (
        layout && (
          <Lines
            layout={layout}
            centered={false}
            color={INK_COLORS[element.data.color].stroke}
          />
        )
      )
  }
}

/**
 * One element as SVG, in board coordinates. A line is given the two points it
 * is drawn between, because they depend on the elements it is attached to.
 */
export const ElementView = memo(function ElementView({
  element,
  x1 = 0,
  y1 = 0,
  x2 = 0,
  y2 = 0,
  hideText = false,
}: {
  element: BoardElement
  x1?: number
  y1?: number
  x2?: number
  y2?: number
  /** While the text is being typed, a text field shows it in its place. */
  hideText?: boolean
}) {
  switch (element.type) {
    case 'note':
    case 'shape':
    case 'text':
      return (
        <g data-element={element.id} data-type={element.type}>
          <Box element={element} hideText={hideText} />
        </g>
      )
    case 'pen': {
      const { points, color, width } = element.data
      return (
        <path
          data-element={element.id}
          data-type="pen"
          d={strokePath(points)}
          fill="none"
          stroke={INK_COLORS[color].stroke}
          strokeWidth={width}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )
    }
    case 'line': {
      const { color, width, startHead, endHead } = element.data
      const stroke = INK_COLORS[color].stroke
      const from = { x: x1, y: y1 }
      const to = { x: x2, y: y2 }
      const length = Math.hypot(x2 - x1, y2 - y1)
      const hasLength = length > 0
      // The stroke ends inside an arrowhead, so that it does not blunt the tip.
      const inset = Math.min(length / 2, 4 + width)
      const ux = hasLength ? (x2 - x1) / length : 0
      const uy = hasLength ? (y2 - y1) / length : 0
      return (
        <g data-element={element.id} data-type="line">
          <line
            x1={startHead ? x1 + ux * inset : x1}
            y1={startHead ? y1 + uy * inset : y1}
            x2={endHead ? x2 - ux * inset : x2}
            y2={endHead ? y2 - uy * inset : y2}
            stroke={stroke}
            strokeWidth={width}
            strokeLinecap="round"
          />
          {hasLength && endHead && (
            <polygon
              points={arrowHead(from, to, width)}
              fill={stroke}
              stroke={stroke}
              strokeWidth={1}
              strokeLinejoin="round"
            />
          )}
          {hasLength && startHead && (
            <polygon
              points={arrowHead(to, from, width)}
              fill={stroke}
              stroke={stroke}
              strokeWidth={1}
              strokeLinejoin="round"
            />
          )}
        </g>
      )
    }
  }
})
