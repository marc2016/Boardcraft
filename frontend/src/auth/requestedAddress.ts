import { useLocation, type Location } from 'react-router'

/** What the guard hands to the sign-in page when it leads somebody there. */
export type FromState = {
  from?: Pick<Location, 'pathname' | 'search' | 'hash'>
}

/** The address a person wanted before being led to the sign-in page. */
export function useRequestedAddress(): string {
  const location = useLocation()
  const from = (location.state as FromState | null)?.from
  return from ? `${from.pathname}${from.search}${from.hash}` : '/'
}
