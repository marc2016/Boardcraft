import { useEffect, useState } from 'react'
import { CircleAlert, CircleCheck, LoaderCircle } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { fetchAppInfo, type AppInfo } from '@/lib/api'

type ServerState =
  | { status: 'loading' }
  | { status: 'connected'; info: AppInfo }
  | { status: 'unreachable' }

export default function StartPage() {
  const [server, setServer] = useState<ServerState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    fetchAppInfo(controller.signal)
      .then((info) => setServer({ status: 'connected', info }))
      .catch(() => {
        if (!controller.signal.aborted) {
          setServer({ status: 'unreachable' })
        }
      })
    return () => controller.abort()
  }, [attempt])

  function retry() {
    setServer({ status: 'loading' })
    setAttempt((current) => current + 1)
  }

  return (
    <main className="flex min-h-svh items-center justify-center bg-muted p-6">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>
            <h1 className="text-2xl tracking-tight">Boardcraft</h1>
          </CardTitle>
          <CardDescription>
            A collaborative real-time whiteboard.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ServerStatus server={server} onRetry={retry} />
        </CardContent>
      </Card>
    </main>
  )
}

function ServerStatus({
  server,
  onRetry,
}: {
  server: ServerState
  onRetry: () => void
}) {
  if (server.status === 'loading') {
    return (
      <p
        role="status"
        className="flex items-center gap-2 text-sm text-muted-foreground"
      >
        <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
        Connecting to server…
      </p>
    )
  }

  if (server.status === 'unreachable') {
    return (
      <div className="flex flex-col items-start gap-3">
        <p role="alert" className="flex items-center gap-2 text-sm">
          <CircleAlert className="size-4 text-destructive" aria-hidden="true" />
          Server not reachable
        </p>
        <Button variant="outline" size="sm" onClick={onRetry}>
          Try again
        </Button>
      </div>
    )
  }

  const { version, commit } = server.info
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
      <dt className="text-muted-foreground">Server</dt>
      <dd className="flex items-center gap-2">
        <CircleCheck className="size-4 text-green-600" aria-hidden="true" />
        Connected
      </dd>
      <dt className="text-muted-foreground">Version</dt>
      <dd className="font-mono">{version}</dd>
      {commit !== 'unknown' && (
        <>
          <dt className="text-muted-foreground">Commit</dt>
          <dd className="font-mono">{commit.slice(0, 7)}</dd>
        </>
      )}
    </dl>
  )
}
