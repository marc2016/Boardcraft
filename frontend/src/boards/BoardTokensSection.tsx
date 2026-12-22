import { useEffect, useState } from 'react'
import { mdiShieldKeyOutline } from '@mdi/js'

import { Icon } from '@/components/Icon'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import { useT } from '@/i18n/LanguageContext'
import {
  createBoardToken,
  fetchBoardTokens,
  revokeBoardToken,
  type BoardToken,
  type BoardTokens,
  type Role,
} from '@/lib/api'
import { useAction } from '@/lib/useAction'
import {
  ApiAddress,
  CreatedDialog,
  NewTokenForm,
} from '@/pages/settings/AssistantsSection'
import { accessName, tokenTimes } from '@/pages/settings/tokens'

/**
 * Tokens that reach this board alone, for scripts and assistants: everybody on
 * the board makes and sees their own, owners see and revoke everybody's.
 */
export function BoardTokensSection({
  boardId,
  role,
}: {
  boardId: string
  role: Role
}) {
  const t = useT()
  const s = t.boards.settings.tokens
  const a = t.settings.assistants
  const [overview, setOverview] = useState<BoardTokens | null>(null)
  const [created, setCreated] = useState<string | null>(null)
  const [revoking, setRevoking] = useState<BoardToken | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    fetchBoardTokens(boardId, controller.signal)
      .then(setOverview)
      // A server before board tokens has none to show: the section stays away.
      .catch(() => undefined)
    return () => controller.abort()
  }, [boardId])

  if (overview === null) {
    return null
  }
  return (
    <section className="grid gap-3" aria-labelledby="board-tokens-title">
      <h3 id="board-tokens-title" className="text-sm font-semibold">
        {s.title}
      </h3>
      {!overview.api && !overview.mcp && <Alert>{s.off}</Alert>}
      {(overview.api || overview.mcp) && (
        <>
          <p className="text-sm text-muted-foreground">
            {s.explained}
            {overview.all && <> {s.ownerExplained}</>}
          </p>
          {overview.api && <ApiAddress address={overview.address} />}
          {overview.tokens.length === 0 ? (
            <p className="text-sm text-muted-foreground">{s.none}</p>
          ) : (
            <ul aria-label={s.title} className="grid gap-2">
              {overview.tokens.map((token) => (
                <li
                  key={token.id}
                  className="flex items-center gap-3 rounded-md border px-3 py-2.5"
                >
                  <Icon
                    path={mdiShieldKeyOutline}
                    className="size-5 text-muted-foreground"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{token.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {[
                        accessName(t, token.scope),
                        ...(overview.all ? [s.by(token.accountName)] : []),
                        ...tokenTimes(t, token),
                      ].join(' · ')}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={a.revokeNamed(token.name)}
                    onClick={() => setRevoking(token)}
                  >
                    {a.revoke}
                  </Button>
                </li>
              ))}
            </ul>
          )}
          {role === 'viewer' && (
            <p className="text-sm text-muted-foreground">{s.readOnlyRole}</p>
          )}
          <NewTokenForm
            readOnly={role === 'viewer'}
            create={async (input) => {
              const answer = await createBoardToken(boardId, input)
              setOverview(answer.overview)
              setCreated(answer.token)
            }}
          />
        </>
      )}
      <CreatedDialog token={created} onClose={() => setCreated(null)} />
      <RevokeDialog
        boardId={boardId}
        token={revoking}
        onClose={() => setRevoking(null)}
        onRevoked={(gone) =>
          setOverview((current) =>
            current
              ? {
                  ...current,
                  tokens: current.tokens.filter((one) => one.id !== gone.id),
                }
              : current,
          )
        }
      />
    </section>
  )
}

function RevokeDialog({
  boardId,
  token,
  onClose,
  onRevoked,
}: {
  boardId: string
  token: BoardToken | null
  onClose: () => void
  onRevoked: (token: BoardToken) => void
}) {
  const t = useT()
  const a = t.settings.assistants
  const { pending, error, setError, run } = useAction()

  return (
    <Dialog
      open={token !== null}
      onOpenChange={(open) => {
        if (!open) {
          setError(null)
          onClose()
        }
      }}
    >
      {token && (
        <DialogContent>
          <DialogTitle>{a.revokeTitle}</DialogTitle>
          <DialogDescription>{a.endText(token.name)}</DialogDescription>
          {error && <Alert variant="destructive">{error}</Alert>}
          <div className="flex justify-end gap-2">
            <DialogClose asChild>
              <Button variant="ghost">{t.common.cancel}</Button>
            </DialogClose>
            <Button
              variant="destructive"
              disabled={pending}
              onClick={() =>
                void run(async () => {
                  await revokeBoardToken(boardId, token.id)
                  onRevoked(token)
                  onClose()
                })
              }
            >
              {a.revokeToken}
            </Button>
          </div>
        </DialogContent>
      )}
    </Dialog>
  )
}
