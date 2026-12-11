import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import { GLASS_STORAGE_KEY } from '@/appearance/appearance'
import { REDUCED_TRANSPARENCY, setMediaQuery } from '@/test/media'
import { renderAppAt } from '@/test/render'

const OVERRIDE_NOTE = /system asks for reduced transparency/i

function glassSwitch() {
  return screen.getByRole('switch', { name: 'Glass look' })
}

function glassAttribute() {
  return document.documentElement.dataset.glass
}

describe('settings page', () => {
  it('opens at its own address inside the shell with an "Appearance" section', async () => {
    await renderAppAt('/settings')

    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 1, name: 'Settings' }),
    ).toBeInTheDocument()
    const appearance = screen.getByRole('region', { name: 'Appearance' })
    expect(
      within(appearance).getByRole('switch', { name: 'Glass look' }),
    ).toBeInTheDocument()
  })

  it('shows the glass look as on for a first visit', async () => {
    await renderAppAt('/settings')

    expect(glassSwitch()).toBeChecked()
    expect(glassAttribute()).toBe('on')
    expect(screen.queryByText(OVERRIDE_NOTE)).not.toBeInTheDocument()
  })

  it('shows a stored choice', async () => {
    localStorage.setItem(GLASS_STORAGE_KEY, 'off')

    await renderAppAt('/settings')

    expect(glassSwitch()).not.toBeChecked()
    expect(glassAttribute()).toBe('off')
  })

  it('switches the glass look at once and keeps the choice', async () => {
    await renderAppAt('/settings')

    await userEvent.click(glassSwitch())

    expect(glassSwitch()).not.toBeChecked()
    expect(glassAttribute()).toBe('off')
    expect(localStorage.getItem(GLASS_STORAGE_KEY)).toBe('off')

    await userEvent.click(glassSwitch())

    expect(glassSwitch()).toBeChecked()
    expect(glassAttribute()).toBe('on')
    expect(localStorage.getItem(GLASS_STORAGE_KEY)).toBe('on')
  })

  it('says so and keeps the glass look off while the system asks for reduced transparency', async () => {
    localStorage.setItem(GLASS_STORAGE_KEY, 'on')
    setMediaQuery(REDUCED_TRANSPARENCY, true)

    await renderAppAt('/settings')

    expect(glassAttribute()).toBe('off')
    expect(glassSwitch()).not.toBeChecked()
    expect(glassSwitch()).toBeDisabled()
    expect(glassSwitch()).toHaveAccessibleDescription(OVERRIDE_NOTE)
    expect(screen.getByText(OVERRIDE_NOTE)).toBeInTheDocument()

    await userEvent.click(glassSwitch())
    expect(localStorage.getItem(GLASS_STORAGE_KEY)).toBe('on')
  })

  it('returns to the stored choice when the system preference is lifted', async () => {
    setMediaQuery(REDUCED_TRANSPARENCY, true)
    await renderAppAt('/settings')
    expect(glassAttribute()).toBe('off')

    act(() => setMediaQuery(REDUCED_TRANSPARENCY, false))

    expect(glassAttribute()).toBe('on')
    expect(glassSwitch()).toBeChecked()
    expect(glassSwitch()).toBeEnabled()
    expect(screen.queryByText(OVERRIDE_NOTE)).not.toBeInTheDocument()
  })
})
