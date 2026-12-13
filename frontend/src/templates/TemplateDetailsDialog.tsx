import { useId, useState, type FormEvent } from 'react'

import { Field } from '@/components/Field'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { focusOnClose } from '@/lib/focus'
import { useAction } from '@/lib/useAction'
import { useT } from '@/i18n/LanguageContext'

/** The longest description of a template. */
export const MAX_DESCRIPTION = 500

/**
 * Asks for the name and the description of a template: when a board is
 * published as one, and when its author changes them later.
 */
export function TemplateDetailsDialog({
  title,
  explanation,
  initialName,
  initialDescription = '',
  submitLabel,
  onSubmit,
  onClose,
  opener,
}: {
  title: string
  explanation?: string
  initialName: string
  initialDescription?: string
  submitLabel: string
  /** Does the work; the dialog closes when it has succeeded. */
  onSubmit: (name: string, description: string) => Promise<void>
  onClose: () => void
  opener?: HTMLElement | null
}) {
  const t = useT()
  const [name, setName] = useState(initialName)
  const [description, setDescription] = useState(initialDescription)
  const { pending, error, run } = useAction()
  const descriptionId = useId()

  function submit(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      await onSubmit(name.trim(), description.trim())
      onClose()
    })
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        // Without an explanation there is nothing to describe the dialog with.
        {...(explanation ? {} : { 'aria-describedby': undefined })}
        onCloseAutoFocus={focusOnClose(opener)}
      >
        <DialogTitle>{title}</DialogTitle>
        {explanation && <DialogDescription>{explanation}</DialogDescription>}
        <form onSubmit={submit} className="grid gap-4">
          {error && <Alert variant="destructive">{error}</Alert>}
          <Field
            label={t.auth.name}
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={100}
            required
            autoFocus
            autoComplete="off"
          />
          <div className="grid gap-1.5">
            <Label htmlFor={descriptionId}>
              {t.templates.descriptionOptional}
            </Label>
            <textarea
              id={descriptionId}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              maxLength={MAX_DESCRIPTION}
              rows={3}
              className="min-h-20 w-full rounded-md border border-input bg-white px-3 py-2 text-sm shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-ring"
            />
          </div>
          <div className="flex justify-end gap-2">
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
