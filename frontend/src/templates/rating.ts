/** How a template is rated, for example "4.5 · 2 ratings". */
export function ratingSummary(average: number | null, count: number): string {
  if (average === null || count === 0) {
    return 'No ratings yet'
  }
  const rounded = Math.round(average * 10) / 10
  return `${rounded.toLocaleString('en', { maximumFractionDigits: 1 })} · ${count} ${count === 1 ? 'rating' : 'ratings'}`
}
