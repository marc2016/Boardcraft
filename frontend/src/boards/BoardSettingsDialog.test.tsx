import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { BoardDetails, GuestLink, InviteLink } from '@/lib/api'
import { formatDate, formatDateTime } from '@/lib/format'
import { board, details, detailsFor, sharedBoard } from '@/test/boards'
import { renderAppAt } from '@/test/render'
import { ADA, GRACE, refusal, server, type Call } from '@/test/server'

const EDITOR_LINK: InviteLink = {
  id: 'l-editor',
  role: 'editor',
  url: 'https://boards.example.com/join/the-editor-token',
  createdAt: '2026-12-08T12:00:00Z',
}

/** The server's answer about the board; handlers of a test change it. */
function serve(initial: BoardDetails) {
  const current = { board: initial }
  server.on('GET', `/api/boards/${initial.id}`, () => current.board)
  server.on('GET', '/api/boards', () => ({
    boards: [current.board],
    folders: [],
  }))
  return current
}

/** Opens the dialog the way the overview does: from the menu of the tile. */
async function openSettingsOf(name: string) {
  await renderAppAt('/')
  await userEvent.click(
    await screen.findByRole('button', { name: `Menu of ${name}` }),
  )
  await userEvent.click(
    await screen.findByRole('menuitem', { name: 'Settings' }),
  )
  const dialog = await screen.findByRole('dialog', { name: 'Board settings' })
  await within(dialog).findByRole('list', { name: 'People with access' })
  return within(dialog)
}

function people(dialog: ReturnType<typeof within>) {
  return within(dialog.getByRole('list', { name: 'People with access' }))
    .getAllByRole('listitem')
    .map((item) => item.textContent)
}

describe('board settings dialog', () => {
  it('shows name, members and details over the overview', async () => {
    serve(details())

    const dialog = await openSettingsOf('Sprint planning')

    expect(dialog.getByLabelText('Name')).toHaveValue('Sprint planning')
    expect(people(dialog)).toHaveLength(2)
    expect(people(dialog)[0]).toContain('Ada Lovelace (you)')
    const facts = dialog.getByRole('heading', {
      name: 'Details',
    }).parentElement!
    expect(facts).toHaveTextContent(`Created${formatDate(details().createdAt)}`)
    expect(facts).toHaveTextContent(
      `Last worked on${formatDateTime(details().lastEditedAt)} by Ada Lovelace`,
    )
    expect(facts).toHaveTextContent(
      `Last opened${formatDateTime(details().lastOpenedAt!)} by Grace Hopper`,
    )
    // The overview is still there, behind the dialog.
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'All boards',
        hidden: true,
      }),
    ).toBeInTheDocument()
  })

  it('says so when nobody has opened the board yet', async () => {
    serve(details({ lastOpenedAt: null, lastOpenedBy: null }))

    const dialog = await openSettingsOf('Sprint planning')

    expect(
      dialog.getByRole('heading', { name: 'Details' }).parentElement,
    ).toHaveTextContent('Last openedNot opened yet')
  })

  it('closes with Escape and with the close button', async () => {
    serve(details())
    const dialog = await openSettingsOf('Sprint planning')
    const menu = screen.getByRole('button', {
      name: 'Menu of Sprint planning',
      hidden: true,
    })

    await userEvent.keyboard('{Escape}')
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    )
    await waitFor(() => expect(menu).toHaveFocus())

    await userEvent.click(menu)
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'Settings' }),
    )
    await userEvent.click(await screen.findByRole('button', { name: 'Close' }))
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    )
    expect(dialog).toBeDefined()
  })
})

describe('board settings graded by role', () => {
  it('lets a viewer see everything and change nothing', async () => {
    serve(detailsFor('viewer'))

    const dialog = await openSettingsOf('Roadmap')

    expect(dialog.queryByLabelText('Name')).not.toBeInTheDocument()
    expect(dialog.getByText('Roadmap')).toBeInTheDocument()
    expect(people(dialog)).toEqual([
      'GHGrace HopperOwner',
      'ALAda Lovelace (you)Viewer',
    ])
    expect(dialog.queryByText(/@example\.com/)).not.toBeInTheDocument()
    expect(dialog.queryByRole('combobox')).not.toBeInTheDocument()
    expect(
      dialog.queryByRole('button', { name: /^Remove/ }),
    ).not.toBeInTheDocument()
    expect(dialog.queryByLabelText('Add a person')).not.toBeInTheDocument()
    expect(
      dialog.queryByRole('heading', { name: 'Invite links' }),
    ).not.toBeInTheDocument()
    expect(
      dialog.queryByRole('button', { name: 'Delete board' }),
    ).not.toBeInTheDocument()
    expect(dialog.getByRole('button', { name: 'Leave board' })).toBeEnabled()
    expect(dialog.getByRole('heading', { name: 'Details' })).toBeInTheDocument()
  })

  it('lets an editor rename and nothing more', async () => {
    const current = serve(detailsFor('editor'))
    server.on('PATCH', '/api/boards/b-roadmap', (call: Call) => {
      current.board = { ...current.board, ...(call.body as object) }
      return sharedBoard(call.body as object)
    })

    const dialog = await openSettingsOf('Roadmap')

    expect(dialog.queryByLabelText('Add a person')).not.toBeInTheDocument()
    expect(dialog.queryByRole('combobox')).not.toBeInTheDocument()
    expect(
      dialog.queryByRole('heading', { name: 'Invite links' }),
    ).not.toBeInTheDocument()
    expect(
      dialog.queryByRole('button', { name: 'Delete board' }),
    ).not.toBeInTheDocument()

    const name = dialog.getByLabelText('Name')
    expect(dialog.getByRole('button', { name: 'Save' })).toBeDisabled()
    await userEvent.clear(name)
    await userEvent.type(name, 'Roadmap 2027')
    await userEvent.click(dialog.getByRole('button', { name: 'Save' }))

    await waitFor(() =>
      expect(
        server.requests('PATCH', '/api/boards/b-roadmap')[0]?.body,
      ).toEqual({
        name: 'Roadmap 2027',
      }),
    )
    // The page behind learns about it as well.
    expect(
      await screen.findByRole('link', { name: /^Roadmap 2027/, hidden: true }),
    ).toBeInTheDocument()
  })

  it('offers the owner the controls for members, links and deleting', async () => {
    serve(details())

    const dialog = await openSettingsOf('Sprint planning')

    expect(people(dialog)[0]).toContain('ada@example.com')
    expect(people(dialog)[0]).toContain('Owner')
    expect(people(dialog)[1]).toContain('grace@example.com')
    expect(
      dialog.getByRole('combobox', { name: 'Role of Grace Hopper' }),
    ).toHaveValue('editor')
    expect(
      dialog.getByRole('button', { name: 'Remove Grace Hopper' }),
    ).toBeEnabled()
    expect(
      dialog.getByRole('button', { name: 'Make Grace Hopper an owner' }),
    ).toBeEnabled()
    // Nothing of that for the owner themself.
    expect(
      dialog.queryByRole('combobox', { name: 'Role of Ada Lovelace' }),
    ).not.toBeInTheDocument()
    expect(dialog.getByLabelText('Add a person')).toBeInTheDocument()
    expect(
      dialog.getByRole('heading', { name: 'Invite links' }),
    ).toBeInTheDocument()
    expect(dialog.getByRole('button', { name: 'Delete board' })).toBeEnabled()
    expect(
      dialog.queryByRole('button', { name: 'Leave board' }),
    ).not.toBeInTheDocument()
  })
})

describe('members', () => {
  it('adds a person by the email address of their account', async () => {
    const current = serve(
      details({ ...board(), members: [details().members[0]] }),
    )
    server.on('POST', '/api/boards/b-sprint/members', () => {
      current.board = details()
      return details().members[1]
    })
    const dialog = await openSettingsOf('Sprint planning')
    expect(people(dialog)).toHaveLength(1)

    await userEvent.type(dialog.getByLabelText('Add a person'), GRACE.email)
    await userEvent.selectOptions(
      dialog.getByRole('combobox', { name: 'Role of the new member' }),
      'viewer',
    )
    await userEvent.click(dialog.getByRole('button', { name: 'Add' }))

    await waitFor(() => expect(people(dialog)).toHaveLength(2))
    expect(
      server.requests('POST', '/api/boards/b-sprint/members')[0].body,
    ).toEqual({ email: GRACE.email, role: 'viewer' })
    expect(dialog.getByLabelText('Add a person')).toHaveValue('')
  })

  it('suggests registered people by name and leaves members out of the choice', async () => {
    const current = serve(
      details({ ...board(), members: [details().members[0]] }),
    )
    server.on('GET', '/api/boards/b-sprint/member-candidates', () => [
      {
        id: 'a-hopper',
        name: 'Grace Hopper',
        email: 'grace@example.com',
        member: false,
      },
      {
        id: 'a-gracie',
        name: 'Gracie Allen',
        email: 'gracie@example.com',
        member: true,
      },
    ])
    server.on('POST', '/api/boards/b-sprint/members', () => {
      current.board = details()
      return details().members[1]
    })
    const dialog = await openSettingsOf('Sprint planning')
    const field = dialog.getByRole('combobox', { name: 'Add a person' })

    await userEvent.type(field, 'gr')
    expect(dialog.queryByRole('listbox')).not.toBeInTheDocument()
    await userEvent.type(field, 'a')
    const list = await dialog.findByRole('listbox', { name: 'Matching people' })
    const options = within(list).getAllByRole('option')
    expect(options.map((option) => option.textContent)).toEqual([
      'GHGrace Hoppergrace@example.com',
      'GAGracie Allengracie@example.com' + 'Already a member',
    ])
    expect(options[1]).toHaveAttribute('aria-disabled', 'true')
    expect(
      server.requests(
        'GET',
        '/api/boards/b-sprint/member-candidates?query=gra',
      ),
    ).toHaveLength(1)

    await userEvent.click(options[1])
    expect(field).toHaveValue('gra')
    await userEvent.keyboard('{ArrowDown}{Enter}')

    expect(field).toHaveValue('grace@example.com')
    expect(dialog.queryByRole('listbox')).not.toBeInTheDocument()
    await userEvent.click(dialog.getByRole('button', { name: 'Add' }))
    await waitFor(() => expect(people(dialog)).toHaveLength(2))
    expect(
      server.requests('POST', '/api/boards/b-sprint/members')[0].body,
    ).toEqual({ email: 'grace@example.com', role: 'editor' })
  })

  it('suggests an invite link when no account has the address', async () => {
    serve(details())
    server.on('POST', '/api/boards/b-sprint/members', () =>
      refusal(
        404,
        'no_such_account',
        'There is no account with this email address.',
      ),
    )
    const dialog = await openSettingsOf('Sprint planning')

    await userEvent.type(
      dialog.getByLabelText('Add a person'),
      'nobody@example.com',
    )
    await userEvent.click(dialog.getByRole('button', { name: 'Add' }))

    expect(await dialog.findByRole('alert')).toHaveTextContent(
      'There is no account with this email address. Send an invite link instead.',
    )
    expect(dialog.getByLabelText('Add a person')).toHaveValue(
      'nobody@example.com',
    )
  })

  it('says when the person is already a member', async () => {
    serve(details())
    server.on('POST', '/api/boards/b-sprint/members', () =>
      refusal(409, 'already_member', ''),
    )
    const dialog = await openSettingsOf('Sprint planning')

    await userEvent.type(dialog.getByLabelText('Add a person'), GRACE.email)
    await userEvent.click(dialog.getByRole('button', { name: 'Add' }))

    expect(await dialog.findByRole('alert')).toHaveTextContent(
      'This person is already a member of the board.',
    )
  })

  it('changes a role and removes a member', async () => {
    const current = serve(details())
    const membership = `/api/boards/b-sprint/members/${GRACE.id}`
    server.on('PATCH', membership, (call: Call) => {
      const member = { ...details().members[1], ...(call.body as object) }
      current.board = details({ members: [details().members[0], member] })
      return member
    })
    server.on('DELETE', membership, () => {
      current.board = details({ members: [details().members[0]] })
    })
    const dialog = await openSettingsOf('Sprint planning')

    await userEvent.selectOptions(
      dialog.getByRole('combobox', { name: 'Role of Grace Hopper' }),
      'viewer',
    )
    await waitFor(() =>
      expect(server.requests('PATCH', membership)[0]?.body).toEqual({
        role: 'viewer',
      }),
    )
    await waitFor(() =>
      expect(
        dialog.getByRole('combobox', { name: 'Role of Grace Hopper' }),
      ).toHaveValue('viewer'),
    )

    await userEvent.click(
      dialog.getByRole('button', { name: 'Remove Grace Hopper' }),
    )
    await waitFor(() => expect(people(dialog)).toHaveLength(1))
    expect(server.requests('DELETE', membership)).toHaveLength(1)
  })
})

describe('several owners', () => {
  const CO_OWNED = details({
    members: [
      { id: ADA.id, name: ADA.name, email: ADA.email, role: 'owner' },
      { id: GRACE.id, name: GRACE.name, email: GRACE.email, role: 'owner' },
    ],
  })

  it('asks first and changes nothing when the owner backs out', async () => {
    serve(details())
    const dialog = await openSettingsOf('Sprint planning')

    await userEvent.click(
      dialog.getByRole('button', { name: 'Make Grace Hopper an owner' }),
    )

    const question = within(
      dialog.getByRole('group', { name: 'Make Grace Hopper an owner?' }),
    )
    expect(question.getByText(/You stay an owner/)).toBeInTheDocument()
    await userEvent.click(question.getByRole('button', { name: 'Cancel' }))

    expect(
      dialog.queryByRole('group', { name: 'Make Grace Hopper an owner?' }),
    ).not.toBeInTheDocument()
    expect(server.requests('PUT', '/api/boards/b-sprint/owner')).toHaveLength(0)
  })

  it('makes a member an owner too and stays owner', async () => {
    const current = serve(details())
    server.on('PUT', '/api/boards/b-sprint/owner', () => {
      current.board = CO_OWNED
      return CO_OWNED
    })
    const dialog = await openSettingsOf('Sprint planning')

    await userEvent.click(
      dialog.getByRole('button', { name: 'Make Grace Hopper an owner' }),
    )
    await userEvent.click(
      within(
        dialog.getByRole('group', { name: 'Make Grace Hopper an owner?' }),
      ).getByRole('button', { name: 'Make owner' }),
    )

    await waitFor(() =>
      expect(
        dialog.getByRole('combobox', { name: 'Role of Grace Hopper' }),
      ).toHaveValue('owner'),
    )
    expect(
      server.requests('PUT', '/api/boards/b-sprint/owner')[0].body,
    ).toEqual({ accountId: GRACE.id })
    expect(people(dialog)[0]).toContain('Ada Lovelace (you)')
    expect(
      dialog.queryByRole('button', { name: 'Make Grace Hopper an owner' }),
    ).not.toBeInTheDocument()
    expect(dialog.getByLabelText('Add a person')).toBeInTheDocument()
    // With another owner, Ada can leave as well as delete.
    expect(dialog.getByRole('button', { name: 'Leave board' })).toBeEnabled()
    expect(dialog.getByRole('button', { name: 'Delete board' })).toBeEnabled()
  })

  it('takes the owner role away from another owner', async () => {
    const current = serve(CO_OWNED)
    const membership = `/api/boards/b-sprint/members/${GRACE.id}`
    server.on('PATCH', membership, () => {
      current.board = details()
      return { ...details().members[1], role: 'editor' }
    })
    const dialog = await openSettingsOf('Sprint planning')

    await userEvent.selectOptions(
      dialog.getByRole('combobox', { name: 'Role of Grace Hopper' }),
      'editor',
    )

    await waitFor(() =>
      expect(server.requests('PATCH', membership)[0].body).toEqual({
        role: 'editor',
      }),
    )
  })

  it('lets an owner leave a board with another owner', async () => {
    serve(CO_OWNED)
    const membership = `/api/boards/b-sprint/members/${ADA.id}`
    server.on('DELETE', membership, () => undefined)
    const dialog = await openSettingsOf('Sprint planning')

    await userEvent.click(dialog.getByRole('button', { name: 'Leave board' }))
    expect(
      dialog.getByText(/disappears from your overview/),
    ).toBeInTheDocument()
    await userEvent.click(dialog.getByRole('button', { name: 'Leave' }))

    await waitFor(() =>
      expect(server.requests('DELETE', membership)).toHaveLength(1),
    )
    expect(server.requests('DELETE', '/api/boards/b-sprint')).toHaveLength(0)
  })

  it('says why when the member could not be made an owner', async () => {
    serve(details())
    server.on('PUT', '/api/boards/b-sprint/owner', () =>
      refusal(409, 'account_disabled', 'Disabled.'),
    )
    const dialog = await openSettingsOf('Sprint planning')

    await userEvent.click(
      dialog.getByRole('button', { name: 'Make Grace Hopper an owner' }),
    )
    await userEvent.click(
      within(
        dialog.getByRole('group', { name: 'Make Grace Hopper an owner?' }),
      ).getByRole('button', { name: 'Make owner' }),
    )

    expect(await dialog.findByRole('alert')).toHaveTextContent(
      'This account is disabled.',
    )
    expect(people(dialog)[0]).toContain('Ada Lovelace (you)')
  })
})

describe('invite links', () => {
  beforeEach(() => {
    vi.stubGlobal('navigator', {
      ...navigator,
      clipboard: { writeText: vi.fn().mockResolvedValue(undefined) },
    })
  })

  it('creates a link, shows it and copies it', async () => {
    const current = serve(details())
    server.on('POST', '/api/boards/b-sprint/invite-links', () => {
      current.board = details({ inviteLinks: [EDITOR_LINK] })
      return EDITOR_LINK
    })
    const dialog = await openSettingsOf('Sprint planning')
    expect(
      dialog.getByRole('button', { name: 'Create link for viewers' }),
    ).toBeEnabled()

    await userEvent.click(
      dialog.getByRole('button', { name: 'Create link for editors' }),
    )

    expect(await dialog.findByLabelText('Invite link for editors')).toHaveValue(
      EDITOR_LINK.url,
    )
    expect(
      server.requests('POST', '/api/boards/b-sprint/invite-links')[0].body,
    ).toEqual({ role: 'editor' })
    await userEvent.click(dialog.getByRole('button', { name: 'Copy' }))
    expect(
      await dialog.findByRole('button', { name: 'Copied' }),
    ).toBeInTheDocument()
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(EDITOR_LINK.url)
  })

  it('shows an existing link again with its role and day, and revokes it', async () => {
    const current = serve(details({ inviteLinks: [EDITOR_LINK] }))
    server.on('DELETE', '/api/boards/b-sprint/invite-links/l-editor', () => {
      current.board = details()
    })

    const dialog = await openSettingsOf('Sprint planning')

    expect(dialog.getByLabelText('Invite link for editors')).toHaveValue(
      EDITOR_LINK.url,
    )
    expect(dialog.getByText('Link for editors')).toBeInTheDocument()
    expect(
      dialog.getByText(`Created ${formatDate(EDITOR_LINK.createdAt)}`),
    ).toBeInTheDocument()
    expect(
      dialog.queryByRole('button', { name: 'Create link for editors' }),
    ).not.toBeInTheDocument()

    await userEvent.click(
      dialog.getByRole('button', { name: 'Revoke link for editors' }),
    )

    expect(
      await dialog.findByRole('button', { name: 'Create link for editors' }),
    ).toBeInTheDocument()
    expect(
      dialog.queryByLabelText('Invite link for editors'),
    ).not.toBeInTheDocument()
  })
})

describe('leaving and deleting from the settings', () => {
  it('lets a member leave after asking, and the board is gone from the overview', async () => {
    const current = serve(detailsFor('viewer'))
    const membership = `/api/boards/b-roadmap/members/${ADA.id}`
    server.on('DELETE', membership, () => {
      server.on('GET', '/api/boards', { boards: [], folders: [] })
    })
    const dialog = await openSettingsOf('Roadmap')

    await userEvent.click(dialog.getByRole('button', { name: 'Leave board' }))
    expect(server.requests('DELETE', membership)).toHaveLength(0)
    await userEvent.click(dialog.getByRole('button', { name: 'Leave' }))

    expect(
      await screen.findByRole('heading', { name: 'No boards yet' }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(current.board.role).toBe('viewer')
  })

  it('lets the owner back out of deleting', async () => {
    serve(details())
    const dialog = await openSettingsOf('Sprint planning')

    await userEvent.click(dialog.getByRole('button', { name: 'Delete board' }))
    await userEvent.click(dialog.getByRole('button', { name: 'Cancel' }))

    expect(dialog.getByRole('button', { name: 'Delete board' })).toBeEnabled()
    expect(server.requests('DELETE', '/api/boards/b-sprint')).toHaveLength(0)
  })

  it('lets the owner switch the history and tells the others', async () => {
    const current = serve(details({ history: true, historyAvailable: true }))
    server.on('PUT', '/api/boards/b-sprint/history', (call: Call) => {
      current.board = {
        ...current.board,
        history: (call.body as { on: boolean }).on,
      }
      return call.body
    })

    const dialog = await openSettingsOf('Sprint planning')
    const keep = dialog.getByRole('switch', { name: 'Keep history' })
    expect(keep).toBeChecked()
    await userEvent.click(keep)

    expect(
      server.requests('PUT', '/api/boards/b-sprint/history')[0]?.body,
    ).toEqual({ on: false })
    await waitFor(() => expect(keep).not.toBeChecked())
  })

  it('shows an editor whether the board keeps its history', async () => {
    serve(detailsFor('editor', { history: false, historyAvailable: true }))

    const dialog = await openSettingsOf('Roadmap')

    expect(dialog.queryByRole('switch')).not.toBeInTheDocument()
    expect(
      dialog.getByText('The owner switched the history of this board off.'),
    ).toBeInTheDocument()
  })
})

describe('guest links', () => {
  const LINK: GuestLink = {
    id: 'g-editor',
    role: 'editor',
    url: 'https://boards.example.com/guest/the-guest-token',
    createdAt: '2026-12-08T12:00:00Z',
    endsAt: '2026-12-15T12:00:00Z',
    guests: [
      {
        id: 'guest-kim',
        name: 'Kim',
        joinedAt: '2026-12-08T13:00:00Z',
        lastSeenAt: '2026-12-08T14:00:00Z',
      },
    ],
  }

  it('are not offered while they are switched off', async () => {
    serve(details())
    server.on('GET', '/api/boards/b-sprint/guest-links', {
      available: false,
      links: [],
    })
    const dialog = await openSettingsOf('Sprint planning')
    await waitFor(() =>
      expect(
        server.requests('GET', '/api/boards/b-sprint/guest-links'),
      ).not.toHaveLength(0),
    )
    expect(
      dialog.queryByRole('heading', { name: 'Guest links' }),
    ).not.toBeInTheDocument()
  })

  it('creates a link with the chosen lifetime and removes a guest', async () => {
    serve(details())
    const state = { links: [] as GuestLink[] }
    server.on('GET', '/api/boards/b-sprint/guest-links', () => ({
      available: true,
      links: state.links,
    }))
    server.on('POST', '/api/boards/b-sprint/guest-links', () => {
      state.links = [LINK]
      return LINK
    })
    server.on('DELETE', '/api/boards/b-sprint/guests/guest-kim', () => {
      state.links = [{ ...LINK, guests: [] }]
    })
    const dialog = await openSettingsOf('Sprint planning')

    await userEvent.selectOptions(
      await dialog.findByRole('combobox', { name: 'How long the link works' }),
      '30d',
    )
    await userEvent.click(
      dialog.getByRole('button', { name: 'Create guest link to edit' }),
    )

    expect(await dialog.findByLabelText('Guest link to edit')).toHaveValue(
      LINK.url,
    )
    expect(
      server.requests('POST', '/api/boards/b-sprint/guest-links')[0].body,
    ).toEqual({ role: 'editor', lifetime: '30d' })
    expect(
      dialog.getByText(`Works until ${formatDate(LINK.endsAt!)}`),
    ).toBeInTheDocument()

    await userEvent.click(dialog.getByRole('button', { name: 'Remove Kim' }))
    expect(
      await dialog.findByText('Nobody has joined yet.'),
    ).toBeInTheDocument()
  })
})

describe('API tokens of a board', () => {
  const OVERVIEW = {
    api: true,
    mcp: true,
    address: 'https://boards.example.com/api/v1',
    all: true,
    tokens: [
      {
        id: 't-grace',
        name: 'Grace’s import',
        scope: 'boards:read boards:write',
        createdAt: '2026-12-10T10:00:00Z',
        expiresAt: null,
        lastUsedAt: null,
        accountId: 'grace',
        accountName: 'Grace Hopper',
      },
    ],
  }

  it('shows an owner everybody’s tokens and creates one for the board', async () => {
    serve(details())
    server.on('GET', '/api/boards/b-sprint/tokens', OVERVIEW)
    server.on('POST', '/api/boards/b-sprint/tokens', (call: Call) => ({
      token: 'bct_board_secret',
      overview: {
        ...OVERVIEW,
        tokens: [
          ...OVERVIEW.tokens,
          {
            ...OVERVIEW.tokens[0],
            id: 't-ada',
            name: (call.body as { name: string }).name,
            accountName: 'Ada Lovelace',
          },
        ],
      },
    }))
    server.on('DELETE', '/api/boards/b-sprint/tokens/t-grace', undefined)
    const dialog = await openSettingsOf('Sprint planning')

    const list = await dialog.findByRole('list', { name: 'API tokens' })
    expect(within(list).getByText(/by Grace Hopper/)).toBeInTheDocument()
    expect(
      dialog.getByRole('link', { name: 'API documentation (Swagger)' }),
    ).toHaveAttribute('href', 'https://boards.example.com/api/v1/docs')

    await userEvent.type(
      dialog.getByLabelText('Name of the new token'),
      'Retro import',
    )
    await userEvent.click(dialog.getByRole('radio', { name: 'Read and edit' }))
    await userEvent.click(dialog.getByRole('button', { name: 'Create token' }))
    expect(
      await screen.findByDisplayValue('bct_board_secret'),
    ).toBeInTheDocument()
    expect(
      server.requests('POST', '/api/boards/b-sprint/tokens')[0].body,
    ).toEqual({ name: 'Retro import', access: 'write', days: 90 })
    await userEvent.click(screen.getByRole('button', { name: 'Done' }))

    await userEvent.click(
      dialog.getByRole('button', { name: 'Revoke Grace’s import' }),
    )
    await userEvent.click(
      within(
        screen.getByRole('dialog', { name: 'Revoke this token?' }),
      ).getByRole('button', { name: 'Revoke token' }),
    )
    await waitFor(() =>
      expect(
        server.requests('DELETE', '/api/boards/b-sprint/tokens/t-grace'),
      ).toHaveLength(1),
    )
  })

  it('lets a viewer create only tokens that read', async () => {
    serve(detailsFor('viewer'))
    server.on('GET', '/api/boards/b-roadmap/tokens', {
      ...OVERVIEW,
      all: false,
      tokens: [],
    })
    const dialog = await openSettingsOf('Roadmap')

    expect(
      await dialog.findByText('There are no tokens for this board.'),
    ).toBeInTheDocument()
    expect(
      dialog.getByText('As a viewer, you can create tokens that only read.'),
    ).toBeInTheDocument()
    expect(dialog.getByRole('radio', { name: 'Read and edit' })).toBeDisabled()
    expect(dialog.getByRole('radio', { name: 'Read only' })).toBeChecked()
  })
})
