import { afterEach, describe, expect, it, vi } from 'vitest'

import { refusal, server } from '@/test/server'

import {
  ApiError,
  fetchAccounts,
  fetchAppInfo,
  onSignedOut,
  renameAccount,
  signIn,
  uploadBoardImage,
} from './api'
import { describeError } from './errors'

afterEach(() => onSignedOut(undefined))

async function failureOf(request: Promise<unknown>): Promise<ApiError> {
  const failure = await request.then(
    () => undefined,
    (error: unknown) => error,
  )
  expect(failure).toBeInstanceOf(ApiError)
  return failure as ApiError
}

describe('requests to the server', () => {
  it('repeats the CSRF token from the cookie in a header on changing requests', async () => {
    document.cookie = 'XSRF-TOKEN=test-csrf-token; path=/'
    server.on('PATCH', '/api/account', { name: 'Ada' })

    await renameAccount('Ada')

    const [call] = server.requests('PATCH', '/api/account')
    expect(call.headers.get('X-XSRF-TOKEN')).toBe('test-csrf-token')
    expect(call.headers.get('Content-Type')).toBe('application/json')
    expect(call.body).toEqual({ name: 'Ada' })
  })

  it('sends an image file as it is, with its own type or none', async () => {
    document.cookie = 'XSRF-TOKEN=test-csrf-token; path=/'
    const answer = { id: 'i1', contentType: 'image/png', width: 4, height: 3 }
    server.on('POST', '/api/boards/b1/images', answer)
    const file = new File(['png'], 'a.png', { type: 'image/png' })

    expect(await uploadBoardImage('b1', file)).toEqual(answer)
    await uploadBoardImage('b1', new Blob(['?']))

    const [typed, untyped] = server.requests('POST', '/api/boards/b1/images')
    expect(typed.body).toBe(file)
    expect(typed.headers.get('Content-Type')).toBe('image/png')
    expect(untyped.headers.get('Content-Type')).toBe('application/octet-stream')
  })

  it('asks for the session first when it has no token yet', async () => {
    server.on('PATCH', '/api/account', { name: 'Ada' })

    await renameAccount('Ada')

    expect(server.calls.map((call) => `${call.method} ${call.path}`)).toEqual([
      'GET /api/session',
      'PATCH /api/account',
    ])
    expect(server.calls[1].headers.get('X-XSRF-TOKEN')).toBe('test-csrf-token')
  })

  it('sends no token header on reading requests', async () => {
    await fetchAppInfo()

    expect(server.calls[0].headers.has('X-XSRF-TOKEN')).toBe(false)
  })

  it('turns an error answer into an error with the code of the server', async () => {
    server.on('POST', '/api/auth/sign-in', () =>
      refusal(429, 'too_many_attempts', 'Too many attempts.', 840),
    )

    const failure = await failureOf(signIn({ email: 'a@b.c', password: 'x' }))

    expect(failure.status).toBe(429)
    expect(failure.code).toBe('too_many_attempts')
    expect(failure.retryAfterSeconds).toBe(840)
    expect(describeError(failure)).toBe(
      'Too many attempts. Try again in 14 minutes.',
    )
  })

  it('shows the sentence of the server for a reason it has no own words for', async () => {
    server.on('PATCH', '/api/account', () =>
      refusal(400, 'invalid_name', 'Enter a name of up to 80 characters.'),
    )

    expect(describeError(await failureOf(renameAccount('')))).toBe(
      'Enter a name of up to 80 characters.',
    )
  })

  it('treats a failed connection and an error page as "not reachable"', async () => {
    server.on('GET', '/api/info', () => new Response('<html>', { status: 502 }))
    expect((await failureOf(fetchAppInfo())).code).toBe('unreachable')

    server.offline()
    const failure = await failureOf(fetchAppInfo())
    expect(failure.code).toBe('unreachable')
    expect(failure.status).toBe(0)
  })

  it('reports that nobody is signed in any more, but not a refused sign-in', async () => {
    const signedOut = vi.fn()
    onSignedOut(signedOut)
    server.on('POST', '/api/auth/sign-in', () =>
      refusal(401, 'invalid_credentials', 'Wrong.'),
    )
    server.on('GET', '/api/admin/accounts', () =>
      refusal(401, 'not_signed_in', 'Sign in first.'),
    )

    await failureOf(signIn({ email: 'a@b.c', password: 'x' }))
    expect(signedOut).not.toHaveBeenCalled()

    await failureOf(fetchAccounts())
    expect(signedOut).toHaveBeenCalledTimes(1)
  })
})
