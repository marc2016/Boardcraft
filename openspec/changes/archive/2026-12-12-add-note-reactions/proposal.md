# Proposal

Issue: #42

## Why

People on a board often want to give quick feedback on a sticky note, or vote on several ideas, without writing anything. Today the only way is to write on the note itself or to put a second note next to it, which changes the board's content and needs the editor role. Reactions are split off from #11 (comments and reactions), which stays for comments.

## What Changes

- **Reactions on sticky notes.** A member can put one of six emoji on a sticky note: 👍 👎 ❤️ 🎉 😄 🤔. Each emoji used on a note shows at the note's bottom edge as a small chip with its count. Shapes, text, pens and lines get no reactions in this change.
- **One per emoji and person.** A person can give each emoji once per note. Activating a chip that holds one's own reaction takes it back; activating another chip adds one's own. A person may give several different emoji to the same note.
- **Who reacted.** Hovering a chip, or a long press on a touch screen, shows the names of the people behind it, oneself as "You".
- **Viewers may react.** Viewers can see and give reactions, although they still change nothing else on the board. Reactions are feedback, not content, and the people a board is shown to are often the ones whose feedback is wanted.
- **Live for everybody.** Reactions reach everybody on the board at once, survive closing the board, and are kept through a lost connection like any other change.
- **Reactions belong to their note.** They move with the note. Duplicating a note copies its reactions; a connected copy from a docking point starts without any. Deleting a note hides them, and undoing the deletion brings them back.
- **Undo per step.** Giving or taking back a reaction is one step in the person's own history and can be undone and redone.
- **Checked by the server.** The server refuses unknown emoji, reactions on elements that are not notes or that are deleted, and reactions from people who are not members.

## Capabilities

### New Capabilities

- `note-reactions`: emoji reactions on sticky notes: which emoji exist, who may react, how counts and names are shown, and how reactions follow their note through copying, deleting and undo.

### Modified Capabilities

- `whiteboard-collaboration`: the live connection carries reactions, and viewers may send reactions while every other change of theirs is still refused.
- `board-sharing`: the role "viewer" may react to notes, in addition to looking at the board.

## Impact

- **Database:** a new Flyway migration with a table `element_reactions` (board, element, emoji, account, time), removed together with the element's row or the account.
- **Server:** `BoardRooms` handles new `react` messages and sends reactions in `init` and as `reaction` messages; a new repository for reactions; copying reactions when a duplicate names its source.
- **Browser:** `store.ts` (reactions per note, history steps for reactions), `sync.ts` (new messages, outbox), `ElementView.tsx` and `Canvas.tsx` (chips, picker, hover and long press), `actions.ts` (duplicate carries the source), `SelectionBar.tsx` (a "React" button).
- **Not affected:** the export as image and the overview preview do not show reactions.
