// Retakes the pictures and the short videos of the app that the README and the
// product website show. Run it with `npm run screenshots` after the look of the
// app has changed.
//
// It serves the built app and opens it in Chromium. The server's answers are
// mocked: a build from source with one person signed in and a handful of boards, so
// no backend is needed. The boards hold the scenes of `scenes.mjs`; their preview
// pictures on the tiles are the ones the app itself makes when a board is left.

import { createHash } from 'node:crypto'
import { mkdir, rm } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

import { chromium } from '@playwright/test'
import { preview } from 'vite'

import {
  anonymousScene,
  assistantScene,
  breakoutScene,
  dotScene,
  inboxScene,
  moodScene,
  padScene,
  scenes,
  tableScene,
  timeLapse,
  votingScene,
} from './scenes.mjs'

const readme = fileURLToPath(
  new URL('../../docs/screenshots/', import.meta.url),
)
const website = fileURLToPath(new URL('../../website/assets/', import.meta.url))

const wide = { width: 1280, height: 800 }
const phone = { width: 390, height: 780 }
const video = { width: 960, height: 600 }

const shots = [
  {
    file: `${readme}board.png`,
    viewport: wide,
    path: '/b/b-sprint',
    people: true,
  },
  {
    file: `${readme}board-editing.png`,
    viewport: wide,
    path: '/b/b-sprint',
    editing: true,
  },
  {
    file: `${readme}phone-board.png`,
    viewport: phone,
    path: '/b/b-sprint',
    people: true,
  },
  { file: `${readme}boards.png`, viewport: wide, path: '/' },
  {
    file: `${readme}board-settings.png`,
    viewport: wide,
    path: '/',
    boardSettings: 'Sprint planning',
  },
  {
    file: `${readme}sign-in.png`,
    viewport: wide,
    path: '/sign-in',
    anonymous: true,
  },
  { file: `${readme}settings-glass.png`, viewport: wide, path: '/settings' },
  {
    file: `${readme}settings-plain.png`,
    viewport: wide,
    path: '/settings',
    glass: false,
  },
  { file: `${readme}phone-boards.png`, viewport: phone, path: '/' },
  {
    file: `${readme}phone-navigation.png`,
    viewport: phone,
    path: '/',
    navigation: true,
  },
  {
    file: `${website}app-board-wide.png`,
    viewport: { width: 1200, height: 720 },
    path: '/b/b-sprint',
    people: true,
  },
  {
    file: `${website}app-boards-wide.png`,
    viewport: { width: 1200, height: 720 },
    path: '/',
  },
  {
    file: `${website}app-workshop-wide.png`,
    viewport: { width: 1200, height: 720 },
    path: '/b/b-kickoff',
    people: true,
  },
  {
    file: `${website}app-boards-dark.png`,
    viewport: { width: 1200, height: 720 },
    path: '/',
    scheme: 'dark',
    language: 'de',
  },
  {
    file: `${website}app-boards-phone.png`,
    viewport: { width: 390, height: 720 },
    path: '/',
    glass: false,
  },
  {
    file: `${website}app-sharing.png`,
    viewport: { width: 1200, height: 720 },
    path: '/',
    boardSettings: 'Sprint planning',
  },
  {
    file: `${website}app-guest-links.png`,
    viewport: { width: 1200, height: 720 },
    path: '/',
    boardSettings: 'Sprint planning',
    guestLinks: true,
    act: async (page) => {
      await page.getByRole('button', { name: 'Remove Kim' }).waitFor()
      await page
        .getByRole('heading', { name: 'Guest links', exact: true })
        .evaluate((heading) => {
          heading.scrollIntoView({ block: 'start' })
          // A little room above the heading, inside the dialog that scrolls.
          let box = heading.parentElement
          while (box && box.scrollTop === 0) box = box.parentElement
          if (box) box.scrollTop -= 28
        })
    },
  },
  {
    file: `${website}app-sign-in.png`,
    viewport: { width: 1200, height: 720 },
    path: '/sign-in',
    anonymous: true,
  },
  {
    file: `${website}app-comments.png`,
    viewport: { width: 1200, height: 720 },
    path: '/b/b-kickoff',
    people: true,
    act: async (page) => {
      await page.getByRole('button', { name: '1 comment' }).click()
      await page.getByText('Who prepares the demo board?').waitFor()
    },
  },
  {
    file: `${website}app-picker.png`,
    viewport: { width: 1200, height: 720 },
    path: '/b/b-sprint',
    act: async (page) => {
      await page.keyboard.press('i')
      await page
        .getByRole('listbox', { name: 'Emoji' })
        .getByRole('option')
        .first()
        .waitFor()
      await page.waitForTimeout(800)
    },
  },
  {
    file: `${website}app-inbox.png`,
    viewport: { width: 1200, height: 720 },
    path: '/b/b-offer',
    scene: inboxScene,
  },
  {
    file: `${website}app-table.png`,
    viewport: { width: 1200, height: 720 },
    path: '/b/b-offer',
    scene: tableScene,
  },
  {
    file: `${website}app-voting.png`,
    viewport: { width: 1200, height: 720 },
    path: '/b/b-retro',
    scene: votingScene,
  },
  {
    file: `${website}app-assistant.png`,
    viewport: { width: 1440, height: 864 },
    path: '/b/b-retro',
    scene: votingScene,
    assistant: true,
    act: async (page) => {
      // The board a little smaller and to the left, so that the panel leaves it in sight.
      await page.getByRole('button', { name: 'Zoom out' }).click()
      await page.waitForTimeout(300)
      const area = page.locator(`[data-element="${votingScene.marks.area.id}"]`)
      await page.mouse.move(600, 500)
      for (let tries = 0; tries < 6; tries++) {
        const box = await area.boundingBox()
        const over = box.x + box.width - 975
        if (Math.abs(over) < 8) break
        await page.mouse.wheel(over, 0)
        await page.waitForTimeout(300)
      }
      await page.getByRole('button', { name: 'AI assistant' }).click()
      await page.getByRole('button', { name: 'Mark the winners' }).waitFor()
      // The answer about the votes from its heading, with its pointers to the notes.
      await page
        .getByRole('heading', { name: 'Most votes' })
        .evaluate((heading) => {
          heading.scrollIntoView({ block: 'start' })
          let box = heading.parentElement
          while (box && box.scrollTop === 0) box = box.parentElement
          if (box) box.scrollTop -= 64
        })
      await page.waitForTimeout(400)
    },
  },
  {
    file: `${website}app-assistants.png`,
    viewport: { width: 1200, height: 720 },
    path: '/settings',
    act: async (page) => {
      await page.getByText('Claude', { exact: true }).waitFor()
      await page
        .getByRole('heading', { name: 'Assistants', exact: true })
        .evaluate((heading) => heading.scrollIntoView({ block: 'start' }))
    },
  },
  {
    file: `${website}app-connect.png`,
    viewport: { width: 1200, height: 720 },
    path: '/connect/r-claude',
    act: async (page) => {
      await page.getByRole('button', { name: 'Allow' }).waitFor()
    },
  },
  {
    file: `${website}app-guest-phone.png`,
    viewport: { width: 390, height: 720 },
    path: '/g/open-token',
    anonymous: true,
    guest: true,
    act: async (page) => {
      await page.getByText('What should the launch party have?').waitFor()
      await page.getByRole('textbox').fill('Sam')
      await page.getByRole('button', { name: 'Continue' }).click()
      await page.getByPlaceholder('Write a note…').fill('A karaoke corner')
    },
  },
  {
    file: `${website}app-settings.png`,
    viewport: { width: 1200, height: 720 },
    path: '/settings',
    act: async (page) => {
      await page.getByText(passkeys[0].name).waitFor()
      await page
        .getByRole('heading', { name: 'Appearance', exact: true })
        .evaluate((heading) => heading.scrollIntoView({ block: 'start' }))
    },
  },
  // Short videos: each starts once the page is ready and shows one feature.
  {
    file: `${website}video-mind-map.webm`,
    viewport: video,
    path: '/b/b-offer',
    record: async (page, live, hand) => {
      await hand.clickOn(page.getByRole('button', { name: 'Mind map' }))
      await hand.click(480, 330)
      await page.keyboard.type('Launch 2027', { delay: 70 })
      await page.keyboard.press('Tab')
      await page.keyboard.type('Product', { delay: 70 })
      await page.keyboard.press('Tab')
      await page.keyboard.type('Mobile app', { delay: 70 })
      await page.keyboard.press('Enter')
      await page.keyboard.type('Templates', { delay: 70 })
      await page.keyboard.press('Escape')
      await hand.clickOn(page.getByText('Launch 2027', { exact: true }))
      await page.keyboard.press('Tab')
      await page.keyboard.type('Marketing', { delay: 70 })
      await page.keyboard.press('Enter')
      await page.keyboard.type('Team', { delay: 70 })
      await page.keyboard.press('Enter')
      await page.keyboard.type('Budget', { delay: 70 })
      await page.keyboard.press('Escape')
      // Marks make pros and cons of the topics.
      const mark = async (topic, name) => {
        await hand.clickOn(page.getByText(topic, { exact: true }))
        await hand.clickOn(page.getByRole('button', { name: 'Mark' }))
        await hand.clickOn(page.getByLabel(name, { exact: true }))
        await page.waitForTimeout(400)
      }
      await mark('Mobile app', 'Thumbs up')
      await mark('Templates', 'Idea')
      await mark('Budget', 'Warning')
      await hand.click(140, 520)
      await page.waitForTimeout(1500)
    },
  },
  {
    file: `${website}video-together.webm`,
    viewport: video,
    path: '/b/b-retro',
    people: true,
    pointer: { x: 840, y: 470 },
    record: async (page, live, hand) => {
      // Grace walks over to the empty column and writes a note; Alan likes it.
      await live.glide('c2', 470, 330, 1100)
      await live.glide('c2', 440, 380, 400)
      const note = (text) =>
        live.add('c2', {
          id: 'e-live',
          type: 'note',
          z: 100,
          version: 1,
          data: { x: 460, y: 392, w: 176, h: 176, color: 'blue', text },
        })
      note('')
      for (const text of [
        'R',
        'Re',
        'Rel',
        'Rele',
        'Releas',
        'Release',
        'Release ',
        'Release on',
        'Release on time',
      ]) {
        await page.waitForTimeout(140)
        note(text)
      }
      await live.glide('c2', 640, 300, 700)
      await live.glide('c3', 540, 490, 900)
      live.react('e-live', 'heart', [{ accountId: 'a3', name: 'Alan Turing' }])
      await page.waitForTimeout(900)
      // Live reactions rise on every screen; Ada answers with applause.
      live.say({ type: 'live', by: 'c2', emoji: '🎉' })
      await page.waitForTimeout(300)
      live.say({ type: 'live', by: 'c3', emoji: '👍' })
      await hand.clickOn(page.getByRole('button', { name: 'Send a reaction' }))
      const applause = page.getByRole('button', { name: 'Applause' })
      await hand.clickOn(applause)
      await page.waitForTimeout(250)
      await hand.clickOn(applause)
      await page.waitForTimeout(2500)
    },
  },
  {
    file: `${website}video-note-pad.webm`,
    viewport: video,
    path: '/b/b-offer',
    scene: padScene,
    record: async (page, live, hand) => {
      const pad = await page
        .locator(`[data-element="${padScene.marks.pad}"]`)
        .boundingBox()
      const sheet = { x: pad.x + pad.width / 2, y: pad.y + pad.height / 2 }
      const tear = async (to, text) => {
        await hand.drag(sheet, to)
        await page.keyboard.type(text, { delay: 60 })
        await page.keyboard.press('Escape')
        await page.waitForTimeout(300)
      }
      await tear({ x: sheet.x + 260, y: sheet.y - 60 }, 'Book the room')
      await tear({ x: sheet.x + 470, y: sheet.y - 60 }, 'Order pizza')
      // Torn onto a note, the new note goes onto its stack.
      await tear({ x: sheet.x + 470, y: sheet.y - 60 }, 'Vegan pizza too')
      await hand.click(140, 520)
      await page.waitForTimeout(1500)
    },
  },
  {
    file: `${website}video-time-machine.webm`,
    viewport: video,
    path: '/b/b-sprint',
    history: true,
    record: async (page, live, hand) => {
      await hand.clickOn(page.getByRole('button', { name: /, board menu$/ }))
      await hand.clickOn(page.getByRole('menuitem', { name: 'History' }))
      const machine = page.getByRole('group', { name: 'Time machine' })
      await machine.waitFor()
      await machine.getByRole('slider', { name: 'Step' }).focus()
      await page.keyboard.press('Home')
      await page.waitForTimeout(600)
      await hand.clickOn(machine.getByRole('button', { name: 'Play' }))
      await page
        .getByTestId('history-step')
        .getByText(`Step ${timeLapse.steps.length} of`)
        .waitFor({ timeout: 30000 })
      await page.waitForTimeout(1500)
    },
  },
  {
    file: `${website}video-highlight.webm`,
    viewport: video,
    path: '/b/b-kickoff',
    people: true,
    pointer: { x: 620, y: 420 },
    act: async (page) => {
      // Ada looks at a part of the board close up.
      for (let step = 0; step < 4; step++) {
        await page.getByRole('button', { name: 'Zoom in' }).click()
      }
      await page.waitForTimeout(800)
    },
    record: async (page, live, hand) => {
      // Grace shows a part of the board that is out of Ada's view.
      const far = scenes['b-kickoff'].elements
        .filter((element) => element.type === 'note')
        .sort((a, b) => b.data.x - a.data.x)[0]
      await page.waitForTimeout(600)
      live.say({ type: 'highlight', by: 'c2', ids: [far.id] })
      const jump = page.getByRole('button', { name: 'Jump there' })
      await jump.waitFor()
      await page.waitForTimeout(1200)
      await hand.clickOn(jump)
      await page.waitForTimeout(3000)
    },
  },
  {
    file: `${website}video-chat.webm`,
    viewport: video,
    path: '/b/b-retro',
    people: true,
    pointer: { x: 700, y: 420 },
    record: async (page, live, hand) => {
      // Grace writes while the chat is closed: the button counts the new message.
      await page.waitForTimeout(500)
      live.chat(grace, 'Shall we vote on the actions now?')
      await page.waitForTimeout(1200)
      await hand.clickOn(page.getByRole('button', { name: /^Chat, 1 new/ }))
      const field = page.getByPlaceholder('Write a message…')
      await field.waitFor()
      await page.waitForTimeout(500)
      await hand.clickOn(field)
      await page.keyboard.type('Yes, three dots each', { delay: 60 })
      await page.keyboard.press('Enter')
      await page.waitForTimeout(900)
      live.chat(alan, 'Starting a timer for five minutes ⏱️')
      await page.waitForTimeout(900)
      live.chat(sam, 'Can guests vote too?')
      await page.waitForTimeout(800)
      await page.keyboard.type('Of course, Sam 🙂', { delay: 60 })
      await page.keyboard.press('Enter')
      await page.waitForTimeout(2000)
    },
  },
  {
    file: `${website}video-table.webm`,
    viewport: video,
    path: '/b/b-offer',
    scene: tableScene,
    pointer: { x: 700, y: 520 },
    record: async (page, live, hand) => {
      const move = async (text, column, x) => {
        const note = await centreOfNote(page, text)
        const target = await hand.centreOf(
          page.getByText(column, { exact: true }),
        )
        await hand.drag(
          note,
          { x: target.x + x, y: note.y + 30 },
          {
            x: target.x + x,
            y: note.y,
            ms: 300,
          },
        )
        await page.waitForTimeout(600)
      }
      await move('Invite the press', 'Done', 40)
      await move('Write the agenda', 'Doing', 140)
      await move('Order name tags', 'Doing', 40)
      await hand.click(880, 560)
      await page.waitForTimeout(1500)
    },
  },
  {
    file: `${website}video-draw.webm`,
    viewport: video,
    path: '/b/b-offer',
    scene: { elements: [] },
    pointer: { x: 700, y: 420 },
    record: async (page, live, hand) => {
      const tool = (name) =>
        hand.clickOn(page.getByRole('button', { name, exact: true }))
      await tool('Shape')
      await hand.drag({ x: 180, y: 220 }, { x: 340, y: 320 })
      await page.keyboard.press('Enter')
      await page.keyboard.type('Idea', { delay: 70 })
      await page.keyboard.press('Escape')
      await tool('Shape')
      await hand.drag({ x: 560, y: 220 }, { x: 720, y: 320 })
      await page.keyboard.press('Enter')
      await page.keyboard.type('Prototype', { delay: 70 })
      await page.keyboard.press('Escape')
      await tool('Arrow')
      await hand.drag({ x: 300, y: 270 }, { x: 610, y: 270 })
      await page.keyboard.press('Escape')
      await tool('Pen')
      const loop = []
      for (let step = 0; step <= 40; step++) {
        const angle = -Math.PI / 2 + (step / 40) * Math.PI * 2.15
        loop.push({
          x: 640 + Math.cos(angle) * 120,
          y: 270 + Math.sin(angle) * 85,
          ms: 30,
        })
      }
      await hand.drag(loop[0], ...loop.slice(1))
      await tool('Select')
      // Arrows stay connected when a shape moves.
      await hand.drag({ x: 230, y: 300 }, { x: 260, y: 450, ms: 900 })
      await hand.click(880, 540)
      await page.waitForTimeout(1500)
    },
  },
  {
    file: `${website}video-emoji-search.webm`,
    viewport: video,
    path: '/b/b-offer',
    scene: { elements: [] },
    language: 'de',
    pointer: { x: 700, y: 420 },
    record: async (page, live, hand) => {
      // German words find emoji: Herz the hearts, Rakete the rocket.
      const search = page.getByRole('combobox').first()
      const place = async (word, x, y) => {
        await hand.clickOn(
          page.getByRole('button', { name: 'Emoji und Symbole', exact: true }),
        )
        await hand.clickOn(search)
        await page.keyboard.press('ControlOrMeta+a')
        await page.keyboard.type(word, { delay: 120 })
        await page.waitForTimeout(700)
        await hand.clickOn(
          page.getByRole('listbox').getByRole('option').first(),
        )
        await hand.click(x, y)
        await page.waitForTimeout(500)
      }
      await place('herz', 700, 230)
      await place('rakete', 820, 420)
      await page.waitForTimeout(1500)
    },
  },
  {
    file: `${website}video-dot-voting.webm`,
    viewport: video,
    path: '/b/b-retro',
    scene: dotScene,
    people: true,
    pointer: { x: 760, y: 470 },
    record: async (page, live, hand) => {
      // Ada pulls dots out of the pool; the others vote at the same time, unseen.
      const { pool, notes, dot } = dotScene.marks
      const box = await page
        .locator(`[data-element="${pool.id}"]`)
        .boundingBox()
      const pile = (index) => ({
        x: box.x + (box.width / 2) * (index + 0.5),
        y: box.y + box.height * 0.62,
      })
      // A dot lands on a free place in the row along the bottom of its note.
      const zoom = box.width / pool.data.w
      const pull = async (from, on, index) => {
        const note = await page
          .locator(`[data-element="${notes[on].id}"]`)
          .boundingBox()
        await hand.drag(from, {
          x: note.x + (32 + index * 30) * zoom,
          y: note.y + 144 * zoom,
          ms: 700,
        })
        await page.waitForTimeout(250)
      }
      const theirs = async (by, on, index, color) => {
        live.hide(by)
        live.add(by, dot(notes[on], index, color))
        await page.waitForTimeout(350)
      }
      await page.waitForTimeout(400)
      await theirs('c2', 1, 0, 'orange')
      await pull(pile(0), 0, 0)
      await theirs('c3', 0, 1, 'blue')
      await theirs('c2', 3, 0, 'orange')
      await pull(pile(0), 1, 1)
      await theirs('c3', 1, 2, 'blue')
      await theirs('c2', 0, 2, 'orange')
      await pull(pile(1), 0, 3)
      await theirs('c3', 2, 0, 'blue')
      await theirs('c2', 1, 3, 'orange')
      await hand.click(870, 470)
      await live.glide('c2', 820, 150, 600)
      await live.glide('c3', 700, 520, 600)
      await hand.glide(880, 560)
      await page.waitForTimeout(1500)
    },
  },
  {
    file: `${website}video-mood-meter.webm`,
    viewport: video,
    path: '/b/b-retro',
    scene: moodScene,
    people: true,
    pointer: { x: 760, y: 520 },
    record: async (page, live, hand) => {
      // The others answer, unseen: only their sliders arrive.
      const { meter } = moodScene.marks
      let others = 0
      const answer = async (value) => {
        others += 1
        const now = live.stored(meter.id)
        const votes = [
          ...now.data.votes,
          { key: `${others}`.padStart(32, 'c'), value },
        ]
        live.add('c2', { ...now, data: { ...now.data, votes } })
        await page.waitForTimeout(700)
      }
      await page.waitForTimeout(500)
      await answer(64)
      await answer(35)
      const box = await page.locator('[data-mood-scale]').boundingBox()
      const at = (value) => ({
        x: box.x + box.height / 2 + ((box.width - box.height) * value) / 100,
        y: box.y + box.height / 2,
      })
      // Ada answers, thinks again and drags her slider a little further.
      const first = at(60)
      await hand.click(first.x, first.y)
      await page.waitForTimeout(700)
      const last = at(82)
      await hand.drag(first, { ...last, ms: 700 })
      await page.waitForTimeout(500)
      await answer(77)
      await answer(88)
      await hand.glide(860, 540)
      await page.waitForTimeout(1500)
    },
  },
  {
    file: `${website}video-anonymous-area.webm`,
    viewport: video,
    path: '/b/b-retro',
    scene: anonymousScene,
    people: true,
    pointer: { x: 760, y: 500 },
    record: async (page, live, hand) => {
      // Ada draws an anonymous area beside the notes.
      const { notes, area } = anonymousScene.marks
      const first = await page
        .locator(`[data-element="${notes[0].id}"]`)
        .boundingBox()
      const zoom = first.width / notes[0].data.w
      const screen = (x, y) => ({
        x: first.x + x * zoom,
        y: first.y + y * zoom,
      })
      await hand.clickOn(
        page
          .getByRole('toolbar', { name: 'Tools' })
          .getByRole('button', { name: 'Anonymous area', exact: true }),
      )
      await hand.drag(screen(area.x, area.y), {
        ...screen(area.x + area.w, area.y + area.h),
        ms: 800,
      })
      await page.keyboard.press('Escape')
      await hand.glide(900, 160)
      // Grace and Alan walk into it: their pointers are gone while they write there.
      const write = async (by, id, x, y, color, words) => {
        const note = (text) =>
          live.add(by, {
            id,
            type: 'note',
            z: 100,
            version: 1,
            data: { x, y, w: 176, h: 176, color, text },
          })
        note('')
        for (let length = 2; length < words.length; length += 2) {
          await page.waitForTimeout(90)
          note(words.slice(0, length))
        }
        note(words)
      }
      await live.glide('c2', 600, 260, 900)
      live.hide('c2')
      await page.waitForTimeout(400)
      await write(
        'c2',
        '5c0e7a14-0000-4000-9000-000000000001',
        250,
        90,
        'pink',
        'Too much overtime lately',
      )
      await live.glide('c3', 660, 110, 700)
      live.hide('c3')
      await page.waitForTimeout(400)
      await write(
        'c3',
        '5c0e7a14-0000-4000-9000-000000000002',
        460,
        110,
        'blue',
        'Roles in the new team are unclear',
      )
      await page.waitForTimeout(700)
      // Out again, Grace is seen where she leaves it.
      await live.glide('c2', 770, 330, 16)
      await live.glide('c2', 840, 290, 700)
      await page.waitForTimeout(1500)
    },
  },
  {
    file: `${website}video-breakout-rooms.webm`,
    viewport: video,
    path: '/b/b-kickoff',
    scene: breakoutScene,
    people: true,
    crowd: [
      {
        id: 'c4',
        accountId: null,
        guestId: 'sam',
        name: 'Sam',
        color: 4,
        guest: true,
      },
      {
        id: 'c5',
        accountId: null,
        guestId: 'kim',
        name: 'Kim',
        color: 8,
        guest: true,
      },
      {
        id: 'c6',
        accountId: '0b6f8a0e-0000-4000-8000-000000000006',
        name: 'Linus Pauling',
        color: 10,
      },
    ],
    pointer: { x: 700, y: 520 },
    record: async (page, live, hand) => {
      // Ada shuffles everybody into the three rooms and starts ten minutes.
      await hand.clickOn(page.getByRole('button', { name: /, board menu$/ }))
      await hand.clickOn(page.getByRole('menuitem', { name: 'Breakout rooms' }))
      const dialog = page.getByRole('dialog', { name: 'Breakout rooms' })
      await dialog.waitFor()
      await page.waitForTimeout(700)
      await hand.clickOn(dialog.getByRole('button', { name: 'Shuffle' }))
      await page.waitForTimeout(1200)
      await hand.clickOn(
        dialog.getByRole('button', { name: '10 min', exact: true }),
      )
      await hand.clickOn(dialog.getByRole('button', { name: 'Start breakout' }))
      // Everybody's view goes to their room; their pointers turn up there.
      const into = [
        ['c2', 180, 330],
        ['c5', 420, 260],
        ['c3', 820, 300],
        ['c6', 1060, 360],
        ['c4', 1500, 320],
      ]
      await Promise.all(
        into.map(([id, x, y], index) =>
          new Promise((done) => setTimeout(done, index * 150)).then(() =>
            live.glide(id, x, y, 900),
          ),
        ),
      )
      await page.waitForTimeout(800)
      // She looks into a room from the bar.
      const bar = page.locator('[data-slot="breakout-bar"]')
      await hand.clickOn(bar.getByRole('button', { name: 'Go to a room' }))
      await hand.clickOn(page.getByRole('menuitem', { name: 'Pricing' }))
      await page.waitForTimeout(2500)
    },
  },
  {
    file: `${website}video-assistant.webm`,
    viewport: video,
    path: '/b/b-retro',
    scene: assistantScene,
    assistant: true,
    turns: [],
    panel: { x: 592, y: 72, w: 352, h: 470 },
    pointer: { x: 700, y: 520 },
    act: async (page) => {
      // The notes to the left, so that the panel leaves them in sight.
      await page.getByRole('button', { name: 'Zoom out' }).click()
      await page.waitForTimeout(300)
      await page.getByRole('button', { name: 'Zoom out' }).click()
      await page.waitForTimeout(300)
      const title = page.locator(
        `[data-element="${assistantScene.elements[0].id}"]`,
      )
      await page.mouse.move(400, 300)
      for (let tries = 0; tries < 6; tries++) {
        const box = await title.boundingBox()
        const off = { x: box.x - 48, y: box.y - 108 }
        if (Math.abs(off.x) < 8 && Math.abs(off.y) < 8) break
        await page.mouse.wheel(off.x, off.y)
        await page.waitForTimeout(300)
      }
    },
    answer: async (route, live) => {
      // The assistant writes the actions onto the board while it answers.
      const { actionsTitle, actions } = assistantScene.marks
      await new Promise((done) => setTimeout(done, 1400))
      live.add('ca', actionsTitle)
      for (const { on: _on, ...action } of actions) {
        await new Promise((done) => setTimeout(done, 450))
        live.add('ca', action)
      }
      await new Promise((done) => setTimeout(done, 500))
      const events = [
        ['step', { tool: 'read_board', count: 1, kinds: {}, failed: false }],
        [
          'step',
          {
            tool: 'create_elements',
            count: 4,
            kinds: { note: 3, text: 1 },
            failed: false,
          },
        ],
        [
          'text',
          {
            delta: `The three notes with the most dots now have an action each, below the retro:\n\n${actions
              .map(
                ({ on, id, data }) =>
                  `- [[${on.id}|${on.data.text}]] → [[${id}|${data.text}]]`,
              )
              .join('\n')}`,
          },
        ],
        [
          'done',
          { request: route.request().postDataJSON().request, stopped: false },
        ],
      ]
      await route.fulfill({
        contentType: 'text/event-stream',
        body: events
          .map(
            ([name, data]) => `event:${name}\ndata:${JSON.stringify(data)}\n\n`,
          )
          .join(''),
      })
    },
    record: async (page, live, hand) => {
      await hand.clickOn(page.getByRole('button', { name: 'AI assistant' }))
      const panel = page.getByRole('complementary', { name: 'AI assistant' })
      const field = panel.getByLabel('Describe what you want')
      await hand.clickOn(field)
      await page.keyboard.type(
        'Write an action for each of the three notes with the most dots',
        { delay: 35 },
      )
      await hand.clickOn(panel.getByRole('button', { name: 'Send' }))
      await panel.getByText('Cache the dependencies in CI').waitFor()
      await page.waitForTimeout(1000)
      await hand.glide(470, 250)
      await page.waitForTimeout(2000)
    },
  },
]

const account = {
  id: '0b6f8a0e-0000-4000-8000-000000000001',
  email: 'ada@example.com',
  name: 'Ada Lovelace',
  admin: false,
  hasPassword: true,
  oidcConnected: false,
}
const passkeys = [
  {
    id: 'cGFzc2tleQ',
    name: 'Passkey on Mac',
    createdAt: '2026-11-02T09:30:00Z',
    lastUsedAt: '2026-12-01T18:00:00Z',
  },
]

/**
 * Ada's conversation with the assistant panel on the voting board: a dot pool and
 * a mood meter built on request, then what the votes say, with pointers to the notes.
 */
const assistantTurns = (() => {
  const { builds, flaky, criteria, meetings, pool, mood } = votingScene.marks
  const at = (minutes) =>
    new Date(
      Date.parse('2026-12-19T09:00:00Z') + minutes * 60_000,
    ).toISOString()
  return [
    {
      id: 't1',
      role: 'user',
      text: 'Add a dot pool in blue and orange, and an anonymous mood meter for how the sprint felt.',
      at: at(0),
    },
    {
      id: 't2',
      role: 'assistant',
      text: `Done: a [[${pool.id}|dot pool]] with blue and orange dots, and a [[${mood.id}|mood meter]] in the anonymous area *Mood check*, so nobody sees who answered what.`,
      steps: [{ tool: 'create_elements', count: 3, failed: false }],
      state: 'done',
      at: at(1),
    },
    {
      id: 't3',
      role: 'user',
      text: 'What do the votes say?',
      at: at(14),
    },
    {
      id: 't4',
      role: 'assistant',
      kind: 'votes',
      text: [
        '### Most votes',
        `1. [[${builds.id}|Builds take 20 minutes]]: **5 dots**`,
        `2. [[${flaky.id}|Flaky end-to-end tests]]: **4 dots**`,
        `3. [[${criteria.id}|Unclear acceptance criteria]]: **3 dots**`,
        '',
        '### Mood',
        `7 answers on the [[${mood.id}|mood meter]], on average **64** of 100, from 36 to 88.`,
        '',
        '### What I conclude',
        `Waiting costs the team the most: two of the top three are about builds and tests. [[${meetings.id}|Too many meetings]] got only 2 dots.`,
      ].join('\n'),
      steps: [{ tool: 'read_board', count: 1, failed: false }],
      state: 'done',
      at: at(15),
    },
  ]
})()

/** The assistants connected to Ada's account, for the settings. */
const assistants = {
  enabled: true,
  address: 'https://boards.example.com/mcp',
  apps: [
    {
      id: 'app-claude',
      name: 'Claude',
      checked: true,
      scopes: ['boards:read', 'boards:write'],
      createdAt: '2026-12-10T10:00:00Z',
      lastUsedAt: '2026-12-12T16:30:00Z',
    },
  ],
  tokens: [
    {
      id: 't-script',
      name: 'Weekly report script',
      scope: 'boards:read',
      createdAt: '2026-12-11T09:00:00Z',
      expiresAt: '2027-03-11T09:00:00Z',
      lastUsedAt: '2026-12-12T07:00:00Z',
    },
  ],
}

const ada = { id: account.id, name: account.name }
const grace = {
  id: '0b6f8a0e-0000-4000-8000-000000000002',
  name: 'Grace Hopper',
}
const board = (id, name, changes = {}) => ({
  id,
  name,
  role: 'owner',
  owner: ada,
  folderId: null,
  memberCount: 2,
  createdAt: '2026-12-01T09:00:00Z',
  lastEditedAt: '2026-12-10T17:45:00Z',
  lastEditedBy: ada,
  lastOpenedByMeAt: null,
  background: 'grid',
  // Set once the app has made the picture of the board.
  previewVersion: null,
  ...changes,
})
const overview = {
  folders: [
    { id: 'f-clients', name: 'Clients' },
    { id: 'f-workshops', name: 'Workshops' },
  ],
  boards: [
    board('b-sprint', 'Sprint planning'),
    board('b-roadmap', 'Roadmap 2027', {
      role: 'editor',
      owner: grace,
      lastEditedBy: grace,
      lastEditedAt: '2026-12-09T11:20:00Z',
    }),
    board('b-retro', 'Retrospective', {
      memberCount: 1,
      lastEditedAt: '2026-12-07T15:00:00Z',
    }),
    board('b-budget', 'Budget review', {
      role: 'viewer',
      owner: grace,
      lastEditedBy: grace,
      lastEditedAt: '2026-12-03T10:00:00Z',
    }),
    board('b-journey', 'Customer journey', {
      lastEditedAt: '2026-12-02T16:10:00Z',
    }),
    board('b-offer', 'Offer for Lovelace Ltd', {
      folderId: 'f-clients',
      lastEditedAt: '2026-12-02T10:00:00Z',
    }),
    board('b-kickoff', 'Kick-off', {
      folderId: 'f-workshops',
      lastEditedAt: '2026-11-28T10:00:00Z',
    }),
  ],
}
const alan = {
  id: '0b6f8a0e-0000-4000-8000-000000000003',
  name: 'Alan Turing',
}
const sam = { id: 'guest-sam', name: 'Sam', guest: true }

const detailsOf = (found) => ({
  ...found,
  lastOpenedAt: '2026-12-11T08:30:00Z',
  lastOpenedBy: grace,
  history: true,
  historyAvailable: true,
  members: [
    { ...ada, email: account.email, role: 'owner' },
    { ...grace, email: 'grace@example.com', role: 'editor' },
    { ...alan, email: 'alan@example.com', role: 'viewer' },
  ],
  inviteLinks: [
    {
      id: 'l-editor',
      role: 'editor',
      url: 'https://boards.example.com/join/k3Jx0cQ2mZ8tR5vN1yB7wD4hF6sA9pLe',
      createdAt: '2026-12-08T12:00:00Z',
    },
  ],
})

/** The guest links of the sprint board and who joined through them (#13). */
const guestLinks = [
  {
    id: 'gl-editor',
    role: 'editor',
    url: 'https://boards.example.com/guest/Vq7Lm2xR9cT4nK8pW1zB6dH3sF5yA0eJ',
    createdAt: '2026-12-12T09:00:00Z',
    endsAt: '2026-12-19T09:00:00Z',
    guests: [
      {
        id: 'guest-sam',
        name: 'Sam',
        joinedAt: '2026-12-12T09:14:00Z',
        lastSeenAt: '2026-12-13T15:42:00Z',
      },
      {
        id: 'guest-kim',
        name: 'Kim',
        joinedAt: '2026-12-12T10:02:00Z',
        lastSeenAt: '2026-12-13T16:05:00Z',
      },
    ],
  },
]

/** The preview pictures the app uploaded, by board. */
const previews = new Map()

/**
 * Answers for one page. `people` puts two other people on the board, with their
 * pointers and a selection. `live` gets the means to move them while a video runs.
 */
async function mock(page, shot = {}, live = {}) {
  await page.route('**/api/info', (route) =>
    route.fulfill({
      json: { name: 'Boardcraft', version: '0.0.0-dev', commit: 'unknown' },
    }),
  )
  await page.route('**/api/session', (route) =>
    route.fulfill({
      json: {
        account: shot.anonymous
          ? null
          : { ...account, language: shot.language ?? null },
        registrationOpen: true,
        oidc: null,
        emailDelivery: false,
      },
      headers: { 'Set-Cookie': 'XSRF-TOKEN=pictures; Path=/; SameSite=Lax' },
    }),
  )
  await page.route('**/api/account/passkeys', (route) =>
    route.fulfill({ json: passkeys }),
  )
  await page.route('**/api/account/assistants', (route) =>
    route.fulfill({ json: assistants }),
  )
  await page.route('**/api/oauth/requests/r-claude', (route) =>
    route.fulfill({
      json: {
        id: 'r-claude',
        clientName: 'Claude',
        clientChecked: true,
        clientId: 'https://claude.ai/oauth/client.json',
        returnsTo: 'https://claude.ai',
        scopes: ['boards:read', 'boards:write'],
      },
    }),
  )
  if (shot.guest) {
    await page.route('**/api/guest/inboxes/open-token', (route) =>
      route.fulfill({
        json: {
          board: 'Kick-off',
          label: 'What should the launch party have?',
        },
      }),
    )
  }
  if (shot.history) {
    // The board as it grew, one element a step, by Ada and Grace in turn.
    await page.route(
      /\/api\/boards\/[^/]+\/history(\/steps)?(\?.*)?$/,
      (route) => {
        const url = new URL(route.request().url())
        const { steps } = timeLapse
        if (!url.pathname.endsWith('/steps')) {
          return route.fulfill({
            json: {
              first: 0,
              firstAt: timeLapse.at(0),
              last: steps.length,
              lastAt: timeLapse.at(steps.length),
              people: { [ada.id]: ada.name, [grace.id]: grace.name },
            },
          })
        }
        return route.fulfill({
          json: {
            frame: { seq: 0, at: timeLapse.at(0), elements: [] },
            steps: steps.map((element, index) => ({
              seq: index + 1,
              kind: 'change',
              by: index % 3 === 2 ? grace.id : ada.id,
              at: timeLapse.at(index + 1),
              elements: [element],
            })),
          },
        })
      },
    )
  }
  if (shot.assistant) {
    // The assistant panel on a board with a key, and the conversation kept for Ada.
    await page.addInitScript(
      (panel) => {
        localStorage.setItem(
          'boardcraft.assistant.privacy.b-retro',
          'seen-kept-2-voice',
        )
        // The panel moved off its edge and made wider, as a person may (#357).
        localStorage.setItem(
          'boardcraft.panel.assistant',
          JSON.stringify(panel),
        )
      },
      shot.panel ?? { x: 1012, y: 88, w: 416, h: 700 },
    )
    await page.route(
      /\/api\/boards\/[^/]+\/assistant(\/[^?]*)?(\?.*)?$/,
      (route) =>
        new URL(route.request().url()).pathname.endsWith('/conversation')
          ? route.fulfill({
              json: { kept: true, turns: shot.turns ?? assistantTurns },
            })
          : route.request().method() === 'POST'
            ? shot.answer(route, live)
            : route.fulfill({
                json: {
                  available: true,
                  write: true,
                  setUp: false,
                  provider: 'Anthropic',
                  address: null,
                  images: true,
                  kept: true,
                  voice: true,
                },
              }),
    )
  }
  // The overview asks for its folders and for its boards a page at a time (#26).
  await page.route(/\/api\/folders(\?.*)?$/, (route) =>
    route.fulfill({
      json: {
        folders: overview.folders.map((folder) => ({
          parentId: null,
          ...folder,
        })),
        boards: overview.boards.length,
      },
    }),
  )
  await page.route(/\/api\/boards(\/[^?]*)?(\?.*)?$/, (route) => {
    const request = route.request()
    const url = new URL(request.url())
    const [, , , id, part] = url.pathname.split('/')
    const found = overview.boards.find((candidate) => candidate.id === id)
    if (id === undefined || id === '') {
      if (!url.searchParams.has('view')) {
        return route.fulfill({ json: overview })
      }
      const folder = url.searchParams.get('folder')
      const boards = overview.boards.filter((candidate) =>
        url.searchParams.get('view') === 'folder'
          ? candidate.folderId === folder
          : true,
      )
      return route.fulfill({ json: { boards, total: boards.length } })
    }
    if (part === 'preview') {
      if (request.method() === 'PUT') {
        previews.set(id, request.postDataBuffer())
        found.previewVersion = 1
        return route.fulfill({ status: 204 })
      }
      return previews.has(id)
        ? route.fulfill({ contentType: 'image/png', body: previews.get(id) })
        : route.fulfill({ status: 404 })
    }
    if (part === 'history' || (part === 'assistant' && shot.assistant)) {
      return route.fallback()
    }
    if (part === 'guest-links') {
      // Guest links switched on, with a link to edit and the two guests who came by it.
      return route.fulfill({
        json: { available: shot.guestLinks === true, links: guestLinks },
      })
    }
    if (part === 'opened') {
      return route.fulfill({ status: 204 })
    }
    // In the pictures every board can be edited, so that the app makes its preview.
    return route.fulfill({
      json: detailsOf(shot.previews ? { ...found, role: 'owner' } : found),
    })
  })
  await page.routeWebSocket(/\/ws\/boards\//, (socket) => {
    const id = new URL(socket.url()).pathname.split('/').pop()
    const found = overview.boards.find((candidate) => candidate.id === id)
    const scene = shot.scene ?? scenes[id] ?? { elements: [] }
    const say = (message) => socket.send(JSON.stringify(message))
    // What a video makes the others do on the board.
    const at = new Map()
    // Another person's pointer glides there, eased, a frame at a time.
    live.glide = async (id, x, y, ms) => {
      const from = at.get(id) ?? { x, y }
      for (const point of glidePath(from, { x, y }, ms)) {
        say({ type: 'cursor', id, ...point })
        await new Promise((done) => setTimeout(done, FRAME))
      }
      at.set(id, { x, y })
    }
    live.say = say
    // The chat of the board: what is written there, and by whom.
    const chat = []
    const written = (by, text) => {
      const message = {
        id: `m-${chat.length + 1}`,
        writer: by.id,
        name: by.name,
        guest: by.guest === true,
        text,
        at: Date.now(),
      }
      chat.push(message)
      return message
    }
    live.chat = (by, text) =>
      say({ type: 'chat', by: by.id, messages: [written(by, text)] })
    live.react = (element, emoji, people) =>
      say({
        type: 'reactions',
        by: 'c3',
        reactions: [{ element, emoji, people }],
      })
    const others = shot.people
      ? [
          { id: 'c2', accountId: grace.id, name: grace.name, color: 6 },
          { id: 'c3', accountId: alan.id, name: alan.name, color: 2 },
          ...(shot.crowd ?? []),
        ]
      : []
    // What lies on the board, as the server keeps it, for the answers below.
    const stored = new Map(
      scene.elements.map((element) => [element.id, element]),
    )
    const stores = (elements) =>
      elements.map((element) => {
        const next = {
          ...element,
          version: (stored.get(element.id)?.version ?? 0) + 1,
        }
        stored.set(next.id, next)
        return next
      })
    live.add = (by, added) =>
      say({ type: 'elements', by, elements: stores([added]) })
    live.hide = (id) => say({ type: 'cursor', id, hidden: true })
    live.stored = (id) => stored.get(id)
    // The breakout of the board (#270), kept as the server keeps it.
    let breakout = null
    const breakoutCommand = (message) => {
      const now = Date.now()
      const current = breakout ?? {
        state: 'assigning',
        rooms: [],
        members: [],
        timerRun: null,
        startedBy: null,
      }
      const personOf = (other) => other.guestId ?? other.accountId
      if (message.action === 'shuffle') {
        breakout = {
          ...current,
          rooms: message.rooms,
          members: others.map((other, index) => ({
            person: personOf(other),
            name: other.name,
            room: message.rooms[index % message.rooms.length],
          })),
        }
      } else if (message.action === 'assign') {
        const other = others.find((one) => personOf(one) === message.person)
        breakout = {
          ...current,
          members: [
            ...current.members.filter(
              (member) => member.person !== message.person,
            ),
            ...(message.room === null
              ? []
              : [
                  {
                    person: message.person,
                    name: other.name,
                    room: message.room,
                  },
                ]),
          ],
        }
      } else if (message.action === 'start') {
        const seconds = Number(message.seconds)
        const timerRun = seconds > 0 ? `breakout-${now}` : null
        if (timerRun !== null) {
          say({
            type: 'timer',
            now,
            timer: {
              run: timerRun,
              state: 'running',
              durationMs: seconds * 1000,
              remainingMs: seconds * 1000,
              endsAt: now + seconds * 1000,
              startedBy: { accountId: account.id, name: account.name },
            },
          })
        }
        breakout = {
          ...current,
          state: 'running',
          rooms: [...new Set([...(message.rooms ?? []), ...current.rooms])],
          timerRun,
          startedBy: account.id,
        }
      } else if (message.action === 'end') {
        if (current.timerRun !== null) {
          say({ type: 'timer', now, timer: null })
        }
        breakout = null
        say({
          type: 'breakout',
          by: 'c1',
          seq: message.seq,
          breakout: null,
          back: message.view,
        })
        return
      }
      say({ type: 'breakout', by: 'c1', seq: message.seq, breakout })
    }
    say({
      type: 'init',
      you: { id: 'c1', accountId: account.id, name: account.name, color: 0 },
      voter: 'voter:ada',
      role: shot.previews ? 'owner' : found.role,
      board: { name: found.name, background: 'grid' },
      elements: scene.elements,
      people: others,
      breakout: null,
      ...scene.init,
    })
    if (shot.people) {
      at.set('c2', scene.marks.graceAt)
      at.set('c3', scene.marks.alanAt)
      say({ type: 'cursor', id: 'c2', ...scene.marks.graceAt })
      say({ type: 'cursor', id: 'c3', ...scene.marks.alanAt })
      for (const [id, point] of Object.entries(scene.marks.othersAt ?? {})) {
        at.set(id, point)
        say({ type: 'cursor', id, ...point })
      }
      if (scene.marks.selectedByGrace) {
        say({ type: 'selection', id: 'c2', ids: [scene.marks.selectedByGrace] })
      }
    }
    socket.onMessage((data) => {
      const message = JSON.parse(String(data))
      if (message.type === 'put') {
        say({
          type: 'elements',
          by: 'c1',
          seq: message.seq,
          elements: stores(message.elements),
        })
      } else if (message.type === 'mood') {
        // As the server: the key of Ada's slider follows from her voter value and the meter.
        const meter = stored.get(message.element)
        const key = createHash('sha256')
          .update(`voter:ada:${meter.id}`)
          .digest('hex')
          .slice(0, 32)
        const votes = meter.data.votes.filter((vote) => vote.key !== key)
        if (message.op.op === 'set') {
          votes.push({ key, value: Math.round(message.op.value) })
        }
        say({
          type: 'elements',
          by: 'c1',
          seq: message.seq,
          elements: stores([
            {
              ...meter,
              data: {
                ...meter.data,
                votes: message.op.op === 'clear' ? [] : votes,
              },
            },
          ]),
        })
      } else if (message.type === 'breakout') {
        breakoutCommand(message)
      } else if (message.type === 'chat') {
        say({
          type: 'chat',
          by: 'c1',
          seq: message.seq,
          messages: [written(account, message.text)],
        })
      } else if (message.type === 'chat_more') {
        say({
          type: 'chat_page',
          seq: message.seq,
          before: message.before,
          more: false,
          messages: message.before === null ? chat : [],
        })
      } else if (message.type === 'ping') {
        say({ type: 'pong' })
      }
    })
  })
}

/** The middle of the sticky note with this text, on the screen. */
async function centreOfNote(page, text) {
  const boxes = await page
    .locator('[data-element]')
    // A wrapped note shows its words on lines of their own.
    .filter({ hasText: new RegExp(text.split(' ').join('\\s*')) })
    .evaluateAll((elements) =>
      elements.map((element) => element.getBoundingClientRect().toJSON()),
    )
  const box = boxes.sort((a, b) => a.width * a.height - b.width * b.height)[0]
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}

/** How long a step of a gliding pointer is, in ms: one frame of the video. */
const FRAME = 16

/** Ease in and out, so that a pointer starts and stops softly. */
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2)

/**
 * The points a pointer passes from one place to another, one per frame. Without a
 * time given it takes longer the further it goes, as a hand would.
 */
function glidePath(from, to, ms) {
  const distance = Math.hypot(to.x - from.x, to.y - from.y)
  const duration = ms ?? Math.min(900, 220 + distance * 0.8)
  const steps = Math.max(1, Math.round(duration / FRAME))
  return Array.from({ length: steps }, (_, index) => {
    const part = ease((index + 1) / steps)
    return {
      x: from.x + (to.x - from.x) * part,
      y: from.y + (to.y - from.y) * part,
    }
  })
}

/**
 * The mouse of a video. Playwright's own moves jump: a click goes straight to
 * its spot and `steps` are sent all within one frame. This one remembers where
 * the pointer is and glides from there, a frame at a time, before every click
 * and while dragging, so the drawn pointer never teleports.
 */
function handOf(page, start) {
  let at = start
  const glide = async (x, y, ms) => {
    for (const point of glidePath(at, { x, y }, ms)) {
      await page.mouse.move(point.x, point.y)
      await page.waitForTimeout(FRAME)
    }
    at = { x, y }
  }
  const centreOf = async (locator) => {
    await locator.waitFor()
    await locator.scrollIntoViewIfNeeded()
    const box = await locator.boundingBox()
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
  }
  const hand = {
    /** Puts the pointer there before the video starts. */
    place: async () => page.mouse.move(at.x, at.y),
    glide,
    click: async (x, y) => {
      await glide(x, y)
      await page.waitForTimeout(120)
      await page.mouse.down()
      await page.waitForTimeout(60)
      await page.mouse.up()
    },
    clickOn: async (locator) => {
      const { x, y } = await centreOf(locator)
      await hand.click(x, y)
    },
    centreOf,
    /** Presses at `from`, moves along the points through `to`, and lets go. */
    drag: async (from, ...to) => {
      await glide(from.x, from.y)
      await page.waitForTimeout(100)
      await page.mouse.down()
      for (const point of to) {
        await glide(point.x, point.y, point.ms)
      }
      await page.waitForTimeout(100)
      await page.mouse.up()
    },
  }
  return hand
}

/**
 * Draws a pointer into a video, since a headless browser shows none, and the
 * name of Tab, Enter and Escape for a moment when they are pressed.
 */
function pointerAndKeys() {
  addEventListener('DOMContentLoaded', () => {
    const pointer = document.createElement('div')
    pointer.innerHTML =
      '<svg width="22" height="22" viewBox="0 0 24 24"><path d="M5 2l14 11.5-6.2.6 3.7 7.4-2.7 1.3-3.6-7.5L5 19.6z" fill="#111827" stroke="#fff" stroke-width="1.5"/></svg>'
    Object.assign(pointer.style, {
      position: 'fixed',
      left: '-40px',
      top: '-40px',
      zIndex: 2147483647,
      pointerEvents: 'none',
      transition: 'transform 80ms',
    })
    const key = document.createElement('div')
    Object.assign(key.style, {
      position: 'fixed',
      right: '24px',
      bottom: '24px',
      zIndex: 2147483647,
      pointerEvents: 'none',
      font: '600 18px Inter, system-ui, sans-serif',
      color: '#111827',
      background: '#fff',
      border: '1px solid #d1d5db',
      borderBottomWidth: '3px',
      borderRadius: '8px',
      padding: '6px 14px',
      opacity: '0',
      transition: 'opacity 150ms',
    })
    document.body.append(pointer, key)
    addEventListener(
      'pointermove',
      (event) => {
        pointer.style.left = `${event.clientX - 4}px`
        pointer.style.top = `${event.clientY - 2}px`
      },
      true,
    )
    addEventListener(
      'pointerdown',
      () => (pointer.style.transform = 'scale(0.85)'),
      true,
    )
    addEventListener('pointerup', () => (pointer.style.transform = ''), true)
    let hide
    addEventListener(
      'keydown',
      (event) => {
        const name = { Tab: 'Tab', Enter: 'Enter', Escape: 'Esc' }[event.key]
        if (!name) return
        key.textContent = name
        key.style.opacity = '1'
        clearTimeout(hide)
        hide = setTimeout(() => (key.style.opacity = '0'), 700)
      },
      true,
    )
  })
}

const loaded = async (page) => {
  await page.getByRole('application', { name: 'Board' }).waitFor()
  await page.getByText('Loading board…').waitFor({ state: 'detached' })
  await page.evaluate(() => document.fonts.ready)
}

const server = await preview({
  preview: { port: 4174, strictPort: true },
  logLevel: 'silent',
})
const browser = await chromium.launch()

try {
  await mkdir(readme, { recursive: true })

  // First the preview pictures: every board is opened, touched and left, as a
  // person would, and the app uploads the picture it makes.
  for (const id of Object.keys(scenes)) {
    const context = await browser.newContext({
      baseURL: 'http://localhost:4174',
      viewport: wide,
      reducedMotion: 'reduce',
    })
    const page = await context.newPage()
    await mock(page, { previews: true })
    await page.goto(`/b/${id}`)
    await loaded(page)
    await page.keyboard.press('ControlOrMeta+a')
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('ArrowLeft')
    const stored = page.waitForResponse(
      (response) =>
        response.url().endsWith('/preview') &&
        response.request().method() === 'PUT',
    )
    await page.getByRole('link', { name: 'All boards' }).click()
    await stored
    await context.close()
    console.log(`made the preview of ${id}`)
  }
  // `npm run screenshots -- mind-map` retakes only the files whose name holds a word.
  const only = process.argv.slice(2)
  for (const shot of shots.filter(
    (candidate) =>
      only.length === 0 || only.some((word) => candidate.file.includes(word)),
  )) {
    const context = await browser.newContext({
      baseURL: 'http://localhost:4174',
      viewport: shot.viewport,
      // Videos at the size they are shown, pictures sharp on dense screens.
      deviceScaleFactor: shot.record ? 1 : 2,
      // Nothing is caught halfway through an animation; videos show the motion.
      reducedMotion: shot.record ? 'no-preference' : 'reduce',
    })
    const page = await context.newPage()
    const live = {}
    page.on('pageerror', (error) => console.log(`page error: ${error.message}`))
    if (shot.scheme) {
      await page.addInitScript((scheme) => {
        localStorage.setItem('boardcraft.appearance.scheme', scheme)
      }, shot.scheme)
    }
    if (shot.record) {
      await page.addInitScript(pointerAndKeys)
    }
    await mock(page, shot, live)
    await page.goto(shot.path)
    await page.evaluate(() => document.fonts.ready)
    if (shot.glass === false) {
      await page.goto('/settings')
      await page.getByRole('switch', { name: 'Glass look' }).click()
      await page.goto(shot.path)
    }
    if (shot.path === '/') {
      await page.getByText('Sprint planning').waitFor()
      // The pictures on the tiles are loaded when they come into view.
      await page.waitForFunction(() =>
        [...document.querySelectorAll('[data-slot="board-preview"] img')].every(
          (image) => image.complete && image.naturalWidth > 0,
        ),
      )
    }
    if (shot.path.startsWith('/b/')) {
      await loaded(page)
    }
    if (shot.editing) {
      // An element selected with its bar, and the tool for sticky notes with its colours.
      const mine = page.locator(
        `[data-element="${scenes['b-sprint'].marks.mine}"]`,
      )
      await mine.click()
      await page.keyboard.press('n')
      await page
        .getByRole('group', { name: 'Colour of the sticky note' })
        .waitFor()
    }
    if (shot.boardSettings) {
      await page
        .getByRole('button', { name: `Menu of ${shot.boardSettings}` })
        .click()
      await page.getByRole('menuitem', { name: 'Settings' }).click()
      await page.getByText('Alan Turing').waitFor()
    }
    if (shot.path === '/settings') {
      await page.getByText(passkeys[0].name).waitFor()
    }
    if (shot.path === '/sign-in') {
      await page.getByText('0.0.0-dev').waitFor()
    }
    if (shot.navigation) {
      await page.getByRole('button', { name: 'Open navigation' }).click()
      await page.getByRole('dialog').waitFor()
    }
    if (shot.act) {
      await shot.act(page)
    }
    const hand = handOf(page, shot.pointer ?? { x: 620, y: 470 })
    if (shot.record) {
      await hand.place()
      await rm(shot.file, { force: true })
      await page.screencast.start({
        path: shot.file,
        size: shot.viewport,
        quality: 90,
      })
      await page.waitForTimeout(400)
      await shot.record(page, live, hand)
      await page.screencast.stop()
    } else {
      await page.screenshot({ path: shot.file })
    }
    await context.close()
    console.log(`wrote ${shot.file}`)
  }
} finally {
  await browser.close()
  await server.close()
}
