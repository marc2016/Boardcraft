/** Parts the account list and the page of an account share. */

import { Link } from 'react-router'

import type { AccountRow } from '@/lib/api'

export function Badge({
  children,
  muted,
}: {
  children: string
  muted?: boolean
}) {
  return (
    <span
      className={
        muted
          ? 'rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground'
          : 'rounded-full bg-primary px-2 py-0.5 text-xs font-medium text-primary-foreground'
      }
    >
      {children}
    </span>
  )
}

/** The name of an account, leading to its page. */
export function AccountLink({ row }: { row: AccountRow }) {
  return (
    <Link
      to={`/admin/accounts/${encodeURIComponent(row.id)}`}
      className="font-medium underline-offset-4 hover:underline focus-ring rounded-sm"
    >
      {row.name}
    </Link>
  )
}
