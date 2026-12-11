import { useEffect, useState } from 'react'
import { mdiAccountMultipleOutline, mdiChevronLeft } from '@mdi/js'
import { useNavigate, useParams } from 'react-router'

import { BoardSettingsDialog } from '@/boards/BoardSettingsDialog'
import { ROLE_LABEL } from '@/boards/roles'
import { Icon } from '@/components/Icon'
import { TextLink } from '@/components/TextLink'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  ApiError,
  fetchBoard,
  reportBoardOpened,
  type BoardDetails,
} from '@/lib/api'
import { describeError } from '@/lib/errors'

type State =
  | { status: 'loading' }
  | { status: 'missing' }
  | { status: 'failed'; message: string }
  | { status: 'ready'; board: BoardDetails }

async function load(boardId: string, signal?: AbortSignal): Promise<State> {
  try {
    return { status: 'ready', board: await fetchBoard(boardId, signal) }
  } catch (failure) {
    // Not a member, in the trash or never there: all the same to the person.
    return failure instanceof ApiError && failure.status === 404
      ? { status: 'missing' }
      : { status: 'failed', message: describeError(failure) }
  }
}

/**
 * The page of one board. The canvas follows with the next step of Boardcraft;
 * until then the page shows the board's name and the way to share it.
 */
export default function BoardPage() {
  const { boardId = '' } = useParams()
  const navigate = useNavigate()
  const [state, setState] = useState<State>({ status: 'loading' })
  const [sharing, setSharing] = useState<HTMLElement | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    void load(boardId, controller.signal).then((next) => {
      if (controller.signal.aborted) {
        return
      }
      setState(next)
      if (next.status === 'ready') {
        // For "last opened" and the view "Recent". Nothing depends on the answer.
        reportBoardOpened(boardId).catch(() => undefined)
      }
    })
    return () => controller.abort()
  }, [boardId])

  const reload = async () => setState(await load(boardId))

  if (state.status === 'loading') {
    return (
      <p role="status" className="p-6 text-sm text-muted-foreground">
        Loading board…
      </p>
    )
  }
  if (state.status === 'missing') {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 py-6 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">
          Board not found
        </h1>
        <p className="max-w-sm text-sm text-muted-foreground">
          This board does not exist, or you are not a member of it.
        </p>
        <Button asChild>
          <TextLink
            to="/"
            className="text-primary-foreground hover:no-underline"
          >
            Back to all boards
          </TextLink>
        </Button>
      </div>
    )
  }
  if (state.status === 'failed') {
    return (
      <div className="surface m-2 flex flex-col items-start gap-3 p-4 md:m-4">
        <Alert variant="destructive">{state.message}</Alert>
        <Button variant="outline" size="sm" onClick={() => void reload()}>
          Try again
        </Button>
      </div>
    )
  }

  const { board } = state
  return (
    <div className="flex flex-1 flex-col gap-4 px-1 py-4 md:px-4 md:py-6">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-3">
        <div className="mr-auto min-w-0">
          <TextLink
            to="/"
            className="inline-flex items-center gap-0.5 text-sm font-normal text-muted-foreground"
          >
            <Icon path={mdiChevronLeft} />
            All boards
          </TextLink>
          <h1 className="truncate text-2xl font-semibold tracking-tight">
            {board.name}
          </h1>
        </div>
        <span className="rounded-full border bg-white/70 px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
          {ROLE_LABEL[board.role]}
        </span>
        <Button onClick={(event) => setSharing(event.currentTarget)}>
          <Icon path={mdiAccountMultipleOutline} />
          Share
        </Button>
      </header>
      <div className="surface flex flex-1 flex-col items-center justify-center gap-2 px-6 py-16 text-center">
        <h2 className="text-lg font-semibold">The canvas is on its way</h2>
        <p className="max-w-md text-sm text-muted-foreground">
          Notes, shapes, arrows and working on them together arrive with the
          next step of Boardcraft. Until then you can already name this board
          and decide who is on it.
        </p>
      </div>
      {sharing && (
        <BoardSettingsDialog
          boardId={board.id}
          opener={sharing}
          onClose={() => setSharing(null)}
          onChanged={() => void reload()}
          onGone={() => void navigate('/', { replace: true })}
        />
      )}
    </div>
  )
}
