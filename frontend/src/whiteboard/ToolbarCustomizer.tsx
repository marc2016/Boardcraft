import { useState } from 'react'
import { mdiChevronDown, mdiChevronUp } from '@mdi/js'

import { Icon } from '@/components/Icon'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import { Switch } from '@/components/ui/switch'
import { focusOnClose } from '@/lib/focus'

import {
  ALWAYS_SHOWN,
  arrange,
  isDefault,
  layoutOf,
  TOOLBAR_ENTRIES,
  type ToolbarEntry,
} from './toolbarLayout'
import { useToolbarLayout } from './useToolbarLayout'

/**
 * The list for choosing which buttons sit in the toolbar and in which order. A
 * button that is not shown stays in the "More tools" menu and keeps its key.
 */
export function ToolbarCustomizer() {
  const { layout, save, reset } = useToolbarLayout()
  const [announcement, setAnnouncement] = useState('')
  const arranged = arrange(layout, TOOLBAR_ENTRIES)
  const order = arranged.ordered
  const hidden = new Set<string>(arranged.hidden.map(({ item }) => item))

  function change(nextOrder: ToolbarEntry[], nextHidden: Set<string>) {
    void save(layoutOf(nextOrder, nextHidden)).catch(() =>
      setAnnouncement('The toolbar could not be saved.'),
    )
  }

  function move(index: number, step: -1 | 1) {
    const next = [...order]
    const [entry] = next.splice(index, 1)
    next.splice(index + step, 0, entry)
    change(next, hidden)
    setAnnouncement(
      `${entry.name} moved to place ${index + step + 1} of ${order.length}.`,
    )
  }

  function toggle(entry: ToolbarEntry, shown: boolean) {
    const next = new Set(hidden)
    if (shown) {
      next.delete(entry.item)
    } else {
      next.add(entry.item)
    }
    change(order, next)
    setAnnouncement(
      shown
        ? `${entry.name} is shown in the toolbar.`
        : `${entry.name} is in the menu "More tools".`,
    )
  }

  return (
    <div className="grid gap-3">
      <ol aria-label="Toolbar buttons" className="grid gap-1">
        {order.map((entry, index) => {
          const shown = !hidden.has(entry.item)
          const switchId = `toolbar-shown-${entry.item}`
          return (
            <li
              key={entry.item}
              className="flex items-center gap-2 rounded-md px-1 py-1 hover:bg-accent/50"
            >
              <Icon path={entry.icon} className="size-5 shrink-0" />
              <label htmlFor={switchId} className="min-w-0 flex-1 text-sm">
                {entry.name}
                {entry.shortcut && (
                  <span className="ml-2 text-xs text-muted-foreground">
                    {entry.shortcut}
                  </span>
                )}
              </label>
              <Switch
                id={switchId}
                aria-label={`Show ${entry.name} in the toolbar`}
                checked={shown}
                disabled={entry.item === ALWAYS_SHOWN}
                onCheckedChange={(checked) => toggle(entry, checked)}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-8"
                aria-label={`Move ${entry.name} up`}
                disabled={index === 0}
                onClick={() => move(index, -1)}
              >
                <Icon path={mdiChevronUp} />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-8"
                aria-label={`Move ${entry.name} down`}
                disabled={index === order.length - 1}
                onClick={() => move(index, 1)}
              >
                <Icon path={mdiChevronDown} />
              </Button>
            </li>
          )
        })}
      </ol>
      <div className="flex items-center justify-between gap-3">
        <p role="status" className="text-sm text-muted-foreground">
          {announcement}
        </p>
        <Button
          type="button"
          variant="outline"
          disabled={isDefault(layout)}
          onClick={() => {
            void reset().catch(() =>
              setAnnouncement('The toolbar could not be reset.'),
            )
            setAnnouncement('The toolbar is back to its default.')
          }}
        >
          Reset to default
        </Button>
      </div>
    </div>
  )
}

/** The customizer in a dialog, opened from the board. */
export function ToolbarCustomizerDialog({
  onClose,
  opener,
}: {
  onClose: () => void
  opener?: HTMLElement | null
}) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent onCloseAutoFocus={focusOnClose(opener)}>
        <DialogTitle>Customize toolbar</DialogTitle>
        <DialogDescription>
          Choose which tools sit in the toolbar and in which order. The others
          stay in the menu &ldquo;More tools&rdquo; and keep their keys. The
          choice is saved with your account.
        </DialogDescription>
        <ToolbarCustomizer />
      </DialogContent>
    </Dialog>
  )
}
