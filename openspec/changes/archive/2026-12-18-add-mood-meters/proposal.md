# Proposal

Issue: #323

## Why

At the start or the end of a workshop, a facilitator often wants to know how the room feels: how energetic people are, how sure they are about a decision, how they liked the day. Today people would draw marks on a line by hand, nobody can tell whose mark is whose, and nobody can answer without everybody seeing who answered what. A mood meter on the board gives everybody their own slider on one scale, named or anonymous.

## What Changes

- **New element "Mood meter".** A new tool in the toolbar (key `O`) places a meter: a scale from a sad face on the left to a happy face on the right, with a strip on top to hold and move it.
- **Everybody has their own slider.** Everybody who can edit the board sees their own slider on the scale and moves it with a press or a drag on the scale; letting go places it there. Each person has exactly one slider per meter, and only they can move it. The others see each placed slider; sliders that lie close are drawn in rows so that each stays visible. A mark shows the average.
- **Named or anonymous.** A meter's settings choose whether the sliders show who they belong to (initials, the full name on hover and to screen readers). A new meter is anonymous.
- **Hidden while answering anonymously.** While someone moves their slider on an anonymous meter, and for a short while after they let go, the others do not see their pointer, and an anonymous meter is never shown to the others as selected by someone. The board's history names nobody for a change of a slider on an anonymous meter.
- **Settings.** For one selected meter the selection bar offers the person's own slider as a slider control (for the keyboard and screen readers), taking their own slider back, the named or anonymous setting and taking all sliders back.
- **Checked by the server.** The server decides whose slider is whose: a slider carries a key that the server derives from the person and the meter, and only that person can set or take back that slider.

## Capabilities

### New Capabilities

- `mood-meters`: mood meters: placing one, own sliders, what the others see, named or anonymous, hiding the pointer and the selection, history without names, settings, and how the server keeps sliders apart.

### Modified Capabilities

None. The toolbar entry and its key are part of the new capability.

## Impact

- Frontend `frontend/src/whiteboard/`: element type `mood` in `model.ts`; a new module `mood.ts`; drawing in `ElementView.tsx`; the slider gesture in `Canvas.tsx`; the settings in the selection bar; the toolbar entry; a `mood` message in `sync.ts` and the store, like the entries of a to-do list; anonymous meters out of the shared selection; texts in all eight languages; a small SHA-256 in `frontend/src/lib/`.
- Backend: `ElementCheck` learns `mood`; `BoardFiles` and the MCP tools know the type; the board socket gets a `mood` message, keeps the sliders of a meter when it is moved, gives each person their voter secret in `init`, and records changes of anonymous meters in the history without a person. A server secret is kept in `instance_settings`; no migration.
- Tests: `ElementCheckTests`, socket tests for sliders and the anonymous history, component tests, and an end-to-end test.
