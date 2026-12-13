import type { ReactNode } from 'react'

import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import { focusOnClose } from '@/lib/focus'
import { useAction } from '@/lib/useAction'
import { useT } from '@/i18n/LanguageContext'

/** Asks before something is taken away or replaced. It is shown as long as it is rendered. */
export function ConfirmDialog({
  title,
  children,
  confirmLabel,
  onConfirm,
  onClose,
  opener,
  tone = 'destructive',
}: {
  title: string
  /** What will happen, in a sentence or two. */
  children: ReactNode
  confirmLabel: string
  /** Does the work; the dialog closes when it has succeeded. */
  onConfirm: () => Promise<void>
  onClose: () => void
  opener?: HTMLElement | null
  /** Whether confirming takes something away, which the button then shows. */
  tone?: 'destructive' | 'default'
}) {
  const t = useT()
  const { pending, error, run } = useAction()

  function confirm() {
    void run(async () => {
      await onConfirm()
      onClose()
    })
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent onCloseAutoFocus={focusOnClose(opener)}>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{children}</DialogDescription>
        {error && <Alert variant="destructive">{error}</Alert>}
        <div className="flex justify-end gap-2">
          <DialogClose asChild>
            <Button variant="ghost">{t.common.cancel}</Button>
          </DialogClose>
          <Button variant={tone} disabled={pending} onClick={confirm}>
            {confirmLabel}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
