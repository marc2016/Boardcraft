import { useEffect, useState } from 'react'

import { ConfirmDialog } from '@/boards/ConfirmDialog'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  deleteBoardForGood,
  fetchTrash,
  restoreBoard,
  type TrashedBoard,
} from '@/lib/api'
import { describeError } from '@/lib/errors'
import { formatDate } from '@/lib/format'
import { useAction } from '@/lib/useAction'
import { useT } from '@/i18n/LanguageContext'

type Loaded = { boards: TrashedBoard[] } | { failure: string }

async function load(signal?: AbortSignal): Promise<Loaded> {
  try {
    return { boards: await fetchTrash(signal) }
  } catch (problem) {
    return { failure: describeError(problem) }
  }
}

/** The boards the person deleted. They wait here for 30 days. */
export default function TrashPage() {
  const t = useT()
  const [boards, setBoards] = useState<TrashedBoard[] | null>(null)
  const [failure, setFailure] = useState<string | null>(null)
  const [asking, setAsking] = useState<{
    board: TrashedBoard
    opener: HTMLElement
  } | null>(null)
  const { pending, error, run } = useAction()

  function show(result: Loaded) {
    if ('boards' in result) {
      setBoards(result.boards)
      setFailure(null)
    } else {
      setFailure(result.failure)
    }
  }
  const reload = async () => show(await load())

  useEffect(() => {
    const controller = new AbortController()
    void load(controller.signal).then((result) => {
      if (!controller.signal.aborted) {
        show(result)
      }
    })
    return () => controller.abort()
  }, [])

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-1 py-4 md:px-6 md:py-6">
      <header className="grid gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          {t.nav.trash}
        </h1>
        <p className="text-sm text-muted-foreground">
          {t.trash.intro}
        </p>
      </header>
      {failure && (
        <div className="surface flex flex-col items-start gap-3 p-4">
          <Alert variant="destructive">{failure}</Alert>
          <Button variant="outline" size="sm" onClick={() => void reload()}>
            {t.common.tryAgain}
          </Button>
        </div>
      )}
      {error && (
        <div className="surface p-4">
          <Alert variant="destructive">{error}</Alert>
        </div>
      )}
      {boards === null && !failure && (
        <p role="status" className="text-sm text-muted-foreground">
          {t.common.loading}
        </p>
      )}
      {boards?.length === 0 && (
        <p className="text-sm text-muted-foreground">{t.trash.empty}</p>
      )}
      {boards && boards.length > 0 && (
        <ul aria-label={t.trash.list} className="surface divide-y">
          {boards.map((board) => (
            <li
              key={board.id}
              className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3"
            >
              <div className="mr-auto min-w-0">
                <p className="truncate text-sm font-semibold">{board.name}</p>
                <p className="text-xs text-muted-foreground">
                  {t.trash.dates(
                    formatDate(board.deletedAt),
                    formatDate(board.purgeAt),
                  )}
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                disabled={pending}
                aria-label={t.trash.restoreNamed(board.name)}
                onClick={() =>
                  void run(async () => {
                    await restoreBoard(board.id)
                    await reload()
                  })
                }
              >
                {t.trash.restore}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="text-destructive hover:text-destructive"
                aria-label={t.trash.deleteNamed(board.name)}
                onClick={(event) =>
                  setAsking({ board, opener: event.currentTarget })
                }
              >
                {t.trash.delete}
              </Button>
            </li>
          ))}
        </ul>
      )}
      {asking && (
        <ConfirmDialog
          title={t.trash.deleteTitle(asking.board.name)}
          confirmLabel={t.trash.delete}
          opener={asking.opener}
          onClose={() => setAsking(null)}
          onConfirm={async () => {
            await deleteBoardForGood(asking.board.id)
            await reload()
          }}
        >
          {t.trash.deleteExplained}
        </ConfirmDialog>
      )}
    </div>
  )
}
