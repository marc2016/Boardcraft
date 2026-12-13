# Proposal

Issue: #8

## Why

A board only knows its current state: every change overwrites the element it touches, and nothing tells how the board came to look as it does. People want to look back, for example to see how a retro or a workshop unfolded, or to find a sticky note that somebody deleted last week. A "time machine" that plays the board's history step by step answers both, and the history it needs only exists from the day we start writing it down.

## What Changes

- The server keeps a history of each board: every change it accepts to the elements is written as a step, with who made it and when. A step holds only the elements that changed (a diff of the board), not the whole board.
- Every few hundred steps the server also keeps a full picture of the board (a keyframe), so that any point of the history can be shown quickly.
- History is kept for 90 days. Older steps are folded into a keyframe, so the history starts later but nothing in it breaks.
- A new "History" entry in the board's menu opens the time machine: a read-only view of the board with a slider over all steps, play and pause, step back and forward, the playing speed, and who changed what and when at the current step.
- Owners and editors can restore the board to the state shown. The restore is one new change on top of the history, so it can be undone and is itself part of the history.
- Administrators can switch board history off and on for the whole instance in the administration; it is on by default.
- The owner of a board can switch history off and on for that board in the board settings; it is on by default. Switching off stops recording and hides the history but deletes nothing. When it is switched on again, everything that happened meanwhile appears as one marked jump.
- Images that a step of the kept history shows are not cleaned up while that step is kept.

## Capabilities

### New Capabilities

- `board-history`: what the server keeps of a board's past, for how long, who may see it, and how the time machine plays and restores it.

### Modified Capabilities

- `board-screen`: the board island's menu gains the "History" entry, shown while history is on for the board.
- `administration`: a switch for board history of the instance.
- `board-sharing`: the board settings dialog shows the board's history switch, changeable by the owner.

## Impact

- Database: new tables for the steps and the keyframes of a board, columns `history` and `history_gap` on `boards`, a key in `instance_settings` (new Flyway migration). Rows are removed with the board.
- API: the admin settings and the board settings endpoints gain the history switches.
- Backend: `BoardElements` writes a step in the same transaction as each change; a new read endpoint serves keyframes and steps; the image cleanup in `BoardImages` also looks at the kept history; a scheduled job folds old steps.
- Frontend: a new time machine view on the board page that renders elements read-only with the existing canvas, and the menu entry.
- Storage grows with the number of changes. Positions are stored only when a gesture ends, so dragging does not fill the history.
- Boards have no history before this change is deployed; their history starts with a keyframe of the board as it is at the first change after the update.
