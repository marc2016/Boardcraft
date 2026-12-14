import { useEffect, useId, useState } from 'react'

import { Alert } from '@/components/ui/alert'
import {
  fetchCockpit,
  type Cockpit,
  type LoadSample,
  type ServerInstance,
} from '@/lib/api'
import { describeError } from '@/lib/errors'
import {
  formatBytes,
  formatDateTime,
  formatNumber,
  formatTime,
} from '@/lib/format'
import { useT } from '@/i18n/LanguageContext'

import { Badge } from './adminParts'
import { SettingsSection } from './settings/SettingsSection'

/** How often the figures are asked for while the page is visible. */
export const COCKPIT_REFRESH_MS = 5000

/**
 * How the server instances are doing (#95): totals, the last hour and one card per
 * instance. Counts only; refreshes by itself while the page is visible.
 */
export function AdminCockpitSection() {
  const c = useT().admin.cockpit
  const [cockpit, setCockpit] = useState<Cockpit | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let controller: AbortController | null = null
    let timer: number | undefined

    function load() {
      controller?.abort()
      const current = new AbortController()
      controller = current
      fetchCockpit(current.signal)
        .then((next) => {
          setCockpit(next)
          setError(null)
        })
        .catch((failure: unknown) => {
          if (!current.signal.aborted) {
            setError(describeError(failure))
          }
        })
        .finally(() => {
          if (!current.signal.aborted && !document.hidden) {
            timer = window.setTimeout(load, COCKPIT_REFRESH_MS)
          }
        })
    }

    function visibilityChanged() {
      window.clearTimeout(timer)
      if (document.hidden) {
        controller?.abort()
      } else {
        load()
      }
    }

    load()
    document.addEventListener('visibilitychange', visibilityChanged)
    return () => {
      document.removeEventListener('visibilitychange', visibilityChanged)
      window.clearTimeout(timer)
      controller?.abort()
    }
  }, [])

  return (
    <SettingsSection title={c.title} description={c.description}>
      <div className="grid gap-5">
        {error && <Alert variant="destructive">{error}</Alert>}
        {cockpit === null ? (
          !error && (
            <p className="text-sm text-muted-foreground" role="status">
              {c.loading}
            </p>
          )
        ) : (
          <>
            <Totals cockpit={cockpit} />
            <History samples={cockpit.history} now={cockpit.now} />
            <section aria-label={c.instances} className="grid gap-3">
              <h3 className="text-sm font-medium">{c.instances}</h3>
              <ul className="grid items-start gap-3 md:grid-cols-2">
                {cockpit.instances.map((instance) => (
                  <InstanceCard
                    key={instance.id}
                    instance={instance}
                    answered={instance.id === cockpit.answeredBy}
                  />
                ))}
              </ul>
            </section>
            <p className="text-xs text-muted-foreground" aria-live="polite">
              {c.updated(formatTime(cockpit.now))}
            </p>
          </>
        )}
      </div>
    </SettingsSection>
  )
}

function Totals({ cockpit }: { cockpit: Cockpit }) {
  const c = useT().admin.cockpit
  const { totals } = cockpit
  return (
    <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
      <Stat
        label={c.people}
        value={totals.people}
        note={totals.guests > 0 ? c.guests(totals.guests) : undefined}
      />
      <Stat label={c.boards} value={totals.boards} />
      <Stat label={c.connections} value={totals.connections} note={c.tabs} />
      <Stat label={c.accounts} value={totals.accounts} />
    </dl>
  )
}

function Stat({
  label,
  value,
  note,
}: {
  label: string
  value: number
  note?: string
}) {
  return (
    <div className="grid content-start gap-1 rounded-lg border px-3 py-2">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-2xl font-semibold tabular-nums">
        {formatNumber(value)}
      </dd>
      {note && <dd className="text-xs text-muted-foreground">{note}</dd>}
    </div>
  )
}

const CHART_WIDTH = 600
const CHART_HEIGHT = 96
const HOUR_MS = 60 * 60 * 1000

/** People online in the last hour, a point per minute, with a crosshair on hover. */
function History({ samples, now }: { samples: LoadSample[]; now: string }) {
  const c = useT().admin.cockpit
  const headingId = useId()
  const [hovered, setHovered] = useState<number | null>(null)

  const end = new Date(now).getTime()
  const start = end - HOUR_MS
  const max = Math.max(1, ...samples.map((sample) => sample.people))
  const points = samples.map((sample) => ({
    x: ((new Date(sample.at).getTime() - start) / HOUR_MS) * CHART_WIDTH,
    y: CHART_HEIGHT - 2 - (sample.people / max) * (CHART_HEIGHT - 8),
    sample,
  }))
  const line = points
    .map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x},${point.y}`)
    .join(' ')
  const area =
    points.length > 1
      ? `${line} L${points[points.length - 1].x},${CHART_HEIGHT} L${points[0].x},${CHART_HEIGHT} Z`
      : ''
  const latest = samples.length > 0 ? samples[samples.length - 1].people : 0
  const shown = hovered === null ? null : points[hovered]

  function hover(event: React.PointerEvent<SVGSVGElement>) {
    if (points.length === 0) {
      return
    }
    const box = event.currentTarget.getBoundingClientRect()
    const x = ((event.clientX - box.left) / box.width) * CHART_WIDTH
    let nearest = 0
    points.forEach((point, index) => {
      if (Math.abs(point.x - x) < Math.abs(points[nearest].x - x)) {
        nearest = index
      }
    })
    setHovered(nearest)
  }

  return (
    <figure className="grid gap-2" aria-labelledby={headingId}>
      <figcaption
        id={headingId}
        className="flex items-baseline justify-between gap-3"
      >
        <span className="text-sm font-medium">{c.lastHour}</span>
        <span className="text-xs text-muted-foreground tabular-nums">
          {shown
            ? c.chartAt(
                formatTime(shown.sample.at),
                formatNumber(shown.sample.people),
              )
            : samples.length > 0 &&
              c.chartAt(formatTime(now), formatNumber(latest))}
        </span>
      </figcaption>
      {samples.length === 0 ? (
        <p className="text-sm text-muted-foreground">{c.noHistory}</p>
      ) : (
        <svg
          viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
          preserveAspectRatio="none"
          className="h-24 w-full touch-pan-y overflow-visible rounded-md bg-muted/40"
          role="img"
          aria-label={c.chart(formatNumber(latest), formatNumber(max))}
          onPointerMove={hover}
          onPointerDown={hover}
          onPointerLeave={() => setHovered(null)}
        >
          <line
            x1={0}
            x2={CHART_WIDTH}
            y1={CHART_HEIGHT - 2 - (CHART_HEIGHT - 8)}
            y2={CHART_HEIGHT - 2 - (CHART_HEIGHT - 8)}
            className="stroke-border"
            strokeDasharray="4 4"
            vectorEffect="non-scaling-stroke"
          />
          {area && <path d={area} className="fill-primary/10" />}
          <path
            d={line}
            fill="none"
            className="stroke-primary"
            strokeWidth={2}
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
          {points.length === 1 && (
            <circle
              cx={points[0].x}
              cy={points[0].y}
              r={4}
              className="fill-primary"
            />
          )}
          {shown && (
            <line
              x1={shown.x}
              x2={shown.x}
              y1={0}
              y2={CHART_HEIGHT}
              className="stroke-muted-foreground"
              strokeWidth={1}
              vectorEffect="non-scaling-stroke"
            />
          )}
        </svg>
      )}
      {samples.length > 0 && (
        <div
          aria-hidden="true"
          className="flex justify-between text-xs text-muted-foreground tabular-nums"
        >
          <span>{formatTime(new Date(start).toISOString())}</span>
          <span>{formatTime(now)}</span>
        </div>
      )}
    </figure>
  )
}

function InstanceCard({
  instance,
  answered,
}: {
  instance: ServerInstance
  answered: boolean
}) {
  const c = useT().admin.cockpit
  const headingId = useId()
  return (
    <li
      aria-labelledby={headingId}
      className={
        instance.reachable
          ? 'grid gap-3 rounded-lg border p-3'
          : 'grid gap-3 rounded-lg border border-dashed p-3 text-muted-foreground'
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        <span
          aria-hidden="true"
          className={
            instance.reachable
              ? 'size-2.5 rounded-full bg-emerald-600'
              : 'size-2.5 rounded-full border-2 border-destructive'
          }
        />
        <h4 id={headingId} className="min-w-0 truncate font-medium">
          {instance.name}
        </h4>
        <Badge muted={!instance.reachable}>
          {instance.reachable ? c.running : c.unreachable}
        </Badge>
        {answered && <Badge muted>{c.answered}</Badge>}
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
        <dt className="text-muted-foreground">{c.version}</dt>
        <dd>{instance.version}</dd>
        <dt className="text-muted-foreground">{c.since}</dt>
        <dd>{formatDateTime(instance.startedAt)}</dd>
        {!instance.reachable && (
          <>
            <dt className="text-muted-foreground">{c.lastReport}</dt>
            <dd>{formatDateTime(instance.lastSeen)}</dd>
          </>
        )}
      </dl>
      {instance.reachable && (
        <>
          <dl className="grid grid-cols-3 gap-2 text-sm">
            <Figure label={c.people} value={instance.people} />
            <Figure label={c.boards} value={instance.boards} />
            <Figure label={c.connections} value={instance.connections} />
          </dl>
          <div className="grid gap-2">
            <Meter
              label={c.memory}
              used={instance.heapUsed}
              max={instance.heapMax > 0 ? instance.heapMax : null}
              format={formatBytes}
            />
            {instance.poolMax !== null && instance.poolActive !== null && (
              <Meter
                label={c.database}
                used={instance.poolActive}
                max={instance.poolMax}
                format={formatNumber}
              />
            )}
          </div>
        </>
      )}
    </li>
  )
}

function Figure({ label, value }: { label: string; value: number }) {
  return (
    <div className="grid">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="font-semibold tabular-nums">{formatNumber(value)}</dd>
    </div>
  )
}

/** A bar of how much of something is in use, with the numbers beside it. */
function Meter({
  label,
  used,
  max,
  format,
}: {
  label: string
  used: number
  max: number | null
  format: (value: number) => string
}) {
  const c = useT().admin.cockpit
  const share = max ? Math.min(1, used / max) : 0
  const text = c.of(format(used), max ? format(max) : c.noLimit)
  return (
    <div className="grid gap-1">
      <div className="flex justify-between gap-3 text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="tabular-nums">{text}</span>
      </div>
      {max !== null && (
        <div
          role="meter"
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={max}
          aria-valuenow={used}
          aria-valuetext={text}
          className="h-1.5 overflow-hidden rounded-full bg-muted"
        >
          <div
            className={
              share > 0.9
                ? 'h-full rounded-full bg-destructive'
                : 'h-full rounded-full bg-primary'
            }
            style={{ width: `${Math.max(2, share * 100)}%` }}
          />
        </div>
      )}
    </div>
  )
}
