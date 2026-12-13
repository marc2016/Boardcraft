import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'

import { useAccount } from '@/auth/AuthContext'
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
  ApiError,
  decideConnectRequest,
  fetchConnectRequest,
  type ConnectRequest,
} from '@/lib/api'
import { describeError } from '@/lib/errors'
import { useAction } from '@/lib/useAction'

const SCOPE_SENTENCES: Record<string, string> = {
  'boards:read': 'See the boards you can open and everything on them',
  'boards:write':
    'Create, change, move and delete elements on boards you may edit',
  offline_access: 'Stay connected until you disconnect it',
}

type State =
  | { status: 'loading' }
  | { status: 'invalid' }
  | { status: 'failed'; message: string }
  | { status: 'ready'; request: ConnectRequest }

/**
 * Where an assistant sends a person who connects it: it says which app asks
 * and what it may do, and sends the person back with the answer.
 */
export default function ConnectPage() {
  const { requestId = '' } = useParams()
  const account = useAccount()
  const [state, setState] = useState<State>({ status: 'loading' })
  const { pending, error, run } = useAction()

  useEffect(() => {
    const controller = new AbortController()
    fetchConnectRequest(requestId, controller.signal)
      .then((request) => setState({ status: 'ready', request }))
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
  }, [requestId])

  function decide(allow: boolean) {
    void run(async () => {
      const { redirect } = await decideConnectRequest(requestId, allow)
      window.location.assign(redirect)
    })
  }

  return (
    <div className="flex flex-1 items-center justify-center py-6">
      <Card className="w-full max-w-md">
        {state.status === 'loading' && (
          <CardContent>
            <p role="status" className="text-sm text-muted-foreground">
              Loading…
            </p>
          </CardContent>
        )}
        {state.status === 'invalid' && (
          <>
            <CardHeader>
              <CardTitle>
                <h1 className="text-xl">This request has expired</h1>
              </CardTitle>
              <CardDescription>
                Start connecting again in the app that sent you here.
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
          <>
            <CardHeader>
              <CardDescription>Connect an assistant</CardDescription>
              <CardTitle>
                <h1 className="text-xl">
                  {state.request.clientName} wants to use your boards
                </h1>
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4">
              <p className="text-sm">
                {state.request.clientChecked
                  ? `The name is confirmed by ${new URL(state.request.clientId).host}.`
                  : 'The app gave this name itself; Boardcraft cannot confirm it.'}{' '}
                After you agree, you return to{' '}
                <strong>{state.request.returnsTo}</strong>.
              </p>
              <div className="grid gap-1.5">
                <p className="text-sm font-medium">
                  As {account.name}, it may:
                </p>
                <ul className="list-disc pl-5 text-sm">
                  {state.request.scopes.map((scope) => (
                    <li key={scope}>{SCOPE_SENTENCES[scope] ?? scope}</li>
                  ))}
                </ul>
                <p className="text-sm text-muted-foreground">
                  It never gets more rights than you have on a board. You can
                  disconnect it at any time in the settings.
                </p>
              </div>
              {error && <Alert variant="destructive">{error}</Alert>}
              <div className="flex gap-2">
                <Button disabled={pending} onClick={() => decide(true)}>
                  Allow
                </Button>
                <Button
                  variant="ghost"
                  disabled={pending}
                  onClick={() => decide(false)}
                >
                  Deny
                </Button>
              </div>
            </CardContent>
          </>
        )}
      </Card>
    </div>
  )
}
