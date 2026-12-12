## 1. Board

- [x] 1.1 Cancel `selectstart` on the board's root element, except from fields where text is typed
- [x] 1.2 Remove an existing text selection when a press on the board begins
- [x] 1.3 Give the layers above the board `select-none`

## 2. Tests

- [x] 2.1 e2e: a resize leaves no text selected, a selection begun on the board is cancelled, the text editor may still select
- [ ] 2.2 Check in Safari that resizing no longer marks text
