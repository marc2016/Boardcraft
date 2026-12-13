import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'

import { atLeast } from '@/boards/roles'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  acceptInvitation,
  ApiError,
  fetchInvitation,
  type Invitation,
} from '@/lib/api'
import { describeError } from '@/lib/errors'
import { useAction } from '@/lib/useAction'
import { useT } from '@/i18n/LanguageContext'

type State =
  | { status: 'loading' }
  | { status: 'invalid' }
  | { status: 'failed'; message: string }
  | { status: 'ready'; invitation: Invitation }

/**
 * Where an invite link leads. It says what the link invites to; the person
 * becomes a member only by pressing the button.
 */
export default function JoinPage() {
  const { token = '' } = useParams()
  const t = useT()
  const navigate = useNavigate()
  const [state, setState] = useState<State>({ status: 'loading' })
  const { pending, error, run } = useAction()

  useEffect(() => {
    const controller = new AbortController()
    fetchInvitation(token, controller.signal)
      .then((invitation) => setState({ status: 'ready', invitation }))
      .catch((failure: unknown) => {
        if (controller.signal.aborted) {
          return
        }
        setState(
          failure instanceof ApiError && failure.status === 404
            ? { status: 'invalid' }
            : { status: 'failed', message: describeError(failure) },
        )
      })
    return () => controller.abort()
  }, [token])

  function join() {
    void run(async () => {
      const { boardId, folderId } = await acceptInvitation(token)
      await navigate(folderId ? `/folders/${folderId}` : `/b/${boardId}`, {
        replace: true,
      })
    })
  }

  return (
    <div className="flex flex-1 items-center justify-center py-6">
      <Card className="w-full max-w-md">
        {state.status === 'loading' && (
          <CardContent>
            <p role="status" className="text-sm text-muted-foreground">
              {t.join.loading}
            </p>
          </CardContent>
        )}
        {state.status === 'invalid' && (
          <>
            <CardHeader>
              <CardTitle>
                <h1 className="text-xl">{t.join.invalid}</h1>
              </CardTitle>
              <CardDescription>{t.join.invalidExplained}</CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild variant="outline">
                <Link to="/">{t.join.goToBoards}</Link>
              </Button>
            </CardContent>
          </>
        )}
        {state.status === 'failed' && (
          <CardContent>
            <Alert variant="destructive">{state.message}</Alert>
          </CardContent>
        )}
        {state.status === 'ready' && (
          <Invitation
            invitation={state.invitation}
            pending={pending}
            error={error}
            onJoin={join}
          />
        )}
      </Card>
    </div>
  )
}

function Invitation({
  invitation,
  pending,
  error,
  onJoin,
}: {
  invitation: Invitation
  pending: boolean
  error: string | null
  onJoin: () => void
}) {
  const { boardId, boardName, ownerName, role, currentRole } = invitation
  const t = useT()
  const folder = invitation.kind === 'folder'
  const name = folder ? (invitation.folderName ?? '') : boardName
  const target = folder ? `/folders/${invitation.folderId}` : `/b/${boardId}`
  const words = folder ? t.join.folder : t.join

  // The link would not give this person more than they have.
  if (currentRole && atLeast(currentRole, role)) {
    return (
      <>
        <CardHeader>
          <CardDescription>{t.join.alreadyMember}</CardDescription>
          <CardTitle>
            <h1 className="text-xl">{name}</h1>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Button asChild>
            <Link to={target}>
              {folder ? t.join.folder.open : t.join.openBoard}
            </Link>
          </Button>
        </CardContent>
      </>
    )
  }

  return (
    <>
      <CardHeader>
        <CardDescription>{words.invites(ownerName)}</CardDescription>
        <CardTitle>
          <h1 className="text-xl">{name}</h1>
        </CardTitle>
      </CardHeader>
      <CardContent className="grid gap-4">
        <p className="text-sm">
          {currentRole ? words.upgrade(currentRole, role) : words.asRole[role]}
        </p>
        {error && <Alert variant="destructive">{error}</Alert>}
        <div className="flex gap-2">
          <Button disabled={pending} onClick={onJoin}>
            {words.join}
          </Button>
          <Button asChild variant="ghost">
            <Link to="/">{t.auth.notNow}</Link>
          </Button>
        </div>
      </CardContent>
    </>
  )
}
