# Tasks

## 1. Server

- [ ] 1.1 Keep `group` (UUID string) on every type and `rotation` (finite number, reduced to [0, 360), dropped when 0) on note, shape, text, icon, emoji and image in `ElementCheck.check`; `ElementCheckTests`.

## 2. Groups

- [ ] 2.1 `group?: string` in `model.ts` with `groupOf`; `groups.ts` with members, `withGroups`, `pickFor`, `groupSelection`, `ungroupSelection`; unit tests.
- [ ] 2.2 Picking in `Canvas.tsx`: press, Shift, the frame and the collapse into an open group; the open group's frame drawn dashed.
- [ ] 2.3 New group ids in `duplicateSelection`; locked elements left out of grouping; tests.
- [ ] 2.4 "Group"/"Ungroup" in `SelectionBar.tsx`, `SelectionMenu.tsx` and Ctrl/⌘ G, Ctrl/⌘ Shift G in `keys.ts`; tests.

## 3. Rotation

- [ ] 3.1 `rotation?: number` in `model.ts`, `frameOf`, `rotationOf`, turned bounds, hitting, outline, docking and facing in `geometry.ts`; tests.
- [ ] 3.2 Drawing turned in `ElementView.tsx` (with the clip of a note's ink) and the text field in `TextEditor.tsx`.
- [ ] 3.3 `rotateSelection` and its steps in `rotation.ts`/`actions.ts`, with strokes and free line ends; tests.
- [ ] 3.4 Rotation handle, turned frame and handles, and resizing a rotated element in `Canvas.tsx`; corner handles in proportion for mixed selections.
- [ ] 3.5 "Rotate 90°" and "Straighten" in `SelectionMenu.tsx`; tests.

## 4. Wrap up

- [ ] 4.1 End-to-end test: group three notes, move and copy them, open the group and colour one; rotate a note with the handle and with the menu, undo.
- [ ] 4.2 Run unit tests, e2e tests, `./mvnw verify` and `scripts/check-openspec-issues.sh`.
