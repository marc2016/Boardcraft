# Design

## Context

#347 gives the panel suggestion chips and a request field `kind` that adds a paragraph of instructions on the server. #338 lets the assistant create to-do lists; #341 lets it count dots; #346 gives it reactions and mood meters and lets answers point to elements. With these, deriving conclusions needs no new tool: it needs the right requests, a way from the answer to the board, and rules for how far a conclusion may go.

## Goals / Non-Goals

Goals: themes, the outcome of votes and next steps with one tap each; a second tap puts the result on the board in a form the team can work with; conclusions can be checked against the board.

Non-goals: assigning people or dates to steps (to-do entries have neither); creating issues in Jira (#316, #317); a report document; judging people's contributions.

## Decisions

### 1. The requests

| Chip | `kind` | The answer |
| --- | --- | --- |
| Find the themes | `themes` | three to seven themes, each with a name, one sentence and pointers to its notes; notes that fit nowhere are listed as such |
| What do the votes say? | `votes` | the ranking by dots and reactions with numbers, ties named, the mood meters; "there are no votes on this board" when there are none |
| Derive next steps | `next_steps` | up to ten steps, each one sentence starting with a verb, each with a pointer to what it follows from; decisions the board shows first, then steps, then open questions |

"What do the votes say?" is shown only when the board has dots, reactions or mood meters, which the browser knows.

### 2. Follow-up buttons

The panel remembers the kind of a turn. Below a finished answer of one of these kinds it shows one button next to "Copy" and "Put on the board":

| After | Button | Follow-up `kind` | What the assistant builds |
| --- | --- | --- | --- |
| `next_steps` | Create as to-do list | `next_steps_list` | one to-do list titled "Next steps" (in the person's language) with one entry per step, next to the content |
| `themes` | Sort the notes by theme | `themes_sort` | per theme a heading (a text element) with its notes lined up below it, in free space or in place when the notes are selected; no note is rewritten, merged or deleted, locked notes stay where they are and are named |
| `votes` | Mark the winners | `votes_mark` | the three notes with the most votes brought to the front with a star emoji element at their corner |

The follow-up runs as an ordinary request of the conversation, so it uses the previous answer as its source and is one undo step. The buttons are fixed in the browser; the model does not decide which appear. Viewers get the chips but not these buttons.

### 3. How far a conclusion goes

Paragraph added for these kinds: "Rest every point on elements of the board and point to them. Say 'the board shows' for what people wrote and 'I conclude' for what you infer. Do not invent names of people, dates, numbers or decisions. If the board is too thin for a conclusion, say what is missing instead."

### 4. Large boards

Theme finding reads the whole board first (#346). For boards over 1,000 notes the answer covers the area the person sees and says so.

## Risks / Trade-offs

- **Conclusions that sound more certain than the board is.** Wording rules, pointers to check, and nothing reaches the board without the second tap.
- **Sorting moves many notes.** One undo step; the layout of tables, groups and stacks is left alone: notes in a table cell, a stack or a group are not moved, and the answer says how many were left.

## As built

- With elements selected the chips are "Summarise the selection" and "Find the themes".
- A follow-up button shows only below the newest answer of the conversation, because the follow-up builds on the answer before it.
- Whether a board has votes: any reaction, any dot, or a mood meter with at least one slider (`store.hasVotes`).

## Open Questions

None.
