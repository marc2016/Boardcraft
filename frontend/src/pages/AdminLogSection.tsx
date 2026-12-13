import { useCallback, useEffect, useState } from 'react'

import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { fetchAdminLog, type AdminLogEntry } from '@/lib/api'
import { describeError } from '@/lib/errors'
import { formatDateTime } from '@/lib/format'

import { SettingsSection } from './settings/SettingsSection'

const PAGE = 50

const SETTING_NAMES: Record<string, (value: unknown) => string> = {
  registrationOpen: (value) =>
    value === true ? 'opened registration' : 'closed registration',
  videosEnabled: (value) =>
    value === true ? 'allowed videos' : 'switched videos off',
  boardHistory: (value) =>
    value === true ? 'switched board history on' : 'switched board history off',
  mcpEnabled: (value) =>
    value === true ? 'switched assistants on' : 'switched assistants off',
  noteSize: (value) => `set the size of new sticky notes to ${String(value)}`,
}

/** What an entry says, after the name of the administrator. */
function describeAction(entry: AdminLogEntry): string {
  const target = entry.targetName ?? 'an account'
  switch (entry.action) {
    case 'disabled':
      return `disabled ${target}`
    case 'enabled':
      return `enabled ${target}`
    case 'made_admin':
      return `made ${target} an administrator`
    case 'removed_admin':
      return `took the administrator role from ${target}`
    case 'signed_out':
      return `signed ${target} out everywhere`
    case 'edited': {
      const parts: string[] = []
      if (typeof entry.details.name === 'string') {
        parts.push(`renamed ${target} to ${entry.details.name}`)
      }
      if (typeof entry.details.email === 'string') {
        parts.push(
          `changed the email address of ${target} to ${entry.details.email}`,
        )
      }
      if (entry.details.emailConfirmed === true) {
        parts.push(`confirmed the email address of ${target}`)
      }
      return parts.length > 0 ? parts.join(', ') : `edited ${target}`
    }
    case 'passkey_removed':
      return typeof entry.details.passkey === 'string'
        ? `removed the passkey “${entry.details.passkey}” of ${target}`
        : `removed a passkey of ${target}`
    case 'oidc_disconnected':
      return `disconnected the single sign-on of ${target}`
    case 'reset_link':
      return `created a password reset link for ${target}`
    case 'deleted': {
      const boards = entry.details.boards
      if (typeof boards !== 'number') {
        return `deleted ${target}`
      }
      const count = boards === 1 ? '1 board' : `${boards} boards`
      return entry.details.choice === 'transfer'
        ? `deleted ${target} and took over ${count}`
        : `deleted ${target} and ${count}`
    }
    case 'settings':
      return Object.entries(entry.details)
        .map(([key, value]) => SETTING_NAMES[key]?.(value) ?? `changed ${key}`)
        .join(', ')
  }
}

/** What administrators did, newest first, with older entries on request. */
export function AdminLogSection() {
  const [entries, setEntries] = useState<AdminLogEntry[] | null>(null)
  const [more, setMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const load = useCallback(async (before?: number) => {
    setLoading(true)
    try {
      const page = await fetchAdminLog(before)
      setEntries((current) =>
        before === undefined ? page : [...(current ?? []), ...page],
      )
      setMore(page.length === PAGE)
      setError(null)
    } catch (failure) {
      setError(describeError(failure))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    fetchAdminLog(undefined, controller.signal)
      .then((page) => {
        setEntries(page)
        setMore(page.length === PAGE)
      })
      .catch((failure: unknown) => {
        if (!controller.signal.aborted) {
          setError(describeError(failure))
        }
      })
    return () => controller.abort()
  }, [])

  return (
    <SettingsSection
      title="Log"
      description="What administrators did on this instance, newest first."
    >
      <div className="grid gap-3">
        {error && <Alert variant="destructive">{error}</Alert>}
        {entries !== null && entries.length === 0 && (
          <p className="text-sm text-muted-foreground">Nothing yet.</p>
        )}
        {entries !== null && entries.length > 0 && (
          <ol aria-label="Log entries" className="grid gap-2">
            {entries.map((entry) => (
              <li key={entry.id} className="grid gap-0.5 text-sm">
                <span>
                  <span className="font-medium">{entry.actorName}</span>{' '}
                  {describeAction(entry)}
                </span>
                <time
                  dateTime={entry.at}
                  className="text-xs text-muted-foreground"
                >
                  {formatDateTime(entry.at)}
                </time>
              </li>
            ))}
          </ol>
        )}
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={loading}
            onClick={() => void load()}
          >
            Refresh
          </Button>
          {more && entries !== null && (
            <Button
              variant="outline"
              size="sm"
              disabled={loading}
              onClick={() => void load(entries[entries.length - 1].id)}
            >
              Show older
            </Button>
          )}
        </div>
      </div>
    </SettingsSection>
  )
}
