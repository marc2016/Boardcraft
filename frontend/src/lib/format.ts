import { currentLanguage } from '@/i18n'

const FORMATS = new Map<string, Intl.DateTimeFormat>()

/** A format for the language shown, made once per language and options. */
export function dateFormat(
  options: Intl.DateTimeFormatOptions,
): Intl.DateTimeFormat {
  const language = currentLanguage()
  const key = `${language} ${JSON.stringify(options)}`
  let format = FORMATS.get(key)
  if (!format) {
    format = new Intl.DateTimeFormat(language, options)
    FORMATS.set(key, format)
  }
  return format
}

/** A point in time from the server, in the language shown and the person's time zone. */
export function formatDateTime(instant: string): string {
  return dateFormat({ dateStyle: 'medium', timeStyle: 'short' }).format(
    new Date(instant),
  )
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

/** The day of a point in time from the server. */
export function formatDate(instant: string): string {
  return dateFormat({ dateStyle: 'medium' }).format(new Date(instant))
}
