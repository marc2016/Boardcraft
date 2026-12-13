import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'

import { NARROW_VIEWPORT, setMediaQuery } from '@/test/media'
import { renderAppAt } from '@/test/render'

describe('app shell on a wide screen', () => {
  it('shows the board overview beside the sidebar', async () => {
    await renderAppAt('/')

    const sidebar = screen.getByRole('complementary')
    const navigation = within(sidebar).getByRole('navigation', { name: 'Main' })
    expect(
      within(navigation)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual([
      'All boards',
      'Recent',
      'Shared with me',
      'Trash',
      'Templates',
      'Settings',
    ])
    expect(
      within(screen.getByRole('main')).getByRole('heading', {
        name: 'All boards',
      }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Open navigation' }),
    ).not.toBeInTheDocument()
  })

  it('puts the content on a pane like the sidebar', async () => {
    await renderAppAt('/')

    expect(screen.getByRole('main')).toHaveClass('pane')
    expect(screen.getByRole('complementary')).toHaveClass('surface')
  })

  it('shows the logo with the name at the top of the sidebar, leading home', async () => {
    await renderAppAt('/settings')

    const logo = within(screen.getByRole('complementary')).getByRole('link', {
      name: 'Boardcraft',
    })
    expect(logo).toHaveAttribute('href', '/')
    expect(logo.querySelector('svg')).toBeInTheDocument()

    await userEvent.click(logo)

    expect(
      within(screen.getByRole('main')).getByRole('heading', {
        name: 'All boards',
      }),
    ).toBeInTheDocument()
  })

  it('replaces only the content and marks the current entry', async () => {
    await renderAppAt('/')
    const sidebar = screen.getByRole('complementary')
    const overview = screen.getByRole('link', { name: 'All boards' })
    const settings = screen.getByRole('link', { name: 'Settings' })
    expect(overview).toHaveAttribute('aria-current', 'page')
    expect(settings).not.toHaveAttribute('aria-current')

    await userEvent.click(settings)

    expect(
      within(screen.getByRole('main')).getByRole('heading', {
        name: 'Settings',
      }),
    ).toBeInTheDocument()
    expect(settings).toHaveAttribute('aria-current', 'page')
    expect(overview).not.toHaveAttribute('aria-current')
    // The very same sidebar element is still there: it was not rebuilt.
    expect(screen.getByRole('complementary')).toBe(sidebar)
  })

  it('shows "Page not found" inside the shell with a way back', async () => {
    await renderAppAt('/nowhere/at-all')

    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument()
    const main = screen.getByRole('main')
    expect(
      within(main).getByRole('heading', { name: 'Page not found' }),
    ).toBeInTheDocument()
    expect(
      within(main).getByRole('link', { name: 'Back to all boards' }),
    ).toHaveAttribute('href', '/')
    expect(
      screen.getByRole('link', { name: 'All boards' }),
    ).not.toHaveAttribute('aria-current')
  })

  it('can be used with the keyboard alone', async () => {
    const user = userEvent.setup()
    await renderAppAt('/')

    await user.tab()
    expect(screen.getByRole('link', { name: 'Boardcraft' })).toHaveFocus()
    for (const entry of [
      'All boards',
      'Recent',
      'Shared with me',
      'Trash',
      'Templates',
    ]) {
      await user.tab()
      expect(screen.getByRole('link', { name: entry })).toHaveFocus()
    }
    await user.tab()
    expect(screen.getByRole('link', { name: 'Settings' })).toHaveFocus()

    await user.keyboard('{Enter}')

    expect(
      screen.getByRole('heading', { name: 'Settings' }),
    ).toBeInTheDocument()
    await user.tab()
    expect(
      screen.getByRole('button', { name: 'Ada Lovelace, account' }),
    ).toHaveFocus()
    await user.tab()
    expect(screen.getByRole('button', { name: 'Choose picture' })).toHaveFocus()
    await user.tab()
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveFocus()
  })
})

describe('app shell on a narrow screen', () => {
  beforeEach(() => {
    setMediaQuery(NARROW_VIEWPORT, true)
  })

  it('shows the content first and a control to open the navigation', async () => {
    await renderAppAt('/')

    expect(screen.queryByRole('complementary')).not.toBeInTheDocument()
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Open navigation' }),
    ).toBeInTheDocument()
    expect(
      within(screen.getByRole('main')).getByRole('heading', {
        name: 'All boards',
      }),
    ).toBeInTheDocument()
  })

  it('opens the navigation over the content and closes it after a choice', async () => {
    await renderAppAt('/')

    await userEvent.click(
      screen.getByRole('button', { name: 'Open navigation' }),
    )

    const dialog = screen.getByRole('dialog', { name: 'Navigation' })
    expect(
      within(dialog).getByRole('navigation', { name: 'Main' }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('link', { name: 'Boardcraft' }),
    ).toBeInTheDocument()

    await userEvent.click(
      within(dialog).getByRole('link', { name: 'Settings' }),
    )

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Settings' }),
    ).toBeInTheDocument()
  })

  it('closes on dismissal and leaves the page as it was', async () => {
    const user = userEvent.setup()
    await renderAppAt('/settings')

    await user.click(screen.getByRole('button', { name: 'Open navigation' }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    await user.keyboard('{Escape}')

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Settings' }),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Open navigation' }))
    await user.click(screen.getByRole('button', { name: 'Close navigation' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Settings' }),
    ).toBeInTheDocument()
  })

  it('moves the sidebar back beside the content when the screen becomes wide', async () => {
    await renderAppAt('/')
    await userEvent.click(
      screen.getByRole('button', { name: 'Open navigation' }),
    )

    act(() => setMediaQuery(NARROW_VIEWPORT, false))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(
      within(screen.getByRole('complementary')).getByRole('navigation', {
        name: 'Main',
      }),
    ).toBeInTheDocument()
  })
})
