# Proposal

Issue: #314

## Why

Dot voting is one of the most common steps of a workshop: everybody gets a few coloured dots and sticks them on the ideas they like best. Today people would have to draw circles or copy emoji by hand, nobody can tell a vote from decoration, and there is no way to vote without everyone seeing who voted for what. A dot pool on the board, from which people pull dots, makes voting one drag, and can keep the votes anonymous.

## What Changes

- **New element "Dot pool".** A new tool in the toolbar (key `D`) places a pool. It shows a pile of dots for each of its colours; dragging from a pile pulls out a new dot of that colour, which follows the pointer and lies where it is let go. The pool stays, and can be moved by its strip on top, like a note pad.
- **New element "Dot".** A small round dot in one colour. It is an ordinary element: it can be moved, copied, deleted and undone like any other, and lies above what it was dropped on.
- **Colours.** A pool's settings choose which colours it offers, one to six of the colours of shapes. A new pool offers blue.
- **Named or anonymous.** A pool's settings choose whether its dots carry the name of the person who pulled them. A named dot shows the person's initials and their full name on hover and to screen readers. An anonymous dot shows nothing about who placed it. A new pool is anonymous.
- **Hidden while voting anonymously.** While someone pulls a dot out of an anonymous pool, and for a short while after they let go, the others do not see their pointer or a selection outline around the new dot, so that nobody can watch who puts which dot where. The board's history does not name anybody for placing, moving or removing anonymous dots.
- **Checked by the server.** The server checks pools and dots like every other element.

## Capabilities

### New Capabilities

- `dot-pools`: dot pools and dots: placing a pool, its colours and the named or anonymous setting, pulling dots, what a dot shows, hiding the pointer and the selection while voting anonymously, history without names, and how the server checks them.

### Modified Capabilities

None. The toolbar entry and its key are part of the new capability.

## Impact

- Frontend `frontend/src/whiteboard/`: element types `dotpool` and `dot` in `model.ts`; a new module `dots.ts`; drawing in `ElementView.tsx`; the pull gesture in `Canvas.tsx` next to the tear of a note pad; the settings in the selection bar; the toolbar entry; hiding the pointer in `sync.ts` and anonymous dots out of the shared selection in the store; texts in all eight languages.
- Backend: `ElementCheck` learns `dotpool` and `dot`; `BoardFiles` and the MCP tools know the types (an assistant can move them, not make them); the board socket accepts a hidden pointer and records changes of anonymous dots in the history without a person. No database migration.
- Tests: `ElementCheckTests`, socket tests for the hidden pointer and the anonymous history, component tests for pulling dots and the settings, and an end-to-end test.
