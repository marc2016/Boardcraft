import type { Messages } from '@/i18n'
import { formatDate, formatDateTime } from '@/lib/format'

/** What a scope lets an assistant do, in words. */
export function accessName(t: Messages, scopes: string[] | string): string {
  const list = typeof scopes === 'string' ? scopes.split(' ') : scopes
  return list.includes('boards:write')
    ? t.settings.assistants.readWrite
    : t.settings.assistants.readOnly
}

/** How long a token works and when it was last used, in words. */
export function tokenTimes(
  t: Messages,
  token: { expiresAt: string | null; lastUsedAt: string | null },
): string[] {
  const a = t.settings.assistants
  return [
    token.expiresAt
      ? new Date(token.expiresAt) < new Date()
        ? a.expired(formatDate(token.expiresAt))
        : a.expires(formatDate(token.expiresAt))
      : a.neverExpires,
    token.lastUsedAt
      ? a.lastUsed(formatDateTime(token.lastUsedAt))
      : a.neverUsed,
  ]
}
