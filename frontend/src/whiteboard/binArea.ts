/** Where the bin is, and what lies on it. */

/** How large the bin is drawn, in pixels of the screen. */
export const BIN_SIZE = 64
/** How far the bin keeps from the edges of the window and from islands. */
export const BIN_MARGIN = 12
/** A finger covers more than it hits: the bin takes a little more room for it. */
export const BIN_FINGER_REACH = 12

export function overlaps(a: DOMRect, b: DOMRect): boolean {
  return (
    a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
  )
}

/**
 * Whether a point of the window lies on the bin, with some room around it for
 * a finger.
 */
export function onBin(
  bin: HTMLElement | null,
  clientX: number,
  clientY: number,
  reach = 0,
): boolean {
  if (bin === null) {
    return false
  }
  const box = bin.getBoundingClientRect()
  return (
    clientX >= box.left - reach &&
    clientX <= box.right + reach &&
    clientY >= box.top - reach &&
    clientY <= box.bottom + reach
  )
}
