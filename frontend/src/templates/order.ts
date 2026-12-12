import type { Template } from '@/lib/api'

export type TemplateOrder = 'best' | 'newest'

/**
 * Orders templates. "Best rated": highest average first, then more ratings;
 * templates without ratings last. "Newest": published last first.
 */
export function orderTemplates(
  templates: Template[],
  order: TemplateOrder,
): Template[] {
  const newest = (a: Template, b: Template) =>
    b.publishedAt.localeCompare(a.publishedAt)
  if (order === 'newest') {
    return [...templates].sort(newest)
  }
  return [...templates].sort((a, b) => {
    if (a.average === null || b.average === null) {
      return a.average === b.average
        ? newest(a, b)
        : a.average === null
          ? 1
          : -1
    }
    return (
      b.average - a.average || b.ratingCount - a.ratingCount || newest(a, b)
    )
  })
}
