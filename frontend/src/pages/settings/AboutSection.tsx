import { useEffect, useState } from 'react'

import { fetchAppInfo, type AppInfo } from '@/lib/api'
import { OWN_BUILD, versionsDiffer } from '@/lib/updates'

import { SettingsSection } from './SettingsSection'

/** Which Boardcraft this is, so that a deployment can be checked in the browser. */
export function AboutSection() {
  const [info, setInfo] = useState<AppInfo | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    // Without an answer the section simply shows no version.
    fetchAppInfo(controller.signal)
      .then(setInfo)
      .catch(() => undefined)
    return () => controller.abort()
  }, [])

  return (
    <SettingsSection title="About">
      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 text-sm">
        <dt className="text-muted-foreground">Product</dt>
        <dd>Boardcraft, a collaborative real-time whiteboard</dd>
        {info && versionsDiffer(OWN_BUILD, info.version) ? (
          <>
            <dt className="text-muted-foreground">Web app</dt>
            <dd className="font-mono">{OWN_BUILD.version}</dd>
            <dt className="text-muted-foreground">Server</dt>
            <dd className="font-mono">{info.version}</dd>
            <dd className="col-span-2 text-muted-foreground">
              The web app and the server run different versions.
            </dd>
          </>
        ) : (
          <>
            <dt className="text-muted-foreground">Version</dt>
            <dd className="font-mono">{info ? info.version : '…'}</dd>
          </>
        )}
        {info && info.commit !== 'unknown' && (
          <>
            <dt className="text-muted-foreground">Commit</dt>
            <dd className="font-mono">{info.commit.slice(0, 7)}</dd>
          </>
        )}
      </dl>
    </SettingsSection>
  )
}
