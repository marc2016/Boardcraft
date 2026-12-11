/**
 * Everything the web app asks the server. All calls go through `request`, which
 * speaks JSON, repeats the CSRF token from its cookie in a header and turns
 * error answers into an `ApiError`.
 */

/** Build information reported by the backend (`GET /api/info`). */
export interface AppInfo {
  name: string
  version: string
  commit: string
}

export interface Account {
  id: string
  email: string
  name: string
  admin: boolean
  hasPassword: boolean
  oidcConnected: boolean
}

/** Who is signed in, if anyone, and which optional parts this instance offers. */
export interface Session {
  account: Account | null
  registrationOpen: boolean
  oidc: { name: string } | null
  emailDelivery: boolean
}

export interface Passkey {
  id: string
  name: string
  createdAt: string
  lastUsedAt: string | null
}

export interface AccountRow {
  id: string
  email: string
  name: string
  admin: boolean
  hasPassword: boolean
  passkeys: number
  oidcConnected: boolean
  emailConfirmed: boolean
  createdAt: string
  lastSignInAt: string | null
}

export interface ResetLink {
  url: string
  expiresAt: string
}

/** An answer of the server that is not a success, or no answer at all. */
export class ApiError extends Error {
  /** The HTTP status, or 0 when the server could not be reached. */
  readonly status: number
  /** The server's machine-readable reason, for example `invalid_credentials`. */
  readonly code: string
  readonly retryAfterSeconds?: number

  constructor(
    status: number,
    code: string,
    message: string,
    retryAfterSeconds?: number,
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.retryAfterSeconds = retryAfterSeconds
  }
}

/** The code of an `ApiError` that stands for "no usable answer from the server". */
export const UNREACHABLE = 'unreachable'

const CSRF_COOKIE = 'XSRF-TOKEN'
const CSRF_HEADER = 'X-XSRF-TOKEN'

let signedOutListener: (() => void) | undefined

/**
 * Registers who is told when the server answers that nobody is signed in, which
 * happens when a session has ended elsewhere.
 */
export function onSignedOut(listener: (() => void) | undefined) {
  signedOutListener = listener
}

function csrfToken(): string | undefined {
  const cookie = document.cookie
    .split('; ')
    .find((entry) => entry.startsWith(`${CSRF_COOKIE}=`))
  return cookie
    ? decodeURIComponent(cookie.slice(CSRF_COOKIE.length + 1))
    : undefined
}

type RequestOptions = {
  body?: unknown
  signal?: AbortSignal
}

async function request<T>(
  method: string,
  path: string,
  { body, signal }: RequestOptions = {},
): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (method !== 'GET') {
    if (csrfToken() === undefined) {
      // The answer to this request sets the token cookie.
      await request<Session>('GET', '/api/session', { signal })
    }
    const token = csrfToken()
    if (token !== undefined) {
      headers[CSRF_HEADER] = token
    }
    if (body !== undefined) {
      headers['Content-Type'] = 'application/json'
    }
  }

  let response: Response
  try {
    response = await fetch(path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: 'same-origin',
      signal,
    })
  } catch (error) {
    if (signal?.aborted) {
      throw error
    }
    throw new ApiError(0, UNREACHABLE, 'Server not reachable.')
  }

  if (!response.ok) {
    const error = await errorOf(response)
    if (error.status === 401 && error.code === 'not_signed_in') {
      signedOutListener?.()
    }
    throw error
  }
  if (response.status === 204 || response.status === 202) {
    return undefined as T
  }
  return (await response.json()) as T
}

async function errorOf(response: Response): Promise<ApiError> {
  try {
    const answer = (await response.json()) as {
      code?: unknown
      message?: unknown
      retryAfterSeconds?: unknown
    }
    if (typeof answer.code === 'string') {
      return new ApiError(
        response.status,
        answer.code,
        typeof answer.message === 'string' ? answer.message : '',
        typeof answer.retryAfterSeconds === 'number'
          ? answer.retryAfterSeconds
          : undefined,
      )
    }
  } catch {
    // Not an answer of Boardcraft's server, for example an error page of the part in front of it.
  }
  return response.status >= 500
    ? new ApiError(response.status, UNREACHABLE, 'Server not reachable.')
    : new ApiError(
        response.status,
        'unexpected',
        `Unexpected response ${response.status}.`,
      )
}

// ---- Before signing in -----------------------------------------------------------

export function fetchAppInfo(signal?: AbortSignal) {
  return request<AppInfo>('GET', '/api/info', { signal })
}

export function fetchSession(signal?: AbortSignal) {
  return request<Session>('GET', '/api/session', { signal })
}

export function register(input: {
  email: string
  name: string
  password: string
}) {
  return request<{ account: Account | null; confirmationRequired: boolean }>(
    'POST',
    '/api/auth/register',
    { body: input },
  )
}

export function signIn(input: { email: string; password: string }) {
  return request<{ account: Account }>('POST', '/api/auth/sign-in', {
    body: input,
  })
}

export function signOut() {
  return request<void>('POST', '/api/auth/sign-out')
}

/** The options the browser needs to ask for a passkey. */
export function fetchPasskeySignInOptions() {
  return request<unknown>('POST', '/api/auth/passkey/options')
}

export function signInWithPasskey(credential: unknown) {
  return request<{ account: Account }>('POST', '/api/auth/passkey/sign-in', {
    body: credential,
  })
}

export function requestEmailConfirmation(email: string) {
  return request<void>('POST', '/api/auth/email-confirmation/request', {
    body: { email },
  })
}

export function confirmEmail(token: string) {
  return request<void>('POST', '/api/auth/email-confirmation/confirm', {
    body: { token },
  })
}

export function requestPasswordReset(email: string) {
  return request<void>('POST', '/api/auth/password-reset/request', {
    body: { email },
  })
}

export function resetPassword(token: string, password: string) {
  return request<void>('POST', '/api/auth/password-reset/confirm', {
    body: { token, password },
  })
}

/** Opening this address in the browser starts the sign-in at the OIDC provider. */
export const OIDC_START = '/api/auth/oidc/start'

// ---- The own account -------------------------------------------------------------

export function renameAccount(name: string) {
  return request<Account>('PATCH', '/api/account', { body: { name } })
}

export function changeEmail(email: string, currentPassword: string) {
  return request<{ account: Account; confirmationRequired: boolean }>(
    'POST',
    '/api/account/email',
    { body: { email, currentPassword } },
  )
}

export function changePassword(currentPassword: string, newPassword: string) {
  return request<Account>('POST', '/api/account/password', {
    body: { currentPassword, newPassword },
  })
}

export function fetchPasskeys(signal?: AbortSignal) {
  return request<Passkey[]>('GET', '/api/account/passkeys', { signal })
}

export function fetchPasskeyCreationOptions() {
  return request<unknown>('POST', '/api/account/passkeys/options')
}

export function addPasskey(name: string, credential: unknown) {
  return request<Passkey>('POST', '/api/account/passkeys', {
    body: { name, credential },
  })
}

export function removePasskey(id: string) {
  return request<void>(
    'DELETE',
    `/api/account/passkeys/${encodeURIComponent(id)}`,
  )
}

/** Prepares connecting the OIDC provider; the answer is the address to open next. */
export function startConnectingOidc() {
  return request<{ location: string }>('POST', '/api/account/oidc/link')
}

export function disconnectOidc() {
  return request<Account>('DELETE', '/api/account/oidc')
}

// ---- Administration ---------------------------------------------------------------

export function fetchAccounts(signal?: AbortSignal) {
  return request<AccountRow[]>('GET', '/api/admin/accounts', { signal })
}

export function createPasswordResetLink(accountId: string) {
  return request<ResetLink>(
    'POST',
    `/api/admin/accounts/${encodeURIComponent(accountId)}/password-reset-link`,
  )
}

export function fetchInstanceSettings(signal?: AbortSignal) {
  return request<{ registrationOpen: boolean }>('GET', '/api/admin/settings', {
    signal,
  })
}

export function updateInstanceSettings(settings: {
  registrationOpen: boolean
}) {
  return request<{ registrationOpen: boolean }>('PUT', '/api/admin/settings', {
    body: settings,
  })
}
