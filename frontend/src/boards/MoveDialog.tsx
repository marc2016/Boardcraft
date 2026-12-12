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
import type { Folder } from '@/lib/api'
import { focusOnClose } from '@/lib/focus'
import { useAction } from '@/lib/useAction'

const TOP_LEVEL = ''

import { pathName } from './folders'

/**
 * Lets the person choose where a board or a folder goes: into one of their
 * folders, or to the top level. Folders are listed with the folders they lie
 * in; `excluded` are left out, such as a folder itself and those inside it.
 */
export function MoveDialog({
  name,
  current,
  folders,
  excluded,
  onSubmit,
  onClose,
  opener,
}: {
  /** The name of the board or folder that is moved. */
  name: string
  /** Where it is now: a folder, or null at the top level. */
  current: string | null
  folders: Folder[]
  excluded?: ReadonlySet<string>
  /** Files the board; the dialog closes when it has succeeded. */
  onSubmit: (folderId: string | null) => Promise<void>
  onClose: () => void
  opener?: HTMLElement | null
}) {
  const [choice, setChoice] = useState(current ?? TOP_LEVEL)
  const { pending, error, run } = useAction()

  function submit(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      await onSubmit(choice === TOP_LEVEL ? null : choice)
      onClose()
    })
  }

  const targets = folders
    .filter((folder) => !excluded?.has(folder.id))
    .map((folder) => ({ id: folder.id, name: pathName(folders, folder.id) }))
    .sort((a, b) => a.name.localeCompare(b.name))
  const options = [{ id: TOP_LEVEL, name: 'No folder' }, ...targets]

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent onCloseAutoFocus={focusOnClose(opener)}>
        <DialogTitle>Move “{name}”</DialogTitle>
        <DialogDescription>
          Folders are your own order. Other members do not see where you file a
          board.
        </DialogDescription>
        <form onSubmit={submit} className="grid gap-4">
          {error && <Alert variant="destructive">{error}</Alert>}
          <fieldset className="grid max-h-64 gap-1 overflow-y-auto">
            <legend className="sr-only">Folder</legend>
            {options.map((option) => (
              <label
                key={option.id}
                className="flex cursor-pointer items-center gap-3 rounded-md px-2.5 py-2 text-sm hover:bg-accent has-checked:bg-accent focus-ring-within"
              >
                <input
                  type="radio"
                  name="folder"
                  value={option.id}
                  checked={choice === option.id}
                  onChange={() => setChoice(option.id)}
                  className="accent-primary outline-none"
                />
                <span className="truncate">{option.name}</span>
              </label>
            ))}
          </fieldset>
          {targets.length === 0 && (
            <p className="text-sm text-muted-foreground">
              You have no folders yet. Create one with “New folder” in the
              overview.
            </p>
          )}
          <div className="flex justify-end gap-2">
            <DialogClose asChild>
              <Button type="button" variant="ghost">
                Cancel
              </Button>
            </DialogClose>
            <Button type="submit" disabled={pending}>
              Move
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
