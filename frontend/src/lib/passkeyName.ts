import type { Messages } from '@/i18n'

/** A name that tells passkeys apart in the settings: the device it was made on. */
export function defaultPasskeyName(t: Messages): string {
  const agent = navigator.userAgent
  const system = /iPhone|iPad/.test(agent)
    ? t.passkeyName.iPhone
    : /Android/.test(agent)
      ? t.passkeyName.android
      : /Mac OS X|Macintosh/.test(agent)
        ? 'Mac'
        : /Windows/.test(agent)
          ? t.passkeyName.windows
          : /Linux/.test(agent)
            ? t.passkeyName.linux
            : null
  return system ? t.passkeyName.on(system) : t.passkeyName.passkey
}
