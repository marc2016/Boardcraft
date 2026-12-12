## ADDED Requirements

### Requirement: Branches grow in four directions
Every main topic SHALL lie in one of four directions from its centre: right, left, up or down, and its whole branch SHALL grow in that direction. With the centre selected and the board focused, Alt+arrow key (Option+arrow key on a Mac) SHALL add a main topic in the direction of the arrow, selected and ready for typing, as one step. Readers SHALL NOT add topics this way.

#### Scenario: A main topic above the centre
- **WHEN** an editor selects the centre "Trip" and presses Alt+Up
- **THEN** a new main topic appears above "Trip", ready for typing

#### Scenario: A branch below grows downwards
- **WHEN** an editor selects a main topic below the centre and presses Tab
- **THEN** the new child appears below that main topic

#### Scenario: Alt+arrow on another topic
- **WHEN** an editor selects a topic other than the centre and presses Alt+Left
- **THEN** no topic is added and the selection stays

## MODIFIED Requirements

### Requirement: Adding topics with the keyboard
With one topic selected and the board focused, Tab SHALL add a child of it and Enter a sibling after it; on the centre, Enter SHALL add a main topic like Tab, on the right or the left, whichever holds fewer topics. The new topic SHALL be selected with its text ready for typing. While typing in a topic, Tab and Enter SHALL finish the text and add the next topic the same way, and Shift+Enter SHALL start a new line.

#### Scenario: Child with Tab
- **WHEN** an editor selects "Food" and presses Tab
- **THEN** a new topic hanging from "Food" appears, ready for typing

#### Scenario: Sibling while typing
- **WHEN** an editor types "Pasta" into a new topic and presses Enter
- **THEN** "Pasta" is kept and a new sibling below it is ready for typing

#### Scenario: Sibling in a branch below the centre
- **WHEN** an editor selects a topic in a branch below the centre and presses Enter
- **THEN** a new sibling appears to the right of it, ready for typing

#### Scenario: Tab on the centre never chooses up or down
- **WHEN** an editor presses Tab on a centre with two main topics above and none on the right or left
- **THEN** the new main topic is placed on the right

#### Scenario: Leaving the map with Escape
- **WHEN** an editor presses Escape while a topic is selected and then Tab
- **THEN** the selection is cleared and Tab moves the focus as on any board

### Requirement: Moving between topics with the arrow keys
With one topic selected, the arrow keys SHALL select another topic of its map instead of nudging: towards the centre the topic it hangs from, away from the centre its first visible child, and across the direction of its branch the sibling before or after it. Where there is none, the selection SHALL stay. From the centre, each arrow key SHALL go to the first main topic in its direction.

#### Scenario: To the child on the right
- **WHEN** "Food" lies right of the centre, has children, is selected, and the editor presses the right arrow key
- **THEN** its first child is selected

#### Scenario: Back to the centre
- **WHEN** a main topic left of the centre is selected and the editor presses the right arrow key
- **THEN** the centre is selected

#### Scenario: Walking a branch below the centre
- **WHEN** a main topic below the centre with two children is selected and the editor presses the down arrow key and then the right arrow key
- **THEN** its first child is selected and then the second

#### Scenario: From the centre upwards
- **WHEN** the centre is selected, a main topic lies above it, and the editor presses the up arrow key
- **THEN** that main topic is selected

### Requirement: Automatic layout of a map
A map SHALL lay itself out from its centre: main topics right, left, above and below it as their direction says, and each topic's children away from the centre, in their order and centred on it: stacked top to bottom on the right and left, side by side from left to right above and below. No two visible topics of a map SHALL overlap. The layout SHALL follow every change of the map, including text and folding, and SHALL be the same for everybody.

#### Scenario: A longer text makes room
- **WHEN** an editor writes a text over three lines into a topic with siblings
- **THEN** its siblings and their branches move apart so that nothing overlaps

#### Scenario: New main topics keep both sides even
- **WHEN** an editor adds a main topic to a centre with three main topics on the right and one on the left
- **THEN** the new main topic is placed on the left

#### Scenario: A wide branch below clears the sides
- **WHEN** a map has tall branches on the right and left and a branch below the centre wider than the centre
- **THEN** the branch below is placed lower, so that it overlaps no topic of the branches on the right and left

### Requirement: Moving a map and its branches
Dragging the centre SHALL move the whole map. Dragging another topic SHALL take its branch along, and on letting go SHALL hang it from the topic it was dropped on, put it among its siblings where it was let go, or move a main topic to the direction of the centre it was let go in; a topic SHALL NOT be hung from its own branch. A branch dropped on the centre SHALL go to the side of the centre it was dropped on. Each move is one step.

#### Scenario: Moving the whole map
- **WHEN** an editor drags the centre of a map
- **THEN** every topic of the map moves with it

#### Scenario: Hanging a branch elsewhere
- **WHEN** an editor drags "Pasta" with its children onto "Route"
- **THEN** "Pasta" and its children hang from "Route" and the map lays itself out again

#### Scenario: Moving a main topic below the centre
- **WHEN** an editor drags a main topic from the right of the centre and lets go below the centre
- **THEN** the main topic and its branch lie below the centre, growing downwards

#### Scenario: Dropped into its own branch
- **WHEN** an editor drags "Food" onto one of its own children
- **THEN** "Food" goes back to where it was

### Requirement: Branch lines
Each topic SHALL be joined to the topic it hangs from by a curved line from the side of that topic towards the child to the side of the child facing it: the right or left side in branches on the right and left, the top or bottom in branches above and below. Lines from the centre SHALL be the thickest and lines further out thinner, down to a smallest width. Branch lines are part of the map, not elements of their own: they cannot be selected and move with the topics.

#### Scenario: Lines follow the map
- **WHEN** a branch is hung under another topic
- **THEN** its line now leaves from that topic, curved

#### Scenario: Lines of a branch below
- **WHEN** a main topic lies below the centre
- **THEN** its line leaves the bottom of the centre and meets the top of the main topic

#### Scenario: Thinner further out
- **WHEN** a map has topics three levels below the centre
- **THEN** the lines to the main topics are thicker than those to the second level, and those than the third

### Requirement: Mind maps with a finger
On a touch screen, a selected topic SHALL show buttons of at least 44 px to add a child and, except on the centre, a sibling, each where the new topic will go. A selected centre SHALL show an add button on each of its four sides, adding a main topic in that direction. The fold button SHALL be reachable with a finger. Dragging a topic with a finger SHALL move its branch as with a pointer.

#### Scenario: Growing a map on a tablet
- **WHEN** an editor on a tablet taps a topic and then its button for a child
- **THEN** a child is added and the on-screen keyboard opens for its text

#### Scenario: A main topic upwards with a finger
- **WHEN** an editor on a tablet taps the centre and then the add button above it
- **THEN** a main topic is added above the centre and the on-screen keyboard opens for its text

### Requirement: Topics are checked and stored by the server
The server SHALL accept elements of type topic with a position, a size, text, a side of left, right, up or down, an order, a folded flag, an optional colour from the colours of shapes and an optional id of the topic it hangs from, and SHALL refuse every other value. It SHALL NOT check that the topic above exists, as for the ends of lines.

#### Scenario: A topic above the centre
- **WHEN** a browser sends a topic whose side is "up"
- **THEN** the server stores it

#### Scenario: A topic with an unknown side
- **WHEN** a browser sends a topic whose side is "diagonal"
- **THEN** the server refuses it as an invalid element

#### Scenario: A topic whose topic above was just deleted
- **WHEN** a browser sends a topic that hangs from a topic deleted a moment before
- **THEN** the server stores it, and it is shown as a centre of its own
