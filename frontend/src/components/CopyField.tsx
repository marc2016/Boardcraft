import { useState } from 'react'
import { mdiCheck, mdiContentCopy } from '@mdi/js'

import { Icon } from '@/components/Icon'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useT } from '@/i18n/LanguageContext'

/** A value to pass on, with a button that copies it. */
export function CopyField({ label, value }: { label: string; value: string }) {
  const t = useT()
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle')

  function copy() {
    navigator.clipboard.writeText(value).then(
      () => setState('copied'),
      () => setState('failed'),
    )
  }

  return (
    <div className="grid gap-1.5">
      <div className="flex gap-2">
        <Input
          readOnly
          aria-label={label}
          value={value}
          onFocus={(event) => event.target.select()}
          className="font-mono text-xs"
        />
        <Button variant="outline" onClick={copy}>
          <Icon path={state === 'copied' ? mdiCheck : mdiContentCopy} />
          {state === 'copied' ? t.common.copied : t.common.copy}
        </Button>
      </div>
      {state === 'failed' && (
        <p role="alert" className="text-xs text-destructive">
          {t.common.copyFailed}
        </p>
      )}
    </div>
  )
}
