import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'

import { atLeast, ROLE_ABILITY, ROLE_LABEL } from '@/boards/roles'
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
      const { boardId } = await acceptInvitation(token)
      await navigate(`/b/${boardId}`, { replace: true })
    })
  }

  return (
    <div className="flex flex-1 items-center justify-center py-6">
      <Card className="w-full max-w-md">
        {state.status === 'loading' && (
          <CardContent>
            <p role="status" className="text-sm text-muted-foreground">
              Loading invitation…
            </p>
          </CardContent>
        )}
        {state.status === 'invalid' && (
          <>
            <CardHeader>
              <CardTitle>
                <h1 className="text-xl">This invite link is no longer valid</h1>
              </CardTitle>
              <CardDescription>
                It was revoked, or the board is gone. Ask the owner of the board
                for a new link.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild variant="outline">
                <Link to="/">Go to your boards</Link>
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

  // The link would not give this person more than they have.
  if (currentRole && atLeast(currentRole, role)) {
    return (
      <>
        <CardHeader>
          <CardDescription>You are already a member of</CardDescription>
          <CardTitle>
            <h1 className="text-xl">{boardName}</h1>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Button asChild>
            <Link to={`/b/${boardId}`}>Open board</Link>
          </Button>
        </CardContent>
      </>
    )
  }

  return (
    <>
      <CardHeader>
        <CardDescription>{ownerName} invites you to the board</CardDescription>
        <CardTitle>
          <h1 className="text-xl">{boardName}</h1>
        </CardTitle>
      </CardHeader>
      <CardContent className="grid gap-4">
        <p className="text-sm">
          {currentRole
            ? `You are a ${ROLE_LABEL[currentRole].toLowerCase()} of this board. This link makes you an ${ROLE_LABEL[role].toLowerCase()}.`
            : `As ${role === 'editor' ? 'an' : 'a'} ${ROLE_LABEL[role].toLowerCase()} you can ${ROLE_ABILITY[role]} the board.`}
        </p>
        {error && <Alert variant="destructive">{error}</Alert>}
        <div className="flex gap-2">
          <Button disabled={pending} onClick={onJoin}>
            Join board
          </Button>
          <Button asChild variant="ghost">
            <Link to="/">Not now</Link>
          </Button>
        </div>
      </CardContent>
    </>
  )
}
