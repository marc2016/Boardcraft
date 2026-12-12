# Spec Delta

## ADDED Requirements

### Requirement: Snapping to the grid
While "Snap to grid" is on and the board shows the grid, an element SHALL snap to the fine lines of the grid, every 24 board units, at every zoom. What is moved or placed snaps with the top left corner of its bounds, what is resized with the dragged edges, and a shape being drawn with both corners. Snapping to another element on the same axis SHALL take precedence.

#### Scenario: Moving onto the grid
- **WHEN** an editor drags a sticky note so that its top left corner would end 10 units right of and 5 units below a crossing of grid lines, with no other element nearby
- **THEN** the note's top left corner lies on that crossing

#### Scenario: Resizing to the grid
- **WHEN** an editor drags the right handle of a shape to a point 7 units left of a grid line
- **THEN** the shape's right edge lies on that grid line and its left edge stays where it was

#### Scenario: Drawing a shape
- **WHEN** an editor draws a rectangle from near one grid crossing to near another
- **THEN** the rectangle spans exactly between the two crossings

#### Scenario: Placing with a click
- **WHEN** an editor places a sticky note, a shape or a text with a click
- **THEN** its top left corner lies on the grid crossing nearest to where it would lie without snapping

#### Scenario: Plain background
- **WHEN** an editor moves a note on a board with the plain background
- **THEN** it does not snap to a grid

#### Scenario: Snapping switched off
- **WHEN** "Snap to grid" is off and an editor moves a note
- **THEN** the note ends exactly where it was dragged

### Requirement: Snapping to other elements
While "Snap to elements" is on and an element is moved, resized or drawn, its left edge, horizontal centre and right edge SHALL snap to those of another element in the window within 8 pixels of the screen, and likewise its top edge, vertical centre and bottom edge. The nearest match on each axis wins. Notes, shapes, text and pen strokes count as neighbours; lines and the elements being dragged do not.

#### Scenario: Lining up with a neighbour
- **WHEN** an editor drags a shape so that its top edge comes within 5 screen pixels of the top edge of a sticky note further to the right
- **THEN** the shape's top edge lies exactly on the line of the note's top edge

#### Scenario: Centres
- **WHEN** an editor drags a note so that its horizontal centre comes close to the horizontal centre of a shape above it
- **THEN** the note is centred under the shape

#### Scenario: Both axes at once
- **WHEN** an editor drags an element near a spot where its left edge lines up with one element and its bottom edge with another
- **THEN** it snaps on both axes

#### Scenario: Resizing to a neighbour
- **WHEN** an editor drags the bottom handle of a shape close to the bottom edge of a note beside it
- **THEN** the shape's bottom edge lies on the line of the note's bottom edge

#### Scenario: Too far away
- **WHEN** an editor drags an element whose edges stay more than 8 screen pixels from every edge and centre of the others
- **THEN** it does not snap to an element

#### Scenario: Several elements dragged together
- **WHEN** an editor drags three selected elements together
- **THEN** the box around the three snaps, and the three keep their places to each other

### Requirement: Guide lines while snapping
While an element is snapped to another element, a subtle guide line SHALL be drawn along the shared edge or centre, from the dragged element to the farthest element it is lined up with on that line. Guide lines SHALL be one screen pixel wide at every zoom, shown only to the person dragging, and gone when the pointer lets go. Snapping to the grid draws no guide line.

#### Scenario: Guide line appears
- **WHEN** an editor drags a shape until its top edge snaps to the top edge of a note
- **THEN** a thin line runs along that edge from the shape to the note

#### Scenario: Several neighbours on one line
- **WHEN** the left edges of two notes lie on one line and an editor drags a shape onto that line
- **THEN** one guide line runs along it from the shape to the farther of the two notes

#### Scenario: Guide line goes away
- **WHEN** the editor lets go of the shape
- **THEN** the guide line is gone

#### Scenario: Others see no guide line
- **WHEN** one person drags an element so that it snaps
- **THEN** the others on the board see the element move but no guide line

### Requirement: Dragging without snapping
Holding Alt (⌥ on a Mac) while dragging SHALL leave out snapping to the grid and to elements for as long as it is held, without changing the switches. Moving with the arrow keys SHALL not snap, and neither SHALL drawing with the pen, placing the ends of lines and arrows, or placing connected copies.

#### Scenario: Holding Alt
- **WHEN** an editor drags a note with Alt held to a place next to a grid line and the edge of another element
- **THEN** the note ends exactly where it was dragged and no guide line is shown

#### Scenario: Letting go of Alt during the drag
- **WHEN** the editor lets go of Alt while still dragging
- **THEN** the note snaps again

#### Scenario: Arrow keys
- **WHEN** an editor moves a selected note with an arrow key
- **THEN** it moves by the usual step and does not snap

### Requirement: Aligning elements
An editor SHALL be able to align two or more selected elements left, to their horizontal centres, right, top, to their vertical centres or bottom. Each element moves only along the one axis, to the matching edge or centre of the box around the selection. A line attached to an element at either end SHALL take no part and follow what it is attached to. Aligning SHALL be one step and SHALL not snap.

#### Scenario: Align left
- **WHEN** an editor selects three notes at different horizontal places and aligns them left
- **THEN** all three have the left edge of the leftmost one, and none of them has moved up or down

#### Scenario: Align to vertical centres
- **WHEN** an editor selects a tall shape and a small note beside it and aligns them to their vertical centres
- **THEN** both have their centre on the middle line of the box around them, and neither has moved sideways

#### Scenario: Attached arrow follows
- **WHEN** an editor aligns two shapes that an arrow connects, with the arrow selected too
- **THEN** the shapes are aligned and the arrow still connects them

#### Scenario: One step
- **WHEN** an editor aligns four elements and activates "Undo"
- **THEN** all four are back where they were

### Requirement: Distributing elements
An editor SHALL be able to distribute three or more selected elements horizontally or vertically. The first and the last element along that axis stay in place, and the others move along the axis only, so that the gaps between neighbours are equal, within one board unit. Elements are taken in the order of their centres along the axis. Lines attached at either end take no part. Distributing SHALL be one step and SHALL not snap.

#### Scenario: Distribute horizontally
- **WHEN** an editor selects three notes in a row with gaps of 20 and 100 units and distributes them horizontally
- **THEN** the outer two stay where they are, the middle one moves sideways only, and both gaps are 60 units

#### Scenario: Different sizes
- **WHEN** an editor distributes a wide shape, a small note and a text vertically
- **THEN** the empty space between each pair of neighbours is the same

#### Scenario: Overlapping elements
- **WHEN** the selected elements overlap so much that there is no room between them
- **THEN** they are still spaced with equal gaps, which may be negative, and the outer two stay in place

#### Scenario: Two elements
- **WHEN** only two elements are selected
- **THEN** distributing is not available
