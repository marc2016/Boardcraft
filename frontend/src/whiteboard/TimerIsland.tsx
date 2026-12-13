import { useT } from '@/i18n/LanguageContext'
import { useCallback } from 'react'
import {
  mdiPause,
  mdiPlay,
  mdiStop,
  mdiVolumeHigh,
  mdiVolumeOff,
} from '@mdi/js'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { format, hasEnded, spoken } from '@/timer/countdown'
import { useRemaining } from '@/timer/useRemaining'

import { useBoard } from './BoardContext'
import { IconButton, Island } from './Island'
import { TIMER_END_COLOR } from './timerReading'

/**
 * The board's countdown, for everybody on the board: the time it has left, who
 * started it and the switch for its sound; for editors also its controls. It
 * is shown only while the board has a timer. The time is read out on request,
 * never every second; its end is said once through the board's announcer.
 */
export function TimerIsland({ className }: { className?: string }) {
  const t = useT()
  const { store, sync } = useBoard()
  const timer = store.timer
  const onEnd = useCallback((run: string) => store.timerEnded(run), [store])
  const left = useRemaining(timer, store.clock, onEnd)

  if (timer === null) {
    return null
  }
  const ended = hasEnded(timer, store.clock.now())
  const paused = timer.state === 'paused'
  const starter = timer.startedBy.name
  const run = timer.run

  return (
    <Island
      role="group"
      aria-label={t.board.timerUi.board}
      data-slot="timer-island"
      data-state={ended ? 'ended' : timer.state}
      className={cn('max-w-[calc(100vw-1.5rem)] gap-1 pl-1.5', className)}
    >
      <span
        data-slot="timer-time"
        aria-label={
          ended
            ? t.board.announce.timesUp('')
            : t.board.timer.left(spoken(left), paused)
        }
        className={cn(
          'flex h-9 min-w-16 shrink-0 items-center justify-center rounded-md px-2 text-lg font-semibold tabular-nums',
          ended && 'text-white motion-safe:animate-pulse',
          paused && 'text-muted-foreground',
        )}
        style={ended ? { backgroundColor: TIMER_END_COLOR } : undefined}
      >
        {ended ? t.board.announce.timesUp('') : format(left)}
      </span>
      {paused && (
        <span className="shrink-0 text-xs font-medium text-muted-foreground uppercase">
          {t.board.timerUi.paused}
        </span>
      )}
      {starter !== '' && (
        <span
          title={t.board.timerUi.startedBy(starter)}
          className="min-w-0 truncate px-1 text-sm text-muted-foreground"
        >
          <span className="sr-only">{t.board.timerUi.startedByPrefix}</span>
          {starter}
        </span>
      )}
      {store.canEdit && (
        <>
          {!ended && (
            <IconButton
              icon={paused ? mdiPlay : mdiPause}
              name={paused ? t.board.timerUi.resume : t.board.history.pause}
              className="shrink-0"
              onClick={() =>
                sync?.timer({ action: paused ? 'resume' : 'pause', run })
              }
            />
          )}
          <Button
            type="button"
            variant="ghost"
            className="h-9 shrink-0 px-2 text-sm font-medium"
            onClick={() => sync?.timer({ action: 'add', run })}
          >
            +1 min
          </Button>
          <IconButton
            icon={mdiStop}
            name={t.board.timerUi.stop}
            className="shrink-0"
            onClick={() => sync?.timer({ action: 'stop', run })}
          />
        </>
      )}
      <IconButton
        icon={store.timerSound ? mdiVolumeHigh : mdiVolumeOff}
        name={t.board.timerUi.endSound}
        pressed={store.timerSound}
        className="shrink-0"
        onClick={() => store.setTimerSound(!store.timerSound)}
      />
    </Island>
  )
}
