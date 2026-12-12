# Proposal

Issue: #12

## Why

Arrows can only be drawn with a pointer: from the arrow tool, or by dragging or clicking a docking marker. People who use the board with the keyboard alone can select elements, move them, edit them and open their menu, but cannot connect them. That leaves out the most common thing on a whiteboard besides notes.

## What Changes

- **Connect the selection.** With two or more elements selected that arrows dock to, the selection's context menu (also reached with Shift+F10) offers "Connect with arrows". It draws an arrow from each element to the next one in the order they were selected, docked at the sides that face each other, in the line style chosen last. All arrows are one step.
- **A connected copy with the keyboard.** With one element selected that arrows dock to, Alt+Shift with an arrow key does what a click on the docking marker of that side does: an empty copy beside it, connected by an arrow, selected and ready for typing.
- The board's description for screen readers names both.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `whiteboard-canvas`: new requirements "Connecting selected elements with arrows" and "Connected copy with the keyboard".

## Impact

- Frontend only: `actions.ts` (`connectSelection`, `canConnect`), `keys.ts`, `SelectionMenu.tsx`, the board description in `Canvas.tsx`. No server change; the arrows are ordinary line elements.
