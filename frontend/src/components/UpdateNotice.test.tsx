import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { type Build, type ReloadGuard, UpdateChecker } from '@/lib/updates'

import { NOTICE_HEIGHT_VARIABLE, UpdateNotice } from './UpdateNotice'

const OWN: Build = { version: '1.2.3', commit: 'aaa' }
const NEWER: Build = { version: '1.2.4', commit: 'bbb' }

function setup(deployed: Build | null = NEWER) {
  const reload = vi.fn()
  const checker = new UpdateChecker({
    own: OWN,
    fetchBuild: async () => deployed,
    reload,
  })
  render(<UpdateNotice checker={checker} />)
  return { checker, reload }
}

/** A board whose changes the test settles and takes offline by hand. */
function board() {
  const listeners = new Set<() => void>()
  let state = { settled: false, offline: false }
  const guard: ReloadGuard = {
    settled: () => state.settled,
    offline: () => state.offline,
    subscribe: (onChange) => {
      listeners.add(onChange)
      return () => listeners.delete(onChange)
    },
  }
  return {
    guard,
    set(next: Partial<typeof state>) {
      state = { ...state, ...next }
      act(() => listeners.forEach((listener) => listener()))
    },
  }
}

describe('the update notice', () => {
  it('says that a new version is available, in a polite live region', async () => {
    setup()
    const status = await screen.findByRole('status')
    expect(
      await screen.findByText('A new version of Boardcraft is available.'),
    ).toBeInTheDocument()
    expect(status).toHaveAttribute('aria-live', 'polite')
    expect(
      screen.getByRole('button', { name: 'Reload now' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Close the update notice' }),
    ).toBeInTheDocument()
  })

  it('shows nothing while the deployed build is its own', async () => {
    const { checker } = setup({ ...OWN })
    await act(() => checker.check())
    expect(screen.queryByRole('button', { name: 'Reload now' })).toBeNull()
    expect(
      document.documentElement.style.getPropertyValue(NOTICE_HEIGHT_VARIABLE),
    ).toBe('')
  })

  it('takes room at the top while it shows and gives it back when closed', async () => {
    setup()
    await screen.findByRole('button', { name: 'Reload now' })
    expect(
      document.documentElement.style.getPropertyValue(NOTICE_HEIGHT_VARIABLE),
    ).toMatch(/px$/)

    await userEvent.click(
      screen.getByRole('button', { name: 'Close the update notice' }),
    )
    expect(screen.queryByRole('button', { name: 'Reload now' })).toBeNull()
    expect(
      document.documentElement.style.getPropertyValue(NOTICE_HEIGHT_VARIABLE),
    ).toBe('')
  })

  it('does not take the focus when it appears', async () => {
    const outside = document.createElement('button')
    document.body.append(outside)
    outside.focus()
    setup()
    await screen.findByRole('button', { name: 'Reload now' })
    expect(outside).toHaveFocus()
    outside.remove()
  })

  it('reloads when the button is pressed', async () => {
    const { reload } = setup()
    await userEvent.click(
      await screen.findByRole('button', { name: 'Reload now' }),
    )
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('says that it is saving while a board has changes on their way', async () => {
    const { checker, reload } = setup()
    const open = board()
    checker.registerGuard(open.guard)

    await userEvent.click(
      await screen.findByRole('button', { name: 'Reload now' }),
    )
    expect(screen.getByRole('button', { name: 'Saving…' })).toBeDisabled()
    expect(reload).not.toHaveBeenCalled()

    open.set({ settled: true })
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('says that changes are not saved while the board is offline', async () => {
    const { checker, reload } = setup()
    const open = board()
    checker.registerGuard(open.guard)
    open.set({ offline: true })

    await userEvent.click(
      await screen.findByRole('button', { name: 'Reload now' }),
    )
    expect(
      screen.getByText(/Your changes are not saved yet/),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Waiting for the connection…' }),
    ).toBeDisabled()

    open.set({ offline: false, settled: true })
    expect(reload).toHaveBeenCalledTimes(1)
  })
})
