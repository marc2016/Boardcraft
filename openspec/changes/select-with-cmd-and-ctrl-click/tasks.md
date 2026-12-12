# Tasks

## 1. Toggle key

- [ ] 1.1 Add `frontend/src/whiteboard/platform.ts` with `onApple()` (moved from `SelectionMenu.tsx`) and `togglesSelection(event)` (⌘ on Apple, Ctrl elsewhere); import it in `SelectionMenu.tsx`; verify with unit tests for both user agents
- [ ] 1.2 Treat `togglesSelection(event)` like Shift in `startSelecting` and at the end of a frame in `Canvas.tsx`; verify with `BoardScreen.test.tsx` tests: Ctrl-click adds and takes out on Windows, ⌘-click on a Mac, Ctrl+frame adds, Meta-click on Windows selects only the clicked element
- [ ] 1.3 Keep Ctrl-click on a Mac as the right click; verify with a `BoardScreen.test.tsx` test that a Ctrl `pointerdown` followed by `contextmenu` on a Mac keeps the selection and opens the menu

## 2. Documentation and checks

- [ ] 2.1 Name ⌘-click and Ctrl-click next to Shift-click in the README's "Working on a board"
- [ ] 2.2 Run `npm run lint`, `npm test`, `npm run build` in `frontend`, the e2e suite, and `openspec validate select-with-cmd-and-ctrl-click --strict`
