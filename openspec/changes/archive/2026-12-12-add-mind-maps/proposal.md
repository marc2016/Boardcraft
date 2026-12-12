# Proposal

Issue: #46

## Why

A board is often used to collect and sort ideas around one theme, and a mind map is the quickest way to do that: one central topic, branches added with a key press, and a layout that keeps itself tidy. Today this can only be imitated with sticky notes and connected copies, whose arrows have to be laid out, coloured and kept apart by hand, so a map of more than a dozen ideas turns into work.

## What Changes

- **Topics, a new kind of element:** a mind map is made of topics. Each topic is its own element on the board and names the topic it hangs from; the topic without one is the centre of its map. There is no separate "map" element: the map is the tree of its topics.
- **Starting a map:** a new tool "Mind map" (key `M`) places a central topic with a click or tap; its text is ready for typing at once.
- **Growing it with the keyboard:** with a topic selected, Tab adds a child and Enter a sibling, each ready for typing; typing a letter replaces the text of the selected topic; the arrow keys move between topics along the tree; Delete removes a topic with its branch. While typing in a topic, Tab and Enter finish the text and add the next topic, so a whole map can be typed without the mouse.
- **Automatic layout:** the branches of the centre are spread to its right and left, every branch below the one before, so that no two branches overlap. The layout follows every change: new topics, longer texts, folding, deleting. Dragging the centre moves the whole map; dragging any other topic takes its branch along and drops it under another topic, on the other side of the centre, or at another place among its siblings.
- **Folding:** a branch can be folded and unfolded with a button where its line leaves the topic, or with Ctrl+/ (Cmd+/ on a Mac). A folded branch shows how many topics it hides. The folding is shared with everybody.
- **Branch lines:** topics are joined by curved lines, drawn by the board from the tree rather than stored. Each main branch has its own colour, which its whole branch shares, and lines become thinner from the centre outwards. The colour of a main branch can be changed like any colour.
- **Like any element:** topics are shared live, each change is one step for undo, they are kept by the server, exported in pictures, readable with a screen reader, and ordinary arrows can still be docked to them.
- **With a finger (#38):** a selected topic shows buttons, at least 44 px, to add a child or a sibling and to fold, so a map can be grown on a tablet without a keyboard.

## Capabilities

### New Capabilities

- `mind-maps`: topics and the tree they form, starting a map, adding, editing, moving and deleting topics, keyboard and touch use, automatic layout, folding, branch lines and colours, collaboration and undo, export, and the server's check of topics.

### Modified Capabilities

None. The rules for elements in general (`whiteboard-canvas`, `whiteboard-collaboration`, `board-touch`) apply to topics unchanged; what is special about topics is all in `mind-maps`.

## Impact

- **Frontend, board model** (`frontend/src/whiteboard/model.ts`): a new element type `topic`, with text, size, the topic it hangs from, a side and an order among its siblings, an optional colour and a folded flag.
- **Frontend, new module** `frontend/src/whiteboard/mindmap.ts`: the tree of a map, the layout, the colours and widths of branches, and the moves along the tree for the keys.
- **Frontend, board** (`Canvas.tsx`, `ElementView.tsx`, `actions.ts`, `keys.ts`, `store.ts`, `Toolbar.tsx`, `SelectionBar.tsx`, `picture.ts`, `reading.ts`, `geometry.ts`): the tool, drawing topics and branch lines, hiding folded branches, the keys, dragging a branch, duplicating and deleting branches, export, and reading out.
- **Backend** (`ElementCheck.java`): checks and keeps elements of type `topic`. No database change: elements are stored as JSON already.
- **Parallel work:** #69 (to-do list element) also adds an element type; the two touch the same lists of types and will need a small merge, but no shared design.
- **Not part of this change:** grouping (#7), importing or exporting maps as text or other formats, and other layouts such as org charts or a one-sided tree.
