import type { HistoryElement, HistoryPage, HistoryStep } from '@/lib/api'

import type { BoardElement } from './model'

/** How many steps one request asks for; the server sends at most 1 000. */
export const PAGE = 1000

/** The board after one step of its history. */
export interface ShownState {
  seq: number
  elements: BoardElement[]
  /** The step that led here; null for the start of the history. */
  step: HistoryStep | null
}

function toElement(element: HistoryElement): BoardElement {
  return {
    id: element.id,
    type: element.type,
    z: element.z,
    data: element.data,
    version: 0,
  } as unknown as BoardElement
}

/** The last step a page reaches. */
export function endOf(page: HistoryPage): number {
  return page.steps.at(-1)?.seq ?? page.frame.seq
}

/** Whether the page can show the state after step `seq`. */
export function covers(page: HistoryPage, seq: number): boolean {
  return page.frame.seq <= seq && seq <= endOf(page)
}

/** The board after step `seq`, from a page that covers it. */
export function replay(page: HistoryPage, seq: number): ShownState {
  const state = new Map<string, HistoryElement>()
  page.frame.elements.forEach((element) => state.set(element.id, element))
  let last: HistoryStep | null = null
  for (const step of page.steps) {
    if (step.seq > seq) {
      break
    }
    if (step.kind === 'gap') {
      state.clear()
    }
    for (const element of step.elements) {
      if (element.deleted) {
        state.delete(element.id)
      } else {
        state.set(element.id, element)
      }
    }
    last = step
  }
  return { seq, elements: [...state.values()].map(toElement), step: last }
}

/**
 * Loads the pages of a board's history as they are needed and keeps them, so
 * that playing and jumping back and forth asks the server only for what is new.
 */
export class HistoryPages {
  private pages: HistoryPage[] = []
  private readonly load: (from: number, to: number) => Promise<HistoryPage>

  constructor(load: (from: number, to: number) => Promise<HistoryPage>) {
    this.load = load
  }

  /** The board after step `seq`. */
  async stateAt(seq: number): Promise<ShownState> {
    let page = this.pages.find((candidate) => covers(candidate, seq))
    if (page === undefined) {
      page = await this.load(seq, seq + PAGE - 1)
      this.pages.push(page)
    }
    return replay(page, seq)
  }

  /** The state if its page is already here, without asking the server. */
  stateIfLoaded(seq: number): ShownState | null {
    const page = this.pages.find((candidate) => covers(candidate, seq))
    return page === undefined ? null : replay(page, seq)
  }
}

/** The ids of the elements a step touched, to outline them. */
export function touchedBy(step: HistoryStep | null): Set<string> {
  return new Set(
    step === null || step.kind === 'gap'
      ? []
      : step.elements.map((element) => element.id),
  )
}
