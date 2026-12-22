import { useCallback, useEffect, useState } from 'react'

import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { fetchAdminLog, type AdminLogEntry } from '@/lib/api'
import { describeError } from '@/lib/errors'
import { formatDateTime } from '@/lib/format'
import type { Messages } from '@/i18n'
import { useT } from '@/i18n/LanguageContext'

import { SettingsSection } from './settings/SettingsSection'

const PAGE = 50

/** What an entry says, after the name of the administrator. */
function describeAction(t: Messages, entry: AdminLogEntry): string {
  const log = t.admin.log
  const target = entry.targetName ?? log.anAccount
  switch (entry.action) {
    case 'disabled':
      return log.disabled(target)
    case 'enabled':
      return log.enabled(target)
    case 'made_admin':
      return log.madeAdmin(target)
    case 'removed_admin':
      return log.removedAdmin(target)
    case 'signed_out':
      return log.signedOut(target)
    case 'created':
      return entry.details.emailed === true
        ? log.invited(target)
        : log.created(target)
    case 'edited': {
      const parts: string[] = []
      if (typeof entry.details.name === 'string') {
        parts.push(log.renamed(target, entry.details.name))
      }
      if (typeof entry.details.email === 'string') {
        parts.push(log.changedEmail(target, entry.details.email))
      }
      if (entry.details.emailConfirmed === true) {
        parts.push(log.confirmedEmail(target))
      }
      return parts.length > 0 ? parts.join(', ') : log.edited(target)
    }
    case 'passkey_removed':
      return typeof entry.details.passkey === 'string'
        ? log.passkeyRemoved(target, entry.details.passkey)
        : log.aPasskeyRemoved(target)
    case 'oidc_disconnected':
      return log.oidcDisconnected(target)
    case 'reset_link':
      return log.resetLink(target)
    case 'deleted': {
      const boards = entry.details.boards
      if (typeof boards !== 'number') {
        return log.deleted(target)
      }
      return entry.details.choice === 'transfer'
        ? log.deletedTookOver(target, boards)
        : log.deletedWithBoards(target, boards)
    }
    case 'settings':
      return Object.entries(entry.details)
        .map(([key, value]) => {
          switch (key) {
            case 'registrationOpen':
              return log.registration(value === true)
            case 'videosEnabled':
              return log.videos(value === true)
            case 'boardHistory':
              return log.history(value === true)
            case 'mcpEnabled':
              return log.assistants(value === true)
            case 'apiEnabled':
              return log.publicApi(value === true)
            case 'miroImport':
              return t.miroImport.log(value === true)
            case 'noteSize':
              return log.noteSize(String(value))
            case 'videoUploadMb':
              return log.videoUploadMb(String(value))
            case 'blockedEmailDomains':
              return log.blockedEmailDomains
            case 'allowedEmailDomains':
              return log.allowedEmailDomains
            default:
              return log.changed(key)
          }
        })
        .join(', ')
  }
}

/** What administrators did, newest first, with older entries on request. */
export function AdminLogSection() {
  const t = useT()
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
      title={t.admin.log.title}
      description={t.admin.log.description}
    >
      <div className="grid gap-3">
        {error && <Alert variant="destructive">{error}</Alert>}
        {entries !== null && entries.length === 0 && (
          <p className="text-sm text-muted-foreground">{t.admin.log.empty}</p>
        )}
        {entries !== null && entries.length > 0 && (
          <ol aria-label={t.admin.log.entries} className="grid gap-2">
            {entries.map((entry) => (
              <li key={entry.id} className="grid gap-0.5 text-sm">
                <span>
                  <span className="font-medium">{entry.actorName}</span>{' '}
                  {describeAction(t, entry)}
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
            {t.admin.log.refresh}
          </Button>
          {more && entries !== null && (
            <Button
              variant="outline"
              size="sm"
              disabled={loading}
              onClick={() => void load(entries[entries.length - 1].id)}
            >
              {t.admin.log.older}
            </Button>
          )}
        </div>
      </div>
    </SettingsSection>
  )
}
