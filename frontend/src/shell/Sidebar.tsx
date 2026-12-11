import { Link, NavLink } from 'react-router'

import { useAccount } from '@/auth/AuthContext'
import { Icon } from '@/components/Icon'
import { Logo } from '@/components/Logo'
import { cn } from '@/lib/utils'

import { AccountMenu } from './AccountMenu'
import { navigation } from './navigation'

/**
 * The content of the sidebar: the logo, the navigation and, at the foot, the
 * signed-in account. The shell decides
 * where it is shown, beside the page or in a dialog on narrow screens.
 */
export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const account = useAccount()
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
              <NavLink
                to={entry.to}
                end={entry.end}
                onClick={onNavigate}
                className={({ isActive }) =>
                  cn(
                    'pressable flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
                    isActive
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                  )
                }
              >
                <Icon path={entry.icon} className="size-5" />
                {entry.label}
              </NavLink>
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
