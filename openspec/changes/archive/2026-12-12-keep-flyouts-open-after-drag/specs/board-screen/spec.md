## MODIFIED Requirements

### Requirement: Toolbar
One floating toolbar SHALL offer the tools select, move the view, sticky note, shape, text, pen, arrow, emoji and icons, timer, and to-do list, each with an icon, a name and a key. It lies at the bottom centre, and the user SHALL be able to drag it to another edge of the window, where it snaps into place; the choice is kept on the device. Viewers get select and move the view only.

#### Scenario: Choosing a tool
- **WHEN** a user activates a tool or presses its key
- **THEN** it is marked as chosen and the pointer on the board acts accordingly

#### Scenario: Icon tool
- **WHEN** an editor presses `I`
- **THEN** the tool "Emoji and icons" is marked as chosen and its picker opens

#### Scenario: Timer tool
- **WHEN** an editor presses `C`
- **THEN** the tool "Timer" is marked as chosen, and the next click on the board places a timer

#### Scenario: Moving the toolbar
- **WHEN** a user drags the toolbar towards the left edge and lets go
- **THEN** it snaps to the left edge, upright, and is there again after reloading

#### Scenario: After placing an element
- **WHEN** a sticky note, a shape, a text, an arrow, an icon, an emoji or a timer has been placed with a click or a tap on the board
- **THEN** the select tool is chosen again; the pen stays chosen

#### Scenario: After dragging an element out of a flyout
- **WHEN** a sticky note, a shape, an icon or an emoji has been dragged out of a flyout onto the board
- **THEN** its tool stays chosen, and the element is placed without being selected

### Requirement: Flyouts instead of a second toolbar
Choosing the sticky-note tool, the shape tool or the tool for emoji and icons SHALL open a small flyout next to the toolbar with the colours, the shapes or the picker of emoji and icons. An element is placed with a click on the board or dragged from the flyout onto the board. A flyout SHALL stay open after an element has been dragged out of it, until its tool is pressed again, another tool is chosen or Escape is pressed.

#### Scenario: Choosing a colour
- **WHEN** a user chooses the sticky-note tool
- **THEN** a flyout with six colours opens, and the chosen one is used for the next note

#### Scenario: Dragging from the flyout
- **WHEN** a user drags a shape from the flyout onto the board
- **THEN** the shape is placed where it is dropped, and the flyout stays open

#### Scenario: Several notes in a row
- **WHEN** a user drags three colours, one after another, from the flyout of the sticky note onto the board
- **THEN** three notes are placed without the flyout being opened again

#### Scenario: Dragging an icon from the picker
- **WHEN** a user drags an icon from the picker onto the board
- **THEN** the icon is placed in the picker's colour where it is dropped, and the picker stays open with its tab, search and colour unchanged

#### Scenario: Dragging an emoji from the picker
- **WHEN** a user drags an emoji from the picker onto the board
- **THEN** the emoji is placed in the picker's skin tone where it is dropped, and the picker stays open with its tab, search and skin tone unchanged

#### Scenario: Closing a flyout that stayed open
- **WHEN** an element has been dragged out of a flyout and the user then presses its tool again, chooses another tool or presses Escape
- **THEN** the flyout closes

#### Scenario: Several elements with a finger
- **WHEN** on a touch screen a user drags two sticky notes out of the flyout with a finger
- **THEN** both are placed, the flyout stays open, and tapping the tool closes it
