/** Choosing the square part of a picture that becomes the profile picture. */

/** The side of the square in which the section is chosen, in CSS pixels. */
export const FRAME = 256

/** The side of the picture that is sent, in pixels: sharp on screens with twice the pixels. */
export const OUTPUT = 512

export const MAX_ZOOM = 4

/** Where the picture lies in the frame: its top-left corner and its scale. */
export type Crop = { x: number; y: number; zoom: number }

/** The scale at which the picture just covers the frame. */
export function coverScale(width: number, height: number): number {
  return FRAME / Math.min(width, height)
}

/** Keeps the picture covering the whole frame, so that no empty corner is cropped. */
export function clamp(crop: Crop, width: number, height: number): Crop {
  const zoom = Math.min(MAX_ZOOM, Math.max(1, crop.zoom))
  const scale = coverScale(width, height) * zoom
  return {
    zoom,
    x: Math.min(0, Math.max(FRAME - width * scale, crop.x)),
    y: Math.min(0, Math.max(FRAME - height * scale, crop.y)),
  }
}

/** The picture in the middle of the frame, just covering it. */
export function centred(width: number, height: number): Crop {
  const scale = coverScale(width, height)
  return {
    zoom: 1,
    x: (FRAME - width * scale) / 2 + 0,
    y: (FRAME - height * scale) / 2 + 0,
  }
}

/** Zooms around the middle of the frame, so that what is in the middle stays there. */
export function zoomed(
  crop: Crop,
  zoom: number,
  width: number,
  height: number,
): Crop {
  const next = Math.min(MAX_ZOOM, Math.max(1, zoom))
  const factor = next / crop.zoom
  const middle = FRAME / 2
  return clamp(
    {
      zoom: next,
      x: middle - (middle - crop.x) * factor,
      y: middle - (middle - crop.y) * factor,
    },
    width,
    height,
  )
}

/** The part of the original picture that the frame shows, in its own pixels. */
export function sourceOf(crop: Crop, width: number, height: number) {
  const scale = coverScale(width, height) * crop.zoom
  return {
    // Plus zero, so that the top-left corner is 0 and not -0.
    x: -crop.x / scale + 0,
    y: -crop.y / scale + 0,
    side: FRAME / scale,
  }
}
