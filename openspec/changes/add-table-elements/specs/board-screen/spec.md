# Spec Delta

## MODIFIED Requirements

### Requirement: Toolbar
One floating toolbar SHALL offer the tools select, move the view, sticky note, shape, text, pen, arrow, emoji and icons, timer, to-do list and table, each with an icon, a name and a key. It lies at the bottom centre, and the user SHALL be able to drag it to another edge of the window, where it snaps into place; the choice is kept on the device. Viewers get select and move the view only.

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
