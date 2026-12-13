# Widen the board settings dialog

Issue: #264

## Why

The board settings dialog is at most 36rem wide. With the members, their roles, the
invite links and the guest links it feels cramped on a desktop screen, while most of
the screen stays empty.

## What Changes

- The board settings dialog may grow to 48rem on wide screens instead of 36rem.
- On a phone it keeps the full width of the screen less its margin, as today.

## Capabilities

### Modified Capabilities

- `board-sharing`: a new requirement on the width of the board settings dialog.

## Impact

- `frontend/src/boards/BoardSettingsDialog.tsx`: one class on the dialog.
- `frontend/e2e/boards.spec.ts`: a test of the width on desktop and phone.
