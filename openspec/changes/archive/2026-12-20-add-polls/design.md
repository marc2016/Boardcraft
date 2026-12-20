# Design

## Context

Mood meters (#323) brought votes that live inside an element: a `mood` message changes one person's slider at a time, the server derives the key of a slider from a per-person `voter` value and the element's id, a put of the meter keeps the stored sliders, and anonymous meters hide the pointer, stay out of the shared selection and leave no name in the history. A poll needs the same, with answers to choose from instead of a value on a scale.

## Goals / Non-Goals

**Goals:**
- One vote per person and poll, which only that person changes, also anonymously.
- Voting is one tap, also on touch, and can be done with the keyboard.
- A result that can stay hidden until it is revealed, and a poll that can be closed and started again.

**Non-Goals:**
- Creating or reading polls through the assistant or the MCP server (own issue).
- Owners of single elements: whoever can edit the board edits the question and the answers, as with every other element.
- Hiding the votes from somebody who reads the raw socket messages: a hidden result is hidden on the screen.
- Votes by viewers: as on mood meters and dot pools, only people who can edit vote.

## Decisions

### 1. One element with its votes inside

`poll` holds `x`, `y`, `w`, `h`, `question` (up to 200 characters), `options` (2 to 10 of `{id, text}`, text up to 100 characters, ids up to 36 letters, digits, `-` or `_`), and the flags `multi`, `named`, `hidden`, `closed` (each true or missing), `locked`, and `votes`: a list of `{key, choices, name?}` with `choices` 1 to 10 option ids. The key is derived as for mood meters: the first 32 hex digits of SHA-256 of `voter + ":" + poll id`, with the same `voter` value from `init`; the browser and the server both reuse the mood code.

### 2. Messages

`{type:'poll', element, op}` with `op` one of `{op:'set', choices}`, `{op:'unset'}` and `{op:'clear'}`. Editors may send it, guests who may edit too. `set` must name existing answers, exactly one unless the poll allows several, and is refused with `closed` on a closed poll, as is `unset`. `clear` works on a closed poll (starting again), not on a locked one; `set` and `unset` work on a locked one. A put of a poll that is on the board keeps the stored votes, without choices of answers that are gone and cut to the first choice when the poll no longer allows several; a new poll (a copy) starts with none; one brought back by undo keeps those sent. The browser shows its own vote at once.

### 3. Look and hit areas

A light tray with rounded corners: a strip on top (a sixth of a new poll's height, at least 14) with grip dots, a person or mask mark, the number of votes, and marks for hidden and closed. Below it the question, bold, then one row per answer: a rounded box with a fill from the left for its share, the text, and on the right the count and the percent (on a hidden result nothing). The person's own choices carry a filled circle (or a ticked box when several are allowed) and a blue border. On a named poll, the initials of up to three voters and "+n" for the rest follow the count. A new poll is two notes wide; its height follows the number of answers. A press on the strip or the question moves the poll; a tap on an answer row votes, without selecting the poll.

### 4. Editing

The selection bar shows, for one selected poll, a button "Poll settings" with a popover: the question and the answers as text fields (add an answer, remove one down to two), "Several answers", "Show names", "Hide result", "Close poll" / "Open poll", "Start again", and "Your vote" as check boxes. Changing the answers changes the poll's height so that each row keeps its size. Texts are stored as typed; a new poll's texts come from the language of the person who places it.

### 5. Anonymity

As for mood meters: the pointer is hidden over an anonymous poll and 16 units around it, and during a vote; the store leaves anonymous polls out of the shared selection; the socket records a `poll` change of an anonymous poll with no account and no guest name.

## Risks / Trade-offs

- With a hidden result, the votes still reach every browser; the screen does not show them. Acceptable for workshops, said in the non-goals.
- Taking an answer away drops the votes on it; somebody who voted only for it has no vote left. That is what one expects when an answer is struck.
- Another element lands on the same free key in parallel work; the key is checked when main is merged in.
