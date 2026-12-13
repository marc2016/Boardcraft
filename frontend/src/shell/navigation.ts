import {
  mdiAccountMultipleOutline,
  mdiCogOutline,
  mdiHistory,
  mdiShieldAccountOutline,
  mdiTrashCanOutline,
  mdiViewGridOutline,
  mdiViewGridPlusOutline,
} from '@mdi/js'
import type { Messages } from '@/i18n'

export type NavigationEntry = {
  /** The address the entry leads to. */
  to: string
  /** The entry's name in the language shown. */
  label: (t: Messages) => string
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
    label: (t) => t.nav.allBoards,
    icon: mdiViewGridOutline,
    end: true,
    // A folder is a part of "All boards".
    alsoOn: ['/folders/'],
  },
  { to: '/recent', label: (t) => t.nav.recent, icon: mdiHistory },
  {
    to: '/shared',
    label: (t) => t.nav.shared,
    icon: mdiAccountMultipleOutline,
  },
  { to: '/trash', label: (t) => t.nav.trash, icon: mdiTrashCanOutline },
  {
    to: '/templates',
    label: (t) => t.nav.templates,
    icon: mdiViewGridPlusOutline,
  },
  { to: '/settings', label: (t) => t.nav.settings, icon: mdiCogOutline },
  {
    to: '/admin',
    label: (t) => t.nav.admin,
    icon: mdiShieldAccountOutline,
    adminOnly: true,
  },
]
