import { useT } from '@/i18n/LanguageContext'
import {
  mdiPause,
  mdiPlay,
  mdiRestart,
  mdiVolumeHigh,
  mdiVolumeOff,
} from '@mdi/js'
import type { ReactNode } from 'react'

import { Icon } from '@/components/Icon'
import { cn } from '@/lib/utils'

import { useBoard } from './BoardContext'
import { isCovered } from './covered'
import type { TimerElement } from './model'
import {
  TIMER_CONTROLS_HEIGHT,
  timerName,
  useElementTimer,
  useTimerReading,
} from './timerReading'

/** Below this height on the screen, in pixels, a timer has no room for its buttons. */
const SMALLEST = 64

/**
 * The buttons of the timers: a row at the bottom of each timer that moves and
 * zooms with it. Editors start, pause, resume, reset and lengthen a timer;
 * everybody can switch the sound of timers. The buttons lie above the board,
 * like the reactions of notes, and can be reached with the keyboard.
 */
export function TimerControls() {
  const { store } = useBoard()
  const { zoom } = store.view
  const timers = store
    .all()
    .filter((element): element is TimerElement => element.type === 'timer')
    .filter((timer) => timer.data.h * zoom >= SMALLEST && timer.data.h >= 96)
    .filter(
      (timer) =>
        !isCovered(store.all(), store.scene, timer.id, {
          x: timer.data.x,
          y: timer.data.y + timer.data.h - TIMER_CONTROLS_HEIGHT,
          w: timer.data.w,
          h: TIMER_CONTROLS_HEIGHT,
        }),
    )

  return (
    <div
      data-slot="timer-controls"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      {timers.map((timer) => (
        <Controls key={timer.id} timer={timer} />
      ))}
    </div>
  )
}

function Controls({ timer }: { timer: TimerElement }) {
  const t = useT()
  const { store, sync } = useBoard()
  const { zoom } = store.view
  const run = useElementTimer(store, timer.id)
  const reading = useTimerReading(store, timer)
  const { x, y, w, h } = timer.data
  const at = store.toScreen({ x, y: y + h - TIMER_CONTROLS_HEIGHT })
  const label = timer.data.label.trim() || t.board.timerUi.fallbackName
  const command = (action: 'start' | 'pause' | 'resume' | 'reset' | 'add') =>
    sync?.elementTimer({ element: timer.id, action, run: run?.run ?? null })

  const toggle =
    reading.status === 'running'
      ? {
          action: 'pause' as const,
          icon: mdiPause,
          name: t.board.history.pause,
        }
      : reading.status === 'paused'
        ? {
            action: 'resume' as const,
            icon: mdiPlay,
            name: t.board.timerUi.resume,
          }
        : {
            action: 'start' as const,
            icon: mdiPlay,
            name: t.board.timerUi.start,
          }

  return (
    <div
      role="group"
      data-controls-of={timer.id}
      data-status={reading.status}
      aria-label={timerName(timer, reading)}
      className="absolute top-0 left-0 flex origin-top-left items-center justify-center gap-1"
      style={{
        width: w,
        height: TIMER_CONTROLS_HEIGHT,
        transform: `translate(${at.x}px, ${at.y}px) scale(${zoom})`,
      }}
    >
      {store.canEdit && (
        <>
          <Control
            name={t.board.timerUi.command(toggle.name, label)}
            primary={toggle.action !== 'pause'}
            onClick={() => command(toggle.action)}
          >
            <Icon path={toggle.icon} className="size-4" />
          </Control>
          {timer.data.mode === 'countdown' && reading.status !== 'set' && (
            <Control
              name={t.board.timerUi.command(t.board.timerUi.addMinute, label)}
              onClick={() => command('add')}
            >
              <span aria-hidden="true">{t.board.timerUi.addMinute}</span>
            </Control>
          )}
          {reading.status !== 'set' && (
            <Control
              name={t.board.timerUi.command(t.board.timerUi.reset, label)}
              onClick={() => command('reset')}
            >
              <Icon path={mdiRestart} className="size-4" />
            </Control>
          )}
        </>
      )}
      <Control
        name={t.board.timerUi.sound}
        pressed={store.timerSound}
        onClick={() => store.setTimerSound(!store.timerSound)}
      >
        <Icon
          path={store.timerSound ? mdiVolumeHigh : mdiVolumeOff}
          className="size-4"
        />
      </Control>
    </div>
  )
}

function Control({
  name,
  pressed,
  primary = false,
  onClick,
  className,
  children,
}: {
  name: string
  pressed?: boolean
  /** The button that starts or resumes the timer, filled like the main action of a dialog. */
  primary?: boolean
  onClick: () => void
  className?: string
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={name}
      aria-pressed={pressed}
      title={name}
      className={cn(
        'pointer-events-auto flex h-7 min-w-7 items-center justify-center rounded-md px-1.5 text-xs leading-none font-semibold outline-none select-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
        primary
          ? 'bg-primary text-primary-foreground shadow-sm hover:bg-primary/90'
          : 'text-gray-700 hover:bg-black/5 hover:text-gray-900',
        className,
      )}
      onPointerDown={(event) => {
        // The board does not start a gesture under a button.
        event.stopPropagation()
      }}
      onPointerUp={(event) => event.stopPropagation()}
      onDoubleClick={(event) => event.stopPropagation()}
      onContextMenu={(event) => event.preventDefault()}
      onClick={onClick}
    >
      {children}
    </button>
  )
}
