# Design

## Pictures and recordings from the real app

The screenshot script already serves the built app and mocks the server, including the board socket. It grows three things:

- **More scenes.** A workshop board (mind map, timer, parking lot, to-do list, stack, reactions, a comment, note pad, emoji and icon), a note inbox with guest notes, and a pad on an empty board. A scene may carry extra live state for the socket's `init` (reactions, comments, parkings, inboxes). The mind map is stored where `layoutOf` puts it, with sizes measured in the browser, because the app does not lay out a map that nobody changes.
- **Steps per shot.** A shot may run `act(page)` before its picture, for example to open the comments or the emoji picker.
- **Recordings.** A shot with `record(page, live)` starts `page.screencast` once the page is ready and stops it after the steps, so no loading screen is recorded. `live` lets the script move the other people's pointers and send their elements and reactions over the mocked socket. A headless browser shows no pointer, so an init script draws one, and shows Tab, Enter and Escape for a moment when they are pressed. Videos are recorded at 960×600 and device scale 1 with motion on; pictures stay at device scale 2 with reduced motion.

The time machine recording mocks `/history` and `/history/steps` with the sprint board built up one element a step, Ada and Grace taking turns.

## The page

Plain HTML and CSS as before, no build step. Feature sections alternate text and pictures on wide screens and stack on narrow ones. Videos are WebM (VP8, played by all current browsers), `muted loop playsinline` with `controls` in the HTML; `site.js` removes the controls and plays a video while it is in view, unless the system asks for reduced motion. Everything is still loaded from the page's own origin.

## Truthfulness

Only what is merged on `main` is described as built. Tables (#188) and the MCP server (#142, #144) are shown as "In review", live reactions (#203) and the translation of the board's tools (#15) as "In progress", and older open issues as "Planned". The section on languages says that the board's tools are not translated yet.
