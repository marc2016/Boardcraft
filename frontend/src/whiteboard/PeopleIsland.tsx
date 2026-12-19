import { useT } from '@/i18n/LanguageContext'
import {
  mdiAccountArrowLeftOutline,
  mdiAccountGroupOutline,
  mdiAccountMultipleOutline,
  mdiCloudOffOutline,
  mdiEyeOffOutline,
  mdiEyeOutline,
} from '@mdi/js'

import { AvatarPicture } from '@/components/AvatarPicture'
import { Icon } from '@/components/Icon'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useMediaQuery } from '@/lib/useMediaQuery'
import { cn } from '@/lib/utils'

import { useBoard } from './BoardContext'
import { Island } from './Island'
import { AssistantButton } from './AssistantPanel'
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

const AVATAR_BUTTON =
  'pressable absolute inset-0 rounded-full outline-none focus-ring'

/**
 * What pressing an avatar does. Those who may bring others to their view get a
 * menu: follow, bring this person, bring everyone; on their own avatar only
 * the last. Everybody else follows the person, or stops, at once.
 */
function PersonButton({
  person,
  mine,
  followed,
  others,
}: {
  person: Person
  mine: boolean
  followed: boolean
  /** Whether anybody else is on the board. */
  others: boolean
}) {
  const t = useT()
  const { store } = useBoard()
  const followLabel = followed
    ? t.board.people.stopFollowing(person.name)
    : t.board.people.follow(person.name)
  const toggleFollow = () =>
    followed ? store.stopFollowing() : store.follow(person.id)

  if (!store.canBring) {
    return mine ? null : (
      <button
        type="button"
        aria-label={t.board.people.follow(person.name)}
        aria-pressed={followed}
        title={followLabel}
        className={AVATAR_BUTTON}
        onClick={toggleFollow}
      />
    )
  }
  if (mine && !others) {
    return null
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={t.bring.actions(person.name)}
          className={AVATAR_BUTTON}
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {!mine && (
          <DropdownMenuItem onSelect={toggleFollow}>
            <Icon path={followed ? mdiEyeOffOutline : mdiEyeOutline} />
            {followLabel}
          </DropdownMenuItem>
        )}
        {!mine && (
          <DropdownMenuItem onSelect={() => store.bring(person.accountId)}>
            <Icon path={mdiAccountArrowLeftOutline} />
            {t.bring.one(person.name)}
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onSelect={() => store.bring(null)}>
          <Icon path={mdiAccountGroupOutline} />
          {t.bring.everyone}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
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
              <PersonButton
                person={person}
                mine={mine}
                followed={followed}
                others={people.length > 1}
              />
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
      {store.me !== null && !store.isGuest && <AssistantButton />}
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
