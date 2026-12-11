import { Navigate, Outlet, useLocation } from 'react-router'

import { useAuth } from './AuthContext'
import { useRequestedAddress, type FromState } from './requestedAddress'

/** Shows the pages below it to signed-in people; everybody else is led to the sign-in page. */
export function RequireAccount() {
  const { account, leftDeliberately } = useAuth()
  const location = useLocation()

  if (!account) {
    return (
      <Navigate
        to="/sign-in"
        replace
        state={
          leftDeliberately
            ? undefined
            : ({
                from: {
                  pathname: location.pathname,
                  search: location.search,
                  hash: location.hash,
                },
              } satisfies FromState)
        }
      />
    )
  }
  return <Outlet />
}

/**
 * Around the pages for signing in and registering: somebody who is signed in,
 * or has just become so, goes on to the page originally asked for.
 */
export function AnonymousOnly() {
  const { account, offerPasskey } = useAuth()
  const location = useLocation()
  const requested = useRequestedAddress()

  if (account) {
    return offerPasskey ? (
      <Navigate to="/passkey-setup" replace state={location.state} />
    ) : (
      <Navigate to={requested} replace />
    )
  }
  return <Outlet />
}
