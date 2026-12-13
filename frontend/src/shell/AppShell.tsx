import { useState, type ReactNode } from 'react'
import { mdiClose, mdiMenu } from '@mdi/js'
import { Dialog } from 'radix-ui'
import { Link, Outlet } from 'react-router'

import { Icon } from '@/components/Icon'
import { Logo } from '@/components/Logo'
import { Button } from '@/components/ui/button'
import { useMediaQuery } from '@/lib/useMediaQuery'
import { cn } from '@/lib/utils'
import { useT } from '@/i18n/LanguageContext'

import { Sidebar } from './Sidebar'

/** Below this width the sidebar leaves the layout and opens over the page. */
const NARROW_VIEWPORT = '(max-width: 767px)'

/**
 * The frame around every page: the sidebar and, beside it, the page's content
 * on a pane.
 * The content is the route below it, or what it is given.
 */
export default function AppShell({ children }: { children?: ReactNode }) {
  const narrow = useMediaQuery(NARROW_VIEWPORT)

  return (
    <div className={cn('flex min-h-svh gap-4 p-4', narrow && 'flex-col p-3')}>
      {narrow ? (
        <NarrowNavigation />
      ) : (
        <aside className="surface sticky top-[calc(1rem+var(--update-notice-height))] flex h-[calc(100svh-2rem-var(--update-notice-height))] w-60 shrink-0 flex-col p-3">
          <Sidebar />
        </aside>
      )}
      {/* The page lies on a pane of its own, so it reads clearly against the grid. */}
      <main className="pane flex min-w-0 flex-1 flex-col p-2 md:p-3">
        {children ?? <Outlet />}
      </main>
    </div>
  )
}

/** A bar with a button that opens the sidebar in a dialog covering the page. */
function NarrowNavigation() {
  const [open, setOpen] = useState(false)
  const t = useT()

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <header className="surface flex items-center gap-1 p-1.5">
        <Dialog.Trigger asChild>
          <Button
            variant="ghost"
            size="icon"
            aria-label={t.shell.openNavigation}
          >
            <Icon path={mdiMenu} className="size-5" />
          </Button>
        </Dialog.Trigger>
        <Link to="/" className="rounded-md px-2 py-1 outline-none focus-ring">
          <Logo />
        </Link>
      </header>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-foreground/30 backdrop-blur-sm data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 motion-reduce:data-[state=closed]:animate-none motion-reduce:data-[state=open]:animate-none" />
        <Dialog.Content
          aria-describedby={undefined}
          className="surface surface-raised fixed inset-y-3 left-3 z-50 flex w-64 max-w-[calc(100vw-1.5rem)] flex-col p-3 outline-none data-[state=closed]:animate-out data-[state=closed]:slide-out-to-left data-[state=open]:animate-in data-[state=open]:slide-in-from-left motion-reduce:data-[state=closed]:animate-none motion-reduce:data-[state=open]:animate-none"
        >
          <Dialog.Title className="sr-only">{t.shell.navigation}</Dialog.Title>
          <Sidebar onNavigate={() => setOpen(false)} />
          <Dialog.Close asChild>
            <Button
              variant="ghost"
              size="icon"
              aria-label={t.shell.closeNavigation}
              className="absolute top-3 right-3"
            >
              <Icon path={mdiClose} className="size-5" />
            </Button>
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
