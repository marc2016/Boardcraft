# Proposal

Issue: #29

## Why

Elements can be duplicated on one board, but not taken to another one. Moving a cluster of notes from a workshop board into a project board means typing them again. Copy and paste with the usual keys is what everybody tries first.

## What Changes

- **Copy, cut and paste with the usual keys** (Ctrl/⌘ + C, X, V) while the board has the focus and no text is being edited. Copy puts the selected elements, with their ink and the branches of selected topics, on the clipboard; cut does the same and then deletes them as Delete does.
- **Paste on any board**, also in another tab: the copies get new ids, lie centred where the pointer is (if it is in view) or in the middle of the window, are unlocked, and are selected; all of it is one step. Arrows between copied elements stay docked to the copies; arrows to elements left behind keep their place but come loose. Topics whose parent was not copied start a mind map of their own. Groups become new groups.
- **Images and video previews from another board** are copied to the target board by the server first, so that every board keeps owning its images. If that is not possible, the rest is pasted and the person is told.
- **Other apps** get the texts of the copied elements as plain text, one per line.
- **Server:** `POST /api/boards/{id}/images/copies` with `{ "images": [...] }` copies images the person may see to a board they may edit and answers with the new ids.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `whiteboard-canvas`: new requirements "Copy, cut and paste" and "Pasting on another board".
- `board-images`: new requirement "Images copied for pasting".

## Impact

- Server: `BoardImages.copyImages` (sharing the file copying with board copies), `ImageController`. No migration.
- Web app: `whiteboard/clipboard.ts` (new), `BoardScreen.tsx` (copy, cut and paste events), `lib/api.ts`.
