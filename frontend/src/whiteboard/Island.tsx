import type { ComponentProps } from 'react'

import { Button } from '@/components/ui/button'
import { Icon } from '@/components/Icon'
import { cn } from '@/lib/utils'

/**
 * A floating surface on the board screen. It takes the denser value of the
 * glass look, because anything may lie beneath it on a board.
 */
export function Island({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-island=""
      className={cn(
        'surface surface-raised pointer-events-auto absolute z-10 flex items-center gap-0.5 p-1',
        className,
      )}
      {...props}
    />
  )
}

/** A button that shows only an icon. Its name is read out and shown on hover, with its key if it has one. */
export function IconButton({
  icon,
  name,
  shortcut,
  pressed,
  className,
  ...props
}: Omit<ComponentProps<typeof Button>, 'children'> & {
  icon: string
  name: string
  shortcut?: string
  pressed?: boolean
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label={name}
      aria-pressed={pressed}
      aria-keyshortcuts={shortcut}
      title={shortcut ? `${name} (${shortcut})` : name}
      className={cn(
        'aria-pressed:bg-primary aria-pressed:text-primary-foreground aria-pressed:hover:bg-primary/90',
        className,
      )}
      {...props}
    >
      <Icon path={icon} className="size-5" />
    </Button>
  )
}

export function IslandDivider({
  vertical = false,
  span = false,
  className,
}: {
  vertical?: boolean
  /** Spans both rows or columns of a toolbar folded in two. */
  span?: boolean
  className?: string
}) {
  return (
    <span
      aria-hidden="true"
      data-span={span ? '' : undefined}
      className={cn(
        className,
        'shrink-0 bg-border',
        vertical
          ? 'mx-1.5 my-1 h-px self-stretch'
          : 'mx-1 my-1.5 w-px self-stretch',
      )}
    />
  )
}
