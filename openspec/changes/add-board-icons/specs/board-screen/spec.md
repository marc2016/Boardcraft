## ADDED Requirements

### Requirement: Icon picker
Choosing the icon tool SHALL open a picker next to the toolbar with a search field, the icons used last on the device, the categories of the icon set, and a row with the 15 colours of icons for the next icon. Every icon in it SHALL have its name as its label. Brand logos and deprecated icons SHALL not be offered. The chosen colour and the last icons SHALL be kept on the device.

#### Scenario: Colour for the next icon
- **WHEN** an editor chooses "Blue" in the colour row of the picker and then places an icon
- **THEN** the icon is blue, and the picker offers blue again after a reload

#### Scenario: Recently used
- **WHEN** an editor has placed a "server" icon and opens the picker again
- **THEN** "server" is the first of the icons used last

#### Scenario: Picker with the keyboard
- **WHEN** an editor opens the picker with the key `I`
- **THEN** the search field has the focus, the arrow keys move through the icons, Enter chooses the marked icon for placing, and Escape closes the picker and gives the focus back to the toolbar

#### Scenario: Picker on a phone
- **WHEN** an editor opens the picker on a phone-sized screen
- **THEN** the picker lies inside the window, covers no island, and its icons can be hit with a finger

#### Scenario: Viewer
- **WHEN** a viewer opens a board
- **THEN** the icon tool is not offered

### Requirement: Searching icons
The search of the icon picker SHALL find icons by name, by alias and by category, and SHALL show results while typing.

#### Scenario: Searching
- **WHEN** an editor chooses the icon tool and types "bulb"
- **THEN** the picker shows the lightbulb icons, each with its name, while the search field keeps the focus

#### Scenario: Searching by category
- **WHEN** an editor types "weather"
- **THEN** the icons of the category "Weather" are shown, even those whose name does not contain the word

#### Scenario: Nothing found
- **WHEN** an editor types a word no icon matches
- **THEN** the picker says that nothing was found and the board is not changed

### Requirement: Picker loaded on demand
The icon picker, its search and the list of icons SHALL be loaded only when the icon tool is chosen for the first time, and SHALL come from the app itself.

#### Scenario: First opening
- **WHEN** a board is opened and the icon tool has not been chosen yet
- **THEN** neither the picker nor the list of icons has been loaded

### Requirement: Palette of an icon
When only icons are selected, "Colour" in the bar at the selection SHALL open a palette with the 15 colours of icons, without "No fill" and without an opacity slider. Each field SHALL show the colour an icon is drawn in and have a name, and the colour of the selection SHALL be marked. It SHALL behave like the palette of a shape towards keyboard, Escape and narrow screens. Icons selected with other elements SHALL get the colours offered for that mix without them.

#### Scenario: Opening the palette for an icon
- **WHEN** an editor selects a purple icon and activates "Colour"
- **THEN** a palette with 15 named colours opens, "Purple" is marked, and neither "No fill" nor a slider is offered

#### Scenario: Several icons
- **WHEN** an editor selects three icons in different colours and chooses "Red"
- **THEN** all three become red in one step

#### Scenario: Icons with an arrow
- **WHEN** an editor selects an icon and an arrow and activates "Colour"
- **THEN** the seven colours for lines, strokes and text are offered

## MODIFIED Requirements

### Requirement: Toolbar
One floating toolbar SHALL offer the tools select, move the view, sticky note, shape, text, pen, arrow and icon, each with an icon, a name and a key. It lies at the bottom centre, and the user SHALL be able to drag it to another edge of the window, where it snaps into place; the choice is kept on the device. Viewers get select and move the view only.

#### Scenario: Choosing a tool
- **WHEN** a user activates a tool or presses its key
- **THEN** it is marked as chosen and the pointer on the board acts accordingly

#### Scenario: Icon tool
- **WHEN** an editor presses `I`
- **THEN** the tool "Icon" is marked as chosen and its picker opens

#### Scenario: Moving the toolbar
- **WHEN** a user drags the toolbar towards the left edge and lets go
- **THEN** it snaps to the left edge, upright, and is there again after reloading

#### Scenario: After placing an element
- **WHEN** a sticky note, a shape, a text, an arrow or an icon has been placed
- **THEN** the select tool is chosen again; the pen stays chosen

### Requirement: Flyouts instead of a second toolbar
Choosing the sticky-note tool, the shape tool or the icon tool SHALL open a small flyout next to the toolbar with the colours, the shapes or the icon picker. An element is placed with a click on the board or dragged from the flyout onto the board.

#### Scenario: Choosing a colour
- **WHEN** a user chooses the sticky-note tool
- **THEN** a flyout with six colours opens, and the chosen one is used for the next note

#### Scenario: Dragging from the flyout
- **WHEN** a user drags a shape from the flyout onto the board
- **THEN** the shape is placed where it is dropped

#### Scenario: Dragging an icon from the picker
- **WHEN** a user drags an icon from the picker onto the board
- **THEN** the icon is placed in the picker's colour where it is dropped, and the picker closes
