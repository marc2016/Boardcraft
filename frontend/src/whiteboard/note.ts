/**
 * The outline of a sticky note's paper: a rectangle with rounded corners, as
 * the cards of the board have them. Only drawing reads from here; what a note
 * holds and where it can be hit stay its full rectangle.
 */

/** The rounding of a note's corners, in board units. */
export const NOTE_RADIUS = 10

/** How round the corners of a note `w` wide and `h` high are: a small note keeps them in proportion. */
export function noteRadius(w: number, h: number): number {
  return Math.max(0, Math.min(NOTE_RADIUS, w / 6, h / 6))
}

/** The paper of a note as an SVG path: a rectangle with rounded corners. */
export function notePaper(x: number, y: number, w: number, h: number): string {
  const r = noteRadius(w, h)
  const right = x + w
  const bottom = y + h
  return [
    `M${x + r} ${y}`,
    `H${right - r}`,
    `A${r} ${r} 0 0 1 ${right} ${y + r}`,
    `V${bottom - r}`,
    `A${r} ${r} 0 0 1 ${right - r} ${bottom}`,
    `H${x + r}`,
    `A${r} ${r} 0 0 1 ${x} ${bottom - r}`,
    `V${y + r}`,
    `A${r} ${r} 0 0 1 ${x + r} ${y}`,
    'Z',
  ].join(' ')
}
