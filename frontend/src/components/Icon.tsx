import type { ComponentProps } from 'react'

import { cn } from '@/lib/utils'

type IconProps = Omit<ComponentProps<'svg'>, 'path' | 'children'> & {
  /** An icon path from `@mdi/js`, for example `mdiCogOutline`. */
  path: string
  /** Names the icon for assistive technology. Without it the icon is decorative. */
  label?: string
}

/**
 * Renders a Material Design Icon. Boardcraft uses this icon set only; see
 * "Design conventions" in the README.
 */
export function Icon({ path, label, className, ...props }: IconProps) {
  return (
    <svg
      data-slot="icon"
      viewBox="0 0 24 24"
      fill="currentColor"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn('size-4 shrink-0', className)}
      {...props}
    >
      <path d={path} />
    </svg>
  )
}
