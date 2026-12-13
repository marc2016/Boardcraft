import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import { announcePreviewStored } from '@/boards/previewStored'
import type { Board, Overview } from '@/lib/api'
import { formatDate } from '@/lib/format'
import { board, CLIENTS, sharedBoard } from '@/test/boards'
import { renderAppAt } from '@/test/render'
import { ADA, refusal, server, type Call } from '@/test/server'

/** The server's answer for the overview; handlers of a test change it. */
function serve(overview: Overview) {
  const current = { ...overview }
  server.on('GET', '/api/boards', () => current)
  return current
}

function boardNames() {
  const list = screen.queryByRole('list', { name: 'Boards' })
  return list
    ? within(list)
        .getAllByRole('link')
        .map((link) => link.textContent)
    : []
}

function tile(name: string) {
  return screen.getByRole('link', { name: new RegExp(`^${name}`) })
}

async function chooseFromMenu(of: string, entry: string) {
  await userEvent.click(screen.getByRole('button', { name: `Menu of ${of}` }))
  await userEvent.click(await screen.findByRole('menuitem', { name: entry }))
}

describe('overview of boards', () => {
  it('shows own and shared boards as tiles and names the owner of the shared ones', async () => {
    serve({ boards: [board(), sharedBoard()], folders: [] })

    await renderAppAt('/')

    expect(
      screen.getByRole('heading', { level: 1, name: 'All boards' }),
    ).toBeInTheDocument()
    const own = await screen.findByRole('link', { name: /^Sprint planning/ })
    expect(own).toHaveAttribute('href', '/b/b-sprint')
    expect(own).toHaveTextContent(`Edited ${formatDate(board().lastEditedAt)}`)
    expect(own).not.toHaveTextContent('Ada Lovelace')
    expect(own.querySelector('[data-placeholder="true"]')).toBeInTheDocument()
    expect(tile('Roadmap')).toHaveTextContent('Grace Hopper')
    expect(boardNames()).toHaveLength(2)
  })

  it('shows the picture of a board that has one, and the placeholder when it cannot be loaded', async () => {
    serve({ boards: [board({ previewVersion: 3 })], folders: [] })

    await renderAppAt('/')

    const own = await screen.findByRole('link', { name: /^Sprint planning/ })
    const picture = own.querySelector('img')!
    expect(picture).toHaveAttribute('src', '/api/boards/b-sprint/preview?v=3')
    expect(own.querySelector('[data-placeholder="true"]')).toBeNull()

    fireEvent.error(picture)

    expect(own.querySelector('img')).toBeNull()
    expect(own.querySelector('[data-placeholder="true"]')).toBeInTheDocument()
  })

  it('loads the list again when the picture of a board was stored', async () => {
    const current = serve({ boards: [board()], folders: [] })
    await renderAppAt('/')
    const own = await screen.findByRole('link', { name: /^Sprint planning/ })
    expect(own.querySelector('img')).toBeNull()

    current.boards = [board({ previewVersion: 1 })]
    act(() => announcePreviewStored())

    await waitFor(() =>
      expect(tile('Sprint planning').querySelector('img')).toHaveAttribute(
        'src',
        '/api/boards/b-sprint/preview?v=1',
      ),
    )
  })

  it('says that there are no boards yet and offers to create one', async () => {
    await renderAppAt('/')

    expect(
      await screen.findByRole('heading', { name: 'No boards yet' }),
    ).toBeInTheDocument()
    await userEvent.click(
      screen.getByRole('button', { name: 'Create a board' }),
    )
    expect(
      screen.getByRole('dialog', { name: 'New board' }),
    ).toBeInTheDocument()
  })

  it('says when the boards cannot be loaded and tries again', async () => {
    server.on('GET', '/api/boards', () => refusal(500, 'broken', 'Broken.'))
    await renderAppAt('/')
    expect(await screen.findByRole('alert')).toHaveTextContent('Broken.')

    serve({ boards: [board()], folders: [] })
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))

    expect(
      await screen.findByRole('link', { name: /^Sprint planning/ }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('imports a board from a file and says what was left out', async () => {
    const overview = serve({ boards: [], folders: [] })
    server.on('POST', '/api/boards/import', () => {
      const created = board({ name: 'Imported plan' })
      overview.boards = [created]
      return { board: created, skipped: 2 }
    })
    await renderAppAt('/')
    await screen.findByRole('button', { name: 'Import board' })

    const input = document.querySelector<HTMLInputElement>(
      '[data-slot="board-file-input"]',
    )!
    await userEvent.upload(
      input,
      new File(['zip'], 'plan.boardcraft', { type: '' }),
    )

    expect(
      await screen.findByText(/“Imported plan” was imported\. 2 elements were/),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Open the board' }),
    ).toHaveAttribute('href', `/b/${board().id}`)
    expect(server.requests('POST', '/api/boards/import')).toHaveLength(1)
  })

  it('shows why a file cannot be imported', async () => {
    serve({ boards: [], folders: [] })
    server.on('POST', '/api/boards/import', () =>
      refusal(
        400,
        'invalid_board_file',
        'The file is not a Boardcraft board file.',
      ),
    )
    await renderAppAt('/')
    await screen.findByRole('button', { name: 'Import board' })

    await userEvent.upload(
      document.querySelector<HTMLInputElement>(
        '[data-slot="board-file-input"]',
      )!,
      new File(['nope'], 'plan.boardcraft'),
    )

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The file is not a valid Boardcraft board file.',
    )
  })

  it('explains that a Miro backup file cannot be imported', async () => {
    serve({ boards: [], folders: [] })
    await renderAppAt('/')
    await screen.findByRole('button', { name: 'Import board' })

    // The file picker can be told to show every file.
    await userEvent
      .setup({ applyAccept: false })
      .upload(
        document.querySelector<HTMLInputElement>(
          '[data-slot="board-file-input"]',
        )!,
        new File(['encrypted'], 'Retro.RTB'),
      )

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Miro encrypts its backup files (.rtb)',
    )
    expect(server.requests('POST', '/api/boards/import')).toHaveLength(0)
  })

  it('creates a board and shows it', async () => {
    const overview = serve({ boards: [], folders: [] })
    server.on('POST', '/api/boards', (call: Call) => {
      const created = board({ name: (call.body as Board).name })
      overview.boards = [created]
      return created
    })
    await renderAppAt('/')

    await userEvent.click(
      await screen.findByRole('button', { name: 'New board' }),
    )
    const dialog = screen.getByRole('dialog', { name: 'New board' })
    const name = within(dialog).getByLabelText('Name')
    expect(name).toHaveValue('Untitled board')
    await userEvent.clear(name)
    await userEvent.type(name, 'Workshop')
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Create board' }),
    )

    expect(
      await screen.findByRole('link', { name: /^Workshop/ }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(server.requests('POST', '/api/boards')[0].body).toEqual({
      name: 'Workshop',
      folderId: null,
    })
  })

  it('shows what the server says about a name it does not take', async () => {
    server.on('POST', '/api/boards', () =>
      refusal(400, 'invalid_name', 'A name has 1 to 100 characters.'),
    )
    await renderAppAt('/')
    await userEvent.click(
      await screen.findByRole('button', { name: 'New board' }),
    )

    await userEvent.click(screen.getByRole('button', { name: 'Create board' }))

    const dialog = screen.getByRole('dialog', { name: 'New board' })
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'A name has 1 to 100 characters.',
    )
  })
})

describe('folders', () => {
  it('shows folders as tiles before the boards that are in none', async () => {
    serve({
      boards: [
        board(),
        sharedBoard({ folderId: CLIENTS.id }),
        board({ id: 'b-offer', name: 'Offer', folderId: CLIENTS.id }),
      ],
      folders: [CLIENTS],
    })

    await renderAppAt('/')

    const folders = await screen.findByRole('list', { name: 'Folders' })
    const folder = within(folders).getByRole('link', { name: /Clients/ })
    expect(folder).toHaveAttribute('href', '/folders/f-clients')
    expect(folder).toHaveTextContent('2 boards')
    expect(boardNames()).toHaveLength(1)
    expect(tile('Sprint planning')).toBeInTheDocument()
  })

  it('shows the boards of a folder, the path, and "All boards" as the current entry', async () => {
    serve({
      boards: [board(), sharedBoard({ folderId: CLIENTS.id })],
      folders: [CLIENTS],
    })

    await renderAppAt('/folders/f-clients')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Clients' }),
    ).toBeInTheDocument()
    expect(
      within(screen.getByRole('navigation', { name: 'Path' })).getByRole(
        'link',
        { name: 'All boards' },
      ),
    ).toHaveAttribute('href', '/')
    expect(boardNames()).toHaveLength(1)
    expect(tile('Roadmap')).toBeInTheDocument()
    expect(
      within(screen.getByRole('navigation', { name: 'Main' })).getByRole(
        'link',
        { name: 'All boards' },
      ),
    ).toHaveAttribute('aria-current', 'page')
    // Folders go inside folders, too.
    expect(
      screen.getByRole('button', { name: 'New folder' }),
    ).toBeInTheDocument()
  })

  it('creates a board inside the open folder', async () => {
    serve({ boards: [], folders: [CLIENTS] })
    server.on('POST', '/api/boards', () => board({ folderId: CLIENTS.id }))
    await renderAppAt('/folders/f-clients')
    expect(await screen.findByText('This folder is empty.')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'New board' }))
    await userEvent.click(screen.getByRole('button', { name: 'Create board' }))

    await waitFor(() =>
      expect(server.requests('POST', '/api/boards')[0]?.body).toEqual({
        name: 'Untitled board',
        folderId: 'f-clients',
      }),
    )
  })

  it('says "Folder not found" for a folder that is not there', async () => {
    serve({ boards: [board()], folders: [CLIENTS] })

    await renderAppAt('/folders/of-somebody-else')

    expect(
      await screen.findByRole('heading', { name: 'Folder not found' }),
    ).toBeInTheDocument()
  })

  it('creates, renames and deletes a folder', async () => {
    const overview = serve({ boards: [], folders: [] })
    server.on('POST', '/api/folders', (call: Call) => {
      overview.folders = [{ ...CLIENTS, ...(call.body as object) }]
      return overview.folders[0]
    })
    server.on('PATCH', '/api/folders/f-clients', (call: Call) => {
      overview.folders = [{ ...CLIENTS, ...(call.body as object) }]
      return overview.folders[0]
    })
    server.on('DELETE', '/api/folders/f-clients', () => {
      overview.folders = []
    })
    await renderAppAt('/')

    await userEvent.click(
      await screen.findByRole('button', { name: 'New folder' }),
    )
    await userEvent.type(screen.getByLabelText('Name'), 'Clients')
    await userEvent.click(screen.getByRole('button', { name: 'Create folder' }))
    const folder = await screen.findByRole('link', { name: /Clients/ })
    expect(folder).toHaveTextContent('0 boards')

    await chooseFromMenu('folder Clients', 'Rename')
    const name = screen.getByLabelText('Name')
    await userEvent.clear(name)
    await userEvent.type(name, 'Customers')
    await userEvent.click(screen.getByRole('button', { name: 'Rename' }))
    expect(
      await screen.findByRole('link', { name: /Customers/ }),
    ).toBeInTheDocument()
    expect(server.requests('PATCH', '/api/folders/f-clients')[0].body).toEqual({
      name: 'Customers',
    })

    await chooseFromMenu('folder Customers', 'Delete')
    const dialog = screen.getByRole('dialog', {
      name: 'Delete folder “Customers”?',
    })
    expect(dialog).toHaveTextContent(
      'The boards and folders in it are kept and move to “All boards”.',
    )
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Delete folder' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('list', { name: 'Folders' }),
      ).not.toBeInTheDocument(),
    )
  })

  it('moves a board into a folder and back', async () => {
    const overview = serve({ boards: [board()], folders: [CLIENTS] })
    server.on('PUT', '/api/boards/b-sprint/folder', (call: Call) => {
      overview.boards = [board(call.body as Partial<Board>)]
      return overview.boards[0]
    })
    await renderAppAt('/')
    await screen.findByRole('link', { name: /^Sprint planning/ })

    await chooseFromMenu('Sprint planning', 'Move to folder')
    const dialog = screen.getByRole('dialog', {
      name: 'Move “Sprint planning”',
    })
    expect(
      within(dialog).getByRole('radio', { name: 'No folder' }),
    ).toBeChecked()
    await userEvent.click(
      within(dialog).getByRole('radio', { name: 'Clients' }),
    )
    await userEvent.click(within(dialog).getByRole('button', { name: 'Move' }))

    await waitFor(() => expect(boardNames()).toHaveLength(0))
    expect(screen.getByRole('link', { name: /Clients/ })).toHaveTextContent(
      '1 board',
    )
    expect(
      server.requests('PUT', '/api/boards/b-sprint/folder')[0].body,
    ).toEqual({ folderId: 'f-clients' })

    await userEvent.click(screen.getByRole('link', { name: /Clients/ }))
    await chooseFromMenu('Sprint planning', 'Move to folder')
    await userEvent.click(screen.getByRole('radio', { name: 'No folder' }))
    await userEvent.click(screen.getByRole('button', { name: 'Move' }))

    expect(await screen.findByText('This folder is empty.')).toBeInTheDocument()
    expect(
      server.requests('PUT', '/api/boards/b-sprint/folder')[1].body,
    ).toEqual({ folderId: null })
  })
})

describe('views of the overview', () => {
  it('lists under "Recent" the boards the person opened, latest first, at most 12', async () => {
    const opened = Array.from({ length: 13 }, (_, index) =>
      board({
        id: `b-${index}`,
        name: `Board ${String(index).padStart(2, '0')}`,
        lastOpenedByMeAt: `2026-12-${String(index + 1).padStart(2, '0')}T10:00:00Z`,
        // In a folder, which "Recent" ignores.
        folderId: index === 12 ? CLIENTS.id : null,
      }),
    )
    serve({
      boards: [board({ name: 'Never opened' }), ...opened],
      folders: [CLIENTS],
    })

    await renderAppAt('/')
    await userEvent.click(await screen.findByRole('link', { name: 'Recent' }))

    expect(
      screen.getByRole('heading', { level: 1, name: 'Recent' }),
    ).toBeInTheDocument()
    const names = boardNames()
    expect(names).toHaveLength(12)
    expect(names[0]).toContain('Board 12')
    expect(names[11]).toContain('Board 01')
    expect(screen.queryByText(/Never opened/)).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Recent' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(
      screen.queryByRole('button', { name: 'New board' }),
    ).not.toBeInTheDocument()
  })

  it('lists under "Shared with me" the boards of others, wherever they are filed', async () => {
    serve({
      boards: [
        board(),
        sharedBoard({ folderId: CLIENTS.id }),
        sharedBoard({ id: 'b-budget', name: 'Budget', role: 'viewer' }),
      ],
      folders: [CLIENTS],
    })

    await renderAppAt('/shared')

    expect(
      await screen.findByRole('link', { name: /^Roadmap/ }),
    ).toBeInTheDocument()
    expect(tile('Budget')).toBeInTheDocument()
    expect(boardNames()).toHaveLength(2)
    expect(
      screen.queryByRole('list', { name: 'Folders' }),
    ).not.toBeInTheDocument()
  })

  it('says so when a view has nothing to show', async () => {
    serve({ boards: [board()], folders: [] })

    await renderAppAt('/recent')
    expect(
      await screen.findByText('You have not opened a board yet.'),
    ).toBeInTheDocument()

    await userEvent.click(screen.getByRole('link', { name: 'Shared with me' }))
    expect(
      screen.getByText('Nobody has shared a board with you yet.'),
    ).toBeInTheDocument()
  })
})

describe('search', () => {
  it('narrows the boards by name, looks into folders, and says when nothing matches', async () => {
    serve({
      boards: [
        board(),
        board({ id: 'b-plan', name: 'Floor PLAN', folderId: CLIENTS.id }),
        sharedBoard(),
      ],
      folders: [CLIENTS],
    })
    await renderAppAt('/')
    await screen.findByRole('link', { name: /^Sprint planning/ })
    const search = screen.getByRole('searchbox', { name: 'Search boards' })

    await userEvent.type(search, 'plan')

    // The search waits a moment before it asks the server.
    await screen.findByRole('link', { name: /^Floor PLAN/ })
    expect(boardNames()).toHaveLength(2)
    expect(tile('Sprint planning')).toBeInTheDocument()
    expect(
      screen.queryByRole('list', { name: 'Folders' }),
    ).not.toBeInTheDocument()

    await userEvent.type(search, 'et')
    expect(
      await screen.findByText('No board matches “planet”.'),
    ).toBeInTheDocument()
    expect(boardNames()).toHaveLength(0)

    await userEvent.clear(search)
    expect(
      await screen.findByRole('list', { name: 'Folders' }),
    ).toBeInTheDocument()
    expect(boardNames()).toHaveLength(2)
  })

  it('searches only the boards of the current view elsewhere', async () => {
    serve({ boards: [board(), sharedBoard()], folders: [] })
    await renderAppAt('/shared')
    await screen.findByRole('link', { name: /^Roadmap/ })

    await userEvent.type(screen.getByRole('searchbox'), 'sprint')

    expect(
      await screen.findByText('No board matches “sprint”.'),
    ).toBeInTheDocument()
  })
})

describe('board menu', () => {
  async function entriesOf(name: string) {
    await userEvent.click(
      screen.getByRole('button', { name: `Menu of ${name}` }),
    )
    const entries = (await screen.findAllByRole('menuitem')).map(
      (item) => item.textContent,
    )
    await userEvent.keyboard('{Escape}')
    return entries
  }

  it('offers what the role allows', async () => {
    serve({
      boards: [
        board(),
        sharedBoard(),
        sharedBoard({ id: 'b-budget', name: 'Budget', role: 'viewer' }),
      ],
      folders: [],
    })
    await renderAppAt('/')
    await screen.findByRole('link', { name: /^Sprint planning/ })

    expect(await entriesOf('Sprint planning')).toEqual([
      'Rename',
      'Duplicate',
      'Move to folder',
      'Settings',
      'Publish as template',
      'Delete',
    ])
    expect(await entriesOf('Roadmap')).toEqual([
      'Rename',
      'Duplicate',
      'Move to folder',
      'Settings',
      'Leave board',
    ])
    expect(await entriesOf('Budget')).toEqual([
      'Move to folder',
      'Settings',
      'Leave board',
    ])
  })

  it('renames a board', async () => {
    const overview = serve({ boards: [board()], folders: [] })
    server.on('PATCH', '/api/boards/b-sprint', (call: Call) => {
      overview.boards = [board(call.body as Partial<Board>)]
      return overview.boards[0]
    })
    await renderAppAt('/')
    await screen.findByRole('link', { name: /^Sprint planning/ })

    await chooseFromMenu('Sprint planning', 'Rename')
    const name = screen.getByLabelText('Name')
    expect(name).toHaveValue('Sprint planning')
    await userEvent.clear(name)
    await userEvent.type(name, 'Sprint 42')
    await userEvent.click(screen.getByRole('button', { name: 'Rename' }))

    expect(
      await screen.findByRole('link', { name: /^Sprint 42/ }),
    ).toBeInTheDocument()
    expect(server.requests('PATCH', '/api/boards/b-sprint')[0].body).toEqual({
      name: 'Sprint 42',
    })
  })

  it('moves a board to the trash after asking', async () => {
    const overview = serve({ boards: [board()], folders: [] })
    server.on('DELETE', '/api/boards/b-sprint', () => {
      overview.boards = []
    })
    await renderAppAt('/')
    await screen.findByRole('link', { name: /^Sprint planning/ })

    await chooseFromMenu('Sprint planning', 'Delete')
    const dialog = screen.getByRole('dialog', {
      name: 'Delete “Sprint planning”?',
    })
    expect(dialog).toHaveTextContent('restore it from there for 30 days')
    expect(server.requests('DELETE', '/api/boards/b-sprint')).toHaveLength(0)
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Move to trash' }),
    )

    expect(
      await screen.findByRole('heading', { name: 'No boards yet' }),
    ).toBeInTheDocument()
    expect(server.requests('DELETE', '/api/boards/b-sprint')).toHaveLength(1)
  })

  it('leaves a board of somebody else after asking', async () => {
    const overview = serve({ boards: [sharedBoard()], folders: [] })
    const membership = `/api/boards/b-roadmap/members/${ADA.id}`
    server.on('DELETE', membership, () => {
      overview.boards = []
    })
    await renderAppAt('/')
    await screen.findByRole('link', { name: /^Roadmap/ })

    await chooseFromMenu('Roadmap', 'Leave board')
    await userEvent.click(screen.getByRole('button', { name: 'Leave' }))

    await waitFor(() => expect(boardNames()).toHaveLength(0))
    expect(server.requests('DELETE', membership)).toHaveLength(1)
  })

  it('keeps the dialog open and says what went wrong', async () => {
    serve({ boards: [board()], folders: [] })
    server.on('DELETE', '/api/boards/b-sprint', () =>
      refusal(403, 'forbidden', 'No.'),
    )
    await renderAppAt('/')
    await screen.findByRole('link', { name: /^Sprint planning/ })

    await chooseFromMenu('Sprint planning', 'Delete')
    await userEvent.click(screen.getByRole('button', { name: 'Move to trash' }))

    const dialog = screen.getByRole('dialog')
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Your role does not allow this.',
    )
  })

  it('can be used with the keyboard, and gives the focus back to its button', async () => {
    const user = userEvent.setup()
    serve({ boards: [board()], folders: [] })
    await renderAppAt('/')
    await screen.findByRole('link', { name: /^Sprint planning/ })
    const button = screen.getByRole('button', {
      name: 'Menu of Sprint planning',
    })

    button.focus()
    await user.keyboard('{Enter}')
    expect(
      await screen.findByRole('menuitem', { name: 'Rename' }),
    ).toHaveFocus()
    await user.keyboard('{ArrowDown}{ArrowDown}')
    expect(
      screen.getByRole('menuitem', { name: 'Move to folder' }),
    ).toHaveFocus()
    await user.keyboard('{Enter}')

    expect(
      await screen.findByRole('dialog', { name: 'Move “Sprint planning”' }),
    ).toBeInTheDocument()
    await user.keyboard('{Escape}')

    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    )
    await waitFor(() => expect(button).toHaveFocus())
  })
})

describe('duplicating and templates', () => {
  it('duplicates a board and shows the copy', async () => {
    const overview = serve({ boards: [board()], folders: [] })
    server.on('POST', '/api/boards/b-sprint/duplicate', () => {
      const copy = board({ id: 'b-copy', name: 'Copy of Sprint planning' })
      overview.boards = [copy, ...overview.boards]
      return copy
    })
    await renderAppAt('/')
    await screen.findByRole('link', { name: /^Sprint planning/ })

    await chooseFromMenu('Sprint planning', 'Duplicate')

    expect(
      await screen.findByRole('link', { name: /^Copy of Sprint planning/ }),
    ).toBeInTheDocument()
    expect(boardNames()).toHaveLength(2)
  })

  it('offers neither duplicating nor publishing to a viewer', async () => {
    serve({ boards: [sharedBoard({ role: 'viewer' })], folders: [] })
    await renderAppAt('/')
    await screen.findByRole('link', { name: /^Roadmap/ })

    await userEvent.click(
      screen.getByRole('button', { name: 'Menu of Roadmap' }),
    )

    expect(
      await screen.findByRole('menuitem', { name: 'Settings' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('menuitem', { name: 'Duplicate' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('menuitem', { name: 'Publish as template' }),
    ).not.toBeInTheDocument()
  })

  it('publishes a board as a template with a name and a description', async () => {
    const overview = serve({ boards: [board()], folders: [] })
    server.on('POST', '/api/templates', () => {
      overview.boards = [board({ templateId: 't-1' })]
      return {}
    })
    await renderAppAt('/')
    await screen.findByRole('link', { name: /^Sprint planning/ })

    await chooseFromMenu('Sprint planning', 'Publish as template')
    const dialog = await screen.findByRole('dialog', {
      name: 'Publish as template',
    })
    expect(within(dialog).getByLabelText('Name')).toHaveValue('Sprint planning')
    await userEvent.type(
      within(dialog).getByLabelText('Description (optional)'),
      'Goals and capacity',
    )
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Publish' }),
    )

    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    )
    expect(server.requests('POST', '/api/templates')[0].body).toEqual({
      boardId: 'b-sprint',
      name: 'Sprint planning',
      description: 'Goals and capacity',
    })
    await userEvent.click(
      screen.getByRole('button', { name: 'Menu of Sprint planning' }),
    )
    expect(
      await screen.findByRole('menuitem', { name: 'Update template' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('menuitem', { name: 'Publish as template' }),
    ).not.toBeInTheDocument()
  })

  it('updates the template of a board after asking', async () => {
    serve({ boards: [board({ templateId: 't-1' })], folders: [] })
    server.on('PUT', '/api/templates/t-1/snapshot', {})
    await renderAppAt('/')
    await screen.findByRole('link', { name: /^Sprint planning/ })

    await chooseFromMenu('Sprint planning', 'Update template')
    await userEvent.click(
      await screen.findByRole('button', { name: 'Update template' }),
    )

    await waitFor(() =>
      expect(
        server.requests('PUT', '/api/templates/t-1/snapshot'),
      ).toHaveLength(1),
    )
  })

  it('links to the templates from the dialog for a new board', async () => {
    serve({ boards: [board()], folders: [] })
    server.on('GET', '/api/templates', [])
    await renderAppAt('/')

    await userEvent.click(
      await screen.findByRole('button', { name: 'New board' }),
    )
    await userEvent.click(
      await screen.findByRole('link', { name: 'Start from a template' }),
    )

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Templates' }),
    ).toBeInTheDocument()
  })
})

describe('boards a page at a time', () => {
  /** Boards "Board 1" to "Board n" at the top level, the last one worked on last. */
  function many(n: number): Board[] {
    return Array.from({ length: n }, (_, index) =>
      board({
        id: `b-${index + 1}`,
        name: `Board ${index + 1}`,
        lastEditedAt: new Date(Date.UTC(2026, 0, 1, 0, index)).toISOString(),
      }),
    ).reverse()
  }

  it('shows 48 boards, says how many there are and shows more on request', async () => {
    serve({ boards: many(60), folders: [] })
    await renderAppAt('/')
    await screen.findByRole('link', { name: /^Board 60/ })

    expect(boardNames()).toHaveLength(48)
    expect(screen.getByText('48 of 60 boards')).toBeInTheDocument()

    await userEvent.click(
      screen.getByRole('button', { name: 'Show more boards' }),
    )

    await waitFor(() => expect(boardNames()).toHaveLength(60))
    expect(
      screen.queryByRole('button', { name: 'Show more boards' }),
    ).not.toBeInTheDocument()
    expect(
      server.requests('GET', '/api/boards?view=all&offset=48&limit=48'),
    ).toHaveLength(1)
  })

  it('keeps as many boards as were shown when the list is loaded again', async () => {
    const current = serve({ boards: many(60), folders: [] })
    await renderAppAt('/')
    await screen.findByRole('link', { name: /^Board 60/ })
    await userEvent.click(
      screen.getByRole('button', { name: 'Show more boards' }),
    )
    await waitFor(() => expect(boardNames()).toHaveLength(60))

    current.boards = current.boards.map((entry) =>
      entry.id === 'b-1' ? { ...entry, name: 'Renamed' } : entry,
    )
    act(() => announcePreviewStored())

    await screen.findByRole('link', { name: /^Renamed/ })
    expect(boardNames()).toHaveLength(60)
  })

  it('finds a board on the server that is not loaded yet', async () => {
    serve({ boards: many(60), folders: [] })
    await renderAppAt('/')
    await screen.findByRole('link', { name: /^Board 60/ })
    expect(screen.queryByRole('link', { name: /^Board 1$/ })).toBeNull()

    await userEvent.type(screen.getByRole('searchbox'), 'board 1')

    await screen.findByRole('link', { name: /^Board 1Edited/ })
    expect(boardNames()).toHaveLength(11)
  })

  it('counts the boards of a folder on the server', async () => {
    serve({
      boards: [
        board({ folderId: CLIENTS.id }),
        board({ id: 'b-2', folderId: CLIENTS.id }),
      ],
      folders: [CLIENTS],
    })
    await renderAppAt('/')

    expect(await screen.findByText(/2 boards/)).toBeInTheDocument()
  })
})
