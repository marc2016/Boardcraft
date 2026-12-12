# Proposal

Issue: #87

## Why

Pen strokes can only be deleted as a whole element today, after selecting them. Writing and drawing by hand needs an eraser that rubs out just the part that went wrong, as in other whiteboards and drawing apps.

## What Changes

- **Eraser tool** in the toolbar right after the pen, shortcut `E`, only for people who may edit.
- **Rubs out parts:** dragging the eraser removes only the touched part of a pen stroke. The stroke is split into the pieces that remain, each its own `pen` element with the same colour, width, highlight, note and group; a piece too small to see is dropped. A click erases one spot.
- **Only ink:** notes, shapes, text, arrows and every other element stay. Locked strokes and strokes on a locked note stay too.
- **Ink on notes,** also on turned notes (#7), is erased like a free stroke; its pieces stay on their note.
- **Live and one step:** what is erased disappears at once, for everybody, and one drag is one step for undo and redo.
- **Stylus:** the eraser button or eraser end of a stylus (Windows and Surface pens, reported as button 5) erases while it is held, whatever tool is chosen. The Apple Pencil has no eraser end, and its double tap is not passed to web pages (see #39), so on an iPad the eraser is chosen in the toolbar. A finger erases like a mouse.
- **Feedback:** a circle under the pointer shows the eraser's size. Erased parts vanish at once, so there is no separate highlight of what will go.
- **Server:** no change; pieces are ordinary pen strokes and the original is deleted as usual.

## Capabilities

### New Capabilities

- `pen-eraser`: the eraser tool, partial erasing of strokes, what it leaves alone, undo, sharing and stylus eraser.

### Modified Capabilities

None.

## Impact

- Frontend: new `eraser.ts` (geometry of erasing, pure), `store.ts` (`Tool` gets `eraser`), `keys.ts` (`E`), `Toolbar.tsx` (button), `Canvas.tsx` (gesture `erase`, circle, stylus eraser button).
- #39 adds `PenData.pressures`, one value per point. Erasing copies every per-point array along with the points (interpolating where it adds a point), so pressures survive without further work; whichever of the two merges second checks this with a test.
- Backend: none.
