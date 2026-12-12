# Design

## Decisions

- **The clipboard events, not the async Clipboard API.** `copy`, `cut` and `paste` events give `clipboardData`, where a custom type `application/x-boardcraft-elements` can be set next to `text/plain` without asking for a permission. Browsers keep such web custom data across tabs of the same browser, which covers boards in two tabs. Copying between different browsers is not covered.
- **Format:** `{ format: 'boardcraft-elements', version: 1, board, elements }`, the elements as the store holds them. `readCopied` checks the shape and ignores anything else, so a paste from elsewhere falls through to the image and video paste as before.
- **What is copied:** the selection with `withInk` (ink of notes, branches of topics), as for duplicating.
- **Placing:** the copies' common bounds are centred on the pointer if it is inside the window's part of the board, else on the middle of the window (`pasteTarget`). Offsets are rounded to whole units.
- **References:** line ends to copied elements are remapped, others lose `element`/`side` and keep `x/y` (moved with the rest); `topic.parent` is remapped or dropped; `pen.note` is remapped or dropped; groups via `regrouped`; `withLock(…, false)`; `version: 0`; `z` above everything.
- **Images:** for a paste from another board, every image id shown by `image` and `video` elements is sent to the new endpoint, which requires editor rights on the target and viewer rights on each source board, copies files and records under new ids and returns the mapping (images already on the target map to themselves). Elements whose image did not get an id are left out and an announcement says so. At most 100 images per paste.
- **Text selection wins:** with text marked on the page, copy is left to the browser.
- **Reactions and timer state** are not copied; they belong to the original.

## Risks

- A paste of many large images takes a moment; the elements appear when the server has answered.
