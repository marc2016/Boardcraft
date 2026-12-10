# Proposal

## Why

Boardcraft has a working skeleton but no visual identity: the frontend is the untouched shadcn/ui default (neutral grey, Lucide icons) and the only page is a centred card. Every upcoming change (user-auth, boards-and-sharing, realtime-whiteboard) adds screens, so the look and the frame those screens live in should be settled once, before they are built, instead of being restyled afterwards.

## What Changes

- Introduce the Boardcraft design language in the frontend's theme: light scheme only, a clean look, corners rounded at 12 px (10 px for small controls), and surfaces that float above the page with a short, fairly hard shadow.
- Replace Lucide with **Material Design Icons** (the Pictogrammers open-source library, outline variants) as the single icon set, including inside the shadcn/ui components already copied into the project.
- Add a **drafting-board backdrop**: a fine line grid with stronger major lines behind every page, echoing the whiteboard canvas.
- Add a **glass look**: sidebar, cards, tiles and toolbars become translucent with a light edge so the backdrop shows through, slightly blurred.
- Add an **appearance setting** with exactly two states for the glass look: off (opaque white surfaces on the same backdrop) or on (full glass). There are no intermediate levels.
- Add **playful motion for buttons** everywhere in the app: on hover a button lifts slightly and its icon tilts, on press it gives way, and when it becomes the selected one it pops into place. The motion is small and quick, and it is switched off when the operating system asks for reduced motion.
- Add the **Boardcraft logo**: a mark in which two stacked sticky notes form the letter B, used together with the name "Boardcraft" as a wordmark. The mark also replaces the current browser tab icon.
- Add the **app shell**: a floating sidebar on the left with the logo at the top and navigation below it, and a content area beside it. Pages render inside the shell.
- Add a **Settings** entry in the sidebar that opens a settings page. Its first and, for now, only section is "Appearance" with the glass switch. Later changes add their sections here.
- Show the existing start page (product name, version, server state) inside the shell. Its behaviour is unchanged.

### Assumptions (proposed defaults, not yet confirmed by the owner)

- The glass look is **on** for a first-time visitor.
- The choice is stored **per device** in the browser, not on the account. No server change is needed, and whether glass runs smoothly depends on the device.
- If the operating system asks for reduced transparency, the glass look is off regardless of the stored choice.
- Typeface: Inter, bundled with the app so that no third-party font service is contacted.
- The backdrop uses lines, not dots.

### Decided after implementation

- **Accent colour**: the blue `#2F5BEA`, which served as a placeholder during exploration, is the accent colour. The owner confirmed it; the logo carries it.

### Open points

- **Logo variants**: a single-colour version and one for dark backgrounds do not exist yet. Whether this change needs them is undecided; the light scheme alone does not.

### Roadmap context (not part of this change)

The exploration that led to this change also shaped screens that depend on accounts and boards. They are recorded here so they are not lost; each belongs to the change named.

- **Board overview as the entry page** (boards-and-sharing): after login the user lands on an overview of their boards as tiles. A tile shows a preview of the board on top and its name and further details below. Boards can be collected in folders, which contain tiles in turn. Folders are not in the roadmap of `project-foundation` yet and are additional scope. Open: whether folders are a personal filing system or can be shared, and whether they also appear in the sidebar. The overview replaces the start page at the application root, so the version display must move then.
- **Board settings dialog** (boards-and-sharing): a three-dot menu on each tile opens a modal dialog for the board: rename it, see who has access, see whether an invite link exists and revoke it, and see when the board was created, when it was last worked on and by whom. Open: what members who are not the owner see and may change; whether "last opened by" is tracked in addition to "last edited by".
- **Account and administration entries in the sidebar** (user-auth): "Settings" leads to the account settings, and an "Administration" entry is shown only to administrators.
- **Board preview images** (realtime-whiteboard): tiles need an image of the board; until the whiteboard exists they can only show a placeholder.
- **Board screen layout** (realtime-whiteboard): the canvas fills the window and everything else floats above it, following the appearance setting for the glass look and the button motion of this change.
  - Top left: the logo, which leads back to the overview, and the board name with a menu.
  - Top right: who is currently on the board, a "Share" button and the board settings.
  - Bottom centre: one toolbar with the standard tools (select, move the view, sticky note, shape, text, pen, arrow) using Material Design Icons. The user can move the toolbar.
  - Bottom left: undo, redo and zoom.
  - There is no second permanent toolbar. Choosing the sticky-note or shape tool opens a small flyout above the toolbar from which an element is dragged onto the board or placed with a click, and a small bar with the actions for the selection (colour, duplicate, bring forward, delete) appears next to the selected element.
  - The canvas background can be set to the drafting-board grid or to plain white.
  - Open: whether the background is set per board for everyone (proposed) or per person; whether the toolbar moves freely or snaps to the window edges (proposed: snaps).

## Capabilities

### New Capabilities
- `appearance`: how Boardcraft looks and what users can choose about it: the light scheme, the drafting-board backdrop, the glass look, the two-state appearance setting, how the choice is kept and when the system overrides it, and the motion of buttons.
- `app-shell`: the persistent frame around every page: the sidebar with the logo, its navigation entries, the settings page it leads to, and how the frame adapts to narrow screens.

### Modified Capabilities
<!-- None. The start page keeps the behaviour specified for `platform-runtime` in `project-foundation`; it is only shown inside the shell. -->

## Impact

- **Code**: frontend only. Theme tokens in `frontend/src/index.css`; the copied shadcn/ui components (`button`, `card`) and new ones for the sidebar and the switch; a layout component and a settings route; the logo as a component and as `frontend/public/favicon.svg`; `StartPage` rendered inside the shell; tests for the shell and the appearance setting.
- **Dependencies**: adds the Material Design Icons package and the bundled Inter typeface; removes `lucide-react`. Every shadcn/ui component added from now on needs its Lucide icons replaced.
- **Backend, API, database**: none.
- **Other changes**: independent of the remaining `project-foundation` tasks (CI, README, image publishing). Later changes build their screens inside the shell and add their entries to the sidebar and the settings page.
