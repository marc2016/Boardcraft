## Why

Issue: #220

The "Show everything" button made the island with undo and zoom wider, and the
toolbar gained its row toggle, so between 1344 and 1412 px they meet at the bottom.

## What Changes

- The island with undo and zoom lies at the bottom only from 1412 px on.

## Capabilities

### Modified Capabilities

- `board-screen`: new width for the zoom island at the bottom.

## Impact

`BoardScreen.tsx` breakpoint and its browser test.
