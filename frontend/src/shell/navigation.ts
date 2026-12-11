import { mdiCogOutline, mdiHomeOutline, mdiShieldAccountOutline } from '@mdi/js'

export type NavigationEntry = {
  /** The address the entry leads to. */
  to: string
  label: string
  /** An icon path from `@mdi/js`. */
  icon: string
  /** Mark the entry as current only on exactly this address, not on addresses below it. */
  end?: boolean
  /** Shown to administrators only. */
  adminOnly?: boolean
}

/** The entries of the sidebar, top to bottom. Later changes append theirs here. */
export const navigation: NavigationEntry[] = [
  { to: '/', label: 'Home', icon: mdiHomeOutline, end: true },
  { to: '/settings', label: 'Settings', icon: mdiCogOutline },
  {
    to: '/admin',
    label: 'Administration',
    icon: mdiShieldAccountOutline,
    adminOnly: true,
  },
]
