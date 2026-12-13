import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import { currentLanguage } from '@/i18n'
import { renderAppAt } from '@/test/render'
import { ADA, server, type Call } from '@/test/server'

function acceptLanguage() {
  server.on('PUT', '/api/account/language', ({ body }: Call) => {
    const { language } = body as { language: string | null }
    const account = { ...ADA, language }
    server.signedIn(account)
    return account
  })
}

describe('language of the app', () => {
  it('switches at once to the chosen language and keeps it with the account', async () => {
    acceptLanguage()
    await renderAppAt('/settings')
    const user = userEvent.setup()

    await user.click(
      within(screen.getByRole('region', { name: 'Language' })).getByRole(
        'radio',
        { name: 'Deutsch' },
      ),
    )

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Einstellungen' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Alle Boards' })).toBeVisible()
    expect(document.documentElement.lang).toBe('de')
    expect(server.requests('PUT', '/api/account/language')[0].body).toEqual({
      language: 'de',
    })
    expect(
      within(screen.getByRole('region', { name: 'Sprache' })).getByRole(
        'radio',
        { name: 'Deutsch' },
      ),
    ).toBeChecked()
  })

  it('shows the language kept with the account', async () => {
    server.signedIn({ ...ADA, language: 'fr' })

    await renderAppAt('/settings')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Paramètres' }),
    ).toBeInTheDocument()
    expect(currentLanguage()).toBe('fr')
  })

  it('follows the browser again when the choice is removed', async () => {
    acceptLanguage()
    server.signedIn({ ...ADA, language: 'de' })
    await renderAppAt('/settings')
    const user = userEvent.setup()

    await user.click(
      await screen.findByRole('radio', { name: 'Wie im Browser' }),
    )

    // The test browser prefers English.
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Settings' }),
    ).toBeInTheDocument()
    await waitFor(() =>
      expect(server.requests('PUT', '/api/account/language')[0].body).toEqual({
        language: null,
      }),
    )
  })

  it('keeps the language on the sign-in page after signing out', async () => {
    server.signedIn({ ...ADA, language: 'es' })
    await renderAppAt('/settings')
    const user = userEvent.setup()
    await screen.findByRole('heading', { level: 1, name: 'Ajustes' })

    await user.click(
      screen.getByRole('button', { name: `${ADA.name}, cuenta` }),
    )
    await user.click(
      await screen.findByRole('menuitem', { name: 'Cerrar sesión' }),
    )

    expect(
      await screen.findByRole('heading', { name: 'Iniciar sesión' }),
    ).toBeInTheDocument()
  })
})
