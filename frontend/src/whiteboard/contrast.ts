/**
 * How colours compare: the contrast of text on a background, as WCAG measures
 * it, and how far apart two colours look. Colours are `#rrggbb`.
 */

export type Rgb = readonly [number, number, number]

export function rgbOf(hex: string): Rgb {
  return [1, 3, 5].map((start) =>
    Number.parseInt(hex.slice(start, start + 2), 16),
  ) as unknown as Rgb
}

function linear(channel: number): number {
  const value = channel / 255
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
}

/** The relative luminance, from 0 for black to 1 for white. */
export function luminance(color: Rgb): number {
  const [r, g, b] = color.map(linear)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** The contrast ratio of two colours, from 1 to 21. */
export function contrast(a: Rgb, b: Rgb): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (light + 0.05) / (dark + 0.05)
}

/** The colour laid over white at an opacity from 0 to 1. */
export function overWhite(color: Rgb, opacity: number): Rgb {
  return color.map(
    (channel) => opacity * channel + (1 - opacity) * 255,
  ) as unknown as Rgb
}

function oklab(color: Rgb): Rgb {
  const [r, g, b] = color.map(linear)
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ]
}

/** How far apart two colours look: the distance in OKLab, where 0.02 is about the least anyone notices. */
export function colorDistance(a: Rgb, b: Rgb): number {
  const [la, aa, ba] = oklab(a)
  const [lb, ab, bb] = oklab(b)
  return Math.hypot(la - lb, aa - ab, ba - bb)
}

function hexOf(color: Rgb): string {
  return `#${color.map((channel) => Math.round(channel).toString(16).padStart(2, '0')).join('')}`
}

/**
 * The colour, mixed towards `toward` in small steps until it stands out from
 * `against` by at least `minimum`. A colour that does already comes back as it is.
 */
export function standingOut(
  color: string,
  against: string,
  minimum: number,
  toward = '#111827',
): string {
  const from = rgbOf(color)
  const to = rgbOf(toward)
  const behind = rgbOf(against)
  for (let share = 0; share <= 1; share += 0.05) {
    const mixed = from.map(
      (channel, index) => channel + (to[index] - channel) * share,
    ) as unknown as Rgb
    if (contrast(mixed, behind) >= minimum) {
      return share === 0 ? color : hexOf(mixed)
    }
  }
  return toward
}
