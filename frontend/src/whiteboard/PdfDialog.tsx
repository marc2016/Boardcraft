import { useT } from '@/i18n/LanguageContext'
import { useState, type FormEvent } from 'react'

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
import { Select } from '@/components/ui/select'
import { focusOnClose } from '@/lib/focus'

import { PAPER_NAMES, type Orientation, type Paper } from './pdf'

/** Where the choice of paper is remembered on the device. */
export const PDF_PAPER_KEY = 'boardcraft.board.pdf'

function remembered(): { paper: Paper; orientation: Orientation } {
  try {
    const saved = JSON.parse(localStorage.getItem(PDF_PAPER_KEY) ?? 'null')
    if (
      saved !== null &&
      saved.paper in PAPER_NAMES &&
      (saved.orientation === 'portrait' || saved.orientation === 'landscape')
    ) {
      return saved
    }
  } catch {
    // The default then.
  }
  return { paper: 'fit', orientation: 'landscape' }
}

/** Chooses the paper for the PDF and opens the print dialog, where it is saved as PDF. */
export function PdfDialog({
  onPrint,
  onClose,
  opener,
}: {
  onPrint: (paper: Paper, orientation: Orientation) => Promise<void>
  onClose: () => void
  opener?: HTMLElement | null
}) {
  const t = useT()
  const [choice, setChoice] = useState(remembered)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setPending(true)
    setError(null)
    try {
      localStorage.setItem(PDF_PAPER_KEY, JSON.stringify(choice))
    } catch {
      // Not remembered then.
    }
    try {
      await onPrint(choice.paper, choice.orientation)
      onClose()
    } catch {
      setError(t.board.pdf.failed)
    } finally {
      setPending(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent onCloseAutoFocus={focusOnClose(opener)}>
        <DialogTitle>{t.board.pdf.title}</DialogTitle>
        <DialogDescription>
          The browser&rsquo;s print dialog opens with the board. Choose
          &ldquo;Save as PDF&rdquo; there to get the file, or print it right
          away. Text stays text and everything stays sharp at any zoom.
        </DialogDescription>
        <form onSubmit={submit} className="grid gap-4">
          {error && <Alert variant="destructive">{error}</Alert>}
          <div className="grid gap-1.5">
            <Label htmlFor="pdf-paper">{t.board.pdf.paper}</Label>
            <Select
              id="pdf-paper"
              value={choice.paper}
              onChange={(event) =>
                setChoice({ ...choice, paper: event.target.value as Paper })
              }
            >
              {(Object.keys(PAPER_NAMES) as Paper[]).map((paper) => (
                <option key={paper} value={paper}>
                  {PAPER_NAMES[paper]}
                </option>
              ))}
            </Select>
          </div>
          {choice.paper !== 'fit' && (
            <div className="grid gap-1.5">
              <Label htmlFor="pdf-orientation">{t.board.pdf.orientation}</Label>
              <Select
                id="pdf-orientation"
                value={choice.orientation}
                onChange={(event) =>
                  setChoice({
                    ...choice,
                    orientation: event.target.value as Orientation,
                  })
                }
              >
                <option value="landscape">{t.board.pdf.landscape}</option>
                <option value="portrait">{t.board.pdf.portrait}</option>
              </Select>
              <p className="text-sm text-muted-foreground">
                {t.board.pdf.split}
              </p>
            </div>
          )}
          <div className="flex justify-end gap-2">
            <DialogClose asChild>
              <Button type="button" variant="outline">
                {t.common.cancel}
              </Button>
            </DialogClose>
            <Button type="submit" disabled={pending}>
              {t.board.pdf.print}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
