# Proposal

Issue: #388

## Why

Moderators often need to pick someone or something at random: who starts, which topic comes next, who presents. Today they draw lots outside the board, and nobody can see that it was fair. A wheel of fortune on the board makes the pick visible to everyone, live, and the same for everyone.

## What Changes

- **New element "Wheel of fortune".** A new tool in the toolbar (key `W`) places a wheel: a circle of coloured slices, one per entry, a pointer on top, a spin button in the middle and a line below it that names the last pick.
- **Filling it.** For one selected wheel the selection bar offers its settings: the entries as text, one per line; adding everybody who is on the board in one step; and, when sticky notes are selected together with the wheel, adding their texts in one step.
- **Spinning.** A press on the button in the middle of the wheel, or "Spin" in the settings, spins it. The server picks the entry, so that everybody sees the same spin landing on the same entry, live. The wheel turns for a few seconds and slows down; with reduced motion it shows the result at once. The pick is announced to screen readers.
- **Each once.** A setting of the wheel takes picked entries out, so that every person or topic comes up once; "Start over" brings them all back.
- **Who may spin.** Editors, and guests who may edit. Viewers watch.
- **Everywhere.** Wheels are drawn in the board picture and in PNG and PDF export, are known to board files and to the assistant's tools, and the server checks them with limits on entries and text length.

## Capabilities

### New Capabilities

- `wheels`: wheels of fortune: placing one, entries and filling them, spinning with the server's pick, the animation, taking picked entries out, who may spin, the server's checks.

### Modified Capabilities

None. The toolbar entry and its key are part of the new capability.

## Impact

- Frontend `frontend/src/whiteboard/`: element type `wheel` in `model.ts`; a new module `wheel.ts` (layout, slices, angle, entries from text); `WheelView.tsx` with the spinning drawing; `WheelSettings.tsx` in the selection bar; the toolbar entry and key; a `wheel` message in `sync.ts` and the store; the press on the spin button in `Canvas.tsx`; texts in all eight languages.
- Backend: `ElementCheck` learns `wheel`; the board socket gets a `wheel` message (spin, start over) and keeps the server's pick when a wheel is stored again; `BoardFiles`, the MCP tools and the assistant know the type.
- Tests: `ElementCheckTests`, socket tests for spinning, unit and component tests, an end-to-end test.
