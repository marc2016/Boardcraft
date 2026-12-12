/** The form new lines are drawn in, which the person chooses last and the device remembers. */

import type { LineRoute } from './model'

const ROUTES: readonly LineRoute[] = ['straight', 'elbow']
export const LINE_ROUTE_KEY = 'boardcraft.board.line-route'

export function readLineRoute(): LineRoute {
  try {
    const stored = localStorage.getItem(LINE_ROUTE_KEY)
    if (ROUTES.includes(stored as LineRoute)) {
      return stored as LineRoute
    }
  } catch {
    // Without storage new lines start straight every time.
  }
  return 'straight'
}

export function storeLineRoute(route: LineRoute) {
  try {
    localStorage.setItem(LINE_ROUTE_KEY, route)
  } catch {
    // The choice then holds until the page is closed.
  }
}
