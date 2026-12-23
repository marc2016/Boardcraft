/**
 * What the panel of the AI assistant (#143) shows of a conversation. The
 * server keeps it for the person (#345); where an administrator switched that
 * off, it lives in the tab only and ends with it.
 */

/** What the assistant did on the board in one step. */
export interface AssistantStep {
  tool: string
  count: number
  failed: boolean
}

/** A deletion the assistant asked for that waits for the person, or what became of it. */
export interface AssistantConfirmation {
  request: string
  token: string
  ids: string[]
  count: number
  /** `expired`: asked in another tab or before a reload, where the confirmation is gone. */
  state: 'open' | 'deleted' | 'kept' | 'expired'
  /** How many elements were deleted, once they were. */
  deleted?: number
}

/** The question whether the assistant may reach another board (#343), or what became of it. */
export interface AssistantGrant {
  board: string
  name: string
  mode: 'read' | 'write'
  /** What the server signed for a yes; missing on a question read back from the server. */
  token?: string
  state: 'open' | 'allowed' | 'declined' | 'expired'
}

/** Another board a request wrote to. */
export interface AssistantBoard {
  id: string
  name: string
  did: 'created' | 'copied_to'
}

/** A question the assistant asked back (#359), and what became of it. */
export interface AssistantQuestion {
  question: string
  options: { label: string; description?: string }[]
  recommended?: number
  multiple: boolean
  state: 'open' | 'answered' | 'skipped'
  /** What the person answered, once they did. */
  answer?: string
}

export type AssistantTurn =
  | {
      id: string
      role: 'user'
      text: string
      /** How many pictures went with it; the pictures themselves are not kept. */
      pictures?: number
      /** When it was sent, as an ISO time; missing on turns from before #358. */
      at?: string
    }
  | {
      id: string
      role: 'assistant'
      text: string
      steps: AssistantStep[]
      state: 'running' | 'done' | 'stopped' | 'failed'
      /** Which of the requests to tap it answers, if any. */
      kind?: AssistantKind
      grants?: AssistantGrant[]
      boards?: AssistantBoard[]
      /** What the person asked, kept in the tab to send it again after an Allow. */
      asked?: string
      /** Why it failed, as the server or the connection said. */
      code?: string
      /** When the answer started, and once it ended when it ended, as an ISO time. */
      at?: string
      confirm?: AssistantConfirmation
      question?: AssistantQuestion
    }

/** The requests the panel offers to tap (#347); the server knows how each is answered. */
export type SuggestedKind =
  | 'summary'
  | 'open'
  | 'selection'
  | 'themes'
  | 'votes'
  | 'next_steps'
  // A results document to save as PDF (#360).
  | 'document'

/**
 * What builds a conclusion on the board with a second tap (#348): the kind of
 * the answer it follows, and the kind of the request it sends.
 */
export const FOLLOW_UPS = {
  next_steps: 'next_steps_list',
  themes: 'themes_sort',
  votes: 'votes_mark',
} as const

export type AssistantKind =
  SuggestedKind | (typeof FOLLOW_UPS)[keyof typeof FOLLOW_UPS]

/** The follow-up an answer of this kind offers, if it offers one. */
export function followUpOf(
  kind: AssistantKind | undefined,
): keyof typeof FOLLOW_UPS | null {
  return kind !== undefined && kind in FOLLOW_UPS
    ? (kind as keyof typeof FOLLOW_UPS)
    : null
}

/** The most turns kept and shown; older ones go. */
export const KEPT_TURNS = 40

/** The longest request, as the server takes it. */
export const ASK_LENGTH = 4000

/** How many earlier turns go along with a request. */
const SENT_TURNS = 10

function conversationKey(boardId: string) {
  return `boardcraft.assistant.${boardId}`
}

function privacyKey(boardId: string) {
  return `boardcraft.assistant.privacy.${boardId}`
}

/** The conversation of this tab on a board. A request that was running when the tab reloaded counts as stopped. */
export function readConversation(boardId: string): AssistantTurn[] {
  try {
    const stored: unknown = JSON.parse(
      sessionStorage.getItem(conversationKey(boardId)) ?? '[]',
    )
    if (!Array.isArray(stored)) {
      return []
    }
    return (stored as AssistantTurn[]).map((turn) =>
      turn.role === 'assistant' && turn.state === 'running'
        ? { ...turn, state: 'stopped' }
        : turn,
    )
  } catch {
    return []
  }
}

export function storeConversation(
  boardId: string,
  turns: readonly AssistantTurn[],
) {
  try {
    if (turns.length === 0) {
      sessionStorage.removeItem(conversationKey(boardId))
    } else {
      sessionStorage.setItem(
        conversationKey(boardId),
        JSON.stringify(turns.slice(-KEPT_TURNS)),
      )
    }
  } catch {
    // The conversation then holds until the page is reloaded.
  }
}

/**
 * What marks the note as read. It changes whenever the note says something
 * new, so that it is read once more: that conversations are kept (#345), and
 * that the names of other boards are sent (#343).
 */
function seenValue(kept: boolean, voice: boolean) {
  // Where requests can be spoken (#329) the note says where recordings go.
  return (kept ? 'seen-kept-2' : 'seen-2') + (voice ? '-voice' : '')
}

/** Whether the person has read on this device where the content of this board goes. */
export function privacySeen(
  boardId: string,
  kept: boolean,
  voice = false,
): boolean {
  try {
    // Who read the note before conversations were kept reads it once more: it says something new.
    return localStorage.getItem(privacyKey(boardId)) === seenValue(kept, voice)
  } catch {
    return false
  }
}

export function storePrivacySeen(
  boardId: string,
  kept: boolean,
  voice = false,
) {
  try {
    localStorage.setItem(privacyKey(boardId), seenValue(kept, voice))
  } catch {
    // The note then comes again after a reload.
  }
}

/** What goes along with a new request of what was said before: the last turns that have words. */
export function historyOf(
  turns: readonly AssistantTurn[],
): { role: 'user' | 'assistant'; text: string }[] {
  return turns
    .map((turn) => ({ turn, text: spoken(turn) }))
    .filter(({ text }) => text.trim() !== '')
    .slice(-SENT_TURNS)
    .map(({ turn, text }) => ({ role: turn.role, text }))
}

/** A turn as the model reads it again: pictures are named, not sent again, and a question keeps its options. */
function spoken(turn: AssistantTurn): string {
  if (turn.role === 'user') {
    return (turn.pictures ?? 0) > 0
      ? `${turn.text}\n[${turn.pictures} ${turn.pictures === 1 ? 'picture' : 'pictures'}]`
      : turn.text
  }
  const asked = turn.question
  if (asked === undefined) {
    return turn.text
  }
  const options = asked.options.map((option) => option.label).join(' | ')
  return `${turn.text}\n[You asked: ${asked.question} Options: ${options}]`.trim()
}

/** The turns with every question that is still open marked as skipped. */
export function skippedQuestions(
  turns: readonly AssistantTurn[],
): AssistantTurn[] {
  return turns.map((turn) =>
    turn.role === 'assistant' && turn.question?.state === 'open'
      ? { ...turn, question: { ...turn.question, state: 'skipped' } }
      : turn,
  )
}

/** Steps as they are shown: the same thing done several times in a row is one line. */
export function mergedSteps(steps: readonly AssistantStep[]): AssistantStep[] {
  const merged: AssistantStep[] = []
  for (const step of steps) {
    const last = merged.at(-1)
    if (
      last !== undefined &&
      last.tool === step.tool &&
      last.failed === step.failed
    ) {
      merged[merged.length - 1] = { ...last, count: last.count + step.count }
    } else {
      merged.push(step)
    }
  }
  return merged
}

/** The day of a time as a key: the date in the person's own time zone. */
export function dayOf(at: string): string {
  const date = new Date(at)
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
}

/** Where a new day starts in a conversation: the indexes of the first turn of each day that has a time. */
export function dayStarts(turns: readonly { at?: string }[]): Set<number> {
  const starts = new Set<number>()
  let last: string | null = null
  turns.forEach((turn, index) => {
    if (turn.at === undefined) {
      return
    }
    const day = dayOf(turn.at)
    if (day !== last) {
      starts.add(index)
      last = day
    }
  })
  return starts
}

/** The cards an empty panel offers (#362). */
export type StarterId =
  | 'abilities'
  | 'retro'
  | 'brainstorm'
  | 'mindMap'
  | 'tidy'
  | 'summaryNote'
  | 'selectionSort'
  | 'selectionMindMap'

/**
 * What a card does when tapped: `show` the overview of what the assistant can
 * do without asking the model, `send` its request, or `fill` the field with
 * the start of a request to finish.
 */
export interface Starter {
  id: StarterId
  does: 'show' | 'send' | 'fill'
  /** Whether it changes the board, so that viewers are not offered it. */
  writes?: boolean
}

const STARTERS: Record<StarterId, Starter> = {
  abilities: { id: 'abilities', does: 'show' },
  retro: { id: 'retro', does: 'send', writes: true },
  brainstorm: { id: 'brainstorm', does: 'fill', writes: true },
  mindMap: { id: 'mindMap', does: 'fill', writes: true },
  tidy: { id: 'tidy', does: 'send', writes: true },
  summaryNote: { id: 'summaryNote', does: 'send', writes: true },
  selectionSort: { id: 'selectionSort', does: 'send', writes: true },
  selectionMindMap: { id: 'selectionMindMap', does: 'send', writes: true },
}

/** The most cards an empty panel shows. */
export const MOST_STARTERS = 6

/**
 * The cards that fit the board: building on an empty board, tidying and
 * summarising on a full one, and working on the selection when there is one.
 * The questions about a board stay with the row of suggestions above the
 * field (#347/#348), so that no request is offered twice. Viewers get only
 * the overview.
 */
export function startersFor(board: {
  elements: number
  selected: number
  write: boolean
}): Starter[] {
  const ids: StarterId[] =
    board.selected > 0
      ? ['abilities', 'selectionSort', 'selectionMindMap']
      : board.elements === 0
        ? ['abilities', 'retro', 'brainstorm', 'mindMap']
        : ['abilities', 'tidy', 'summaryNote']
  return ids
    .map((id) => STARTERS[id])
    .filter((starter) => board.write || starter.writes !== true)
    .slice(0, MOST_STARTERS)
}

/** The parts of the overview "What can you do?", in this order. */
export const ABILITIES = [
  'create',
  'draw',
  'format',
  'tidy',
  'summarise',
  'questions',
  'workshop',
] as const
