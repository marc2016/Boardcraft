import { useEffect } from 'react'
import {
  mdiAccountGroupOutline,
  mdiAccountMultipleOutline,
  mdiArrowULeftTop,
  mdiChevronDown,
  mdiDoorOpen,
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
import { hasEnded } from '@/timer/countdown'
import { useRemaining } from '@/timer/useRemaining'

import { useBoard } from './BoardContext'
import { personKey, roomOf } from './breakout'
import { boundsOf } from './geometry'
import { glideToBox } from './glide'
import { Island } from './Island'
import { roomName } from './roomLayout'

/**
 * The breakout (#270) while it runs: for a person in a room, its name, when the
 * time is up, and the way back into it; for owners and editors, the rooms to visit and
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
  // Renders again as the time runs, to say when it is up; the timer island shows the time.
  useRemaining(timer, store.clock)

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
        {room?.type === 'room' ? (
          <>
            {/* On a phone the bar is narrow: the room's name alone stays readable (#295). */}
            <span aria-hidden="true" className="sm:hidden">
              {roomName(room)}
            </span>
            <span className="max-sm:sr-only">
              {t.board.breakout.inRoom(roomName(room))}
            </span>
          </>
        ) : facilitator ? (
          t.board.breakout.running
        ) : (
          t.board.breakout.notInRoom
        )}
      </span>
      {ended && (
        <span
          data-slot="breakout-time"
          className="shrink-0 px-1 font-semibold text-destructive"
        >
          {t.board.breakout.timesUp}
        </span>
      )}
      {room?.type === 'room' && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-label={t.board.breakout.backToRoom}
          title={t.board.breakout.backToRoom}
          onClick={() => store.backToRoom()}
        >
          <Icon path={mdiArrowULeftTop} />
          <span className="hidden sm:inline" aria-hidden="true">
            {t.board.breakout.backToRoom}
          </span>
        </Button>
      )}
      {facilitator && rooms.length > 0 && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-label={t.board.breakout.goTo}
              title={t.board.breakout.goTo}
            >
              <Icon path={mdiDoorOpen} className="sm:hidden" />
              <span className="hidden sm:inline" aria-hidden="true">
                {t.board.breakout.goTo}
              </span>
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
        <Button
          type="button"
          size="sm"
          aria-label={t.board.breakout.bringBack}
          title={t.board.breakout.bringBack}
          onClick={bringBack}
        >
          <Icon path={mdiAccountGroupOutline} className="sm:hidden" />
          <span className="hidden sm:inline" aria-hidden="true">
            {t.board.breakout.bringBack}
          </span>
        </Button>
      )}
    </Island>
  )
}
