import type { Messages } from '@/i18n'
import type { AccountRow } from '@/lib/api'

/** The ways an account can sign in, as words. */
export function signInWays(
  t: Messages,
  row: AccountRow,
  providerName?: string,
): string[] {
  const ways: string[] = []
  if (row.hasPassword) {
    ways.push(t.auth.password)
  }
  if (row.passkeys > 0) {
    ways.push(t.admin.accounts.passkeys(row.passkeys))
  }
  if (row.oidcConnected) {
    ways.push(providerName ?? t.admin.accounts.provider)
  }
  return ways
}
