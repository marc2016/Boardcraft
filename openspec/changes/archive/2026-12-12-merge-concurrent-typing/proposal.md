# Merge concurrent typing in the same text

Issue: #10

## Why

When two people type into the same note at the same time, the change that reaches the server last replaces the whole text, and what the other one typed is gone. The board is meant for working together, so text typed at the same moment must not be lost.

## What Changes

- The web app remembers the text of each element as the server last had it. When somebody else's text arrives for an element whose own change is still on its way, both changes against that text are merged and the merged text is sent.
- Changes in different places are both kept; changes at the same place or overlapping keep what both typed, the own first.
- The caret of the person typing stays at its place in the text when text of the other person arrives.
- The same merge runs for text typed while the connection was lost.

## Capabilities

### New Capabilities

### Modified Capabilities

- `whiteboard-collaboration`: concurrent changes to the text of the same element are merged instead of the last one winning.

## Impact

Web app only: `textMerge.ts`, `sync.ts`, `store.ts` (`mergeText`), `TextEditor.tsx`. The server stays last-writer-wins; no protocol change.
