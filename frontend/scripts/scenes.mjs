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

// The other people in the pictures, as the live state names them.
const grace = {
  accountId: '0b6f8a0e-0000-4000-8000-000000000002',
  name: 'Grace Hopper',
}
const alan = {
  accountId: '0b6f8a0e-0000-4000-8000-000000000003',
  name: 'Alan Turing',
}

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
  const elements = columns.flatMap(([title, color, cards], column) => [
    text(column * 230, -64, 200, 'm', title),
    ...cards.map((card, row) => note(column * 230, row * 196, color, card)),
  ])
  return {
    elements,
    marks: {
      selectedByGrace: elements[1].id,
      graceAt: { x: 720, y: 100 },
      alanAt: { x: 260, y: 520 },
    },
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

// A workshop with the newer elements. The mind map is placed where its layout
// puts it (`layoutOf` in src/whiteboard/mindmap.ts), so that it looks as the
// app draws it; sizes are those of `topicSize`, measured in the browser.
function workshop() {
  let order = 0
  const topic = (text, parent, side, x, y, w, h, color) =>
    element('topic', {
      x,
      y,
      w,
      h,
      text,
      ...(parent ? { parent: parent.id } : {}),
      side,
      order: ++order,
      folded: false,
      ...(color ? { color } : {}),
    })
  const centre = topic('Launch 2027', null, 'right', 0, 0, 164, 50, 'purple')
  const product = topic('Product', centre, 'left', -156, 9, 84, 33, 'blue')
  const marketing = topic(
    'Marketing',
    centre,
    'right',
    236,
    9,
    100,
    33,
    'orange',
  )
  const team = topic('Team', centre, 'up', 49, -81, 66, 33, 'green')
  const budget = topic('Budget', centre, 'down', 43, 98, 79, 33, 'pink')
  const topics = [
    centre,
    product,
    marketing,
    team,
    budget,
    topic('Mobile app', product, 'right', -304, -12, 108, 33),
    topic('Templates', product, 'right', -298, 31, 102, 33),
    topic('Blog post', marketing, 'right', 376, -34, 96, 33),
    topic('Newsletter', marketing, 'right', 376, 9, 106, 33),
    topic('Meetup', marketing, 'right', 376, 52, 82, 33),
    topic('Hire designer', team, 'right', 19, -142, 126, 33),
    topic('Ask for quotes', budget, 'right', 15, 159, 135, 33),
  ]
  const clock = element('timer', {
    x: 620,
    y: -190,
    w: 220,
    h: 130,
    label: 'Brainstorm',
    color: 'white',
    mode: 'countdown',
    seconds: 600,
  })
  const lot = element('parking', {
    x: 620,
    y: -20,
    w: 260,
    h: 180,
    label: 'Done',
    color: 'green',
  })
  const list = element('todo', {
    x: -310,
    y: 250,
    w: 260,
    color: 'yellow',
    title: 'Before the launch',
    hideDone: false,
    entries: [
      { id: 't1', text: 'Book the room', done: true },
      { id: 't2', text: 'Invite the team', done: true },
      { id: 't3', text: 'Print the agenda', done: false },
    ],
  })
  const stacked = (y, color, content) =>
    element('note', {
      x: 0,
      y,
      w: 144,
      h: 144,
      color,
      text: content,
      group: 'g-stack',
      stacked: true,
    })
  const stack = [
    stacked(260, 'pink', 'Price page'),
    stacked(260, 'pink', 'Pricing in euros'),
    stacked(260, 'pink', 'Who decides on the price?'),
  ]
  const demo = element('note', {
    x: 200,
    y: 260,
    w: 144,
    h: 144,
    color: 'blue',
    text: 'Demo on day one',
  })
  const pad = element('pad', { x: 400, y: 260, w: 144, h: 144, color: 'green' })
  const rocket = element('emoji', { x: 620, y: 230, w: 72, h: 72, emoji: '🚀' })
  const idea = element('icon', {
    x: 720,
    y: 230,
    w: 72,
    h: 72,
    icon: 'lightbulb-on-outline',
    color: 'orange',
  })
  return {
    elements: [...topics, clock, lot, list, ...stack, demo, pad, rocket, idea],
    // What the board's live state holds besides its elements.
    init: {
      reactions: [
        {
          element: demo.id,
          emoji: 'thumbs-up',
          people: [grace, alan],
        },
        { element: demo.id, emoji: 'heart', people: [grace] },
      ],
      comments: [
        {
          id: 'c-demo',
          element: demo.id,
          accountId: grace.id,
          name: grace.name,
          text: 'Who prepares the demo board?',
          at: Date.parse('2026-12-11T10:00:00Z'),
        },
      ],
      parkings: [{ element: lot.id, people: [grace, alan] }],
    },
    marks: {
      selectedByGrace: marketing.id,
      graceAt: { x: 700, y: 90 },
      alanAt: { x: 180, y: -100 },
    },
  }
}

export const scenes = {
  'b-sprint': sprint(),
  'b-roadmap': roadmap(),
  'b-retro': retrospective(),
  'b-budget': budget(),
  'b-journey': journey(),
  'b-kickoff': workshop(),
}

/** A note inbox, open for guests, with the notes three of them sent. */
export const inboxScene = (() => {
  const box = element('inbox', {
    x: 0,
    y: 0,
    w: 752,
    h: 568,
    label: 'What should the launch party have?',
    color: 'blue',
  })
  // The grid below the header: cells of 168 with gaps of 16 (src/whiteboard/inbox.ts).
  const cell = (index, color, content, guest) =>
    element('note', {
      x: 16 + (index % 4) * 184,
      y: 200 + Math.floor(index / 4) * 184,
      w: 168,
      h: 168,
      color,
      text: content,
      guest,
    })
  return {
    elements: [
      box,
      cell(0, 'yellow', 'Live music', 'Sam'),
      cell(1, 'pink', 'A photo booth', 'Robin'),
      cell(2, 'yellow', 'Vegan food', 'Sam'),
      cell(3, 'green', 'Start early, end early', 'Kim'),
      cell(4, 'pink', 'Name tags', 'Robin'),
    ],
    init: {
      inboxes: [
        {
          element: box.id,
          open: true,
          url: 'https://boards.example.com/g/k3Jx0cQ2mZ8tR5vN1yB7wD4h',
          closesAt: Date.now() + 2 * 60 * 60 * 1000,
        },
      ],
    },
  }
})()

/** A note pad on an empty board, to tear notes off. */
export const padScene = (() => {
  const pad = element('pad', { x: 0, y: 0, w: 176, h: 176, color: 'yellow' })
  const hint = text(0, -80, 400, 'm', 'Party planning')
  return { elements: [hint, pad], marks: { pad: pad.id } }
})()

/** The sprint board as it grew: one element a step, ten minutes apart. */
export const timeLapse = {
  steps: scenes['b-sprint'].elements,
  at: (step) =>
    new Date(Date.parse('2026-12-10T09:00:00Z') + step * 600_000).toISOString(),
}

/**
 * A table sorting the notes of a project into three columns. Notes and table
 * are stored where the layout puts them (`tableWrites` in
 * src/whiteboard/tableLayout.ts).
 */
export const tableScene = (() => {
  const table = element('table', {
    x: 0,
    y: 0,
    w: 1008,
    h: 384,
    color: 'blue',
    columns: [
      { id: 'c-todo', name: 'To do' },
      { id: 'c-doing', name: 'Doing' },
      { id: 'c-done', name: 'Done' },
    ],
    rows: [],
  })
  let order = 0
  const sorted = (column, x, y, color, content) =>
    element('note', {
      x,
      y,
      w: 144,
      h: 144,
      color,
      text: content,
      cell: { table: table.id, column, order: ++order },
    })
  return {
    elements: [
      text(0, -90, 600, 'l', 'Launch party'),
      table,
      sorted('c-todo', 16, 64, 'yellow', 'Write the agenda'),
      sorted('c-todo', 176, 64, 'pink', 'Book a photographer'),
      sorted('c-todo', 16, 224, 'yellow', 'Order name tags'),
      sorted('c-doing', 352, 64, 'blue', 'Invite the press'),
      sorted('c-doing', 512, 64, 'green', 'Design the poster'),
      sorted('c-done', 688, 64, 'green', 'Pick the date'),
      sorted('c-done', 848, 64, 'green', 'Find a venue'),
      sorted('c-done', 688, 224, 'orange', 'Set the budget'),
    ],
  }
})()

/**
 * A retrospective after the vote: sticky notes with dots from a pool, and a mood
 * meter in an anonymous area. Its elements have ids like those of the app, so that
 * an answer of the assistant can point to them (src/whiteboard/assistantPointers.ts).
 */
export const votingScene = (() => {
  let serial = 0
  const uuid = () =>
    `5c0e7a11-0000-4000-8000-${String(++serial).padStart(12, '0')}`
  const made = (type, data) => ({
    id: uuid(),
    type,
    z: serial,
    version: 1,
    data,
  })
  const card = (column, row, color, content) =>
    made('note', {
      x: column * 196,
      y: row * 196,
      w: 176,
      h: 176,
      color,
      text: content,
    })
  const title = made('text', {
    x: 0,
    y: -96,
    w: 640,
    color: 'ink',
    size: 'l',
    text: 'Retro: what do we fix first?',
  })
  const builds = card(0, 0, 'yellow', 'Builds take 20 minutes')
  const flaky = card(1, 0, 'pink', 'Flaky end-to-end tests')
  const meetings = card(2, 0, 'blue', 'Too many meetings')
  const criteria = card(0, 1, 'yellow', 'Unclear acceptance criteria')
  const pairing = card(1, 1, 'green', 'Pairing helped a lot')
  const reviews = card(2, 1, 'orange', 'Reviews wait for days')
  // The dots lie in a row along the bottom of their note, a little apart.
  const dots = []
  const vote = (on, colors) =>
    colors.forEach((color, index) =>
      dots.push(
        made('dot', {
          x: on.data.x + 14 + index * 30,
          y: on.data.y + on.data.h - 50,
          w: 36,
          h: 36,
          color,
        }),
      ),
    )
  const area = made('room', {
    x: 640,
    y: 116,
    w: 520,
    h: 256,
    label: 'Mood check',
    color: 'purple',
    anonymous: true,
  })
  area.z = 0
  const pool = made('dotpool', {
    x: 640,
    y: -60,
    w: 176,
    h: 140,
    colors: ['blue', 'orange'],
  })
  const mood = made('mood', {
    x: 680,
    y: 196,
    w: 440,
    h: 150,
    votes: [36, 52, 61, 64, 70, 79, 88].map((value, index) => ({
      key: `${index + 1}`.padStart(32, 'a'),
      value,
    })),
  })
  vote(builds, ['blue', 'blue', 'orange', 'blue', 'orange'])
  vote(flaky, ['orange', 'blue', 'blue', 'blue'])
  vote(meetings, ['blue', 'orange'])
  vote(criteria, ['orange', 'blue', 'orange'])
  vote(reviews, ['blue'])
  return {
    elements: [
      area,
      title,
      builds,
      flaky,
      meetings,
      criteria,
      pairing,
      reviews,
      pool,
      mood,
      ...dots,
    ],
    marks: {
      builds,
      flaky,
      criteria,
      meetings,
      pairing,
      reviews,
      pool,
      mood,
      area,
    },
  }
})()

/**
 * Elements with ids as the server makes them, for the videos of the newer
 * workshop tools: dots, mood meters, anonymous areas, rooms and the assistant.
 */
function maker(prefix) {
  let serial = 0
  const made = (type, data) => {
    serial += 1
    return {
      id: `${prefix}-0000-4000-8000-${String(serial).padStart(12, '0')}`,
      type,
      z: serial,
      version: 1,
      data,
    }
  }
  const card = (x, y, color, content) =>
    made('note', { x, y, w: 176, h: 176, color, text: content })
  const heading = (x, y, w, content) =>
    made('text', { x, y, w, color: 'ink', size: 'l', text: content })
  return { made, card, heading }
}

/** Six retro notes and a pool of blue and orange dots, before anybody voted. */
export const dotScene = (() => {
  const { made, card, heading } = maker('5c0e7a12')
  const title = heading(0, -96, 640, 'Retro: what do we fix first?')
  const notes = [
    card(0, 0, 'yellow', 'Builds take 20 minutes'),
    card(196, 0, 'pink', 'Flaky end-to-end tests'),
    card(392, 0, 'blue', 'Too many meetings'),
    card(0, 196, 'yellow', 'Unclear acceptance criteria'),
    card(196, 196, 'green', 'Pairing helped a lot'),
    card(392, 196, 'orange', 'Reviews wait for days'),
  ]
  const pool = made('dotpool', {
    x: 620,
    y: 100,
    w: 176,
    h: 140,
    colors: ['blue', 'orange'],
  })
  /** A dot as another person pulls it, in a row along the bottom of a note. */
  let dots = 0
  const dot = (on, index, color) => {
    dots += 1
    return {
      id: `5c0e7a12-0000-4000-9000-${String(dots).padStart(12, '0')}`,
      type: 'dot',
      z: 100 + dots,
      version: 1,
      data: {
        x: on.data.x + 14 + index * 30,
        y: on.data.y + on.data.h - 50,
        w: 36,
        h: 36,
        color,
      },
    }
  }
  return {
    elements: [title, ...notes, pool],
    marks: {
      notes,
      pool,
      dot,
      graceAt: { x: 900, y: 40 },
      alanAt: { x: 820, y: 420 },
    },
  }
})()

/** An anonymous mood meter with three answers already in. */
export const moodScene = (() => {
  const { made, heading } = maker('5c0e7a13')
  const title = heading(0, -110, 640, 'How did the sprint feel?')
  const meter = made('mood', {
    x: 0,
    y: 0,
    w: 720,
    h: 240,
    votes: [42, 58, 71].map((value, index) => ({
      key: `${index + 1}`.padStart(32, 'b'),
      value,
    })),
  })
  return {
    elements: [title, meter],
    marks: {
      meter,
      graceAt: { x: 600, y: -70 },
      alanAt: { x: -40, y: 300 },
    },
  }
})()

/** Ideas on a board, with room beside them for an anonymous area. */
export const anonymousScene = (() => {
  const { card, heading } = maker('5c0e7a14')
  const title = heading(0, -96, 760, 'Team health check')
  const notes = [
    card(0, 0, 'green', 'Great support from the team'),
    card(0, 196, 'yellow', 'Clear goals this quarter'),
  ]
  return {
    elements: [title, ...notes],
    marks: {
      notes,
      area: { x: 214, y: -20, w: 540, h: 400 },
      graceAt: { x: 800, y: 330 },
      alanAt: { x: 810, y: 50 },
    },
  }
})()

/** Three rooms for a design sprint, each with its task. */
export const breakoutScene = (() => {
  const { made, card, heading } = maker('5c0e7a15')
  const title = heading(
    0,
    -120,
    1200,
    'Design sprint: three ideas, three teams',
  )
  const rooms = ['Onboarding', 'Pricing', 'Mobile app'].map((label, index) => {
    const room = made('room', {
      x: index * 640,
      y: 0,
      w: 600,
      h: 460,
      label,
      color: ['blue', 'green', 'orange'][index],
    })
    room.z = 0
    return room
  })
  const tasks = [
    card(40, 70, 'yellow', 'Sketch the first five minutes'),
    card(680, 70, 'yellow', 'Three price plans, one page'),
    card(1320, 70, 'yellow', 'What does the phone do first?'),
  ]
  return {
    elements: [...rooms, title, ...tasks],
    marks: {
      rooms,
      tasks,
      graceAt: { x: 900, y: 600 },
      alanAt: { x: 300, y: 620 },
      othersAt: {
        c4: { x: 1500, y: 640 },
        c5: { x: 640, y: 680 },
        c6: { x: 1200, y: 600 },
      },
    },
  }
})()

/** The retro with its dots, before the assistant turns the winners into actions. */
export const assistantScene = (() => {
  const { made, card, heading } = maker('5c0e7a16')
  const title = heading(0, -96, 640, 'Retro: what do we fix first?')
  const builds = card(0, 0, 'yellow', 'Builds take 20 minutes')
  const flaky = card(196, 0, 'pink', 'Flaky end-to-end tests')
  const meetings = card(392, 0, 'blue', 'Too many meetings')
  const criteria = card(0, 196, 'yellow', 'Unclear acceptance criteria')
  const pairing = card(196, 196, 'green', 'Pairing helped a lot')
  const reviews = card(392, 196, 'orange', 'Reviews wait for days')
  const dots = []
  const vote = (on, colors) =>
    colors.forEach((color, index) =>
      dots.push(
        made('dot', {
          x: on.data.x + 14 + index * 30,
          y: on.data.y + on.data.h - 50,
          w: 36,
          h: 36,
          color,
        }),
      ),
    )
  vote(builds, ['blue', 'blue', 'orange', 'blue', 'orange'])
  vote(flaky, ['orange', 'blue', 'blue', 'blue'])
  vote(meetings, ['blue', 'orange'])
  vote(criteria, ['orange', 'blue', 'orange'])
  vote(reviews, ['blue'])
  /** The actions the assistant writes, below the notes they answer. */
  const actionsTitle = {
    ...heading(0, 392, 640, 'Actions'),
    id: '5c0e7a16-0000-4000-9000-000000000001',
    z: 200,
  }
  const actions = [
    [builds, 'Cache the dependencies in CI'],
    [flaky, 'Quarantine flaky tests, fix one a day'],
    [criteria, 'Write acceptance criteria in refinement'],
  ].map(([on, content], index) => ({
    id: `5c0e7a16-0000-4000-9000-00000000000${index + 2}`,
    type: 'note',
    z: 201 + index,
    version: 1,
    data: {
      x: index * 196,
      y: 456,
      w: 176,
      h: 176,
      color: 'green',
      text: content,
    },
    on,
  }))
  return {
    elements: [
      title,
      builds,
      flaky,
      meetings,
      criteria,
      pairing,
      reviews,
      ...dots,
    ],
    marks: { builds, flaky, criteria, actionsTitle, actions },
  }
})()
