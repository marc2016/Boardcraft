# Proposal: Use the board on tablets and phones

Issue: #38

## Why

Boardcraft can be opened on a tablet or a phone, but not every board action can be done there. The canvas already takes pointer events, two fingers already pinch and move the view, a long press on an element already opens the menu of the selection, and the islands already fit a narrow window. What is still missing are the actions that need a key or a second mouse button, text editing with the on-screen keyboard, controls large enough for a finger, layouts of the other pages for both orientations, and tests that keep all of this working.

## What Changes

- **Selecting several elements by finger.** On a touch screen the bar at the selection offers a "Select several" switch; while it is on, a tap adds an element to the selection or takes it out. A long press on the empty board opens a small menu with "Select all" and "Select several". Dragging a frame over the empty board with one finger already works and stays.
- **Double tap edits text.** A double tap on a sticky note, a shape or a text starts editing it, as a double click does. The bar at the selection also offers "Edit text" for a single element that holds text, so editing never depends on the timing of two taps.
- **No key needed.** Everything the space bar, Shift, Ctrl+A or Escape does on the board has a finger equivalent: two fingers move the view in every tool, the switch above replaces Shift, the menu above replaces Ctrl+A, and a tap on the empty board clears the selection.
- **On-screen keyboard.** While text is edited, the view follows the edited element so that the keyboard does not cover it, and the islands stay within the part of the window the keyboard leaves free.
- **Touch targets of at least 44 px.** On a coarse pointer, buttons on islands, toolbar, flyouts, the bar at the selection and menus are at least 44 × 44 px, and handles, line ends and docking markers can be hit within 22 px. No control is reachable only by hovering.
- **The browser keeps out of the board.** Pinching or dragging on the board never zooms or scrolls the page, rubber-band scrolling and pull-to-refresh do not happen on the board, and a double tap on an island does not zoom the page; outside the board the browser zoom keeps working.
- **Portrait and landscape.** The board screen keeps its islands clear of each other in both orientations, including a phone in landscape with little height. The board overview, the settings page and the administration fit a phone in both orientations without the page scrolling sideways; the administration shows accounts as a list of cards on a phone.
- **Tests on emulated devices.** The Playwright suite gets a phone and a tablet project with touch and their viewports, in portrait and landscape, and tests for the gestures above. They run in CI next to the desktop project.

Out of scope: Apple Pencil and stylus input (#39), and running the suite in Firefox and Safari (#3). The emulated devices run in Chromium; #3 adds the other engines.

## Capabilities

### New Capabilities

- `board-touch`: How the board is used with fingers: gestures, selecting several elements, editing text with the on-screen keyboard, touch target sizes and keeping the browser's own gestures out of the board.

### Modified Capabilities

- `whiteboard-canvas`: "Infinite canvas with pan and zoom" and "Editing elements" name the finger ways of moving the view and of selecting next to the mouse and keys.
- `board-screen`: "Board screen on narrow screens" covers landscape on a phone and the on-screen keyboard; "Bar at the selection" offers "Select several" and "Edit text" on touch screens.
- `boards`: the overview of boards fits a phone in portrait and landscape.
- `app-shell`: the settings page fits a phone in portrait and landscape.
- `administration`: the list of accounts is readable on a phone without sideways scrolling.
- `delivery-pipeline`: the end-to-end tests run on an emulated phone and tablet as well.

## Impact

- Frontend only; no API, server or data change.
- `frontend/src/whiteboard/Canvas.tsx` (double tap, long press on the empty board, select-several mode, larger reach for touch), `SelectionBar.tsx`, `SelectionMenu.tsx`, `Island.tsx`, `Toolbar.tsx`, `ShapePalette.tsx`, `TextEditor.tsx`, `BoardScreen.tsx`, `store.ts`.
- `frontend/src/pages/AdminPage.tsx`, the boards overview and the settings page for phone layouts; `frontend/index.html` and global CSS for page-level touch behaviour.
- `frontend/playwright.config.ts` and `frontend/e2e/` (touch helpers, device projects); CI time of the e2e job grows.
