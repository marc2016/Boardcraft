import { mdiClose, mdiUpdate } from '@mdi/js'
import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from 'react'

import { Icon } from '@/components/Icon'
import { Button } from '@/components/ui/button'
import { updates, type UpdateChecker } from '@/lib/updates'

/** The CSS variable that tells the page how much room the notice takes at the top. */
export const NOTICE_HEIGHT_VARIABLE = '--update-notice-height'

const RELOAD_LABEL = {
  idle: 'Reload now',
  saving: 'Saving…',
  offline: 'Waiting for the connection…',
} as const

/**
 * Says that a newer build of Boardcraft is deployed and loads it on request.
 * It lies at the top edge of the window. The page and an open board move down
 * by its height (see `--update-notice-height`), so it covers nothing.
 */
export function UpdateNotice({
  checker = updates,
}: {
  checker?: UpdateChecker
}) {
  const { available, reload } = useSyncExternalStore(
    checker.subscribe,
    checker.getSnapshot,
  )
  const bar = useRef<HTMLDivElement>(null)

  useEffect(() => checker.start(), [checker])

  // The room the notice takes, kept up to date when it wraps on a narrow window.
  useLayoutEffect(() => {
    const root = document.documentElement
    const element = bar.current
    if (!element) {
      root.style.removeProperty(NOTICE_HEIGHT_VARIABLE)
      return
    }
    const measure = () =>
      root.style.setProperty(
        NOTICE_HEIGHT_VARIABLE,
        `${element.offsetHeight}px`,
      )
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => {
      observer.disconnect()
      root.style.removeProperty(NOTICE_HEIGHT_VARIABLE)
    }
  }, [available])

  if (available === null) {
    return null
  }
  return (
    // Announced politely when it appears, like the app's other messages (see Alert).
    <div
      ref={bar}
      role="status"
      aria-live="polite"
      data-slot="update-notice"
      className="fixed inset-x-0 top-0 z-[60] flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 border-b bg-card px-4 py-2 text-sm shadow-sm"
    >
      <Icon path={mdiUpdate} className="text-muted-foreground" />
      <p className="min-w-0">
        {reload === 'offline'
          ? 'A new version of Boardcraft is available. Your changes are not saved yet; the page reloads once the connection is back.'
          : 'A new version of Boardcraft is available.'}
      </p>
      <Button
        size="sm"
        disabled={reload !== 'idle'}
        onClick={() => checker.reload()}
      >
        {RELOAD_LABEL[reload]}
      </Button>
      <Button
        size="icon"
        variant="ghost"
        className="size-8"
        aria-label="Close the update notice"
        onClick={() => checker.dismiss()}
      >
        <Icon path={mdiClose} />
      </Button>
    </div>
  )
}
