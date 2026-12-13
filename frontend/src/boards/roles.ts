import type { Role } from '@/lib/api'

export const ROLE_LABEL: Record<Role, string> = {
  owner: 'Owner',
  editor: 'Editor',
  viewer: 'Viewer',
}

const RANK: Record<Role, number> = { owner: 0, editor: 1, viewer: 2 }

/** Whether a role allows at least what another one does. */
export function atLeast(role: Role, minimum: Role): boolean {
  return RANK[role] <= RANK[minimum]
}
