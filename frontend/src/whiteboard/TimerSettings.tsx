import { useT } from '@/i18n/LanguageContext'
import { mdiTimerCogOutline } from '@mdi/js'
import { useState, type FormEvent } from 'react'

import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { LONGEST_SECONDS, SHORTEST_SECONDS } from '@/timer/countdown'

import { useBoard } from './BoardContext'
import { IconButton } from './Island'
import {
  TIMER_LABEL_LENGTH,
  TIMER_MODE_NAMES,
  type TimerElement,
  type TimerMode,
} from './model'

/**
 * "Timer settings" in the bar at the selection: the label, the mode and the
 * set time of one timer. Saving is one change of the element, which can be
 * undone; a new mode or set time resets the timer on the server.
 */
export function TimerSettings({ timer }: { timer: TimerElement }) {
  const t = useT()
  const { store } = useBoard()
  const open = store.timerSettingsFor === timer.id
  return (
    <Popover
      open={open}
      onOpenChange={(next) => store.setTimerSettings(next ? timer.id : null)}
    >
      <PopoverTrigger asChild>
        <IconButton icon={mdiTimerCogOutline} name={t.board.timerUi.settings} />
      </PopoverTrigger>
      <PopoverContent
        align="start"
        aria-label={t.board.timerUi.settings}
        data-slot="timer-settings"
        className="w-72"
      >
        {open && (
          <SettingsForm
            timer={timer}
            onDone={() => store.setTimerSettings(null)}
          />
        )}
      </PopoverContent>
    </Popover>
  )
}

function SettingsForm({
  timer,
  onDone,
}: {
  timer: TimerElement
  onDone: () => void
}) {
  const t = useT()
  const { store } = useBoard()
  const [label, setLabel] = useState(timer.data.label)
  const [mode, setMode] = useState<TimerMode>(timer.data.mode)
  const [minutes, setMinutes] = useState(
    String(Math.floor(timer.data.seconds / 60)),
  )
  const [seconds, setSeconds] = useState(String(timer.data.seconds % 60))
  const [error, setError] = useState<string | null>(null)

  function submit(event: FormEvent) {
    event.preventDefault()
    const total = Number(minutes || '0') * 60 + Number(seconds || '0')
    if (
      mode === 'countdown' &&
      (!Number.isInteger(total) ||
        total < SHORTEST_SECONDS ||
        total > LONGEST_SECONDS)
    ) {
      setError(t.board.timerUi.range)
      return
    }
    const current = store.get(timer.id)
    if (current?.type === 'timer') {
      const data = {
        ...current.data,
        label: label.slice(0, TIMER_LABEL_LENGTH),
        mode,
        // A stopwatch keeps the set time, for when it is a countdown again.
        seconds: mode === 'countdown' ? total : current.data.seconds,
      }
      const changed =
        data.label !== current.data.label ||
        data.mode !== current.data.mode ||
        data.seconds !== current.data.seconds
      if (changed) {
        store.run(() => store.set({ ...current, data }))
      }
    }
    onDone()
  }

  return (
    <form onSubmit={submit} className="grid gap-3" noValidate>
      {error && <Alert variant="destructive">{error}</Alert>}
      <div className="grid gap-1.5">
        <Label htmlFor="timer-label">{t.board.editor.label}</Label>
        <Input
          id="timer-label"
          autoFocus
          value={label}
          maxLength={TIMER_LABEL_LENGTH}
          placeholder={t.board.timerUi.labelExample}
          onChange={(event) => setLabel(event.target.value)}
        />
      </div>
      <RadioGroup
        aria-label={t.board.timerUi.mode}
        value={mode}
        onValueChange={(value) => setMode(value as TimerMode)}
        className="flex gap-2"
      >
        {(['countdown', 'stopwatch'] as const).map((value) => (
          <RadioGroupItem
            key={value}
            value={value}
            className="h-9 border border-border px-3 text-sm data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground"
          >
            {TIMER_MODE_NAMES[value]}
          </RadioGroupItem>
        ))}
      </RadioGroup>
      {mode === 'countdown' && (
        <fieldset className="grid gap-1.5">
          <legend className="mb-1.5 text-sm font-medium">
            {t.board.timerUi.time}
          </legend>
          <div className="flex items-center gap-2">
            <Input
              id="timer-set-minutes"
              aria-label={t.board.timerUi.minutes}
              type="number"
              inputMode="numeric"
              min={0}
              max={180}
              value={minutes}
              onChange={(event) => setMinutes(event.target.value)}
              className="w-20"
            />
            <Label htmlFor="timer-set-minutes" className="font-normal">
              min
            </Label>
            <Input
              id="timer-set-seconds"
              aria-label={t.board.timerUi.seconds}
              type="number"
              inputMode="numeric"
              min={0}
              max={59}
              value={seconds}
              onChange={(event) => setSeconds(event.target.value)}
              className="w-20"
            />
            <Label htmlFor="timer-set-seconds" className="font-normal">
              s
            </Label>
          </div>
        </fieldset>
      )}
      <p className="text-xs text-muted-foreground">{t.board.timerUi.resets}</p>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onDone}>
          {t.common.cancel}
        </Button>
        <Button type="submit">{t.common.save}</Button>
      </div>
    </form>
  )
}
