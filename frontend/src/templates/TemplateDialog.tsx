import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import { BoardPreview } from '@/boards/BoardPreview'
import { templatePreviewUrl, type Template } from '@/lib/api'
import { focusOnClose } from '@/lib/focus'

import { ratingSummary } from './rating'
import { Stars } from './StarRating'

/** A larger picture of a template, with what it is and a way to use it. */
export function TemplateDialog({
  template,
  onUse,
  onClose,
  opener,
}: {
  template: Template
  onUse: (opener: HTMLElement | null) => void
  onClose: () => void
  opener?: HTMLElement | null
}) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className="sm:max-w-3xl"
        onCloseAutoFocus={focusOnClose(opener)}
      >
        <DialogTitle>{template.name}</DialogTitle>
        <DialogDescription>
          {template.author ? `By ${template.author.name}` : 'Author unknown'}
        </DialogDescription>
        <BoardPreview
          board={template}
          url={templatePreviewUrl}
          className="rounded-md border border-(--surface-border) [&_img]:object-contain"
        />
        {template.description && (
          <p className="text-sm whitespace-pre-line">{template.description}</p>
        )}
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Stars value={template.average} />
          {ratingSummary(template.average, template.ratingCount)}
        </p>
        <div className="flex justify-end gap-2">
          <DialogClose asChild>
            <Button variant="ghost">Close</Button>
          </DialogClose>
          <Button onClick={(event) => onUse(event.currentTarget)}>
            Use template
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
