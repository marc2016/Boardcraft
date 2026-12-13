import { useT } from '@/i18n/LanguageContext'
import { useEffect, useState } from 'react'
import { useParams } from 'react-router'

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
import AppShell from '@/shell/AppShell'
import { BoardScreen } from '@/whiteboard/BoardScreen'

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
 * The page of one board. A board that can be shown fills the window; a board
 * that cannot is explained inside the shell, like every other page.
 */
export default function BoardPage() {
  const { boardId = '' } = useParams()
  return <Board key={boardId} boardId={boardId} />
}

function Board({ boardId }: { boardId: string }) {
  const t = useT()
  const [state, setState] = useState<State>({ status: 'loading' })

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

  if (state.status === 'ready') {
    return (
      <BoardScreen
        board={state.board}
        onGone={() => setState({ status: 'missing' })}
      />
    )
  }
  if (state.status === 'loading') {
    return (
      <p
        role="status"
        className="flex min-h-svh items-center justify-center text-sm text-muted-foreground"
      >
        {t.board.screen.loading}
      </p>
    )
  }
  return (
    <AppShell>
      {state.status === 'missing' ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 py-6 text-center">
          <h1 className="text-2xl font-semibold tracking-tight">
            {t.board.screen.notFound}
          </h1>
          <p className="max-w-sm text-sm text-muted-foreground">
            {t.board.screen.notFoundExplained}
          </p>
          <Button asChild>
            <TextLink
              to="/"
              className="text-primary-foreground hover:no-underline"
            >
              {t.overview.backToAll}
            </TextLink>
          </Button>
        </div>
      ) : (
        <div className="surface m-2 flex flex-col items-start gap-3 p-4 md:m-4">
          <Alert variant="destructive">{state.message}</Alert>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setState({ status: 'loading' })
              void load(boardId).then(setState)
            }}
          >
            {t.common.tryAgain}
          </Button>
        </div>
      )}
    </AppShell>
  )
}
