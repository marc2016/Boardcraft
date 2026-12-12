# Spec Delta

## ADDED Requirements

### Requirement: Snapping switches
For editors, the board island SHALL show a button named "Snapping" with a magnet icon. It opens a menu with two switches, "Snap to grid" and "Snap to elements", which can be turned on and off independently. The device SHALL remember both for every board; both are on at first. The button SHALL look switched on while at least one of them is on, and SHALL tell assistive technology in words which of them are on. Viewers SHALL not see the button.

#### Scenario: Turning snapping to the grid off
- **WHEN** an editor opens "Snapping" and turns "Snap to grid" off
- **THEN** elements no longer snap to the grid, they still snap to elements, and the menu shows "Snap to grid" as off

#### Scenario: State for a screen reader
- **WHEN** an editor with a screen reader reaches "Snapping" while only "Snap to elements" is on
- **THEN** the button is announced as "Snapping" with the description "Snaps to elements only"

#### Scenario: Remembered on the device
- **WHEN** an editor turns "Snap to elements" off and opens another board, or the same board after reloading
- **THEN** "Snap to elements" is still off there

#### Scenario: At first
- **WHEN** a person opens a board for the first time on a device
- **THEN** both switches are on

#### Scenario: Both off
- **WHEN** an editor turns both switches off
- **THEN** the button no longer looks switched on

#### Scenario: Board without grid
- **WHEN** an editor opens "Snapping" on a board with the plain background
- **THEN** "Snap to grid" keeps its state and the menu says that the board shows no grid

#### Scenario: With the keyboard
- **WHEN** an editor reaches "Snapping" with Tab and opens it with Enter
- **THEN** both switches can be reached with the arrow keys and changed with Space or Enter, and Escape gives the focus back to the button

#### Scenario: Viewer
- **WHEN** a viewer opens a board
- **THEN** the board island shows no "Snapping" button

### Requirement: Context menu of the selection
For editors, a right click on an element, a long press on a touch screen, or the context-menu key or Shift+F10 while the board has the focus SHALL open a menu for the selection. It offers "Duplicate", "Bring to front", "Send to back" and "Delete". With two or more elements selected, it SHALL also offer the six alignments and the two distributions, which are unavailable with fewer than three.

#### Scenario: Right click on a selected element
- **WHEN** an editor has selected three notes and right-clicks one of them
- **THEN** the three stay selected and a menu opens at the pointer with "Duplicate", "Bring to front", "Send to back", "Align left", "Align horizontal centres", "Align right", "Align top", "Align vertical centres", "Align bottom", "Distribute horizontally", "Distribute vertically" and "Delete"

#### Scenario: Right click on an element that is not selected
- **WHEN** an editor has selected two notes and right-clicks a shape outside the selection
- **THEN** only the shape is selected, and the menu offers "Duplicate", "Bring to front", "Send to back" and "Delete" without the alignments

#### Scenario: Two elements
- **WHEN** an editor opens the menu for two selected elements
- **THEN** the six alignments can be chosen, and "Distribute horizontally" and "Distribute vertically" are shown as unavailable

#### Scenario: Right click on the empty board
- **WHEN** an editor right-clicks the empty board
- **THEN** the selection is cleared and neither this menu nor the browser's own menu opens

#### Scenario: Long press on a touch screen
- **WHEN** an editor presses a selected element on a touch screen and holds it still for half a second
- **THEN** the menu opens at the finger and the element is not moved

#### Scenario: Keyboard
- **WHEN** an editor has selected elements, the board has the focus, and the editor presses the context-menu key or Shift+F10
- **THEN** the menu opens at the selection, its items can be reached with the arrow keys and chosen with Enter, and Escape closes it and gives the focus back to the board

#### Scenario: Choosing an item
- **WHEN** an editor chooses "Align top" in the menu
- **THEN** the selected elements are aligned top, the menu closes, and the selection stays

#### Scenario: Viewer
- **WHEN** a viewer right-clicks an element
- **THEN** no menu opens

## MODIFIED Requirements

### Requirement: Board island
The island at the top left SHALL show the logo as the way back to the overview, and the board's name with a menu: rename, background, export as image, board settings. For editors it SHALL also show the "Snapping" button. What needs a role SHALL only be offered to that role.

#### Scenario: Back to the overview
- **WHEN** a user activates the logo
- **THEN** the overview is shown

#### Scenario: Menu of the board
- **WHEN** an editor opens the menu at the board's name
- **THEN** it offers "Rename", the background, "Export as image" and "Board settings"; a viewer is offered the export and the board settings

#### Scenario: Snapping button beside the name
- **WHEN** an editor opens a board with a long name on a phone-sized screen
- **THEN** the "Snapping" button stays fully visible beside the name, the name is shortened, and the island covers no other island
