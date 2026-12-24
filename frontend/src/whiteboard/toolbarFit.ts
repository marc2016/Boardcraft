/**
 * How the toolbar fits the window: in one row (or column), folded in two, or
 * with the buttons that do not fit in its menu (#404).
 */

/** The space between two buttons. */
export const TOOLBAR_GAP = 2
/** The length a button takes in a full bar, its gap included. */
export const FULL_SLOT = 36 + TOOLBAR_GAP
/** The length a button takes in one row at the least, where the buttons give up some width. */
export const NARROW_SLOT = 28 + TOOLBAR_GAP

export type ToolbarFit = {
  /** Folded in two rows or columns. */
  double: boolean
  /** Whether the person's own choice was overruled, because one row does not fit. */
  forced: boolean
  /** The most buttons the bar shows, its menu included; Infinity for all of them. */
  room: number
}

/** The length of a bar with this many buttons in this many lines. */
export function barLength(
  buttons: number,
  lines: 1 | 2,
  extras: number,
): number {
  const slot = lines === 1 ? NARROW_SLOT : FULL_SLOT
  return extras + Math.ceil(buttons / lines) * slot - TOOLBAR_GAP
}

/**
 * The way the bar fits along the room it has.
 *
 * @param buttons the buttons in a line: the shown tools, and the menu button if there is one
 * @param extras the length of everything else, handle, dividers, switch and padding,
 *   in one row and folded in two; they are laid out a little differently in each
 * @param available the length the bar may take
 * @param foldable whether the bar can fold in two
 * @param chosenDouble whether the person folded it in two
 */
export function fitToolbar({
  buttons,
  extras,
  available,
  foldable,
  chosenDouble,
}: {
  buttons: number
  extras: { single: number; double: number }
  available: number
  foldable: boolean
  chosenDouble: boolean
}): ToolbarFit {
  const double = foldable && chosenDouble
  if (
    double
      ? barLength(buttons, 2, extras.double) <= available
      : barLength(buttons, 1, extras.single) <= available
  ) {
    return { double, forced: false, room: Infinity }
  }
  if (foldable && barLength(buttons, 2, extras.double) <= available) {
    return { double: true, forced: !double, room: Infinity }
  }
  // Not even folded in two: as many buttons as fit, the menu holds the rest.
  const lines = foldable ? 2 : 1
  const slot = lines === 1 ? NARROW_SLOT : FULL_SLOT
  const perLine = Math.floor(
    (available - (foldable ? extras.double : extras.single) + TOOLBAR_GAP) /
      slot,
  )
  return {
    double: foldable,
    forced: foldable && !double,
    room: Math.max(2, perLine * lines),
  }
}
