import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { mdiAlertCircleOutline, mdiLoading } from '@mdi/js'

import { Icon } from '@/components/Icon'
import { Button } from '@/components/ui/button'
import {
  fetchSession,
  onSignedOut,
  signOut as requestSignOut,
  type Account,
  type Session,
} from '@/lib/api'

import { AuthContext, type Auth } from './AuthContext'
import { AuthFrame } from './AuthFrame'

type State =
  | { status: 'loading' }
  | { status: 'unreachable' }
  | {
      status: 'ready'
      session: Session
      offerPasskey: boolean
      leftDeliberately: boolean
      /** Set after the own account was deleted: the sign-in page says so. */
      accountDeleted?: boolean
    }

/**
 * Finds out who is signed in before any page is shown, and keeps that knowledge
 * for the pages below it.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    fetchSession(controller.signal)
      .then((session) =>
        setState({
          status: 'ready',
          session,
          offerPasskey: false,
          leftDeliberately: false,
        }),
      )
      .catch(() => {
        if (!controller.signal.aborted) {
          setState({ status: 'unreachable' })
        }
      })
    return () => controller.abort()
  }, [attempt])

  const setAccount = useCallback(
    (
      account: Account | null,
      flags: {
        offerPasskey?: boolean
        leftDeliberately?: boolean
        accountDeleted?: boolean
      } = {},
    ) => {
      setState((current) =>
        current.status === 'ready'
          ? {
              status: 'ready',
              session: { ...current.session, account },
              offerPasskey: flags.offerPasskey ?? false,
              leftDeliberately: flags.leftDeliberately ?? false,
              accountDeleted: flags.accountDeleted ?? false,
            }
          : current,
      )
    },
    [],
  )

  // A session that ended elsewhere shows itself as a refused request.
  useEffect(() => {
    onSignedOut(() => setAccount(null))
    return () => onSignedOut(undefined)
  }, [setAccount])

  const refresh = useCallback(async () => {
    const session = await fetchSession()
    setState((current) =>
      current.status === 'ready'
        ? { ...current, session }
        : {
            status: 'ready',
            session,
            offerPasskey: false,
            leftDeliberately: false,
          },
    )
    return session
  }, [])

  const auth = useMemo<Auth | null>(() => {
    if (state.status !== 'ready') {
      return null
    }
    return {
      ...state.session,
      offerPasskey: state.offerPasskey,
      leftDeliberately: state.leftDeliberately,
      accountDeleted: state.accountDeleted ?? false,
      refresh,
      signedIn: (account, options) =>
        setAccount(account, { offerPasskey: options?.offerPasskey }),
      updateAccount: (account) =>
        setState((current) =>
          current.status === 'ready'
            ? { ...current, session: { ...current.session, account } }
            : current,
        ),
      passkeyOffered: () =>
        setState((current) =>
          current.status === 'ready'
            ? { ...current, offerPasskey: false }
            : current,
        ),
      accountGone: () =>
        setAccount(null, { leftDeliberately: true, accountDeleted: true }),
      signOut: async () => {
        await requestSignOut()
        setAccount(null, { leftDeliberately: true })
      },
    }
  }, [state, refresh, setAccount])

  if (state.status === 'loading') {
    return (
      <div className="flex min-h-svh items-center justify-center">
        <p
          role="status"
          className="flex items-center gap-2 text-sm text-muted-foreground"
        >
          <Icon path={mdiLoading} className="animate-spin" />
          Loading…
        </p>
      </div>
    )
  }

  if (!auth) {
    return (
      <AuthFrame>
        <div className="flex flex-col items-start gap-3">
          <p role="alert" className="flex items-center gap-2 text-sm">
            <Icon path={mdiAlertCircleOutline} className="text-destructive" />
            Server not reachable
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setState({ status: 'loading' })
              setAttempt((current) => current + 1)
            }}
          >
            Try again
          </Button>
        </div>
      </AuthFrame>
    )
  }

  return <AuthContext.Provider value={auth}>{children}</AuthContext.Provider>
}
