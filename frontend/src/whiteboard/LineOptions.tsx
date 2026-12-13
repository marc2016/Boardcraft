import { useT } from '@/i18n/LanguageContext'
import type { ReactNode } from 'react'

import { Button } from '@/components/ui/button'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { cn } from '@/lib/utils'

import { setDash, setHead, setLineWidth, setRoute } from './actions'
import { useBoard } from './BoardContext'
import { curvedRoute, headShape, type Point } from './geometry'
import {
  DASH_NAMES,
  HEAD_KINDS,
  HEAD_NAMES,
  LINE_DASHES,
  LINE_ROUTES,
  LINE_WIDTH_NAMES,
  LINE_WIDTHS,
  ROUTE_NAMES,
  dashOf,
  headOf,
  routeOf,
  type HeadKind,
  type LineDash,
  type LineElement,
  type LineEndName,
  type LineRoute,
  type LineWidth,
} from './model'

/** What all the lines share, or `undefined` when they differ. */
function shared<T>(
  lines: readonly LineElement[],
  of: (line: LineElement) => T,
): T | undefined {
  const first = of(lines[0])
  return lines.every((line) => of(line) === first) ? first : undefined
}

function dashArray(dash: LineDash, width: number): string | undefined {
  return dash === 'dashed'
    ? `${4 * width} ${3 * width}`
    : dash === 'dotted'
      ? `0 ${2 * width}`
      : undefined
}

/** A small drawing of a line, as a button shows what it chooses. */
function LinePicture({
  start = 'none',
  end = 'none',
  dash = 'solid',
  width = 1.75,
  route = 'straight',
}: {
  start?: HeadKind | 'none'
  end?: HeadKind | 'none'
  dash?: LineDash
  width?: number
  route?: LineRoute
}) {
  const from = { x: 3, y: 12 }
  const to = { x: 21, y: 12 }
  const points: Point[] =
    route === 'elbow'
      ? [
          { x: 4, y: 18 },
          { x: 12, y: 18 },
          { x: 12, y: 6 },
          { x: 20, y: 6 },
        ]
      : route === 'curved'
        ? curvedRoute({ point: { x: 4, y: 18 } }, { point: { x: 20, y: 6 } })
        : [from, to]
  const heads = (
    [
      [end, points[points.length - 2], points[points.length - 1]],
      [start, points[1], points[0]],
    ] as const
  ).map(([kind, back, tip]) =>
    kind === 'none' ? null : headShape(kind, back, tip, 1.25),
  )
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
      <path
        d={points
          .map((point, i) => `${i === 0 ? 'M' : 'L'}${point.x} ${point.y}`)
          .join('')}
        fill="none"
        stroke="currentColor"
        strokeWidth={width}
        strokeDasharray={dashArray(dash, width)}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {heads.map(
        (head, index) =>
          head !== null && (
            <path
              key={index}
              d={head.d}
              fill={head.filled ? 'currentColor' : 'none'}
              stroke="currentColor"
              strokeWidth={head.filled ? 0.5 : 1.25}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ),
      )}
    </svg>
  )
}

/** A button in the line popovers: a drawing, its name read out and shown on hover, and whether it is chosen. */
function Choice({
  name,
  pressed,
  onClick,
  children,
}: {
  name: string
  pressed: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label={name}
      aria-pressed={pressed}
      title={name}
      onClick={onClick}
      className="aria-pressed:bg-primary aria-pressed:text-primary-foreground aria-pressed:hover:bg-primary/90"
    >
      {children}
    </Button>
  )
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label} className="flex items-center gap-0.5">
      {children}
    </div>
  )
}

/** The button with a popover for the head at the start or the end of the selected lines. */
export function HeadPicker({
  lines,
  end,
}: {
  lines: readonly LineElement[]
  end: LineEndName
}) {
  const t = useT()
  const { store } = useBoard()
  const current = shared(lines, (line) => headOf(line, end))
  const name = t.board.picker.head(end)
  const picture = (kind: HeadKind | 'none') =>
    end === 'start' ? <LinePicture start={kind} /> : <LinePicture end={kind} />
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={name}
          title={name}
          data-head={current ?? 'mixed'}
        >
          {picture(current ?? 'none')}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" aria-label={name}>
        <Row label={name}>
          {(['none', ...HEAD_KINDS] as const).map((kind) => (
            <Choice
              key={kind}
              name={kind === 'none' ? t.board.picker.none : HEAD_NAMES[kind]}
              pressed={current === kind}
              onClick={() => setHead(store, end, kind)}
            >
              {picture(kind)}
            </Choice>
          ))}
        </Row>
      </PopoverContent>
    </Popover>
  )
}

/** The button with a popover for the style, the width and the form of the selected lines. */
export function LinePicker({ lines }: { lines: readonly LineElement[] }) {
  const t = useT()
  const { store } = useBoard()
  const dash = shared(lines, dashOf)
  const width = shared(lines, (line) => line.data.width)
  const route = shared(lines, routeOf)
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={t.board.reading.line}
          title={t.board.reading.line}
        >
          <LinePicture dash={dash ?? 'solid'} route={route ?? 'straight'} />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        aria-label={t.board.reading.line}
        className={cn('flex flex-col gap-1')}
      >
        <Row label={t.board.picker.style}>
          {LINE_DASHES.map((choice) => (
            <Choice
              key={choice}
              name={DASH_NAMES[choice]}
              pressed={dash === choice}
              onClick={() => setDash(store, choice)}
            >
              <LinePicture dash={choice} />
            </Choice>
          ))}
        </Row>
        <Row label={t.board.picker.width}>
          {(Object.keys(LINE_WIDTHS) as LineWidth[]).map((choice) => (
            <Choice
              key={choice}
              name={LINE_WIDTH_NAMES[choice]}
              pressed={width === LINE_WIDTHS[choice]}
              onClick={() => setLineWidth(store, choice)}
            >
              <LinePicture width={LINE_WIDTHS[choice] * 0.75} />
            </Choice>
          ))}
        </Row>
        <Row label={t.board.picker.form}>
          {LINE_ROUTES.map((choice) => (
            <Choice
              key={choice}
              name={ROUTE_NAMES[choice]}
              pressed={route === choice}
              onClick={() => setRoute(store, choice)}
            >
              <LinePicture route={choice} />
            </Choice>
          ))}
        </Row>
      </PopoverContent>
    </Popover>
  )
}
