import type { Board, BoardDetails, Folder } from '@/lib/api'

import { ADA, GRACE } from './server'

/** A board owned by Ada, the person signed in by default; a test changes what it is about. */
export function board(changes: Partial<Board> = {}): Board {
  return {
    id: 'b-sprint',
    name: 'Sprint planning',
    role: 'owner',
    owner: { id: ADA.id, name: ADA.name },
    folderId: null,
    memberCount: 1,
    createdAt: '2026-12-01T09:00:00Z',
    lastEditedAt: '2026-12-10T17:45:00Z',
    lastEditedBy: { id: ADA.id, name: ADA.name },
    lastOpenedByMeAt: null,
    background: 'grid',
    previewVersion: null,
    templateId: null,
    ...changes,
  }
}

/** A board owned by Grace on which Ada has the given role. */
export function sharedBoard(changes: Partial<Board> = {}): Board {
  return board({
    id: 'b-roadmap',
    name: 'Roadmap',
    role: 'editor',
    owner: { id: GRACE.id, name: GRACE.name },
    memberCount: 2,
    ...changes,
  })
}

export const CLIENTS: Folder = {
  id: 'f-clients',
  name: 'Clients',
  parentId: null,
}

/** What the settings dialog learns about a board that Ada owns and Grace edits. */
export function details(changes: Partial<BoardDetails> = {}): BoardDetails {
  return {
    ...board({ memberCount: 2 }),
    lastOpenedAt: '2026-12-11T08:30:00Z',
    lastOpenedBy: { id: GRACE.id, name: GRACE.name },
    members: [
      { id: ADA.id, name: ADA.name, email: ADA.email, role: 'owner' },
      { id: GRACE.id, name: GRACE.name, email: GRACE.email, role: 'editor' },
    ],
    inviteLinks: [],
    ...changes,
  }
}

/** The same board as a member who is not the owner sees it. */
export function detailsFor(
  role: 'editor' | 'viewer',
  changes: Partial<BoardDetails> = {},
): BoardDetails {
  return details({
    ...sharedBoard({ role }),
    members: [
      { id: GRACE.id, name: GRACE.name, email: null, role: 'owner' },
      { id: ADA.id, name: ADA.name, email: null, role },
    ],
    inviteLinks: null,
    ...changes,
  })
}
