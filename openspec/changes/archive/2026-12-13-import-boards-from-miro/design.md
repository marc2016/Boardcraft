## Context

Boardcraft can already create a board from a Boardcraft file (`BoardFiles.importFile`, #63): it checks every element with `ElementCheck`, uploads the images and stores the elements in one go. A Miro import is the same at its end; what differs is where the elements come from.

Miro offers no open export format. Its REST API v2 does return a board's items:

- `GET /v2/boards/{board_id}` – name of the board
- `GET /v2/boards/{board_id}/items?limit=50&cursor=…` – every item, paged: `type`, `data`, `style`, `position` (centre of the item; relative to the board centre or to the top left of the parent frame), `geometry` (width, height, rotation), `parent`
- `GET /v2/boards/{board_id}/connectors?limit=50&cursor=…` – connectors with `startItem`/`endItem`, `shape`, `style` and `captions`
- `GET /v2/boards/{board_id}/groups` – groups of items
- images: the item's `data.imageUrl` with `format=original&redirect=true` answers 307 to the file, which is fetched without the token

All need the scope `boards:read`. Access tokens of the OAuth flow last 60 minutes, which is enough for one import. Miro limits calls by credits per minute and answers 429 when they are used up.

## Goals / Non-Goals

**Goals:**

- Import a Miro board as a new board owned by the person, with every element type that Boardcraft has an equivalent for.
- Work on every instance: OAuth where the administrator set it up, a pasted token everywhere (Marc's choice: both).
- Store nothing of the person's Miro access.
- Tell the person what was left out.

**Non-Goals:**

- Keeping a board in sync with Miro, or importing several boards at once.
- Importing Miro comments, votes, reactions, history or members.
- A Miro backup file (`.rtb`): closed format, Enterprise only.
- Exporting to Miro.

## Decisions

### 1. The server talks to Miro, not the browser

The import runs in the backend (`app.boardcraft.miro`). The browser cannot call the Miro API (CORS), and image files must be uploaded into Boardcraft anyway. The browser sends the board link and, if used, the token; the server answers with a job id at once.

### 2. Access: OAuth when configured, token always

- **OAuth:** `boardcraft.miro.client-id` and `client-secret` (`BOARDCRAFT_MIRO_CLIENT_ID`, `BOARDCRAFT_MIRO_CLIENT_SECRET`). The administrator registers an app at Miro once, with the redirect address `<BOARDCRAFT_BASE_URL>/api/miro/callback` and the scope `boards:read`. `GET /api/miro/connect` redirects to `https://miro.com/oauth/authorize` with a random `state` kept in memory with the account for ten minutes; `/api/miro/callback` checks the state, exchanges the code at `https://api.miro.com/v1/oauth/token`, and returns to the overview, where the dialog reopens with the link the person had entered (kept in `sessionStorage`). The refresh token is thrown away. The access token is kept in memory per account (not in the HTTP session, which Spring Session stores in the database) for at most 55 minutes and removed when the import ends.
- **Token:** the import request may carry a token instead. It is held only in the running job's memory and dropped when the job ends; it is never written to logs, the database or error messages. The dialog explains how to get one: create an app in Miro's developer settings, give it `boards:read`, "Install app and get OAuth token".
- `GET /api/miro` tells the web app whether the import is on, whether OAuth is configured and whether the session is connected.

Alternative considered: only one of the two. OAuth alone leaves instances without setup without an import; a token alone makes every person go through Miro's developer settings.

### 3. A background job per person

`POST /api/miro/imports {link, token?}` parses the board id from the link (`miro.com/app/board/<id>/`), starts a job on a small executor and answers 201 with the job. `GET /api/miro/imports/{id}` returns `{state, done, total, board?, skipped{kind: count}, error?}`; the dialog polls it every second. One running job per person; a job and its result are kept in memory for ten minutes, then forgotten. A restart of the server ends running jobs (the person starts again; nothing half-made stays, see 6).

### 4. Reading Miro

Items, connectors and groups are fetched page by page (50 per page). On 429 the client waits as long as `Retry-After` says, otherwise with growing pauses, up to five tries. Other errors map to clear reasons: 401 → `miro_access_denied` (token wrong or expired), 403/404 → `miro_board_not_found` (no access or wrong link). Calls go only to `api.miro.com` and `miro.com`; image files are fetched from the https address the API returns, without cookies or the Miro token, not from private network addresses, and at most `ImageStore`'s size per image.

More than 5,000 importable elements → the job ends with `board_file_too_large` before anything is created.

### 5. Mapping

Positions: Miro gives the centre of an item, relative to the board centre, or for children of a frame relative to the frame's top left. The mapper resolves parents first, converts to absolute centres, then to Boardcraft's top-left boxes (`x = cx − w/2`). Miro's board centre becomes Boardcraft's origin. Sizes stay in board units 1:1.

| Miro                     | Boardcraft | Details |
| ------------------------ | ---------- | ------- |
| `sticky_note`            | `note`     | Size as in Miro. `fillColor` names: yellow, light_yellow, orange → yellow/orange; light_pink, pink, red → pink; violet → purple; light_blue, blue, dark_blue, cyan → blue; light_green, green, dark_green → green; gray, black → yellow. |
| `shape`                  | `shape`    | `rectangle`, `round_rectangle` → rectangle; `circle` → ellipse; `rhombus` → diamond; all other forms → rectangle. `fillColor` to the nearest of `SHAPE_COLORS` by colour distance; `fillOpacity` to the nearest of 20/40/60/80/100; transparent fill → `fill: false`, colour from `borderColor`. Text kept. |
| `text`                   | `text`     | Width from `geometry.width`; `fontSize` ≤ 18 → s, ≤ 30 → m, else l; `color` to the nearest ink colour. |
| `connector`              | `line`     | Ends docked to the imported elements; `snapTo` top/right/bottom/left → side, `auto` or a free position → nearest side of the box. Free ends at their position. `shape` straight/elbowed/curved → route. `strokeStyle` normal/dashed/dotted → dash. `strokeWidth` → thin/medium/thick. Caps: none → no head; arrow, stealth, filled_triangle → arrow; open_arrow, triangle → open; oval, filled_oval → circle; diamond, filled_diamond → diamond; erd_one, erd_only_one → bar; erd_many and other erd_* → crowfoot. First caption → label. Colour → nearest ink colour. A connector whose docked item was skipped keeps that end free. |
| `image`                  | `image`    | File copied and uploaded with `ImageStore`; without image storage, skipped. Name from `data.title`. |
| `frame`                  | `shape`, `text` | Grey rectangle without fill, below everything inside it, and the frame's title as free text above its top left corner (inside a shape the title would sit in the middle, under the notes). |
| `card`, `app_card`       | `note`     | Yellow note with the title, and the description in a new line, as plain text. |
| `embed` of YouTube/Vimeo | `video`    | Only when videos are on (`InstanceSettings.videosEnabled`), through the existing video check. |
| everything else          | –          | Skipped and counted by its Miro type. |

Text: Miro's HTML is reduced to plain text: `<p>`, `<br>` and list items become line breaks, entities are decoded, every other tag is dropped; lengths are cut to the limits of `ElementCheck`.

Rotation from `geometry.rotation` for notes, shapes, text and images (0–360). Miro groups → one new group id for their imported members, when at least two members were imported.

Order: Miro's items have no z-index in the API; the order of the item list is used (frames first), which matches Miro's stacking in practice.

### 6. Creating the board

The mapper produces the same `board.json` as a Boardcraft file. `BoardFiles.importBoard(accountId, json, files, lenient)` is the part of the file import after unpacking; the Miro import calls it with `lenient`, so that an element that breaks the rules or a picture the instance does not take is left out and counted instead of refusing everything. The checks, the image upload and the storing in one transaction are shared. A board is created only when everything has been fetched and mapped; if Miro fails midway, nothing is created.

### 7. Administration

`InstanceSettings` gets `miro_import` (on unless switched off), shown in the administration next to the video switch. When off, the menu entry is hidden and `/api/miro/**` answers 403 `miro_import_disabled`. Whether OAuth is configured is shown there as information.

## Risks / Trade-offs

- **Miro changes its API** → the mapper reads only documented fields and skips what it does not understand; tests use recorded API answers.
- **Token handling** → a token in a request body could leak through logs: request bodies are not logged, the request record leaves the token out of its `toString`, the token is never echoed, errors carry only reasons.
- **Images from addresses the API hands out** → fetched without credentials, only over https, only to public addresses, size-limited.
- **Big boards take a while** because of rate limits → background job with progress; the person may leave the dialog and finds the board in the overview afterwards.
- **Frame as rectangle is not a real frame** → acceptable until Boardcraft has frames; noted in the report text ("Frames became rectangles").

## Migration Plan

No database migration. New optional environment variables; without them the token way still works. Parallel changes (#13 guest links, translations) add Flyway migrations; this change adds none, so the numbering cannot clash.

## Open Questions

None. Access by OAuth and token was decided by Marc on 13 Dec 2026.
