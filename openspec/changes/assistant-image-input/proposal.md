# Proposal

Issue: #344

## Why

Workshops produce paper: a flip chart, a wall of real sticky notes, a sketch on a napkin. Getting it onto a board means typing it off. The models behind the assistant read pictures well, but the panel takes only typed text, and the assistant is blind to the pictures that lie on a board: it sees "image, 320 by 240, IMG_2041.jpg" and nothing of what it shows.

## What Changes

- **Pictures with a request.** The panel gets a button to attach up to four pictures (on a phone also straight from the camera); pictures can also be pasted or dropped into the panel. They are shown as small previews above the text field and go to the model with the request: "turn this flip chart into sticky notes", "build this sketch as a flow chart".
- **Looking at pictures on the board.** A new tool `view_images` shows the model up to four image elements of the board, so that "what is on this photo?" or "write the text of the selected screenshot next to it" work.
- **Small and not kept.** The browser scales pictures down before sending (longest side 1,568 pixels). The server checks them like uploads, passes them to the provider and keeps nothing: they are not stored with the board, not logged, and not sent again with later turns.
- **Models that cannot see.** For Anthropic, Gemini and OpenAI the pictures are simply sent. For an own server the administrator says whether the model reads images; if not, the button is hidden. A provider that refuses pictures gives the panel its own message.
- **What a picture says is content.** Text in a picture is treated as text on the board: something to work with, never an instruction.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `board-assistant`: pictures as input, looking at images of the board, what happens to the pictures.
- `administration`: for an own server, whether its model reads images.

## Impact

- Backend `app.boardcraft.assistant`: the request endpoint also takes `multipart/form-data` (the request as JSON plus the pictures); pictures become media of the user message in `AssistantRuns`; `view_images` as a tool of the assistant only (not MCP), which adds the pictures to the next round; a new error code `no_images`; image tokens are counted like all tokens. `ImageFormat` is reused for the check; a scaler for stored images.
- Frontend `AssistantPanel.tsx`: attach, paste, drop, previews, scaling in a canvas, texts in eight languages. Admin section: one switch for an own server.
- No migration (the switch is an instance setting in the existing table).
