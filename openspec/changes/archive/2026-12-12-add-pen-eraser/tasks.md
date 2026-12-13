# Tasks

## 1. Geometry

- [x] 1.1 `eraser.ts` with `erase(stroke, from, to, radius)`: hit test, division of touched segments, runs, small pieces dropped, per-point arrays carried along; `eraser.test.ts` (miss, middle cut, end cut, whole stroke, dot, long straight segment, highlight/note/group kept, per-point array interpolated, width counted).

## 2. Tool

- [x] 2.1 `Tool` gets `eraser`; `E` in `keys.ts`; toolbar button after the pen, only for editors; tests in `BoardScreen.test.tsx`.

## 3. Canvas

- [x] 3.1 Gesture `erase` in `Canvas.tsx`: one step per drag, skips locked strokes and ink of locked notes, drops erased strokes from the selection, cancel on Escape/second finger.
- [x] 3.2 Stylus eraser button (`buttons & 32`) erases with any tool.
- [x] 3.3 Circle under the pointer, cursor `none`.
- [x] 3.4 Component tests: partial erase, undo/redo as one step, notes and shapes untouched, locked untouched, ink keeps its note.

- [x] 3.5 `store.applyRemoteDeletion` no longer marks an element as deleted by somebody else when the open step removed it itself (the server passes one's own deletion back while the eraser's step is still open); `store.test.ts`.
- [x] 3.6 The toolbar at the side of a low window lets its buttons give up height (one more tool no longer fits at 820 by 700).

## 4. End to end

- [x] 4.1 Playwright: draw a stroke, erase its middle, two pieces remain, undo brings back one stroke; a second page sees the pieces.
- [x] 4.2 Touch project: a finger erases.
- [x] 4.3 After #39: a stylus stroke erased with the eraser keeps pressures on its pieces (`stylus.touch.spec.ts`). The eraser end cannot be sent through CDP (only `buttons` 1), so it is covered by the component test alone.

## 5. Docs

- [x] 5.1 Changelog entry (the toolbar's tooltips are the only list of shortcuts).
