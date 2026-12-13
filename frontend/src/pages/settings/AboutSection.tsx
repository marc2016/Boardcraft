import { useEffect, useState } from 'react'

import { fetchAppInfo, type AppInfo } from '@/lib/api'
import { OWN_BUILD, versionsDiffer } from '@/lib/updates'
import { useT } from '@/i18n/LanguageContext'

import { SettingsSection } from './SettingsSection'

/** Which Boardcraft this is, so that a deployment can be checked in the browser. */
export function AboutSection() {
  const t = useT()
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
    <SettingsSection title={t.settings.about.title}>
      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 text-sm">
        <dt className="text-muted-foreground">{t.settings.about.product}</dt>
        <dd>{t.settings.about.productName}</dd>
        {info && versionsDiffer(OWN_BUILD, info.version) ? (
          <>
            <dt className="text-muted-foreground">{t.versions.webApp}</dt>
            <dd className="font-mono">{OWN_BUILD.version}</dd>
            <dt className="text-muted-foreground">{t.versions.server}</dt>
            <dd className="font-mono">{info.version}</dd>
            <dd className="col-span-2 text-muted-foreground">
              {t.settings.about.differ}
            </dd>
          </>
        ) : (
          <>
            <dt className="text-muted-foreground">{t.versions.version}</dt>
            <dd className="font-mono">{info ? info.version : '…'}</dd>
          </>
        )}
        {info && info.commit !== 'unknown' && (
          <>
            <dt className="text-muted-foreground">{t.settings.about.commit}</dt>
            <dd className="font-mono">{info.commit.slice(0, 7)}</dd>
          </>
        )}
      </dl>
    </SettingsSection>
  )
}
