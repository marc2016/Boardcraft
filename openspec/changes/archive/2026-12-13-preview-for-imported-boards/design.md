## Context

Preview pictures are made in the browser (`previewOf` in `picture.ts`), because only a browser can draw the board with its fonts, images and emoji. `useBoardPreview` stores one a while after the person's own last change and when they leave the board. Boards made by the server in one go (import of a board file, import from Miro, a board from a template) never get such a change.

## Decisions

- **Make the missing picture in the browser of the first editor who opens the board.** The server cannot draw the board. The board details the page loads already carry `previewVersion`, null while there is none, so no extra request is needed.
- **Only for boards with content.** An empty new board keeps its placeholder, as the spec asks.
- **Same timing as after a change.** The picture is made `PREVIEW_DELAY` after the board has loaded, so that images have a moment to arrive, or when the board is left before that. Afterwards the hook behaves as before.

## Risks

- Two editors opening the same board at once may both store a picture; the later one wins, which is harmless.
