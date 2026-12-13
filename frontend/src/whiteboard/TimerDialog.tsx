import { useT } from '@/i18n/LanguageContext'
import { useState, type FormEvent } from 'react'

import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { focusOnClose } from '@/lib/focus'
import { LONGEST_SECONDS, SHORTEST_SECONDS } from '@/timer/countdown'

const PRESETS = [1, 3, 5, 10]

/** Starts the board's countdown: with a preset or a time of one's own. */
export function TimerDialog({
  onStart,
  onClose,
  opener,
}: {
  onStart: (seconds: number) => void
  onClose: () => void
  opener?: HTMLElement | null
}) {
  const t = useT()
  const [minutes, setMinutes] = useState('5')
  const [seconds, setSeconds] = useState('0')
  const [error, setError] = useState<string | null>(null)

  function start(total: number) {
    onStart(total)
    onClose()
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    const total = Number(minutes || '0') * 60 + Number(seconds || '0')
    if (
      !Number.isInteger(total) ||
      total < SHORTEST_SECONDS ||
      total > LONGEST_SECONDS
    ) {
      setError(t.board.timerUi.range)
      return
    }
    start(total)
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent onCloseAutoFocus={focusOnClose(opener)}>
        <DialogTitle>{t.board.island.timer}</DialogTitle>
        <DialogDescription>
          {t.board.timerUi.dialogDescription}
        </DialogDescription>
        <div
          role="group"
          aria-label={t.board.timerUi.presets}
          className="grid grid-cols-4 gap-2"
        >
          {PRESETS.map((preset) => (
            <Button
              key={preset}
              type="button"
              variant="outline"
              onClick={() => start(preset * 60)}
            >
              {preset} min
            </Button>
          ))}
        </div>
        <form onSubmit={submit} className="grid gap-4" noValidate>
          {error && <Alert variant="destructive">{error}</Alert>}
          <fieldset className="grid gap-1.5">
            <legend className="mb-1.5 text-sm font-medium">
              {t.board.timerUi.ownTime}
            </legend>
            <div className="flex items-center gap-2">
              <Input
                id="timer-minutes"
                aria-label={t.board.timerUi.minutes}
                type="number"
                inputMode="numeric"
                min={0}
                max={180}
                value={minutes}
                onChange={(event) => setMinutes(event.target.value)}
                className="w-20"
              />
              <Label htmlFor="timer-minutes" className="font-normal">
                min
              </Label>
              <Input
                id="timer-seconds"
                aria-label={t.board.timerUi.seconds}
                type="number"
                inputMode="numeric"
                min={0}
                max={59}
                value={seconds}
                onChange={(event) => setSeconds(event.target.value)}
                className="w-20"
              />
              <Label htmlFor="timer-seconds" className="font-normal">
                s
              </Label>
            </div>
          </fieldset>
          <div className="flex justify-end gap-2">
            <DialogClose asChild>
              <Button type="button" variant="ghost">
                {t.common.cancel}
              </Button>
            </DialogClose>
            <Button type="submit">{t.board.timerUi.start}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
