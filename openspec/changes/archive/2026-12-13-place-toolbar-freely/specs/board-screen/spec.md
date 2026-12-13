## MODIFIED Requirements

### Requirement: Toolbar
One floating toolbar SHALL offer the tools select, move the view, sticky note, shape, text, pen, arrow, emoji and icons, timer, to-do list and table, each with an icon, a name and a key. It lies at the bottom centre, and the user SHALL be able to drag it anywhere in the window, as described under "Placing the toolbar freely"; the place is kept on the device. Viewers get select and move the view only.

#### Scenario: Choosing a tool
- **WHEN** a user activates a tool or presses its key
- **THEN** it is marked as chosen and the pointer on the board acts accordingly

#### Scenario: Icon tool
- **WHEN** an editor presses `I`
- **THEN** the tool "Emoji and icons" is marked as chosen and its picker opens

#### Scenario: Timer tool
- **WHEN** an editor presses `C`
- **THEN** the tool "Timer" is marked as chosen, and the next click on the board places a timer

#### Scenario: Table tool
- **WHEN** an editor presses `G`
- **THEN** the tool "Table" is marked as chosen, and the next click on the board places a table

#### Scenario: Moving the toolbar
- **WHEN** a user drags the toolbar towards the left edge and lets go
- **THEN** it snaps to the left edge, upright, and is there again after reloading

#### Scenario: After placing an element
- **WHEN** a sticky note, a shape, a text, an arrow, an icon, an emoji, a timer or a table has been placed with a click or a tap on the board
- **THEN** the select tool is chosen again; the pen stays chosen

#### Scenario: After dragging an element out of a flyout
- **WHEN** a sticky note, a shape, an icon or an emoji has been dragged out of a flyout onto the board
- **THEN** its tool stays chosen, and the element is placed without being selected


## ADDED Requirements

### Requirement: Placing the toolbar freely
Where there is room, the toolbar SHALL stay where its handle is let go, inside the window and clear of the other islands. Let go near an edge, it SHALL dock flush to that edge at that point, and snap to the middle of the edge near the middle. Docked at a side it is upright, at the top or bottom flat; away from the edges it keeps its orientation. The place SHALL be kept on the device, relative to the window.

#### Scenario: Floating away from the edges
- **WHEN** a user drags the toolbar from the bottom edge to the middle of the window and lets go
- **THEN** it stays there, flat, and is there again after reloading

#### Scenario: Docking along an edge
- **WHEN** a user lets the toolbar go close to the bottom edge, towards its left end
- **THEN** it lies flush at the bottom edge where it was let go, not in the middle

#### Scenario: Snapping to the middle of an edge
- **WHEN** a user lets the toolbar go close to the bottom edge and close to its middle
- **THEN** it lies at the middle of the bottom edge, as at the start

#### Scenario: Keeping upright away from a side
- **WHEN** a user drags the toolbar from the left edge into the window and lets go
- **THEN** it stays upright where it was let go

#### Scenario: Not on another island
- **WHEN** a user lets the toolbar go on top of the island with undo and zoom
- **THEN** it is pushed just clear of that island

#### Scenario: Window made smaller
- **WHEN** the window is made smaller after the toolbar was placed near its right edge
- **THEN** the toolbar stays fully inside the window

#### Scenario: Flyouts face the room
- **WHEN** the toolbar floats in the upper half of the window and the sticky-note tool is chosen
- **THEN** the flyout with the colours opens below the toolbar

#### Scenario: Back to the start
- **WHEN** a user double-clicks the handle, or presses Home on it
- **THEN** the toolbar goes back to the middle of the bottom edge

#### Scenario: Moving by keyboard
- **WHEN** a user presses Shift and an arrow key on the handle
- **THEN** the toolbar moves a little in that direction; an arrow key alone docks it at the middle of that edge

#### Scenario: Cramped windows
- **WHEN** the board is opened on a phone
- **THEN** the toolbar lies at the bottom and cannot be moved, whatever place was kept
