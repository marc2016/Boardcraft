# Design

## Context

A lock is the field `locked: true` in an element's data (#28). The web app's store refuses changes to locked elements, except with `{ layout: true }` for what follows from other elements, and except a change of nothing but the lock. The server kept the flag and did not enforce it.

## Goals / Non-Goals

**Goals:** the server keeps locked elements as they are, so that stale tabs and other clients cannot change them; no false refusals of what the web app does today.

**Non-goals:** protecting against an editor who means to change a locked element: an editor can always unlock it first. Live `move` messages during a gesture are not checked: they are not stored, and the stored change that follows is.

## Decisions

### Compare with what is stored, per type

`LockCheck.allowed(stored, incoming)` compares the stored element, run through `ElementCheck` again so that older rows get today's defaults, with the incoming one:

- **Unlocking** (incoming without `locked`): type, z and data must equal the stored ones apart from the lock, as `onlyTheLock` in the web app.
- **Staying locked:** the data must be equal apart from placing:
  - a move as a whole: `x`/`y` of boxes, every point of a pen stroke by the same distance, free line ends by the same distance;
  - line ends: one attached to the same element takes its place from it (its `x`/`y` are not compared); one whose element went may become a free end anywhere;
  - `z` (layout brings notes of a table above it);
  - a note's `cell`, a table's `w`/`h`, a topic's `folded` from true to false.

Numbers are compared by value with a small tolerance, so that `1` and `1.0` and the rounding of browsers do not refuse anything.

Alternative considered: only allow a move of a locked element when the same message also changes the element that causes it (the room, the table, a topic of the map). Rejected: the web app splits large steps into several messages and sends checkpoints during gestures, so the cause and the effect can arrive apart and the change would be refused wrongly. A wrong refusal costs the person their change; a missed one only matters for a stale tab.

### Refuse the whole message

As with every other refusal, nothing of a message is stored if one element of it is refused. The browser forgets the change and takes the board as the server has it. A step is never half stored.

### Where

In `BoardRooms.store` and `BoardRooms.remove`, so that browsers and the MCP server (`apply`) are covered. Guest notes into an inbox (`addGuestNote`) and files dropped on a board write without these and stay so: an inbox that grows with guest notes may be locked.

## Risks / Trade-offs

- A drag of a locked element by a stale tab is still stored. Accepted, see above.
- One more query per stored change for the live elements it touches. It reads by primary key, under the room's lock as before.
