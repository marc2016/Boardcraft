# Tasks

## 1. Icon set as static files

- [x] 1.1 Add `@mdi/svg` 7.4.47 as a dev dependency and a unit test that fails when its version differs from `@mdi/js` (`npm test`).
- [x] 1.2 Write `frontend/scripts/icons.mjs`: from `@mdi/svg` write `public/assets/icons/mdi-<version>/index.json` (without deprecated and "Brand / Logo" icons), one `<name>.svg` per icon, and `LICENSE`; write `backend/src/main/resources/icons/mdi-names.txt` (all names, sorted, never dropping names already in the file) and print the names that disappeared. Run it before `vite` in `dev` and `build`; git-ignore the generated folder. Verify: `npm run build` puts about 7,447 SVGs and the index under `dist/assets/icons/`.
- [x] 1.3 Unit test that the committed `mdi-names.txt` contains every name of the installed `@mdi/svg` (`npm test`).
- [x] 1.4 Name the icon set and its Apache-2.0 licence in the README's third-party section and in the "Icons" design convention (icons on the board come from the same set). Verify by reading the README.

## 2. Model and geometry

- [x] 2.1 `model.ts`: `IconData`, `IconElement`, `'icon'` in `ElementType`, `ICON_SIZE = 48`, `ICON_COLORS` (ink strokes, darkened shape outlines, white), `colorsFor('icon')` with the 15 names, `isBox` widened to icons, `hasText` and `isGlyph`. Unit tests: contrast ≥ 3:1 for every colour but white, the seven shared names equal `INK_COLORS`.
- [x] 2.2 Let `isBox` cover icons for docking, line attachment, loose-end outlines and connected copies; use `hasText` where text is concerned (`TextEditor.tsx`, `keys.ts`, `Canvas.tsx`, `actions.ts`). Unit tests: an arrow docks to an icon and follows it, a connected copy of an icon has the same icon, colour and size.
- [x] 2.3 `resized` keeps glyphs square, alone and inside a larger selection; never below `MIN_SIZE`. Unit tests for a side handle, a corner and a mixed selection (`geometry.test.ts`).
- [x] 2.4 Snapping, alignment and distribution treat an icon by its box. Unit test with an icon among shapes (`snapping.test.ts`).

## 3. Drawing icons

- [x] 3.1 `icons.ts`: cache of paths by name with `load(names)`, parsing the single `<path d>` of a fetched SVG, `missing` for a failed fetch; the store loads the names of icons on a board and of icons arriving from others. Unit test with a mocked fetch.
- [x] 3.2 `ElementView`: an icon as nested SVG in its colour over a transparent hit rectangle; the placeholder `mdiHelpBoxOutline` for a missing name. Component test for both.
- [x] 3.3 `picture.ts` awaits the paths of all icons on the board before drawing; test that an exported picture of a board with an icon contains its path (`usePreview.test.tsx` or a new picture test).
- [x] 3.4 Enter and double-click do nothing on an icon; a connected copy of an icon is selected without a text editor. Component test in `BoardScreen.test.tsx`.

## 4. Icon tool and picker

- [x] 4.1 Tool `icon` in `store.ts` with `iconName` and `iconColor` (kept on the device like `penStyle`), key `i` in `TOOL_KEYS`, the tool "Icon" with the toolbar icon `mdiStarFourPointsOutline` for editors only, placing at 48 × 48 on click and back to select. Component test for the key and for viewers.
- [x] 4.2 `IconPicker` (search, recent, categories, virtualized grid as `listbox`, colour row), loaded lazily, built from parts #67 can reuse (`Flyout`, `useDragOut`, `IconColors`); index loading and search over name, aliases and categories. Unit tests for the search ranking; component tests for searching, nothing found, keyboard, colour row and recent icons kept in `localStorage`.
- [x] 4.3 Dragging an icon from the picker onto the board places it where it is dropped and closes the picker. Component or end-to-end test.
- [x] 4.4 Picker layout on a phone: inside the window, no island covered, cells at least 44 px. End-to-end test at phone size.
- [x] 4.5 Check that the main bundle does not contain the index or the picker (`vite build` output: the picker is its own chunk, no icon index in `index-*.js`).

## 5. Colour in the bar at the selection

- [x] 5.1 Icon palette in the bar when only icons are selected: 15 named fields in their drawing colour, selection's colour marked, no "No fill", no slider, keyboard as in the shape palette; mixed selections keep today's colours. Component tests in the selection bar tests.

## 6. Server

- [x] 6.1 `ElementCheck.icon`: keep `x, y, w, h, icon, color`, set `h` to `w`, check the name against `IconNames` (from `mdi-names.txt`) and the colour against the 15 shape colours. Tests in `ElementCheckTests`: valid icon, unknown name, unknown colour, not square, unknown field dropped.
- [x] 6.2 Round trip through the board socket: an icon survives closing and opening a board (existing board integration test pattern).

## 7. End to end and checks

- [x] 7.1 End-to-end tests: place an icon by search, recolour it, dock an arrow to it, make a connected copy, export a PNG with it (`frontend/e2e`).
- [x] 7.2 Run `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:e2e`, the backend tests and `scripts/check-openspec-issues.sh`; all pass.

## Workflow follow-up

- Archive the change and open the pull request with `Closes #66`.
- #67 (emoji) builds on `isGlyph`, `Flyout`, `useDragOut` and `IconColors`, and splits the picker into a frame with sources.
