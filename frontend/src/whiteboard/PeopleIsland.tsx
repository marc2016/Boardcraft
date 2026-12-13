import { useT } from '@/i18n/LanguageContext'
import { mdiAccountMultipleOutline, mdiCloudOffOutline } from '@mdi/js'

import { AvatarPicture } from '@/components/AvatarPicture'
import { Icon } from '@/components/Icon'
import { Button } from '@/components/ui/button'
import { useMediaQuery } from '@/lib/useMediaQuery'
import { cn } from '@/lib/utils'

import { useBoard } from './BoardContext'
import { Island } from './Island'
import { ChatButton } from './ChatPanel'
import { LiveReactionButton } from './LiveReactions'
import { PERSON_COLORS } from './model'
import type { Person } from './store'

const NARROW_VIEWPORT = '(max-width: 767px)'

function initials(name: string): string {
  const words = name.trim().split(/\s+/)
  const letters =
    words.length > 1
      ? [words[0], words[words.length - 1]].map((word) => [...word][0])
      : [...words[0]].slice(0, 2)
  return letters.join('').toUpperCase()
}

/** Everybody once, however many windows they have the board open in; the person themselves first. */
function present(people: readonly Person[], me: Person | null): Person[] {
  const byAccount = new Map<string, Person>()
  for (const person of people) {
    if (!byAccount.has(person.accountId)) {
      byAccount.set(person.accountId, person)
    }
  }
  const everybody = [...byAccount.values()]
  return me === null
    ? everybody
    : [
        ...everybody.filter((person) => person.accountId === me.accountId),
        ...everybody.filter((person) => person.accountId !== me.accountId),
      ]
}

/** Who is on the board, the state of the connection when it is lost, and the way to share the board. */
export function PeopleIsland({
  onShare,
}: {
  /** Left out for a guest, who cannot share the board. */
  onShare?: (opener: HTMLElement) => void
}) {
  const t = useT()
  const guestTag = t.guests.tag
  const { store } = useBoard()
  const narrow = useMediaQuery(NARROW_VIEWPORT)
  const people = present(store.people, store.me)
  const room = narrow ? 2 : 5
  const shown = people.length > room ? people.slice(0, room - 1) : people
  const more = people.length - shown.length
  const reconnecting = store.status === 'reconnecting'

  return (
    <Island
      className={cn('top-3 right-3', narrow ? 'gap-1 pl-1.5' : 'gap-2 pl-2')}
    >
      <span
        role="status"
        data-slot="connection-status"
        title={reconnecting && narrow ? t.board.people.reconnecting : undefined}
        className="flex items-center text-sm font-medium text-muted-foreground empty:hidden"
      >
        {/* Where there is no room for the words, a sign says it. */}
        {reconnecting && narrow && <Icon path={mdiCloudOffOutline} />}
        {reconnecting && (
          <span className={cn(narrow && 'sr-only')}>
            {t.board.people.reconnecting}
          </span>
        )}
      </span>
      <ul aria-label={t.board.people.list} className="flex -space-x-0.5">
        {shown.map((person) => {
          const mine = person.accountId === store.me?.accountId
          const followed = store.following === person.id
          const label =
            (mine ? t.board.people.you(person.name) : person.name) +
            (person.guest === true ? ` (${guestTag})` : '')
          return (
            <li
              key={person.accountId}
              title={label}
              data-guest={person.guest === true ? '' : undefined}
              className={cn(
                'relative flex size-7 items-center justify-center rounded-full text-[0.6875rem] font-semibold text-white ring-2 ring-white select-none',
                followed && 'ring-primary',
              )}
              style={{
                backgroundColor:
                  PERSON_COLORS[person.color % PERSON_COLORS.length],
              }}
            >
              <span aria-hidden="true">{initials(person.name)}</span>
              <AvatarPicture src={person.picture} />
              <span className="sr-only">{label}</span>
              {person.guest === true && (
                <span
                  aria-hidden="true"
                  className="absolute -right-1 -bottom-1 rounded-sm bg-foreground px-0.5 text-[0.5rem] leading-3 font-semibold text-background"
                >
                  {guestTag.slice(0, 1)}
                </span>
              )}
              {!mine && (
                <button
                  type="button"
                  aria-label={t.board.people.follow(person.name)}
                  aria-pressed={followed}
                  title={
                    followed
                      ? t.board.people.stopFollowing(person.name)
                      : t.board.people.follow(person.name)
                  }
                  className="pressable absolute inset-0 rounded-full outline-none focus-ring"
                  onClick={() =>
                    followed ? store.stopFollowing() : store.follow(person.id)
                  }
                />
              )}
            </li>
          )
        })}
        {more > 0 && (
          <li className="flex size-7 items-center justify-center rounded-full bg-secondary text-[0.6875rem] font-semibold ring-2 ring-white select-none">
            <span aria-hidden="true">+{more}</span>
            <span className="sr-only">and {more} more</span>
          </li>
        )}
      </ul>
      {store.me !== null && !store.isGuest && <LiveReactionButton />}
      {store.me !== null && <ChatButton />}
      {onShare !== undefined && (
        <Button
          size="sm"
          className={cn('h-9', narrow && 'w-9 px-0')}
          aria-label={t.board.people.share}
          onClick={(event) => onShare(event.currentTarget)}
        >
          <Icon path={mdiAccountMultipleOutline} />
          {!narrow && t.board.people.share}
        </Button>
      )}
    </Island>
  )
}
