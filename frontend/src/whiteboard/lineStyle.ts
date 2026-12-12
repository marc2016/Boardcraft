/** How new lines look: their heads, style, width and form, which the person chooses last and the device remembers. */

import {
  HEAD_KINDS,
  LINE_DASHES,
  LINE_ROUTES,
  LINE_WIDTHS,
  type HeadKind,
  type LineDash,
  type LineRoute,
  type LineWidth,
} from './model'

export interface LineStyle {
  start: HeadKind | 'none'
  end: HeadKind | 'none'
  dash: LineDash
  width: LineWidth
  route: LineRoute
}

export const LINE_STYLE_KEY = 'boardcraft.board.line'
/** Where the form alone was kept before lines had a style. */
export const LINE_ROUTE_KEY = 'boardcraft.board.line-route'

export const BEFORE_ANY_CHOICE: LineStyle = {
  start: 'none',
  end: 'arrow',
  dash: 'solid',
  width: 'medium',
  route: 'straight',
}

function oneOf<T extends string>(
  value: unknown,
  known: readonly T[],
  otherwise: T,
): T {
  return typeof value === 'string' && known.includes(value as T)
    ? (value as T)
    : otherwise
}

const HEADS: readonly (HeadKind | 'none')[] = ['none', ...HEAD_KINDS]
const WIDTHS = Object.keys(LINE_WIDTHS) as LineWidth[]

export function readLineStyle(): LineStyle {
  try {
    const stored: unknown = JSON.parse(
      localStorage.getItem(LINE_STYLE_KEY) ?? 'null',
    )
    if (typeof stored === 'object' && stored !== null) {
      const { start, end, dash, width, route } = stored as Record<
        string,
        unknown
      >
      return {
        start: oneOf(start, HEADS, BEFORE_ANY_CHOICE.start),
        end: oneOf(end, HEADS, BEFORE_ANY_CHOICE.end),
        dash: oneOf(dash, LINE_DASHES, BEFORE_ANY_CHOICE.dash),
        width: oneOf(width, WIDTHS, BEFORE_ANY_CHOICE.width),
        route: oneOf(route, LINE_ROUTES, BEFORE_ANY_CHOICE.route),
      }
    }
    // The form chosen before lines had a style still holds.
    return {
      ...BEFORE_ANY_CHOICE,
      route: oneOf(
        localStorage.getItem(LINE_ROUTE_KEY),
        LINE_ROUTES,
        BEFORE_ANY_CHOICE.route,
      ),
    }
  } catch {
    // Without storage, or with something broken in it, new lines look as they always did.
  }
  return { ...BEFORE_ANY_CHOICE }
}

export function storeLineStyle(style: LineStyle) {
  try {
    localStorage.setItem(LINE_STYLE_KEY, JSON.stringify(style))
  } catch {
    // The choice then holds until the page is closed.
  }
}
