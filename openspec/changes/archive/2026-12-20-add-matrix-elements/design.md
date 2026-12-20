# Design

## Context

Tables (#188) sort notes into cells by a `cell` field on the note and lay them out themselves. Rooms (#270) carry whatever lies in them by its middle and move it along; they lie below every other element. A 2×2 matrix wants the second: the position of a note inside a quadrant carries meaning, so nothing may lay it out.

## Goals / Non-Goals

**Goals:**
- A ready matrix in one click, with common templates in all eight languages.
- Notes dropped on it stay where they are dropped and move with it.
- The counts per quadrant and the contents are readable by people, screen readers and the assistant.

**Non-Goals:**
- Placing notes by a score (e.g. 1–10 per axis), more than 2×2 cells, or ordering inside a quadrant. These can follow as issues.
- A colour picker per quadrant; templates set the colours of the quadrants and the selection bar gives the whole matrix one colour.
- The assistant creating matrices (filed as a follow-up issue).

## Decisions

### 1. Its own element, contents by position

`matrix` holds `x`, `y`, `w`, `h`, `color`, `xAxis`, `yAxis` (names, ≤ 80 characters), `quadrants`: four `{title, color?}` (≤ 80 characters; top left, top right, bottom left, bottom right) and `hideCounts` (true or missing). A quadrant's own colour wins over the matrix's colour. What lies in a matrix is every element apart from rooms and matrices whose middle lies inside its frame, as in a room. A variant of the table was considered and dropped: the table's layout would move the notes, and a field on each note would have to be kept up on every move, copy and paste.

### 2. Order and grabbing

In `inOrder`, rooms lie lowest, then matrices, then the rest, so a note never hides below a matrix that was placed later. A matrix is hit at its axis bands (left and bottom, 44 units), its edge and the title line of each quadrant (40 units); inside the quadrants the board stays free for selecting, drawing and panning, as in a room.

### 3. Moving and resizing

Moving a matrix carries its contents the way rooms do (`carriedBy`, generalised from `carriedByRoom` to rooms and matrices; `withoutCarried` leaves out what a moved matrix carries). Resizing a single matrix moves each carried element so that its middle keeps its place relative to the quadrant area, without changing its size. A locked element in it moves along, as in a room. Deleting or copying a matrix leaves its contents, as with a room.

### 4. Layout

The quadrant area is the frame without the axis bands at the left and bottom. The x axis is drawn along the bottom with an arrow to the right and its name in the middle; the y axis up the left side with an arrow up and its name turned. Each quadrant is a pale bay tinted in its colour with its title at the top left and a count chip at the top right, in the look of tables and parking lots. A new matrix is 960 × 720 (room for about six notes per quadrant); the smallest is 400 × 300.

### 5. Templates

Templates are in `matrix.ts`: axis names, titles and colours, texts from the messages, filled in when chosen. "Effort / value": x Effort, y Value; Quick wins (green), Big bets (blue), Fill-ins (yellow), Time sinks (red). "Urgent / important": x Urgency, y Importance; Schedule, Do now, Drop, Delegate. "Probability / impact": x Probability, y Impact; Watch, Act now, Accept, Reduce. "Blank": the axis names "Axis 1" / "Axis 2", no titles, no quadrant colours.

### 6. Editing names

The store's `editingPart` learns `{kind: 'matrix', id: 'x' | 'y' | 'q0'…'q3'}`. A double click on a title or an axis name opens an input over it; Tab goes on to the next one. Enter on a selected matrix opens the first title.

### 7. Assistant and server

`ElementCheck.matrix` checks the box, the colours, the four quadrants and the text lengths. The MCP reading (`read_board`) adds to every matrix the quadrants with their title and the ids of the notes in them, and to every note in a matrix `matrix: {id, quadrant}`; the server uses the same rule (middle inside the frame, quadrant by the middle of the quadrant area).

## Risks / Trade-offs

- A matrix moved over other notes takes them along the next time it moves, as a room does. Acceptable: what lies on a matrix looks like it belongs to it.
- Notes counted by position: a note half in two quadrants counts where its middle is. That matches what people see.
