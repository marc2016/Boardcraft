import type { AssignableRole, Role } from '@/lib/api'

export const ROLE_LABEL: Record<Role, string> = {
  owner: 'Owner',
  editor: 'Editor',
  viewer: 'Viewer',
}

/** What a role lets a person do, for the page of an invitation. */
export const ROLE_ABILITY: Record<AssignableRole, string> = {
  editor: 'edit',
  viewer: 'view',
}

const RANK: Record<Role, number> = { owner: 0, editor: 1, viewer: 2 }

/** Whether a role allows at least what another one does. */
export function atLeast(role: Role, minimum: Role): boolean {
  return RANK[role] <= RANK[minimum]
}
