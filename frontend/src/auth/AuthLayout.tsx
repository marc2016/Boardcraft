import { useEffect, useState } from 'react'
import { Outlet } from 'react-router'

import { fetchAppInfo } from '@/lib/api'

import { AuthFrame } from './AuthFrame'

/** The layout of the pages before sign-in; it also shows the running version. */
export default function AuthLayout() {
  const [version, setVersion] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    fetchAppInfo(controller.signal)
      .then((info) => setVersion(info.version))
      .catch(() => {
        // The version is a detail; the page works without it.
      })
    return () => controller.abort()
  }, [])

  return (
    <AuthFrame
      footer={
        <p className="min-h-5 text-xs text-muted-foreground">
          {version !== null && (
            <>
              Version <span className="font-mono">{version}</span>
            </>
          )}
        </p>
      }
    >
      <Outlet />
    </AuthFrame>
  )
}
