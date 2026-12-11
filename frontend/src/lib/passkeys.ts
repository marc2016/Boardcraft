/**
 * The browser's side of passkeys. The server sends and expects the JSON forms
 * defined by WebAuthn, which the browser converts itself.
 */

export function passkeysSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.PublicKeyCredential === 'function' &&
    typeof window.PublicKeyCredential.parseCreationOptionsFromJSON ===
      'function' &&
    typeof window.PublicKeyCredential.parseRequestOptionsFromJSON === 'function'
  )
}

/** Lets the person create a passkey; the result goes to the server as it is. */
export async function createPasskey(options: unknown): Promise<unknown> {
  const publicKey = PublicKeyCredential.parseCreationOptionsFromJSON(
    options as PublicKeyCredentialCreationOptionsJSON,
  )
  const credential = await navigator.credentials.create({ publicKey })
  return (credential as PublicKeyCredential).toJSON()
}

/** Lets the person choose one of their passkeys; the result goes to the server as it is. */
export async function getPasskey(options: unknown): Promise<unknown> {
  const publicKey = PublicKeyCredential.parseRequestOptionsFromJSON(
    options as PublicKeyCredentialRequestOptionsJSON,
  )
  const credential = await navigator.credentials.get({ publicKey })
  return (credential as PublicKeyCredential).toJSON()
}

/** Whether the person closed the browser's passkey dialog instead of using it. */
export function passkeyCancelled(error: unknown): boolean {
  return (
    error instanceof DOMException &&
    (error.name === 'NotAllowedError' || error.name === 'AbortError')
  )
}
