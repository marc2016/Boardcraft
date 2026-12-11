const DATE_TIME = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
})

/** A point in time from the server, in the person's language and time zone. */
export function formatDateTime(instant: string): string {
  return DATE_TIME.format(new Date(instant))
}

/** Up to two initials of a display name, for the avatar. */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  const letters =
    words.length > 1
      ? [words[0], words[words.length - 1]].map((word) => [...word][0])
      : [...(words[0] ?? '')].slice(0, 2)
  return letters.join('').toUpperCase() || '?'
}

const DATE = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' })

/** The day of a point in time from the server. */
export function formatDate(instant: string): string {
  return DATE.format(new Date(instant))
}
