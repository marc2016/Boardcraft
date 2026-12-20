import { mdiCogOutline, mdiPlus, mdiTrashCanOutline } from '@mdi/js'
import { useState } from 'react'

import { useT } from '@/i18n/LanguageContext'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'

import { useBoard } from './BoardContext'
import { IconButton } from './Island'
import type { TimelineElement, TimelineScale } from './model'
import {
  LANES,
  MAX_MILESTONES,
  MAX_PHASES,
  SCALES,
  TIMELINE_TITLE_MAX,
} from './timelineLayout'
import {
  changeTimeline,
  withMilestone,
  withMilestoneAdded,
  withoutMilestone,
  withoutPhase,
  withPhase,
  withPhaseAdded,
  withRange,
  withScale,
} from './timelines'

/** A title that is written to the board when it is left or Enter is pressed, so that typing is one step. */
function TitleField({
  id,
  label,
  value,
  onCommit,
}: {
  id: string
  label: string
  value: string
  onCommit: (title: string) => void
}) {
  // Mounted anew, by its key, when the title changes elsewhere.
  const [draft, setDraft] = useState(value)
  const commit = () => {
    if (draft !== value) {
      onCommit(draft)
    }
  }
  return (
    <Input
      id={id}
      aria-label={label}
      value={draft}
      maxLength={TIMELINE_TITLE_MAX}
      className="h-8"
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === 'Enter') {
          event.preventDefault()
          commit()
        }
      }}
    />
  )
}

function DateField({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (date: string) => void
}) {
  return (
    <Input
      type="date"
      aria-label={label}
      value={value}
      className="h-8 min-w-0 px-2"
      onChange={(event) => {
        if (event.target.value !== '') {
          onChange(event.target.value)
        }
      }}
    />
  )
}

/**
 * "Timeline settings" in the bar at the selection (#389): start and end, the
 * scale, and the milestones and phases with their titles and dates, to add,
 * change and remove. Each change is one step.
 */
export function TimelineSettings({ timeline }: { timeline: TimelineElement }) {
  const t = useT()
  const texts = t.board.timeline
  const { store } = useBoard()
  const { id } = timeline
  const { start, end, scale, milestones, phases } = timeline.data
  const change = (next: (current: TimelineElement) => TimelineElement) =>
    changeTimeline(store, id, next)
  return (
    <Popover>
      <PopoverTrigger asChild>
        <IconButton icon={mdiCogOutline} name={texts.settings} />
      </PopoverTrigger>
      <PopoverContent
        align="start"
        aria-label={texts.settings}
        data-slot="timeline-settings"
        className="grid max-h-[min(36rem,calc(100vh-8rem))] w-80 max-w-[calc(100vw-1rem)] gap-4 overflow-y-auto"
      >
        <div className="grid grid-cols-2 gap-2">
          <div className="grid gap-1.5">
            <Label htmlFor="timeline-start">{texts.start}</Label>
            <Input
              id="timeline-start"
              type="date"
              value={start}
              className="h-8 min-w-0 px-2"
              onChange={(event) =>
                event.target.value !== '' &&
                change((current) =>
                  withRange(current, event.target.value, current.data.end),
                )
              }
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="timeline-end">{texts.end}</Label>
            <Input
              id="timeline-end"
              type="date"
              value={end}
              min={start}
              className="h-8 min-w-0 px-2"
              onChange={(event) =>
                event.target.value !== '' &&
                change((current) =>
                  withRange(current, current.data.start, event.target.value),
                )
              }
            />
          </div>
        </div>
        <div className="grid gap-1.5">
          <span
            id="timeline-scale"
            className="text-sm leading-none font-medium"
          >
            {texts.scale}
          </span>
          <div
            role="group"
            aria-labelledby="timeline-scale"
            className="grid grid-cols-4 gap-1"
          >
            {SCALES.map((each: TimelineScale) => (
              <Button
                key={each}
                type="button"
                size="sm"
                variant={each === scale ? 'default' : 'outline'}
                aria-pressed={each === scale}
                className="px-1"
                onClick={() => change((current) => withScale(current, each))}
              >
                {texts.scales[each]}
              </Button>
            ))}
          </div>
        </div>
        <section className="grid gap-2" aria-labelledby="timeline-milestones">
          <h3 id="timeline-milestones" className="text-sm font-medium">
            {texts.milestones}
          </h3>
          {milestones.length === 0 && (
            <p className="text-xs text-muted-foreground">
              {texts.noMilestones}
            </p>
          )}
          {milestones.map((milestone) => (
            <div
              key={milestone.id}
              data-slot="timeline-milestone-row"
              className="grid grid-cols-[1fr_8.5rem_auto] items-center gap-1"
            >
              <TitleField
                key={milestone.title}
                id={`milestone-${milestone.id}`}
                label={texts.title}
                value={milestone.title}
                onCommit={(title) =>
                  change((current) =>
                    withMilestone(current, milestone.id, { title }),
                  )
                }
              />
              <DateField
                label={texts.date}
                value={milestone.date}
                onChange={(date) =>
                  change((current) =>
                    withMilestone(current, milestone.id, { date }),
                  )
                }
              />
              <IconButton
                icon={mdiTrashCanOutline}
                name={texts.remove(milestone.title || texts.milestone)}
                onClick={() =>
                  change((current) => withoutMilestone(current, milestone.id))
                }
              />
            </div>
          ))}
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={milestones.length >= MAX_MILESTONES}
            onClick={() => change(withMilestoneAdded)}
          >
            <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
              <path d={mdiPlus} fill="currentColor" />
            </svg>
            {texts.addMilestone}
          </Button>
        </section>
        <section className="grid gap-2" aria-labelledby="timeline-phases">
          <h3 id="timeline-phases" className="text-sm font-medium">
            {texts.phases}
          </h3>
          {phases.length === 0 && (
            <p className="text-xs text-muted-foreground">{texts.noPhases}</p>
          )}
          {phases.map((phase) => (
            <div
              key={phase.id}
              data-slot="timeline-phase-row"
              className="grid gap-1 rounded-md border p-2"
            >
              <div className="grid grid-cols-[1fr_5rem_auto] items-center gap-1">
                <TitleField
                  key={phase.title}
                  id={`phase-${phase.id}`}
                  label={texts.title}
                  value={phase.title}
                  onCommit={(title) =>
                    change((current) => withPhase(current, phase.id, { title }))
                  }
                />
                <select
                  aria-label={texts.lane}
                  value={phase.lane}
                  className="h-8 min-w-0 rounded-md border border-input bg-transparent px-1 text-sm"
                  onChange={(event) =>
                    change((current) =>
                      withPhase(current, phase.id, {
                        lane: Number(event.target.value),
                      }),
                    )
                  }
                >
                  {Array.from({ length: LANES }, (_, lane) => (
                    <option key={lane} value={lane}>
                      {texts.laneNumber(lane + 1)}
                    </option>
                  ))}
                </select>
                <IconButton
                  icon={mdiTrashCanOutline}
                  name={texts.remove(phase.title || texts.phase)}
                  onClick={() =>
                    change((current) => withoutPhase(current, phase.id))
                  }
                />
              </div>
              <div className="grid grid-cols-2 gap-1">
                <DateField
                  label={texts.from}
                  value={phase.from}
                  onChange={(from) =>
                    change((current) => withPhase(current, phase.id, { from }))
                  }
                />
                <DateField
                  label={texts.to}
                  value={phase.to}
                  onChange={(to) =>
                    change((current) => withPhase(current, phase.id, { to }))
                  }
                />
              </div>
            </div>
          ))}
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={phases.length >= MAX_PHASES}
            onClick={() => change(withPhaseAdded)}
          >
            <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
              <path d={mdiPlus} fill="currentColor" />
            </svg>
            {texts.addPhase}
          </Button>
        </section>
      </PopoverContent>
    </Popover>
  )
}
