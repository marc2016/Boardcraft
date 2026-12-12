import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'

import type { Role } from '@/lib/api'
import { boardServer } from '@/test/boardServer'
import { board, details } from '@/test/boards'
import { line, note, shape } from '@/test/elements'
import { setMediaQuery } from '@/test/media'
import { renderAppAt } from '@/test/render'
import { ADA, server } from '@/test/server'

import type { BoardElement, LineElement } from './model'
import { CRAMPED_VIEWPORT, TOOLBAR_EDGE_KEY } from './toolbarEdge'

// The window of the tests is 1024 by 768. A board is opened with everything on
// it in the middle: one note of 100 by 100 at the origin lies around (512, 384),
// and an empty board has its origin there.
const CENTER = { x: 512, y: 384 }

beforeEach(() => {
  server.on('POST', '/api/boards/b-sprint/opened', () => undefined)
})

async function openBoard(role: Role = 'owner', ...elements: BoardElement[]) {
  server.on('GET', '/api/boards/b-sprint', details({ role }))
  boardServer.role = role
  boardServer.has(...elements)
  await renderAppAt('/b/b-sprint')
  await screen.findByRole('application', { name: 'Board' })
  await waitFor(() =>
    expect(screen.queryByText('Loading board…')).not.toBeInTheDocument(),
  )
}

const canvas = () => screen.getByRole('application', { name: 'Board' })
const tool = (name: string) =>
  within(screen.getByRole('toolbar', { name: 'Tools' })).getByRole('button', {
    name,
  })

function pointer(
  type: 'pointerDown' | 'pointerMove' | 'pointerUp',
  x: number,
  y: number,
  more: object = {},
) {
  fireEvent[type](canvas(), {
    clientX: x,
    clientY: y,
    pointerId: 1,
    button: 0,
    ...more,
  })
}

function click(x: number, y: number, more: object = {}) {
  pointer('pointerDown', x, y, more)
  pointer('pointerUp', x, y, more)
}

function drag(from: { x: number; y: number }, to: { x: number; y: number }) {
  pointer('pointerDown', from.x, from.y)
  pointer('pointerMove', (from.x + to.x) / 2, (from.y + to.y) / 2)
  pointer('pointerMove', to.x, to.y)
  pointer('pointerUp', to.x, to.y)
}

function key(name: string, more: object = {}) {
  fireEvent.keyDown(canvas(), { key: name, ...more })
}

/** What the server has of an element. */
function stored(id: string) {
  return boardServer.live().find((element) => element.id === id)
}

describe('the board screen', () => {
  it('shows the islands above the canvas', async () => {
    await openBoard()

    expect(
      screen.getByRole('heading', { level: 1, name: 'Sprint planning' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /Sprint planning, board menu/ }),
    ).toBeVisible()
    const tools = screen.getByRole('toolbar', { name: 'Tools' })
    expect(
      within(tools)
        .getAllByRole('button')
        .map((button) => button.getAttribute('aria-label')),
    ).toEqual([
      'Move toolbar',
      'Select',
      'Move the view',
      'Sticky note',
      'Shape',
      'Text',
      'Pen',
      'Arrow',
    ])
    expect(tool('Select')).toHaveAttribute('aria-pressed', 'true')
    const history = screen.getByRole('toolbar', { name: 'History and zoom' })
    expect(within(history).getByRole('button', { name: 'Undo' })).toBeDisabled()
    expect(within(history).getByRole('button', { name: 'Redo' })).toBeDisabled()
    expect(
      within(
        screen.getByRole('list', { name: 'People on this board' }),
      ).getByText('Ada Lovelace (you)'),
    ).toBeInTheDocument()
  })

  it('chooses tools with their keys and returns to "Select" with Escape', async () => {
    await openBoard()

    key('p')
    expect(tool('Pen')).toHaveAttribute('aria-pressed', 'true')
    key('h')
    expect(tool('Move the view')).toHaveAttribute('aria-pressed', 'true')
    key('Escape')
    expect(tool('Select')).toHaveAttribute('aria-pressed', 'true')
  })

  it('zooms in steps and back to 100 %', async () => {
    await openBoard()
    const history = screen.getByRole('toolbar', { name: 'History and zoom' })

    await userEvent.click(
      within(history).getByRole('button', { name: 'Zoom in' }),
    )
    expect(within(history).getByText('125 %')).toBeInTheDocument()
    await userEvent.click(
      within(history).getByRole('button', { name: /back to 100 %/ }),
    )
    expect(within(history).getByText('100 %')).toBeInTheDocument()
    await userEvent.click(
      within(history).getByRole('button', { name: 'Zoom out' }),
    )
    expect(within(history).getByText('80 %')).toBeInTheDocument()
  })

  it('moves the toolbar to another edge and remembers it', async () => {
    await openBoard()
    const tools = screen.getByRole('toolbar', { name: 'Tools' })
    expect(tools).toHaveAttribute('data-edge', 'bottom')

    within(tools).getByRole('button', { name: 'Move toolbar' }).focus()
    await userEvent.keyboard('{ArrowLeft}')

    expect(tools).toHaveAttribute('data-edge', 'left')
    expect(tools).toHaveAttribute('aria-orientation', 'vertical')
    expect(localStorage.getItem(TOOLBAR_EDGE_KEY)).toBe('left')
  })

  it('snaps the toolbar to the edge it is dragged to', async () => {
    await openBoard()
    const tools = screen.getByRole('toolbar', { name: 'Tools' })
    const handle = within(tools).getByRole('button', { name: 'Move toolbar' })

    fireEvent.pointerDown(handle, { clientX: 400, clientY: 740, pointerId: 1 })
    fireEvent.pointerMove(handle, { clientX: 900, clientY: 400, pointerId: 1 })
    fireEvent.pointerUp(handle, { clientX: 1000, clientY: 380, pointerId: 1 })

    expect(tools).toHaveAttribute('data-edge', 'right')
  })

  it('puts the toolbar where it was left the last time', async () => {
    localStorage.setItem(TOOLBAR_EDGE_KEY, 'top')
    await openBoard()

    expect(screen.getByRole('toolbar', { name: 'Tools' })).toHaveAttribute(
      'data-edge',
      'top',
    )
  })

  it('keeps the toolbar at the bottom where there is little room', async () => {
    localStorage.setItem(TOOLBAR_EDGE_KEY, 'left')
    setMediaQuery(CRAMPED_VIEWPORT, true)
    await openBoard()

    const tools = screen.getByRole('toolbar', { name: 'Tools' })
    expect(tools).toHaveAttribute('data-edge', 'bottom')
    expect(
      within(tools).queryByRole('button', { name: 'Move toolbar' }),
    ).not.toBeInTheDocument()
  })
})

describe('creating elements', () => {
  it('places a sticky note in the chosen colour and lets it be typed at once', async () => {
    await openBoard()

    await userEvent.click(tool('Sticky note'))
    const colours = screen.getByRole('group', {
      name: 'Colour of the sticky note',
    })
    expect(within(colours).getAllByRole('button')).toHaveLength(6)
    await userEvent.click(within(colours).getByRole('button', { name: 'Pink' }))
    click(600, 400)

    const field = await screen.findByRole('textbox', { name: 'Text' })
    await waitFor(() => expect(field).toHaveFocus())
    await userEvent.type(field, 'Hello')
    await userEvent.keyboard('{Escape}')

    expect(
      screen.queryByRole('textbox', { name: 'Text' }),
    ).not.toBeInTheDocument()
    expect(boardServer.live()).toMatchObject([
      {
        type: 'note',
        data: { color: 'pink', text: 'Hello', x: 4, y: -68, w: 168, h: 168 },
      },
    ])
    expect(tool('Select')).toHaveAttribute('aria-pressed', 'true')
    expect(canvas()).toHaveFocus()
  })

  it('places a note where a colour is dragged from the flyout', async () => {
    await openBoard()
    await userEvent.click(tool('Sticky note'))
    const green = screen.getByRole('button', { name: 'Green' })

    fireEvent.pointerDown(green, { clientX: 500, clientY: 700, pointerId: 1 })
    fireEvent.pointerMove(green, { clientX: 520, clientY: 500, pointerId: 1 })
    expect(document.querySelector('[data-slot="drag-ghost"]')).not.toBeNull()
    fireEvent.pointerUp(green, { clientX: 712, clientY: 284, pointerId: 1 })

    expect(document.querySelector('[data-slot="drag-ghost"]')).toBeNull()
    await waitFor(() =>
      expect(boardServer.live()).toMatchObject([
        { type: 'note', data: { color: 'green', x: 116, y: -184 } },
      ]),
    )
  })

  it('draws a shape across the dragged area', async () => {
    await openBoard()

    key('s')
    await userEvent.click(
      within(screen.getByRole('group', { name: 'Shape' })).getByRole('button', {
        name: 'Diamond',
      }),
    )
    drag({ x: 500, y: 300 }, { x: 700, y: 420 })

    expect(boardServer.live()).toMatchObject([
      {
        type: 'shape',
        data: { shape: 'diamond', x: -12, y: -84, w: 200, h: 120 },
      },
    ])
    expect(tool('Select')).toHaveAttribute('aria-pressed', 'true')
  })

  it('places a shape of the standard size with a click', async () => {
    await openBoard()

    key('s')
    click(CENTER.x, CENTER.y)

    const [shape] = boardServer.live()
    expect(shape).toMatchObject({ type: 'shape', data: { shape: 'rectangle' } })
    expect(shape.data).toMatchObject({ x: -88, y: -52, w: 176, h: 104 })
  })

  it('writes text where the board is clicked', async () => {
    await openBoard()

    key('t')
    click(600, 400)
    const field = await screen.findByRole('textbox', { name: 'Text' })
    await userEvent.type(field, 'Sprint 12')
    fireEvent.blur(field)

    expect(boardServer.live()).toMatchObject([
      { type: 'text', data: { text: 'Sprint 12', x: 88, y: 16 } },
    ])
  })

  it('leaves nothing behind when a text stays empty', async () => {
    await openBoard()

    key('t')
    click(600, 400)
    fireEvent.blur(await screen.findByRole('textbox', { name: 'Text' }))

    expect(boardServer.live()).toHaveLength(0)
    expect(screen.getByRole('button', { name: 'Undo' })).toBeDisabled()
  })

  it('draws a stroke with the pen and keeps the pen', async () => {
    await openBoard()

    key('p')
    drag({ x: 500, y: 300 }, { x: 560, y: 340 })

    const [stroke] = boardServer.live()
    expect(stroke).toMatchObject({
      type: 'pen',
      data: { points: [-12, -84, 18, -64, 48, -44] },
    })
    expect(tool('Pen')).toHaveAttribute('aria-pressed', 'true')
  })

  it('attaches an arrow to the elements it is drawn between', async () => {
    // Together the notes are 400 wide: "a" lies around (362, 384), "b" around (662, 384).
    await openBoard('owner', note('a'), note('b', { x: 300 }))

    key('a')
    drag({ x: 362, y: 384 }, { x: 662, y: 384 })

    const arrow = boardServer
      .live()
      .find((element) => element.type === 'line') as LineElement
    expect(arrow.data.from.element).toBe('a')
    expect(arrow.data.to.element).toBe('b')
    expect(arrow.data.endHead).toBe(true)
    expect(tool('Select')).toHaveAttribute('aria-pressed', 'true')
  })

  it('leaves an arrow standing when the element at its end is deleted, and attaches it again on undo', async () => {
    await openBoard('owner', note('a'), note('b', { x: 300 }), {
      ...line('l', {
        from: { x: 0, y: 0, element: 'a' },
        to: { x: 0, y: 0, element: 'b' },
      }),
      z: 2,
    })

    click(680, 420)
    key('Delete')

    expect(stored('b')).toBeUndefined()
    expect((stored('l') as LineElement).data.to).toEqual({ x: 300, y: 50 })

    key('z', { ctrlKey: true })

    expect(stored('b')).toBeDefined()
    expect((stored('l') as LineElement).data.to.element).toBe('b')
  })
})

describe('editing elements', () => {
  it('moves an element, takes the move back and repeats it', async () => {
    await openBoard('owner', note('a'))

    drag(CENTER, { x: CENTER.x + 100, y: CENTER.y + 30 })
    expect(stored('a')?.data).toMatchObject({ x: 100, y: 30 })

    await userEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(stored('a')?.data).toMatchObject({ x: 0, y: 0 })

    await userEvent.click(screen.getByRole('button', { name: 'Redo' }))
    expect(stored('a')?.data).toMatchObject({ x: 100, y: 30 })
  })

  it('resizes an element by a handle', async () => {
    await openBoard('owner', note('a'))

    click(CENTER.x, CENTER.y)
    // The handle at the bottom right corner of the frame around the note.
    drag({ x: 565, y: 437 }, { x: 665, y: 487 })

    expect(stored('a')?.data).toMatchObject({ x: 0, y: 0, w: 203, h: 153 })
  })

  it('selects several elements with Shift and with a frame', async () => {
    await openBoard('owner', note('a'), note('b', { x: 300 }))

    click(362, 384)
    click(662, 384, { shiftKey: true })
    key('Delete')
    expect(boardServer.live()).toHaveLength(0)

    key('z', { ctrlKey: true })
    expect(boardServer.live()).toHaveLength(2)

    key('Escape')
    drag({ x: 300, y: 300 }, { x: 430, y: 450 })
    key('Delete')
    expect(boardServer.live().map((element) => element.id)).toEqual(['b'])
  })

  it('offers what can be done to the selection in a bar next to it', async () => {
    await openBoard('owner', note('a'))
    expect(
      screen.queryByRole('toolbar', { name: 'Selection' }),
    ).not.toBeInTheDocument()

    click(CENTER.x, CENTER.y)

    const bar = screen.getByRole('toolbar', { name: 'Selection' })
    expect(
      within(bar)
        .getAllByRole('button')
        .map((button) => button.getAttribute('aria-label')),
    ).toEqual([
      'Colour',
      'React',
      'Duplicate',
      'Bring to front',
      'Send to back',
      'Delete',
    ])

    await userEvent.click(within(bar).getByRole('button', { name: 'Colour' }))
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'Green' }),
    )
    expect(stored('a')?.data).toMatchObject({ color: 'green' })

    await userEvent.click(
      within(screen.getByRole('toolbar', { name: 'Selection' })).getByRole(
        'button',
        { name: 'Duplicate' },
      ),
    )
    expect(boardServer.live()).toHaveLength(2)
    const copy = boardServer.live().find((element) => element.id !== 'a')!
    expect(copy.data).toMatchObject({ x: 24, y: 24, color: 'green' })
    expect(copy.z).toBeGreaterThan(stored('a')!.z)

    await userEvent.click(
      within(screen.getByRole('toolbar', { name: 'Selection' })).getByRole(
        'button',
        { name: 'Send to back' },
      ),
    )
    expect(stored(copy.id)!.z).toBeLessThan(stored('a')!.z)

    await userEvent.click(
      within(screen.getByRole('toolbar', { name: 'Selection' })).getByRole(
        'button',
        { name: 'Delete' },
      ),
    )
    expect(boardServer.live().map((element) => element.id)).toEqual(['a'])
  })

  it('moves the selection with the arrow keys, further with Shift', async () => {
    await openBoard('owner', note('a'))

    click(CENTER.x, CENTER.y)
    key('ArrowRight')
    key('ArrowDown', { shiftKey: true })

    expect(stored('a')?.data).toMatchObject({ x: 1, y: 10 })
  })

  it('makes selected lines elbow, takes it back as one step, and draws the next arrow elbow too', async () => {
    // The lines span 200 by 100 around the middle: board (x, y) lies at (412 + x, 334 + y).
    await openBoard(
      'owner',
      line('l1', { from: { x: 0, y: 0 }, to: { x: 200, y: 0 } }),
      line('l2', {
        from: { x: 0, y: 100 },
        to: { x: 200, y: 100 },
        route: 'straight',
      }),
    )

    click(512, 334)
    click(512, 434, { shiftKey: true })
    const bar = () => screen.getByRole('toolbar', { name: 'Selection' })
    const straight = within(bar()).getByRole('button', { name: 'Straight' })
    expect(straight).toHaveAttribute('aria-pressed', 'true')
    expect(
      within(bar()).getByRole('button', { name: 'Elbow' }),
    ).toHaveAttribute('aria-pressed', 'false')

    // Both are reached with the keyboard, right after the arrowhead.
    within(bar()).getByRole('button', { name: 'Arrowhead' }).focus()
    await userEvent.tab()
    expect(straight).toHaveFocus()
    await userEvent.tab()
    expect(within(bar()).getByRole('button', { name: 'Elbow' })).toHaveFocus()

    await userEvent.click(within(bar()).getByRole('button', { name: 'Elbow' }))
    expect((stored('l1') as LineElement).data.route).toBe('elbow')
    expect((stored('l2') as LineElement).data.route).toBe('elbow')
    expect(
      within(bar()).getByRole('button', { name: 'Elbow' }),
    ).toHaveAttribute('aria-pressed', 'true')

    await userEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect((stored('l1') as LineElement).data.route).toBeUndefined()
    expect((stored('l2') as LineElement).data.route).toBe('straight')

    key('Escape')
    key('a')
    drag({ x: 300, y: 600 }, { x: 500, y: 650 })
    const drawn = boardServer
      .live()
      .find(
        (element) => element.id !== 'l1' && element.id !== 'l2',
      ) as LineElement
    expect(drawn.data.route).toBe('elbow')
  })

  it('keeps the bar further away while the selection shows its docking points', async () => {
    // The note lies from (462, 334) to (562, 434); jsdom gives the bar its assumed height of 46.
    await openBoard('owner', note('a'))

    click(CENTER.x, CENTER.y)

    expect(screen.getByRole('toolbar', { name: 'Selection' })).toHaveStyle({
      top: `${334 - 36 - 46}px`,
    })
  })

  it('duplicates with Ctrl+D', async () => {
    await openBoard('owner', note('a'))

    click(CENTER.x, CENTER.y)
    key('d', { ctrlKey: true })

    expect(boardServer.live()).toHaveLength(2)
  })

  it('edits text in place after a double click or Enter', async () => {
    await openBoard('owner', note('a', { text: 'Old' }))

    fireEvent.doubleClick(canvas(), { clientX: CENTER.x, clientY: CENTER.y })
    const field = await screen.findByRole('textbox', { name: 'Text' })
    expect(field).toHaveValue('Old')
    await userEvent.clear(field)
    await userEvent.type(field, 'New')
    await userEvent.keyboard('{Escape}')
    expect(stored('a')?.data).toMatchObject({ text: 'New' })

    key('Enter')
    expect(await screen.findByRole('textbox', { name: 'Text' })).toHaveValue(
      'New',
    )
    await userEvent.keyboard('{Escape}')

    // Typing is one step.
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(stored('a')?.data).toMatchObject({ text: 'Old' })
  })

  it('does not take keys that are typed into a text for its own', async () => {
    await openBoard('owner', note('a'))

    fireEvent.doubleClick(canvas(), { clientX: CENTER.x, clientY: CENTER.y })
    const field = await screen.findByRole('textbox', { name: 'Text' })
    await userEvent.type(field, 'pan{Backspace}')

    expect(field).toHaveValue('pa')
    expect(stored('a')).toBeDefined()
    expect(tool('Select')).toHaveAttribute('aria-pressed', 'true')
  })

  it('moves the view with the move tool and leaves the elements where they are', async () => {
    await openBoard('owner', note('a'))

    key('h')
    drag(CENTER, { x: CENTER.x + 200, y: CENTER.y })
    key('v')
    // The note is not where it was on the screen any more…
    click(CENTER.x - 30, CENTER.y)
    expect(
      screen.queryByRole('toolbar', { name: 'Selection' }),
    ).not.toBeInTheDocument()
    // …but 200 further right, and on the board it has not moved.
    click(CENTER.x + 200, CENTER.y)
    expect(
      screen.getByRole('toolbar', { name: 'Selection' }),
    ).toBeInTheDocument()
    expect(stored('a')?.data).toMatchObject({ x: 0, y: 0 })
    expect(boardServer.last.sentOf('put')).toHaveLength(0)
  })
})

describe('a viewer', () => {
  it('can look and move the view, and is offered nothing that changes the board', async () => {
    await openBoard('viewer', note('a'))

    const tools = screen.getByRole('toolbar', { name: 'Tools' })
    expect(
      within(tools)
        .getAllByRole('button')
        .map((button) => button.getAttribute('aria-label')),
    ).toEqual(['Move toolbar', 'Select', 'Move the view'])
    expect(
      screen.queryByRole('button', { name: 'Undo' }),
    ).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Zoom in' })).toBeEnabled()

    drag(CENTER, { x: CENTER.x + 100, y: CENTER.y })
    key('Delete')
    key('n')
    click(700, 500)
    fireEvent.doubleClick(canvas(), { clientX: CENTER.x, clientY: CENTER.y })

    expect(stored('a')?.data).toMatchObject({ x: 0, y: 0 })
    expect(boardServer.live()).toHaveLength(1)
    expect(boardServer.last.sentOf('put')).toHaveLength(0)
    expect(boardServer.last.sentOf('delete')).toHaveLength(0)
    expect(
      screen.queryByRole('toolbar', { name: 'Selection' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('textbox', { name: 'Text' }),
    ).not.toBeInTheDocument()
  })

  it('finds only the export and the settings in the menu of the board', async () => {
    await openBoard('viewer', note('a'))

    await userEvent.click(screen.getByRole('button', { name: /board menu/ }))

    const menu = await screen.findByRole('menu')
    expect(
      within(menu)
        .getAllByRole('menuitem')
        .map((item) => item.textContent),
    ).toEqual(['Export as image', 'Board settings'])
    expect(within(menu).queryByRole('menuitemradio')).not.toBeInTheDocument()
  })
})

describe('the menu of the board', () => {
  it('offers an editor renaming, the background, the export and the settings', async () => {
    await openBoard('editor', note('a'))

    await userEvent.click(screen.getByRole('button', { name: /board menu/ }))

    const menu = await screen.findByRole('menu')
    expect(
      within(menu)
        .getAllByRole('menuitem')
        .map((item) => item.textContent),
    ).toEqual(['Rename', 'Export as image', 'Board settings'])
    expect(
      within(menu).getByRole('menuitemradio', { name: 'Grid' }),
    ).toBeChecked()
    expect(
      within(menu).getByRole('menuitemradio', { name: 'Plain' }),
    ).not.toBeChecked()
  })

  it('does not offer to export an empty board', async () => {
    await openBoard()

    await userEvent.click(screen.getByRole('button', { name: /board menu/ }))

    expect(
      within(await screen.findByRole('menu')).queryByRole('menuitem', {
        name: 'Export as image',
      }),
    ).not.toBeInTheDocument()
  })

  it('renames the board', async () => {
    server.on('PATCH', '/api/boards/b-sprint', () => board({ name: 'Retro' }))
    await openBoard()

    await userEvent.click(screen.getByRole('button', { name: /board menu/ }))
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'Rename' }),
    )
    const dialog = await screen.findByRole('dialog', { name: 'Rename board' })
    const name = within(dialog).getByLabelText('Name')
    await userEvent.clear(name)
    await userEvent.type(name, 'Retro')
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Rename' }),
    )

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Retro' }),
    ).toBeInTheDocument()
    expect(server.requests('PATCH', '/api/boards/b-sprint')[0].body).toEqual({
      name: 'Retro',
    })
  })

  it('changes the background for everybody', async () => {
    server.on('PATCH', '/api/boards/b-sprint', () =>
      board({ background: 'plain' }),
    )
    await openBoard()

    await userEvent.click(screen.getByRole('button', { name: /board menu/ }))
    await userEvent.click(
      await screen.findByRole('menuitemradio', { name: 'Plain' }),
    )

    await waitFor(() =>
      expect(server.requests('PATCH', '/api/boards/b-sprint')[0].body).toEqual({
        background: 'plain',
      }),
    )
    await userEvent.click(screen.getByRole('button', { name: /board menu/ }))
    expect(
      await screen.findByRole('menuitemradio', { name: 'Plain' }),
    ).toBeChecked()
  })

  it('follows the name and the background when somebody else changes them', async () => {
    await openBoard()

    act(() => boardServer.rename('Retro', 'plain'))

    expect(
      screen.getByRole('heading', { level: 1, name: 'Retro' }),
    ).toBeInTheDocument()
    await userEvent.click(
      screen.getByRole('button', { name: /Retro, board menu/ }),
    )
    expect(
      await screen.findByRole('menuitemradio', { name: 'Plain' }),
    ).toBeChecked()
  })
})

describe('other people on the board', () => {
  function joins(accountId: string, name: string) {
    boardServer.next = { accountId, name }
    let socket!: ReturnType<typeof boardServer.connect>
    act(() => {
      socket = boardServer.connect()
      boardServer.accept()
    })
    return socket
  }

  it('are listed once each, however many windows they have open', async () => {
    await openBoard()

    joins('grace', 'Grace Hopper')
    joins('grace', 'Grace Hopper')
    joins(ADA.id, ADA.name)

    const people = screen.getByRole('list', { name: 'People on this board' })
    expect(
      within(people)
        .getAllByRole('listitem')
        .map((item) => item.getAttribute('title')),
    ).toEqual(['Ada Lovelace (you)', 'Grace Hopper'])
  })

  it('show their pointer with their name and what they selected', async () => {
    await openBoard('owner', note('a'))
    const grace = joins('grace', 'Grace Hopper')

    act(() => {
      grace.send(JSON.stringify({ type: 'cursor', x: 50, y: 50 }))
      grace.send(JSON.stringify({ type: 'selection', ids: ['a'] }))
    })

    const pointerOfGrace = document.querySelector('[data-slot="remote-cursor"]')
    expect(pointerOfGrace).toHaveTextContent('Grace Hopper')
    expect(pointerOfGrace).toHaveStyle({
      transform: `translate(${CENTER.x}px, ${CENTER.y}px)`,
    })
    expect(
      document.querySelector('[data-selected-by="Grace Hopper"]'),
    ).not.toBeNull()

    act(() => grace.close())

    expect(document.querySelector('[data-slot="remote-cursor"]')).toBeNull()
    expect(document.querySelector('[data-selected-by]')).toBeNull()
  })

  it('are not shown while the connection is lost: nobody knows where they are', async () => {
    await openBoard('owner', note('a'))
    const grace = joins('grace', 'Grace Hopper')
    act(() => {
      grace.send(JSON.stringify({ type: 'cursor', x: 50, y: 50 }))
      grace.send(JSON.stringify({ type: 'selection', ids: ['a'] }))
    })

    // The window of the test connects again, as Ada.
    boardServer.next = { accountId: ADA.id, name: ADA.name }
    act(() => boardServer.cut(boardServer.sockets[0]))

    expect(document.querySelector('[data-slot="remote-cursor"]')).toBeNull()
    expect(document.querySelector('[data-selected-by]')).toBeNull()
    const people = screen.getByRole('list', { name: 'People on this board' })
    expect(
      within(people)
        .getAllByRole('listitem')
        .map((item) => item.getAttribute('title')),
    ).toEqual(['Ada Lovelace (you)'])

    // Connected again, the list names who is there.
    await waitFor(
      () => expect(within(people).getAllByRole('listitem')).toHaveLength(2),
      { timeout: 3_000 },
    )
  })

  it('show their changes at once', async () => {
    await openBoard('owner', note('a'))
    const grace = joins('grace', 'Grace Hopper')

    act(() =>
      grace.send(
        JSON.stringify({
          type: 'put',
          seq: 1,
          elements: [note('g', { x: 400, text: 'Hi' })],
        }),
      ),
    )

    expect(document.querySelector('[data-element="g"]')).toHaveTextContent('Hi')
  })
})

describe('the connection', () => {
  it('says that it is reconnecting and keeps what is done meanwhile', async () => {
    await openBoard('owner', note('a'))

    act(() => boardServer.cut())
    expect(screen.getByRole('status')).toHaveTextContent('Reconnecting…')
    drag(CENTER, { x: CENTER.x + 100, y: CENTER.y })

    await waitFor(
      () => expect(screen.getByRole('status')).toBeEmptyDOMElement(),
      { timeout: 3_000 },
    )
    expect(stored('a')?.data).toMatchObject({ x: 100 })
  })

  it('takes the tools away when the role is lowered', async () => {
    await openBoard('editor', note('a'))
    click(CENTER.x, CENTER.y)
    expect(
      screen.getByRole('toolbar', { name: 'Selection' }),
    ).toBeInTheDocument()

    act(() => boardServer.setRole(boardServer.last, 'viewer'))

    expect(
      within(screen.getByRole('toolbar', { name: 'Tools' })).queryByRole(
        'button',
        { name: 'Sticky note' },
      ),
    ).not.toBeInTheDocument()
    // What is left for the selected note is to react to it.
    expect(
      within(screen.getByRole('toolbar', { name: 'Selection' }))
        .getAllByRole('button')
        .map((button) => button.getAttribute('aria-label')),
    ).toEqual(['React'])
  })

  it('shows "Board not found" when access to the board ends', async () => {
    await openBoard()

    act(() => boardServer.cut(boardServer.last, 4404))

    expect(
      await within(screen.getByRole('main')).findByRole('heading', {
        name: 'Board not found',
      }),
    ).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument()
  })
})

describe('docking points', () => {
  // A lone note lies from (462, 334) to (562, 434); its markers lie 20 px
  // outside the middles of its sides.
  const MARKERS = {
    top: { x: 512, y: 314 },
    right: { x: 582, y: 384 },
    bottom: { x: 512, y: 454 },
    left: { x: 442, y: 384 },
  }
  const markers = (id: string) =>
    document.querySelectorAll(`[data-marker-of="${id}"]`)

  function move(x: number, y: number, more: object = {}) {
    pointer('pointerMove', x, y, more)
  }

  it('are shown around an element under the pointer and while it is the only one selected', async () => {
    await openBoard('owner', note('a'))
    expect(markers('a')).toHaveLength(0)

    move(CENTER.x, CENTER.y)
    const shown = [...markers('a')].map((marker) => [
      marker.getAttribute('data-marker'),
      Number(marker.getAttribute('cx')),
      Number(marker.getAttribute('cy')),
    ])
    expect(shown).toEqual([
      ['top', 512, 314],
      ['right', 582, 384],
      ['bottom', 512, 454],
      ['left', 442, 384],
    ])

    // The markers outside the note can still be reached ...
    move(MARKERS.right.x, MARKERS.right.y)
    expect(markers('a')).toHaveLength(4)
    // ... and further away they go.
    move(700, 384)
    expect(markers('a')).toHaveLength(0)

    click(CENTER.x, CENTER.y)
    move(800, 600)
    expect(markers('a')).toHaveLength(4)
  })

  it('do not lie on the resize handles of a selected element', async () => {
    await openBoard('owner', note('a'))

    click(CENTER.x, CENTER.y)

    const handles = [...document.querySelectorAll('rect[data-handle]')].map(
      (handle) => ({
        x: Number(handle.getAttribute('x')) + 4.5,
        y: Number(handle.getAttribute('y')) + 4.5,
      }),
    )
    expect(handles).toHaveLength(8)
    for (const marker of markers('a')) {
      const x = Number(marker.getAttribute('cx'))
      const y = Number(marker.getAttribute('cy'))
      for (const handle of handles) {
        // A handle is hit within 9 px, a marker within 10.
        expect(Math.hypot(handle.x - x, handle.y - y)).toBeGreaterThan(9 + 5)
      }
    }
  })

  it('are not shown to viewers', async () => {
    await openBoard('viewer', note('a'))
    move(CENTER.x, CENTER.y)
    click(CENTER.x, CENTER.y)
    expect(markers('a')).toHaveLength(0)
  })

  it('are not shown for several selected elements, nor while something moves', async () => {
    await openBoard('owner', note('a'), note('b', { x: 300 }))

    click(362, 384)
    click(662, 384, { shiftKey: true })
    move(512, 600)
    expect(document.querySelectorAll('[data-marker]')).toHaveLength(0)

    move(362, 384)
    expect(markers('a')).toHaveLength(4)
    pointer('pointerDown', 362, 384)
    pointer('pointerMove', 400, 400)
    expect(document.querySelectorAll('[data-marker]')).toHaveLength(0)
    pointer('pointerUp', 400, 400)
  })

  it('start an arrow with the select tool, docked at the middle of the side', async () => {
    // "a" lies from (312, 334) to (412, 434), "b" from (612, 334) to (712, 434).
    await openBoard('owner', note('a'), shape('b', { x: 300 }))

    move(362, 384)
    drag({ x: 432, y: 384 }, { x: 662, y: 384 })

    const arrow = boardServer
      .live()
      .find((element) => element.type === 'line') as LineElement
    expect(arrow.data.from).toEqual({
      x: 100,
      y: 50,
      element: 'a',
      side: 'right',
    })
    expect(arrow.data.to.element).toBe('b')
    expect(stored('a')?.data).toMatchObject({ x: 0, y: 0 })
    expect(tool('Select')).toHaveAttribute('aria-pressed', 'true')
    expect(
      document.querySelector(`[data-element="${arrow.id}"]`),
    ).toBeInTheDocument()
    // The new arrow is selected: its two end handles are shown.
    expect(document.querySelectorAll('circle[data-handle]')).toHaveLength(2)

    key('z', { ctrlKey: true })
    expect(boardServer.live().some((element) => element.type === 'line')).toBe(
      false,
    )
  })

  it('dock an end let go on a marker, attach it loosely elsewhere on the element, and leave it free on the board', async () => {
    await openBoard(
      'owner',
      note('a'),
      note('b', { x: 300 }),
      note('c', { x: 0, y: 300 }),
    )
    // Everything spans 400 by 400: board (x, y) lies at (312 + x, 184 + y).
    const lines = () =>
      boardServer
        .live()
        .filter((element) => element.type === 'line') as LineElement[]

    key('a')
    // From inside "c" to just outside "b"'s left side, on its marker.
    pointer('pointerDown', 362, 534)
    pointer('pointerMove', 500, 300)
    pointer('pointerMove', 592, 234)
    const marked = document.querySelector('[data-marked]')
    expect(marked).toHaveAttribute('data-marker', 'left')
    expect(marked).toHaveAttribute('data-marker-of', 'b')
    expect(document.querySelector('[data-slot="attach-target"]')).toBeTruthy()
    pointer('pointerUp', 592, 234)
    expect(lines()[0].data.to).toEqual({
      x: 300,
      y: 50,
      element: 'b',
      side: 'left',
    })
    expect(lines()[0].data.from).toMatchObject({ element: 'c' })
    expect(lines()[0].data.from.side).toBeUndefined()

    // Into the middle of "b": loosely attached.
    key('a')
    drag({ x: 362, y: 534 }, { x: 662, y: 234 })
    expect(lines()[1].data.to).toEqual({ x: 350, y: 50, element: 'b' })

    // Onto the empty board, from inside "c": free.
    key('a')
    drag({ x: 362, y: 534 }, { x: 650, y: 560 })
    expect(lines()[2].data.to).toEqual({ x: 338, y: 376 })
    expect(boardServer.live()).toHaveLength(6)
  })

  it('take the end of a selected arrow when it is dragged onto a marker', async () => {
    await openBoard('owner', note('a'), note('b', { x: 300 }), {
      ...line('l', {
        from: { x: 0, y: 0, element: 'a' },
        to: { x: 0, y: 0, element: 'b' },
      }),
      z: 2,
    })
    // "b" lies from (612, 334) to (712, 434); the arrow ends at its left side, (612, 384).

    click(512, 384)
    drag({ x: 612, y: 384 }, { x: 662, y: 314 })

    expect((stored('l') as LineElement).data.to).toEqual({
      x: 350,
      y: 0,
      element: 'b',
      side: 'top',
    })
  })
})

describe('connected copies', () => {
  const lines = () =>
    boardServer
      .live()
      .filter((element) => element.type === 'line') as LineElement[]

  it('appear where an arrow from a marker is let go on the empty board, ready for typing', async () => {
    await openBoard('owner', shape('a', { color: 'blue', fill: true }))

    pointer('pointerMove', CENTER.x, CENTER.y)
    pointer('pointerDown', 582, 384)
    pointer('pointerMove', 650, 384)
    pointer('pointerMove', 762, 404)
    const outline = document.querySelector('[data-slot="copy-outline"]')
    expect(outline).toHaveAttribute('x', '762')
    expect(outline).toHaveAttribute('y', '354')
    pointer('pointerUp', 762, 404)
    expect(document.querySelector('[data-slot="copy-outline"]')).toBeNull()

    // The copy is open for typing; it reaches the server when typing ends.
    await userEvent.type(await screen.findByRole('textbox'), 'Next')
    fireEvent.blur(screen.getByRole('textbox'))

    const copy = boardServer
      .live()
      .find((element) => element.type === 'shape' && element.id !== 'a')!
    expect(copy.data).toMatchObject({
      x: 300,
      y: 20,
      w: 100,
      h: 100,
      color: 'blue',
      fill: true,
      text: 'Next',
    })
    expect(lines()[0].data.to).toEqual({
      x: 300,
      y: 70,
      element: copy.id,
      side: 'left',
    })

    // Copy, arrow and text are one step.
    key('z', { ctrlKey: true })
    expect(boardServer.live().map((element) => element.id)).toEqual(['a'])
  })

  it('show no outline while the end is over an element', async () => {
    await openBoard('owner', note('a'), note('b', { x: 300 }))

    pointer('pointerMove', 362, 384)
    pointer('pointerDown', 432, 384)
    pointer('pointerMove', 450, 500)
    expect(document.querySelector('[data-slot="copy-outline"]')).toBeTruthy()
    pointer('pointerMove', 662, 384)
    expect(document.querySelector('[data-slot="copy-outline"]')).toBeNull()
    pointer('pointerUp', 662, 384)
    expect(boardServer.live()).toHaveLength(3)
  })

  it('appear below an element when its bottom marker is clicked', async () => {
    await openBoard('owner', note('a', { color: 'green' }))

    pointer('pointerMove', CENTER.x, CENTER.y)
    click(512, 454)
    fireEvent.blur(await screen.findByRole('textbox'))

    const copy = boardServer
      .live()
      .find((element) => element.type === 'note' && element.id !== 'a')!
    expect(copy.data).toMatchObject({
      x: 0,
      y: 180,
      w: 100,
      h: 100,
      color: 'green',
    })
    expect(lines()[0].data.from).toMatchObject({ element: 'a', side: 'bottom' })
    expect(lines()[0].data.to).toMatchObject({ element: copy.id, side: 'top' })
    expect(tool('Select')).toHaveAttribute('aria-pressed', 'true')
  })

  it('appear with a tap on a marker of the selected element on a touch screen', async () => {
    await openBoard('owner', note('a'))

    click(CENTER.x, CENTER.y, { pointerType: 'touch' })
    click(582, 384, { pointerType: 'touch' })
    fireEvent.blur(await screen.findByRole('textbox'))

    expect(
      boardServer.live().filter((element) => element.type === 'note'),
    ).toHaveLength(2)
    expect(lines()[0].data.from).toMatchObject({ element: 'a', side: 'right' })
  })

  it('come with the arrow tool too, which then gives way to "Select"', async () => {
    await openBoard('owner', note('a'))

    key('a')
    pointer('pointerMove', CENTER.x, CENTER.y)
    click(442, 384)
    fireEvent.blur(await screen.findByRole('textbox'))

    expect(boardServer.live()).toHaveLength(3)
    expect(tool('Select')).toHaveAttribute('aria-pressed', 'true')
  })
})

describe('reactions', () => {
  const bar = () => screen.getByRole('toolbar', { name: 'Selection' })
  const chip = (name: RegExp) =>
    within(
      document.querySelector('[data-slot="reactions"]') as HTMLElement,
    ).getByRole('button', { name })

  async function react(name: string) {
    await userEvent.click(within(bar()).getByRole('button', { name: 'React' }))
    await userEvent.click(await screen.findByRole('menuitem', { name }))
  }

  it('are given to a selected note, counted at its edge and taken back on the chip', async () => {
    await openBoard('owner', note('a'))
    boardServer.reactions.set(
      'a',
      new Map([['heart', [{ accountId: 'grace', name: 'Grace' }]]]),
    )
    act(() =>
      boardServer.broadcast({
        type: 'reactions',
        by: 'somebody',
        reactions: boardServer.reactionsOf(['a']),
      }),
    )
    expect(chip(/^Heart: 1/)).toHaveAttribute('aria-pressed', 'false')

    click(CENTER.x, CENTER.y)
    await react('Thumbs up')
    expect(chip(/^Thumbs up: 1, You$/)).toHaveAttribute('aria-pressed', 'true')
    expect(boardServer.reactionsOf(['a']).map((r) => r.emoji)).toEqual([
      'heart',
      'thumbs-up',
    ])
    // In the order of the emoji, whatever came first.
    expect(
      [...document.querySelectorAll('[data-slot="reaction"]')].map((button) =>
        button.getAttribute('data-emoji'),
      ),
    ).toEqual(['thumbs-up', 'heart'])

    await userEvent.click(chip(/^Heart: 1/))
    expect(chip(/^Heart: 2, You, Grace$/)).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await userEvent.click(chip(/^Thumbs up/))
    expect(
      document.querySelector('[data-emoji="thumbs-up"]'),
    ).not.toBeInTheDocument()

    // Undo takes back the last own reaction only.
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(chip(/^Thumbs up: 1/)).toBeInTheDocument()
    expect(chip(/^Heart: 2/)).toBeInTheDocument()
  })

  it('show who reacted on hover and on a long press, without reacting', async () => {
    await openBoard('owner', note('a'))
    act(() =>
      boardServer.react('a', 'party', { accountId: 'grace', name: 'Grace' }),
    )
    const party = chip(/^Party/)
    fireEvent.pointerEnter(party, { pointerType: 'mouse' })
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Grace')
    fireEvent.pointerLeave(party)
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()

    fireEvent.pointerDown(party, { pointerType: 'touch' })
    expect(
      await screen.findByRole('tooltip', {}, { timeout: 1500 }),
    ).toHaveTextContent('Grace')
    fireEvent.pointerUp(party, { pointerType: 'touch' })
    fireEvent.click(party)
    expect(boardServer.last.sentOf('react')).toHaveLength(0)
  })

  it('can be given by a viewer, who still changes nothing else', async () => {
    await openBoard('viewer', note('a'))
    click(CENTER.x, CENTER.y)
    await react('Laugh')
    expect(chip(/^Laugh: 1, You$/)).toBeInTheDocument()
    expect(boardServer.reactionsOf(['a'])).toHaveLength(1)
    expect(boardServer.last.sentOf('put')).toHaveLength(0)
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(boardServer.reactionsOf(['a'])[0].people).toEqual([])
  })

  it('are not offered for anything but a note', async () => {
    await openBoard('owner', shape('s'))
    click(CENTER.x, CENTER.y)
    expect(
      within(bar()).queryByRole('button', { name: 'React' }),
    ).not.toBeInTheDocument()
  })
})
