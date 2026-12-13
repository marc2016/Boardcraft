import { useCallback, useEffect, useState } from 'react'

import { useAccount } from '@/auth/AuthContext'
import { AvatarPicture } from '@/components/AvatarPicture'
import { Alert } from '@/components/ui/alert'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import {
  addFolderMember,
  changeFolderMemberRole,
  fetchFolderMembers,
  removeFolderMember,
  type Folder,
  type FolderMember,
} from '@/lib/api'
import { describeError } from '@/lib/errors'
import { focusOnClose } from '@/lib/focus'
import { initials } from '@/lib/format'
import { useAction } from '@/lib/useAction'

import { AddMemberForm, MemberControls } from './BoardSettingsDialog'
import { ROLE_LABEL } from './roles'

type Loaded = { members: FolderMember[] } | { failure: string }

async function load(folderId: string, signal?: AbortSignal): Promise<Loaded> {
  try {
    return { members: await fetchFolderMembers(folderId, signal) }
  } catch (error) {
    return { failure: describeError(error) }
  }
}

/**
 * Who a folder of the person's own is shared with. Everybody added here becomes
 * a member of the boards the person owns in the folder, and in the folders inside
 * it, with the role given here.
 */
export function ShareFolderDialog({
  folder,
  onClose,
  onChanged,
  opener,
}: {
  folder: Folder
  onClose: () => void
  /** Who the folder is shared with changed: the overview shows it on the tile. */
  onChanged: () => void
  opener?: HTMLElement | null
}) {
  const account = useAccount()
  const [members, setMembers] = useState<FolderMember[] | null>(null)
  const [failure, setFailure] = useState<string | null>(null)
  const { pending, error, run } = useAction()

  const show = useCallback((result: Loaded) => {
    if ('members' in result) {
      setMembers(result.members)
      setFailure(null)
    } else {
      setFailure(result.failure)
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    void load(folder.id, controller.signal).then((result) => {
      if (!controller.signal.aborted) {
        show(result)
      }
    })
    return () => controller.abort()
  }, [folder.id, show])

  const changed = useCallback(async () => {
    show(await load(folder.id))
    onChanged()
  }, [folder.id, show, onChanged])

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        aria-describedby={undefined}
        onCloseAutoFocus={focusOnClose(opener)}
        className="max-h-[calc(100svh-2rem)] max-w-xl gap-6 overflow-y-auto"
      >
        <DialogTitle>Share “{folder.name}”</DialogTitle>
        <p className="text-sm text-muted-foreground">
          People you add here become members of every board you own in this
          folder and in the folders inside it, also of boards you put there
          later. Boards you take out of the folder are no longer shared with
          them.
        </p>
        {failure && <Alert variant="destructive">{failure}</Alert>}
        {error && <Alert variant="destructive">{error}</Alert>}
        {members === null && !failure && (
          <p role="status" className="text-sm text-muted-foreground">
            Loading…
          </p>
        )}
        {members && (
          <ul aria-label="People with access" className="grid gap-1">
            {members.map((member) => (
              <li
                key={member.id}
                className="flex flex-wrap items-center gap-x-3 gap-y-1 py-1"
              >
                <span
                  aria-hidden="true"
                  className="relative flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground"
                >
                  {initials(member.name)}
                  <AvatarPicture src={member.picture} />
                </span>
                <span className="min-w-0 flex-1 basis-36">
                  <span className="block truncate text-sm font-medium">
                    {member.name}
                    {member.id === account.id && (
                      <span className="font-normal text-muted-foreground">
                        {' '}
                        (you)
                      </span>
                    )}
                  </span>
                  {member.email && (
                    <span className="block truncate text-xs text-muted-foreground">
                      {member.email}
                    </span>
                  )}
                </span>
                {member.role === 'owner' ? (
                  <span className="text-sm text-muted-foreground">
                    {ROLE_LABEL.owner}
                  </span>
                ) : (
                  <MemberControls
                    member={member}
                    disabled={pending}
                    onRole={(role) =>
                      void run(async () => {
                        await changeFolderMemberRole(folder.id, member.id, role)
                        await changed()
                      })
                    }
                    onRemove={() =>
                      void run(async () => {
                        await removeFolderMember(folder.id, member.id)
                        await changed()
                      })
                    }
                  />
                )}
              </li>
            ))}
          </ul>
        )}
        <AddMemberForm
          target={{ folder: folder.id }}
          add={(email, role) => addFolderMember(folder.id, email, role)}
          onChanged={changed}
        />
      </DialogContent>
    </Dialog>
  )
}
