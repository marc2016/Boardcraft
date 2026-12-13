# Import boards from Miro

Issue: #62

## Why

People who move to Boardcraft have their workshops and plans on Miro boards and do not want to draw them again. Miro offers no file that other tools can read (images and PDF only; board backups are an Enterprise feature in a closed format), but its REST API v2 returns every item of a board as JSON. So Boardcraft can fetch a board from Miro and rebuild it as a new board, the same way the import of a Boardcraft file (#63) creates one.

## What Changes

- "Import from Miro" next to "Import board" in the board overview. The person pastes the link of a Miro board and gives access to it, then a new board of theirs is created and opens.
- Two ways to give access:
  - **Connect Miro (OAuth):** when the administrator of the instance has registered a Miro app once (client id and secret in `.env`), the person presses "Connect Miro", allows read access in Miro and comes back. The access is kept only in the person's session for this import.
  - **Miro token:** otherwise, and always as a second way, the person pastes a Miro access token. It is used for this one import and is never stored or logged. A short guide in the dialog says how to get one.
- What is imported, rebuilt with Boardcraft's own elements:
  - sticky notes → sticky notes, colour to the nearest note colour
  - shapes → shapes (rectangle, ellipse, diamond; other forms become rectangles and keep their text), colour and fill to the nearest shape colour and opacity
  - text → free text, size to small, medium or large
  - connectors → arrows, docked to the same elements, with route, heads, dashes, width and caption
  - images → images, copied into Boardcraft (not linked to Miro)
  - frames → a rectangle without fill under the elements in it, with the frame's title above it
  - cards and app cards → sticky notes with the title (and the description below it)
  - YouTube and Vimeo embeds → videos, when videos are switched on
  - rotation of notes, shapes, text and images is kept; Miro groups become Boardcraft groups
- Everything else (documents, other embeds, mind map nodes, tables, freehand drawing that the API does not offer) is skipped. When the import is done, the person sees how many elements were imported and how many were skipped, by kind.
- Text from Miro is reduced to plain text; every element passes the same checks as a change made on a board.
- The import runs in the background with a progress bar, respects Miro's rate limits and stops at Boardcraft's limits (5,000 elements, image sizes).
- Administrators can switch the Miro import off in the administration; it is on by default.

## Capabilities

### New Capabilities

- `miro-import`: importing a Miro board through the Miro REST API, access by OAuth or token, the mapping of Miro items to Boardcraft elements, progress and the report of skipped items.

### Modified Capabilities

- `administration`: a switch for the Miro import.

## Impact

- Backend: new package `app.boardcraft.miro` (Miro API client, OAuth flow, item mapping, import job), endpoints under `/api/miro/…`, a flag in `InstanceSettings`, configuration `boardcraft.miro.client-id` / `client-secret`, and `BoardFiles.importBoard` shared with the file import. No database migration: the flag lives in `instance_settings`, and no Miro access is stored.
- Frontend: "Import from Miro" dialog in the board overview, switch in the administration, texts in all eight languages.
- Deployment: `BOARDCRAFT_MIRO_CLIENT_ID` and `BOARDCRAFT_MIRO_CLIENT_SECRET` in `deploy/compose.yaml` and `.env.example`, documented in the README.
- Outbound requests go only to `api.miro.com`, `miro.com` and the image addresses Miro's API hands out.
