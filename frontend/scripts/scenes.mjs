// What is on the boards in the pictures: small scenes made of the same
// elements a person puts on a board.

let count = 0
const element = (type, data) => ({
  id: `e${++count}`,
  type,
  z: count,
  version: 1,
  data,
})
const note = (x, y, color, text) =>
  element('note', { x, y, w: 176, h: 176, color, text })
const shape = (kind, x, y, w, h, color, text, fill = true) =>
  element('shape', { x, y, w, h, shape: kind, color, fill, text })
const text = (x, y, w, size, content, color = 'ink') =>
  element('text', { x, y, w, color, size, text: content })
const pen = (points, color = 'ink', width = 4) =>
  element('pen', { points, color, width })
const arrow = (from, to, color = 'ink') =>
  element('line', {
    from: { x: 0, y: 0, element: from.id },
    to: { x: 0, y: 0, element: to.id },
    color,
    width: 2,
    startHead: false,
    endHead: true,
  })

function sprint() {
  const title = text(0, -86, 520, 'l', 'Sprint 12 planning')
  const underline = pen(
    [2, -30, 60, -24, 130, -31, 210, -25, 290, -30, 352, -26],
    'blue',
    4,
  )
  const ideas = text(0, 14, 200, 'm', 'Ideas')
  const slow = note(0, 64, 'yellow', 'Onboarding feels slow')
  const search = note(196, 64, 'pink', 'Search misses folders')
  const pdf = note(0, 260, 'blue', 'Export as PDF?')
  const invite = note(196, 260, 'green', 'Invite links work well')
  const pick = shape(
    'rectangle',
    500,
    104,
    200,
    96,
    'blue',
    'Pick the top three',
  )
  const fits = shape('diamond', 800, 76, 210, 152, 'orange', 'Fits the sprint?')
  const plan = shape('ellipse', 825, 320, 160, 92, 'green', 'Plan it')
  const backlog = shape('rectangle', 515, 326, 170, 80, 'grey', 'Backlog')
  return {
    elements: [
      title,
      underline,
      ideas,
      slow,
      search,
      pdf,
      invite,
      pick,
      fits,
      plan,
      backlog,
      arrow(search, pick),
      arrow(pick, fits),
      arrow(fits, plan, 'green'),
      arrow(fits, backlog, 'grey'),
    ],
    // What the pictures point at.
    marks: {
      selectedByGrace: fits.id,
      mine: search.id,
      graceAt: { x: 930, y: 196 },
      alanAt: { x: 120, y: 372 },
    },
  }
}

function roadmap() {
  const quarters = ['Q1', 'Q2', 'Q3', 'Q4'].map((name, index) =>
    text(index * 230, -60, 200, 'm', name),
  )
  const steps = [
    shape('rectangle', 0, 0, 190, 84, 'blue', 'Accounts'),
    shape('rectangle', 230, 0, 190, 84, 'blue', 'Sharing'),
    shape('rectangle', 460, 0, 190, 84, 'purple', 'Whiteboard'),
    shape('rectangle', 690, 0, 190, 84, 'green', 'Templates'),
  ]
  const notes = [
    note(8, 140, 'yellow', 'Passkeys'),
    note(468, 140, 'pink', 'Live cursors'),
    note(698, 140, 'green', 'Community ideas'),
  ]
  return {
    elements: [
      ...quarters,
      ...steps,
      ...notes,
      arrow(steps[0], steps[1]),
      arrow(steps[1], steps[2]),
      arrow(steps[2], steps[3]),
    ],
  }
}

function retrospective() {
  const columns = [
    ['Went well', 'green', ['Pairing', 'Fast reviews', 'Demo day']],
    ['To improve', 'pink', ['Late scope', 'Flaky tests']],
    ['Actions', 'blue', ['Fix the tests', 'Plan earlier']],
  ]
  return {
    elements: columns.flatMap(([title, color, cards], column) => [
      text(column * 230, -64, 200, 'm', title),
      ...cards.map((card, row) => note(column * 230, row * 196, color, card)),
    ]),
  }
}

function budget() {
  const total = shape('rectangle', 220, 0, 200, 90, 'ink', 'Budget 2027', false)
  const parts = [
    shape('ellipse', 0, 190, 170, 96, 'blue', 'People'),
    shape('ellipse', 235, 190, 170, 96, 'orange', 'Hosting'),
    shape('ellipse', 470, 190, 170, 96, 'green', 'Events'),
  ]
  return {
    elements: [
      total,
      ...parts,
      ...parts.map((part) => arrow(total, part)),
      note(690, 20, 'yellow', 'Ask for quotes'),
    ],
  }
}

function journey() {
  const stages = ['Hears of us', 'Tries it', 'Invites the team', 'Stays'].map(
    (name, index) =>
      shape(
        'ellipse',
        index * 220,
        index % 2 === 0 ? 0 : 70,
        180,
        96,
        'purple',
        name,
      ),
  )
  return {
    elements: [
      ...stages,
      arrow(stages[0], stages[1]),
      arrow(stages[1], stages[2]),
      arrow(stages[2], stages[3]),
      note(40, 190, 'yellow', 'Where do they hear of us?'),
      note(480, 220, 'orange', 'First board in a minute'),
      pen(
        [0, 440, 120, 420, 260, 446, 400, 424, 540, 444, 700, 420, 840, 440],
        'red',
        4,
      ),
    ],
  }
}

export const scenes = {
  'b-sprint': sprint(),
  'b-roadmap': roadmap(),
  'b-retro': retrospective(),
  'b-budget': budget(),
  'b-journey': journey(),
}
