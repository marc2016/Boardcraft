import { currentLanguage, type Messages } from '@/i18n'

/** How a template is rated, for example "4.5 · 2 ratings". */
export function ratingSummary(
  t: Messages,
  average: number | null,
  count: number,
): string {
  if (average === null || count === 0) {
    return t.templates.noRatings
  }
  const rounded = Math.round(average * 10) / 10
  return `${rounded.toLocaleString(currentLanguage(), { maximumFractionDigits: 1 })} · ${t.templates.ratings(count)}`
}
