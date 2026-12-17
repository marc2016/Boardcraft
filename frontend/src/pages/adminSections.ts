/** The sections of the administration, in the order of the navigation. */
export const ADMIN_SECTIONS = [
  'overview',
  'accounts',
  'settings',
  'features',
  'log',
] as const

export type AdminSection = (typeof ADMIN_SECTIONS)[number]

/** The section an address segment after `/admin/` names; none names the overview. */
export function adminSectionOf(
  segment: string | undefined,
): AdminSection | null {
  if (segment === undefined) {
    return 'overview'
  }
  return segment !== 'overview' &&
    (ADMIN_SECTIONS as readonly string[]).includes(segment)
    ? (segment as AdminSection)
    : null
}

/** The address of a section: the overview is the administration itself. */
export function adminSectionPath(section: AdminSection): string {
  return section === 'overview' ? '/admin' : `/admin/${section}`
}
