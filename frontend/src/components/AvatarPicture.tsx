import { useState } from 'react'

/**
 * A profile picture over the initials of an avatar, which stay below it: they
 * show while it loads and wherever it cannot be loaded. The avatar must be
 * positioned and round; the picture is decoration, the name is said elsewhere.
 */
export function AvatarPicture({ src }: { src: string | null | undefined }) {
  const [failed, setFailed] = useState<string | null>(null)
  if (!src || failed === src) {
    return null
  }
  return (
    <img
      src={src}
      alt=""
      aria-hidden="true"
      data-slot="avatar-picture"
      draggable={false}
      className="pointer-events-none absolute inset-0 size-full rounded-full object-cover"
      onError={() => setFailed(src)}
    />
  )
}
