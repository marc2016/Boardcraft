import { mdiStar, mdiStarOutline } from '@mdi/js'

import { Icon } from '@/components/Icon'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { cn } from '@/lib/utils'
import { useT } from '@/i18n/LanguageContext'

const STARS = [1, 2, 3, 4, 5]

/** The average as five stars, filled up to the rounded value. Only for the eye. */
export function Stars({
  value,
  className,
}: {
  value: number | null
  className?: string
}) {
  const filled = value === null ? 0 : Math.round(value)
  return (
    <span aria-hidden="true" className={cn('inline-flex', className)}>
      {STARS.map((star) => (
        <Icon
          key={star}
          path={star <= filled ? mdiStar : mdiStarOutline}
          className={cn(
            'size-4',
            star <= filled ? 'text-amber-500' : 'text-muted-foreground',
          )}
        />
      ))}
    </span>
  )
}

/**
 * The person's own rating of a template: five stars as one radio group, so
 * that the arrow keys change it and the chosen value is announced. A button
 * takes the rating back.
 */
export function StarRating({
  name,
  value,
  disabled,
  onRate,
  onClear,
}: {
  /** The name of the template, for the label. */
  name: string
  value: number | null
  disabled?: boolean
  onRate: (stars: number) => void
  onClear: () => void
}) {
  const t = useT()
  return (
    <div className="flex items-center gap-2">
      <RadioGroup
        aria-label={t.templates.yourRating(name)}
        value={value === null ? '' : String(value)}
        onValueChange={(next) => onRate(Number(next))}
        disabled={disabled}
        className="flex"
      >
        {STARS.map((star) => (
          <RadioGroupItem
            key={star}
            value={String(star)}
            aria-label={t.templates.stars(star)}
            className="size-7 [--press-scale:0.9]"
          >
            <Icon
              path={value !== null && star <= value ? mdiStar : mdiStarOutline}
              className={cn(
                'size-5',
                value !== null && star <= value
                  ? 'text-amber-500'
                  : 'text-muted-foreground',
              )}
            />
          </RadioGroupItem>
        ))}
      </RadioGroup>
      {value !== null && (
        <button
          type="button"
          onClick={onClear}
          disabled={disabled}
          className="rounded-sm text-xs text-muted-foreground underline-offset-2 outline-none hover:text-foreground hover:underline focus-ring"
        >
          {t.templates.removeRating}
        </button>
      )}
    </div>
  )
}
