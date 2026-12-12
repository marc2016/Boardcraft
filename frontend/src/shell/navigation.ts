import {
  mdiAccountMultipleOutline,
  mdiCogOutline,
  mdiHistory,
  mdiShieldAccountOutline,
  mdiTrashCanOutline,
  mdiViewGridOutline,
  mdiViewGridPlusOutline,
} from '@mdi/js'

export type NavigationEntry = {
  /** The address the entry leads to. */
  to: string
  label: string
  /** An icon path from `@mdi/js`. */
  icon: string
  /** Mark the entry as current only on exactly this address, not on addresses below it. */
  end?: boolean
  /** Other addresses on which the entry is the current one, as beginnings of a path. */
  alsoOn?: string[]
  /** Shown to administrators only. */
  adminOnly?: boolean
}

/** The entries of the sidebar, top to bottom. Later changes append theirs here. */
export const navigation: NavigationEntry[] = [
  {
    to: '/',
    label: 'All boards',
    icon: mdiViewGridOutline,
    end: true,
    // A folder is a part of "All boards".
    alsoOn: ['/folders/'],
  },
  { to: '/recent', label: 'Recent', icon: mdiHistory },
  { to: '/shared', label: 'Shared with me', icon: mdiAccountMultipleOutline },
  { to: '/trash', label: 'Trash', icon: mdiTrashCanOutline },
  { to: '/templates', label: 'Templates', icon: mdiViewGridPlusOutline },
  { to: '/settings', label: 'Settings', icon: mdiCogOutline },
  {
    to: '/admin',
    label: 'Administration',
    icon: mdiShieldAccountOutline,
    adminOnly: true,
  },
]
