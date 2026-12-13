import { Link, useLocation } from 'react-router'

import { useAccount } from '@/auth/AuthContext'
import { Icon } from '@/components/Icon'
import { Logo } from '@/components/Logo'
import { useBoardDrop } from '@/boards/boardDrag'
import { cn } from '@/lib/utils'
import { useT } from '@/i18n/LanguageContext'

import { AccountMenu } from './AccountMenu'
import { navigation, type NavigationEntry } from './navigation'

function isCurrent(entry: NavigationEntry, pathname: string): boolean {
  if (entry.alsoOn?.some((start) => pathname.startsWith(start))) {
    return true
  }
  return entry.end
    ? pathname === entry.to
    : pathname === entry.to || pathname.startsWith(`${entry.to}/`)
}

/**
 * The content of the sidebar: the logo, the navigation and, at the foot, the
 * signed-in account. The shell decides
 * where it is shown, beside the page or in a dialog on narrow screens.
 */
export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const account = useAccount()
  const { pathname } = useLocation()
  const t = useT()
  const entries = navigation.filter(
    (entry) => !entry.adminOnly || account.admin,
  )

  return (
    <>
      <Link
        to="/"
        onClick={onNavigate}
        className="self-start rounded-md px-2 py-1.5 outline-none focus-ring"
      >
        <Logo />
      </Link>
      <nav aria-label={t.shell.mainNavigation} className="mt-5">
        <ul className="flex flex-col gap-1">
          {entries.map((entry) => (
            <li key={entry.to}>
              <EntryLink
                entry={entry}
                current={isCurrent(entry, pathname)}
                onNavigate={onNavigate}
              />
            </li>
          ))}
        </ul>
      </nav>
      <div className="mt-auto pt-3">
        <AccountMenu />
      </div>
    </>
  )
}

/** An entry of the navigation; "All boards" takes boards dragged out of a folder. */
function EntryLink({
  entry,
  current,
  onNavigate,
}: {
  entry: NavigationEntry
  current: boolean
  onNavigate?: () => void
}) {
  const drop = useBoardDrop(null)
  const t = useT()
  return (
    <Link
      to={entry.to}
      onClick={onNavigate}
      aria-current={current ? 'page' : undefined}
      {...(entry.to === '/' ? drop.props : {})}
      data-drop-target={drop.over || undefined}
      className={cn(
        drop.over && 'ring-2 ring-primary',
        'pressable flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium outline-none focus-ring',
        current
          ? 'bg-primary text-primary-foreground'
          : 'text-muted-foreground hover:bg-accent hover:text-foreground',
      )}
    >
      <Icon path={entry.icon} className="size-5" />
      {entry.label(t)}
    </Link>
  )
}
