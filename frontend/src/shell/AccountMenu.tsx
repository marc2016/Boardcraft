import { mdiLogout, mdiUnfoldMoreHorizontal } from '@mdi/js'

import { useAccount, useAuth } from '@/auth/AuthContext'
import { AvatarPicture } from '@/components/AvatarPicture'
import { Icon } from '@/components/Icon'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { initials } from '@/lib/format'
import { useT } from '@/i18n/LanguageContext'

/** The signed-in account at the foot of the sidebar, with the menu to sign out. */
export function AccountMenu() {
  const { signOut } = useAuth()
  const account = useAccount()
  const t = useT()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t.shell.accountMenu(account.name)}
        className="pressable flex w-full items-center gap-3 rounded-md px-2 py-2 text-left text-sm outline-none hover:bg-accent focus-ring data-[state=open]:bg-accent"
      >
        {/* The initials are drawn, not written: the name of the button holds all the text it shows (WCAG 2.5.3). */}
        <span
          data-slot="avatar"
          data-initials={initials(account.name)}
          aria-hidden="true"
          className="relative flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground before:content-[attr(data-initials)]"
        >
          <AvatarPicture src={account.picture} />
        </span>
        <span className="min-w-0 flex-1 truncate font-medium">
          {account.name}
        </span>
        <Icon
          path={mdiUnfoldMoreHorizontal}
          className="text-muted-foreground"
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        side="top"
        align="start"
        className="w-(--radix-dropdown-menu-trigger-width)"
      >
        <DropdownMenuItem
          onSelect={() => {
            // A failure leaves the person signed in; the menu can simply be used again.
            signOut().catch(() => undefined)
          }}
        >
          <Icon path={mdiLogout} />
          {t.shell.signOut}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
