import type { ReactNode } from 'react'

import { Logo } from '@/components/Logo'
import { Card, CardContent } from '@/components/ui/card'

/**
 * The frame of everything shown before signing in: no sidebar, the logo above
 * a floating card in the centre of the drafting board.
 */
export function AuthFrame({
  children,
  footer,
}: {
  children: ReactNode
  footer?: ReactNode
}) {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-6 px-4 py-8">
      <header>
        <Logo />
      </header>
      <main className="w-full max-w-sm">
        <Card>
          <CardContent>{children}</CardContent>
        </Card>
      </main>
      {footer !== undefined && <footer>{footer}</footer>}
    </div>
  )
}
