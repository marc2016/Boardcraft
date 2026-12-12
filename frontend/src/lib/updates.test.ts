import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { json, server } from '@/test/server'

import {
  type Build,
  DEVELOPMENT_VERSION,
  fetchDeployedBuild,
  OWN_BUILD,
  type ReloadGuard,
  sameBuild,
  UpdateChecker,
  versionsDiffer,
} from './updates'

const OWN: Build = { version: '1.2.3', commit: 'aaa' }

/** A checker whose deployed build the test sets; failures are `null`. */
function checker(deployed: () => Build | null, reload = vi.fn()) {
  const fetchBuild = vi.fn(async () => deployed())
  const instance = new UpdateChecker({
    own: OWN,
    fetchBuild,
    reload,
    checkEvery: 1000,
    minGap: 100,
  })
  return { instance, fetchBuild, reload }
}

/** A guard the test settles and takes offline by hand. */
function guard(settled: boolean) {
  const listeners = new Set<() => void>()
  let state = { settled, offline: false }
  const value: ReloadGuard = {
    settled: () => state.settled,
    offline: () => state.offline,
    subscribe: (onChange) => {
      listeners.add(onChange)
      return () => listeners.delete(onChange)
    },
  }
  return {
    value,
    listeners,
    set(next: Partial<typeof state>) {
      state = { ...state, ...next }
      for (const listener of listeners) listener()
    },
  }
}

let visibility: DocumentVisibilityState = 'visible'
function setVisibility(next: DocumentVisibilityState) {
  visibility = next
  document.dispatchEvent(new Event('visibilitychange'))
}

beforeEach(() => {
  visibility = 'visible'
  vi.spyOn(document, 'visibilityState', 'get').mockImplementation(
    () => visibility,
  )
})

afterEach(() => {
  vi.useRealTimers()
})

describe('the build of the web app', () => {
  it('is a development build in tests, as without release information', () => {
    expect(OWN_BUILD).toEqual({
      version: DEVELOPMENT_VERSION,
      commit: 'unknown',
    })
  })

  it('differs from another one in the version or in the commit', () => {
    expect(sameBuild(OWN, { ...OWN })).toBe(true)
    expect(sameBuild(OWN, { ...OWN, version: '1.2.4' })).toBe(false)
    expect(sameBuild(OWN, { ...OWN, commit: 'bbb' })).toBe(false)
  })
})

describe('comparing with the server', () => {
  it('finds a difference only in the version, and never for a development build', () => {
    expect(versionsDiffer(OWN, '1.2.3')).toBe(false)
    expect(versionsDiffer(OWN, '1.2.4')).toBe(true)
    expect(
      versionsDiffer({ version: DEVELOPMENT_VERSION, commit: 'x' }, '1.2.4'),
    ).toBe(false)
  })
})

describe('asking which build is deployed', () => {
  it('reads version and commit from /version.json, bypassing the cache', async () => {
    const fetch = vi.fn(async () => json({ version: '1.2.4', commit: 'bbb' }))
    vi.stubGlobal('fetch', fetch)

    expect(await fetchDeployedBuild()).toEqual({
      version: '1.2.4',
      commit: 'bbb',
    })
    expect(fetch).toHaveBeenCalledWith('/version.json', { cache: 'no-store' })
  })

  it('gives nothing for a failed request, an error status or a malformed answer', async () => {
    vi.stubGlobal('fetch', async () => {
      throw new TypeError('Failed to fetch')
    })
    expect(await fetchDeployedBuild()).toBeNull()

    server.reset()
    vi.stubGlobal('fetch', server.fetch)
    expect(await fetchDeployedBuild()).toBeNull() // the fake server answers 404

    vi.stubGlobal('fetch', async () => new Response('<html>', { status: 200 }))
    expect(await fetchDeployedBuild()).toBeNull()

    vi.stubGlobal('fetch', async () => json({ version: 3 }))
    expect(await fetchDeployedBuild()).toBeNull()
  })
})

describe('the update checker', () => {
  it('announces nothing while the deployed build is its own', async () => {
    const { instance } = checker(() => ({ ...OWN }))
    await instance.check()
    expect(instance.getSnapshot().available).toBeNull()
  })

  it('announces a build with another version', async () => {
    const { instance } = checker(() => ({ version: '1.2.4', commit: 'bbb' }))
    await instance.check()
    expect(instance.getSnapshot().available).toEqual({
      version: '1.2.4',
      commit: 'bbb',
    })
  })

  it('announces a build with the same version and another commit', async () => {
    const { instance } = checker(() => ({ version: '1.2.3', commit: 'bbb' }))
    await instance.check()
    expect(instance.getSnapshot().available).toEqual({
      version: '1.2.3',
      commit: 'bbb',
    })
  })

  it('keeps what it knew when a check fails', async () => {
    let deployed: Build | null = { version: '1.2.4', commit: 'bbb' }
    const { instance } = checker(() => deployed)
    await instance.check()
    deployed = null
    await instance.check()
    expect(instance.getSnapshot().available).toEqual({
      version: '1.2.4',
      commit: 'bbb',
    })
  })

  it('tells its listeners only when something changed', async () => {
    const { instance } = checker(() => ({ version: '1.2.4', commit: 'bbb' }))
    const listener = vi.fn()
    instance.subscribe(listener)
    await instance.check()
    await instance.check()
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('does not check at all as a development build', async () => {
    const fetchBuild = vi.fn(async () => ({ version: '1.2.4', commit: 'b' }))
    const instance = new UpdateChecker({
      own: { version: DEVELOPMENT_VERSION, commit: 'unknown' },
      fetchBuild,
    })
    const stop = instance.start()
    await instance.check()
    stop()
    expect(instance.enabled).toBe(false)
    expect(fetchBuild).not.toHaveBeenCalled()
  })
})

describe('when the checker checks', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  it('checks at start and periodically while the tab is visible', async () => {
    const { instance, fetchBuild } = checker(() => ({ ...OWN }))
    const stop = instance.start()
    expect(fetchBuild).toHaveBeenCalledTimes(1)

    await vi.advanceTimersByTimeAsync(1000)
    expect(fetchBuild).toHaveBeenCalledTimes(2)

    visibility = 'hidden'
    await vi.advanceTimersByTimeAsync(3000)
    expect(fetchBuild).toHaveBeenCalledTimes(2)
    stop()
  })

  it('checks at once when the tab comes back, but not twice within the gap', async () => {
    const { instance, fetchBuild } = checker(() => ({ ...OWN }))
    const stop = instance.start()
    expect(fetchBuild).toHaveBeenCalledTimes(1)

    setVisibility('hidden')
    setVisibility('visible')
    expect(fetchBuild).toHaveBeenCalledTimes(1) // just checked at start

    await vi.advanceTimersByTimeAsync(150)
    setVisibility('hidden')
    setVisibility('visible')
    expect(fetchBuild).toHaveBeenCalledTimes(2)
    stop()
  })

  it('stops checking when stopped', async () => {
    const { instance, fetchBuild } = checker(() => ({ ...OWN }))
    instance.start()()
    await vi.advanceTimersByTimeAsync(5000)
    setVisibility('hidden')
    setVisibility('visible')
    expect(fetchBuild).toHaveBeenCalledTimes(1)
  })
})

describe('closing the notice', () => {
  it('keeps it closed for the build it announced', async () => {
    const { instance } = checker(() => ({ version: '1.2.4', commit: 'bbb' }))
    await instance.check()
    instance.dismiss()
    await instance.check()
    expect(instance.getSnapshot().available).toBeNull()
  })

  it('shows it again for another build', async () => {
    let deployed: Build = { version: '1.2.4', commit: 'bbb' }
    const { instance } = checker(() => deployed)
    await instance.check()
    instance.dismiss()
    deployed = { version: '1.2.5', commit: 'ccc' }
    await instance.check()
    expect(instance.getSnapshot().available).toEqual(deployed)
  })
})

describe('loading the new build', () => {
  it('reloads at once without guards', () => {
    const { instance, reload } = checker(() => null)
    instance.reload()
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('reloads at once when every guard is settled', () => {
    const { instance, reload } = checker(() => null)
    instance.registerGuard(guard(true).value)
    instance.reload()
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('waits for an unsettled guard and says that it is saving', () => {
    const { instance, reload } = checker(() => null)
    const board = guard(false)
    instance.registerGuard(board.value)

    instance.reload()
    expect(reload).not.toHaveBeenCalled()
    expect(instance.getSnapshot().reload).toBe('saving')

    board.set({ settled: true })
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('says that it waits for the connection while a guard is offline', () => {
    const { instance, reload } = checker(() => null)
    const board = guard(false)
    instance.registerGuard(board.value)
    board.set({ offline: true })

    instance.reload()
    expect(instance.getSnapshot().reload).toBe('offline')

    board.set({ offline: false })
    expect(instance.getSnapshot().reload).toBe('saving')
    board.set({ settled: true })
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('reloads when the waiting guard goes away', () => {
    const { instance, reload } = checker(() => null)
    const remove = instance.registerGuard(guard(false).value)
    instance.reload()
    expect(reload).not.toHaveBeenCalled()

    remove()
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('does not reload because a guard settles before anyone asked', () => {
    const { instance, reload } = checker(() => null)
    const board = guard(false)
    const remove = instance.registerGuard(board.value)
    board.set({ settled: true })
    remove()
    expect(reload).not.toHaveBeenCalled()
    expect(board.listeners.size).toBe(0)
  })
})
