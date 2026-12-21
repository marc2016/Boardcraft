import {
  act,
  createEvent,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { mdiMagnet, mdiMagnetOn } from '@mdi/js'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { Role } from '@/lib/api'
import { boardServer } from '@/test/boardServer'
import { board, details } from '@/test/boards'
import {
  emoji,
  icon,
  image,
  line,
  note,
  parking,
  pen,
  shape,
  text,
  todo,
} from '@/test/elements'
import { setMediaQuery } from '@/test/media'
import { renderAppAt } from '@/test/render'
import { ADA, refusal, server, type Call } from '@/test/server'

import { EMOJI_BASE, forgetEmoji } from './emoji'
import { EMOJI_CHOICE_KEY } from './emojiChoice'
import { forgetEmojiIndex } from './emojiSearch'
import { forgetIcons, ICON_BASE } from './icons'
import { forgetIconIndex } from './iconSearch'
import type { BoardElement, LineElement, PenElement } from './model'
import { SNAP_ELEMENTS_KEY, SNAP_GRID_KEY } from './snapping'
import { todoLayout } from './todo'
import {
  CRAMPED_VIEWPORT,
  TOOLBAR_DOUBLE_KEY,
  TOOLBAR_EDGE_KEY,
  TOOLBAR_SPOT_KEY,
} from './toolbarEdge'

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

// Hidden too: an open menu hides the board from assistive technology, but the pointer still reaches it.
const canvas = () =>
  screen.getByRole('application', { name: 'Board', hidden: true })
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

/** Leaves snapping out, for tests of where exactly the pointer puts things. */
function withoutSnapping() {
  localStorage.setItem(SNAP_GRID_KEY, 'off')
  localStorage.setItem(SNAP_ELEMENTS_KEY, 'off')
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
      'Eraser',
      'Arrow',
      'Emoji and icons',
      'Timer',
      'To-do list',
      'Parking lot',
      'Note inbox',
      'Note pad',
      'Dot pool',
      'Mood meter',
      'Ranking',
      'Poll',
      'Wheel of fortune',
      'Table',
      'Timeline',
      '2×2 matrix',
      'Anonymous area',
      'Mind map',
      'Image',
      'Video',
      'Link',
      'Two rows',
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

  it('puts the toolbar back at the start with Home or a double-click on its handle', async () => {
    localStorage.setItem(TOOLBAR_EDGE_KEY, 'left')
    localStorage.setItem(
      TOOLBAR_SPOT_KEY,
      JSON.stringify({ x: 0.5, y: 0.5, docked: false }),
    )
    await openBoard()
    const tools = screen.getByRole('toolbar', { name: 'Tools' })
    expect(tools).toHaveAttribute('data-spot', 'floating')
    const handle = within(tools).getByRole('button', { name: 'Move toolbar' })

    handle.focus()
    await userEvent.keyboard('{Home}')
    expect(tools).toHaveAttribute('data-edge', 'bottom')
    expect(tools).not.toHaveAttribute('data-spot')
    expect(localStorage.getItem(TOOLBAR_SPOT_KEY)).toBeNull()

    await userEvent.keyboard('{ArrowRight}')
    expect(tools).toHaveAttribute('data-edge', 'right')
    await userEvent.dblClick(handle)
    expect(tools).toHaveAttribute('data-edge', 'bottom')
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

  it('puts the tools that do not fit on a small screen into a menu', async () => {
    setMediaQuery(CRAMPED_VIEWPORT, true)
    await openBoard()

    const tools = screen.getByRole('toolbar', { name: 'Tools' })
    // Seven tools, "More tools" and the switch for two rows.
    expect(within(tools).getAllByRole('button')).toHaveLength(9)
    await userEvent.click(
      within(tools).getByRole('button', { name: 'More tools' }),
    )
    await userEvent.click(screen.getByRole('menuitem', { name: 'To-do list' }))
    expect(
      within(tools).getByRole('button', { name: 'More tools' }),
    ).toHaveAttribute('aria-pressed', 'true')
  })

  it('holds twice as many tools on a small screen in two rows', async () => {
    setMediaQuery(CRAMPED_VIEWPORT, true)
    await openBoard()

    const tools = screen.getByRole('toolbar', { name: 'Tools' })
    await userEvent.click(
      within(tools).getByRole('button', { name: 'Two rows' }),
    )
    expect(within(tools).getAllByRole('button')).toHaveLength(17)
  })

  it('folds the toolbar in two and remembers it on the device', async () => {
    await openBoard()

    const tools = screen.getByRole('toolbar', { name: 'Tools' })
    const fold = within(tools).getByRole('button', { name: 'Two rows' })
    expect(fold).toHaveAttribute('aria-pressed', 'false')
    await userEvent.click(fold)
    expect(fold).toHaveAttribute('aria-pressed', 'true')
    expect(tools).toHaveAttribute('data-double', 'true')
    expect(localStorage.getItem(TOOLBAR_DOUBLE_KEY)).toBe('true')

    // At a side the same switch makes two columns.
    tools.querySelector<HTMLElement>('[aria-label="Move toolbar"]')!.focus()
    await userEvent.keyboard('{ArrowLeft}')
    expect(
      within(screen.getByRole('toolbar', { name: 'Tools' })).getByRole(
        'button',
        { name: 'Two columns' },
      ),
    ).toHaveAttribute('aria-pressed', 'true')

    await userEvent.click(screen.getByRole('button', { name: 'Two columns' }))
    expect(screen.getByRole('toolbar', { name: 'Tools' })).not.toHaveAttribute(
      'data-double',
    )
    expect(localStorage.getItem(TOOLBAR_DOUBLE_KEY)).toBeNull()
  })
})

describe('customized toolbar', () => {
  it('shows the tools in the saved order and the hidden ones in a menu', async () => {
    server.on('GET', '/api/account/toolbar', {
      order: ['select', 'pen', 'hand', 'note'],
      hidden: ['note', 'select'],
    })
    await openBoard()

    const tools = screen.getByRole('toolbar', { name: 'Tools' })
    await waitFor(() =>
      expect(
        within(tools)
          .getAllByRole('button')
          .map((button) => button.getAttribute('aria-label'))
          .slice(1, 4),
      ).toEqual(['Select', 'Pen', 'Eraser']),
    )
    expect(
      within(tools).queryByRole('button', { name: 'Sticky note' }),
    ).not.toBeInTheDocument()
    await userEvent.click(
      within(tools).getByRole('button', { name: 'More tools' }),
    )
    expect(
      screen.getAllByRole('menuitem').map((item) => item.textContent),
    ).toEqual(['Sticky note', 'Customize toolbar…'])
    await userEvent.keyboard('{Escape}')

    // The hidden tool still has its key.
    await userEvent.keyboard('n')
    expect(
      within(tools).getByRole('button', { name: 'More tools' }),
    ).toHaveAttribute('aria-pressed', 'true')
  })

  it('customizes the toolbar from the menu and saves it with the account', async () => {
    server.on('GET', '/api/account/toolbar', {
      order: ['select', 'hand', 'note'],
      hidden: ['note'],
    })
    server.on('PUT', '/api/account/toolbar', ({ body }: Call) => body)
    await openBoard()
    const tools = screen.getByRole('toolbar', { name: 'Tools' })
    await userEvent.click(
      await within(tools).findByRole('button', { name: 'More tools' }),
    )
    await userEvent.click(
      screen.getByRole('menuitem', { name: 'Customize toolbar…' }),
    )
    const dialog = within(
      screen.getByRole('dialog', { name: 'Customize toolbar' }),
    )

    expect(
      dialog.getByRole('switch', { name: 'Show Select in the toolbar' }),
    ).toBeDisabled()
    await userEvent.click(
      dialog.getByRole('switch', { name: 'Show Pen in the toolbar' }),
    )
    await userEvent.click(dialog.getByRole('button', { name: 'Move Pen up' }))

    const saved = server.requests('PUT', '/api/account/toolbar') as (Call & {
      body: { order: string[]; hidden: string[] }
    })[]
    expect(saved).toHaveLength(2)
    expect(saved[1].body.hidden).toEqual(['note', 'pen'])
    expect(saved[1].body.order.slice(0, 7)).toEqual([
      'select',
      'hand',
      'note',
      'shape',
      'pen',
      'text',
      'eraser',
    ])
    expect(dialog.getByRole('status')).toHaveTextContent(
      'Pen moved to place 5 of',
    )
    expect(
      within(tools).queryByRole('button', { name: 'Pen', hidden: true }),
    ).not.toBeInTheDocument()
  })
})

describe('creating elements', () => {
  it('places a sticky note in the chosen colour and lets it be typed at once', async () => {
    withoutSnapping()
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
        data: { color: 'pink', text: 'Hello', x: 16, y: -56, w: 144, h: 144 },
      },
    ])
    expect(tool('Select')).toHaveAttribute('aria-pressed', 'true')
    expect(canvas()).toHaveFocus()
  })

  it('closes the flyout when its tool is pressed again, and opens it once more', async () => {
    await openBoard()
    const colours = () =>
      screen.queryByRole('group', { name: 'Colour of the sticky note' })

    await userEvent.click(tool('Sticky note'))
    expect(colours()).toBeInTheDocument()
    expect(tool('Sticky note')).toHaveAttribute('aria-expanded', 'true')

    await userEvent.click(tool('Sticky note'))
    expect(colours()).not.toBeInTheDocument()
    expect(tool('Sticky note')).toHaveAttribute('aria-pressed', 'true')
    expect(tool('Sticky note')).toHaveAttribute('aria-expanded', 'false')

    await userEvent.click(tool('Sticky note'))
    expect(colours()).toBeInTheDocument()

    await userEvent.click(tool('Sticky note'))
    await userEvent.click(tool('Pen'))
    await userEvent.click(tool('Pen'))
    expect(screen.queryByRole('group', { name: 'Pen' })).not.toBeInTheDocument()
    key('n')
    expect(colours()).toBeInTheDocument()
  })

  it('places a note where a colour is dragged from the flyout', async () => {
    withoutSnapping()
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
        { type: 'note', data: { color: 'green', x: 128, y: -172 } },
      ]),
    )
  })

  it('draws a shape across the dragged area', async () => {
    withoutSnapping()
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
    withoutSnapping()
    await openBoard()

    key('s')
    click(CENTER.x, CENTER.y)

    const [shape] = boardServer.live()
    expect(shape).toMatchObject({ type: 'shape', data: { shape: 'rectangle' } })
    expect(shape.data).toMatchObject({ x: -88, y: -52, w: 176, h: 104 })
  })

  it('writes text where the board is clicked', async () => {
    withoutSnapping()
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

  it('draws with the colour and width chosen in the pen flyout', async () => {
    await openBoard()

    await userEvent.click(tool('Pen'))
    const flyout = screen.getByRole('group', { name: 'Pen' })
    const colours = within(flyout).getByRole('group', {
      name: 'Colour of the pen',
    })
    const widths = within(flyout).getByRole('group', {
      name: 'Width of the pen',
    })
    expect(within(colours).getAllByRole('button')).toHaveLength(7)
    expect(
      within(widths)
        .getAllByRole('button')
        .map((button) => button.getAttribute('aria-label')),
    ).toEqual(['Fine', 'Medium', 'Bold', 'Highlighter'])
    expect(
      within(colours).getByRole('button', { name: 'Black' }),
    ).toHaveAttribute('aria-pressed', 'true')
    expect(
      within(widths).getByRole('button', { name: 'Medium' }),
    ).toHaveAttribute('aria-pressed', 'true')

    await userEvent.click(within(colours).getByRole('button', { name: 'Red' }))
    await userEvent.click(within(widths).getByRole('button', { name: 'Bold' }))
    expect(
      within(colours).getByRole('button', { name: 'Red' }),
    ).toHaveAttribute('aria-pressed', 'true')
    expect(
      within(widths).getByRole('button', { name: 'Bold' }),
    ).toHaveAttribute('aria-pressed', 'true')
    drag({ x: 500, y: 300 }, { x: 560, y: 340 })

    expect(boardServer.live()).toMatchObject([
      { type: 'pen', data: { color: 'red', width: 6 } },
    ])
    expect(boardServer.live()[0].data).not.toHaveProperty('highlight')

    await userEvent.click(tool('Select'))
    expect(screen.queryByRole('group', { name: 'Pen' })).not.toBeInTheDocument()
  })

  it('draws black and medium before anything was chosen', async () => {
    await openBoard()

    key('p')
    drag({ x: 500, y: 300 }, { x: 560, y: 340 })

    expect(boardServer.live()).toMatchObject([
      { type: 'pen', data: { color: 'ink', width: 3 } },
    ])
  })

  it('draws see-through with the highlighter', async () => {
    await openBoard()

    await userEvent.click(tool('Pen'))
    await userEvent.click(screen.getByRole('button', { name: 'Orange' }))
    await userEvent.click(screen.getByRole('button', { name: 'Highlighter' }))
    drag({ x: 500, y: 300 }, { x: 560, y: 340 })

    const [stroke] = boardServer.live()
    expect(stroke).toMatchObject({
      type: 'pen',
      data: { color: 'orange', width: 16, highlight: true },
    })
    const path = document.querySelector(`[data-element="${stroke.id}"]`)
    expect(path).toHaveAttribute('stroke-opacity', '0.35')
  })

  it('draws strokes without the flag solid', async () => {
    await openBoard('owner', pen('old'), pen('marked', { highlight: true }))

    expect(document.querySelector('[data-element="old"]')).not.toHaveAttribute(
      'stroke-opacity',
    )
    expect(document.querySelector('[data-element="marked"]')).toHaveAttribute(
      'stroke-opacity',
      '0.35',
    )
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
    withoutSnapping()
    await openBoard('owner', note('a'))

    drag(CENTER, { x: CENTER.x + 100, y: CENTER.y + 30 })
    expect(stored('a')?.data).toMatchObject({ x: 100, y: 30 })

    await userEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(stored('a')?.data).toMatchObject({ x: 0, y: 0 })

    await userEvent.click(screen.getByRole('button', { name: 'Redo' }))
    expect(stored('a')?.data).toMatchObject({ x: 100, y: 30 })
  })

  it('resizes an element by a handle', async () => {
    withoutSnapping()
    await openBoard('owner', note('a'))

    click(CENTER.x, CENTER.y)
    // The handle at the bottom right corner of the frame around the note, pressed 3 px beside it:
    // the corner moves as far as the pointer, without jumping to it first.
    drag({ x: 565, y: 437 }, { x: 665, y: 487 })

    expect(stored('a')?.data).toMatchObject({ x: 0, y: 0, w: 200, h: 150 })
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

  it('selects several elements with Ctrl outside a Mac, and takes one out again', async () => {
    await openBoard('owner', note('a'), note('b', { x: 300 }))

    click(362, 384)
    click(662, 384, { ctrlKey: true })
    click(662, 384, { ctrlKey: true })
    key('Delete')
    expect(boardServer.live().map((element) => element.id)).toEqual(['b'])

    click(662, 384)
    pointer('pointerDown', 300, 300, { ctrlKey: true })
    pointer('pointerMove', 360, 370, { ctrlKey: true })
    pointer('pointerMove', 430, 450, { ctrlKey: true })
    pointer('pointerUp', 430, 450, { ctrlKey: true })
    key('Delete')
    expect(boardServer.live()).toHaveLength(0)
  })

  it('leaves the Windows key out of selecting', async () => {
    await openBoard('owner', note('a'), note('b', { x: 300 }))

    click(362, 384)
    click(662, 384, { metaKey: true })
    key('Delete')

    expect(boardServer.live().map((element) => element.id)).toEqual(['a'])
  })

  it('selects several elements with ⌘ on a Mac', async () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
    )
    await openBoard('owner', note('a'), note('b', { x: 300 }))

    click(362, 384)
    click(662, 384, { metaKey: true })
    key('Delete')

    expect(boardServer.live()).toHaveLength(0)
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
      'Default size',
      'React',
      'Comments',
      'Show to everyone',
      'Lock',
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
    // Start, end and line are reached with the keyboard, one after the other.
    within(bar()).getByRole('button', { name: 'Head at the start' }).focus()
    await userEvent.tab()
    expect(
      within(bar()).getByRole('button', { name: 'Head at the end' }),
    ).toHaveFocus()
    await userEvent.tab()
    expect(within(bar()).getByRole('button', { name: 'Line' })).toHaveFocus()

    await userEvent.click(within(bar()).getByRole('button', { name: 'Line' }))
    const popover = () => screen.getByRole('dialog', { name: 'Line' })
    const form = () => within(popover()).getByRole('group', { name: 'Form' })
    expect(
      within(form()).getByRole('button', { name: 'Straight' }),
    ).toHaveAttribute('aria-pressed', 'true')
    expect(
      within(form()).getByRole('button', { name: 'Elbow' }),
    ).toHaveAttribute('aria-pressed', 'false')

    await userEvent.click(within(form()).getByRole('button', { name: 'Elbow' }))
    expect((stored('l1') as LineElement).data.route).toBe('elbow')
    expect((stored('l2') as LineElement).data.route).toBe('elbow')
    expect(
      within(form()).getByRole('button', { name: 'Elbow' }),
    ).toHaveAttribute('aria-pressed', 'true')
    key('Escape')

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

  it('chooses the heads at both ends, the style and the width of selected lines in one step each', async () => {
    await openBoard(
      'owner',
      line('l1', { from: { x: 0, y: 0 }, to: { x: 200, y: 0 } }),
      line('l2', {
        from: { x: 0, y: 100 },
        to: { x: 200, y: 100 },
        startHead: true,
        startKind: 'diamond',
      }),
    )

    click(512, 334)
    click(512, 434, { shiftKey: true })
    const bar = () => screen.getByRole('toolbar', { name: 'Selection' })
    const lines = () =>
      ['l1', 'l2'].map((id) => (stored(id) as LineElement).data)

    await userEvent.click(
      within(bar()).getByRole('button', { name: 'Head at the start' }),
    )
    const heads = screen.getByRole('group', { name: 'Head at the start' })
    // The two start differently, so nothing is marked as chosen.
    for (const button of within(heads).getAllByRole('button')) {
      expect(button).toHaveAttribute('aria-pressed', 'false')
    }
    await userEvent.click(within(heads).getByRole('button', { name: 'Circle' }))
    expect(lines()).toMatchObject([
      { startHead: true, startKind: 'circle' },
      { startHead: true, startKind: 'circle' },
    ])
    expect(
      within(heads).getByRole('button', { name: 'Circle' }),
    ).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(
      within(bar()).getByRole('button', { name: 'Head at the start' }),
    )

    await userEvent.click(
      within(bar()).getByRole('button', { name: 'Head at the end' }),
    )
    await userEvent.click(
      within(screen.getByRole('group', { name: 'Head at the end' })).getByRole(
        'button',
        { name: 'None' },
      ),
    )
    expect(lines().map((data) => data.endHead)).toEqual([false, false])
    await userEvent.click(
      within(bar()).getByRole('button', { name: 'Head at the end' }),
    )

    await userEvent.click(within(bar()).getByRole('button', { name: 'Line' }))
    await userEvent.click(screen.getByRole('button', { name: 'Dotted' }))
    await userEvent.click(screen.getByRole('button', { name: 'Thick' }))
    expect(lines()).toMatchObject([
      { dash: 'dotted', width: 6 },
      { dash: 'dotted', width: 6 },
    ])
    await userEvent.click(within(bar()).getByRole('button', { name: 'Line' }))

    // Each choice is one step for both lines.
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(lines().map((data) => data.width)).toEqual([2, 2])
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(lines().map((data) => data.dash)).toEqual([undefined, undefined])
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(lines().map((data) => data.endHead)).toEqual([true, true])
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(lines()).toMatchObject([
      { startHead: false },
      { startHead: true, startKind: 'diamond' },
    ])

    // The next arrow takes the choices made last.
    key('Escape')
    key('a')
    drag({ x: 300, y: 600 }, { x: 500, y: 650 })
    const drawn = boardServer
      .live()
      .find(
        (element) => element.id !== 'l1' && element.id !== 'l2',
      ) as LineElement
    expect(drawn.data).toMatchObject({
      startHead: true,
      startKind: 'circle',
      endHead: false,
      dash: 'dotted',
      width: 6,
    })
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

  it('labels a line in place after a double click, Enter or "Edit label"', async () => {
    // Alone on the board, the middle of the line lies at the middle of the screen.
    await openBoard('owner', line('l', { to: { x: 200, y: 0 } }))

    fireEvent.doubleClick(canvas(), { clientX: CENTER.x, clientY: CENTER.y })
    const field = await screen.findByRole('textbox', { name: 'Label' })
    expect(field).toHaveValue('')
    await userEvent.type(field, 'yes{Shift>}{Enter}{/Shift}no{Enter}')
    expect(stored('l')?.data).toMatchObject({ label: 'yes\nno' })
    expect(
      screen.queryByRole('textbox', { name: 'Label' }),
    ).not.toBeInTheDocument()
    expect(
      document.querySelector('[data-element="l"] [data-label]')?.textContent,
    ).toBe('yesno')

    // Typing is one step.
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(stored('l')?.data).not.toHaveProperty('label')
    await userEvent.click(screen.getByRole('button', { name: 'Redo' }))

    key('Enter')
    const again = await screen.findByRole('textbox', { name: 'Label' })
    expect(again).toHaveValue('yes\nno')
    await userEvent.clear(again)
    await userEvent.type(again, '   ')
    await userEvent.keyboard('{Escape}')
    // A label of nothing is no label, and leaves no background behind.
    expect(stored('l')?.data).not.toHaveProperty('label')
    expect(document.querySelector('[data-label]')).toBeNull()

    click(CENTER.x, CENTER.y)
    await userEvent.click(screen.getByRole('button', { name: 'Edit label' }))
    expect(await screen.findByRole('textbox', { name: 'Label' })).toHaveFocus()
  })

  it('selects a line by its label', async () => {
    await openBoard(
      'owner',
      line('l', { to: { x: 200, y: 0 }, label: 'a long label' }),
    )

    // Above the stroke of the line, inside the label's background.
    click(CENTER.x, CENTER.y - 9)

    expect(
      screen.getByRole('toolbar', { name: 'Selection' }),
    ).toBeInTheDocument()
  })

  it('does not label a locked line', async () => {
    await openBoard('owner', line('l', { to: { x: 200, y: 0 }, locked: true }))

    fireEvent.doubleClick(canvas(), { clientX: CENTER.x, clientY: CENTER.y })

    expect(
      screen.queryByRole('textbox', { name: 'Label' }),
    ).not.toBeInTheDocument()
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
    ).toEqual([
      'Export as image',
      'Export as PDF…',
      'Export as Boardcraft file',
      'History',
      'Board settings',
    ])
    expect(within(menu).queryByRole('menuitemradio')).not.toBeInTheDocument()
  })
})

describe('the menu of the board', () => {
  it('leaves out the history where the board or the instance keeps none', async () => {
    server.on(
      'GET',
      '/api/boards/b-sprint',
      details({ role: 'owner', history: true, historyAvailable: false }),
    )
    await renderAppAt('/b/b-sprint')
    await screen.findByRole('application', { name: 'Board' })

    await userEvent.click(screen.getByRole('button', { name: /board menu/ }))

    const menu = await screen.findByRole('menu')
    expect(
      within(menu).queryByRole('menuitem', { name: 'History' }),
    ).not.toBeInTheDocument()
  })

  it('offers an editor renaming, the background, the timer, the export and the settings', async () => {
    await openBoard('editor', note('a'))

    await userEvent.click(screen.getByRole('button', { name: /board menu/ }))

    const menu = await screen.findByRole('menu')
    expect(
      within(menu)
        .getAllByRole('menuitem')
        .map((item) => item.textContent),
    ).toEqual([
      'Rename',
      'Timer',
      'Breakout rooms',
      'Export as image',
      'Export as PDF…',
      'Export as Boardcraft file',
      'History',
      'Board settings',
    ])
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

describe('the snapping button', () => {
  const snapping = () => screen.getByRole('button', { name: 'Snapping' })
  const magnet = () => snapping().querySelector('path')?.getAttribute('d')

  it('has both switches on at first, and turning one off is remembered and keeps the menu open', async () => {
    await openBoard('editor', note('a'))

    expect(magnet()).toBe(mdiMagnetOn)
    expect(snapping()).toHaveAccessibleDescription(
      'Snaps to the grid and to elements',
    )
    await userEvent.click(snapping())
    const menu = await screen.findByRole('menu')
    const grid = within(menu).getByRole('menuitemcheckbox', {
      name: 'Snap to grid',
    })
    const elements = within(menu).getByRole('menuitemcheckbox', {
      name: 'Snap to elements',
    })
    expect(grid).toBeChecked()
    expect(elements).toBeChecked()
    expect(grid).not.toHaveAccessibleDescription()

    await userEvent.click(grid)

    expect(screen.getByRole('menu')).toBe(menu)
    expect(grid).not.toBeChecked()
    expect(elements).toBeChecked()
    expect(localStorage.getItem(SNAP_GRID_KEY)).toBe('off')
    expect(localStorage.getItem(SNAP_ELEMENTS_KEY)).toBeNull()

    await userEvent.keyboard('{Escape}')
    expect(magnet()).toBe(mdiMagnetOn)
    expect(snapping()).toHaveAccessibleDescription('Snaps to elements only')
    drag(CENTER, { x: CENTER.x + 37, y: CENTER.y + 5 })
    expect(stored('a')?.data).toMatchObject({ x: 37, y: 5 })
  })

  it('no longer looks switched on when both switches are off', async () => {
    await openBoard('editor')

    await userEvent.click(snapping())
    await userEvent.click(
      await screen.findByRole('menuitemcheckbox', { name: 'Snap to grid' }),
    )
    await userEvent.click(
      screen.getByRole('menuitemcheckbox', { name: 'Snap to elements' }),
    )
    await userEvent.keyboard('{Escape}')

    expect(magnet()).toBe(mdiMagnet)
    expect(snapping()).toHaveAttribute('data-snapping', 'off')
    expect(snapping()).toHaveAccessibleDescription('Off')
    expect(localStorage.getItem(SNAP_ELEMENTS_KEY)).toBe('off')
  })

  it('reads the switches the device remembers', async () => {
    localStorage.setItem(SNAP_ELEMENTS_KEY, 'off')
    await openBoard('editor')

    await userEvent.click(snapping())

    expect(
      await screen.findByRole('menuitemcheckbox', { name: 'Snap to grid' }),
    ).toBeChecked()
    expect(
      screen.getByRole('menuitemcheckbox', { name: 'Snap to elements' }),
    ).not.toBeChecked()
  })

  it('says on a plain board that it shows no grid, and keeps the switch as it is', async () => {
    await openBoard('editor')
    act(() => boardServer.rename('Sprint planning', 'plain'))

    await userEvent.click(snapping())

    const grid = await screen.findByRole('menuitemcheckbox', {
      name: 'Snap to grid',
    })
    expect(grid).toBeChecked()
    expect(grid).toHaveAccessibleDescription('This board shows no grid.')
  })

  it('is not there for a viewer', async () => {
    await openBoard('viewer', note('a'))

    expect(
      screen.queryByRole('button', { name: 'Snapping' }),
    ).not.toBeInTheDocument()
  })

  it('works with the keyboard', async () => {
    await openBoard('editor')

    for (
      let tries = 0;
      tries < 10 && document.activeElement !== snapping();
      tries++
    ) {
      await userEvent.tab()
    }
    expect(snapping()).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    const grid = await screen.findByRole('menuitemcheckbox', {
      name: 'Snap to grid',
    })
    const elements = screen.getByRole('menuitemcheckbox', {
      name: 'Snap to elements',
    })
    await waitFor(() => expect(grid).toHaveFocus())

    await userEvent.keyboard(' ')
    expect(grid).not.toBeChecked()
    await userEvent.keyboard('{ArrowDown}')
    expect(elements).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    expect(elements).not.toBeChecked()
    expect(screen.getByRole('menu')).toBeInTheDocument()

    await userEvent.keyboard('{Escape}')
    await waitFor(() =>
      expect(screen.queryByRole('menu')).not.toBeInTheDocument(),
    )
    expect(snapping()).toHaveFocus()
  })
})

describe('the menu of the selection', () => {
  // Three notes in a row, a, b and c, with b in the middle of the window.
  const row = () => [
    note('a', { x: -200 }),
    note('b', { y: 40 }),
    note('c', { x: 200, y: 80 }),
  ]
  // The middles of a, b and c on the screen, for the row above: the board's box runs from -200, 0 to 300, 180.
  const A = { x: 312, y: 344 }
  const B = { x: 512, y: 384 }
  const C = { x: 712, y: 424 }

  function rightClick(x: number, y: number) {
    pointer('pointerDown', x, y, { button: 2 })
    fireEvent.contextMenu(canvas(), { clientX: x, clientY: y, button: 2 })
    pointer('pointerUp', x, y, { button: 2 })
  }

  const menu = () => screen.queryByRole('menu', { name: 'Selection' })
  const items = () =>
    within(menu()!)
      .getAllByRole('menuitem')
      .map((item) =>
        item.textContent?.replace(
          /(Ctrl\+Shift\+L|⇧⌘L|Ctrl\+D|⌘D|Ctrl\+Shift\+G|⇧⌘G|Ctrl\+G|⌘G|Del|⌫|⇧P)$/,
          '',
        ),
      )
  const enabled = (name: string) =>
    within(menu()!)
      .getByRole('menuitem', { name })
      .getAttribute('aria-disabled') !== 'true'
  /** The width of the frame around the selection, which tells what is selected. */
  const frame = () =>
    Number(
      document
        .querySelector('[data-slot="selection-frame"]')
        ?.getAttribute('width') ?? 0,
    )

  const EVERYTHING = [
    'Show to everyone',
    'Duplicate',
    'Bring to front',
    'Send to back',
    'Connect with arrows',
    'Align left',
    'Align horizontal centres',
    'Align right',
    'Align top',
    'Align vertical centres',
    'Align bottom',
    'Distribute horizontally',
    'Distribute vertically',
    'Rotate 90°',
    'Stack',
    'Group',
    'Lock',
    'Delete',
  ]

  it('offers everything for three selected elements, which stay selected', async () => {
    await openBoard('editor', ...row())
    key('a', { ctrlKey: true })
    expect(frame()).toBe(506)

    rightClick(A.x, A.y)

    expect(await screen.findByRole('menu', { name: 'Selection' })).toBeVisible()
    expect(items()).toEqual(EVERYTHING)
    expect(EVERYTHING.every(enabled)).toBe(true)
    expect(frame()).toBe(506)
  })

  it('offers the alignments for two elements, and the distributions only as unavailable', async () => {
    await openBoard('editor', ...row())
    click(A.x, A.y)
    click(B.x, B.y, { shiftKey: true })

    rightClick(B.x, B.y)

    await screen.findByRole('menu', { name: 'Selection' })
    expect(items()).toEqual(EVERYTHING)
    expect(enabled('Align vertical centres')).toBe(true)
    expect(enabled('Distribute horizontally')).toBe(false)
    expect(enabled('Distribute vertically')).toBe(false)
  })

  it('selects an element that was not selected alone, and offers no alignments for it', async () => {
    await openBoard('editor', ...row())
    click(A.x, A.y)
    click(B.x, B.y, { shiftKey: true })

    rightClick(C.x, C.y)

    await screen.findByRole('menu', { name: 'Selection' })
    expect(frame()).toBe(106)
    expect(items()).toEqual([
      'Show to everyone',
      'Duplicate',
      'Bring to front',
      'Send to back',
      'Rotate 90°',
      'Lock',
      'Delete',
    ])
  })

  it('leaves out an attached arrow when it counts the elements', async () => {
    await openBoard(
      'editor',
      shape('s', { x: -200 }),
      note('n', { x: 200 }),
      line('arrow', {
        from: { x: -100, y: 50, element: 's', side: 'right' },
        to: { x: 200, y: 50, element: 'n', side: 'left' },
      }),
    )
    key('a', { ctrlKey: true })

    rightClick(312, 384)

    await screen.findByRole('menu', { name: 'Selection' })
    expect(enabled('Align top')).toBe(true)
    expect(enabled('Distribute horizontally')).toBe(false)
  })

  it('opens on a Mac with Ctrl and a click, which selects nothing more', async () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
    )
    await openBoard('editor', ...row())
    click(A.x, A.y)
    click(B.x, B.y, { metaKey: true })
    const both = frame()

    pointer('pointerDown', C.x, C.y, { ctrlKey: true })
    fireEvent.contextMenu(canvas(), {
      clientX: C.x,
      clientY: C.y,
      button: 0,
      ctrlKey: true,
    })
    pointer('pointerUp', C.x, C.y, { ctrlKey: true })
    await screen.findByRole('menu', { name: 'Selection' })
    key('Escape')

    click(A.x, A.y)
    click(B.x, B.y, { metaKey: true })
    pointer('pointerDown', B.x, B.y, { ctrlKey: true })
    fireEvent.contextMenu(canvas(), {
      clientX: B.x,
      clientY: B.y,
      button: 0,
      ctrlKey: true,
    })
    pointer('pointerUp', B.x, B.y, { ctrlKey: true })

    await screen.findByRole('menu', { name: 'Selection' })
    expect(frame()).toBe(both)
  })

  it('clears the selection on the empty board and opens nothing', async () => {
    await openBoard('editor', ...row())
    key('a', { ctrlKey: true })

    const shown = fireEvent.contextMenu(canvas(), {
      clientX: 512,
      clientY: 700,
      button: 2,
    })

    expect(shown).toBe(false)
    expect(frame()).toBe(0)
    expect(menu()).not.toBeInTheDocument()
  })

  it('offers a viewer only to show an element to everyone (#242)', async () => {
    await openBoard('viewer', ...row())

    const shown = fireEvent.contextMenu(canvas(), {
      clientX: B.x,
      clientY: B.y,
      button: 2,
    })

    expect(shown).toBe(false)
    await screen.findByRole('menu', { name: 'Selection' })
    expect(items()).toEqual(['Show to everyone'])
  })

  it('is not there for a viewer on the empty board', async () => {
    await openBoard('viewer', ...row())

    fireEvent.contextMenu(canvas(), {
      clientX: B.x,
      clientY: B.y + 400,
      button: 2,
    })

    expect(menu()).not.toBeInTheDocument()
  })

  it('aligns from the menu, closes it and keeps the selection', async () => {
    await openBoard('editor', ...row())
    key('a', { ctrlKey: true })

    rightClick(B.x, B.y)
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'Align top' }),
    )

    await waitFor(() => expect(menu()).not.toBeInTheDocument())
    expect(['a', 'b', 'c'].map((id) => stored(id)?.data)).toMatchObject([
      { x: -200, y: 0 },
      { x: 0, y: 0 },
      { x: 200, y: 0 },
    ])
    expect(frame()).toBe(506)
    expect(canvas()).toHaveFocus()

    await userEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(stored('c')?.data).toMatchObject({ y: 80 })
  })

  it('opens with a long press, without moving what the finger holds', async () => {
    await openBoard('editor', ...row())

    pointer('pointerDown', B.x, B.y, { pointerType: 'touch' })
    pointer('pointerMove', B.x + 2, B.y + 1, { pointerType: 'touch' })
    expect(await screen.findByRole('menu', { name: 'Selection' })).toBeVisible()
    pointer('pointerMove', B.x + 30, B.y, { pointerType: 'touch' })
    pointer('pointerUp', B.x + 30, B.y, { pointerType: 'touch' })

    expect(frame()).toBe(106)
    expect(stored('b')?.data).toMatchObject({ x: 0, y: 40 })
    expect(menu()).toBeInTheDocument()
  })

  it('does not open when the finger moves before the time is up', async () => {
    withoutSnapping()
    await openBoard('editor', ...row())

    pointer('pointerDown', B.x, B.y, { pointerType: 'touch' })
    pointer('pointerMove', B.x + 30, B.y, { pointerType: 'touch' })
    await new Promise((resolve) => setTimeout(resolve, 600))
    pointer('pointerUp', B.x + 30, B.y, { pointerType: 'touch' })

    expect(menu()).not.toBeInTheDocument()
    expect(stored('b')?.data).toMatchObject({ x: 30, y: 40 })
  })

  it('opens with Shift+F10 at the selection, and works with the keys', async () => {
    await openBoard('editor', ...row())
    canvas().focus()
    key('a', { ctrlKey: true })

    await userEvent.keyboard('{Shift>}{F10}{/Shift}')

    const opened = await screen.findByRole('menu', { name: 'Selection' })
    const anchor = document.querySelector<HTMLElement>(
      '[data-slot="selection-menu-anchor"]',
    )!
    expect([anchor.style.left, anchor.style.top]).toEqual(['512px', '384px'])
    await waitFor(() =>
      expect(
        within(opened).getByRole('menuitem', { name: /^Show to everyone/ }),
      ).toHaveFocus(),
    )
    await userEvent.keyboard(
      '{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}',
    )
    expect(screen.getByRole('menuitem', { name: 'Align left' })).toHaveFocus()
    await userEvent.keyboard('{Enter}')

    await waitFor(() => expect(menu()).not.toBeInTheDocument())
    expect(stored('b')?.data).toMatchObject({ x: -200, y: 40 })
    expect(canvas()).toHaveFocus()

    key('ContextMenu')
    await screen.findByRole('menu', { name: 'Selection' })
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(menu()).not.toBeInTheDocument())
    expect(canvas()).toHaveFocus()
  })

  it('does not open from the keys without a selection', async () => {
    await openBoard('editor', ...row())
    canvas().focus()

    await userEvent.keyboard('{Shift>}{F10}{/Shift}')

    expect(menu()).not.toBeInTheDocument()
  })
})

describe('the keys and the screen reader', () => {
  // Three notes in reading order, a, b and c, with b in the middle of the window.
  const row = () => [
    note('a', { x: -200, text: 'Plan' }),
    note('b', { y: 40, text: 'Build' }),
    note('c', { x: 200, y: 80, text: 'Ship' }),
  ]
  // The middle of a on the screen: the board's box runs from -200, 0 to 300, 180.
  const A = { x: 312, y: 344 }

  const said = () =>
    document.querySelector<HTMLElement>('[data-slot="board-announcer"]')!
  const ring = () =>
    document.querySelector<SVGGElement>('[data-slot="keyboard-focus"]')
  const ringed = () => ring()?.getAttribute('data-focus-of') ?? null
  /** The left edge of the frame around the selection, which tells what is selected. */
  const framed = () =>
    document
      .querySelector('[data-slot="selection-frame"]')
      ?.getAttribute('x') ?? null
  /** Whether the board lets Tab do what it does elsewhere. */
  const tab = (more: object = {}) =>
    fireEvent.keyDown(canvas(), { key: 'Tab', ...more })

  it('goes from element to element with Tab, and Space selects', async () => {
    await openBoard('editor', ...row())
    act(() => canvas().focus())

    expect(tab()).toBe(false)
    expect(ringed()).toBe('a')
    expect(said()).toHaveTextContent('Yellow sticky note “Plan”, 1 of 3')
    expect(framed()).toBeNull()

    key(' ')
    expect(framed()).toBe('259')
    expect(said()).toHaveTextContent(/^Selected$/)

    tab()
    tab()
    expect(ringed()).toBe('c')
    expect(said()).toHaveTextContent(/^Yellow sticky note “Ship”, 3 of 3$/)
    key(' ')
    expect(said()).toHaveTextContent('Selected, 2 elements in all')

    expect(tab({ shiftKey: true })).toBe(false)
    expect(ringed()).toBe('b')
    tab({ shiftKey: true })
    expect(said()).toHaveTextContent(
      'Yellow sticky note “Plan”, 1 of 3, selected',
    )
    key(' ')
    expect(said()).toHaveTextContent('Not selected, 1 element remains selected')
    expect(framed()).toBe('659')
  })

  it('lets Tab go on past the last element, and Shift+Tab before the first', async () => {
    await openBoard('editor', ...row())
    act(() => canvas().focus())

    tab()
    expect(tab({ shiftKey: true })).toBe(false)
    expect(ringed()).toBeNull()
    expect(tab({ shiftKey: true })).toBe(true)

    tab()
    tab()
    tab()
    expect(ringed()).toBe('c')
    expect(tab()).toBe(true)
    expect(ringed()).toBeNull()
  })

  it('edits the text of the element reached with Tab while nothing else is selected', async () => {
    await openBoard('editor', ...row())
    act(() => canvas().focus())
    tab()
    tab()

    key('Enter')

    expect(await screen.findByRole('textbox', { name: 'Text' })).toHaveValue(
      'Build',
    )
  })

  it('shows the ring while the board has the focus, and the pointer takes over', async () => {
    await openBoard('editor', ...row())
    act(() => canvas().focus())
    tab()
    expect(ringed()).toBe('a')
    expect(
      [...ring()!.querySelectorAll('rect')].map((rect) =>
        rect.getAttribute('stroke'),
      ),
    ).toEqual(['#ffffff', '#111827'])

    act(() => canvas().blur())
    expect(ringed()).toBeNull()
    act(() => canvas().focus())
    expect(ringed()).toBe('a')

    click(900, 700)
    expect(ringed()).toBeNull()
    tab()
    expect(ringed()).toBe('a')
    key('Escape')
    expect(ringed()).toBeNull()
  })

  it('brings an element reached with Tab into view', async () => {
    withoutSnapping()
    await openBoard('editor', note('a'), note('b', { x: 600 }))
    key('h')
    drag(CENTER, { x: CENTER.x + 400, y: CENTER.y })
    key('Escape')
    act(() => canvas().focus())

    tab()
    tab()

    const frame = ring()!.querySelector('rect')!
    const middle = (start: string, size: string) =>
      Number(frame.getAttribute(start)) + Number(frame.getAttribute(size)) / 2
    expect(middle('x', 'width')).toBe(CENTER.x)
    expect(middle('y', 'height')).toBe(CENTER.y)
  })

  it('reads everything on the board as a list in reading order', async () => {
    await openBoard(
      'viewer',
      note('b', { y: 300, color: 'green', text: 'Build' }),
      line('l', {
        from: { x: 50, y: 100, element: 'a', side: 'bottom' },
        to: { x: 50, y: 300, element: 'b', side: 'top' },
      }),
      note('a', { text: 'Plan' }),
    )

    const content = screen.getByRole('region', { name: 'Content of the board' })
    expect(
      within(content)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual([
      'Yellow sticky note “Plan”',
      'Arrow from Yellow sticky note “Plan” to Green sticky note “Build”',
      'Green sticky note “Build”',
    ])
  })

  it('says when nothing is on the board, and reads what comes', async () => {
    await openBoard('editor')
    const content = screen.getByRole('region', { name: 'Content of the board' })
    expect(content).toHaveTextContent('Nothing is on this board yet.')

    key('n')
    click(CENTER.x, CENTER.y)
    await userEvent.keyboard('Idea{Escape}')

    expect(within(content).getByRole('listitem')).toHaveTextContent(
      'Yellow sticky note “Idea”',
    )
  })

  it('says what is selected once a gesture is over, and what the menu did', async () => {
    withoutSnapping()
    await openBoard('editor', ...row())

    click(A.x, A.y)
    expect(said()).toHaveTextContent('Yellow sticky note “Plan”, selected')

    // A frame drawn around a and b says nothing until it is let go.
    pointer('pointerDown', 200, 200)
    pointer('pointerMove', 400, 300)
    pointer('pointerMove', 620, 450)
    expect(said()).toHaveTextContent('Yellow sticky note “Plan”, selected')
    pointer('pointerUp', 620, 450)
    expect(said()).toHaveTextContent('2 elements selected')

    key('Escape')
    expect(said()).toHaveTextContent('Nothing selected')

    act(() => canvas().focus())
    key('a', { ctrlKey: true })
    expect(said()).toHaveTextContent('3 elements selected')
    await userEvent.keyboard('{Shift>}{F10}{/Shift}')
    await screen.findByRole('menu', { name: 'Selection' })
    await userEvent.keyboard(
      '{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{Enter}',
    )
    await waitFor(() => expect(said()).toHaveTextContent('Aligned left'))

    key('Delete')
    expect(said()).toHaveTextContent('Deleted 3 elements')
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

  it('can be followed: the view moves with theirs until the person moves it or stops', async () => {
    await openBoard('viewer', note('a'))
    const grace = joins('grace', 'Grace Hopper')
    const mine = boardServer.sockets[0]
    const graceId = grace.person!.id

    act(() => {
      grace.send(
        JSON.stringify({ type: 'view', x: 2000, y: 1000, w: 512, h: 384 }),
      )
    })
    await userEvent.click(
      screen.getByRole('button', { name: 'Follow Grace Hopper' }),
    )

    expect(mine.sentOf('follow')).toEqual([
      { type: 'follow', id: graceId, on: true },
    ])
    expect(
      screen.getByRole('button', { name: 'Follow Grace Hopper' }),
    ).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText('Following Grace Hopper')).toBeInTheDocument()
    // Twice the zoom: Grace sees a quarter of what fits here. The view goes out throttled.
    await waitFor(() =>
      expect(mine.sentOf('view').at(-1)).toMatchObject({
        x: 2000,
        y: 1000,
        w: 512,
        h: 384,
      }),
    )

    await userEvent.click(screen.getByRole('button', { name: 'Stop' }))
    expect(screen.queryByText('Following Grace Hopper')).toBeNull()
    expect(mine.sentOf('follow').at(-1)).toEqual({
      type: 'follow',
      id: graceId,
      on: false,
    })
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

  it('let a pointer glide to where it was seen last, instead of jumping there', async () => {
    await openBoard('owner', note('a'))
    const grace = joins('grace', 'Grace Hopper')
    act(() => grace.send(JSON.stringify({ type: 'cursor', x: 50, y: 50 })))
    const pointerOfGrace = document.querySelector('[data-slot="remote-cursor"]')
    expect(pointerOfGrace).toHaveStyle({
      transform: `translate(${CENTER.x}px, ${CENTER.y}px)`,
    })

    // A finger put down elsewhere: the pointer is not there at once, but soon.
    act(() => grace.send(JSON.stringify({ type: 'cursor', x: 450, y: 50 })))
    expect(pointerOfGrace).toHaveStyle({
      transform: `translate(${CENTER.x}px, ${CENTER.y}px)`,
    })
    // The glide runs on animation frames, which a busy test runner hands out
    // slowly: give it more than the default second.
    await waitFor(
      () =>
        expect(pointerOfGrace).toHaveStyle({
          transform: `translate(${CENTER.x + 400}px, ${CENTER.y}px)`,
        }),
      { timeout: 3000 },
    )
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
    withoutSnapping()
    await openBoard('owner', note('a'))

    act(() => boardServer.cut())
    const status = () =>
      document.querySelector<HTMLElement>('[data-slot="connection-status"]')!
    expect(status()).toHaveRole('status')
    expect(status()).toHaveTextContent('Reconnecting…')
    drag(CENTER, { x: CENTER.x + 100, y: CENTER.y })

    await waitFor(() => expect(status()).toBeEmptyDOMElement(), {
      timeout: 3_000,
    })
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
    // What is left for the selected note is to react to it, comment on it and show it to everyone.
    expect(
      within(screen.getByRole('toolbar', { name: 'Selection' }))
        .getAllByRole('button')
        .map((button) => button.getAttribute('aria-label')),
    ).toEqual(['React', 'Comments', 'Show to everyone'])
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

  it('are given with any emoji from the picker, after the quick ones in the order given', async () => {
    forgetEmojiIndex()
    server.on('GET', `${EMOJI_BASE}index.json`, {
      groups: ['Smileys & Emotion', 'Travel & Places'],
      emoji: [
        ['👍', 'thumbs up', ['yes'], ['+1'], 0],
        ['🚀', 'rocket', ['space'], ['rocket'], 1],
        ['🌮', 'taco', ['food'], ['taco'], 0],
      ],
    })
    await openBoard('owner', note('a'))
    act(() =>
      boardServer.react('a', '🌮', { accountId: 'grace', name: 'Grace' }),
    )
    click(CENTER.x, CENTER.y)
    await react('More emoji…')
    const picker = await screen.findByRole('dialog', {
      name: 'React with an emoji',
    })
    await userEvent.click(
      await within(picker).findByRole('option', { name: 'Rocket' }),
    )
    expect(
      screen.queryByRole('dialog', { name: 'React with an emoji' }),
    ).not.toBeInTheDocument()
    expect(chip(/^🚀: 1, You$/)).toHaveAttribute('aria-pressed', 'true')

    // A picked 👍 is the quick 👍.
    await react('More emoji…')
    await userEvent.click(
      await within(
        await screen.findByRole('dialog', { name: 'React with an emoji' }),
      ).findByRole('option', { name: 'Thumbs up' }),
    )
    expect(
      [...document.querySelectorAll('[data-slot="reaction"]')].map((button) =>
        button.getAttribute('data-emoji'),
      ),
    ).toEqual(['thumbs-up', '🌮', '🚀'])
    expect(boardServer.reactionsOf(['a']).map((r) => r.emoji)).toContain(
      'thumbs-up',
    )
  })

  it('hold at most twenty different emoji on a note', async () => {
    await openBoard('owner', note('a'))
    const many = [...'😀😃😄😁😆😅🤣😂🙂🙃😉😊😇🥰😍🤩😘😗😚😙']
    expect(many).toHaveLength(20)
    act(() => {
      for (const emoji of many) {
        boardServer.react('a', emoji, { accountId: 'grace', name: 'Grace' })
      }
    })
    click(CENTER.x, CENTER.y)
    await react('Thumbs up')
    expect(
      document.querySelector('[data-emoji="thumbs-up"]'),
    ).not.toBeInTheDocument()
    expect(
      await screen.findByText(/already has 20 different reactions/),
    ).toBeInTheDocument()
    // Joining one of them still works.
    await userEvent.click(chip(/^😀: 1/))
    expect(chip(/^😀: 2, You, Grace$/)).toBeInTheDocument()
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

describe('parking lots', () => {
  const bar = () => screen.getByRole('toolbar', { name: 'Selection' })
  const lot = (id: string) =>
    document.querySelector(`[data-parking-of="${id}"]`) as HTMLElement
  const GRACE = { accountId: 'grace', name: 'Grace' }

  it('are placed with their tool, labelled "Done" and show the count', async () => {
    withoutSnapping()
    await openBoard('owner')
    await userEvent.click(tool('Parking lot'))
    click(CENTER.x, CENTER.y)
    const placed = boardServer.live().find((e) => e.type === 'parking')!
    expect(placed.data).toMatchObject({
      x: -160,
      y: -100,
      w: 320,
      h: 200,
      label: 'Done',
      color: 'green',
    })
    expect(
      document.querySelector(`[data-element="${placed.id}"] text`),
    ).toHaveTextContent('Done')
    expect(within(lot(placed.id)).getByText('0 of 1 done')).toBeVisible()
    expect(
      within(lot(placed.id)).getByRole('button', { name: 'Park me' }),
    ).toBeInTheDocument()
    expect(tool('Select')).toHaveAttribute('aria-pressed', 'true')
  })

  it('park and unpark the person with the button, the own cursor and the keyboard', async () => {
    await openBoard('owner', parking('p'))
    act(() => boardServer.park('p', GRACE))
    // Grace is not on the board: she does not count.
    expect(within(lot('p')).getByText('0 of 1 done')).toBeInTheDocument()

    await userEvent.click(
      within(lot('p')).getByRole('button', { name: 'Park me' }),
    )
    expect(boardServer.parkings.get('p')!.map((p) => p.name)).toEqual([
      'Grace',
      'Ada Lovelace',
    ])
    expect(within(lot('p')).getByText('1 of 1 done')).toBeInTheDocument()
    const own = within(lot('p')).getByRole('button', {
      name: 'You, parked: unpark',
    })
    // Grace is away: faded, and not counted.
    expect(
      lot('p').querySelector('[data-person="Grace"][data-away]'),
    ).toBeInTheDocument()

    await userEvent.click(own)
    expect(boardServer.parkings.get('p')).toEqual([GRACE])
    const button = within(lot('p')).getByRole('button', { name: 'Park me' })
    button.focus()
    await userEvent.keyboard('{Enter}')
    expect(
      within(lot('p')).getByRole('button', { name: 'Unpark me' }),
    ).toHaveAttribute('aria-pressed', 'true')
    // Parking is no step in the history.
    expect(screen.getByRole('button', { name: 'Undo' })).toBeDisabled()
    expect(boardServer.last.sentOf('put')).toHaveLength(0)
  })

  it('can be used by a viewer, who is not offered to empty them', async () => {
    await openBoard('viewer', parking('p'))
    await userEvent.click(
      within(lot('p')).getByRole('button', { name: 'Park me' }),
    )
    expect(boardServer.parkings.get('p')).toHaveLength(1)
    click(CENTER.x, CENTER.y)
    expect(
      screen.queryByRole('button', { name: 'Unpark all' }),
    ).not.toBeInTheDocument()
  })

  it('are emptied by the owner from the selection', async () => {
    await openBoard('owner', parking('p'))
    click(CENTER.x, CENTER.y)
    expect(
      within(bar()).getByRole('button', { name: 'Unpark all' }),
    ).toBeDisabled()
    act(() => boardServer.park('p', GRACE))
    await userEvent.click(
      within(bar()).getByRole('button', { name: 'Unpark all' }),
    )
    expect(boardServer.parkings.get('p') ?? []).toEqual([])
    expect(lot('p').querySelector('[data-slot="parked"]')).toBeNull()
  })

  it('show "+K" for those who do not fit, with their names', async () => {
    await openBoard('owner', parking('p', { w: 160, h: 96 }))
    act(() => {
      for (const name of ['Grace', 'Linus', 'Barbara', 'Alan']) {
        boardServer.park('p', { accountId: name.toLowerCase(), name })
      }
    })
    const more = within(lot('p')).getByRole('button', { name: /more:/ })
    fireEvent.pointerEnter(more, { pointerType: 'mouse' })
    expect(screen.getByRole('tooltip')).toHaveTextContent('Alan')
  })

  it('get a new label typed in place', async () => {
    await openBoard('owner', parking('p'))
    fireEvent.doubleClick(canvas(), { clientX: CENTER.x, clientY: CENTER.y })
    const field = screen.getByRole('textbox', { name: 'Label' })
    await userEvent.clear(field)
    await userEvent.type(field, 'Task 2 done{Enter}')
    expect(stored('p')!.data).toMatchObject({ label: 'Task 2 done' })
  })
})

describe('colours of shapes', () => {
  const rectOf = (id: string) =>
    document.querySelector(`[data-element="${id}"] rect`)!
  const textOf = (id: string) =>
    document.querySelector(`[data-element="${id}"] text`)!
  const bar = () => screen.getByRole('toolbar', { name: 'Selection' })
  const palette = () =>
    screen.getByRole('dialog', { name: 'Colour of the shape' })
  const field = (name: string) => within(palette()).getByRole('radio', { name })
  const slider = () =>
    within(palette()).getByRole('slider', { name: 'Opacity' })

  async function openPalette() {
    await userEvent.click(within(bar()).getByRole('button', { name: 'Colour' }))
    return palette()
  }

  it('draws the background at its opacity and the outline opaque', async () => {
    await openBoard(
      'owner',
      shape('a', { color: 'blue', fill: true, fillOpacity: 40 }),
      shape('b', { x: 200, color: 'blue', fill: true, fillOpacity: undefined }),
      shape('c', { x: 400, color: 'blue', fill: false }),
    )

    expect(rectOf('a')).toHaveAttribute('fill', '#60a5fa')
    expect(rectOf('a')).toHaveAttribute('fill-opacity', '0.4')
    expect(rectOf('a')).toHaveAttribute('stroke', '#2563eb')
    expect(rectOf('a')).not.toHaveAttribute('stroke-opacity')
    // Stored before shapes had an opacity: the pale step, the old outline.
    expect(rectOf('b')).toHaveAttribute('fill-opacity', '0.2')
    expect(rectOf('b')).toHaveAttribute('stroke', '#2563eb')
    expect(rectOf('c')).toHaveAttribute('fill', 'none')
  })

  it('writes white on a dark background, also while typing', async () => {
    await openBoard(
      'owner',
      shape('a', { color: 'ink', fill: true, fillOpacity: 100, text: 'Dark' }),
    )
    expect(textOf('a')).toHaveAttribute('fill', '#ffffff')

    click(CENTER.x, CENTER.y)
    key('Enter')
    const field = await screen.findByRole('textbox')
    expect(field).toHaveStyle({ color: 'rgb(255, 255, 255)' })
  })

  it('offers a palette with no fill and fifteen colours instead of a fill button', async () => {
    await openBoard(
      'owner',
      shape('a', { color: 'blue', fill: true, fillOpacity: 60 }),
    )
    click(CENTER.x, CENTER.y)

    expect(
      within(bar()).queryByRole('button', { name: 'Filled' }),
    ).not.toBeInTheDocument()
    await openPalette()
    const names = within(palette())
      .getAllByRole('radio')
      .map((radio) => radio.getAttribute('aria-label'))
    expect(names).toEqual([
      'No fill',
      'White',
      'Grey',
      'Black',
      'Red',
      'Orange',
      'Yellow',
      'Brown',
      'Lime',
      'Green',
      'Teal',
      'Cyan',
      'Blue',
      'Purple',
      'Magenta',
      'Pink',
    ])
    expect(field('Blue')).toHaveAttribute('aria-checked', 'true')
    expect(slider()).toHaveAttribute('aria-valuenow', '60')
    expect(slider()).toHaveAttribute('aria-valuetext', '60 %')
    expect(within(palette()).getByText('60 %')).toBeInTheDocument()

    // A colour fills the shape and the palette stays open.
    await userEvent.click(field('Orange'))
    expect(stored('a')?.data).toMatchObject({
      color: 'orange',
      fill: true,
      fillOpacity: 60,
    })
    expect(field('Orange')).toHaveAttribute('aria-checked', 'true')

    // No fill marks itself and leaves nothing for the slider to do.
    await userEvent.click(field('No fill'))
    expect(stored('a')?.data).toMatchObject({ fill: false, fillOpacity: 60 })
    expect(field('No fill')).toHaveAttribute('aria-checked', 'true')
    expect(slider()).toHaveAttribute('data-disabled')

    // Pressing the chosen field again keeps it chosen.
    await userEvent.click(field('No fill'))
    expect(field('No fill')).toHaveAttribute('aria-checked', 'true')
  })

  it('fills a new shape at full opacity', async () => {
    await openBoard('owner')

    key('s')
    drag({ x: 400, y: 300 }, { x: 600, y: 420 })
    await openPalette()
    await userEvent.click(field('Green'))

    const drawn = boardServer.live()[0]
    expect(drawn.data).toMatchObject({
      color: 'green',
      fill: true,
      fillOpacity: 100,
    })
  })

  it('sets the opacity of shapes with different ones, one step per key', async () => {
    // The shapes lie side by side: a from (362, 334), b from (562, 334).
    await openBoard(
      'owner',
      shape('a', { color: 'red', fill: true, fillOpacity: 40 }),
      shape('b', { x: 200, color: 'red', fill: true, fillOpacity: 80 }),
    )
    click(412, 384)
    click(612, 384, { shiftKey: true })
    await openPalette()

    expect(slider()).toHaveAttribute('aria-valuenow', '80')
    fireEvent.keyDown(slider(), { key: 'ArrowLeft' })
    await waitFor(() =>
      expect(stored('a')?.data).toMatchObject({ fillOpacity: 60 }),
    )
    expect(stored('b')?.data).toMatchObject({ fillOpacity: 60 })
    fireEvent.keyDown(slider(), { key: 'ArrowLeft' })
    await waitFor(() =>
      expect(stored('a')?.data).toMatchObject({ fillOpacity: 40 }),
    )

    // The arrow keys belong to the slider: the shapes stay where they are.
    expect(stored('a')?.data).toMatchObject({ x: 0, y: 0 })
    expect(stored('b')?.data).toMatchObject({ x: 200, y: 0 })

    const undo = screen.getByRole('button', { name: 'Undo' })
    await userEvent.click(undo)
    expect(stored('a')?.data).toMatchObject({ fillOpacity: 60 })
    await userEvent.click(undo)
    expect(stored('a')?.data).toMatchObject({ fillOpacity: 40 })
    expect(stored('b')?.data).toMatchObject({ fillOpacity: 80 })
  })

  it('keeps a drag of the slider in one step', async () => {
    await openBoard(
      'owner',
      shape('a', { color: 'blue', fill: true, fillOpacity: 100 }),
    )
    click(CENTER.x, CENTER.y)
    await openPalette()
    const track = palette().querySelector<HTMLElement>('[data-slot="slider"]')!
    track.getBoundingClientRect = () =>
      ({
        left: 0,
        right: 100,
        top: 0,
        bottom: 20,
        width: 100,
        height: 20,
        x: 0,
        y: 0,
      }) as DOMRect
    const captured = vi
      .spyOn(Element.prototype, 'hasPointerCapture')
      .mockReturnValue(true)
    const capture = vi
      .spyOn(Element.prototype, 'setPointerCapture')
      .mockImplementation(() => {})
    const release = vi
      .spyOn(Element.prototype, 'releasePointerCapture')
      .mockImplementation(() => {})

    fireEvent.pointerDown(track, { pointerId: 7, button: 0, clientX: 100 })
    fireEvent.pointerMove(track, { pointerId: 7, clientX: 52 })
    fireEvent.pointerMove(track, { pointerId: 7, clientX: 0 })
    fireEvent.pointerUp(track, { pointerId: 7, clientX: 0 })
    captured.mockRestore()
    capture.mockRestore()
    release.mockRestore()

    expect(stored('a')?.data).toMatchObject({ fillOpacity: 20 })
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(stored('a')?.data).toMatchObject({ fillOpacity: 100 })
  })

  it('can be opened, used and closed with the keyboard alone', async () => {
    await openBoard(
      'owner',
      shape('a', { color: 'blue', fill: true, fillOpacity: 60 }),
    )
    click(CENTER.x, CENTER.y)
    const colour = within(bar()).getByRole('button', { name: 'Colour' })
    colour.focus()

    await userEvent.keyboard('{Enter}')
    expect(field('Blue')).toHaveFocus()
    // As in any group of radio buttons, the arrow keys choose as they go, also
    // when the key is let go before the focus has moved.
    await userEvent.keyboard('{ArrowRight}')
    await waitFor(() => expect(field('Purple')).toHaveFocus())
    expect(field('Purple')).toBeChecked()
    expect(stored('a')?.data).toMatchObject({ color: 'purple', fill: true })
    await userEvent.keyboard('{ArrowRight>}')
    await waitFor(() => expect(field('Magenta')).toHaveFocus())
    await userEvent.keyboard('{/ArrowRight}')
    expect(stored('a')?.data).toMatchObject({ color: 'magenta', fill: true })
    expect(stored('a')?.data).toMatchObject({ x: 0, y: 0 })
    await userEvent.tab()
    expect(slider()).toHaveFocus()
    await userEvent.keyboard('{ArrowRight}')
    await waitFor(() =>
      expect(stored('a')?.data).toMatchObject({ fillOpacity: 80 }),
    )
    await userEvent.keyboard('{Escape}')
    expect(
      screen.queryByRole('dialog', { name: 'Colour of the shape' }),
    ).not.toBeInTheDocument()
    expect(colour).toHaveFocus()
    expect(stored('a')).toBeDefined()
  })

  it('keeps the seven colours for shapes together with other elements', async () => {
    await openBoard(
      'owner',
      shape('a', { color: 'blue', fill: true, fillOpacity: 40 }),
      line('l', { from: { x: 0, y: 200 }, to: { x: 100, y: 200 } }),
    )
    // Everything spans 100 by 200 around the middle: board (x, y) lies at (462 + x, 284 + y).
    click(512, 334)
    click(512, 484, { shiftKey: true })

    await userEvent.click(within(bar()).getByRole('button', { name: 'Colour' }))
    const items = screen
      .getAllByRole('menuitem')
      .map((item) => item.textContent)
    expect(items).toEqual([
      'Black',
      'Grey',
      'Red',
      'Orange',
      'Green',
      'Blue',
      'Purple',
    ])
    await userEvent.click(screen.getByRole('menuitem', { name: 'Red' }))
    expect(stored('a')?.data).toMatchObject({
      color: 'red',
      fill: true,
      fillOpacity: 40,
    })
    expect(stored('l')?.data).toMatchObject({ color: 'red' })
  })
})

describe('snapping', () => {
  const guides = () => document.querySelectorAll('[data-slot="snap-guide"]')

  /** A drag that holds Alt, or not, on every move. */
  function dragWith(
    from: { x: number; y: number },
    to: { x: number; y: number },
    more: object = {},
  ) {
    pointer('pointerDown', from.x, from.y, more)
    pointer('pointerMove', (from.x + to.x) / 2, (from.y + to.y) / 2, more)
    pointer('pointerMove', to.x, to.y, more)
    pointer('pointerUp', to.x, to.y, more)
  }

  it('puts a note dragged near a grid crossing onto it, as one step', async () => {
    await openBoard('owner', note('a'))

    drag(CENTER, { x: CENTER.x + 58, y: CENTER.y + 29 })
    expect(stored('a')?.data).toMatchObject({ x: 48, y: 24 })

    await userEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(stored('a')?.data).toMatchObject({ x: 0, y: 0 })
  })

  it('leaves the grid out on a plain board', async () => {
    boardServer.background = 'plain'
    await openBoard('owner', note('a'))
    drag(CENTER, { x: CENTER.x + 58, y: CENTER.y + 29 })
    expect(stored('a')?.data).toMatchObject({ x: 58, y: 29 })
  })

  it('leaves the grid out when "Snap to grid" is off', async () => {
    localStorage.setItem(SNAP_GRID_KEY, 'off')
    await openBoard('owner', note('a'))
    drag(CENTER, { x: CENTER.x + 58, y: CENTER.y + 29 })
    expect(stored('a')?.data).toMatchObject({ x: 58, y: 29 })
  })

  it('leaves everything out while Alt is held', async () => {
    await openBoard('owner', note('a'), note('b', { x: 300 }))
    // a lies from (312, 334), b from (612, 334).
    dragWith({ x: 662, y: 384 }, { x: 672, y: 389 }, { altKey: true })
    expect(stored('b')?.data).toMatchObject({ x: 310, y: 5 })
    expect(guides()).toHaveLength(0)
  })

  it('lines a note up with the top edge of another and shows a guide while dragging', async () => {
    localStorage.setItem(SNAP_GRID_KEY, 'off')
    await openBoard('owner', note('a'), note('b', { x: 300 }))

    pointer('pointerDown', 662, 384)
    pointer('pointerMove', 667, 386)
    pointer('pointerMove', 672, 389)
    expect(guides()).toHaveLength(1)
    pointer('pointerUp', 672, 389)

    expect(stored('b')?.data).toMatchObject({ x: 310, y: 0 })
    expect(guides()).toHaveLength(0)
  })

  it('moves several elements as one box that snaps', async () => {
    await openBoard(
      'owner',
      note('a'),
      note('b', { x: 150, y: 10 }),
      shape('c', { x: 40, y: 150 }),
    )
    key('a', { ctrlKey: true })
    // Everything spans 250 by 250: board (x, y) lies at (387 + x, 259 + y).
    drag({ x: 437, y: 309 }, { x: 447, y: 314 })

    expect(stored('a')?.data).toMatchObject({ x: 0, y: 0 })
    expect(stored('b')?.data).toMatchObject({ x: 150, y: 10 })
    expect(stored('c')?.data).toMatchObject({ x: 40, y: 150 })

    drag({ x: 437, y: 309 }, { x: 457, y: 329 })
    expect(stored('a')?.data).toMatchObject({ x: 24, y: 24 })
    expect(stored('b')?.data).toMatchObject({ x: 174, y: 34 })
    expect(stored('c')?.data).toMatchObject({ x: 64, y: 174 })
  })

  it('puts the dragged edge of a resize on the grid and keeps the other edge', async () => {
    await openBoard('owner', note('a'))
    click(CENTER.x, CENTER.y)

    // The right handle sits on the frame, 3 pixels right of the edge at board x 100.
    drag({ x: 565, y: 384 }, { x: 575, y: 390 })

    expect(stored('a')?.data).toMatchObject({ x: 0, y: 0, w: 120, h: 100 })
  })

  it('lines the bottom edge of a resize up with a neighbour', async () => {
    await openBoard('owner', note('a'), note('b', { x: 300, h: 160 }))
    // Everything spans 400 by 160: board (x, y) lies at (312 + x, 304 + y).
    click(362, 354)

    pointer('pointerDown', 362, 407)
    pointer('pointerMove', 362, 440)
    pointer('pointerMove', 362, 459)
    expect(guides()).toHaveLength(1)
    pointer('pointerUp', 362, 459)

    expect(stored('a')?.data).toMatchObject({ x: 0, y: 0, w: 100, h: 160 })
  })

  it('snaps only the width of a text', async () => {
    await openBoard('owner', text('t', { w: 200 }))
    click(CENTER.x, CENTER.y)
    const before = stored('t')!.data

    // The right handle of the text, which spans board x 0 to 200 from screen x 412.
    drag({ x: 615, y: CENTER.y }, { x: 625, y: CENTER.y + 9 })

    expect(stored('t')?.data).toMatchObject({ x: 0, w: 216 })
    expect(stored('t')?.data).toMatchObject({ y: (before as { y: number }).y })
  })

  it('places a note, a shape and a text with a click onto the nearest grid crossing', async () => {
    await openBoard()

    key('n')
    // Centred on board (10, 20), the note's corner would lie at (-62, -52).
    click(CENTER.x + 10, CENTER.y + 20)
    fireEvent.blur(await screen.findByRole('textbox'))
    key('s')
    click(CENTER.x + 400, CENTER.y + 5)
    key('t')
    click(CENTER.x - 290, CENTER.y + 150)
    await userEvent.type(await screen.findByRole('textbox'), 'Hi')
    fireEvent.blur(screen.getByRole('textbox'))

    const [placedNote, placedShape, placedText] = boardServer.live()
    expect(placedNote.data).toMatchObject({ x: -72, y: -48 })
    // A rectangle of 176 by 104 centred on (400, 5) would start at (312, -47).
    expect(placedShape.data).toMatchObject({ x: 312, y: -48 })
    expect(placedText.data).toMatchObject({ x: -288, y: 144 })
  })

  it('draws a rectangle between the grid crossings near where it was dragged', async () => {
    await openBoard()

    key('s')
    drag({ x: 517, y: 381 }, { x: 702, y: 482 })

    expect(boardServer.live()).toMatchObject([
      { type: 'shape', data: { x: 0, y: 0, w: 192, h: 96 } },
    ])
  })

  it('draws a guide from the shape to the note, along the note top edge on the screen', async () => {
    await openBoard(
      'owner',
      note('n', { x: 300, y: 0 }),
      shape('s', { x: 0, y: 40 }),
    )
    // Everything spans 400 by 140: board (x, y) lies at (312 + x, 314 + y).

    pointer('pointerDown', 362, 404)
    pointer('pointerMove', 362, 380)
    pointer('pointerMove', 362, 367)
    const [guide] = guides()
    expect(guide).toHaveAttribute('y1', '314.5')
    expect(guide).toHaveAttribute('y2', '314.5')
    expect(guide).toHaveAttribute('x1', '312')
    expect(guide).toHaveAttribute('x2', '712')
    pointer('pointerUp', 362, 367)

    expect(stored('s')?.data).toMatchObject({ y: 0 })
    expect(guides()).toHaveLength(0)
  })

  it('draws no guide for the grid, nor for what another person moves', async () => {
    await openBoard('owner', note('a'), note('b', { x: 300 }))

    pointer('pointerDown', 362, 384)
    pointer('pointerMove', 400, 400)
    pointer('pointerMove', 440, 470)
    expect(guides()).toHaveLength(0)
    pointer('pointerUp', 440, 470)

    act(() =>
      boardServer.broadcast({
        type: 'elements',
        by: 'someone-else',
        elements: [{ ...note('b', { x: 0, y: 3 }), version: 9 }],
      }),
    )
    expect(document.querySelector('[data-element="b"]')).toBeTruthy()
    expect(guides()).toHaveLength(0)
  })
})

describe('the board by finger', () => {
  // Three notes in a row as in the menu tests: their middles lie at A, B and C.
  const row = () => [
    note('a', { x: -200 }),
    note('b', { y: 40 }),
    note('c', { x: 200, y: 80 }),
  ]
  const A = { x: 312, y: 344 }
  const B = { x: 512, y: 384 }
  const C = { x: 712, y: 424 }
  const EMPTY = { x: 512, y: 200 }
  const touch = { pointerType: 'touch' }
  const tap = (point: { x: number; y: number }) =>
    click(point.x, point.y, touch)
  const said = () =>
    document.querySelector('[data-slot="board-announcer"]')?.textContent ?? ''
  const bar = () => screen.queryByRole('toolbar', { name: 'Selection' })
  async function renderBoardForPage() {
    server.on('GET', '/api/boards/b-sprint', details({ role: 'editor' }))
    boardServer.role = 'editor'
    const view = await renderAppAt('/b/b-sprint')
    await screen.findByRole('application', { name: 'Board' })
    return view
  }

  it('starts editing with two quick taps on a note', async () => {
    await openBoard('editor', ...row())

    tap(B)
    tap(B)

    expect(await screen.findByRole('textbox', { name: 'Text' })).toHaveFocus()
  })

  it('only selects with two slow taps, or two taps on different notes', async () => {
    vi.useFakeTimers({ toFake: ['performance'] })
    try {
      await openBoard('editor', ...row())
      tap(B)
      vi.advanceTimersByTime(400)
      tap(B)
      expect(screen.queryByRole('textbox', { name: 'Text' })).toBeNull()

      vi.advanceTimersByTime(400)
      tap(A)
      tap(C)
      expect(screen.queryByRole('textbox', { name: 'Text' })).toBeNull()
      expect(said()).toMatch(/sticky note, selected/)
    } finally {
      vi.useRealTimers()
    }
  })

  it('leaves the double click a browser makes of two taps to the taps', async () => {
    await openBoard('editor', ...row())

    tap(B)
    fireEvent.doubleClick(canvas(), { clientX: A.x, clientY: A.y })

    expect(screen.queryByRole('textbox', { name: 'Text' })).toBeNull()
  })

  it('adds and takes out with taps while "Select several" is on, and ends with the selection', async () => {
    setMediaQuery('(pointer: coarse)', true)
    await openBoard('editor', ...row())
    tap(A)
    const several = () =>
      within(bar()!).getByRole('button', { name: 'Select several' })

    await userEvent.click(several())
    expect(several()).toHaveAttribute('aria-pressed', 'true')
    tap(B)
    tap(C)
    expect(said()).toMatch(/^3 elements selected/)
    tap(B)
    expect(said()).toMatch(/^2 elements selected/)

    tap(EMPTY)
    expect(bar()).toBeNull()
    tap(A)
    expect(several()).toHaveAttribute('aria-pressed', 'false')
  })

  it('offers the touch buttons only where the pointer is coarse', async () => {
    await openBoard('editor', ...row())
    tap(B)

    expect(
      within(bar()!).queryByRole('button', { name: 'Select several' }),
    ).toBeNull()
    expect(
      within(bar()!).queryByRole('button', { name: 'Edit text' }),
    ).toBeNull()
  })

  it('edits the selected note with "Edit text"', async () => {
    setMediaQuery('(pointer: coarse)', true)
    await openBoard('editor', ...row())
    tap(B)

    await userEvent.click(
      within(bar()!).getByRole('button', { name: 'Edit text' }),
    )

    expect(await screen.findByRole('textbox', { name: 'Text' })).toHaveFocus()
  })

  it('opens the menu of the board with a long press on the empty board', async () => {
    await openBoard('editor', ...row())

    pointer('pointerDown', EMPTY.x, EMPTY.y, touch)
    const opened = await screen.findByRole('menu', { name: 'Board' })
    pointer('pointerUp', EMPTY.x, EMPTY.y, touch)
    await userEvent.click(
      within(opened).getByRole('menuitem', { name: 'Select all' }),
    )

    expect(said()).toMatch(/^3 elements selected/)
  })

  it('turns on picking several from the menu of the board', async () => {
    setMediaQuery('(pointer: coarse)', true)
    await openBoard('editor', ...row())

    pointer('pointerDown', EMPTY.x, EMPTY.y, touch)
    const opened = await screen.findByRole('menu', { name: 'Board' })
    pointer('pointerUp', EMPTY.x, EMPTY.y, touch)
    await userEvent.click(
      within(opened).getByRole('menuitem', { name: 'Select several' }),
    )
    tap(A)
    tap(C)

    expect(said()).toMatch(/^2 elements selected/)
  })

  it('draws a frame instead when the finger moves first', async () => {
    await openBoard('editor', ...row())

    pointer('pointerDown', 250, 250, touch)
    pointer('pointerMove', 600, 500, touch)
    await new Promise((resolve) => setTimeout(resolve, 600))
    pointer('pointerUp', 600, 500, touch)

    expect(screen.queryByRole('menu', { name: 'Board' })).toBeNull()
    expect(said()).toMatch(/^2 elements selected/)
  })

  it('keeps the page from bouncing and zooming while the board is open', async () => {
    const view = await renderBoardForPage()
    expect(document.documentElement.style.overscrollBehavior).toBe('none')
    const gesture = new Event('gesturestart', { cancelable: true })
    canvas().dispatchEvent(gesture)
    expect(gesture.defaultPrevented).toBe(true)

    view.unmount()
    expect(document.documentElement.style.overscrollBehavior).toBe('')
  })

  function gesture(type: string, scale: number, x = 300, y = 300) {
    const event = Object.assign(new Event(type, { cancelable: true }), {
      scale,
      clientX: x,
      clientY: y,
    })
    act(() => {
      canvas().dispatchEvent(event)
    })
    return event
  }
  const zoomLevel = () =>
    within(screen.getByRole('toolbar', { name: 'History and zoom' }))

  it('zooms the board with a pinch on a Mac trackpad in Safari', async () => {
    await openBoard()

    expect(gesture('gesturestart', 1).defaultPrevented).toBe(true)
    expect(gesture('gesturechange', 1.5).defaultPrevented).toBe(true)
    expect(zoomLevel().getByText('150 %')).toBeInTheDocument()
    gesture('gesturechange', 2)
    expect(zoomLevel().getByText('200 %')).toBeInTheDocument()
    gesture('gestureend', 2)

    gesture('gesturestart', 1)
    gesture('gesturechange', 0.5)
    expect(zoomLevel().getByText('100 %')).toBeInTheDocument()
    gesture('gestureend', 0.5)
  })

  it('leaves a pinch with fingers on the screen to the pointers in Safari on an iPad', async () => {
    await openBoard()

    pointer('pointerDown', 250, 250, { ...touch, pointerId: 1 })
    pointer('pointerDown', 350, 250, { ...touch, pointerId: 2 })
    gesture('gesturestart', 1)
    expect(gesture('gesturechange', 3).defaultPrevented).toBe(true)
    gesture('gestureend', 3)
    pointer('pointerUp', 250, 250, { ...touch, pointerId: 1 })
    pointer('pointerUp', 350, 250, { ...touch, pointerId: 2 })

    expect(zoomLevel().getByText('100 %')).toBeInTheDocument()
  })

  it('opens no menu of the board for viewers', async () => {
    await openBoard('viewer', ...row())

    pointer('pointerDown', EMPTY.x, EMPTY.y, touch)
    await new Promise((resolve) => setTimeout(resolve, 600))
    pointer('pointerUp', EMPTY.x, EMPTY.y, touch)

    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('resizes from a handle a finger misses by 18 px, without a jump', async () => {
    withoutSnapping()
    await openBoard('editor', note('n', { w: 100, h: 100 }))
    tap({ x: 512, y: 384 })
    // The note runs from 462, 334 to 562, 434: its corner handle lies at 562, 434.
    const from = { x: 575, y: 446 }

    pointer('pointerDown', from.x, from.y, touch)
    pointer('pointerMove', from.x + 20, from.y + 10, touch)
    pointer('pointerMove', from.x + 40, from.y + 20, touch)
    pointer('pointerUp', from.x + 40, from.y + 20, touch)

    expect(stored('n')?.data).toMatchObject({ x: 0, y: 0, w: 140, h: 120 })
  })

  it('reaches a handle only within the reach of a mouse for a mouse', async () => {
    withoutSnapping()
    await openBoard('editor', note('n', { w: 100, h: 100 }))
    click(512, 384)

    drag({ x: 575, y: 446 }, { x: 615, y: 466 })

    expect(stored('n')?.data).toMatchObject({ w: 100, h: 100 })
  })
})

describe('the board timer', () => {
  const island = () =>
    document.querySelector<HTMLElement>('[data-slot="timer-island"]')
  const said = () =>
    document.querySelector<HTMLElement>('[data-slot="board-announcer"]')!
  const timer = (state: 'running' | 'paused' | 'ended', left = 245_000) => ({
    run: 'r1',
    state,
    durationMs: 300_000,
    endsAt: state === 'paused' ? null : Date.now() + left,
    remainingMs: left,
    startedBy: { accountId: 'grace', name: 'Grace' },
  })

  async function openMenu() {
    await userEvent.click(screen.getByRole('button', { name: /board menu/ }))
    return screen.findByRole('menu')
  }

  it('is started by an editor with a preset and shown with its controls', async () => {
    await openBoard('editor', note('a'))
    expect(island()).toBeNull()

    await userEvent.click(
      within(await openMenu()).getByRole('menuitem', { name: 'Timer' }),
    )
    const dialog = await screen.findByRole('dialog', { name: 'Timer' })
    await userEvent.click(within(dialog).getByRole('button', { name: '5 min' }))

    await waitFor(() => expect(island()).not.toBeNull())
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(boardServer.last.sentOf('timer')[0]).toMatchObject({
      action: 'start',
      seconds: 300,
    })
    const group = screen.getByRole('group', { name: 'Board timer' })
    expect(group).toHaveTextContent('5:00')
    expect(group).toHaveTextContent(ADA.name)
    for (const name of ['Pause', '+1 min', 'Stop', 'End sound']) {
      expect(within(group).getByRole('button', { name })).toBeInTheDocument()
    }
    // While there is a timer, the menu does not offer another.
    expect(
      within(await openMenu()).queryByRole('menuitem', { name: 'Timer' }),
    ).not.toBeInTheDocument()
  })

  it('starts with a time of one’s own and checks it', async () => {
    await openBoard('editor', note('a'))
    await userEvent.click(
      within(await openMenu()).getByRole('menuitem', { name: 'Timer' }),
    )
    const dialog = await screen.findByRole('dialog', { name: 'Timer' })
    const minutes = within(dialog).getByRole('spinbutton', { name: 'Minutes' })
    const seconds = within(dialog).getByRole('spinbutton', { name: 'Seconds' })

    await userEvent.clear(minutes)
    await userEvent.type(minutes, '0')
    await userEvent.clear(seconds)
    await userEvent.type(seconds, '3')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Start' }))
    expect(within(dialog).getByRole('alert')).toHaveTextContent(
      'from 5 seconds to 3 hours',
    )
    expect(boardServer.last.sentOf('timer')).toHaveLength(0)

    await userEvent.clear(minutes)
    await userEvent.type(minutes, '2')
    await userEvent.clear(seconds)
    await userEvent.type(seconds, '30')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Start' }))

    await waitFor(() => expect(island()).toHaveTextContent('2:30'))
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /board menu/ })).toHaveFocus(),
    )
  })

  it('is controlled on its island', async () => {
    await openBoard('editor', note('a'))
    act(() => boardServer.setTimer(timer('running')))
    const group = await screen.findByRole('group', { name: 'Board timer' })
    expect(group).toHaveTextContent('4:05')
    expect(group).toHaveTextContent('Grace')

    await userEvent.click(within(group).getByRole('button', { name: 'Pause' }))
    await waitFor(() =>
      expect(island()).toHaveAttribute('data-state', 'paused'),
    )
    expect(group).toHaveTextContent('Paused')

    await userEvent.click(within(group).getByRole('button', { name: '+1 min' }))
    await waitFor(() => expect(group).toHaveTextContent('5:05'))

    await userEvent.click(within(group).getByRole('button', { name: 'Resume' }))
    await waitFor(() =>
      expect(island()).toHaveAttribute('data-state', 'running'),
    )

    await userEvent.click(within(group).getByRole('button', { name: 'Stop' }))
    await waitFor(() => expect(island()).toBeNull())
  })

  it('is seen by a viewer without its controls', async () => {
    boardServer.timer = timer('paused', 65_000)
    await openBoard('viewer', note('a'))

    const group = await screen.findByRole('group', { name: 'Board timer' })
    expect(group).toHaveTextContent('1:05')
    expect(
      within(group)
        .getAllByRole('button')
        .map((b) => b.ariaLabel ?? b.textContent),
    ).toEqual(['End sound'])
    expect(
      within(await openMenu()).queryByRole('menuitem', { name: 'Timer' }),
    ).not.toBeInTheDocument()
  })

  it('says "Time\'s up" once at the end, without pulsing for reduced motion', async () => {
    await openBoard('editor', note('a'))
    act(() => boardServer.setTimer(timer('running')))
    await screen.findByRole('group', { name: 'Board timer' })

    act(() => boardServer.endTimer())

    await waitFor(() => expect(island()).toHaveAttribute('data-state', 'ended'))
    expect(island()).toHaveTextContent("Time's up")
    expect(said()).toHaveTextContent("Time's up")
    const time = island()!.querySelector('[data-slot="timer-time"]')!
    // The pulse is only for those who did not ask for reduced motion.
    expect(time.className).toContain('motion-safe:animate-pulse')
    expect(time.className).not.toMatch(/(^|\s)animate-pulse/)
    // The same red as the end of a timer element, not the primary blue.
    expect(time.className).not.toContain('bg-primary')
    expect(time).toHaveStyle({ backgroundColor: 'rgb(220, 38, 38)' })
    // Nothing to pause any more, but a minute can still be added.
    expect(
      within(island()!).queryByRole('button', { name: 'Pause' }),
    ).not.toBeInTheDocument()
    expect(
      within(island()!).getByRole('button', { name: '+1 min' }),
    ).toBeInTheDocument()
  })

  it('mutes the end sound for this person', async () => {
    await openBoard('editor', note('a'))
    act(() => boardServer.setTimer(timer('running')))
    const group = await screen.findByRole('group', { name: 'Board timer' })
    const sound = within(group).getByRole('button', { name: 'End sound' })
    expect(sound).toHaveAttribute('aria-pressed', 'true')

    await userEvent.click(sound)

    expect(sound).toHaveAttribute('aria-pressed', 'false')
    expect(localStorage.getItem('boardcraft.timerSound')).toBe('off')
  })

  it('puts a message about the timer below it', async () => {
    await openBoard('editor', note('a'))
    act(() => boardServer.setTimer(timer('running')))
    const group = await screen.findByRole('group', { name: 'Board timer' })
    expect(island()!.className).toContain('top-[4.25rem]')

    // Without a connection, a command is not kept for later.
    act(() => boardServer.cut())
    await userEvent.click(within(group).getByRole('button', { name: 'Pause' }))

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('when the board is connected')
    expect(alert.className).toContain('top-[7.75rem]')
    await userEvent.click(
      within(alert).getByRole('button', { name: 'Dismiss' }),
    )
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})

describe('icons', () => {
  const PATHS: Record<string, string> = {
    server: 'M1,1H23V23H1Z',
    'lightbulb-outline': 'M12,2A7,7 0 0,1 19,9Z',
    'weather-sunny': 'M3,3Z',
  }

  beforeEach(() => {
    // The picker opens on the tab used last; these tests are about icons.
    localStorage.setItem(EMOJI_CHOICE_KEY, JSON.stringify({ tab: 'icon' }))
    forgetIcons()
    forgetIconIndex()
    server.on('GET', `${ICON_BASE}index.json`, {
      categories: ['Weather', 'Device / Tech'],
      icons: [
        ['lightbulb-outline', ['idea'], []],
        ['server', ['host'], [1]],
        ['weather-sunny', ['sun'], [0]],
      ],
    })
    for (const [name, path] of Object.entries(PATHS)) {
      server.on(
        'GET',
        `${ICON_BASE}${name}.svg`,
        () =>
          new Response(
            `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="${path}" /></svg>`,
          ),
      )
    }
  })

  const picker = () => screen.getByRole('group', { name: 'Emoji and icons' })
  const search = () =>
    within(picker()).getByRole('combobox', { name: 'Search icons' })
  const list = () => within(picker()).getByRole('listbox', { name: 'Icons' })
  const option = (name: string) => within(list()).getByRole('option', { name })
  const shown = () =>
    within(list())
      .getAllByRole('option')
      .map((element) => element.getAttribute('aria-label'))
  const drawn = (id: string) =>
    document.querySelector(`[data-element="${id}"] svg path`)

  it('opens the picker with I, searches it, and places the chosen icon with a click', async () => {
    withoutSnapping()
    await openBoard()

    key('i')
    expect(tool('Emoji and icons')).toHaveAttribute('aria-pressed', 'true')
    await waitFor(() => expect(search()).toHaveFocus())
    await screen.findByRole('option', { name: 'server' })

    await userEvent.type(search(), 'host')
    expect(shown()).toEqual(['server'])

    await userEvent.click(option('server'))
    expect(option('server')).toHaveAttribute('aria-selected', 'true')
    click(CENTER.x, CENTER.y)

    await waitFor(() =>
      expect(boardServer.live()).toMatchObject([
        {
          type: 'icon',
          data: { x: -24, y: -24, w: 48, h: 48, icon: 'server', color: 'ink' },
        },
      ]),
    )
    expect(tool('Select')).toHaveAttribute('aria-pressed', 'true')
    const id = boardServer.live()[0].id
    await waitFor(() => expect(drawn(id)).toHaveAttribute('d', PATHS.server))
    expect(drawn(id)).toHaveAttribute('fill', '#111827')
  })

  it('finds icons by category and says when nothing is found', async () => {
    await openBoard()
    key('i')
    await screen.findByRole('option', { name: 'server' })

    await userEvent.type(search(), 'weather')
    expect(shown()).toEqual(['weather sunny'])

    await userEvent.clear(search())
    await userEvent.type(search(), 'zebra')
    expect(within(picker()).getByText('No icon found')).toBeInTheDocument()
    expect(boardServer.live()).toEqual([])
  })

  it('shows the icons of a category', async () => {
    await openBoard()
    key('i')
    await screen.findByRole('option', { name: 'server' })
    await userEvent.selectOptions(
      within(picker()).getByRole('combobox', { name: 'Category' }),
      'Device / Tech',
    )
    expect(shown()).toEqual(['server'])
  })

  it('works with the keyboard and gives the focus back to the tool on Escape', async () => {
    withoutSnapping()
    await openBoard()
    key('i')
    await screen.findByRole('option', { name: 'server' })
    await waitFor(() => expect(search()).toHaveFocus())

    await userEvent.keyboard('{ArrowRight}')
    expect(search()).toHaveAttribute(
      'aria-activedescendant',
      option('server').id,
    )
    await userEvent.keyboard('{Enter}')
    expect(option('server')).toHaveAttribute('aria-selected', 'true')

    await userEvent.keyboard('{Escape}')
    expect(
      screen.queryByRole('group', { name: 'Emoji and icons' }),
    ).not.toBeInTheDocument()
    expect(tool('Select')).toHaveAttribute('aria-pressed', 'true')
    expect(tool('Emoji and icons')).toHaveFocus()
  })

  it('places the next icon in the colour chosen in the picker, remembers it and the icons used last', async () => {
    withoutSnapping()
    await openBoard()
    key('i')
    await screen.findByRole('option', { name: 'server' })

    await userEvent.click(
      within(
        within(picker()).getByRole('radiogroup', {
          name: 'Colour of the icon',
        }),
      ).getByRole('radio', { name: 'Blue' }),
    )
    await userEvent.click(option('server'))
    click(CENTER.x, CENTER.y)
    await waitFor(() =>
      expect(boardServer.live()).toMatchObject([
        { type: 'icon', data: { icon: 'server', color: 'blue' } },
      ]),
    )

    key('i')
    await screen.findByText('Recent')
    expect(shown()).toEqual([
      'server',
      'lightbulb outline',
      'server',
      'weather sunny',
    ])
    expect(
      within(picker()).getByRole('radio', { name: 'Blue' }),
    ).toHaveAttribute('aria-checked', 'true')
  })

  it('places an icon where it is dragged from the picker, which stays open', async () => {
    withoutSnapping()
    await openBoard()
    key('i')
    const sunny = await screen.findByRole('option', { name: 'weather sunny' })

    fireEvent.pointerDown(sunny, { clientX: 500, clientY: 700, pointerId: 1 })
    fireEvent.pointerMove(sunny, { clientX: 520, clientY: 500, pointerId: 1 })
    expect(document.querySelector('[data-slot="drag-ghost"]')).not.toBeNull()
    fireEvent.pointerUp(sunny, { clientX: 712, clientY: 284, pointerId: 1 })

    await waitFor(() =>
      expect(boardServer.live()).toMatchObject([
        {
          type: 'icon',
          data: { icon: 'weather-sunny', x: 176, y: -124 },
        },
      ]),
    )
    expect(
      screen.getByRole('group', { name: 'Emoji and icons' }),
    ).toBeInTheDocument()
  })

  it('does nothing on a click before an icon is chosen', async () => {
    await openBoard()
    key('i')
    await screen.findByRole('option', { name: 'server' })
    click(CENTER.x, CENTER.y)
    expect(boardServer.live()).toEqual([])
  })

  it('is not offered to a viewer', async () => {
    await openBoard('viewer')
    expect(
      within(screen.getByRole('toolbar', { name: 'Tools' })).queryByRole(
        'button',
        { name: 'Emoji and icons' },
      ),
    ).not.toBeInTheDocument()
    key('i')
    expect(
      screen.queryByRole('group', { name: 'Emoji and icons' }),
    ).not.toBeInTheDocument()
  })

  it('draws an icon it does not know as a placeholder and keeps it', async () => {
    await openBoard('owner', icon('i', { icon: 'no-such-icon', color: 'red' }))
    await waitFor(() => expect(drawn('i')?.getAttribute('d')).toBeTruthy())
    expect(drawn('i')).toHaveAttribute('fill', '#dc2626')
    expect(stored('i')?.data).toMatchObject({ icon: 'no-such-icon' })
  })

  it('opens no text field on an icon', async () => {
    await openBoard('owner', icon('i', { x: 0, y: 0, w: 100, h: 100 }))
    click(CENTER.x, CENTER.y)
    key('Enter')
    fireEvent.doubleClick(canvas(), { clientX: CENTER.x, clientY: CENTER.y })
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  })

  it('colours the selected icons from their own palette, in one step', async () => {
    await openBoard(
      'owner',
      icon('a', { x: 0, y: 0, w: 100, h: 100, color: 'purple' }),
      icon('b', { x: 200, y: 0, color: 'green' }),
    )
    key('a', { ctrlKey: true })
    const bar = () => screen.getByRole('toolbar', { name: 'Selection' })
    await userEvent.click(within(bar()).getByRole('button', { name: 'Colour' }))
    const palette = screen.getByRole('dialog', { name: 'Colour of the icon' })
    expect(within(palette).getAllByRole('radio')).toHaveLength(15)
    // Two colours: none is marked.
    expect(
      within(palette).queryByRole('radio', { checked: true }),
    ).not.toBeInTheDocument()
    expect(
      within(palette).queryByRole('radio', { name: 'No fill' }),
    ).not.toBeInTheDocument()
    expect(within(palette).queryByRole('slider')).not.toBeInTheDocument()

    await userEvent.click(within(palette).getByRole('radio', { name: 'Teal' }))
    expect(stored('a')?.data).toMatchObject({ color: 'teal' })
    expect(stored('b')?.data).toMatchObject({ color: 'teal' })
    expect(
      within(palette).getByRole('radio', { name: 'Teal' }),
    ).toHaveAttribute('aria-checked', 'true')
    // The palette stays open after a choice.
    expect(
      screen.getByRole('dialog', { name: 'Colour of the icon' }),
    ).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(stored('a')?.data).toMatchObject({ color: 'purple' })
    expect(stored('b')?.data).toMatchObject({ color: 'green' })
  })

  it('offers the seven ink colours for icons together with an arrow', async () => {
    await openBoard(
      'owner',
      icon('a', { x: 0, y: 0, w: 100, h: 100 }),
      line('l', { from: { x: 0, y: 200 }, to: { x: 100, y: 200 } }),
    )
    key('a', { ctrlKey: true })
    await userEvent.click(
      within(screen.getByRole('toolbar', { name: 'Selection' })).getByRole(
        'button',
        { name: 'Colour' },
      ),
    )
    expect(await screen.findAllByRole('menuitem')).toHaveLength(7)
    await userEvent.click(screen.getByRole('menuitem', { name: 'Green' }))
    expect(stored('a')?.data).toMatchObject({ color: 'green' })
    expect(stored('l')?.data).toMatchObject({ color: 'green' })
  })
})

describe('images', () => {
  /** The server takes every upload, as an image of 800 by 600 unless said otherwise. */
  function acceptUploads(width = 800, height = 600) {
    let count = 0
    server.on('POST', '/api/boards/b-sprint/images', () => {
      count += 1
      return {
        id: `uploaded-${count}`,
        contentType: 'image/png',
        width,
        height,
      }
    })
  }

  const png = (name = 'photo.png') =>
    new File([new Uint8Array([137, 80, 78, 71])], name, { type: 'image/png' })

  const placedImages = () =>
    boardServer.live().filter((element) => element.type === 'image')

  it('puts a chosen file in the middle of the view, selected', async () => {
    acceptUploads(4000, 3000)
    await openBoard()

    const input = document.querySelector<HTMLInputElement>(
      'input[data-slot="image-input"]',
    )!
    await userEvent.upload(input, png('holiday.png'))

    await waitFor(() => expect(placedImages()).toHaveLength(1))
    const placed = placedImages()[0] as BoardElement & { type: 'image' }
    expect(placed.data).toMatchObject({ w: 640, h: 480, name: 'holiday.png' })
    expect(placed.data.image).toBe('uploaded-1')
    // An empty board has its origin in the middle of the window.
    expect(placed.data.x + placed.data.w / 2).toBe(0)
    expect(placed.data.y + placed.data.h / 2).toBe(0)
    expect(
      document.querySelector(`[data-element="${placed.id}"] image`),
    ).toHaveAttribute('href', '/api/images/uploaded-1')
    expect(screen.getByText('Image placed')).toBeInTheDocument()
  })

  it('tells why a file was refused and puts nothing on the board', async () => {
    server.on('POST', '/api/boards/b-sprint/images', () =>
      refusal(413, 'image_too_large', 'Too large.'),
    )
    await openBoard()

    await userEvent.upload(
      document.querySelector<HTMLInputElement>(
        'input[data-slot="image-input"]',
      )!,
      png(),
    )

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The image is larger than 10 MB.',
    )
    expect(placedImages()).toHaveLength(0)
  })

  it('offers no images to viewers or without storage', async () => {
    await openBoard('viewer')
    expect(
      within(screen.getByRole('toolbar', { name: 'Tools' })).queryByRole(
        'button',
        { name: 'Image' },
      ),
    ).not.toBeInTheDocument()
  })

  it('offers no images when the instance has no storage for them', async () => {
    server.session = { ...server.session, images: false }
    acceptUploads()
    await openBoard()

    expect(
      within(screen.getByRole('toolbar', { name: 'Tools' })).queryByRole(
        'button',
        { name: 'Image' },
      ),
    ).not.toBeInTheDocument()
    fireEvent.paste(document.body, {
      clipboardData: { getData: () => '', files: [png()], items: [] },
    })
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)))
    expect(server.requests('POST', '/api/boards/b-sprint/images')).toHaveLength(
      0,
    )
  })

  it('places a pasted screenshot', async () => {
    acceptUploads(300, 200)
    await openBoard()

    fireEvent.paste(document.body, {
      clipboardData: {
        getData: () => '',
        files: [],
        items: [{ kind: 'file', type: 'image/png', getAsFile: () => png('') }],
      },
    })

    await waitFor(() => expect(placedImages()).toHaveLength(1))
    expect(placedImages()[0].data).toMatchObject({
      w: 300,
      h: 200,
      name: 'Pasted image',
    })
  })

  it('places two pasted files side by side', async () => {
    acceptUploads(100, 100)
    await openBoard()

    fireEvent.paste(document.body, {
      clipboardData: {
        getData: () => '',
        files: [png('a.png'), png('b.png')],
        items: [],
      },
    })

    await waitFor(() => expect(placedImages()).toHaveLength(2))
    const [first, second] = placedImages().map(
      (element) => element.data as { x: number; y: number },
    )
    expect(first.y).toBe(second.y)
    expect(Math.abs(second.x - first.x)).toBe(124)
  })

  it('leaves pasting to the text while a note is being written', async () => {
    acceptUploads()
    await openBoard('owner', note('a'))
    fireEvent.doubleClick(canvas(), { clientX: CENTER.x, clientY: CENTER.y })
    const field = await screen.findByRole('textbox')

    fireEvent.paste(field, {
      clipboardData: { getData: () => '', files: [png()], items: [] },
    })
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)))

    expect(server.requests('POST', '/api/boards/b-sprint/images')).toHaveLength(
      0,
    )
  })

  it('does nothing when the clipboard holds no image', async () => {
    acceptUploads()
    await openBoard()

    fireEvent.paste(document.body, {
      clipboardData: {
        getData: () => '',
        files: [],
        items: [{ kind: 'string', type: 'text/plain', getAsFile: () => null }],
      },
    })
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)))

    expect(server.requests('POST', '/api/boards/b-sprint/images')).toHaveLength(
      0,
    )
  })

  it('places dropped files where they are let go', async () => {
    acceptUploads(100, 50)
    withoutSnapping()
    await openBoard()

    // jsdom gives drag events no position of their own.
    const drop = createEvent.drop(screen.getByRole('main'), {
      dataTransfer: { files: [png()], types: ['Files'] },
    })
    Object.defineProperties(drop, {
      clientX: { value: CENTER.x + 200 },
      clientY: { value: CENTER.y + 100 },
    })
    fireEvent(screen.getByRole('main'), drop)

    await waitFor(() => expect(placedImages()).toHaveLength(1))
    expect(placedImages()[0].data).toMatchObject({
      x: 150,
      y: 75,
      w: 100,
      h: 50,
    })
  })

  it('shows a placeholder where the file cannot be loaded', async () => {
    await openBoard('owner', image('p'))
    const picture = document.querySelector('[data-element="p"] image')!

    fireEvent.error(picture)

    expect(document.querySelector('[data-element="p"] image')).toBeNull()
    expect(
      document.querySelector(
        '[data-element="p"] [data-slot="image-placeholder"]',
      ),
    ).not.toBeNull()
  })

  it('keeps its proportions at a corner and stretches at a side', async () => {
    withoutSnapping()
    await openBoard('owner', image('p', { w: 200, h: 100 }))
    // The image lies from (412, 334) to (612, 434).
    click(CENTER.x, CENTER.y)

    drag({ x: 612, y: 434 }, { x: 712, y: 444 })
    expect(stored('p')?.data).toMatchObject({ x: 0, y: 0, w: 300, h: 150 })

    // The right side now lies at 712; dragging it stretches only the width.
    drag({ x: 712, y: 384 + 25 }, { x: 762, y: 384 + 25 })
    expect(stored('p')?.data).toMatchObject({ w: 350, h: 150 })
  })

  it('is announced with the name of its file', async () => {
    await openBoard('owner', image('p', { name: 'roadmap.png' }))

    expect(
      within(
        screen.getByRole('region', { name: 'Content of the board' }),
      ).getByText('Image “roadmap.png”'),
    ).toBeInTheDocument()
  })

  it('takes arrows at its docking points', async () => {
    withoutSnapping()
    await openBoard(
      'owner',
      image('p', { x: 0, y: 0 }),
      note('n', { x: 300, y: 0 }),
    )
    // Both together are centred: the image lies from (312, 334) to (412, 434),
    // the note from (612, 334) to (712, 434). Markers lie 20 px outside.
    pointer('pointerMove', 362, 384, { pointerType: 'mouse' })
    expect(document.querySelectorAll('[data-marker-of="p"]')).toHaveLength(4)

    drag({ x: 432, y: 384 }, { x: 592, y: 384 })

    const arrow = boardServer.live().find((element) => element.type === 'line')!
    expect(arrow.data).toMatchObject({
      from: { element: 'p', side: 'right' },
      to: { element: 'n', side: 'left' },
    })
  })

  it('adds a connected sticky note from a marker of an image', async () => {
    await openBoard('owner', image('p'))
    pointer('pointerMove', CENTER.x, CENTER.y, { pointerType: 'mouse' })

    click(CENTER.x + 70, CENTER.y, { pointerType: 'mouse' })
    fireEvent.blur(await screen.findByRole('textbox'))

    const added = boardServer.live().find((element) => element.type === 'note')
    expect(added).toBeDefined()
    const arrow = boardServer.live().find((element) => element.type === 'line')!
    expect(arrow.data).toMatchObject({
      from: { element: 'p', side: 'right' },
      to: { element: added!.id, side: 'left' },
    })
  })
})

describe('the markers of docking points', () => {
  const marker = (id: string, side: string) =>
    document.querySelector(`[data-marker-of="${id}"][data-marker="${side}"]`)

  it('make the one under the pointer stand out', async () => {
    await openBoard('owner', shape('a'))
    pointer('pointerMove', CENTER.x, CENTER.y, { pointerType: 'mouse' })
    // The right marker lies 20 px outside the middle of the right side.
    pointer('pointerMove', CENTER.x + 70, CENTER.y, { pointerType: 'mouse' })

    expect(marker('a', 'right')).toHaveAttribute('data-hovered')
    expect(marker('a', 'right')).toHaveAttribute('r', '7')
    for (const side of ['top', 'bottom', 'left']) {
      expect(marker('a', side)).not.toHaveAttribute('data-hovered')
    }

    pointer('pointerMove', CENTER.x + 10, CENTER.y, { pointerType: 'mouse' })
    expect(marker('a', 'right')).not.toHaveAttribute('data-hovered')
    expect(marker('a', 'right')).toHaveAttribute('r', '5')
    expect(document.querySelectorAll('[data-marker-of="a"]')).toHaveLength(4)
  })

  it('stand out the same way on notes and images', async () => {
    await openBoard('owner', note('n'), image('p', { x: 300 }))
    // Centred together: the note from (312, 334), the image from (612, 334).
    pointer('pointerMove', 362, 384, { pointerType: 'mouse' })
    pointer('pointerMove', 362, 314, { pointerType: 'mouse' })
    expect(marker('n', 'top')).toHaveAttribute('data-hovered')

    pointer('pointerMove', 662, 384, { pointerType: 'mouse' })
    pointer('pointerMove', 662, 454, { pointerType: 'mouse' })
    expect(marker('p', 'bottom')).toHaveAttribute('data-hovered')
  })

  it('do not react to a touch', async () => {
    await openBoard('owner', shape('a'))
    click(CENTER.x, CENTER.y, { pointerType: 'touch' })

    pointer('pointerMove', CENTER.x + 70, CENTER.y, { pointerType: 'touch' })

    expect(document.querySelector('[data-hovered]')).toBeNull()
  })
})

describe('ink on sticky notes', () => {
  /** A note of 200 at the origin. The board opens with its middle in the middle of the window. */
  const card = () => note('card', { x: 0, y: 0, w: 200, h: 200 })
  /** Where a point of the board is on the screen while the card is in the middle. */
  const on = (x: number, y: number, middle = { x: 100, y: 100 }) => ({
    x: CENTER.x - middle.x + x,
    y: CENTER.y - middle.y + y,
  })
  /** Handwriting on the card. */
  const word = () => pen('word', { points: [30, 40, 70, 80], note: 'card' })
  const pointsOf = (id: string) =>
    (stored(id) as PenElement | undefined)?.data.points

  function write(...points: [number, number][]) {
    const [first, ...rest] = points.map(([x, y]) => on(x, y))
    pointer('pointerDown', first.x, first.y)
    rest.forEach((point) => pointer('pointerMove', point.x, point.y))
    const last = rest.at(-1) ?? first
    pointer('pointerUp', last.x, last.y)
  }

  const said = () =>
    document.querySelector<HTMLElement>('[data-slot="board-announcer"]')!
  const ringed = () =>
    document
      .querySelector('[data-slot="keyboard-focus"]')
      ?.getAttribute('data-focus-of') ?? null

  const strokes = () =>
    boardServer.live().filter((element) => element.type === 'pen')

  it('gives a stroke written on a note to the note', async () => {
    await openBoard('owner', card())

    key('p')
    write([30, 40], [70, 80], [110, 50])

    expect(strokes()).toMatchObject([
      { data: { points: [30, 40, 70, 80, 110, 50], note: 'card' } },
    ])
  })

  it('leaves a stroke free that starts beside the note or runs off it', async () => {
    await openBoard('owner', card())

    key('p')
    write([-30, 50], [40, 50], [100, 50])
    write([180, 50], [250, 50], [310, 50], [370, 50])

    expect(strokes()).toHaveLength(2)
    strokes().forEach((stroke) =>
      expect(stroke.data).not.toHaveProperty('note'),
    )
  })

  it('gives a highlighter stroke on a note to the note', async () => {
    await openBoard('owner', card())

    await userEvent.click(tool('Pen'))
    await userEvent.click(screen.getByRole('button', { name: 'Highlighter' }))
    write([20, 60], [90, 60], [170, 60])

    expect(strokes()).toMatchObject([
      { data: { highlight: true, note: 'card' } },
    ])
  })

  it('moves the ink with a dragged note, and one undo puts both back', async () => {
    withoutSnapping()
    await openBoard('owner', card(), word())

    drag(on(150, 150), on(250, 200))

    expect(stored('card')?.data).toMatchObject({ x: 100, y: 50 })
    expect(pointsOf('word')).toEqual([130, 90, 170, 130])
    key('z', { ctrlKey: true })
    expect(stored('card')?.data).toMatchObject({ x: 0, y: 0 })
    expect(pointsOf('word')).toEqual([30, 40, 70, 80])
  })

  it('leaves the ink where it is when the note is made bigger at either side', async () => {
    withoutSnapping()
    await openBoard('owner', card(), word())

    click(on(150, 150).x, on(150, 150).y)
    drag(on(203, 100), on(303, 100))
    expect(stored('card')?.data).toMatchObject({ x: 0, w: 300 })
    expect(pointsOf('word')).toEqual([30, 40, 70, 80])

    drag(on(-3, 100), on(-103, 100))
    expect(stored('card')?.data).toMatchObject({ x: -100, w: 400 })
    expect(pointsOf('word')).toEqual([30, 40, 70, 80])
  })

  it('keeps the ink at the middle of a note resized among several, at its size', async () => {
    withoutSnapping()
    const middle = { x: 200, y: 100 }
    await openBoard(
      'owner',
      card(),
      word(),
      shape('box', { x: 300, y: 0, w: 100, h: 200 }),
    )

    // A frame around the card and the shape, then the right edge of both from 400 to 600.
    drag(on(-20, -20, middle), on(420, 220, middle))
    drag(on(403, 100, middle), on(603, 100, middle))

    expect(stored('card')?.data).toMatchObject({ x: 0, w: 300 })
    expect(pointsOf('word')).toEqual([80, 40, 120, 80])
  })

  it('frees a stroke of a note that is dragged off it on its own', async () => {
    withoutSnapping()
    await openBoard('owner', card(), word())

    click(on(150, 150).x, on(150, 150).y)
    click(on(50, 60).x, on(50, 60).y)
    drag(on(50, 60), on(350, 60))

    expect(stored('word')?.data).not.toHaveProperty('note')
    expect(pointsOf('word')).toEqual([330, 40, 370, 80])
    expect(stored('card')?.data).toMatchObject({ x: 0, y: 0 })
  })

  it('gives a free stroke dragged onto a note to the note', async () => {
    withoutSnapping()
    await openBoard(
      'owner',
      card(),
      pen('loose', { points: [300, 50, 340, 90] }),
    )
    // The board opens with the middle of the card and the stroke, which is 4 wide, in the window.
    const middle = { x: 171, y: 100 }

    drag(on(320, 70, middle), on(120, 70, middle))

    expect(stored('loose')).toMatchObject({
      data: { points: [100, 50, 140, 90], note: 'card' },
    })
  })

  it('draws the ink inside its note, clipped to it, and lifts it with the note', async () => {
    withoutSnapping()
    await openBoard('owner', card(), word())

    const ink = document.querySelector(
      '[data-element="card"] [data-ink="card"]',
    )
    expect(ink?.querySelector('[data-element="word"]')).not.toBeNull()
    expect(ink?.querySelector('g[clip-path]')).not.toBeNull()

    pointer('pointerDown', on(150, 150).x, on(150, 150).y)
    pointer('pointerMove', on(200, 180).x, on(200, 180).y)
    expect(
      document.querySelector(
        '[data-element="card"][data-lifted] [data-element="word"]',
      ),
    ).not.toBeNull()
    pointer('pointerUp', on(200, 180).x, on(200, 180).y)
  })

  it('moves the note when it is grabbed by its handwriting', async () => {
    withoutSnapping()
    await openBoard('owner', card(), word())

    drag(on(50, 60), on(150, 60))

    expect(stored('card')?.data).toMatchObject({ x: 100, y: 0 })
    expect(pointsOf('word')).toEqual([130, 40, 170, 80])
  })

  it('selects one stroke with a click on it once the note is selected', async () => {
    await openBoard('owner', card(), word())

    click(on(50, 60).x, on(50, 60).y)
    click(on(50, 60).x, on(50, 60).y)
    key('Delete')

    expect(stored('word')).toBeUndefined()
    expect(stored('card')).toBeDefined()
  })

  it('selects nothing where ink is hidden outside its note', async () => {
    // The stroke runs from 30 to 300, the note ends at 200; the board opens with the middle of both in the window.
    const middle = { x: 151, y: 100 }
    await openBoard(
      'owner',
      card(),
      pen('long', { points: [30, 100, 300, 100], note: 'card' }),
    )

    click(on(250, 100, middle).x, on(250, 100, middle).y)
    key('Delete')

    expect(stored('long')).toBeDefined()
    expect(stored('card')).toBeDefined()
  })

  it('selects a note without its ink by a frame, and says the note has a drawing', async () => {
    await openBoard('owner', card(), word())

    drag(on(-20, -20), on(220, 220))

    expect(said()).toHaveTextContent(
      'Yellow sticky note with drawing, selected',
    )
  })

  it('goes to the note with Tab and not to its ink', async () => {
    await openBoard('owner', card(), word())
    act(() => canvas().focus())

    fireEvent.keyDown(canvas(), { key: 'Tab' })
    expect(ringed()).toBe('card')
    expect(said()).toHaveTextContent(
      /^Yellow sticky note with drawing, 1 of 1$/,
    )
    expect(fireEvent.keyDown(canvas(), { key: 'Tab' })).toBe(true)
  })
})

describe('mind maps', () => {
  /** Where a point of the board is on the screen of an empty board just opened. */
  const onScreen = (point: { x: number; y: number }) => ({
    x: CENTER.x + point.x,
    y: CENTER.y + point.y,
  })
  const field = () => screen.findByRole('textbox', { name: 'Text' })
  const topics = () =>
    boardServer.live().filter((element) => element.type === 'topic')
  const topicNamed = (text: string) =>
    topics().find((element) => element.data.text === text)!
  const middleOf = (text: string) => {
    const { x, y, w, h } = topicNamed(text).data as {
      x: number
      y: number
      w: number
      h: number
    }
    return onScreen({ x: x + w / 2, y: y + h / 2 })
  }
  const said = () =>
    document.querySelector('[data-slot="board-announcer"]')?.textContent ?? ''

  /** Starts a map "Trip" with the main topics "Food" (with "Pasta") and "Route", typed with the keys. */
  async function typeTrip() {
    await userEvent.click(tool('Mind map'))
    click(CENTER.x, CENTER.y)
    await userEvent.type(await field(), 'Trip')
    await userEvent.keyboard('{Tab}')
    await userEvent.type(await field(), 'Food')
    await userEvent.keyboard('{Tab}')
    await userEvent.type(await field(), 'Pasta')
    await userEvent.keyboard('{Escape}')
    click(middleOf('Food').x, middleOf('Food').y)
    key('Enter')
    await userEvent.type(await field(), 'Route')
    await userEvent.keyboard('{Escape}')
  }

  it('is typed with the keyboard alone and lays itself out', async () => {
    withoutSnapping()
    await openBoard()

    await userEvent.click(tool('Mind map'))
    expect(tool('Mind map')).toHaveAttribute('aria-pressed', 'true')
    click(CENTER.x, CENTER.y)
    const centreField = await field()
    await waitFor(() => expect(centreField).toHaveFocus())
    expect(tool('Select')).toHaveAttribute('aria-pressed', 'true')
    await userEvent.type(centreField, 'Trip')
    await userEvent.keyboard('{Tab}')
    await userEvent.type(await field(), 'Food')
    await userEvent.keyboard('{Enter}')
    await userEvent.type(await field(), 'Route')
    await userEvent.keyboard('{Escape}')

    const trip = topicNamed('Trip')
    const food = topicNamed('Food')
    const route = topicNamed('Route')
    expect(trip.data.parent).toBeUndefined()
    expect(food.data.parent).toBe(trip.id)
    expect(route.data.parent).toBe(trip.id)
    expect(food.data.color).toBeDefined()
    expect(route.data.color).toBeDefined()
    expect(food.data.color).not.toBe(route.data.color)
    // Both main topics lie beside the centre, one below the other.
    const box = (element: BoardElement) =>
      element.data as { x: number; y: number; w: number; h: number }
    expect(box(food).x).toBeGreaterThan(box(trip).x + box(trip).w)
    expect(box(route).y).toBeGreaterThanOrEqual(box(food).y + box(food).h)
    expect(
      document.querySelectorAll('[data-slot="branch-lines"] path'),
    ).toHaveLength(2)
  })

  it('takes back an added topic with its text and the layout in one step', async () => {
    withoutSnapping()
    await openBoard()
    await typeTrip()
    const pastaAt = topicNamed('Pasta').data

    click(middleOf('Food').x, middleOf('Food').y)
    key('Tab')
    await userEvent.type(await field(), 'Pizza')
    await userEvent.keyboard('{Escape}')
    expect(topicNamed('Pasta').data.y).not.toBe(pastaAt.y)

    await userEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(topics().map((element) => element.data.text)).not.toContain('Pizza')
    expect(topicNamed('Pasta').data).toMatchObject({
      x: pastaAt.x,
      y: pastaAt.y,
    })
  })

  it('replaces the text by typing, walks the tree with the arrow keys and gives Tab back after Escape', async () => {
    withoutSnapping()
    await openBoard()
    await typeTrip()

    click(middleOf('Trip').x, middleOf('Trip').y)
    key('ArrowRight')
    expect(said()).toMatch(/^Topic “Food”, level 1, 1 child/)
    key('ArrowRight')
    expect(said()).toMatch(/^Topic “Pasta”, level 2/)
    key('ArrowLeft')
    key('ArrowLeft')
    expect(said()).toMatch(/^Mind map centre “Trip”/)

    key('ArrowRight')
    key('W')
    expect(await field()).toHaveValue('W')
    await userEvent.type(await field(), 'ine')
    await userEvent.keyboard('{Escape}')
    expect(topics().map((element) => element.data.text)).toContain('Wine')

    key('Escape')
    const count = topics().length
    key('Tab')
    expect(topics()).toHaveLength(count)
  })

  it('folds a branch with its button and unfolds it with the keys', async () => {
    withoutSnapping()
    await openBoard()
    await typeTrip()
    const food = topicNamed('Food')

    const button = () =>
      document.querySelector(
        `[data-topic-control="fold"][data-control-of="${food.id}"]`,
      )
    const at = button()!.querySelector('circle')!
    click(Number(at.getAttribute('cx')), Number(at.getAttribute('cy')))

    expect(topicNamed('Food').data.folded).toBe(true)
    expect(button()).toHaveAttribute('data-count', '1')
    expect(
      document.querySelector(`[data-element="${topicNamed('Pasta').id}"]`),
    ).toBeNull()

    click(middleOf('Food').x, middleOf('Food').y)
    key('/', { ctrlKey: true })
    expect(topicNamed('Food').data.folded).toBe(false)
    expect(
      document.querySelector(`[data-element="${topicNamed('Pasta').id}"]`),
    ).not.toBeNull()
  })

  it('deletes a branch as one step', async () => {
    withoutSnapping()
    await openBoard()
    await typeTrip()

    click(middleOf('Food').x, middleOf('Food').y)
    key('Delete')
    expect(
      topics()
        .map((element) => element.data.text)
        .sort(),
    ).toEqual(['Route', 'Trip'])

    await userEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(topics()).toHaveLength(4)
  })

  it('hangs a dragged branch under the topic it is dropped on', async () => {
    withoutSnapping()
    await openBoard()
    await typeTrip()

    drag(middleOf('Pasta'), middleOf('Route'))

    expect(topicNamed('Pasta').data.parent).toBe(topicNamed('Route').id)
    // It now lies beside "Route", on its side of the centre.
    expect(topicNamed('Pasta').data.x).not.toBe(topicNamed('Food').data.x)
  })

  it('moves the whole map with its centre', async () => {
    withoutSnapping()
    await openBoard()
    await typeTrip()
    const before = topicNamed('Pasta').data

    const from = middleOf('Trip')
    drag(from, { x: from.x + 40, y: from.y + 30 })

    expect(topicNamed('Pasta').data).toMatchObject({
      x: before.x + 40,
      y: before.y + 30,
    })
  })

  it('grows with a finger by the buttons on a selected topic', async () => {
    withoutSnapping()
    await openBoard()
    await typeTrip()

    const at = middleOf('Food')
    pointer('pointerDown', at.x, at.y, { pointerType: 'touch' })
    pointer('pointerUp', at.x, at.y, { pointerType: 'touch' })
    const food = topicNamed('Food')
    const child = document.querySelector(
      `[data-topic-control="child"][data-control-of="${food.id}"] circle`,
    )!
    expect(Number(child.getAttribute('r')) * 2).toBeGreaterThanOrEqual(28)
    const x = Number(child.getAttribute('cx'))
    const y = Number(child.getAttribute('cy'))
    pointer('pointerDown', x, y, { pointerType: 'touch' })
    pointer('pointerUp', x, y, { pointerType: 'touch' })

    await userEvent.type(await field(), 'Pizza')
    await userEvent.keyboard('{Escape}')
    expect(topicNamed('Pizza').data.parent).toBe(food.id)
  })

  it('adds main topics above and below the centre with Alt and the arrow keys', async () => {
    withoutSnapping()
    await openBoard()
    await typeTrip()

    click(middleOf('Trip').x, middleOf('Trip').y)
    const event = createEvent.keyDown(canvas(), {
      key: 'ArrowUp',
      altKey: true,
    })
    fireEvent(canvas(), event)
    expect(event.defaultPrevented).toBe(true)
    await userEvent.type(await field(), 'Sky')
    await userEvent.keyboard('{Escape}')
    const trip = topicNamed('Trip').data
    const sky = topicNamed('Sky').data
    expect(sky).toMatchObject({ side: 'up', parent: topicNamed('Trip').id })
    expect(sky.y + sky.h).toBeLessThan(trip.y)

    // On another topic Alt and an arrow key add nothing.
    click(middleOf('Sky').x, middleOf('Sky').y)
    const count = topics().length
    key('ArrowDown', { altKey: true })
    expect(topics()).toHaveLength(count)
  })

  it('offers a button on each side of a selected centre on touch screens', async () => {
    withoutSnapping()
    await openBoard()
    await typeTrip()

    const at = middleOf('Trip')
    pointer('pointerDown', at.x, at.y, { pointerType: 'touch' })
    pointer('pointerUp', at.x, at.y, { pointerType: 'touch' })
    const trip = topicNamed('Trip')
    const buttons = document.querySelectorAll(
      `[data-topic-control="child"][data-control-of="${trip.id}"]`,
    )
    expect([...buttons].map((one) => one.getAttribute('data-side'))).toEqual([
      'right',
      'left',
      'up',
      'down',
    ])
    const down = buttons[3].querySelector('circle')!
    const x = Number(down.getAttribute('cx'))
    const y = Number(down.getAttribute('cy'))
    pointer('pointerDown', x, y, { pointerType: 'touch' })
    pointer('pointerUp', x, y, { pointerType: 'touch' })

    await userEvent.type(await field(), 'Sea')
    await userEvent.keyboard('{Escape}')
    expect(topicNamed('Sea').data.side).toBe('down')
    expect(topicNamed('Sea').data.y).toBeGreaterThan(trip.data.y + trip.data.h)
  })

  it('is not offered to people who may only read', async () => {
    await openBoard('viewer')
    expect(
      within(screen.getByRole('toolbar', { name: 'Tools' })).queryByRole(
        'button',
        { name: 'Mind map' },
      ),
    ).not.toBeInTheDocument()
  })
})

describe('to-do lists', () => {
  const list = todo('t', ['Book room', 'Send invite', 'Order food'], {
    title: 'Plan',
  })

  /** Where a point of the list lies on the screen, the list being the only element and in the middle. */
  function onScreen(point: { x: number; y: number }) {
    const h = todoLayout(list.data).h
    return {
      x: CENTER.x + point.x - list.data.w / 2,
      y: CENTER.y + point.y - h / 2,
    }
  }

  function boxOf(index: number) {
    const { box } = todoLayout(list.data).rows[index]
    return onScreen({ x: box.x + box.w / 2, y: box.y + box.h / 2 })
  }

  function storedEntries() {
    const element = stored('t')
    return element?.type === 'todo'
      ? element.data.entries.map((entry) =>
          entry.done ? `[x] ${entry.text}` : entry.text,
        )
      : []
  }

  it('are drawn with their title, progress and entries', async () => {
    await openBoard('owner', todo('t', ['a', '[x] b', 'c'], { title: 'Plan' }))
    const drawn = canvas().querySelector('[data-element="t"]')!
    expect(drawn).toHaveTextContent('Plan')
    expect(
      drawn.querySelector('[data-slot="todo-progress"]'),
    ).toHaveTextContent('1 of 3')
    expect(drawn.querySelectorAll('[data-entry]')).toHaveLength(3)
    expect(drawn.querySelectorAll('[data-done]')).toHaveLength(1)
  })

  it('tick an entry with a click on its box, without selecting the list', async () => {
    await openBoard('owner', list)
    const { x, y } = boxOf(1)
    click(x, y)
    await waitFor(() =>
      expect(storedEntries()).toEqual([
        'Book room',
        '[x] Send invite',
        'Order food',
      ]),
    )
    expect(boardServer.last.sentOf('todo')).toHaveLength(1)
    expect(boardServer.last.sentOf('put')).toHaveLength(0)
    expect(
      screen.queryByRole('toolbar', { name: 'Selection' }),
    ).not.toBeInTheDocument()
    click(x, y)
    await waitFor(() => expect(storedEntries()[1]).toBe('Send invite'))
  })

  it('cannot be ticked by viewers', async () => {
    await openBoard('viewer', list)
    const { x, y } = boxOf(0)
    click(x, y)
    expect(boardServer.last.sentOf('todo')).toHaveLength(0)
  })

  it('offer their boxes as checkboxes when selected', async () => {
    await openBoard('owner', list)
    const user = userEvent.setup()
    const middle = onScreen({ x: list.data.w - 20, y: 14 })
    click(middle.x, middle.y)
    const box = await screen.findByRole('checkbox', { name: 'Order food' })
    expect(box).not.toBeChecked()
    box.focus()
    await user.keyboard(' ')
    await waitFor(() => expect(storedEntries()[2]).toBe('[x] Order food'))
  })

  it('are placed with the tool and written with Enter and Backspace', async () => {
    await openBoard('owner')
    key('k')
    expect(tool('To-do list')).toHaveAttribute('aria-pressed', 'true')
    click(CENTER.x, CENTER.y)
    const first = await screen.findByRole('textbox', { name: 'Entry 1' })
    await waitFor(() => expect(first).toHaveFocus())
    const user = userEvent.setup()
    await user.keyboard('Book room{Enter}Send invite{Enter}')
    const third = screen.getByRole('textbox', { name: 'Entry 3' })
    expect(third).toHaveFocus()
    await user.keyboard('{Backspace}')
    expect(screen.getByRole('textbox', { name: 'Entry 2' })).toHaveFocus()
    await user.keyboard('{Alt>}{ArrowUp}{/Alt}{Escape}')
    await waitFor(() => {
      const element = boardServer.live().find((one) => one.type === 'todo')
      expect(
        element?.type === 'todo' &&
          element.data.entries.map((entry) => entry.text),
      ).toEqual(['Send invite', 'Book room'])
    })
    expect(
      screen.queryByRole('textbox', { name: 'Entry 1' }),
    ).not.toBeInTheDocument()
  })

  it('move an entry by dragging its handle', async () => {
    await openBoard('owner', list)
    const title = onScreen({ x: 40, y: 14 })
    fireEvent.doubleClick(canvas(), { clientX: title.x, clientY: title.y })
    const handle = await screen.findByRole('button', {
      name: 'Move Order food',
    })
    const rows = todoLayout(list.data).rows
    const from = onScreen({ x: 0, y: rows[2].row.y + 4 })
    const to = onScreen({ x: 0, y: rows[0].row.y + 2 })
    vi.spyOn(Element.prototype, 'setPointerCapture').mockImplementation(
      () => {},
    )
    const at = (y: number) => ({ clientX: 0, clientY: y, pointerId: 7 })
    fireEvent.pointerDown(handle, at(from.y))
    fireEvent.pointerMove(handle, at(to.y))
    fireEvent.pointerUp(handle, at(to.y))
    await waitFor(() =>
      expect(storedEntries()).toEqual([
        'Order food',
        'Book room',
        'Send invite',
      ]),
    )
  })

  it('hide their done entries for everybody', async () => {
    await openBoard('owner', todo('t', ['a', '[x] b', 'c']))
    const middle = onScreen({ x: 200, y: 14 })
    click(middle.x, middle.y)
    fireEvent.click(await screen.findByRole('button', { name: 'Hide done' }))
    await waitFor(() =>
      expect(stored('t')?.data).toMatchObject({ hideDone: true }),
    )
    const drawn = canvas().querySelector('[data-element="t"]')!
    expect(drawn.querySelectorAll('[data-entry]')).toHaveLength(2)
    expect(
      drawn.querySelector('[data-slot="todo-progress"]'),
    ).toHaveTextContent('1 of 3 · 1 hidden')
    expect(screen.getByRole('button', { name: 'Show done' })).toBeVisible()
  })
})

describe('emoji', () => {
  const BODY = '<path fill="#ffcc4d" d="M0 0h36v36H0z"/>'

  beforeEach(() => {
    forgetEmoji()
    forgetEmojiIndex()
    forgetIcons()
    forgetIconIndex()
    server.on('GET', `${EMOJI_BASE}index.json`, {
      groups: ['Smileys & Emotion', 'People & Body', 'Flags'],
      emoji: [
        ['😀', 'grinning face', ['happy', 'smile'], ['grinning'], 0],
        [
          '👋',
          'waving hand',
          ['hello', 'bye'],
          ['wave'],
          1,
          ['👋🏻', '👋🏼', '👋🏽', '👋🏾', '👋🏿'],
        ],
        ['🎉', 'party popper', ['party', 'tada'], ['tada'], 0],
        ['🇩🇪', 'flag: Germany', ['flag'], ['flag_de'], 2],
      ],
    })
    server.on('GET', `${ICON_BASE}index.json`, { categories: [], icons: [] })
    for (const key of ['1f389', '1f44b-1f3fe', '1f1e9-1f1ea']) {
      server.on(
        'GET',
        `${EMOJI_BASE}${key}.svg`,
        () =>
          new Response(
            `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36">${BODY}</svg>`,
          ),
      )
    }
  })

  const picker = () => screen.getByRole('group', { name: 'Emoji and icons' })
  const search = () =>
    within(picker()).getByRole('combobox', { name: 'Search emoji' })
  const list = () => within(picker()).getByRole('listbox', { name: 'Emoji' })
  const option = (name: string) => within(list()).getByRole('option', { name })
  const shown = () =>
    within(list())
      .getAllByRole('option')
      .map((element) => element.getAttribute('aria-label'))
  const drawnEmoji = (id: string) =>
    document.querySelector(`[data-element="${id}"] svg path`)

  it('opens on the emoji tab the first time and places a chosen emoji with a click', async () => {
    withoutSnapping()
    await openBoard()
    key('i')
    expect(
      within(picker()).getByRole('tab', { name: 'Emoji' }),
    ).toHaveAttribute('aria-selected', 'true')
    await screen.findByRole('option', { name: 'Party popper' })
    await waitFor(() => expect(search()).toHaveFocus())

    await userEvent.type(search(), 'tada')
    expect(shown()).toEqual(['Party popper'])
    await userEvent.click(option('Party popper'))
    click(CENTER.x, CENTER.y)

    await waitFor(() =>
      expect(boardServer.live()).toMatchObject([
        {
          type: 'emoji',
          data: { x: -32, y: -32, w: 64, h: 64, emoji: '🎉' },
        },
      ]),
    )
    expect(tool('Select')).toHaveAttribute('aria-pressed', 'true')
    const id = boardServer.live()[0].id
    await waitFor(() =>
      expect(drawnEmoji(id)).toHaveAttribute('fill', '#ffcc4d'),
    )
  })

  it('finds emoji by shortcode and says when nothing is found', async () => {
    await openBoard()
    key('i')
    await screen.findByRole('option', { name: 'Party popper' })
    await userEvent.type(search(), ':wave')
    expect(shown()).toEqual(['Waving hand'])
    await userEvent.clear(search())
    await userEvent.type(search(), 'zebra')
    expect(within(picker()).getByText('No emoji found')).toBeInTheDocument()
  })

  it('places the next emoji in the chosen skin tone and remembers tone, tab and recent emoji', async () => {
    withoutSnapping()
    await openBoard()
    key('i')
    await screen.findByRole('option', { name: 'Waving hand' })
    await userEvent.click(
      within(
        within(picker()).getByRole('radiogroup', { name: 'Skin tone' }),
      ).getByRole('radio', { name: 'Medium-dark skin tone' }),
    )
    await userEvent.click(option('Waving hand'))
    click(CENTER.x, CENTER.y)
    await waitFor(() =>
      expect(boardServer.live()).toMatchObject([
        { type: 'emoji', data: { emoji: '👋🏾' } },
      ]),
    )

    key('i')
    await screen.findByText('Recent')
    expect(shown()[0]).toBe('Waving hand')
    expect(
      within(picker()).getByRole('radio', { name: 'Medium-dark skin tone' }),
    ).toHaveAttribute('aria-checked', 'true')
    expect(JSON.parse(localStorage.getItem(EMOJI_CHOICE_KEY)!)).toMatchObject({
      tab: 'emoji',
      tone: 4,
      recent: ['👋'],
    })
  })

  it('switches to the icons with the tab and keeps the tab for the next time', async () => {
    await openBoard()
    key('i')
    await screen.findByRole('option', { name: 'Party popper' })
    await userEvent.click(within(picker()).getByRole('tab', { name: 'Icons' }))
    expect(
      within(picker()).getByRole('combobox', { name: 'Search icons' }),
    ).toBeInTheDocument()
    expect(JSON.parse(localStorage.getItem(EMOJI_CHOICE_KEY)!)).toMatchObject({
      tab: 'icon',
    })
  })

  it('shows the credit of the emoji set', async () => {
    await openBoard()
    key('i')
    await screen.findByRole('option', { name: 'Party popper' })
    expect(
      within(picker()).getByRole('link', { name: 'Twemoji' }),
    ).toHaveAttribute('href', 'https://github.com/jdecked/twemoji')
    expect(
      within(picker()).getByRole('link', { name: 'CC-BY 4.0' }),
    ).toBeInTheDocument()
  })

  it('offers no colour and no text field for an emoji', async () => {
    await openBoard('owner', emoji('e', { x: -50, y: -50, w: 100, h: 100 }))
    click(CENTER.x, CENTER.y)
    await screen.findByRole('toolbar', { name: 'Selection' })
    expect(
      within(screen.getByRole('toolbar', { name: 'Selection' })).queryByRole(
        'button',
        { name: 'Colour' },
      ),
    ).not.toBeInTheDocument()
    key('Enter')
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  })

  it('draws an emoji it cannot load as a placeholder and keeps it', async () => {
    await openBoard('owner', emoji('e', { emoji: '🫠' }))
    await waitFor(() => expect(drawnEmoji('e')?.getAttribute('d')).toBeTruthy())
    expect(stored('e')?.data).toMatchObject({ emoji: '🫠' })
  })
})

describe('locked elements', () => {
  // A locked shape of 600 by 400 at the origin, with a note on it: the shape's
  // origin lies at (212, 184) on the screen, the note's middle at (362, 334).
  const background = () =>
    shape('bg', { x: 0, y: 0, w: 600, h: 400, locked: true })
  const onTop = () => ({ ...note('n', { x: 100, y: 100 }), z: 2 })
  const badge = (id: string) =>
    document.querySelector<HTMLElement>(`[data-lock-of="${id}"]`)

  it('are selected with a click, offer only what still applies, and show their lock', async () => {
    await openBoard('owner', background(), onTop())

    click(712, 484)

    const bar = screen.getByRole('toolbar', { name: 'Selection' })
    expect(
      within(bar)
        .getAllByRole('button')
        .map((button) => button.getAttribute('aria-label')),
    ).toEqual(['Comments', 'Show to everyone', 'Unlock', 'Duplicate'])
    expect(badge('bg')).toHaveAccessibleName('Unlock')
    expect(document.querySelector('[data-handle]')).toBeNull()

    key('Delete')
    expect(stored('bg')).toBeDefined()
  })

  it('are left out by a frame that starts on them and by "Select all"', async () => {
    await openBoard('owner', background(), onTop())

    drag({ x: 262, y: 234 }, { x: 462, y: 434 })
    key('Delete')
    expect(stored('n')).toBeUndefined()
    expect(stored('bg')?.data).toMatchObject({ x: 0, y: 0 })

    key('z', { ctrlKey: true })
    key('a', { ctrlKey: true })
    key('Delete')
    expect(boardServer.live().map((element) => element.id)).toEqual(['bg'])
  })

  it('are locked with the keys, kept from typing and deleting, and unlocked with their badge', async () => {
    await openBoard('owner', note('a', { text: 'Agenda' }))

    click(CENTER.x, CENTER.y)
    key('L', { ctrlKey: true, shiftKey: true })
    expect(stored('a')?.data).toMatchObject({ locked: true })

    key('Delete')
    fireEvent.doubleClick(canvas(), { clientX: CENTER.x, clientY: CENTER.y })
    drag(CENTER, { x: CENTER.x + 100, y: CENTER.y })
    expect(screen.queryByRole('textbox', { name: 'Text' })).toBeNull()
    expect(stored('a')?.data).toMatchObject({ x: 0, text: 'Agenda' })

    click(CENTER.x, CENTER.y)
    await userEvent.click(badge('a')!)
    expect(stored('a')?.data).not.toHaveProperty('locked')
    expect(document.querySelector('[data-handle]')).not.toBeNull()
  })

  it('show a viewer their lock but offer no unlocking', async () => {
    await openBoard('viewer', note('a', { locked: true }))

    click(CENTER.x, CENTER.y)

    expect(badge('a')).toHaveAccessibleName('Locked')
    expect(screen.queryByRole('button', { name: 'Unlock' })).toBeNull()
    key('L', { ctrlKey: true, shiftKey: true })
    expect(stored('a')?.data).toMatchObject({ locked: true })
  })
})

describe('the eraser', () => {
  /** The pen strokes the server has, with their points. */
  const strokes = () =>
    boardServer
      .live()
      .filter((element) => element.type === 'pen') as PenElement[]

  // A stroke from (-100, 0) to (100, 0) lies centred: from (412, 384) to (612, 384) on the screen.
  const across = () =>
    pen('s', { points: [-100, 0, 100, 0], color: 'red', width: 2 })

  it('is chosen with E, after the pen', async () => {
    await openBoard()

    key('e')

    expect(tool('Eraser')).toHaveAttribute('aria-pressed', 'true')
  })

  it('cuts a stroke in two where it is dragged across, and is one step', async () => {
    await openBoard('owner', across())

    key('e')
    drag({ x: CENTER.x, y: CENTER.y - 30 }, { x: CENTER.x, y: CENTER.y + 30 })

    const pieces = strokes()
    expect(pieces).toHaveLength(2)
    expect(stored('s')).toBeUndefined()
    for (const piece of pieces) {
      expect(piece.data).toMatchObject({ color: 'red', width: 2 })
    }
    const ends = pieces
      .map((piece) => piece.data.points[0])
      .sort((a, b) => a - b)
    expect(ends[0]).toBe(-100)
    expect(ends[1]).toBeGreaterThan(5)

    key('z', { ctrlKey: true })
    expect(strokes()).toHaveLength(1)
    expect((stored('s') as PenElement | undefined)?.data.points).toEqual([
      -100, 0, 100, 0,
    ])

    key('z', { ctrlKey: true, shiftKey: true })
    expect(strokes()).toHaveLength(2)
  })

  it('leaves notes, shapes and locked strokes alone', async () => {
    await openBoard(
      'owner',
      across(),
      pen('locked', { points: [-100, 20, 100, 20], locked: true }),
      note('n', { x: -20, y: 40, w: 40, h: 40 }),
      shape('r', { x: -20, y: -60, w: 40, h: 40 }),
    )

    key('e')
    drag({ x: CENTER.x, y: CENTER.y - 60 }, { x: CENTER.x, y: CENTER.y + 70 })

    expect(stored('locked')).toBeDefined()
    expect(stored('n')).toBeDefined()
    expect(stored('r')).toBeDefined()
    expect(stored('s')).toBeUndefined()
  })

  it('keeps the pieces of ink on their note', async () => {
    await openBoard(
      'owner',
      note('n', { x: -100, y: -50, w: 200, h: 100 }),
      pen('ink', { points: [-80, 0, 80, 0], note: 'n', width: 2 }),
    )

    key('e')
    drag({ x: CENTER.x, y: CENTER.y - 20 }, { x: CENTER.x, y: CENTER.y + 20 })

    const pieces = strokes()
    expect(pieces).toHaveLength(2)
    for (const piece of pieces) {
      expect(piece.data.note).toBe('n')
    }
  })

  it('erases with the eraser end of a stylus while the pen stays chosen', async () => {
    await openBoard('owner', across())

    key('p')
    pointer('pointerDown', CENTER.x, CENTER.y - 30, {
      pointerType: 'pen',
      button: 5,
      buttons: 32,
    })
    pointer('pointerMove', CENTER.x, CENTER.y + 30, {
      pointerType: 'pen',
      buttons: 32,
    })
    pointer('pointerUp', CENTER.x, CENTER.y + 30, {
      pointerType: 'pen',
      button: 5,
    })

    expect(strokes()).toHaveLength(2)
    expect(tool('Pen')).toHaveAttribute('aria-pressed', 'true')
  })

  it('shows its size as a circle under the pointer', async () => {
    await openBoard()

    key('e')
    pointer('pointerMove', 300, 200)

    const circle = document.querySelector<HTMLElement>('[data-eraser-circle]')!
    expect(circle.style.display).toBe('block')
    key('v')
    expect(circle.style.display).toBe('none')
  })

  it('is not offered to viewers', async () => {
    await openBoard('viewer', across())

    key('e')
    drag({ x: CENTER.x, y: CENTER.y - 30 }, { x: CENTER.x, y: CENTER.y + 30 })

    expect(stored('s')).toBeDefined()
  })
})
