import { Link, useLocation } from 'react-router'

import { useAccount } from '@/auth/AuthContext'
import { Icon } from '@/components/Icon'
import { Logo } from '@/components/Logo'
import { cn } from '@/lib/utils'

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
  const entries = navigation.filter(
    (entry) => !entry.adminOnly || account.admin,
  )

  return (
    <>
      <Link
        to="/"
        onClick={onNavigate}
        className="self-start rounded-md px-2 py-1.5 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <Logo />
      </Link>
      <nav aria-label="Main" className="mt-5">
        <ul className="flex flex-col gap-1">
          {entries.map((entry) => (
            <li key={entry.to}>
              <Link
                to={entry.to}
                onClick={onNavigate}
                aria-current={isCurrent(entry, pathname) ? 'page' : undefined}
                className={cn(
                  'pressable flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
                  isCurrent(entry, pathname)
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                )}
              >
                <Icon path={entry.icon} className="size-5" />
                {entry.label}
              </Link>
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
