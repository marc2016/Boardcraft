import type { Template } from '@/lib/api'

import { GRACE } from './server'

/** A template Grace published; a test changes what it is about. */
export function template(changes: Partial<Template> = {}): Template {
  return {
    id: 't-retro',
    name: 'Team retrospective',
    description: 'Start, stop, keep',
    author: { id: GRACE.id, name: GRACE.name },
    mine: false,
    sourceBoardId: null,
    publishedAt: '2026-12-05T10:00:00Z',
    updatedAt: '2026-12-05T10:00:00Z',
    previewVersion: null,
    average: null,
    ratingCount: 0,
    myStars: null,
    ...changes,
  }
}
