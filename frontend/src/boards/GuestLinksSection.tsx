import { useEffect, useState } from 'react'

import { CopyField } from '@/components/CopyField'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { useT } from '@/i18n/LanguageContext'
import {
  createGuestLink,
  fetchGuestLinks,
  removeBoardGuest,
  revokeGuestLink,
  type AssignableRole,
  type GuestLinkLifetime,
  type GuestLinks,
} from '@/lib/api'
import { formatDate, formatDateTime } from '@/lib/format'
import { useAction } from '@/lib/useAction'

const ROLES: AssignableRole[] = ['editor', 'viewer']

const LIFETIMES: {
  value: GuestLinkLifetime
  key: 'day' | 'week' | 'month' | 'none'
}[] = [
  { value: '1d', key: 'day' },
  { value: '7d', key: 'week' },
  { value: '30d', key: 'month' },
  { value: 'none', key: 'none' },
]

/**
 * The guest links of a board and the guests on each (#13), for its owner.
 * Shown only while an administrator has switched guest links on.
 */
export function GuestLinksSection({ boardId }: { boardId: string }) {
  const t = useT()
  const g = t.guests
  const [state, setState] = useState<GuestLinks | null>(null)
  const [lifetime, setLifetime] = useState<GuestLinkLifetime>('7d')
  const { pending, error, run } = useAction()

  /** After a change: shows the links as they are now. */
  async function load() {
    setState(await fetchGuestLinks(boardId))
  }

  useEffect(() => {
    const controller = new AbortController()
    // A server before guest links, or one that cannot be reached now: the section stays away.
    fetchGuestLinks(boardId, controller.signal)
      .then(setState)
      .catch(() => undefined)
    return () => controller.abort()
  }, [boardId])

  if (state === null || !state.available) {
    return null
  }

  return (
    <section className="grid gap-3" data-slot="guest-links">
      <h3 className="text-sm font-semibold">{g.linksTitle}</h3>
      <p className="text-sm text-muted-foreground">{g.linksExplained}</p>
      {error && <Alert variant="destructive">{error}</Alert>}
      {state.links.length < ROLES.length && (
        <label className="flex flex-wrap items-center gap-2 text-sm">
          <span>{g.lifetime}</span>
          <Select
            value={lifetime}
            onChange={(event) =>
              setLifetime(event.target.value as GuestLinkLifetime)
            }
          >
            {LIFETIMES.map((option) => (
              <option key={option.value} value={option.value}>
                {g.lifetimes[option.key]}
              </option>
            ))}
          </Select>
        </label>
      )}
      {ROLES.map((role) => {
        const link = state.links.find((candidate) => candidate.role === role)
        if (!link) {
          return (
            <div key={role} className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={pending}
                onClick={() =>
                  void run(async () => {
                    await createGuestLink(boardId, role, lifetime)
                    await load()
                  })
                }
              >
                {g.create(role)}
              </Button>
            </div>
          )
        }
        return (
          <div key={role} className="grid gap-1.5">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-sm font-medium">{g.linkFor(role)}</span>
              <span className="text-xs text-muted-foreground">
                {link.endsAt === null
                  ? g.untilRevoked
                  : g.endsOn(formatDate(link.endsAt))}
              </span>
            </div>
            <CopyField label={g.copyLabel(role)} value={link.url} />
            <div className="grid gap-1 pt-1">
              <span className="text-xs font-medium text-muted-foreground">
                {g.guestsTitle}
              </span>
              {link.guests.length === 0 ? (
                <p className="text-sm text-muted-foreground">{g.noGuests}</p>
              ) : (
                <ul className="grid gap-1">
                  {link.guests.map((guest) => (
                    <li
                      key={guest.id}
                      className="flex items-center justify-between gap-3 text-sm"
                    >
                      <span className="min-w-0 truncate">
                        {guest.name}{' '}
                        <span className="text-xs text-muted-foreground">
                          {g.lastSeen(formatDateTime(guest.lastSeenAt))}
                        </span>
                      </span>
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={pending}
                        className="text-destructive hover:text-destructive"
                        onClick={() =>
                          void run(async () => {
                            await removeBoardGuest(boardId, guest.id)
                            await load()
                          })
                        }
                      >
                        {g.remove(guest.name)}
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div>
              <Button
                variant="ghost"
                size="sm"
                disabled={pending}
                className="-ml-3 text-destructive hover:text-destructive"
                onClick={() =>
                  void run(async () => {
                    await revokeGuestLink(boardId, link.id)
                    await load()
                  })
                }
              >
                {g.revoke(role)}
              </Button>
            </div>
          </div>
        )
      })}
    </section>
  )
}
