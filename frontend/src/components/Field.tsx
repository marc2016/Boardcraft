import { useId, type ComponentProps, type ReactNode } from 'react'

import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

/** A labelled input, with an optional hint that is read out together with it. */
export function Field({
  label,
  hint,
  aside,
  ...input
}: ComponentProps<typeof Input> & {
  label: string
  hint?: ReactNode
  /** Shown beside the label, for example a link. */
  aside?: ReactNode
}) {
  const id = useId()
  const hintId = `${id}-hint`

  return (
    <div className="grid gap-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <Label htmlFor={id}>{label}</Label>
        {aside}
      </div>
      <Input id={id} aria-describedby={hint ? hintId : undefined} {...input} />
      {hint && (
        <p id={hintId} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  )
}
