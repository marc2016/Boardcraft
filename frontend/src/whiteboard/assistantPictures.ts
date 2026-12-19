/**
 * Pictures a person attaches to a request to the assistant (#344): scaled in
 * the browser before they are sent, so that a phone photo of several megabytes
 * goes out as a few hundred kilobytes and without the data the camera wrote
 * into it, such as the place it was taken.
 */

/** How many pictures go with one request. */
export const MOST_PICTURES = 4

/** The longest side of a picture that is sent, in pixels. */
export const LONGEST_SIDE = 1568

/** The kinds of files the picker offers. */
export const PICTURE_TYPES = 'image/png,image/jpeg,image/webp,image/gif'

export interface AttachedPicture {
  id: string
  /** The picture as it is sent, in base64. */
  data: string
  /** The same as an address, for the preview. */
  url: string
}

/** The size a picture is sent in: its longest side at most `LONGEST_SIDE`, never enlarged. */
export function sentSize(
  width: number,
  height: number,
): { w: number; h: number } {
  const factor = Math.min(1, LONGEST_SIDE / Math.max(width, height, 1))
  return {
    w: Math.max(1, Math.round(width * factor)),
    h: Math.max(1, Math.round(height * factor)),
  }
}

/** Whether any pixel lets what is behind it through. */
export function hasTransparency(pixels: Uint8ClampedArray): boolean {
  for (let at = 3; at < pixels.length; at += 4) {
    if (pixels[at] < 255) {
      return true
    }
  }
  return false
}

/**
 * The picture as it is sent: scaled, as JPEG, or as PNG when it has
 * transparency. Null when the browser cannot read the file as a picture.
 */
export async function preparePicture(
  file: Blob,
): Promise<AttachedPicture | null> {
  if (!PICTURE_TYPES.split(',').includes(file.type)) {
    return null
  }
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    return null
  }
  try {
    const { w, h } = sentSize(bitmap.width, bitmap.height)
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const context = canvas.getContext('2d')
    if (context === null) {
      return null
    }
    context.drawImage(bitmap, 0, 0, w, h)
    const transparent =
      file.type !== 'image/jpeg' &&
      hasTransparency(context.getImageData(0, 0, w, h).data)
    const url = transparent
      ? canvas.toDataURL('image/png')
      : canvas.toDataURL('image/jpeg', 0.85)
    const comma = url.indexOf(',')
    if (comma === -1) {
      return null
    }
    return { id: crypto.randomUUID(), data: url.slice(comma + 1), url }
  } finally {
    bitmap.close()
  }
}

/** The picture files among what was pasted or dropped. */
export function pictureFiles(data: DataTransfer | null): File[] {
  return data === null
    ? []
    : [...data.files].filter((file) => file.type.startsWith('image/'))
}
