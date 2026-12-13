# Refuse Miro backup files with a clear message

Issue: #251

## Why

People who leave Miro often have a board backup (`.rtb`) and try it with *Import board*.
The import then fails with the server's English sentence "The file is not a Boardcraft
board file.", untranslated and without saying what to do. An `.rtb` file is a ZIP, but
Miro encrypts the board in it (`canvas.json`) since 2021, so Boardcraft cannot read it;
the import from Miro by link is the way to bring such a board over.

## What Changes

- The overview recognises a file named `*.rtb` before sending it and says, in the
  person's language, that Miro encrypts its backups and that the board can be imported
  by its link with "Import from Miro" instead.
- The server recognises a Miro backup by its `canvas.json` (also when it was renamed) and
  refuses it with the new reason `miro_backup_file`.
- The other refusals of the file import (`invalid_board_file`, `board_file_too_large`,
  `board_file_too_new`, `board_file_not_read`) get texts in all eight languages, so that
  none of them shows the server's English sentence any more.

## Capabilities

### New Capabilities

### Modified Capabilities

- `board-files`: Miro backup files are refused with their own reason, and every refusal of the import is translated.

## Impact

- Backend: `BoardFiles.importZip`, `BoardFileTests`.
- Frontend: `OverviewPage`, error texts in `frontend/src/i18n/*.ts`, `OverviewPage.test.tsx`.
- No database migration, no new configuration.
