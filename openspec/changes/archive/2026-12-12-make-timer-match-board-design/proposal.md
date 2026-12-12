# Proposal

Issue: #121

## Why

The timer element (#71) looks like a wireframe next to the rest of the board: a grey outline without depth, small pill buttons of their own kind, the time pressed onto the buttons, and nothing that shows whether it runs. Its end is red while the board timer island (#70) ends in blue. Timers should look like first-class board objects.

## What Changes

- A timer is drawn as a raised card like sticky notes: no outline, a soft shadow, rounded like the islands, filled white or in a pale tint of its colour.
- Its header shows a timer icon in the timer's accent colour, the label, and a status chip ("Paused", "Time's up") instead of loose text.
- A started countdown shows a slim progress bar of the time left; paused it turns grey, ended it is red.
- The time gets clear room between the header and the buttons.
- The buttons on a timer use the look of the island buttons: ghost buttons of one height without their own border, the start or resume button filled in the primary colour.
- The end signal is one for both timers: the element gets a red ring that beats a few times, and the board timer island turns the same red instead of blue. Reduced motion keeps both still.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `timer-elements`: how a timer is drawn and how its end looks.
- `board-timer`: the end of the board timer uses the same end colour as timer elements.

## Impact

- Frontend only: `TimerView.tsx`, `TimerControls.tsx`, `timerReading.ts` (layout and progress), `TimerIsland.tsx`, the `timer-ended` animation in `index.css`.
- No change to the server, the stored data or the protocol. Pictures of the board show the new card without running state.
