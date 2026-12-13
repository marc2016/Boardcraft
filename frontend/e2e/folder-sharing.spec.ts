import type { Page } from '@playwright/test'

import { boardTile, expect, test } from './fixtures'

const folders = (page: Page) => page.getByRole('list', { name: 'Folders' })
const menuOf = (page: Page, name: string) =>
  page.getByRole('button', { name: `Menu of ${name}` })

test.describe('shared folders', () => {
  test('the owner shares a folder from its menu, and its tile says so', async ({
    page,
  }) => {
    await page.goto('/')

    await menuOf(page, 'folder Clients').click()
    await page.getByRole('menuitem', { name: 'Share…' }).click()
    const dialog = page.getByRole('dialog', { name: 'Share “Clients”' })
    await expect(dialog).toContainText('every board you own in this folder')
    await dialog.getByLabel('Add a person').fill('grace@example.com')
    await dialog
      .getByRole('combobox', { name: 'Role of the new member' })
      .selectOption('viewer')
    await dialog.getByRole('button', { name: 'Add' }).click()

    const people = dialog.getByRole('list', { name: 'People with access' })
    await expect(people.getByRole('listitem')).toHaveCount(2)
    await expect(
      people.getByRole('combobox', { name: 'Role of Grace Hopper' }),
    ).toHaveValue('viewer')
    // Nobody becomes the owner of a folder.
    await expect(
      people.getByRole('button', { name: 'Make Grace Hopper the owner' }),
    ).toHaveCount(0)
    await page.keyboard.press('Escape')

    await expect(
      folders(page).getByRole('listitem').filter({ hasText: 'Clients' }),
    ).toContainText('Shared with 1 person')
  })

  test('the owner creates and revokes invite links for a folder', async ({
    page,
  }) => {
    await page.goto('/')

    await menuOf(page, 'folder Clients').click()
    await page.getByRole('menuitem', { name: 'Share…' }).click()
    const dialog = page.getByRole('dialog', { name: 'Share “Clients”' })
    await expect(dialog).toContainText('join the folder')
    await dialog
      .getByRole('button', { name: 'Create link for viewers' })
      .click()
    await expect(dialog.getByLabel('Invite link for viewers')).toHaveValue(
      /\/join\//,
    )
    await dialog
      .getByRole('button', { name: 'Revoke link for viewers' })
      .click()
    await expect(
      dialog.getByRole('button', { name: 'Create link for viewers' }),
    ).toBeVisible()
  })

  test('a folder shared by somebody else is read only and can be left', async ({
    page,
  }) => {
    await page.goto('/')
    const workshops = folders(page)
      .getByRole('listitem')
      .filter({ hasText: 'Workshops' })
    await expect(workshops).toContainText('Shared by Grace Hopper')

    await menuOf(page, 'folder Workshops').click()
    await expect(page.getByRole('menuitem')).toHaveText(['Leave folder'])
    await page.keyboard.press('Escape')

    await workshops.getByRole('link').click()
    await expect(page.getByRole('heading', { name: 'Workshops' })).toBeVisible()
    await expect(
      page.locator('header').getByText('Shared by Grace Hopper'),
    ).toBeVisible()
    await expect(page.getByRole('button', { name: 'New board' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'New folder' })).toHaveCount(
      0,
    )
    await expect(boardTile(page, 'Kickoff')).toBeVisible()

    // The board goes with the folder: it cannot be filed elsewhere or left on its own.
    await menuOf(page, 'Kickoff').click()
    await expect(page.getByRole('menuitem')).toHaveText(['Settings'])
    await page.getByRole('menuitem', { name: 'Settings' }).click()
    const settings = page.getByRole('dialog', { name: 'Board settings' })
    await expect(settings).toContainText('Viewer, through folder Workshops')
    await expect(
      settings.getByRole('button', { name: 'Leave board' }),
    ).toHaveCount(0)
    await page.keyboard.press('Escape')

    await page.goto('/')
    await menuOf(page, 'folder Workshops').click()
    await page.getByRole('menuitem', { name: 'Leave folder' }).click()
    await page.getByRole('button', { name: 'Leave folder' }).click()
    await expect(
      folders(page).getByRole('listitem').filter({ hasText: 'Workshops' }),
    ).toHaveCount(0)
    await page.getByRole('link', { name: 'Shared with me' }).first().click()
    await expect(boardTile(page, 'Kickoff')).toHaveCount(0)
  })
})

test.use({ boards: 'shared-folder' })

test.describe('a folder shared with the person as an editor', () => {
  test.use({ boards: 'editable-shared-folder' })

  test('takes new boards and folders, and its boards and folders move inside it', async ({
    page,
  }) => {
    await page.goto('/folders/f-workshops')
    await expect(page.getByRole('heading', { name: 'Workshops' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'New board' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'New folder' })).toBeVisible()

    // A folder inside is renamed and moved; the shared folder itself is only left.
    await menuOf(page, 'folder Day one').click()
    await expect(page.getByRole('menuitem')).toHaveText([
      'Rename',
      'Move to folder',
    ])
    await page.keyboard.press('Escape')
    await expect(page.getByRole('menu')).toHaveCount(0)

    // The board moves between the folders of the owner, never to the top level.
    await menuOf(page, 'Kickoff').click()
    await page.getByRole('menuitem', { name: 'Move to folder' }).click()
    const move = page.getByRole('dialog', { name: 'Move “Kickoff”' })
    await expect(move.getByRole('radio')).toHaveCount(2)
    await move.getByRole('radio', { name: 'Workshops / Day one' }).check()
    await move.getByRole('button', { name: 'Move' }).click()
    await expect(move).toHaveCount(0)
    await expect(boardTile(page, 'Kickoff')).toHaveCount(0)
  })
})
