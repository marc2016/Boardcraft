import { useEffect } from 'react'
import {
  mdiAccountMultipleOutline,
  mdiArrowULeftTop,
  mdiChevronDown,
} from '@mdi/js'

import { Icon } from '@/components/Icon'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useT } from '@/i18n/LanguageContext'
import { cn } from '@/lib/utils'
import { format, hasEnded } from '@/timer/countdown'
import { useRemaining } from '@/timer/useRemaining'

import { useBoard } from './BoardContext'
import { personKey, roomOf } from './breakout'
import { boundsOf } from './geometry'
import { glideToBox } from './glide'
import { Island } from './Island'
import { roomName } from './roomLayout'

/**
 * The breakout (#270) while it runs: for a person in a room, its name, the time
 * left and the way back into it; for owners and editors, the rooms to visit and
 * "Bring everyone back". It also moves the view when the breakout sends the
 * person somewhere.
 */
export function BreakoutBar({
  className,
  onManage,
}: {
  className?: string
  onManage: (opener: HTMLElement | null) => void
}) {
  const t = useT()
  const { store, sync } = useBoard()
  const breakout = store.breakout
  const glide = store.breakoutGlide

  // Where the breakout sends the person, the view goes.
  useEffect(() => {
    if (glide === null) {
      return
    }
    store.breakoutGlided(glide.key)
    if (glide.to.kind === 'room') {
      const room = store.get(glide.to.room)
      if (room?.type === 'room') {
        glideToBox(store, boundsOf(room, store.scene))
        store.announce(t.board.breakout.sentTo(roomName(room)))
      }
    } else {
      const { x, y, w, h } = glide.to.view
      glideToBox(store, { x: x - w / 2, y: y - h / 2, w, h })
      store.announce(t.board.breakout.ended)
    }
  }, [store, glide, t])

  const timer =
    breakout?.timerRun != null && store.timer?.run === breakout.timerRun
      ? store.timer
      : null
  const left = useRemaining(timer, store.clock)

  if (breakout === null || breakout.state !== 'running' || store.me === null) {
    return null
  }
  const mine = roomOf(breakout, personKey(store.me))
  const room = mine === null ? undefined : store.get(mine)
  const rooms = breakout.rooms.flatMap((id) => {
    const element = store.get(id)
    return element?.type === 'room' ? [element] : []
  })
  const ended = timer !== null && hasEnded(timer, store.clock.now())
  const facilitator = store.canEdit && !store.isGuest

  function bringBack() {
    sync?.breakout({ action: 'end', view: store.sharedView() })
  }

  return (
    <Island
      role="group"
      aria-label={t.board.breakout.bar}
      data-slot="breakout-bar"
      data-state={ended ? 'ended' : 'running'}
      className={cn('max-w-[calc(100vw-1.5rem)] gap-1 pl-2 text-sm', className)}
    >
      <Icon
        path={mdiAccountMultipleOutline}
        className="size-5 shrink-0 text-muted-foreground"
      />
      <span
        data-slot="breakout-room"
        className="min-w-0 truncate px-1 font-medium"
      >
        {room?.type === 'room'
          ? t.board.breakout.inRoom(roomName(room))
          : facilitator
            ? t.board.breakout.running
            : t.board.breakout.notInRoom}
      </span>
      {timer !== null && (
        <span
          data-slot="breakout-time"
          className={cn(
            'shrink-0 px-1 tabular-nums',
            ended ? 'font-semibold text-destructive' : 'text-muted-foreground',
          )}
        >
          {ended ? t.board.breakout.timesUp : format(left)}
        </span>
      )}
      {room?.type === 'room' && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => store.backToRoom()}
        >
          <Icon path={mdiArrowULeftTop} />
          {t.board.breakout.backToRoom}
        </Button>
      )}
      {facilitator && rooms.length > 0 && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button type="button" variant="ghost" size="sm">
              {t.board.breakout.goTo}
              <Icon path={mdiChevronDown} />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {rooms.map((element) => (
              <DropdownMenuItem
                key={element.id}
                onSelect={() => store.visitRoom(element.id)}
              >
                {roomName(element)}
              </DropdownMenuItem>
            ))}
            <DropdownMenuItem
              onSelect={() =>
                onManage(document.querySelector('[data-slot="breakout-bar"]'))
              }
            >
              {t.board.breakout.manage}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      {facilitator && (
        <Button type="button" size="sm" onClick={bringBack}>
          {t.board.breakout.bringBack}
        </Button>
      )}
    </Island>
  )
}
