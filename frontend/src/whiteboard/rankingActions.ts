import { currentMessages } from '@/i18n'

import { cornerAt, type PlaceSnap } from './actions'
import type { Point } from './geometry'
import {
  MAX_RANKING_ENTRIES,
  MAX_RANKING_TOP,
  newId,
  type BoardElement,
  type RankingData,
  type RankingElement,
} from './model'
import {
  cleanText,
  dropIndexAt,
  newRankingData,
  rankingHeight,
  rankingLayout,
  viewOf,
} from './ranking'
import type { BoardStore } from './store'

/** Puts a new ranking on the board and opens its title for writing. */
export function placeRanking(store: BoardStore, at: Point, snap?: PlaceSnap) {
  if (!store.canEdit) {
    return
  }
  const corner = cornerAt(at, snap)
  const ranking: RankingElement = {
    id: newId(),
    type: 'ranking',
    z: store.top(),
    version: 0,
    data: newRankingData(corner.x, corner.y),
  }
  store.run(() => store.set(ranking))
  store.select([ranking.id])
  store.setTool('select')
  store.startEditingRanking(ranking.id, 'title')
}

/** The one selected ranking, if exactly one element is selected and it is a ranking. */
export function selectedRanking(store: BoardStore): RankingElement | undefined {
  const selected = store.selected()
  return selected.length === 1 && selected[0].type === 'ranking'
    ? selected[0]
    : undefined
}

/** Whether entries can be written to or dropped into a ranking. */
export function takesEntries(
  store: BoardStore,
  ranking: RankingElement,
): boolean {
  return (
    store.canEdit &&
    ranking.data.frozen !== true &&
    ranking.data.locked !== true &&
    ranking.data.entries.length < MAX_RANKING_ENTRIES
  )
}

/** The topmost ranking whose frame holds a point. */
export function rankingAt(
  store: BoardStore,
  point: Point,
): RankingElement | undefined {
  const all = store.all()
  for (let i = all.length - 1; i >= 0; i--) {
    const element = all[i]
    if (element.type !== 'ranking') {
      continue
    }
    const { x, y, w } = element.data
    if (
      point.x >= x &&
      point.x <= x + w &&
      point.y >= y &&
      point.y <= y + rankingHeight(element.data)
    ) {
      return element
    }
  }
  return undefined
}

/** The ranking a single dragged sticky note would go into where it is let go, if any. */
export function rankingDropAt(
  store: BoardStore,
  moved: readonly BoardElement[],
  point: Point,
): RankingElement | undefined {
  if (moved.length !== 1 || moved[0].type !== 'note') {
    return undefined
  }
  const ranking = rankingAt(store, point)
  return ranking !== undefined && takesEntries(store, ranking)
    ? ranking
    : undefined
}

/**
 * Turns a single sticky note let go over a ranking into an entry there, with
 * its text and colour, and removes the note. In the shared view the entry goes
 * where it was let go; in the other views at the end of the shared list.
 * Inside the step of the drag: undo first brings the note back, then takes
 * the entry away. Whether it did.
 */
export function dropNoteIntoRanking(
  store: BoardStore,
  ids: readonly string[],
  point: Point,
): boolean {
  const moved = ids.flatMap((id) => store.get(id) ?? [])
  const ranking = rankingDropAt(store, moved, point)
  const note = moved[0]
  if (ranking === undefined || note?.type !== 'note') {
    return false
  }
  const view = viewOf(ranking.data, store.rankingView(ranking.id))
  let after: string | null = ranking.data.entries.at(-1)?.id ?? null
  if (view === 'shared') {
    const layout = rankingLayout(ranking.data, 'shared')
    const index = dropIndexAt(layout, point.y)
    after = index > 0 ? layout.rows[index - 1].entry.id : null
  }
  const text = cleanText(note.data.text).trim()
  store.changeRanking(ranking.id, {
    op: 'add',
    entry: { id: newId(), text, color: note.data.color },
    after,
  })
  store.remove(note.id)
  store.announce(currentMessages().board.ranking.added(text))
  return true
}

/** Changes a setting of the selected ranking, as one step. */
export function setRankingData(
  store: BoardStore,
  change: (data: RankingData) => RankingData,
) {
  const ranking = selectedRanking(store)
  if (ranking === undefined || !store.canEdit || ranking.data.locked === true) {
    return
  }
  const data = change(ranking.data)
  if (data !== ranking.data) {
    store.run(() => store.set({ ...ranking, data }))
  }
}

/** Sets or takes away a flag of the selected ranking: frozen, own orders or names. */
export function setRankingFlag(
  store: BoardStore,
  flag: 'frozen' | 'own' | 'named',
  on: boolean,
) {
  setRankingData(store, (data) => {
    if ((data[flag] === true) === on) {
      return data
    }
    const next = { ...data }
    if (on) {
      next[flag] = true
    } else {
      delete next[flag]
    }
    return next
  })
}

/** Highlights so many places of the selected ranking. */
export function setRankingTop(store: BoardStore, top: number) {
  const value = Math.max(0, Math.min(MAX_RANKING_TOP, Math.round(top)))
  setRankingData(store, (data) =>
    data.top === value ? data : { ...data, top: value },
  )
}
