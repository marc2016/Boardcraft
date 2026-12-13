import type { AccountRow } from '@/lib/api'

/** Which accounts the list shows. */
export type AccountFilter =
  | 'all'
  | 'admins'
  | 'disabled'
  | 'unconfirmed'
  | 'never-signed-in'
  | 'signed-in-now'
  | 'password'
  | 'passkey'
  | 'oidc'

/** In which order the list shows them. */
export type AccountOrder = 'name' | 'last-sign-in' | 'created' | 'boards'

export const ACCOUNT_FILTERS: { value: AccountFilter; name: string }[] = [
  { value: 'all', name: 'All accounts' },
  { value: 'admins', name: 'Administrators' },
  { value: 'disabled', name: 'Disabled' },
  { value: 'unconfirmed', name: 'Email not confirmed' },
  { value: 'never-signed-in', name: 'Never signed in' },
  { value: 'signed-in-now', name: 'Signed in now' },
  { value: 'password', name: 'Sign in with a password' },
  { value: 'passkey', name: 'Sign in with a passkey' },
  { value: 'oidc', name: 'Sign in through single sign-on' },
]

export const ACCOUNT_ORDERS: { value: AccountOrder; name: string }[] = [
  { value: 'name', name: 'Name' },
  { value: 'last-sign-in', name: 'Last sign-in, newest first' },
  { value: 'created', name: 'Created, newest first' },
  { value: 'boards', name: 'Boards, most first' },
]

function matches(row: AccountRow, filter: AccountFilter): boolean {
  switch (filter) {
    case 'all':
      return true
    case 'admins':
      return row.admin
    case 'disabled':
      return row.disabled
    case 'unconfirmed':
      return !row.emailConfirmed
    case 'never-signed-in':
      return row.lastSignInAt === null
    case 'signed-in-now':
      return (row.sessions ?? 0) > 0
    case 'password':
      return row.hasPassword
    case 'passkey':
      return row.passkeys > 0
    case 'oidc':
      return row.oidcConnected
  }
}

const byName = (a: AccountRow, b: AccountRow) =>
  a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }) ||
  a.email.localeCompare(b.email)

/** Newest first; what has no time comes last. */
const newest = (a: string | null, b: string | null) =>
  a === b ? 0 : a === null ? 1 : b === null ? -1 : b.localeCompare(a)

/**
 * The accounts that match the search (in the name or the email address, case
 * ignored) and the filter, in the chosen order.
 */
export function findAccounts(
  rows: readonly AccountRow[],
  query: string,
  filter: AccountFilter,
  order: AccountOrder,
): AccountRow[] {
  const needle = query.trim().toLocaleLowerCase()
  const found = rows.filter(
    (row) =>
      matches(row, filter) &&
      (needle === '' ||
        row.name.toLocaleLowerCase().includes(needle) ||
        row.email.toLocaleLowerCase().includes(needle)),
  )
  const compare: Record<
    AccountOrder,
    (a: AccountRow, b: AccountRow) => number
  > = {
    name: byName,
    'last-sign-in': (a, b) =>
      newest(a.lastSignInAt, b.lastSignInAt) || byName(a, b),
    created: (a, b) => newest(a.createdAt, b.createdAt) || byName(a, b),
    boards: (a, b) => b.ownedBoards - a.ownedBoards || byName(a, b),
  }
  return found.sort(compare[order])
}
