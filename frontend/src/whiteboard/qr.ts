import { encode } from 'uqr'

/**
 * A QR code as one SVG path of unit squares, with the quiet zone of four
 * modules around it that readers need. `size` counts the modules, quiet zone
 * included, so that the path fills a viewBox of `0 0 size size`.
 */
export function qrPath(text: string): { path: string; size: number } {
  const { data, size } = encode(text, { ecc: 'M', border: 4 })
  const parts: string[] = []
  for (let y = 0; y < size; y++) {
    let x = 0
    while (x < size) {
      if (!data[y][x]) {
        x++
        continue
      }
      // Dark modules next to each other in a row become one rectangle.
      const start = x
      while (x < size && data[y][x]) {
        x++
      }
      parts.push(`M${start} ${y}h${x - start}v1h${start - x}z`)
    }
  }
  return { path: parts.join(''), size }
}
