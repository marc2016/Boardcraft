import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import {
  mdiAlertCircleOutline,
  mdiCheckCircleOutline,
  mdiInformationOutline,
} from '@mdi/js'

import { Icon } from '@/components/Icon'
import { cn } from '@/lib/utils'

const alertVariants = cva(
  'flex items-start gap-2.5 rounded-md border px-3 py-2.5 text-sm [&>svg]:mt-0.5',
  {
    variants: {
      variant: {
        info: 'border-border bg-muted/60 [&>svg]:text-muted-foreground',
        success: 'border-green-700/25 bg-green-700/8 [&>svg]:text-green-700',
        destructive:
          'border-destructive/30 bg-destructive/8 [&>svg]:text-destructive',
      },
    },
    defaultVariants: { variant: 'info' },
  },
)

const ICONS = {
  info: mdiInformationOutline,
  success: mdiCheckCircleOutline,
  destructive: mdiAlertCircleOutline,
}

/**
 * A message inside a page. An error is announced at once (`role="alert"`),
 * everything else politely (`role="status"`).
 */
function Alert({
  className,
  variant,
  children,
  ...props
}: React.ComponentProps<'div'> & VariantProps<typeof alertVariants>) {
  const kind = variant ?? 'info'
  return (
    <div
      data-slot="alert"
      role={kind === 'destructive' ? 'alert' : 'status'}
      className={cn(alertVariants({ variant }), className)}
      {...props}
    >
      <Icon path={ICONS[kind]} />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  )
}

export { Alert }
