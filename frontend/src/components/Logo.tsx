import { cn } from '@/lib/utils'

/**
 * The Boardcraft mark: two stacked sticky notes that form the letter B.
 * It takes the accent colour; `public/favicon.svg` is the same drawing.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      data-slot="logo-mark"
      viewBox="0 0 48 48"
      fill="currentColor"
      aria-hidden="true"
      className={cn('size-8 shrink-0 text-primary', className)}
    >
      <path
        d="M14 6h10a8.5 8.5 0 0 1 0 17H14a4 4 0 0 1-4-4v-9a4 4 0 0 1 4-4z"
        fillOpacity="0.5"
      />
      <path d="M14 25h15a8.5 8.5 0 0 1 0 17H14a4 4 0 0 1-4-4v-9a4 4 0 0 1 4-4z" />
    </svg>
  )
}

/** The mark, followed by the name unless `markOnly` is set. */
export function Logo({
  markOnly = false,
  className,
}: {
  markOnly?: boolean
  className?: string
}) {
  return (
    <span
      data-slot="logo"
      className={cn('inline-flex items-center gap-2.5', className)}
    >
      <LogoMark />
      {markOnly ? (
        <span className="sr-only">Boardcraft</span>
      ) : (
        <span className="text-lg font-bold tracking-tight text-foreground">
          Boardcraft
        </span>
      )}
    </span>
  )
}
