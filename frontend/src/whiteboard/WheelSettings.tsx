import { mdiCogOutline, mdiRefresh } from '@mdi/js'
import { useState } from 'react'

import { useT } from '@/i18n/LanguageContext'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Switch } from '@/components/ui/switch'

import { useBoard } from './BoardContext'
import { IconButton } from './Island'
import { isLocked, type NoteElement, type WheelElement } from './model'
import {
  WHEEL_TEXT_MAX,
  candidatesOf,
  changeWheel,
  entriesFromText,
  noteTexts,
  peopleNames,
  wheelText,
  withAdded,
} from './wheel'

/**
 * A wheel's buttons in the bar at the selection: "Spin", and its settings:
 * the entries as text, one per line, adding the people on the board or the
 * selected notes, "Each only once" and "Start over". A locked wheel still
 * spins and starts over; its entries and settings stay as they are.
 */
export function WheelSettings({
  wheel,
  notes,
}: {
  wheel: WheelElement
  notes: readonly NoteElement[]
}) {
  const t = useT()
  const { store } = useBoard()
  const locked = isLocked(wheel)
  const saved = wheelText(wheel.data.entries)
  // What is typed, until it is saved; null shows the wheel's entries.
  const [draft, setDraft] = useState<string | null>(null)
  const text = draft ?? saved
  const save = () => {
    setDraft(null)
    if (text !== saved) {
      changeWheel(store, wheel.id, {
        entries: entriesFromText(text, wheel.data.entries),
      })
    }
  }
  const add = (texts: readonly string[]) =>
    changeWheel(store, wheel.id, {
      entries: withAdded(entriesFromText(text, wheel.data.entries), texts),
    })
  const once = wheel.data.once === true
  const left = candidatesOf(wheel.data).length
  const all = wheel.data.entries.length
  // A spin while the last one turns is left out by the store and the server.
  const spinnable = left > 0
  return (
    <>
      <IconButton
        icon={mdiRefresh}
        name={t.board.bar.wheelSpin}
        disabled={!spinnable}
        onClick={() => store.changeWheel(wheel.id, { op: 'spin' })}
      />
      <Popover>
        <PopoverTrigger asChild>
          <IconButton icon={mdiCogOutline} name={t.board.bar.wheelSettings} />
        </PopoverTrigger>
        <PopoverContent
          align="start"
          aria-label={t.board.bar.wheelSettings}
          data-slot="wheel-settings"
          className="grid w-80 max-w-[calc(100vw-1rem)] gap-4"
        >
          <div className="grid gap-1.5">
            <Label htmlFor="wheel-entries">{t.board.bar.wheelEntries}</Label>
            <textarea
              id="wheel-entries"
              data-slot="wheel-entries"
              rows={6}
              value={text}
              disabled={locked}
              maxLength={100 * (WHEEL_TEXT_MAX + 1)}
              aria-describedby="wheel-entries-hint"
              className="min-h-24 w-full resize-y rounded-md border border-input bg-field px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-ring disabled:cursor-not-allowed disabled:opacity-50"
              onChange={(event) => {
                setDraft(event.target.value)
              }}
              onBlur={save}
            />
            <p
              id="wheel-entries-hint"
              className="text-xs text-muted-foreground"
            >
              {t.board.bar.wheelEntriesHint}
            </p>
          </div>
          <div className="grid gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={locked}
              onClick={() => add(peopleNames(store))}
            >
              {t.board.bar.wheelPeople}
            </Button>
            {notes.length > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={locked}
                onClick={() => add(noteTexts(notes))}
              >
                {t.board.bar.wheelNotes(notes.length)}
              </Button>
            )}
          </div>
          <div className="grid gap-1.5">
            <div className="flex items-center justify-between gap-3">
              <Label htmlFor="wheel-once">{t.board.bar.wheelOnce}</Label>
              <Switch
                id="wheel-once"
                checked={once}
                disabled={locked}
                aria-describedby="wheel-once-hint"
                onCheckedChange={(next) =>
                  changeWheel(store, wheel.id, { once: next })
                }
              />
            </div>
            <p id="wheel-once-hint" className="text-xs text-muted-foreground">
              {once ? t.board.bar.wheelOnceOn : t.board.bar.wheelOnceOff}
            </p>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span
              data-slot="wheel-left"
              className="text-xs text-muted-foreground"
            >
              {once && all > 0 ? t.board.bar.wheelLeft(left, all) : ''}
            </span>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={wheel.data.spin === undefined}
                onClick={() => store.changeWheel(wheel.id, { op: 'reset' })}
              >
                {t.board.bar.wheelReset}
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={!spinnable}
                onClick={() => store.changeWheel(wheel.id, { op: 'spin' })}
              >
                {t.board.bar.wheelSpin}
              </Button>
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </>
  )
}
