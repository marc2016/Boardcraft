/**
 * Laying out text by hand: elements are drawn as SVG `<text>` lines, which do
 * not wrap by themselves. Widths are measured with a 2D canvas; where there is
 * none (in unit tests) every character counts as a little more than half the
 * font size, which is close enough to test the wrapping itself.
 */

export const FONT_FAMILY =
  "'Inter Variable', ui-sans-serif, system-ui, sans-serif"
export const LINE_HEIGHT = 1.3

/** A typeface in one weight and style, as text is measured and drawn in it. */
export interface Face {
  /** The CSS font family, with its fallbacks. */
  family: string
  weight: number
  italic: boolean
}

/** The app's typeface, upright and regular: what all text but formatted shape text is set in. */
export const PLAIN_FACE: Face = {
  family: FONT_FAMILY,
  weight: 400,
  italic: false,
}

/** The face as the CSS `font` shorthand, at a size in pixels. */
export function cssFont(face: Face, fontSize: number): string {
  return `${face.italic ? 'italic ' : ''}${face.weight} ${fontSize}px ${face.family}`
}

let context: CanvasRenderingContext2D | null | undefined
const widths = new Map<string, number>()

function measure(text: string, fontSize: number, face: Face): number {
  const key =
    face === PLAIN_FACE
      ? `${fontSize}|${text}`
      : `${cssFont(face, fontSize)}|${text}`
  const known = widths.get(key)
  if (known !== undefined) {
    return known
  }
  if (context === undefined) {
    try {
      context = document.createElement('canvas').getContext('2d') ?? null
    } catch {
      context = null
    }
  }
  let width: number
  if (context) {
    context.font = cssFont(face, fontSize)
    width = context.measureText(text).width
  } else {
    width = text.length * fontSize * 0.55
  }
  if (widths.size > 20_000) {
    widths.clear()
  }
  widths.set(key, width)
  return width
}

/** Forgets measured widths, which were taken with a fallback typeface if the app's was not loaded yet. */
export function forgetMeasurements() {
  widths.clear()
}

/**
 * Breaks text into lines no wider than `width`: at the line breaks it contains,
 * between words, and inside a word only when the word alone is too wide.
 */
export function wrapText(
  text: string,
  width: number,
  fontSize: number,
  face: Face = PLAIN_FACE,
): string[] {
  const lines: string[] = []
  for (const paragraph of text.split('\n')) {
    let line = ''
    for (const word of paragraph.split(/(\s+)/)) {
      if (word === '') {
        continue
      }
      if (measure(line + word, fontSize, face) <= width) {
        line += word
        continue
      }
      if (/^\s+$/.test(word)) {
        // The space at which a line breaks belongs to neither line.
        lines.push(line)
        line = ''
        continue
      }
      if (line.trim() !== '') {
        lines.push(line.trimEnd())
        line = ''
      }
      // A word wider than the line is cut where it stops fitting.
      let rest = word
      while (rest !== '' && measure(rest, fontSize, face) > width) {
        let fits = 1
        while (
          fits < rest.length &&
          measure(rest.slice(0, fits + 1), fontSize, face) <= width
        ) {
          fits++
        }
        lines.push(rest.slice(0, fits))
        rest = rest.slice(fits)
      }
      line = rest
    }
    lines.push(line.trimEnd())
  }
  return lines
}

export function textWidth(
  text: string,
  fontSize: number,
  face: Face = PLAIN_FACE,
): number {
  return measure(text, fontSize, face)
}

/** The height of a number of lines. */
export function linesHeight(count: number, fontSize: number): number {
  return Math.max(1, count) * fontSize * LINE_HEIGHT
}
