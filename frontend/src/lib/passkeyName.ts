/** A name that tells passkeys apart in the settings: the device it was made on. */
export function defaultPasskeyName(): string {
  const agent = navigator.userAgent
  const system = /iPhone|iPad/.test(agent)
    ? 'iPhone or iPad'
    : /Android/.test(agent)
      ? 'Android device'
      : /Mac OS X|Macintosh/.test(agent)
        ? 'Mac'
        : /Windows/.test(agent)
          ? 'Windows PC'
          : /Linux/.test(agent)
            ? 'Linux PC'
            : null
  return system ? `Passkey on ${system}` : 'Passkey'
}
