# Proposal

Issue: #69

## Why

Boards are often used to plan work, and today a list of things to do is a sticky note or a text with typed "[x]". Nothing can be ticked off with one click, nobody sees how far the list is, and two people who tick two different lines at the same moment overwrite each other, because an element is always stored and sent as a whole. A to-do list should be an element of its own.

## What Changes

- **To-do element:** a new element type `todo`: a card with an optional title, one of the six sticky-note colours and a list of entries, each with its own id, a text and done or not done. Its height follows from its entries, as the height of free text follows from its text; the width can be changed. It is placed from the toolbar (tool "To-do list", key `L`), and moved, resized, duplicated, deleted, coloured and docked to like the other boxes.
- **Ticking:** a click or tap on an entry's box ticks it or takes the tick back, at once and without selecting the list first, also for people who otherwise only move things around. With the keyboard, the boxes of a selected list can be reached and ticked as well.
- **Editing:** double-click or Enter opens the list for writing. Enter in an entry adds a new one below it, Backspace in an empty entry removes it, and entries can be reordered by dragging their handle or with Alt + arrow up and down. The title is written the same way.
- **Progress:** the header shows "3 of 5" next to the title. Done entries are struck through and greyed. A list can hide its done entries ("Hide done"), which everybody sees; the header then says how many are hidden.
- **Live without overwriting:** ticking, writing, adding, removing and moving one entry is sent to the server as a change of that entry only, and the server applies it to the list as it is stored. Changes of different entries by different people therefore all arrive. Two people typing in the same entry at once still end with the text of the one who finished last (merging that is #10).
- **Undo per step:** ticking an entry, adding, removing or moving one, and writing in one entry (until the entry is left) are each one step in the history of the person who did it. Undo takes back only that step and leaves what others did to other entries.
- **Who may tick:** editors and the owner. Viewers see the list and its progress but cannot tick or change it, as for every other change of the board's content.
- **Pictures and the server:** the list is drawn in the board preview and in the PNG export, and will be in the PDF export (#65), which draws the board the same way. The server checks a list like every element: at most 200 entries, 1,000 characters per entry and 200 for the title, colours and ids checked, unknown fields dropped.
- Not part of this change: assigning an entry to a board member, due dates, turning a sticky note into an entry, and merging concurrent typing in one entry (#10). They can become issues of their own.

## Capabilities

### New Capabilities

- `board-todo-lists`: to-do lists as elements of a board: what a list holds and how it looks, ticking, writing and reordering entries, progress and hiding done entries, sharing changes of single entries live, undo, who may change a list, the server's check and the pictures of a board.

### Modified Capabilities

None. The existing requirements for elements, docking, duplicating and exporting stay as they are; the new capability states where a to-do list takes part in them.

## Impact

- **Frontend, board model** (`frontend/src/whiteboard/model.ts`): new `TodoData` and `TodoElement` with entries, a `todo` member of the element union, the list counted among the boxes that lines dock to, and its colours.
- **Frontend, new module** for to-do lists: the layout (height from the entries), the changes of one entry and their inverses for undo.
- **Frontend, drawing and editing** (`ElementView.tsx`, `Canvas.tsx`, a new list editor next to `TextEditor.tsx`, `Toolbar.tsx`, `keys.ts`, `SelectionMenu.tsx`): drawing the list, the boxes that tick at a click or tap, the editor with Enter, Backspace and reordering, the tool and its key, "Hide done".
- **Frontend, store and sync** (`store.ts`, `sync.ts`): a new kind of history step for a change of one entry, and a new message `todo` that goes through the outbox like any other change.
- **Backend** (`ElementCheck.java`, `BoardRooms.java`): the check of a `todo` element with its limits; a new message `todo` that applies one change of an entry to the stored list under the room's lock and sends the new list to everybody; a `put` of an existing list keeps the stored entries. No database migration: elements are stored as JSON.
- **Tests**: unit tests for the new module, the store and the sync, board screen tests for ticking and editing, server tests for the check and for concurrent changes of two entries.
- **Other work in progress:** the cursor parking lot (#72) and mind maps (#46) also add element types or element behaviour. The changes touch the same lists of types (model, `ElementCheck`, drawing) and have to be merged with care; the message for changes of single entries could serve the parking lot as well.
