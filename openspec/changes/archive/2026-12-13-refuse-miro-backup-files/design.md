# Design

## Reading `.rtb` is not possible

A Miro backup is a ZIP with JSON and SVG files, but its board, `canvas.json`, is
encrypted by Miro, and Miro gives out no key (see the
[Miro community](https://community.miro.com/ask-the-community-45/editing-canvas-json-in-backup-rtb-6868)).
The change from the Miro import (`import-boards-from-miro`) already left the format out
for this reason. So this change does not import `.rtb` files; it says why and points to
the import by link.

## Where it is recognised

- In the browser, by the name ending in `.rtb` (any case): the file, which can be large,
  is not uploaded at all, and the overview shows the reason as for a refusal of the
  server (an `ApiError` with the code `miro_backup_file`).
- On the server, by an entry `canvas.json` (at the top or in a folder) in a ZIP without
  `board.json`: covers renamed files and other clients. A Boardcraft file that happens to
  hold a `canvas.json` is still imported, since `board.json` decides.

## Texts

The message names the button "Import from Miro" in each language's wording. It is shown
even where the instance has the Miro import switched off; the sentence is still true there
and the reason for the refusal is the same.
