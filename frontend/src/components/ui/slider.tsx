import * as React from 'react'
import { Slider as SliderPrimitive } from 'radix-ui'

import { cn } from '@/lib/utils'

/** A slider with one thumb. Its name, description and spoken value go on the thumb, which is what takes the focus. */
function Slider({
  className,
  'aria-label': label,
  'aria-valuetext': valueText,
  'aria-describedby': describedBy,
  ...props
}: React.ComponentProps<typeof SliderPrimitive.Root> & {
  'aria-valuetext'?: string
}) {
  return (
    <SliderPrimitive.Root
      data-slot="slider"
      className={cn(
        'relative flex h-6 w-full touch-none items-center select-none data-[disabled]:opacity-50',
        className,
      )}
      {...props}
    >
      <SliderPrimitive.Track className="relative h-1.5 grow overflow-hidden rounded-full bg-foreground/15">
        <SliderPrimitive.Range className="absolute h-full bg-primary" />
      </SliderPrimitive.Track>
      <SliderPrimitive.Thumb
        aria-label={label}
        aria-valuetext={valueText}
        aria-describedby={describedBy}
        className="block size-5 rounded-full border-2 border-primary bg-white shadow-sm transition-[box-shadow] outline-none hover:ring-4 hover:ring-ring/30 focus-ring data-[disabled]:pointer-events-none"
      />
    </SliderPrimitive.Root>
  )
}

export { Slider }
