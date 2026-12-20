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

/** A count in the language shown, such as 1,234. */
export function formatNumber(value: number): string {
  return numberFormat().format(value)
}

const NUMBER_FORMATS = new Map<string, Intl.NumberFormat>()

function numberFormat(options: Intl.NumberFormatOptions = {}) {
  const language = currentLanguage()
  const key = `${language} ${JSON.stringify(options)}`
  let format = NUMBER_FORMATS.get(key)
  if (!format) {
    format = new Intl.NumberFormat(language, options)
    NUMBER_FORMATS.set(key, format)
  }
  return format
}

/** A whole percentage, 0 to 100, in the language shown, such as 50 % or 50%. */
export function formatPercent(value: number): string {
  return numberFormat({ style: 'percent', maximumFractionDigits: 0 }).format(
    value / 100,
  )
}

/** An amount of memory in bytes, as MB below a gigabyte and as GB above. */
export function formatBytes(bytes: number): string {
  const megabytes = bytes / 1024 / 1024
  return megabytes < 1024
    ? numberFormat({
        style: 'unit',
        unit: 'megabyte',
        maximumFractionDigits: 0,
      }).format(megabytes)
    : numberFormat({
        style: 'unit',
        unit: 'gigabyte',
        maximumFractionDigits: 1,
      }).format(megabytes / 1024)
}

/** The time of day of a point in time from the server, such as 14:05. */
export function formatTime(instant: string): string {
  return dateFormat({ timeStyle: 'short' }).format(new Date(instant))
}

/** Several words as a list in the language shown, such as "blue, green and red". */
export function formatList(words: readonly string[]): string {
  return new Intl.ListFormat(currentLanguage(), {
    style: 'long',
    type: 'conjunction',
  }).format(words)
}
