import { useEffect, useRef, useState } from 'react'
import {
  mdiChevronRight,
  mdiFolderPlusOutline,
  mdiMagnify,
  mdiPlus,
  mdiTrayArrowUp,
} from '@mdi/js'
import { useNavigate, useParams, useSearchParams } from 'react-router'

import { useAccount, useAuth } from '@/auth/AuthContext'
import type { BoardAction } from '@/boards/BoardMenu'
import { useBoards } from '@/boards/BoardsContext'
import { BoardSettingsDialog } from '@/boards/BoardSettingsDialog'
import { BoardTile } from '@/boards/BoardTile'
import { ConfirmDialog } from '@/boards/ConfirmDialog'
import { FolderTile, type FolderAction } from '@/boards/FolderTile'
import { MiroImportDialog } from '@/boards/MiroImportDialog'
import {
  miroImportShown,
  useMiroImport,
  type MiroOutcome,
} from '@/boards/miroImport'
import { MoveDialog } from '@/boards/MoveDialog'
import { NameDialog } from '@/boards/NameDialog'
import { ShareFolderDialog } from '@/boards/ShareFolderDialog'
import { TemplateDetailsDialog } from '@/templates/TemplateDetailsDialog'
import { Icon } from '@/components/Icon'
import { TextLink } from '@/components/TextLink'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useT } from '@/i18n/LanguageContext'
import { useAction } from '@/lib/useAction'
import { useDebounced } from '@/lib/useDebounced'
import { useBoardPages } from '@/boards/useBoardPages'
import { cn } from '@/lib/utils'
import { useBoardDrop } from '@/boards/boardDrag'
import { foldersIn, organises, pathTo, withInside } from '@/boards/folders'
import {
  ApiError,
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
  type BoardView,
  type Folder,
} from '@/lib/api'

export type View = BoardView

/** A dialog the page shows, and the control that gets the focus back when it closes. */
type Request = { opener: HTMLElement | null } & (
  | { kind: 'new-board' | 'new-folder' }
  | { kind: 'miro'; outcome?: MiroOutcome }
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

/** The folders of an owner that the person organises as an editor. */
function sharedBy(folders: Folder[], ownerId: string): Folder[] {
  return folders.filter(
    (folder) => folder.owner?.id === ownerId && folder.role === 'editor',
  )
}

/**
 * The boards of the signed-in person as tiles. The views "All boards", a
 * folder, "Recent" and "Shared with me" each ask the server for their boards,
 * a page at a time and searched there; the folders come once for all views.
 */
export default function OverviewPage({ view }: { view: View }) {
  const t = useT()
  const { state, generation, reload, retry } = useBoards()
  const { folderId } = useParams()
  const account = useAccount()
  const [query, setQuery] = useState('')
  const searched = useDebounced(query.trim(), 250)
  const pages = useBoardPages(
    view,
    view === 'folder' ? folderId : undefined,
    searched,
    generation,
  )
  const [searchParams, setSearchParams] = useSearchParams()
  // Back from connecting Miro, the import dialog opens again and says how it went.
  const [request, setRequest] = useState<Request | null>(() => {
    const outcome = searchParams.get('miro')
    return outcome === 'connected' ||
      outcome === 'failed' ||
      outcome === 'unavailable'
      ? { kind: 'miro', outcome, opener: null }
      : null
  })
  const { miroImport } = useAuth()
  const miro = useMiroImport(() => void reload())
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

  useEffect(() => {
    if (searchParams.has('miro')) {
      setSearchParams(
        (params) => {
          params.delete('miro')
          return params
        },
        { replace: true },
      )
    }
  }, [searchParams, setSearchParams])

  function importFile(file: File) {
    void importing.run(async () => {
      if (/\.rtb$/i.test(file.name)) {
        // A Miro backup: Miro encrypts the board in it, so it is not sent at all.
        throw new ApiError(
          400,
          'miro_backup_file',
          'Miro backup files cannot be imported.',
        )
      }
      const { board, skipped } = await importBoard(file)
      await reload()
      if (skipped === 0) {
        navigate(`/b/${board.id}`)
      } else {
        setImported({ board, skipped })
      }
    })
  }

  const overview = state.status === 'ready' ? state.folders : null
  const folder =
    view === 'folder'
      ? overview?.folders.find((candidate) => candidate.id === folderId)
      : undefined

  if (view === 'folder' && overview && !folder) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 py-6 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">
          {t.overview.folderNotFound}
        </h1>
        <TextLink to="/">{t.overview.backToAll}</TextLink>
      </div>
    )
  }

  const searching = searched !== ''
  // Once the folders and the first page of boards are there.
  const ready = overview !== null && pages.status === 'ready'
  const boards = pages.status === 'ready' ? pages.boards : []
  const total = pages.status === 'ready' ? pages.total : 0
  const allFolders = overview?.folders ?? []
  // A folder shows the folders inside it; "All boards" those at the top level.
  // They show together with the boards, so that the overview does not show
  // folders above a list that is still loading.
  const folders =
    ready && (view === 'all' || view === 'folder') && !searching
      ? foldersIn(allFolders, view === 'folder' ? (folderId ?? null) : null)
      : []
  // Only the person's own folders take new boards and folders, and boards moved there.
  const ownFolders = allFolders.filter((entry) => !entry.owner)
  // A folder shared with the person as an editor takes new boards and folders too.
  const fills = view === 'all' || (view === 'folder' && organises(folder))
  const above = folder ? pathTo(allFolders, folder.id).slice(0, -1) : []
  const title =
    view === 'folder' ? (folder?.name ?? '') : t.overview.titles[view]
  const nothingAtAll =
    view === 'all' && overview !== null && overview.boards === 0
  const close = () => setRequest(null)

  return (
    <div className="flex w-full flex-col gap-6 px-1 py-4 md:px-4 md:py-6">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-4">
        <div className="mr-auto min-w-0">
          {view === 'folder' && (
            <nav
              aria-label={t.overview.path}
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
                  {t.nav.allBoards}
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
              {t.boards.folder.sharedBy(folder.owner.name)}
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
            aria-label={t.overview.search}
            placeholder={t.overview.search}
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
              {t.overview.importBoard}
            </Button>
            {miroImport === true && miroImportShown() && (
              <Button
                variant="outline"
                onClick={(event) =>
                  setRequest({ kind: 'miro', opener: event.currentTarget })
                }
              >
                <Icon path={mdiTrayArrowUp} />
                {t.miroImport.button}
              </Button>
            )}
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
        {fills && (
          <Button
            variant="outline"
            onClick={(event) =>
              setRequest({ kind: 'new-folder', opener: event.currentTarget })
            }
          >
            <Icon path={mdiFolderPlusOutline} />
            {t.overview.newFolder}
          </Button>
        )}
        {fills && (
          <Button
            onClick={(event) =>
              setRequest({ kind: 'new-board', opener: event.currentTarget })
            }
          >
            <Icon path={mdiPlus} />
            {t.overview.newBoard}
          </Button>
        )}
      </header>

      {(state.status === 'loading' ||
        (state.status === 'ready' && pages.status === 'loading')) && (
        <p role="status" className="text-sm text-muted-foreground">
          {t.overview.loading}
        </p>
      )}
      {(state.status === 'failed' || pages.status === 'failed') && (
        <div className="surface flex flex-col items-start gap-3 p-4">
          <Alert variant="destructive">
            {state.status === 'failed'
              ? state.message
              : pages.status === 'failed' && pages.message}
          </Alert>
          <Button variant="outline" size="sm" onClick={retry}>
            {t.common.tryAgain}
          </Button>
        </div>
      )}

      {importing.error && (
        <Alert variant="destructive">{importing.error}</Alert>
      )}
      {imported && (
        <Alert>
          {t.overview.imported(imported.board.name, imported.skipped)}{' '}
          <TextLink to={`/b/${imported.board.id}`}>
            {t.overview.openBoard}
          </TextLink>
        </Alert>
      )}
      {duplicating.error && (
        <Alert variant="destructive">{duplicating.error}</Alert>
      )}

      {folders.length > 0 && (
        <ul
          aria-label={t.overview.folders}
          className="grid grid-cols-[repeat(auto-fill,minmax(13rem,1fr))] gap-3"
        >
          {folders.map((entry) => (
            <FolderTile
              key={entry.id}
              folder={entry}
              boardCount={entry.boards ?? 0}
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
          aria-label={t.overview.boards}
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

      {ready && boards.length < total && (
        <div className="flex flex-col items-center gap-2">
          <p className="text-sm text-muted-foreground" role="status">
            {t.overview.shown(boards.length, total)}
          </p>
          <Button
            variant="outline"
            disabled={pages.status === 'ready' && pages.more}
            aria-busy={(pages.status === 'ready' && pages.more) || undefined}
            onClick={pages.showMore}
          >
            {t.overview.showMore}
          </Button>
          {pages.status === 'ready' && pages.moreError && (
            <Alert variant="destructive">{pages.moreError}</Alert>
          )}
        </div>
      )}

      {ready && boards.length === 0 && searching && (
        <p className="text-sm text-muted-foreground">
          {t.overview.noMatch(searched)}
        </p>
      )}
      {ready && boards.length === 0 && !searching && nothingAtAll && (
        <div className="surface flex flex-col items-center gap-3 px-6 py-12 text-center">
          <h2 className="text-lg font-semibold">{t.overview.noneTitle}</h2>
          <p className="max-w-sm text-sm text-muted-foreground">
            {t.overview.noneExplained}
          </p>
          <Button
            onClick={(event) =>
              setRequest({ kind: 'new-board', opener: event.currentTarget })
            }
          >
            <Icon path={mdiPlus} />
            {t.overview.createBoard}
          </Button>
        </div>
      )}
      {ready &&
        boards.length === 0 &&
        !searching &&
        !nothingAtAll &&
        folders.length === 0 && (
          <p className="text-sm text-muted-foreground">
            {t.overview.empty[view]}
          </p>
        )}

      {request?.kind === 'miro' && (
        <MiroImportDialog
          importer={miro}
          outcome={request.outcome}
          opener={request.opener}
          onClose={() => setRequest(null)}
        />
      )}
      {request?.kind === 'new-board' && (
        <NameDialog
          title={t.overview.newBoard}
          initialName={t.overview.untitled}
          submitLabel={t.templates.createBoard}
          footer={
            <TextLink to="/templates" className="text-sm">
              {t.overview.fromTemplate}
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
          title={t.overview.newFolder}
          submitLabel={t.overview.createFolder}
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
          title={t.overview.renameBoard}
          initialName={request.board.name}
          submitLabel={t.boards.menu.rename}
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
          title={t.boards.menu.publish}
          explanation={t.overview.publishExplained}
          initialName={request.board.name}
          submitLabel={t.overview.publish}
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
          title={t.overview.updateTitle(request.board.name)}
          confirmLabel={t.boards.menu.updateTemplate}
          tone="default"
          opener={request.opener}
          onClose={close}
          onConfirm={async () => {
            await updateTemplate(request.board.templateId!)
          }}
        >
          {t.overview.updateExplained}
        </ConfirmDialog>
      )}
      {request?.kind === 'move' && (
        <MoveDialog
          name={request.board.name}
          current={request.board.folderId}
          folders={
            request.board.viaFolder
              ? sharedBy(allFolders, request.board.owner.id)
              : ownFolders
          }
          topLevel={!request.board.viaFolder}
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
          title={t.overview.deleteTitle(request.board.name)}
          confirmLabel={t.boards.settings.toTrash}
          opener={request.opener}
          onClose={close}
          onConfirm={async () => {
            await deleteBoard(request.board.id)
            await reload()
          }}
        >
          {t.boards.settings.deleteExplained}
        </ConfirmDialog>
      )}
      {request?.kind === 'leave' && (
        <ConfirmDialog
          title={t.overview.leaveTitle(request.board.name)}
          confirmLabel={t.boards.settings.leave}
          opener={request.opener}
          onClose={close}
          onConfirm={async () => {
            await removeMember(request.board.id, account.id)
            await reload()
          }}
        >
          {t.boards.settings.leaveExplained}
        </ConfirmDialog>
      )}
      {request?.kind === 'rename-folder' && (
        <NameDialog
          title={t.overview.renameFolder}
          initialName={request.folder.name}
          submitLabel={t.boards.menu.rename}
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
          folders={
            request.folder.owner
              ? sharedBy(allFolders, request.folder.owner.id)
              : ownFolders
          }
          topLevel={!request.folder.owner}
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
          title={t.overview.leaveFolderTitle(request.folder.name)}
          confirmLabel={t.boards.folder.leave}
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
          {t.overview.leaveFolderExplained}
        </ConfirmDialog>
      )}
      {request?.kind === 'delete-folder' && (
        <ConfirmDialog
          title={t.overview.deleteFolderTitle(request.folder.name)}
          confirmLabel={t.overview.deleteFolder}
          opener={request.opener}
          onClose={close}
          onConfirm={async () => {
            await deleteFolder(request.folder.id)
            await reload()
          }}
        >
          {t.overview.deleteFolderExplained(
            (request.folder.parentId === null
              ? undefined
              : pathTo(allFolders, request.folder.parentId).at(-1)?.name) ??
              t.nav.allBoards,
          )}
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
