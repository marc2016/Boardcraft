## Context

Elements are stored per board under `(board_id, id)`, so element ids only need to be
unique within a board. `BoardCopies` already copies boards keeping element ids.

## Decisions

- **Element ids are kept** on import. They are unique per board, so docked arrows,
  mind-map topics and groups keep pointing at each other without any rewriting.
- **Images get new ids**: each image of the file is uploaded again through the normal
  upload (format check, SVG cleaning, 10 MB limit) and the elements are pointed at the
  new id. Without image storage on the target instance, image elements are left out and
  counted; videos keep working without their preview picture.
- **Checks**: every element goes through `ElementCheck.check` like a live change. An
  unknown type is skipped (a newer version may have more types); a known type with bad
  data refuses the whole file, since that means the file is broken or tampered with.
- **ZIP safety**: only `board.json` and `images/<uuid>` are read, each with its own size
  limit, at most 200 MB unpacked and 5,001 entries, so a small ZIP cannot unpack into
  a huge one.
- **Format version**: `version` is an integer; a file with a higher version than the
  server knows is refused with `board_file_too_new`.
- **Download** goes straight from the server (`Content-Disposition: attachment`, name of
  the board plus `.boardcraft`), so large boards need no memory in the browser.
- **Import result**: if nothing was left out the person lands on the new board;
  otherwise the overview says how many elements were left out and links to the board.
- What is exported is what the server has stored; a move that is not stored yet (#89
  stores positions within two seconds) may be missing.
