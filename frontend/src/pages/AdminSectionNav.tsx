import {
  mdiAccountMultipleOutline,
  mdiClipboardTextClockOutline,
  mdiCogOutline,
  mdiToggleSwitchOutline,
  mdiViewDashboardOutline,
} from '@mdi/js'
import { Link } from 'react-router'

import { Icon } from '@/components/Icon'
import { useT } from '@/i18n/LanguageContext'
import { cn } from '@/lib/utils'

import {
  ADMIN_SECTIONS,
  adminSectionPath,
  type AdminSection,
} from './adminSections'

const ICONS: Record<AdminSection, string> = {
  overview: mdiViewDashboardOutline,
  accounts: mdiAccountMultipleOutline,
  settings: mdiCogOutline,
  features: mdiToggleSwitchOutline,
  log: mdiClipboardTextClockOutline,
}

/** Tabs that lead to the sections; on a narrow screen they scroll sideways. */
export function AdminSectionNav({ current }: { current: AdminSection }) {
  const t = useT()

  return (
    <nav
      aria-label={t.admin.sections.label}
      className="-mx-1 overflow-x-auto border-b px-1 md:mx-0 md:px-0"
    >
      <ul className="flex min-w-max gap-1">
        {ADMIN_SECTIONS.map((section) => {
          const active = section === current
          return (
            <li key={section}>
              <Link
                to={adminSectionPath(section)}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  '-mb-px flex min-h-11 items-center gap-2 rounded-t-md border-b-2 px-3 text-sm font-medium whitespace-nowrap focus-ring',
                  active
                    ? 'border-primary text-foreground'
                    : 'border-transparent text-muted-foreground hover:border-border hover:text-foreground',
                )}
              >
                <Icon path={ICONS[section]} className="size-4" />
                {t.admin.sections[section]}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
