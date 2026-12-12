## ADDED Requirements

### Requirement: One picker for emoji and icons
The tool "Emoji and icons" SHALL open one picker with the tabs "Emoji" and "Icons". Both tabs SHALL work alike: a search field, the categories of their set, the ones used last on the device, keyboard and finger use, and choosing or dragging onto the board. The picker SHALL open on the tab used last on the device, the first time on "Emoji".

#### Scenario: Switching tabs
- **WHEN** an editor opens the picker on "Emoji", types "heart" and then activates the tab "Icons"
- **THEN** the icons tab shows the icons matching "heart", and the search field keeps the focus

#### Scenario: Tab remembered
- **WHEN** an editor last placed an icon and opens the picker again after a reload
- **THEN** it opens on the tab "Icons"

#### Scenario: Tabs with the keyboard
- **WHEN** an editor moves the focus to the tab list and presses the right arrow key
- **THEN** the other tab is shown, the marked choice starts at its first entry, and Tab leads back to the search field

### Requirement: Emoji tab
The emoji tab SHALL show the emoji of the shipped set in their categories (such as "Smileys & Emotion" and "Flags"), the emoji used last on the device first, each with its English name as its label. Parts that only build other emoji, such as single skin-tone swatches and single regional letters, SHALL not be offered.

#### Scenario: Recently used emoji
- **WHEN** an editor has placed 🚀 and opens the emoji tab again
- **THEN** 🚀 is the first of the emoji used last

#### Scenario: Category
- **WHEN** an editor chooses the category "Flags"
- **THEN** only flags are shown, each named after its country or meaning

#### Scenario: Emoji on a phone
- **WHEN** an editor opens the emoji tab on a phone-sized screen
- **THEN** the picker lies inside the window, covers no island, and its emoji can be hit with a finger

### Requirement: Searching emoji
The search of the emoji tab SHALL find emoji by name, by keyword and by shortcode, and SHALL show results while typing.

#### Scenario: Searching by keyword
- **WHEN** an editor types "party"
- **THEN** 🎉 and the other emoji with that keyword are shown, names before keywords

#### Scenario: Searching by shortcode
- **WHEN** an editor types ":+1"
- **THEN** 👍 is shown first

#### Scenario: Nothing found
- **WHEN** an editor types a word no emoji matches
- **THEN** the picker says that nothing was found and the board is not changed

### Requirement: Skin tone of the next emoji
The emoji tab SHALL offer a row with six skin tones: none (yellow) and the five tones of Unicode. The chosen tone SHALL be shown on and used for every emoji that has skin tones, and SHALL be kept on the device. Emoji without skin tones SHALL stay as they are.

#### Scenario: Choosing a tone
- **WHEN** an editor chooses the medium-dark tone and places 👋
- **THEN** the board shows 👋🏾, and the picker shows the medium-dark tone again after a reload

#### Scenario: Emoji without tones
- **WHEN** a tone is chosen and the editor places 🍕
- **THEN** the board shows 🍕 unchanged

### Requirement: Credit for the emoji set
The emoji tab SHALL show a short credit naming the emoji set and its licence, with a link to them.

#### Scenario: Credit shown
- **WHEN** an editor opens the emoji tab
- **THEN** a line "Emoji: Twemoji, CC-BY 4.0" is shown below the grid and links to the set and its licence

## MODIFIED Requirements

### Requirement: Toolbar
One floating toolbar SHALL offer the tools select, move the view, sticky note, shape, text, pen, arrow, and emoji and icons, each with an icon, a name and a key. It lies at the bottom centre, and the user SHALL be able to drag it to another edge of the window, where it snaps into place; the choice is kept on the device. Viewers get select and move the view only.

#### Scenario: Choosing a tool
- **WHEN** a user activates a tool or presses its key
- **THEN** it is marked as chosen and the pointer on the board acts accordingly

#### Scenario: Icon tool
- **WHEN** an editor presses `I`
- **THEN** the tool "Emoji and icons" is marked as chosen and its picker opens

#### Scenario: Moving the toolbar
- **WHEN** a user drags the toolbar towards the left edge and lets go
- **THEN** it snaps to the left edge, upright, and is there again after reloading

#### Scenario: After placing an element
- **WHEN** a sticky note, a shape, a text, an arrow, an icon or an emoji has been placed
- **THEN** the select tool is chosen again; the pen stays chosen

### Requirement: Flyouts instead of a second toolbar
Choosing the sticky-note tool, the shape tool or the tool for emoji and icons SHALL open a small flyout next to the toolbar with the colours, the shapes or the picker of emoji and icons. An element is placed with a click on the board or dragged from the flyout onto the board.

#### Scenario: Choosing a colour
- **WHEN** a user chooses the sticky-note tool
- **THEN** a flyout with six colours opens, and the chosen one is used for the next note

#### Scenario: Dragging from the flyout
- **WHEN** a user drags a shape from the flyout onto the board
- **THEN** the shape is placed where it is dropped

#### Scenario: Dragging an icon from the picker
- **WHEN** a user drags an icon from the picker onto the board
- **THEN** the icon is placed in the picker's colour where it is dropped, and the picker closes

#### Scenario: Dragging an emoji from the picker
- **WHEN** a user drags an emoji from the picker onto the board
- **THEN** the emoji is placed in the picker's skin tone where it is dropped, and the picker closes

### Requirement: Icon picker
The icons tab of the picker SHALL offer a search field, the icons used last on the device, the categories of the icon set, and a row with the 15 colours of icons for the next icon. Every icon in it SHALL have its name as its label. Brand logos and deprecated icons SHALL not be offered. The chosen colour and the last icons SHALL be kept on the device.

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
- **THEN** the tool for emoji and icons is not offered

### Requirement: Picker loaded on demand
The picker of emoji and icons, its search and the list of each tab SHALL be loaded only when that tab is shown for the first time, and SHALL come from the app itself. A board SHALL load only the drawings of the emoji it shows.

#### Scenario: First opening
- **WHEN** a board is opened and the tool for emoji and icons has not been chosen yet
- **THEN** neither the picker nor the list of icons or emoji has been loaded

#### Scenario: Only the shown tab
- **WHEN** an editor opens the picker on the tab "Emoji"
- **THEN** the list of emoji is loaded and the list of icons is not
