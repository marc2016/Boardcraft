# mind-maps Specification

## Purpose

Lets people build mind maps on a board: a central topic with branches that are quick to add with the keyboard or a finger, that lay themselves out and that can be folded, shared live like any other element.

## Requirements

### Requirement: Topics form a mind map
A mind map SHALL consist of topics, each its own element with text. Every topic except one SHALL hang from another topic of the same map; the topic that hangs from none is the centre. A main topic hangs from the centre, and a board MAY hold several maps.

#### Scenario: A map of three topics
- **WHEN** a map has a centre "Trip" with the main topics "Food" and "Route"
- **THEN** the board holds three topic elements, and "Food" and "Route" hang from "Trip"

#### Scenario: Two maps on one board
- **WHEN** an editor starts a second map elsewhere on a board that has one
- **THEN** both maps are shown, each laid out on its own

### Requirement: Starting a mind map
The toolbar SHALL offer a tool "Mind map", also chosen with the key M. A click or tap on the board with it SHALL place a central topic there with its text ready for typing, as one step, and the tool SHALL go back to select.

#### Scenario: New map with a click
- **WHEN** an editor chooses "Mind map" and clicks on the empty board
- **THEN** a central topic is placed at the click, selected and ready for typing

#### Scenario: Readers cannot start a map
- **WHEN** a person who may only read a board opens it
- **THEN** the tool "Mind map" is not offered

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

### Requirement: Typing replaces the text of a topic
With one topic selected and not being edited, typing a printable character SHALL start editing it with that character in place of its text. F2, a double click and a double tap SHALL start editing with the text kept. An empty text SHALL be kept as an empty topic.

#### Scenario: Typing over a topic
- **WHEN** an editor selects the topic "Route" and types "W"
- **THEN** the topic is being edited and its text is "W"

#### Scenario: Correcting a topic
- **WHEN** an editor selects the topic "Route" and presses F2
- **THEN** the topic is being edited with "Route" kept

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

### Requirement: Other moves follow the layout
Moving topics in other ways than by dragging, such as aligning, distributing or snapping, SHALL NOT break the layout: a topic other than the centre SHALL stay in its place in the map. Snapping to the grid and to other elements SHALL apply to the centre only.

#### Scenario: Aligning two topics
- **WHEN** an editor selects two topics of one map and aligns them to the left
- **THEN** both stay where the layout puts them

### Requirement: Deleting topics
Deleting a topic SHALL delete its whole branch, as one step. Deleting the centre SHALL delete the whole map. A topic whose topic above is gone, because a deletion and another change crossed, SHALL be shown as the centre of a map of its own.

#### Scenario: Deleting a branch
- **WHEN** an editor selects "Food", which has two children, and presses Delete
- **THEN** "Food" and both children are gone, and Undo brings all three back

### Requirement: Duplicating topics
Duplicating a selection SHALL duplicate the selected topics with their branches. A duplicated centre SHALL make a new map; a duplicated topic other than the centre SHALL be added as its sibling, below it.

#### Scenario: Duplicating a branch
- **WHEN** an editor selects "Food" and duplicates it
- **THEN** a copy of "Food" with copies of its children hangs from the same centre below it

### Requirement: Folding a branch
A topic with children, other than the centre, SHALL show a button where its line leaves it that folds and unfolds its branch; Ctrl+/ (Cmd+/ on a Mac) SHALL do the same for the selected topic. A folded branch SHALL hide all topics below it and SHALL show the number of hidden topics on its button. Folding SHALL be shared with everybody, kept with the board and be one step.

#### Scenario: Folding
- **WHEN** an editor folds "Food", which holds five topics below it
- **THEN** those topics are hidden, the button shows 5, and the map closes the gap

#### Scenario: Adding to a folded branch
- **WHEN** an editor presses Tab on a folded topic
- **THEN** the branch unfolds and the new child is ready for typing

#### Scenario: Selection inside a folded branch
- **WHEN** a person folds a branch that holds a topic another person has selected
- **THEN** that topic is no longer selected for the other person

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

### Requirement: Colours of branches
Each main topic SHALL have a colour, which its line and every topic and line of its branch SHALL share. A new main topic SHALL get the first colour of a fixed order of distinct colours that no sibling has, and the colour of a main topic SHALL be changeable like that of other elements. The centre SHALL have a colour of its own.

#### Scenario: New main topics differ
- **WHEN** an editor adds three main topics to a new map
- **THEN** each has a different colour, shared by its line

#### Scenario: Recolouring a branch
- **WHEN** an editor gives the main topic "Food" the colour green
- **THEN** "Food", its line and all of its branch are drawn in green

### Requirement: Looks of topics
The centre SHALL be drawn as a filled rounded box with large text, main topics as rounded boxes outlined in their colour, and deeper topics as text on a line in their colour. A topic's width SHALL follow its text up to a largest width, beyond which the text wraps, and its height SHALL follow the text. Text SHALL meet a contrast of at least 4.5:1 on its background.

#### Scenario: Width follows the text
- **WHEN** an editor types a short word into a topic
- **THEN** the topic is just wide enough for the word

### Requirement: Mind maps with a finger
On a touch screen, a selected topic SHALL show buttons of at least 44 px to add a child and, except on the centre, a sibling, each where the new topic will go. A selected centre SHALL show an add button on each of its four sides, adding a main topic in that direction. The fold button SHALL be reachable with a finger. Dragging a topic with a finger SHALL move its branch as with a pointer.

#### Scenario: Growing a map on a tablet
- **WHEN** an editor on a tablet taps a topic and then its button for a child
- **THEN** a child is added and the on-screen keyboard opens for its text

#### Scenario: A main topic upwards with a finger
- **WHEN** an editor on a tablet taps the centre and then the add button above it
- **THEN** a main topic is added above the centre and the on-screen keyboard opens for its text

### Requirement: Mind maps are shared live and undone per step
Every change of a map SHALL reach everybody on the board like any change of elements, and each action of an editor, such as adding a topic with its text, moving a branch, folding or deleting, SHALL be one step of their own undo and redo, including the layout it causes.

#### Scenario: A topic appears for the others
- **WHEN** one editor adds a topic and types its text
- **THEN** the others see the topic in its place and its text

#### Scenario: Undoing an added topic
- **WHEN** an editor adds a topic with Tab, types "Pasta" and activates Undo
- **THEN** the topic is gone and the map is laid out as before

### Requirement: Arrows and export work with topics
Ordinary arrows SHALL attach and dock to topics like to other elements and SHALL be hidden with a folded topic. Exported pictures and the board preview SHALL show the topics and branch lines as on the board, without the fold and touch buttons, and without folded branches.

#### Scenario: Export of a folded map
- **WHEN** an editor exports a board with a folded branch as a picture
- **THEN** the picture shows the map with the branch folded and its lines curved and coloured

### Requirement: Topics are readable with a screen reader
A topic SHALL be announced with its text, its level in the map, the number of its children and whether it is folded, and moving between topics with the arrow keys SHALL announce the topic reached.

#### Scenario: Reaching a topic
- **WHEN** a person moves with the arrow keys to a folded topic "Food" with three children
- **THEN** the screen reader announces "Food", that it is on level 1, has 3 children and is folded

### Requirement: Topics are checked and stored by the server
The server SHALL accept elements of type topic with a position, a size, text, a side of left, right, up or down, an order, a folded flag, an optional colour from the colours of shapes, an optional id of the topic it hangs from and an optional mark, given either as an emoji of the board's emoji set or as an icon of the board's icon set but not both, and SHALL refuse every other value. It SHALL NOT check that the topic above exists, as for the ends of lines.

#### Scenario: A topic above the centre
- **WHEN** a browser sends a topic whose side is "up"
- **THEN** the server stores it

#### Scenario: A topic with an unknown side
- **WHEN** a browser sends a topic whose side is "diagonal"
- **THEN** the server refuses it as an invalid element

#### Scenario: A topic whose topic above was just deleted
- **WHEN** a browser sends a topic that hangs from a topic deleted a moment before
- **THEN** the server stores it, and it is shown as a centre of its own

#### Scenario: A topic with a mark
- **WHEN** a browser sends a topic with the emoji 👍
- **THEN** the server stores it with its mark

#### Scenario: A topic with two marks
- **WHEN** a browser sends a topic with both an emoji and an icon, or with an emoji outside the set
- **THEN** the server refuses it as an invalid element

### Requirement: Buttons to add topics with any pointer
For an editor, the one selected topic SHALL show a button to add a child and, except on the centre, a button to add a sibling, whether the person uses a mouse, a trackpad, a pen or a finger. Hovering a button SHALL name its action and its key.

#### Scenario: Adding a deeper level with a trackpad
- **WHEN** an editor with a trackpad selects a topic below the centre and clicks its button for a child
- **THEN** a child is added one level deeper and opens for typing

#### Scenario: Readers see no add buttons
- **WHEN** a reader selects a topic
- **THEN** no button to add a topic is shown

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

### Requirement: Marks on topics
A topic SHALL carry at most one mark: an emoji of the board's emoji set or an icon of the board's icon set. The mark SHALL be drawn before the first line of the topic's text, at about the height of a line of its text, and an icon SHALL take the colour of the topic's branch. The size of the topic SHALL include its mark, so that the layout of the map makes room for it. A topic without a mark SHALL look as before.

#### Scenario: A pro point
- **WHEN** an editor gives the topic "Cheap" the mark 👍
- **THEN** the topic shows 👍 before "Cheap" and grows by the width of the mark, and the map is laid out around it

#### Scenario: An icon in the branch colour
- **WHEN** an editor gives a topic of a green branch an icon from the icon set
- **THEN** the icon is drawn in green

### Requirement: Setting a mark from the selection bar
When one or more topics are selected, the selection bar SHALL offer a button to mark them. It SHALL open a choice of ten common markers (➕ ➖ 👍 👎 ✅ ❌ ❓ ⭐ ⚠️ 💡), an entry that opens the full emoji and icon picker, and, when a selected topic has a mark, an entry to remove it. Choosing a mark SHALL set it on every selected topic, replacing any mark they had, as one step of undo.

#### Scenario: Marking two cons at once
- **WHEN** an editor selects the topics "Loud" and "Far away" and chooses ➖ from the mark button
- **THEN** both topics show ➖, and one Undo removes both marks

#### Scenario: Any emoji
- **WHEN** an editor chooses "More…" from the mark button and picks 🚲 in the picker
- **THEN** the selected topic shows 🚲

#### Scenario: Removing a mark
- **WHEN** an editor selects a marked topic and chooses "Remove mark"
- **THEN** the topic shows only its text again and shrinks back

### Requirement: Marks go with their topic
A mark SHALL reach everybody on the board live, SHALL be kept when a topic is copied, pasted or duplicated, and SHALL be shown in exported pictures, the board preview and the time machine as on the board. A screen reader SHALL announce the name of the mark before the topic's text.

#### Scenario: Duplicating a marked branch
- **WHEN** an editor duplicates a branch whose topics carry marks
- **THEN** the copies carry the same marks

#### Scenario: Reaching a marked topic
- **WHEN** a person moves with the arrow keys to the topic "Cheap" marked 👍
- **THEN** the screen reader announces the name of the emoji followed by "Cheap"

### Requirement: A space at the end of a topic stays on its line
While a topic is typed, a space typed at the end of its text SHALL show on the same line, with the caret after it. The topic SHALL NOT grow a line for it.

#### Scenario: Typing a space after a word
- **WHEN** an editor types "Food " into a new sub-topic
- **THEN** the caret stands after the space on the first line
- **AND** typing "trip" gives the topic "Food trip" on one line
