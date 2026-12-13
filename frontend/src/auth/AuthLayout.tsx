import { useEffect, useState } from 'react'
import { Outlet } from 'react-router'

import { fetchAppInfo } from '@/lib/api'
import { OWN_BUILD, versionsDiffer } from '@/lib/updates'
import { useT } from '@/i18n/LanguageContext'

import { AuthFrame } from './AuthFrame'

/** The layout of the pages before sign-in; it also shows the running version. */
export default function AuthLayout() {
  const [version, setVersion] = useState<string | null>(null)
  const t = useT()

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
            // On the backdrop's colour, so that no line of the grid runs through the text.
            <span className="rounded-sm bg-background px-1.5 py-0.5">
              {versionsDiffer(OWN_BUILD, version) ? (
                <>
                  {t.versions.webApp}{' '}
                  <span className="font-mono">{OWN_BUILD.version}</span> ·{' '}
                  {t.versions.server}{' '}
                  <span className="font-mono">{version}</span> ·{' '}
                  {t.versions.differ}
                </>
              ) : (
                <>
                  {t.versions.version}{' '}
                  <span className="font-mono">{version}</span>
                </>
              )}
            </span>
          )}
        </p>
      }
    >
      <Outlet />
    </AuthFrame>
  )
}
