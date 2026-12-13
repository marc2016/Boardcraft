import { useState, type FormEvent, type ReactNode } from 'react'

import { Field } from '@/components/Field'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
} from '@/components/ui/dialog'
import { useT } from '@/i18n/LanguageContext'
import { focusOnClose } from '@/lib/focus'
import { useAction } from '@/lib/useAction'

/**
 * Asks for one name: of a new board, a new folder, or a new name for one of
 * them. It is shown as long as it is rendered.
 */
export function NameDialog({
  title,
  initialName = '',
  submitLabel,
  onSubmit,
  onClose,
  opener,
  footer,
}: {
  title: string
  initialName?: string
  submitLabel: string
  /** Does the work; the dialog closes when it has succeeded. */
  onSubmit: (name: string) => Promise<void>
  onClose: () => void
  opener?: HTMLElement | null
  /** Shown beside the buttons, for example a link to another way. */
  footer?: ReactNode
}) {
  const t = useT()
  const [name, setName] = useState(initialName)
  const { pending, error, run } = useAction()

  function submit(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      await onSubmit(name.trim())
      onClose()
    })
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        aria-describedby={undefined}
        onCloseAutoFocus={focusOnClose(opener)}
      >
        <DialogTitle>{title}</DialogTitle>
        <form onSubmit={submit} className="grid gap-4">
          {error && <Alert variant="destructive">{error}</Alert>}
          <Field
            label={t.boards.name}
            value={name}
            onChange={(event) => setName(event.target.value)}
            onFocus={(event) => event.target.select()}
            maxLength={100}
            required
            autoFocus
            autoComplete="off"
          />
          <div className="flex items-center justify-end gap-2">
            {footer && <div className="mr-auto">{footer}</div>}
            <DialogClose asChild>
              <Button type="button" variant="ghost">
                {t.common.cancel}
              </Button>
            </DialogClose>
            <Button type="submit" disabled={pending || name.trim() === ''}>
              {submitLabel}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
