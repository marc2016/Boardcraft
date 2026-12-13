import { currentMessages } from '@/i18n'

import type { Reaction } from './model'
import type { BoardStore, ReactionChip } from './store'

/** Who gave a reaction, the person themselves as "You" and first. */
export function namesOf(chip: ReactionChip, store: BoardStore): string {
  const me = store.me?.accountId
  const you = currentMessages().board.you
  const names = chip.people.map((person) =>
    person.accountId === me ? you : person.name,
  )
  const own = chip.people.findIndex((person) => person.accountId === me)
  if (own > 0) {
    names.splice(own, 1)
    names.unshift(you)
  }
  return names.join(', ')
}

/** Gives the person's reaction to a note, or takes it back if it is given. */
export function toggleReaction(
  store: BoardStore,
  note: string,
  emoji: Reaction,
) {
  store.react(note, emoji, !store.hasReacted(note, emoji))
}
