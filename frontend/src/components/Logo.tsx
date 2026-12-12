import { cn } from '@/lib/utils'

/**
 * How the mark is drawn: in the accent colour with a lighter upper note, in one
 * solid colour (the text colour, for print, stamps and embossing), or in white for
 * dark and coloured backgrounds. `public/assets/logo/` has the same drawings as files.
 */
export type LogoVariant = 'colour' | 'mono' | 'inverse'

const MARK_COLOUR: Record<LogoVariant, string> = {
  colour: 'text-primary',
  mono: 'text-current',
  inverse: 'text-white',
}

/** The lighter upper note: a single colour has no lighter shade. */
const UPPER_OPACITY: Record<LogoVariant, number | undefined> = {
  colour: 0.5,
  mono: undefined,
  inverse: 0.6,
}

/**
 * The Boardcraft mark: two stacked sticky notes that form the letter B.
 * By default it takes the accent colour; `public/favicon.svg` is the same drawing.
 */
export function LogoMark({
  variant = 'colour',
  className,
}: {
  variant?: LogoVariant
  className?: string
}) {
  return (
    <svg
      data-slot="logo-mark"
      data-variant={variant}
      viewBox="0 0 48 48"
      fill="currentColor"
      aria-hidden="true"
      className={cn('size-8 shrink-0', MARK_COLOUR[variant], className)}
    >
      <path
        d="M14 6h10a8.5 8.5 0 0 1 0 17H14a4 4 0 0 1-4-4v-9a4 4 0 0 1 4-4z"
        fillOpacity={UPPER_OPACITY[variant]}
      />
      <path d="M14 25h15a8.5 8.5 0 0 1 0 17H14a4 4 0 0 1-4-4v-9a4 4 0 0 1 4-4z" />
    </svg>
  )
}

/** The mark, followed by the name unless `markOnly` is set. */
export function Logo({
  markOnly = false,
  variant = 'colour',
  className,
}: {
  markOnly?: boolean
  variant?: LogoVariant
  className?: string
}) {
  return (
    <span
      data-slot="logo"
      className={cn('inline-flex items-center gap-2.5', className)}
    >
      <LogoMark variant={variant} />
      {markOnly ? (
        <span className="sr-only">Boardcraft</span>
      ) : (
        <span
          className={cn(
            'text-lg font-bold tracking-tight',
            variant === 'colour' && 'text-foreground',
            variant === 'inverse' && 'text-white',
          )}
        >
          Boardcraft
        </span>
      )}
    </span>
  )
}
