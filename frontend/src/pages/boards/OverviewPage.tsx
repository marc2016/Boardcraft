import { useRef, useState } from 'react'
import {
  mdiChevronRight,
  mdiFolderPlusOutline,
  mdiMagnify,
  mdiPlus,
  mdiTrayArrowUp,
} from '@mdi/js'
import { useNavigate, useParams } from 'react-router'

import { useAccount } from '@/auth/AuthContext'
import type { BoardAction } from '@/boards/BoardMenu'
import { useBoards } from '@/boards/BoardsContext'
import { BoardSettingsDialog } from '@/boards/BoardSettingsDialog'
import { BoardTile } from '@/boards/BoardTile'
import { ConfirmDialog } from '@/boards/ConfirmDialog'
import { FolderTile, type FolderAction } from '@/boards/FolderTile'
import { MoveDialog } from '@/boards/MoveDialog'
import { NameDialog } from '@/boards/NameDialog'
import { ShareFolderDialog } from '@/boards/ShareFolderDialog'
import { TemplateDetailsDialog } from '@/templates/TemplateDetailsDialog'
import { Icon } from '@/components/Icon'
import { TextLink } from '@/components/TextLink'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAction } from '@/lib/useAction'
import { cn } from '@/lib/utils'
import { useBoardDrop } from '@/boards/boardDrag'
import { foldersIn, pathTo, withInside } from '@/boards/folders'
import {
  createBoard,
  createFolder,
  deleteBoard,
  deleteFolder,
  duplicateBoard,
  fileBoard,
  importBoard,
  moveFolder,
  publishTemplate,
  removeFolderMember,
  removeMember,
  renameBoard,
  renameFolder,
  updateTemplate,
  type Board,
  type Folder,
  type Overview,
} from '@/lib/api'

export type View = 'all' | 'folder' | 'recent' | 'shared'

/** How many boards "Recent" shows at most. */
const RECENT_LIMIT = 12

const TITLES: Record<Exclude<View, 'folder'>, string> = {
  all: 'All boards',
  recent: 'Recent',
  shared: 'Shared with me',
}

const EMPTY: Record<View, string> = {
  all: 'There are no boards here yet.',
  folder: 'This folder is empty.',
  recent: 'You have not opened a board yet.',
  shared: 'Nobody has shared a board with you yet.',
}

/** A dialog the page shows, and the control that gets the focus back when it closes. */
type Request = { opener: HTMLElement | null } & (
  | { kind: 'new-board' | 'new-folder' }
  | { kind: BoardAction; board: Board }
  | {
      kind:
        | 'rename-folder'
        | 'move-folder'
        | 'share-folder'
        | 'delete-folder'
        | 'leave-folder'
      folder: Folder
    }
)

/** The boards a view shows, before the search narrows them. */
function boardsOf(view: View, overview: Overview, folderId?: string): Board[] {
  switch (view) {
    case 'all':
      return overview.boards.filter((board) => board.folderId === null)
    case 'folder':
      return overview.boards.filter((board) => board.folderId === folderId)
    case 'shared':
      return overview.boards.filter((board) => board.role !== 'owner')
    case 'recent':
      return overview.boards
        .filter((board) => board.lastOpenedByMeAt !== null)
        .sort((a, b) => b.lastOpenedByMeAt!.localeCompare(a.lastOpenedByMeAt!))
        .slice(0, RECENT_LIMIT)
  }
}

/**
 * The boards of the signed-in person as tiles. The views "All boards", a
 * folder, "Recent" and "Shared with me" are filters over the same answer of
 * the server.
 */
export default function OverviewPage({ view }: { view: View }) {
  const { state, reload, retry } = useBoards()
  const { folderId } = useParams()
  const account = useAccount()
  const [query, setQuery] = useState('')
  const [request, setRequest] = useState<Request | null>(null)
  const duplicating = useAction()
  const importing = useAction()
  // A board imported with elements left out, until the person has read why.
  const [imported, setImported] = useState<{
    board: Board
    skipped: number
  } | null>(null)
  const importInput = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()
  const backToTop = useBoardDrop(null)

  function importFile(file: File) {
    void importing.run(async () => {
      const { board, skipped } = await importBoard(file)
      await reload()
      if (skipped === 0) {
        navigate(`/b/${board.id}`)
      } else {
        setImported({ board, skipped })
      }
    })
  }

  const overview = state.status === 'ready' ? state.overview : null
  const folder =
    view === 'folder'
      ? overview?.folders.find((candidate) => candidate.id === folderId)
      : undefined

  if (view === 'folder' && overview && !folder) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 py-6 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">
          Folder not found
        </h1>
        <TextLink to="/">Back to all boards</TextLink>
      </div>
    )
  }

  const searching = query.trim() !== ''
  const needle = query.trim().toLowerCase()
  // A search in "All boards" looks into the folders as well.
  const candidates = overview
    ? view === 'all' && searching
      ? overview.boards
      : boardsOf(view, overview, folderId)
    : []
  const boards = searching
    ? candidates.filter((board) => board.name.toLowerCase().includes(needle))
    : candidates
  const allFolders = overview?.folders ?? []
  // A folder shows the folders inside it; "All boards" those at the top level.
  const folders =
    (view === 'all' || view === 'folder') && !searching
      ? foldersIn(allFolders, view === 'folder' ? (folderId ?? null) : null)
      : []
  // Only the person's own folders take new boards and folders, and boards moved there.
  const ownFolders = allFolders.filter((entry) => !entry.owner)
  const foreign = Boolean(folder?.owner)
  const above = folder ? pathTo(allFolders, folder.id).slice(0, -1) : []
  const title = view === 'folder' ? (folder?.name ?? '') : TITLES[view]
  const nothingAtAll =
    view === 'all' && overview !== null && overview.boards.length === 0
  const close = () => setRequest(null)

  return (
    <div className="flex w-full flex-col gap-6 px-1 py-4 md:px-4 md:py-6">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-4">
        <div className="mr-auto min-w-0">
          {view === 'folder' && (
            <nav
              aria-label="Path"
              className="flex items-center gap-1 text-sm text-muted-foreground"
            >
              <span
                {...backToTop.props}
                data-drop-target={backToTop.over || undefined}
                className={cn(
                  'rounded-sm',
                  backToTop.over && 'ring-2 ring-primary ring-offset-2',
                )}
              >
                <TextLink to="/" className="font-normal text-muted-foreground">
                  All boards
                </TextLink>
              </span>
              <Icon path={mdiChevronRight} />
              {above.map((ancestor) => (
                <PathFolder key={ancestor.id} folder={ancestor} />
              ))}
            </nav>
          )}
          <h1 className="truncate text-2xl font-semibold tracking-tight">
            {title}
          </h1>
          {folder?.owner && (
            <p className="text-sm text-muted-foreground">
              Shared by {folder.owner.name}
            </p>
          )}
        </div>
        <div className="relative">
          <Icon
            path={mdiMagnify}
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            type="search"
            aria-label="Search boards"
            placeholder="Search boards"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="w-52 pl-8"
          />
        </div>
        {view === 'all' && (
          <>
            <Button
              variant="outline"
              disabled={importing.pending}
              aria-busy={importing.pending || undefined}
              onClick={() => importInput.current?.click()}
            >
              <Icon path={mdiTrayArrowUp} />
              Import board
            </Button>
            <input
              ref={importInput}
              type="file"
              accept=".boardcraft,application/zip"
              hidden
              data-slot="board-file-input"
              onChange={(event) => {
                const file = event.currentTarget.files?.[0]
                event.currentTarget.value = ''
                if (file) {
                  importFile(file)
                }
              }}
            />
          </>
        )}
        {(view === 'all' || (view === 'folder' && !foreign)) && (
          <Button
            variant="outline"
            onClick={(event) =>
              setRequest({ kind: 'new-folder', opener: event.currentTarget })
            }
          >
            <Icon path={mdiFolderPlusOutline} />
            New folder
          </Button>
        )}
        {(view === 'all' || (view === 'folder' && !foreign)) && (
          <Button
            onClick={(event) =>
              setRequest({ kind: 'new-board', opener: event.currentTarget })
            }
          >
            <Icon path={mdiPlus} />
            New board
          </Button>
        )}
      </header>

      {state.status === 'loading' && (
        <p role="status" className="text-sm text-muted-foreground">
          Loading boards…
        </p>
      )}
      {state.status === 'failed' && (
        <div className="surface flex flex-col items-start gap-3 p-4">
          <Alert variant="destructive">{state.message}</Alert>
          <Button variant="outline" size="sm" onClick={retry}>
            Try again
          </Button>
        </div>
      )}

      {importing.error && (
        <Alert variant="destructive">{importing.error}</Alert>
      )}
      {imported && (
        <Alert>
          “{imported.board.name}” was imported.{' '}
          {imported.skipped === 1
            ? '1 element was'
            : `${imported.skipped} elements were`}{' '}
          left out because this version of Boardcraft does not know them.{' '}
          <TextLink to={`/b/${imported.board.id}`}>Open the board</TextLink>
        </Alert>
      )}
      {duplicating.error && (
        <Alert variant="destructive">{duplicating.error}</Alert>
      )}

      {folders.length > 0 && (
        <ul
          aria-label="Folders"
          className="grid grid-cols-[repeat(auto-fill,minmax(13rem,1fr))] gap-3"
        >
          {folders.map((entry) => (
            <FolderTile
              key={entry.id}
              folder={entry}
              boardCount={
                overview!.boards.filter((board) => board.folderId === entry.id)
                  .length
              }
              folderCount={foldersIn(allFolders, entry.id).length}
              onAction={(action: FolderAction, opener) =>
                setRequest({
                  kind: `${action}-folder`,
                  folder: entry,
                  opener,
                })
              }
            />
          ))}
        </ul>
      )}

      {boards.length > 0 && (
        <ul
          aria-label="Boards"
          className="grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-4"
        >
          {boards.map((board) => (
            <BoardTile
              key={board.id}
              board={board}
              onAction={(kind, opener) => {
                if (kind === 'duplicate') {
                  void duplicating.run(async () => {
                    await duplicateBoard(board.id)
                    await reload()
                  })
                } else {
                  setRequest({ kind, board, opener })
                }
              }}
            />
          ))}
        </ul>
      )}

      {overview && boards.length === 0 && searching && (
        <p className="text-sm text-muted-foreground">
          No board matches “{query.trim()}”.
        </p>
      )}
      {overview && boards.length === 0 && !searching && nothingAtAll && (
        <div className="surface flex flex-col items-center gap-3 px-6 py-12 text-center">
          <h2 className="text-lg font-semibold">No boards yet</h2>
          <p className="max-w-sm text-sm text-muted-foreground">
            A board is a shared canvas for notes, shapes and arrows. Create your
            first one, or ask somebody for an invite link.
          </p>
          <Button
            onClick={(event) =>
              setRequest({ kind: 'new-board', opener: event.currentTarget })
            }
          >
            <Icon path={mdiPlus} />
            Create a board
          </Button>
        </div>
      )}
      {overview &&
        boards.length === 0 &&
        !searching &&
        !nothingAtAll &&
        folders.length === 0 && (
          <p className="text-sm text-muted-foreground">{EMPTY[view]}</p>
        )}

      {request?.kind === 'new-board' && (
        <NameDialog
          title="New board"
          initialName="Untitled board"
          submitLabel="Create board"
          footer={
            <TextLink to="/templates" className="text-sm">
              Start from a template
            </TextLink>
          }
          opener={request.opener}
          onClose={close}
          onSubmit={async (name) => {
            await createBoard(
              name,
              view === 'folder' ? (folderId ?? null) : null,
            )
            await reload()
          }}
        />
      )}
      {request?.kind === 'new-folder' && (
        <NameDialog
          title="New folder"
          submitLabel="Create folder"
          opener={request.opener}
          onClose={close}
          onSubmit={async (name) => {
            await createFolder(
              name,
              view === 'folder' ? (folderId ?? null) : null,
            )
            await reload()
          }}
        />
      )}
      {request?.kind === 'rename' && (
        <NameDialog
          title="Rename board"
          initialName={request.board.name}
          submitLabel="Rename"
          opener={request.opener}
          onClose={close}
          onSubmit={async (name) => {
            await renameBoard(request.board.id, name)
            await reload()
          }}
        />
      )}
      {request?.kind === 'publish' && (
        <TemplateDetailsDialog
          title="Publish as template"
          explanation="Everybody on this instance can start a board from the template. It shows the board as it is now; later changes reach it only when you update it."
          initialName={request.board.name}
          submitLabel="Publish"
          opener={request.opener}
          onClose={close}
          onSubmit={async (name, description) => {
            await publishTemplate(request.board.id, name, description)
            await reload()
          }}
        />
      )}
      {request?.kind === 'update-template' && request.board.templateId && (
        <ConfirmDialog
          title={`Update the template of “${request.board.name}”?`}
          confirmLabel="Update template"
          tone="default"
          opener={request.opener}
          onClose={close}
          onConfirm={async () => {
            await updateTemplate(request.board.templateId!)
          }}
        >
          The template then shows the board as it is now. Its name, description
          and ratings stay. Boards already started from it do not change.
        </ConfirmDialog>
      )}
      {request?.kind === 'move' && (
        <MoveDialog
          name={request.board.name}
          current={request.board.folderId}
          folders={ownFolders}
          opener={request.opener}
          onClose={close}
          onSubmit={async (target) => {
            await fileBoard(request.board.id, target)
            await reload()
          }}
        />
      )}
      {request?.kind === 'settings' && (
        <BoardSettingsDialog
          boardId={request.board.id}
          opener={request.opener}
          onClose={close}
          onChanged={() => void reload()}
          onGone={() => {
            close()
            void reload()
          }}
        />
      )}
      {request?.kind === 'delete' && (
        <ConfirmDialog
          title={`Delete “${request.board.name}”?`}
          confirmLabel="Move to trash"
          opener={request.opener}
          onClose={close}
          onConfirm={async () => {
            await deleteBoard(request.board.id)
            await reload()
          }}
        >
          The board moves to your trash and disappears for all its members. You
          can restore it from there for 30 days.
        </ConfirmDialog>
      )}
      {request?.kind === 'leave' && (
        <ConfirmDialog
          title={`Leave “${request.board.name}”?`}
          confirmLabel="Leave"
          opener={request.opener}
          onClose={close}
          onConfirm={async () => {
            await removeMember(request.board.id, account.id)
            await reload()
          }}
        >
          The board disappears from your overview. You need a new invitation to
          come back.
        </ConfirmDialog>
      )}
      {request?.kind === 'rename-folder' && (
        <NameDialog
          title="Rename folder"
          initialName={request.folder.name}
          submitLabel="Rename"
          opener={request.opener}
          onClose={close}
          onSubmit={async (name) => {
            await renameFolder(request.folder.id, name)
            await reload()
          }}
        />
      )}
      {request?.kind === 'move-folder' && (
        <MoveDialog
          name={request.folder.name}
          current={request.folder.parentId}
          folders={ownFolders}
          excluded={withInside(allFolders, request.folder.id)}
          opener={request.opener}
          onClose={close}
          onSubmit={async (target) => {
            await moveFolder(request.folder.id, target)
            await reload()
          }}
        />
      )}
      {request?.kind === 'share-folder' && (
        <ShareFolderDialog
          folder={request.folder}
          opener={request.opener}
          onClose={close}
          onChanged={() => void reload()}
        />
      )}
      {request?.kind === 'leave-folder' && (
        <ConfirmDialog
          title={`Leave folder “${request.folder.name}”?`}
          confirmLabel="Leave folder"
          opener={request.opener}
          onClose={close}
          onConfirm={async () => {
            await removeFolderMember(request.folder.id, account.id)
            await reload()
            if (view === 'folder') {
              navigate('/')
            }
          }}
        >
          The folder and the boards you have through it disappear from your
          overview. Boards you were added to yourself stay.
        </ConfirmDialog>
      )}
      {request?.kind === 'delete-folder' && (
        <ConfirmDialog
          title={`Delete folder “${request.folder.name}”?`}
          confirmLabel="Delete folder"
          opener={request.opener}
          onClose={close}
          onConfirm={async () => {
            await deleteFolder(request.folder.id)
            await reload()
          }}
        >
          The boards and folders in it are kept and move to{' '}
          {request.folder.parentId === null
            ? '“All boards”'
            : `“${pathTo(allFolders, request.folder.parentId).at(-1)?.name ?? 'All boards'}”`}
          .
        </ConfirmDialog>
      )}
    </div>
  )
}

/** A folder on the path above the one that is open: a link, and a place to drop boards. */
function PathFolder({ folder }: { folder: Folder }) {
  const drop = useBoardDrop(folder)
  return (
    <>
      <span
        {...drop.props}
        data-drop-target={drop.over || undefined}
        className={cn(
          'max-w-40 truncate rounded-sm',
          drop.over && 'ring-2 ring-primary ring-offset-2',
        )}
      >
        <TextLink
          to={`/folders/${folder.id}`}
          className="font-normal text-muted-foreground"
        >
          {folder.name}
        </TextLink>
      </span>
      <Icon path={mdiChevronRight} />
    </>
  )
}
