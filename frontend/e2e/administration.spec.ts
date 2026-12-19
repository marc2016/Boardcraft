import {
  accountRow,
  chooseAccountAction,
  mockAdministration,
} from './administration'
import { boardTile, expect, grace, test } from './fixtures'

test.describe('accounts in the administration', () => {
  test.use({ account: 'administrator' })

  test('offers the actions for everybody but the own account', async ({
    page,
  }) => {
    await mockAdministration(page)
    await page.goto('/admin/accounts')

    await expect(accountRow(page, 'Grace Hopper')).toBeVisible()
    await expect(
      page.getByRole('button', {
        name: 'Password reset link for Ada Lovelace',
      }),
    ).toBeVisible()
    await expect(
      page.getByRole('button', { name: 'More actions for Ada Lovelace' }),
    ).toHaveCount(0)

    await page
      .getByRole('button', { name: 'More actions for Grace Hopper' })
      .click()

    await expect(page.getByRole('menuitem')).toHaveText([
      'Make administrator',
      'Disable account',
      'Sign out everywhere',
      'Edit account…',
      'Delete account…',
    ])
  })

  test('finds accounts by search, filter and order, and signs one out everywhere', async ({
    page,
  }) => {
    const { changes } = await mockAdministration(page)
    await page.goto('/admin/accounts')
    const search = page.getByRole('search', { name: 'Find accounts' })
    const names = page
      .getByRole('table')
      .getByRole('rowheader')
      .getByRole('link')

    await expect(page.getByText('3 accounts', { exact: true })).toBeVisible()
    await search.getByLabel('Search').fill('LINUS')
    await expect(names).toHaveText(['Linus Torvalds'])
    await expect(page.getByText('1 of 3 accounts')).toBeVisible()
    await search.getByLabel('Search').fill('')

    await search.getByLabel('Show').selectOption('Never signed in')
    await expect(names).toHaveText(['Linus Torvalds'])
    await search.getByLabel('Show').selectOption('Signed in now')
    await expect(names).toHaveText(['Grace Hopper'])
    await search.getByLabel('Show').selectOption('All accounts')

    await search.getByLabel('Sort by').selectOption('Boards, most first')
    await expect(names).toHaveText([
      'Ada Lovelace',
      'Grace Hopper',
      'Linus Torvalds',
    ])

    await expect(accountRow(page, 'Grace Hopper')).toContainText('2')
    await chooseAccountAction(page, 'Grace Hopper', 'Sign out everywhere')
    await expect.poll(() => changes).toEqual([`POST ${grace.id}/sign-out`])
    await page
      .getByRole('button', { name: 'More actions for Grace Hopper' })
      .click()
    await expect(
      page.getByRole('menuitem', { name: 'Sign out everywhere' }),
    ).toBeDisabled()
  })

  test('edits the name and address of an account and removes ways to sign in', async ({
    page,
  }) => {
    const { changes } = await mockAdministration(page)
    await page.goto('/admin/accounts')
    await chooseAccountAction(page, 'Linus Torvalds', 'Edit account…')
    const dialog = page.getByRole('dialog', {
      name: /^Edit the account of Linus/,
    })

    await dialog.getByLabel('Name').fill('Linus B. Torvalds')
    await dialog
      .getByLabel('Email address', { exact: true })
      .fill('linus@kernel.example')
    await dialog
      .getByRole('switch', { name: 'Email address confirmed' })
      .click()
    await dialog.getByRole('button', { name: 'Save' }).click()
    await expect(
      page.getByRole('dialog', {
        name: 'Edit the account of Linus B. Torvalds',
      }),
    ).toBeVisible()
    await expect(dialog.getByRole('button', { name: 'Save' })).toBeDisabled()

    await dialog.getByRole('button', { name: 'Remove passkey Phone' }).click()
    await expect(
      dialog.getByRole('list', { name: 'Passkeys' }).getByRole('listitem'),
    ).toHaveCount(1)
    await dialog.getByRole('button', { name: 'Disconnect' }).click()
    await expect(
      dialog.getByRole('button', { name: 'Disconnect' }),
    ).toHaveCount(0)
    expect(changes).toEqual([
      'PATCH a-linus',
      'DELETE a-linus/passkeys/pk-phone',
      'DELETE a-linus/oidc',
    ])

    await page.keyboard.press('Escape')
    await expect(accountRow(page, 'Linus B. Torvalds')).toContainText(
      'linus@kernel.example',
    )
  })

  test('adds an account and shows the link to choose a password', async ({
    page,
  }) => {
    const { changes } = await mockAdministration(page)
    await page.goto('/admin/accounts')

    await page.getByRole('button', { name: 'Add account…' }).click()
    const dialog = page.getByRole('dialog', { name: 'Add an account' })
    await dialog.getByLabel('Name').fill('Margaret Hamilton')
    await dialog.getByLabel('Email address').fill('margaret@example.com')
    await dialog
      .getByLabel('Language of the invitation')
      .selectOption('Deutsch')
    await dialog.getByRole('button', { name: 'Create account' }).click()

    await expect(
      dialog.getByRole('textbox', { name: 'Link to choose a password' }),
    ).toHaveValue('http://localhost/reset-password?welcome=1&token=t0ken')
    await expect(dialog).toContainText('Pass this link on to Margaret Hamilton')
    expect(changes).toEqual(['POST accounts margaret@example.com de'])
    await dialog.getByRole('button', { name: 'Close' }).first().click()
    await expect(accountRow(page, 'Margaret Hamilton')).toBeVisible()
  })

  test('pages through many accounts the server finds', async ({ page }) => {
    await mockAdministration(page, { more: 60 })
    await page.goto('/admin/accounts')
    const names = page
      .getByRole('table')
      .getByRole('rowheader')
      .getByRole('link')
    const pages = page.getByRole('navigation', { name: 'Pages of accounts' })

    await expect(page.getByText('63 accounts', { exact: true })).toBeVisible()
    await expect(names).toHaveCount(50)
    await expect(pages).toContainText('1–50 of 63')
    await expect(pages.getByRole('button', { name: 'Previous' })).toBeDisabled()

    await pages.getByRole('button', { name: 'Next' }).click()
    await expect(names).toHaveCount(13)
    await expect(pages).toContainText('51–63 of 63')
    await expect(pages.getByRole('button', { name: 'Next' })).toBeDisabled()

    // A new search starts at the first page again.
    await page
      .getByRole('search', { name: 'Find accounts' })
      .getByLabel('Search')
      .fill('extra 00')
    await expect(names).toHaveCount(9)
    await expect(pages).toHaveCount(0)
    await expect(page.getByText('9 of 63 accounts')).toBeVisible()
  })

  test('opens the page of an account with its boards and sign-ins', async ({
    page,
  }) => {
    await mockAdministration(page)
    await page.goto('/admin/accounts')

    await accountRow(page, 'Grace Hopper')
      .getByRole('link', { name: 'Grace Hopper' })
      .click()

    await expect(page).toHaveURL(/\/admin\/accounts\/[^/]+$/)
    await expect(
      page.getByRole('heading', { level: 1, name: 'Grace Hopper' }),
    ).toBeVisible()
    await expect(page.getByText('grace@example.com')).toBeVisible()
    const boards = page.getByRole('list', { name: 'Boards it owns' })
    await expect(boards.getByRole('listitem')).toHaveText([
      /Launch plan.*42 elements · 3 members · changed/,
      /Old ideas.*In the trash.*1 element · 1 member/,
    ])
    // Names and counts only: nothing leads to a board.
    await expect(boards.getByRole('link')).toHaveCount(0)
    const signIns = page.getByRole('list', { name: 'Recent sign-ins' })
    await expect(signIns.getByRole('listitem')).toHaveText([
      /Passkey · Safari on iOS/,
      /Password$/,
    ])

    await page
      .getByRole('main')
      .getByRole('link', { name: 'Back to the accounts' })
      .click()
    await expect(page).toHaveURL(/\/admin\/accounts$/)
    await expect(
      page
        .getByRole('navigation', { name: 'Sections of the administration' })
        .getByRole('link', { name: 'Accounts' }),
    ).toHaveAttribute('aria-current', 'page')
  })

  test('shows the page for an unknown address for an unknown account', async ({
    page,
  }) => {
    await mockAdministration(page)
    await page.goto('/admin/accounts/nobody')

    await expect(page.getByRole('heading', { level: 1 })).not.toHaveText(
      'Grace Hopper',
    )
    await expect(
      page.getByText(/not found|doesn.t exist/i).first(),
    ).toBeVisible()
  })

  test('shows the load of the server instances and refreshes it', async ({
    page,
  }) => {
    await mockAdministration(page)
    await page.goto('/admin')
    const cockpit = page.getByRole('region', { name: 'Server' })
    const totals = cockpit.getByRole('definition').first()
    await expect(totals).toHaveText('12')
    await expect(cockpit).toContainText('of them 3 guests')
    await expect(cockpit).toContainText('230')
    await expect(
      cockpit.getByRole('img', { name: /People online in the last hour/ }),
    ).toBeVisible()
    const running = cockpit.getByRole('listitem', { name: 'boardcraft-web-1' })
    await expect(running).toContainText('Running')
    await expect(running).toContainText('Answered this page')
    await expect(
      running.getByRole('meter', { name: 'Memory' }),
    ).toHaveAttribute('aria-valuetext', '300 MB of 1 GB')
    await expect(
      running.getByRole('meter', { name: 'Database connections' }),
    ).toHaveAttribute('aria-valuetext', '2 of 10')
    const stopped = cockpit.getByRole('listitem', { name: 'boardcraft-web-2' })
    await expect(stopped).toContainText('Not reachable')
    await expect(stopped).toContainText('Last report')

    // Without reloading, the next figures come within a few seconds.
    await expect(totals).toHaveText('13', { timeout: 8000 })
  })

  test('shows the log of what administrators did, newest first', async ({
    page,
  }) => {
    await mockAdministration(page)
    await page.goto('/admin/log')
    const log = page
      .getByRole('region', { name: 'Log' })
      .getByRole('list', { name: 'Log entries' })
    await expect(log.getByRole('listitem')).toHaveText([
      /Ada Lovelace \(ada@example.com\) deleted Grace Hopper \(grace@example.com\) and took over 2 boards/,
      /Ada Lovelace \(ada@example.com\) closed registration/,
    ])
  })

  test('sets the size of new sticky notes within the grid', async ({
    page,
  }) => {
    const { changes } = await mockAdministration(page)
    await page.goto('/admin/settings')
    const size = page.getByRole('spinbutton', {
      name: 'Size of new sticky notes',
    })
    const save = page
      .getByRole('region', { name: 'Sticky notes' })
      .getByRole('button', { name: 'Save' })
    await expect(size).toHaveValue('144')
    await expect(save).toBeDisabled()

    await size.fill('100')
    await expect(save).toBeDisabled()
    await size.fill('120')
    await save.click()

    await expect(
      page.getByRole('status').filter({ hasText: 'Saved' }),
    ).toBeVisible()
    expect(changes).toContain('PUT settings {"noteSize":120}')
  })

  test('stores a key for the AI assistant of the whole server', async ({
    page,
  }) => {
    const { changes } = await mockAdministration(page)
    await page.goto('/admin/features')
    const section = page.getByRole('region', {
      name: 'AI assistant on boards',
    })

    // A key the provider refuses is not stored.
    await section.getByLabel('Provider').selectOption('gemini')
    await section.getByLabel('API key').fill('wrong')
    await section.getByRole('button', { name: 'Check key' }).click()
    await expect(
      section.getByText(
        'The provider refuses the API key. Check the key in the settings.',
      ),
    ).toBeVisible()
    await expect(section.getByLabel('Model')).toHaveCount(0)

    // A server of one's own needs its address; the model comes from what the key may use.
    await section.getByLabel('Provider').selectOption('custom')
    await expect(section.getByLabel('Address of the server')).toBeVisible()
    await section.getByLabel('Provider').selectOption('anthropic')
    await section.getByLabel('API key').fill('sk-ant-secret-key-7Qx2')
    await section.getByRole('button', { name: 'Check key' }).click()
    await expect(section.getByLabel('Model')).toHaveValue('claude-opus-5-5')
    await section.getByLabel('Model').selectOption('claude-sonnet-5-5')
    await section.getByRole('button', { name: 'Store key' }).click()

    // Only the end of the key is shown again.
    await expect(
      section.getByText(
        'A key for Anthropic (Claude) is stored. It ends in 7Qx2.',
      ),
    ).toBeVisible()
    await expect(section.getByText('sk-ant-secret')).toHaveCount(0)
    await expect(section.getByLabel('API key')).toHaveCount(0)
    await expect(
      section.getByText(
        'This month with the server’s key: 1,234 requests, 5,600,000 tokens read, 78,000 tokens written.',
      ),
    ).toBeVisible()

    const limit = section.getByRole('spinbutton', {
      name: 'Requests per person and day',
    })
    await expect(limit).toHaveValue('50')
    await limit.fill('20')
    await section.getByRole('button', { name: 'Save' }).click()
    await section
      .getByRole('switch', { name: 'Boards may store their own key' })
      .click()
    await section.getByRole('button', { name: 'Remove key' }).click()
    await expect(section.getByLabel('API key')).toBeVisible()

    expect(changes).toEqual([
      'PUT assistant key anthropic claude-sonnet-5-5',
      'PUT assistant {"dailyLimit":20}',
      'PUT assistant {"boardKeys":false}',
      'DELETE assistant key',
    ])
  })

  test('disables an account and enables it again', async ({ page }) => {
    const { changes } = await mockAdministration(page)
    await page.goto('/admin/accounts')

    await chooseAccountAction(page, 'Grace Hopper', 'Disable account')

    await expect(
      accountRow(page, 'Grace Hopper').getByText('Disabled'),
    ).toBeVisible()
    await expect(accountRow(page, 'Linus Torvalds')).not.toContainText(
      'Disabled',
    )

    await chooseAccountAction(page, 'Grace Hopper', 'Enable account')

    await expect(accountRow(page, 'Grace Hopper')).not.toContainText('Disabled')
    expect(changes).toEqual([
      `PUT ${grace.id}/disabled`,
      `PUT ${grace.id}/disabled`,
    ])
  })

  test('grants the administrator role with the keyboard alone', async ({
    page,
  }) => {
    const { changes } = await mockAdministration(page)
    await page.goto('/admin/accounts')
    await page
      .getByRole('button', { name: 'More actions for Grace Hopper' })
      .focus()

    await page.keyboard.press('Enter')
    await expect(
      page.getByRole('menuitem', { name: 'Make administrator' }),
    ).toBeFocused()
    await page.keyboard.press('Enter')

    await expect(
      accountRow(page, 'Grace Hopper').getByText('Administrator'),
    ).toBeVisible()
    expect(changes).toEqual([`PUT ${grace.id}/admin`])
  })

  test('disables, enables and deletes several selected accounts at once', async ({
    page,
  }) => {
    const { changes } = await mockAdministration(page)
    await page.goto('/admin/accounts')
    const bar = page.getByRole('toolbar', { name: 'Selected accounts' })

    // Not the own account.
    await expect(
      page.getByRole('checkbox', { name: 'Select Ada Lovelace' }),
    ).toHaveCount(0)
    await page
      .getByRole('checkbox', { name: 'Select all on this page' })
      .check()
    await expect(bar).toContainText('2 selected')
    await bar.getByRole('button', { name: 'Disable' }).click()
    await expect
      .poll(() => changes)
      .toEqual([`PUT ${grace.id}/disabled`, 'PUT a-linus/disabled'])
    await expect(bar).toHaveCount(0)
    await expect(accountRow(page, 'Grace Hopper')).toContainText('Disabled')

    await page.getByRole('checkbox', { name: 'Select Grace Hopper' }).check()
    await expect(bar).toContainText('1 selected')
    await expect(bar.getByRole('button', { name: 'Disable' })).toBeDisabled()
    await bar.getByRole('button', { name: 'Enable' }).click()
    await expect.poll(() => changes.length).toBe(3)
    expect(changes[2]).toBe(`PUT ${grace.id}/disabled`)
    // The page lets go of the selection once the change is done; selecting
    // before that would be undone.
    await expect(bar).toHaveCount(0)
    await expect(accountRow(page, 'Grace Hopper')).not.toContainText('Disabled')

    await page.getByRole('checkbox', { name: 'Select Grace Hopper' }).check()
    await page.getByRole('checkbox', { name: 'Select Linus Torvalds' }).check()
    await bar.getByRole('button', { name: 'Delete…' }).click()
    const dialog = page.getByRole('dialog', { name: 'Delete 2 accounts?' })
    await expect(dialog).toContainText('Grace Hopper, Linus Torvalds')
    await expect(dialog.getByRole('group')).toContainText(
      'These accounts own 3 boards.',
    )
    await dialog.getByRole('radio', { name: 'Delete the boards' }).check()
    await dialog.getByRole('button', { name: 'Delete 2 accounts' }).click()

    await expect(dialog).toHaveCount(0)
    await expect(accountRow(page, 'Grace Hopper')).toHaveCount(0)
    await expect(accountRow(page, 'Linus Torvalds')).toHaveCount(0)
    expect(changes.slice(3)).toEqual([
      `DELETE ${grace.id}?boards=delete`,
      'DELETE a-linus',
    ])
  })

  test('asks what happens to the boards and takes them over by default', async ({
    page,
  }) => {
    const { changes } = await mockAdministration(page)
    await page.goto('/admin/accounts')

    await chooseAccountAction(page, 'Grace Hopper', 'Delete account…')

    const dialog = page.getByRole('dialog', {
      name: 'Delete the account of Grace Hopper?',
    })
    await expect(dialog.getByRole('group')).toContainText(
      'This account owns 3 boards.',
    )
    await expect(
      dialog.getByRole('radio', { name: 'Take over the boards' }),
    ).toBeChecked()
    expect(changes).toEqual([])

    await dialog.getByRole('button', { name: 'Delete account' }).click()

    await expect(dialog).toHaveCount(0)
    await expect(accountRow(page, 'Grace Hopper')).toHaveCount(0)
    await expect(accountRow(page, 'Linus Torvalds')).toBeVisible()
    expect(changes).toEqual([`DELETE ${grace.id}?boards=transfer`])
  })

  test('deletes the boards when that is chosen, and asks nothing for an account without boards', async ({
    page,
  }) => {
    const { changes } = await mockAdministration(page)
    await page.goto('/admin/accounts')

    await chooseAccountAction(page, 'Grace Hopper', 'Delete account…')
    await page.getByRole('radio', { name: 'Delete the boards' }).check()
    await page.getByRole('button', { name: 'Delete account' }).click()
    await expect(accountRow(page, 'Grace Hopper')).toHaveCount(0)

    await chooseAccountAction(page, 'Linus Torvalds', 'Delete account…')
    await expect(page.getByRole('dialog')).toBeVisible()
    await expect(page.getByRole('radio')).toHaveCount(0)
    await page.getByRole('button', { name: 'Delete account' }).click()
    await expect(accountRow(page, 'Linus Torvalds')).toHaveCount(0)

    expect(changes).toEqual([
      `DELETE ${grace.id}?boards=delete`,
      'DELETE a-linus',
    ])
  })

  test.describe('on a narrow screen', () => {
    test.use({ viewport: { width: 390, height: 800 } })

    test('the server cockpit fits the screen', async ({ page }) => {
      await mockAdministration(page)
      await page.goto('/admin')
      const cockpit = page.getByRole('region', { name: 'Server' })
      await expect(
        cockpit.getByRole('listitem', { name: 'boardcraft-web-1' }),
      ).toBeVisible()
      const width = await page.evaluate(
        () => document.documentElement.scrollWidth,
      )
      expect(width).toBeLessThanOrEqual(390)
    })

    test('the delete dialog fits the screen', async ({ page }) => {
      await mockAdministration(page)
      await page.goto('/admin/accounts')
      await accountRow(page, 'Grace Hopper')
        .getByRole('button', { name: 'More actions for Grace Hopper' })
        .scrollIntoViewIfNeeded()

      await chooseAccountAction(page, 'Grace Hopper', 'Delete account…')

      const box = (await page.getByRole('dialog').boundingBox())!
      expect(box.x).toBeGreaterThanOrEqual(0)
      expect(box.x + box.width).toBeLessThanOrEqual(390)
      expect(box.y + box.height).toBeLessThanOrEqual(800)
      await expect(
        page.getByRole('button', { name: 'Delete account' }),
      ).toBeInViewport()
    })
  })
})

test.describe('several owners', () => {
  test('the owner makes a member an owner too and stays owner', async ({
    page,
  }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Menu of Sprint planning' }).click()
    await page.getByRole('menuitem', { name: 'Settings' }).click()
    const dialog = page.getByRole('dialog', { name: 'Board settings' })

    await dialog
      .getByRole('button', { name: 'Make Grace Hopper an owner' })
      .click()
    const question = dialog.getByRole('group', {
      name: 'Make Grace Hopper an owner?',
    })
    await expect(question).toContainText('You stay an owner')
    await question.getByRole('button', { name: 'Make owner' }).click()

    await expect(
      dialog.getByRole('combobox', { name: 'Role of Grace Hopper' }),
    ).toHaveValue('owner')
    const people = dialog
      .getByRole('list', { name: 'People with access' })
      .getByRole('listitem')
    await expect(people.first()).toContainText('Ada Lovelace (you)')
    await expect(
      dialog.getByRole('button', { name: 'Make Grace Hopper an owner' }),
    ).toHaveCount(0)
    await expect(
      dialog.getByRole('button', { name: 'Leave board' }),
    ).toBeVisible()
    await expect(
      dialog.getByRole('button', { name: 'Delete board' }),
    ).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(boardTile(page, 'Sprint planning')).toBeVisible()
  })

  test.describe('on a narrow screen', () => {
    test.use({ viewport: { width: 390, height: 800 } })

    test('the members and the question fit the dialog', async ({ page }) => {
      await page.goto('/')
      await page
        .getByRole('button', { name: 'Menu of Sprint planning' })
        .click()
      await page.getByRole('menuitem', { name: 'Settings' }).click()
      const dialog = page.getByRole('dialog', { name: 'Board settings' })
      const sideways = () =>
        dialog.evaluate((node) => node.scrollWidth - node.clientWidth)
      await expect(
        dialog.getByRole('button', { name: 'Remove Grace Hopper' }),
      ).toBeInViewport({ ratio: 1 })
      expect(await sideways()).toBe(0)

      await dialog
        .getByRole('button', { name: 'Make Grace Hopper an owner' })
        .click()

      const question = dialog.getByRole('group', {
        name: 'Make Grace Hopper an owner?',
      })
      await expect(
        question.getByRole('button', { name: 'Make owner' }),
      ).toBeInViewport({ ratio: 1 })
      await expect(
        question.getByRole('button', { name: 'Cancel' }),
      ).toBeInViewport({ ratio: 1 })
      expect(await sideways()).toBe(0)
    })
  })

  test('backing out changes nothing', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Menu of Sprint planning' }).click()
    await page.getByRole('menuitem', { name: 'Settings' }).click()
    const dialog = page.getByRole('dialog', { name: 'Board settings' })

    await dialog
      .getByRole('button', { name: 'Make Grace Hopper an owner' })
      .click()
    await dialog
      .getByRole('group', { name: 'Make Grace Hopper an owner?' })
      .getByRole('button', { name: 'Cancel' })
      .click()

    await expect(dialog.getByRole('group')).toHaveCount(0)
    await expect(
      dialog.getByRole('combobox', { name: 'Role of Grace Hopper' }),
    ).toBeVisible()
  })
})
