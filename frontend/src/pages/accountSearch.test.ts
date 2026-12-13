import { describe, expect, it } from 'vitest'

import type { AccountRow } from '@/lib/api'

import { findAccounts } from './accountSearch'

function row(name: string, changes: Partial<AccountRow> = {}): AccountRow {
  return {
    id: name,
    email: `${name.toLowerCase()}@example.com`,
    name,
    admin: false,
    disabled: false,
    hasPassword: true,
    passkeys: 0,
    oidcConnected: false,
    emailConfirmed: true,
    ownedBoards: 0,
    createdAt: '2026-12-01T10:00:00Z',
    lastSignInAt: '2026-12-10T10:00:00Z',
    sessions: 0,
    ...changes,
  }
}

const rows = [
  row('Grace', { admin: true, ownedBoards: 3, sessions: 2 }),
  row('ada', { passkeys: 1, hasPassword: false, lastSignInAt: null }),
  row('Linus', {
    disabled: true,
    emailConfirmed: false,
    createdAt: '2026-12-11T10:00:00Z',
    lastSignInAt: '2026-12-11T12:00:00Z',
  }),
]
const names = (found: AccountRow[]) => found.map((found) => found.name)

describe('finding accounts', () => {
  it('searches the name and the email address, case ignored', () => {
    expect(names(findAccounts(rows, 'GRA', 'all', 'name'))).toEqual(['Grace'])
    expect(names(findAccounts(rows, 'linus@', 'all', 'name'))).toEqual([
      'Linus',
    ])
    expect(names(findAccounts(rows, '  ', 'all', 'name'))).toEqual([
      'ada',
      'Grace',
      'Linus',
    ])
  })

  it('filters', () => {
    expect(names(findAccounts(rows, '', 'admins', 'name'))).toEqual(['Grace'])
    expect(names(findAccounts(rows, '', 'disabled', 'name'))).toEqual(['Linus'])
    expect(names(findAccounts(rows, '', 'unconfirmed', 'name'))).toEqual([
      'Linus',
    ])
    expect(names(findAccounts(rows, '', 'never-signed-in', 'name'))).toEqual([
      'ada',
    ])
    expect(names(findAccounts(rows, '', 'signed-in-now', 'name'))).toEqual([
      'Grace',
    ])
    expect(names(findAccounts(rows, '', 'passkey', 'name'))).toEqual(['ada'])
    expect(names(findAccounts(rows, '', 'password', 'name'))).toEqual([
      'Grace',
      'Linus',
    ])
  })

  it('sorts, with what has no time last', () => {
    expect(names(findAccounts(rows, '', 'all', 'last-sign-in'))).toEqual([
      'Linus',
      'Grace',
      'ada',
    ])
    expect(names(findAccounts(rows, '', 'all', 'created'))).toEqual([
      'Linus',
      'ada',
      'Grace',
    ])
    expect(names(findAccounts(rows, '', 'all', 'boards'))).toEqual([
      'Grace',
      'ada',
      'Linus',
    ])
  })
})
