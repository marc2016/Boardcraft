# Preview for imported boards

Issue: #250

## Why

A board gets its preview picture only after a person changes something on it. Boards that arrive whole, imported from a board file or from Miro, or made from a template, keep the placeholder in the overview until somebody edits them, which looks as if they were empty.

## What Changes

- When an editor or owner opens a board that has content but no preview picture yet, the web app makes its picture, a few seconds after the board has loaded or when the board is left, whichever comes first.
- Nothing changes for boards that have a picture, for empty boards, for viewers and for guests.

## Impact

- `frontend/src/whiteboard/usePreview.ts`, `BoardScreen.tsx`: the board screen knows whether the board has a picture and makes one if not.
- No server change: the preview is stored with the existing `PUT /api/boards/{id}/preview`.
