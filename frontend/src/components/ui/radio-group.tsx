import * as React from 'react'
import { RadioGroup as RadioGroupPrimitive } from 'radix-ui'

import { cn } from '@/lib/utils'

const ARROW_KEYS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']
/** How long after an arrow key goes down the focus it moves still chooses, in milliseconds. */
const ARROW_CHOOSES_FOR = 250

/** When an arrow key last went down in the group. */
const ArrowKeyAt = React.createContext<React.RefObject<number> | null>(null)

/** Choices of which one holds: one stop for Tab, and the arrow keys move between them and choose. */
function RadioGroup({
  className,
  onKeyDown,
  ...props
}: React.ComponentProps<typeof RadioGroupPrimitive.Root>) {
  const arrowKeyAt = React.useRef(-Infinity)
  return (
    <ArrowKeyAt.Provider value={arrowKeyAt}>
      <RadioGroupPrimitive.Root
        data-slot="radio-group"
        className={cn('outline-none', className)}
        {...props}
        onKeyDown={(event) => {
          onKeyDown?.(event)
          if (ARROW_KEYS.includes(event.key)) {
            arrowKeyAt.current = performance.now()
          }
        }}
      />
    </ArrowKeyAt.Provider>
  )
}

/**
 * One choice, which shows what it stands for itself; the chosen one has
 * `data-state="checked"`. The focus is a dark outline with some room around
 * it, so that it can be told apart from however the chosen one is marked.
 */
function RadioGroupItem({
  className,
  onFocus,
  ...props
}: React.ComponentProps<typeof RadioGroupPrimitive.Item>) {
  const arrowKeyAt = React.useContext(ArrowKeyAt)
  return (
    <RadioGroupPrimitive.Item
      data-slot="radio-group-item"
      className={cn(
        'pressable inline-flex items-center justify-center rounded-md outline-none focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-foreground focus-visible:outline-solid disabled:pointer-events-none disabled:opacity-50',
        className,
      )}
      {...props}
      onFocus={(event) => {
        onFocus?.(event)
        // Radix moves the focus a moment after the arrow key and chooses only if the key is still
        // held then. A key let go at once, as some assistive technology sends it, chooses here.
        if (
          arrowKeyAt !== null &&
          performance.now() - arrowKeyAt.current < ARROW_CHOOSES_FOR &&
          event.currentTarget.dataset.state !== 'checked'
        ) {
          event.currentTarget.click()
        }
      }}
    />
  )
}

export { RadioGroup, RadioGroupItem }
