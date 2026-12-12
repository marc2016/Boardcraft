## Context

Groups (#7) are flat: elements that share a `group` id in their data are selected, moved, copied and deleted as one, and a second click opens a group.

## Decisions

- **A stack is a kind of group.** Its notes share a `group` id and carry `stacked: true`, and all lie at the same place. This reuses picking, moving, copying, deleting and opening of groups and needs no new element type or migration. The top note is the one with the highest order.
- **Stacks are not grouped further.** Group/Ungroup leave stacked notes out; Spread takes a stack apart. A stack of one is a plain note: when the last but one note leaves, the flag and the id go.
- **Dropping on a note stacks.** When a move of unlocked notes (in no group, or in a stack) ends with the pointer over another unlocked note, they are piled on it. Notes keep their own size and are aligned at the top left. Dropping somewhere else leaves notes as they were, except stacked notes moved without the rest of their stack, which leave it.
- **Look.** Notes below the top are drawn shifted 4 board units down and right per level, up to three levels, without their text; the top note carries a dark round badge with the count at its upper right corner.
- **Spread** from the top note on, at the stack's place, with a 16-unit gap: a row, or a grid about as wide as high.
- **Note pad** (tearing new notes off a pad) is left for a separate issue.
