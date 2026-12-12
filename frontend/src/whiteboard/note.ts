/**
 * The outline of a sticky note's paper: a rounded rectangle whose bottom-right
 * corner is folded over onto the note. Only drawing reads from here; what a
 * note holds and where it can be hit stay its full rectangle.
 */

/** The rounding of a note's corners, in board units. */
export const NOTE_RADIUS = 5
/** The smallest and largest folded corner, in board units. */
export const MIN_FOLD = 8
export const MAX_FOLD = 24
/** How much of the note's shorter side the folded corner takes. */
const FOLD_SHARE = 0.12

/** How far the folded corner reaches along each edge, for a note `w` wide and `h` high. */
export function foldSize(w: number, h: number): number {
  const shorter = Math.min(w, h)
  const size = Math.min(
    MAX_FOLD,
    Math.max(MIN_FOLD, Math.round(shorter * FOLD_SHARE)),
  )
  // A tiny note keeps room for its rounded corners.
  return Math.max(0, Math.min(size, shorter / 2))
}

/** The paper of a note as an SVG path: rounded corners, the bottom-right one cut off on the diagonal. */
export function notePaper(
  x: number,
  y: number,
  w: number,
  h: number,
  fold: number,
): string {
  const r = Math.min(NOTE_RADIUS, w / 2, h / 2)
  const right = x + w
  const bottom = y + h
  return [
    `M${x + r} ${y}`,
    `H${right - r}`,
    `A${r} ${r} 0 0 1 ${right} ${y + r}`,
    `V${bottom - fold}`,
    `L${right - fold} ${bottom}`,
    `H${x + r}`,
    `A${r} ${r} 0 0 1 ${x} ${bottom - r}`,
    `V${y + r}`,
    `A${r} ${r} 0 0 1 ${x + r} ${y}`,
    'Z',
  ].join(' ')
}

/**
 * The folded-over corner as an SVG path: a triangle whose long side is the
 * fold line. Its tip lies toward the note's middle; `reach` moves the tip
 * along the line through the middle of the fold: 1 is a flat fold, less is a
 * corner that stands up off the paper, more is a shadow that reaches further.
 */
export function noteFlap(
  x: number,
  y: number,
  w: number,
  h: number,
  fold: number,
  reach = 1,
): string {
  const right = x + w
  const bottom = y + h
  const tip = (fold / 2) * reach
  const middle = { x: right - fold / 2, y: bottom - fold / 2 }
  const round = (value: number) => Math.round(value * 100) / 100
  return `M${right - fold} ${bottom} L${round(middle.x - tip)} ${round(middle.y - tip)} L${right} ${bottom - fold} Z`
}
