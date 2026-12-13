## 1. Import

- [x] 1.1 Server: refuse a ZIP with `canvas.json` and no `board.json` as `miro_backup_file`
- [x] 1.2 Overview: refuse a file named `*.rtb` before uploading it
- [x] 1.3 Texts for `miro_backup_file`, `invalid_board_file`, `board_file_too_large`, `board_file_too_new` and `board_file_not_read` in all eight languages

## 2. Tests

- [x] 2.1 Backend: a file shaped like a Miro backup is refused with `miro_backup_file`
- [x] 2.2 Unit test: an `.rtb` file shows the reason and is not sent
