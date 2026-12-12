# Make the parking lot match the board design

Issue: #127

## Why

The parking lot (#72) looked unfinished next to sticky notes, to-do lists and the timer:
a thick dashed frame that read like a selection, a plain grey button, and the ring around
one's own parked cursor ("You") was cut off at the top and left, because the list of
parked cursors clips what lies outside it. An empty lot was a large empty box.

![Before](screenshots/before.png)

## What Changes

- The lot becomes a raised card in a pale tint of its colour, with rounded corners and the
  soft shadow of notes and timers, and no frame.
- A parking sign in the lot's colour stands before the label.
- The cursors park in a dashed bay inside the card; an empty bay says "Nobody parked yet".
- Parked cursors are white pills; one's own is marked by a ring inside the pill, so nothing
  clips it.
- "Park me" is a primary button with an icon; "Unpark me" a white outline button.
- Pictures of a board show the card, the sign, the label and the bay.

![After](screenshots/after.png)

## Capabilities

### New Capabilities

### Modified Capabilities

- `cursor-parking`: adds how a lot looks.

## Impact

Frontend only: `ElementView.tsx` (card), `ParkingLots.tsx` (overlay), `parking.ts`
(layout). No data, server or migration change. Behaviour, names and the count are unchanged.
