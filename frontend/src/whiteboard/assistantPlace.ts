import { newText } from './actions'
import { answerAsText, cutForBoard } from './assistantText'
import { boundsOf, type Box } from './geometry'
import { leadTo } from './leadTo'
import type { BoardStore } from './store'

/** How wide the text element of an answer is, in board units. */
export const ANSWER_WIDTH = 420

/** The room left around it, and the step of the search for a free place. */
const GAP = 48

/** What the panel of the assistant covers of the board at the right edge, in pixels, where it does not cover all. */
const PANEL = 344

function overlaps(a: Box, b: Box): boolean {
  return (
    a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
  )
}

/**
 * A free place for a box of this size: within what the person sees if there
 * is one, otherwise to the right of everything that lies there.
 */
export function freePlace(
  taken: readonly Box[],
  visible: Box,
  size: { w: number; h: number },
): { x: number; y: number } {
  for (
    let y = visible.y + GAP;
    y + size.h + GAP <= visible.y + visible.h;
    y += GAP
  ) {
    for (
      let x = visible.x + GAP;
      x + size.w + GAP <= visible.x + visible.w;
      x += GAP
    ) {
      const wanted = {
        x: x - GAP / 2,
        y: y - GAP / 2,
        w: size.w + GAP,
        h: size.h + GAP,
      }
      if (!taken.some((box) => overlaps(box, wanted))) {
        return { x, y }
      }
    }
  }
  const near = taken.filter((box) => overlaps(box, visible))
  const right = Math.max(visible.x, ...near.map((box) => box.x + box.w))
  // Further right until nothing is in the way there either.
  let x = right + GAP
  const y = visible.y + GAP
  while (taken.some((box) => overlaps(box, { x, y, w: size.w, h: size.h }))) {
    x += size.w + GAP
  }
  return { x, y }
}

/**
 * Puts an answer of the assistant on the board as a text element (#347): in
 * free space next to what the person sees, selected, as the person's own edit
 * and so one step of the history. Says whether the text had to be cut.
 */
export function placeAnswer(
  store: BoardStore,
  answer: string,
): { cut: boolean } | null {
  if (!store.canEdit) {
    return null
  }
  const { text, cut } = cutForBoard(answerAsText(answer))
  if (text === '') {
    return null
  }
  const phone = window.matchMedia('(max-width: 767px)').matches
  const corner = store.toBoard({ x: 0, y: 0 })
  const zoom = store.view.zoom
  const visible = {
    x: corner.x,
    y: corner.y,
    w: Math.max(200, window.innerWidth - (phone ? 0 : PANEL)) / zoom,
    h: window.innerHeight / zoom,
  }
  // A guess at its height: the text wraps at about fifty characters a line.
  const lines = text
    .split('\n')
    .reduce(
      (count, line) => count + Math.max(1, Math.ceil(line.length / 50)),
      0,
    )
  const size = { w: ANSWER_WIDTH, h: lines * 24 }
  const taken = store
    .everything()
    .filter((element) => element.type !== 'line')
    .map((element) => boundsOf(element, store.scene))
  const element = newText(freePlace(taken, visible, size), store.top())
  element.data.w = ANSWER_WIDTH
  element.data.text = text
  store.run(() => store.set(element))
  store.select([element.id])
  leadTo(store, [element.id])
  return { cut }
}
