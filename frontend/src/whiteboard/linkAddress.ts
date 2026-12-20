/** The longest address a link card keeps, as the server checks it. */
export const LINK_URL_MAX = 2000

/**
 * The address as a link card keeps it: trimmed, http or https, with a host and
 * without user information; or null for anything else, such as `javascript:`.
 * The server checks the same.
 */
export function webAddress(text: string): string | null {
  const trimmed = text.trim()
  if (
    trimmed === '' ||
    trimmed.length > LINK_URL_MAX ||
    /\s/.test(trimmed) ||
    !/^https?:\/\/[^/?#]/i.test(trimmed)
  ) {
    return null
  }
  let url: URL
  try {
    url = new URL(trimmed)
  } catch {
    return null
  }
  if (
    (url.protocol !== 'http:' && url.protocol !== 'https:') ||
    url.hostname === '' ||
    url.username !== '' ||
    url.password !== '' ||
    /^[a-z]+:\/\/[^/?#]*@/i.test(trimmed)
  ) {
    return null
  }
  return trimmed
}

/** The host of an address without a leading `www.`, or the address itself if it has none. */
export function hostOf(address: string): string {
  try {
    return new URL(address).hostname.replace(/^www\./, '')
  } catch {
    return address
  }
}
