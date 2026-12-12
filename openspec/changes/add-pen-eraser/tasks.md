# Tasks

## 1. Geometry

- [ ] 1.1 `eraser.ts` with `erase(stroke, from, to, radius)`: hit test, division of touched segments, runs, small pieces dropped, per-point arrays carried along; `eraser.test.ts` (miss, middle cut, end cut, whole stroke, dot, long straight segment, highlight/note/group kept, per-point array interpolated, width counted).

## 2. Tool

- [ ] 2.1 `Tool` gets `eraser`; `E` in `keys.ts`; toolbar button after the pen, only for editors; tests in `BoardScreen.test.tsx`.

## 3. Canvas

- [ ] 3.1 Gesture `erase` in `Canvas.tsx`: one step per drag, skips locked strokes and ink of locked notes, drops erased strokes from the selection, cancel on Escape/second finger.
- [ ] 3.2 Stylus eraser button (`buttons & 32`) erases with any tool.
- [ ] 3.3 Circle under the pointer, cursor `none`.
- [ ] 3.4 Component tests: partial erase, undo/redo as one step, notes and shapes untouched, locked untouched, ink keeps its note.

## 4. End to end

- [ ] 4.1 Playwright: draw a stroke, erase its middle, two pieces remain, undo brings back one stroke; a second page sees the pieces.
- [ ] 4.2 Touch project: a finger erases.

## 5. Docs

- [ ] 5.1 Changelog entry and the shortcut list, where the tools are listed.
