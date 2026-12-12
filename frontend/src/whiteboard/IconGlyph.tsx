import { cn } from '@/lib/utils'

import { iconUrl } from './icons'
import { ICON_COLORS, type ShapeColor } from './model'

/** An icon of the set in a colour, drawn by the browser from its file. */
export function IconGlyph({
  name,
  color,
  className,
}: {
  name: string
  color: ShapeColor
  className?: string
}) {
  const mask = `url("${iconUrl(name)}") center / contain no-repeat`
  return (
    <span
      aria-hidden="true"
      data-slot="icon-glyph"
      className={cn('block', className)}
      style={{
        backgroundColor: ICON_COLORS[color],
        mask,
        WebkitMask: mask,
      }}
    />
  )
}
