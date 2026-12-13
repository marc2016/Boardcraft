import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'

import { useAccount } from '@/auth/AuthContext'
import { useT } from '@/i18n/LanguageContext'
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
  const t = useT()
  const scopeSentences: Record<string, string> = {
    'boards:read': t.connect.read,
    'boards:write': t.connect.write,
    offline_access: t.connect.offline,
  }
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
              {t.common.loading}
            </p>
          </CardContent>
        )}
        {state.status === 'invalid' && (
          <>
            <CardHeader>
              <CardTitle>
                <h1 className="text-xl">{t.connect.expired}</h1>
              </CardTitle>
              <CardDescription>{t.connect.expiredText}</CardDescription>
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
          <>
            <CardHeader>
              <CardDescription>{t.connect.kicker}</CardDescription>
              <CardTitle>
                <h1 className="text-xl">
                  {t.connect.wants(state.request.clientName)}
                </h1>
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4">
              <p className="text-sm">
                {state.request.clientChecked
                  ? t.connect.checked(new URL(state.request.clientId).host)
                  : t.connect.unchecked}{' '}
                {t.connect.returnsTo} <strong>{state.request.returnsTo}</strong>
                .
              </p>
              <div className="grid gap-1.5">
                <p className="text-sm font-medium">
                  {t.connect.mayAs(account.name)}
                </p>
                <ul className="list-disc pl-5 text-sm">
                  {state.request.scopes.map((scope) => (
                    <li key={scope}>{scopeSentences[scope] ?? scope}</li>
                  ))}
                </ul>
                <p className="text-sm text-muted-foreground">
                  {t.connect.limits}
                </p>
              </div>
              {error && <Alert variant="destructive">{error}</Alert>}
              <div className="flex gap-2">
                <Button disabled={pending} onClick={() => decide(true)}>
                  {t.connect.allow}
                </Button>
                <Button
                  variant="ghost"
                  disabled={pending}
                  onClick={() => decide(false)}
                >
                  {t.connect.deny}
                </Button>
              </div>
            </CardContent>
          </>
        )}
      </Card>
    </div>
  )
}
