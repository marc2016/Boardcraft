import { createContext, useContext } from 'react'

import type { Account, Session } from '@/lib/api'

export type Auth = {
  /** The signed-in account, or `null`. */
  account: Account | null
  /** Whether new people may register. */
  registrationOpen: boolean
  /** The OIDC provider of this instance, if one is configured. */
  oidc: { name: string } | null
  /** Whether this instance can send email. */
  emailDelivery: boolean
  /** Whether images can be put on boards. */
  images: boolean
  /** Whether videos of YouTube and Vimeo can be put on boards and played. */
  videos?: boolean
  /** The largest video file editors may upload, in bytes; 0 or missing means no uploads. */
  videoUploadLimit?: number
  /** Whether boards can be imported from Miro. */
  miroImport?: boolean
  /** Set right after registering: the next page offers to set up a passkey. */
  offerPasskey: boolean
  /** Set after "Sign out": the sign-in page does not lead back to the page left. */
  leftDeliberately: boolean
  /** Set after the own account was deleted: the sign-in page says so. */
  accountDeleted: boolean
  /** Asks the server again who is signed in. */
  refresh: () => Promise<Session>
  /** Takes over the account the server has just signed in. */
  signedIn: (account: Account, options?: { offerPasskey?: boolean }) => void
  /** Takes over a changed account, for example after renaming. */
  updateAccount: (account: Account) => void
  /** The offer to set up a passkey has been answered. */
  passkeyOffered: () => void
  /** The own account was deleted: nobody is signed in any more. */
  accountGone: () => void
  /** Ends the session on the server and here. */
  signOut: () => Promise<void>
}

export const AuthContext = createContext<Auth | null>(null)

export function useAuth(): Auth {
  const auth = useContext(AuthContext)
  if (!auth) {
    throw new Error('useAuth needs an AuthProvider above it')
  }
  return auth
}

/** The signed-in account, for pages that are only shown to signed-in people. */
export function useAccount(): Account {
  const { account } = useAuth()
  if (!account) {
    throw new Error('useAccount needs a signed-in account')
  }
  return account
}
