import { useId, useState } from 'react'
import { mdiShuffleVariant } from '@mdi/js'

import { Icon } from '@/components/Icon'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { useT } from '@/i18n/LanguageContext'
import { focusOnClose } from '@/lib/focus'
import { cn } from '@/lib/utils'

import { useBoard } from './BoardContext'
import { glideToBox } from './glide'
import {
  BREAKOUT_MINUTES,
  MOST_ROOMS,
  personKey,
  roomLists,
  type RoomPerson,
} from './breakout'
import { roomName } from './roomLayout'
import { createRooms, roomsOnBoard } from './rooms'

const COUNTS = Array.from({ length: MOST_ROOMS - 1 }, (_, index) => index + 2)

/**
 * The facilitator's view of the breakout (#270): creating rooms, who is in
 * which, spreading people, starting it and bringing everybody back.
 */
export function BreakoutDialog({
  onClose,
  opener,
}: {
  onClose: () => void
  opener?: HTMLElement | null
}) {
  const t = useT()
  const { store, sync } = useBoard()
  const id = useId()
  const [count, setCount] = useState(4)
  const [copy, setCopy] = useState(store.selection.length > 0)
  const [minutes, setMinutes] = useState<number>(15)
  const breakout = store.breakout
  const running = breakout?.state === 'running'
  const rooms = roomsOnBoard(store).slice(0, MOST_ROOMS)
  const self = store.me === null ? null : personKey(store.me)
  const lists = roomLists(
    breakout,
    rooms.map((room) => room.id),
    store.people,
    self,
  )
  const placed = breakout?.members.length ?? 0
  const hasSelection = store.selection.length > 0

  function create() {
    const box = createRooms(store, count, copy && hasSelection)
    if (box !== null) {
      glideToBox(store, box)
    }
  }

  function assign(person: string, room: string | null) {
    sync?.breakout({ action: 'assign', person, room })
  }

  function start() {
    sync?.breakout({
      action: 'start',
      seconds: minutes * 60,
      rooms: rooms.map((room) => room.id),
    })
    onClose()
  }

  function bringBack() {
    sync?.breakout({ action: 'end', view: store.sharedView() })
    onClose()
  }

  function personRow(entry: RoomPerson, room: string | null) {
    return (
      <li
        key={entry.person}
        data-person={entry.person}
        className="flex items-center gap-2"
      >
        <span
          className={cn(
            'min-w-0 flex-1 truncate',
            entry.present === undefined && 'text-muted-foreground',
          )}
        >
          {entry.name}
          {entry.present === undefined && ` (${t.board.breakout.away})`}
        </span>
        <Select
          aria-label={t.board.breakout.moveTo(entry.name)}
          value={room ?? ''}
          onChange={(event) =>
            assign(
              entry.person,
              event.target.value === '' ? null : event.target.value,
            )
          }
          className="w-36 shrink-0"
        >
          <option value="">{t.board.breakout.noRoom}</option>
          {rooms.map((option) => (
            <option key={option.id} value={option.id}>
              {roomName(option)}
            </option>
          ))}
        </Select>
      </li>
    )
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        data-slot="breakout-dialog"
        onCloseAutoFocus={focusOnClose(opener)}
        className="max-h-[calc(100dvh-2rem)] max-w-lg overflow-y-auto"
      >
        <DialogTitle>{t.board.breakout.title}</DialogTitle>
        <DialogDescription>{t.board.breakout.intro}</DialogDescription>

        <section className="grid gap-2" aria-labelledby={`${id}-create`}>
          <h3 id={`${id}-create`} className="text-sm font-medium">
            {t.board.breakout.createRooms}
          </h3>
          {rooms.length === 0 && (
            <p className="text-sm text-muted-foreground">
              {t.board.breakout.noRooms}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <Label htmlFor={`${id}-count`} className="font-normal">
              {t.board.breakout.count}
            </Label>
            <Select
              id={`${id}-count`}
              value={count}
              onChange={(event) => setCount(Number(event.target.value))}
              className="w-20"
            >
              {COUNTS.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </Select>
            <Button type="button" variant="outline" onClick={create}>
              {t.board.breakout.create}
            </Button>
          </div>
          {hasSelection && (
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={copy}
                onChange={(event) => setCopy(event.target.checked)}
                className="size-4 accent-primary"
              />
              {t.board.breakout.copySelection}
            </label>
          )}
        </section>

        {rooms.length > 0 && (
          <>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-medium">{t.board.breakout.menu}</h3>
              <Button
                type="button"
                variant="outline"
                size="sm"
                title={t.board.breakout.shuffleHint}
                onClick={() =>
                  sync?.breakout({
                    action: 'shuffle',
                    rooms: rooms.map((room) => room.id),
                  })
                }
              >
                <Icon path={mdiShuffleVariant} />
                {t.board.breakout.shuffle}
              </Button>
            </div>
            <div className="grid gap-3">
              {rooms.map((room) => {
                const people = lists.rooms.get(room.id) ?? []
                return (
                  <section
                    key={room.id}
                    data-room={room.id}
                    aria-label={roomName(room)}
                    className="grid gap-1.5 rounded-md border p-2 text-sm"
                  >
                    <h4 className="font-semibold">{roomName(room)}</h4>
                    {people.length === 0 ? (
                      <p className="text-muted-foreground">
                        {t.board.breakout.nobody}
                      </p>
                    ) : (
                      <ul className="grid gap-1.5">
                        {people.map((entry) => personRow(entry, room.id))}
                      </ul>
                    )}
                  </section>
                )
              })}
              {lists.unassigned.length > 0 && (
                <section
                  data-room=""
                  aria-label={t.board.breakout.unassigned}
                  className="grid gap-1.5 rounded-md border border-dashed p-2 text-sm"
                >
                  <h4 className="font-semibold">
                    {t.board.breakout.unassigned}
                  </h4>
                  <ul className="grid gap-1.5">
                    {lists.unassigned.map((entry) => personRow(entry, null))}
                  </ul>
                </section>
              )}
            </div>
          </>
        )}

        {rooms.length > 0 && !running && (
          <fieldset className="grid gap-1.5">
            <legend className="mb-1.5 text-sm font-medium">
              {t.board.breakout.duration}
            </legend>
            <div className="flex flex-wrap gap-2">
              {BREAKOUT_MINUTES.map((option) => (
                <Button
                  key={option}
                  type="button"
                  size="sm"
                  variant={minutes === option ? 'default' : 'outline'}
                  aria-pressed={minutes === option}
                  onClick={() => setMinutes(option)}
                >
                  {option === 0
                    ? t.board.breakout.noTimer
                    : t.board.breakout.minutes(option)}
                </Button>
              ))}
            </div>
          </fieldset>
        )}
        {rooms.length > 0 && !running && placed === 0 && (
          <p className="text-sm text-muted-foreground">
            {t.board.breakout.needsPeople}
          </p>
        )}

        <div className="flex flex-wrap justify-end gap-2">
          <DialogClose asChild>
            <Button type="button" variant="ghost">
              {t.common.close}
            </Button>
          </DialogClose>
          {running ? (
            <Button type="button" onClick={bringBack}>
              {t.board.breakout.bringBack}
            </Button>
          ) : (
            rooms.length > 0 && (
              <Button type="button" disabled={placed === 0} onClick={start}>
                {t.board.breakout.start}
              </Button>
            )
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
