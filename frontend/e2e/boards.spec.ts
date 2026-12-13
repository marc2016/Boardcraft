import type { Page } from '@playwright/test'

import {
  boardTile,
  colours,
  css,
  expect,
  mainContent,
  mainNavigation,
  settled,
  test,
  expectFocusRing,
} from './fixtures'

const folders = (page: Page) => page.getByRole('list', { name: 'Folders' })
const boards = (page: Page) => page.getByRole('list', { name: 'Boards' })
const menuOf = (page: Page, name: string) =>
  page.getByRole('button', { name: `Menu of ${name}` })
const settingsDialog = (page: Page) =>
  page.getByRole('dialog', { name: 'Board settings' })

async function openSettingsOf(page: Page, name: string) {
  await menuOf(page, name).click()
  await page.getByRole('menuitem', { name: 'Settings' }).click()
  await expect(
    settingsDialog(page).getByRole('heading', { name: 'Details' }),
  ).toBeVisible()
}

test.describe('overview of boards', () => {
  test('is the entry page: folders as flat tiles above the boards as tiles with a preview', async ({
    page,
  }) => {
    await page.goto('/')

    await expect(
      mainContent(page).getByRole('heading', { level: 1, name: 'All boards' }),
    ).toBeVisible()
    await expect(folders(page).getByRole('listitem')).toHaveCount(1)
    await expect(boards(page).getByRole('listitem')).toHaveCount(4)

    const folder = (await folders(page).getByRole('listitem').boundingBox())!
    const tile = boardTile(page, 'Sprint planning')
    const tileBox = (await tile.boundingBox())!
    expect(folder.y + folder.height).toBeLessThanOrEqual(tileBox.y)
    expect(folder.height).toBeLessThan(tileBox.height / 2)

    // The preview is on top, the name and the details are below it.
    const preview = (await tile
      .locator('[data-slot="board-preview"]')
      .boundingBox())!
    const name = (await tile.getByText('Sprint planning').boundingBox())!
    expect(preview.y).toBeLessThan(name.y)
    expect(preview.y + preview.height).toBeLessThanOrEqual(name.y)
    expect(preview.width).toBeGreaterThan(tileBox.width - 4)
    await expect(tile).toContainText('Edited')
    // Somebody else's board names its owner.
    await expect(boardTile(page, 'Roadmap 2027')).toContainText('Grace Hopper')
    await expect(tile).not.toContainText('Ada Lovelace')
  })

  test('tiles sit side by side on a wide screen and are floating surfaces', async ({
    page,
  }) => {
    await page.goto('/')

    const first = (await boardTile(page, 'Sprint planning').boundingBox())!
    const second = (await boardTile(page, 'Roadmap 2027').boundingBox())!
    expect(second.y).toBe(first.y)
    expect(second.x).toBeGreaterThan(first.x + first.width)
    const tile = boardTile(page, 'Sprint planning')
    await expect(tile).toHaveCSS('background-color', colours.glassSurface)
    await expect(tile).not.toHaveCSS('box-shadow', 'none')
    expect(
      parseFloat(await css(tile, 'border-top-left-radius')),
    ).toBeGreaterThan(0)
  })

  test.describe('on a narrow screen', () => {
    test.use({ viewport: { width: 390, height: 800 } })

    test('tiles stack and nothing reaches beyond the screen', async ({
      page,
    }) => {
      await page.goto('/')

      const first = (await boardTile(page, 'Sprint planning').boundingBox())!
      const second = (await boardTile(page, 'Roadmap 2027').boundingBox())!
      expect(second.y).toBeGreaterThan(first.y + first.height - 1)
      expect(first.x + first.width).toBeLessThanOrEqual(390)
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      ).toBe(true)
    })
  })

  test.describe('without boards', () => {
    test.use({ boards: 'none' })

    test('invites to create the first board, and creating one shows its tile', async ({
      page,
    }) => {
      await page.goto('/')
      await expect(
        page.getByRole('heading', { name: 'No boards yet' }),
      ).toBeVisible()

      await page.getByRole('button', { name: 'Create a board' }).click()
      const dialog = page.getByRole('dialog', { name: 'New board' })
      await expect(dialog.getByLabel('Name')).toBeFocused()
      await dialog.getByLabel('Name').fill('Workshop')
      await page.keyboard.press('Enter')

      await expect(dialog).toHaveCount(0)
      await expect(boardTile(page, 'Workshop')).toBeVisible()
      await expect(
        page.getByRole('heading', { name: 'No boards yet' }),
      ).toHaveCount(0)
    })
  })

  test('search narrows the boards and looks into folders', async ({ page }) => {
    await page.goto('/')

    await page
      .getByRole('searchbox', { name: 'Search boards' })
      .fill('LOVELACE')

    await expect(boards(page).getByRole('listitem')).toHaveCount(1)
    await expect(boardTile(page, 'Offer for Lovelace Ltd')).toBeVisible()
    await expect(folders(page)).toHaveCount(0)

    await page.getByRole('searchbox').fill('nothing like this')
    await expect(
      page.getByText('No board matches “nothing like this”.'),
    ).toBeVisible()
  })
})

test.describe('folders and views', () => {
  test('a folder opens at an address of its own, with the path back', async ({
    page,
  }) => {
    await page.goto('/')

    await folders(page)
      .getByRole('link', { name: /Clients/ })
      .click()

    await expect(page).toHaveURL('/folders/f-clients')
    await expect(
      mainContent(page).getByRole('heading', { level: 1, name: 'Clients' }),
    ).toBeVisible()
    await expect(boards(page).getByRole('listitem')).toHaveCount(1)
    await expect(
      mainNavigation(page).getByRole('link', { name: 'All boards' }),
    ).toHaveAttribute('aria-current', 'page')

    await page.reload()
    await expect(boardTile(page, 'Offer for Lovelace Ltd')).toBeVisible()

    await page
      .getByRole('navigation', { name: 'Path' })
      .getByRole('link', { name: 'All boards' })
      .click()
    await expect(page).toHaveURL('/')
    await expect(boards(page).getByRole('listitem')).toHaveCount(4)
  })

  test('folders go inside folders, show their path, and move up when deleted', async ({
    page,
  }) => {
    await page.goto('/folders/f-clients')

    // A folder inside Clients.
    await page.getByRole('button', { name: 'New folder' }).click()
    await page.getByLabel('Name').fill('Acme')
    await page.getByRole('button', { name: 'Create folder' }).click()
    const acme = folders(page).getByRole('link', { name: /Acme/ })
    await expect(acme).toContainText('0 boards')
    await page.goto('/')
    await expect(
      folders(page).getByRole('link', { name: /Clients/ }),
    ).toContainText('1 folder, 1 board')
    await expect(folders(page).getByRole('link', { name: /Acme/ })).toHaveCount(
      0,
    )

    // A board dragged into it from the path above.
    await page.goto('/folders/f-clients')
    await boardTile(page, 'Offer for Lovelace Ltd').dragTo(acme)
    await expect(acme).toContainText('1 board')
    await acme.click()
    const path = page.getByRole('navigation', { name: 'Path' })
    await expect(path.getByRole('link')).toHaveText(['All boards', 'Clients'])
    await expect(boardTile(page, 'Offer for Lovelace Ltd')).toBeVisible()

    // Moved to the top level through its menu, then deleted: its board goes with it to the top.
    await path.getByRole('link', { name: 'Clients' }).click()
    await menuOf(page, 'folder Acme').click()
    await page.getByRole('menuitem', { name: 'Move to folder' }).click()
    const dialog = page.getByRole('dialog', { name: 'Move “Acme”' })
    // Not into itself.
    await expect(dialog.getByRole('radio')).toHaveCount(2)
    await dialog.getByRole('radio', { name: 'No folder' }).check()
    await dialog.getByRole('button', { name: 'Move' }).click()
    await expect(folders(page)).toHaveCount(0)
    await page.goto('/')
    await menuOf(page, 'folder Acme').click()
    await page.getByRole('menuitem', { name: 'Delete' }).click()
    await page.getByRole('button', { name: 'Delete folder' }).click()
    await expect(boardTile(page, 'Offer for Lovelace Ltd')).toBeVisible()
  })

  test('a board moves into a folder through its menu', async ({ page }) => {
    await page.goto('/')

    await menuOf(page, 'Retrospective').click()
    await page.getByRole('menuitem', { name: 'Move to folder' }).click()
    const dialog = page.getByRole('dialog', { name: 'Move “Retrospective”' })
    await dialog.getByRole('radio', { name: 'Clients' }).check()
    await dialog.getByRole('button', { name: 'Move' }).click()

    await expect(dialog).toHaveCount(0)
    await expect(boardTile(page, 'Retrospective')).toHaveCount(0)
    await expect(
      folders(page).getByRole('link', { name: /Clients/ }),
    ).toContainText('2 boards')
  })

  test('a board is dragged into a folder and out again onto the sidebar', async ({
    page,
  }) => {
    await page.goto('/')
    const clients = folders(page).getByRole('link', { name: /Clients/ })

    await boardTile(page, 'Retrospective').dragTo(clients)

    await expect(boardTile(page, 'Retrospective')).toHaveCount(0)
    await expect(clients).toContainText('2 boards')
    await expect(
      page.getByRole('status').filter({ hasText: 'Moved' }),
    ).toHaveText('Moved “Retrospective” to “Clients”.')

    await clients.click()
    await expect(boardTile(page, 'Retrospective')).toBeVisible()
    await boardTile(page, 'Retrospective').dragTo(
      mainNavigation(page).getByRole('link', { name: 'All boards' }),
    )
    await expect(boardTile(page, 'Retrospective')).toHaveCount(0)
    await expect(boards(page).getByRole('listitem')).toHaveCount(1)

    // Dropped on the folder it is in: nothing happens.
    await page
      .getByRole('navigation', { name: 'Path' })
      .getByRole('link', { name: 'All boards' })
      .click()
    await expect(boardTile(page, 'Retrospective')).toBeVisible()
    await boardTile(page, 'Retrospective').dragTo(
      page
        .getByRole('navigation', { name: 'Main' })
        .getByRole('link', { name: 'All boards' }),
    )
    await expect(boardTile(page, 'Retrospective')).toBeVisible()
  })

  test('"Recent" and "Shared with me" are views of the same boards', async ({
    page,
  }) => {
    await page.goto('/')

    await mainNavigation(page).getByRole('link', { name: 'Recent' }).click()
    await expect(page).toHaveURL('/recent')
    await expect(boards(page).getByRole('listitem')).toHaveCount(1)
    await expect(boardTile(page, 'Sprint planning')).toBeVisible()

    await mainNavigation(page)
      .getByRole('link', { name: 'Shared with me' })
      .click()
    await expect(page).toHaveURL('/shared')
    await expect(boards(page).getByRole('listitem')).toHaveCount(2)
    await expect(boardTile(page, 'Budget review')).toBeVisible()
    await expect(
      mainNavigation(page).getByRole('link', { name: 'Shared with me' }),
    ).toHaveAttribute('aria-current', 'page')
  })

  test('a deleted board waits in the trash and comes back when restored', async ({
    page,
  }) => {
    await page.goto('/')

    await menuOf(page, 'Retrospective').click()
    await page.getByRole('menuitem', { name: 'Delete' }).click()
    await page.getByRole('button', { name: 'Move to trash' }).click()
    await expect(boardTile(page, 'Retrospective')).toHaveCount(0)

    await mainNavigation(page).getByRole('link', { name: 'Trash' }).click()
    await expect(page).toHaveURL('/trash')
    const row = page
      .getByRole('list', { name: 'Deleted boards' })
      .getByRole('listitem')
    await expect(row).toContainText('Retrospective')
    await expect(row).toContainText('will be deleted for good on')

    await page.getByRole('button', { name: 'Restore Retrospective' }).click()
    await expect(page.getByText('The trash is empty.')).toBeVisible()
  })
})

test.describe('board menu', () => {
  test('opens from the three dots of a tile and offers what the role allows', async ({
    page,
  }) => {
    await page.goto('/')

    await menuOf(page, 'Sprint planning').click()
    await expect(page.getByRole('menuitem')).toHaveText([
      'Rename',
      'Duplicate',
      'Move to folder',
      'Settings',
      'Publish as template',
      'Delete',
    ])
    await page.keyboard.press('Escape')
    await expect(page.getByRole('menu')).toHaveCount(0)

    await menuOf(page, 'Budget review').click()
    await expect(page.getByRole('menuitem')).toHaveText([
      'Move to folder',
      'Settings',
      'Leave board',
    ])
  })

  test('renames a board', async ({ page }) => {
    await page.goto('/')

    await menuOf(page, 'Sprint planning').click()
    await page.getByRole('menuitem', { name: 'Rename' }).click()
    const dialog = page.getByRole('dialog', { name: 'Rename board' })
    await dialog.getByLabel('Name').fill('Sprint 42')
    await dialog.getByRole('button', { name: 'Rename' }).click()

    await expect(boardTile(page, 'Sprint 42')).toBeVisible()
    await expect(boardTile(page, 'Sprint planning')).toHaveCount(0)
  })

  test('can be used with the keyboard alone, with a visible focus mark', async ({
    page,
  }) => {
    await page.goto('/')
    const tile = boardTile(page, 'Sprint planning').getByRole('link')
    const menu = menuOf(page, 'Sprint planning')

    await page.getByRole('button', { name: 'New board' }).focus()
    // Past the folder and its menu to the first board and its menu.
    for (let step = 0; step < 3; step++) await page.keyboard.press('Tab')
    await expect(tile).toBeFocused()
    await expectFocusRing(tile)
    await page.keyboard.press('Tab')
    await expect(menu).toBeFocused()
    await expectFocusRing(menu)

    await page.keyboard.press('Enter')
    await expect(page.getByRole('menuitem', { name: 'Rename' })).toBeFocused()
    // The menu moves the focus a moment after the key, so each step is awaited.
    await page.keyboard.press('ArrowDown')
    await expect(
      page.getByRole('menuitem', { name: 'Duplicate' }),
    ).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(
      page.getByRole('menuitem', { name: 'Move to folder' }),
    ).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(page.getByRole('menuitem', { name: 'Settings' })).toBeFocused()
    await page.keyboard.press('Enter')

    await expect(settingsDialog(page)).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(settingsDialog(page)).toHaveCount(0)
    await expect(menu).toBeFocused()
  })
})

test.describe('board settings dialog', () => {
  test('lies over the overview and shows name, access, links and details', async ({
    page,
  }) => {
    await page.goto('/')
    await openSettingsOf(page, 'Sprint planning')
    const dialog = settingsDialog(page)

    await expect(dialog.getByLabel('Name')).toHaveValue('Sprint planning')
    const people = dialog
      .getByRole('list', { name: 'People with access' })
      .getByRole('listitem')
    await expect(people).toHaveCount(2)
    await expect(people.first()).toContainText('Ada Lovelace (you)')
    await expect(people.first()).toContainText('Owner')
    await expect(
      dialog.getByRole('combobox', { name: 'Role of Grace Hopper' }),
    ).toHaveValue('editor')
    await expect(dialog.getByLabel('Invite link for editors')).toHaveValue(
      /\/join\//,
    )
    await expect(
      dialog.getByRole('button', { name: 'Revoke link for editors' }),
    ).toBeVisible()
    for (const fact of ['Created', 'Last worked on', 'Last opened']) {
      await expect(dialog.getByText(fact, { exact: true })).toBeVisible()
    }

    // In the middle of the screen, over the overview that stays where it is.
    await settled(page)
    const box = (await dialog.boundingBox())!
    const viewport = page.viewportSize()!
    expect(box.x + box.width / 2).toBeCloseTo(viewport.width / 2, 0)
    await expect(page).toHaveURL('/')
    // The page behind is hidden from assistive technology, yet still to be seen.
    await expect(
      page.locator('main li').filter({ hasText: 'Roadmap 2027' }),
    ).toBeVisible()
  })

  test('is wide on a wide screen and keeps a margin on a phone', async ({
    page,
  }) => {
    await page.goto('/')
    await openSettingsOf(page, 'Sprint planning')
    await settled(page)
    // 48rem at 16px, with room for members, roles and links (#264).
    expect((await settingsDialog(page).boundingBox())!.width).toBeCloseTo(
      768,
      0,
    )

    await page.setViewportSize({ width: 390, height: 844 })
    await settled(page)
    expect((await settingsDialog(page).boundingBox())!.width).toBeCloseTo(
      390 - 32,
      0,
    )
  })

  test('is denser than the tiles with the glass look, so that it stays readable', async ({
    page,
  }) => {
    await page.goto('/')
    await openSettingsOf(page, 'Sprint planning')

    await expect(settingsDialog(page)).toHaveCSS(
      'background-color',
      'rgba(255, 255, 255, 0.8)',
    )
    expect(await css(settingsDialog(page), 'backdrop-filter')).toContain('blur')
  })

  test.describe('with the glass look off', () => {
    test.use({ storedGlass: 'off' })

    test('is opaque', async ({ page }) => {
      await page.goto('/')
      await openSettingsOf(page, 'Sprint planning')

      await expect(settingsDialog(page)).toHaveCSS(
        'background-color',
        colours.white,
      )
    })
  })

  test('shows a viewer everything without controls', async ({ page }) => {
    await page.goto('/')
    await openSettingsOf(page, 'Budget review')
    const dialog = settingsDialog(page)

    await expect(dialog.getByLabel('Name')).toHaveCount(0)
    await expect(dialog.getByRole('combobox')).toHaveCount(0)
    await expect(
      dialog.getByRole('heading', { name: 'Invite links' }),
    ).toHaveCount(0)
    await expect(dialog.getByText('@example.com')).toHaveCount(0)
    await expect(
      dialog.getByRole('button', { name: 'Leave board' }),
    ).toBeVisible()
    await expect(
      dialog.getByRole('button', { name: 'Delete board' }),
    ).toHaveCount(0)
  })

  test('revokes the invite link and offers to create a new one', async ({
    page,
  }) => {
    await page.goto('/')
    await openSettingsOf(page, 'Sprint planning')
    const dialog = settingsDialog(page)

    await dialog
      .getByRole('button', { name: 'Revoke link for editors' })
      .click()

    await expect(dialog.getByLabel('Invite link for editors')).toHaveCount(0)
    await expect(
      dialog.getByRole('button', { name: 'Create link for editors' }),
    ).toBeVisible()
  })

  test('scrolls inside itself on a small screen and keeps its close button', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 640 })
    await page.goto('/')
    await openSettingsOf(page, 'Sprint planning')
    const dialog = settingsDialog(page)

    const box = (await dialog.boundingBox())!
    expect(box.y).toBeGreaterThanOrEqual(0)
    expect(box.y + box.height).toBeLessThanOrEqual(640)
    expect(box.x + box.width).toBeLessThanOrEqual(390)
    await dialog
      .getByRole('button', { name: 'Delete board' })
      .scrollIntoViewIfNeeded()
    await expect(
      dialog.getByRole('button', { name: 'Delete board' }),
    ).toBeVisible()
    await dialog.getByRole('button', { name: 'Close' }).click()
    await expect(dialog).toHaveCount(0)
  })
})

test.describe('page of a board', () => {
  test('opens from its tile at an address of its own and fills the window', async ({
    page,
  }) => {
    await page.goto('/')

    await boardTile(page, 'Roadmap 2027').getByRole('link').click()

    await expect(page).toHaveURL('/b/b-roadmap')
    const heading = page.getByRole('heading', {
      level: 1,
      name: 'Roadmap 2027',
    })
    await expect(heading).toBeAttached()
    await expect(page.getByRole('application', { name: 'Board' })).toBeVisible()
    // The board has the window to itself: the shell's navigation is not there.
    await expect(mainNavigation(page)).toHaveCount(0)

    await page.reload()
    await expect(heading).toBeAttached()

    // The way back, and having had it open puts it under "Recent".
    await page.getByRole('link', { name: 'All boards' }).click()
    await expect(page).toHaveURL('/')
    await mainNavigation(page).getByRole('link', { name: 'Recent' }).click()
    await expect(boardTile(page, 'Roadmap 2027')).toBeVisible()
  })

  test('"Share" opens the board settings and gets the focus back', async ({
    page,
  }) => {
    await page.goto('/b/b-sprint')
    const share = page.getByRole('button', { name: 'Share' })

    await share.click()

    await expect(
      settingsDialog(page).getByRole('heading', { name: 'People with access' }),
    ).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(settingsDialog(page)).toHaveCount(0)
    await expect(share).toBeFocused()
  })

  test('says "Board not found" for an address without a board', async ({
    page,
  }) => {
    await page.goto('/b/not-mine')

    await expect(
      mainContent(page).getByRole('heading', { name: 'Board not found' }),
    ).toBeVisible()
    await mainContent(page)
      .getByRole('link', { name: 'Back to all boards' })
      .click()
    await expect(page).toHaveURL('/')
  })
})

test.describe('invite link', () => {
  test('shows what it invites to, and joining opens the board', async ({
    page,
  }) => {
    let joined = false
    await page.route('**/api/invitations/the-token', (route) =>
      route.fulfill({
        json: {
          boardId: 'b-roadmap',
          boardName: 'Roadmap 2027',
          ownerName: 'Grace Hopper',
          role: 'editor',
          currentRole: null,
        },
      }),
    )
    await page.route('**/api/invitations/the-token/accept', (route) => {
      joined = true
      return route.fulfill({ json: { boardId: 'b-roadmap', role: 'editor' } })
    })

    await page.goto('/join/the-token')

    await expect(
      page.getByRole('heading', { level: 1, name: 'Roadmap 2027' }),
    ).toBeVisible()
    await expect(
      page.getByText('Grace Hopper invites you to the board'),
    ).toBeVisible()
    expect(joined).toBe(false)

    await page.getByRole('button', { name: 'Join board' }).click()

    await expect(page).toHaveURL('/b/b-roadmap')
    expect(joined).toBe(true)
  })

  test('a link to a shared folder opens the folder after joining', async ({
    page,
  }) => {
    await page.route('**/api/invitations/folder-token', (route) =>
      route.fulfill({
        json: {
          kind: 'folder',
          folderId: 'f-clients',
          folderName: 'Clients',
          ownerName: 'Grace Hopper',
          role: 'viewer',
          currentRole: null,
        },
      }),
    )
    await page.route('**/api/invitations/folder-token/accept', (route) =>
      route.fulfill({ json: { folderId: 'f-clients', role: 'viewer' } }),
    )

    await page.goto('/join/folder-token')

    await expect(
      page.getByRole('heading', { level: 1, name: 'Clients' }),
    ).toBeVisible()
    await expect(
      page.getByText('Grace Hopper invites you to the folder'),
    ).toBeVisible()
    await page.getByRole('button', { name: 'Join folder' }).click()

    await expect(page).toHaveURL('/folders/f-clients')
  })

  test.describe('for a person who is not signed in', () => {
    test.use({ account: 'none' })

    test('leads through the sign-in page back to the invitation', async ({
      page,
    }) => {
      await page.route('**/api/invitations/the-token', (route) =>
        route.fulfill({
          json: {
            boardId: 'b-roadmap',
            boardName: 'Roadmap 2027',
            ownerName: 'Grace Hopper',
            role: 'viewer',
            currentRole: null,
          },
        }),
      )

      await page.goto('/join/the-token')
      await expect(page).toHaveURL('/sign-in')
      await page.getByLabel('Email address').fill('ada@example.com')
      await page.getByLabel('Password').fill('correct horse battery')
      await page.getByRole('button', { name: 'Sign in', exact: true }).click()

      await expect(page).toHaveURL('/join/the-token')
      await expect(
        page.getByRole('button', { name: 'Join board' }),
      ).toBeVisible()
    })
  })

  test('says when a link is no longer valid', async ({ page }) => {
    await page.route('**/api/invitations/revoked', (route) =>
      route.fulfill({
        status: 404,
        json: { code: 'invitation_invalid', message: 'No longer valid.' },
      }),
    )

    await page.goto('/join/revoked')

    await expect(
      page.getByRole('heading', {
        name: 'This invite link is no longer valid',
      }),
    ).toBeVisible()
    await expect(page.getByRole('button', { name: 'Join board' })).toHaveCount(
      0,
    )
  })
})
