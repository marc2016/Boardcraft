import { currentMessages } from '@/i18n'

import { ApiError, UNREACHABLE } from './api'

/**
 * What the web app says for the server's reasons, in the language shown. A
 * reason that has no text of its own is shown with the server's own sentence.
 */
function messageFor(code: string): string | undefined {
  const t = currentMessages()
  if (code === UNREACHABLE) {
    return t.errors.unreachable
  }
  return Object.hasOwn(t.errors.codes, code)
    ? t.errors.codes[code as keyof typeof t.errors.codes]
    : undefined
}

/** The sentence to show for a reason given by the server, for example in an address. */
export function messageForCode(code: string): string {
  return messageFor(code) ?? currentMessages().errors.fallback
}

/** The sentence to show to the person when a request has failed. */
export function describeError(error: unknown): string {
  const t = currentMessages()
  if (!(error instanceof ApiError)) {
    return t.errors.fallback
  }
  if (error.code === 'too_many_attempts') {
    const minutes = Math.max(1, Math.ceil((error.retryAfterSeconds ?? 60) / 60))
    return t.errors.tooManyAttempts(minutes)
  }
  return messageFor(error.code) ?? (error.message || t.errors.fallback)
}
