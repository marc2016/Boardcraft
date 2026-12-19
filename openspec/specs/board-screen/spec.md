# board-screen Specification

## Purpose

Defines the screen of one board: the canvas across the whole window and the islands above it with the board's menu, the people present, history and zoom, the toolbar with its flyouts and the bar at the selection, on wide and narrow screens and for keyboard users.

## Requirements

### Requirement: The canvas fills the window
The page of a board SHALL show the canvas across the whole window, without the sidebar. Everything else floats above it as islands in the corners and at the edges, in the look of the app's other floating surfaces.

#### Scenario: Opening a board
- **WHEN** a member opens a board
- **THEN** the canvas fills the window and the islands lie above it

#### Scenario: Islands follow the glass look
- **WHEN** the glass look is on, off, or overridden by the system
- **THEN** the islands are translucent or opaque like every other floating surface

### Requirement: Board island
The island at the top left SHALL show the logo as the way back to the overview, and the board's name with a menu: rename, background, timer, history (while history is on for the board), export as image, board settings. For editors it SHALL also show the "Snapping" button. What needs a role SHALL only be offered to that role.

#### Scenario: Back to the overview
- **WHEN** a user activates the logo
- **THEN** the overview is shown

#### Scenario: Menu of the board
- **WHEN** an editor opens the menu at the board's name
- **THEN** it offers "Rename", the background, "Timer", "History", "Export as image" and "Board settings"; a viewer is offered "History", the export and the board settings

#### Scenario: Opening the history
- **WHEN** a member chooses "History" in the menu at the board's name
- **THEN** the time machine of the board is shown

#### Scenario: History switched off
- **WHEN** history is switched off for the instance or for the board and a member opens the menu at the board's name
- **THEN** it offers no "History"

#### Scenario: Snapping button beside the name
- **WHEN** an editor opens a board with a long name on a phone-sized screen
- **THEN** the "Snapping" button stays fully visible beside the name, the name is shortened, and the island covers no other island

### Requirement: People island
The island at the top right SHALL show who is on the board and a "Share" button that opens the board settings. While the board is not connected, it SHALL say so.

#### Scenario: Share
- **WHEN** a user activates "Share"
- **THEN** the board settings open over the board, and the focus returns to the button when they close

#### Scenario: Reconnecting
- **WHEN** the connection to the server is lost
- **THEN** the island shows "Reconnecting…" until it is back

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

### Requirement: Bar at the selection
While elements are selected and not being moved, a small bar next to the selection SHALL offer colour, duplicate, bring to front, send to back and delete. Where it applies to what is selected it SHALL also offer the arrowhead of a line, the form of a line (straight or elbow) and the size of a text; the fill and the opacity of shapes are chosen in their palette under colour. The bar SHALL not cover the markers of the docking points of the selection.

#### Scenario: Bar appears
- **WHEN** an editor selects an element
- **THEN** the bar appears next to it and stays inside the window

#### Scenario: Form of a line
- **WHEN** an editor selects an arrow
- **THEN** the bar offers "Straight" and "Elbow" with the arrow's form marked as chosen, and both can be reached with the keyboard and have a name

#### Scenario: Bar keeps clear of the markers
- **WHEN** an editor selects a single shape and the bar lies above it
- **THEN** the top marker of the shape stays visible and can be dragged

#### Scenario: No separate fill button
- **WHEN** an editor selects a shape
- **THEN** the bar offers no separate button for filling it; fill and opacity are in the palette under "Colour"

### Requirement: History and zoom island
The history and zoom island SHALL offer undo, redo, zoom out, the zoom level and zoom in. Undo and redo are unavailable when there is nothing to undo or redo. Its place is the bottom left corner; in a window narrower than 1024 px with the toolbar at the bottom it lies below the board's island at the top left instead, so that the toolbar and its flyout have the bottom to themselves.

#### Scenario: Nothing to undo
- **WHEN** a person has not changed anything yet
- **THEN** "Undo" and "Redo" are shown as unavailable

### Requirement: Board screen is usable with a keyboard and readable
Every control on the islands SHALL be reachable with the keyboard, have a name and show a visible focus mark. Text on the islands SHALL meet a contrast of at least 4.5:1 over every background of the board and over elements beneath them.

#### Scenario: Tab order
- **WHEN** a user moves through the board screen with Tab
- **THEN** every control of the islands is reached and marked

#### Scenario: Island over a dark element
- **WHEN** an island lies over an element of the board
- **THEN** its text stays readable

### Requirement: Board screen on narrow screens
On a narrow screen the islands SHALL stay inside the window and leave the canvas usable.

#### Scenario: Phone
- **WHEN** a board is opened on a phone-sized screen
- **THEN** no island reaches beyond the window and none covers another

#### Scenario: Flyout on a phone
- **WHEN** a tool with a flyout is chosen on a phone-sized screen
- **THEN** the flyout covers no island

#### Scenario: Lost connection on a phone
- **WHEN** the connection is lost on a phone-sized screen
- **THEN** a sign with the name "Reconnecting…" takes the place of the words and covers no island

#### Scenario: Phone in landscape
- **WHEN** a board is opened on a phone held in landscape, with a window less than 400 px high
- **THEN** no island reaches beyond the window, none covers another, and the toolbar with its flyout fits the height

#### Scenario: Turning the device
- **WHEN** a user turns a phone or tablet from portrait to landscape while a board is open
- **THEN** the islands take their places for the new size and the point at the centre of the view stays at the centre

#### Scenario: On-screen keyboard open
- **WHEN** the on-screen keyboard is open while text on the board is edited
- **THEN** no island lies behind the keyboard and none covers the edited element

### Requirement: Palette of a shape
When only shapes are selected, "Colour" in the bar at the selection SHALL open a palette with "No fill" and the 15 colours of shapes, and under it a slider for the opacity of the background. Each field SHALL show the background and the outline of its colour and have a name; the colour of the selection SHALL be marked. The palette SHALL stay open after a choice and close with Escape or a click elsewhere.

#### Scenario: Opening the palette
- **WHEN** an editor selects a filled blue rectangle and activates "Colour"
- **THEN** a palette opens with "No fill" and 15 named colours, "Blue" is marked, and the slider stands at the rectangle's opacity and says it in percent

#### Scenario: Palette and slider with the keyboard
- **WHEN** an editor opens the palette with the keyboard
- **THEN** every colour, "No fill" and the slider can be reached and used with the keyboard, the arrow keys choose a colour as they move to it, the focus can be told apart from the mark of the chosen colour, and Escape closes the palette and gives the focus back to "Colour"

#### Scenario: Colour and opacity in one go
- **WHEN** an editor chooses "Orange" in the palette
- **THEN** the shape becomes orange at once and the palette stays open, so that the opacity can be set next

#### Scenario: Slider without fill
- **WHEN** the palette is open for shapes that all have no fill
- **THEN** "No fill" is marked and the slider is shown but cannot be used

#### Scenario: Different opacities
- **WHEN** the palette is open for two shapes at 40 % and 80 %
- **THEN** the slider stands at 80 %, and moving it to 60 % sets both shapes to 60 %

#### Scenario: Shapes together with other elements
- **WHEN** an editor selects a shape and an arrow and activates "Colour"
- **THEN** the seven colours for lines, strokes and text are offered as before, without the palette

#### Scenario: Palette on a narrow screen
- **WHEN** an editor opens the palette on a phone
- **THEN** the palette lies completely inside the window and its fields can be hit with a finger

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

### Requirement: Touch actions in the bar at the selection
On a device whose main pointer is coarse, the bar at the selection SHALL also offer "Select several" as a switch that shows whether it is on, and "Edit text" when exactly one sticky note, shape or text is selected.

#### Scenario: Edit text on a phone
- **WHEN** an editor selects a single sticky note on a phone and activates "Edit text"
- **THEN** the note's text is being edited and the on-screen keyboard opens

#### Scenario: Switch state
- **WHEN** an editor turns on "Select several"
- **THEN** the switch is shown as on and is announced as pressed

#### Scenario: Desktop
- **WHEN** an editor selects a note with a mouse on a desktop
- **THEN** the bar offers neither "Select several" nor "Edit text"

### Requirement: Timer island
While the board has a timer, an island at the top right, below the people island, SHALL show its remaining time as minutes and seconds, whether it runs, is paused or has ended, who started it, and the button that mutes the end sound. For editors and the owner it SHALL also offer pause or resume, "+1 min" and "Stop". Without a timer the island SHALL not be shown.

#### Scenario: Running timer
- **WHEN** an editor has a board open while a timer started by Anna runs
- **THEN** the island shows the remaining time, "Anna", "Pause", "+1 min", "Stop" and the sound button

#### Scenario: Paused timer
- **WHEN** the timer is paused
- **THEN** the island marks the time as paused and offers "Resume" instead of "Pause"

#### Scenario: Screen readers
- **WHEN** a person who uses a screen reader is on a board whose timer runs out
- **THEN** "Time's up" is announced once, and the running seconds are not announced

#### Scenario: Timer and an error message
- **WHEN** a timer is shown and the board shows an error message at the top
- **THEN** the message lies below the timer island and neither covers the other

#### Scenario: Timer on a phone
- **WHEN** a board with a timer is opened on a phone-sized screen
- **THEN** the timer island lies below the islands at the top, stays inside the window and covers no other island

### Requirement: Starting a timer from the board menu
"Timer" in the board menu SHALL open a small dialog with the presets 1, 3, 5 and 10 minutes and a field for minutes and seconds. Choosing a preset or confirming the field SHALL start the timer and close the dialog. While a timer exists, "Timer" SHALL not be offered.

#### Scenario: Dialog
- **WHEN** an editor chooses "Timer" in the board menu
- **THEN** a dialog offers "1 min", "3 min", "5 min", "10 min" and a field for a chosen time, and the focus returns to the menu button when it closes

#### Scenario: Timer already there
- **WHEN** an editor opens the board menu while a timer runs or has ended
- **THEN** "Timer" is not offered, and the timer is controlled on its island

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

### Requirement: Searching icons
The search of the icon picker SHALL find icons by name, by alias and by category, and SHALL show results while typing. The categories SHALL be named in the interface language and searched in every language of the app. Common words of every app language SHALL find the icons named with the English word, such as "Haus" finding the home icons.

#### Scenario: Searching
- **WHEN** an editor chooses the icon tool and types "bulb"
- **THEN** the picker shows the lightbulb icons, each with its name, while the search field keeps the focus

#### Scenario: Searching by category
- **WHEN** an editor types "weather"
- **THEN** the icons of the category "Weather" are shown, even those whose name does not contain the word

#### Scenario: Searching in another language
- **WHEN** an editor types "Mülleimer" or "Wetter"
- **THEN** the trash icons, or the icons of the category "Weather", are shown

#### Scenario: Categories in the interface language
- **WHEN** an editor whose interface is German opens the icons tab
- **THEN** the categories are named in German, such as "Wetter"

#### Scenario: Nothing found
- **WHEN** an editor types a word no icon matches
- **THEN** the picker says that nothing was found and the board is not changed

### Requirement: Picker loaded on demand
The picker of emoji and icons, its search and the list of each tab SHALL be loaded only when that tab is shown for the first time, and SHALL come from the app itself. A board SHALL load only the drawings of the emoji it shows.

#### Scenario: First opening
- **WHEN** a board is opened and the tool for emoji and icons has not been chosen yet
- **THEN** neither the picker nor the list of icons or emoji has been loaded

#### Scenario: Only the shown tab
- **WHEN** an editor opens the picker on the tab "Emoji"
- **THEN** the list of emoji is loaded and the list of icons is not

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

### Requirement: Timer settings in the bar at the selection
While one timer is selected, the bar at the selection SHALL offer "Timer settings", a popover with a field for the label, the choice of "Countdown" or "Stopwatch" and, for a countdown, fields for minutes and seconds. Double-clicking a timer or pressing Enter while it is selected SHALL open the same popover; its changes take effect on "Save". The colour SHALL be chosen in the bar like that of a shape, from the 15 colours of shapes. Viewers get no popover.

#### Scenario: Opening the settings
- **WHEN** an editor double-clicks a timer
- **THEN** the popover opens with the focus in the label field, and saving or cancelling closes it

#### Scenario: Set time out of range
- **WHEN** an editor enters 0 minutes 0 seconds or more than 3 hours as the set time
- **THEN** the popover says what range is allowed and does not change the timer

#### Scenario: Several elements selected
- **WHEN** an editor selects a timer and a sticky note
- **THEN** the bar offers no "Timer settings"

### Requirement: Controls on a timer
Each timer SHALL carry its controls on the board, lying on the element and moving and zooming with it: for editors and the owner start or pause or resume, reset and, for a countdown, "+1 min"; for everybody the button that mutes the timer sound. The controls SHALL be buttons that can be reached with the keyboard, with names that include the timer's label. Where a timer is too small on the screen for them, they SHALL be left out until it is zoomed in.

#### Scenario: Controls of a running countdown
- **WHEN** an editor looks at a running countdown labelled "Group A"
- **THEN** it offers "Pause", "Reset", "+1 min" and the sound button, and "Pause" is named "Pause Group A" for screen readers

#### Scenario: Controls while moving
- **WHEN** an editor drags a timer
- **THEN** its controls move with it

#### Scenario: Viewer's controls
- **WHEN** a viewer looks at a timer
- **THEN** it offers only the sound button

### Requirement: Place of the bin

The bin SHALL lie at the bottom right of the window, at least 44 px large, and SHALL be shown only while an editor drags elements. It SHALL cover no island; where the toolbar lies in that corner, the bin SHALL lie above the toolbar. Screen readers SHALL NOT be offered the bin, as the Delete key is the way to delete without a pointer.

#### Scenario: Toolbar at the bottom

- **WHEN** an editor drags a note on a wide screen with the toolbar at the bottom centre
- **THEN** the bin is shown at the bottom right and covers neither the toolbar nor the history island

#### Scenario: Phone

- **WHEN** an editor drags a note on a phone-sized screen
- **THEN** the bin lies inside the window above the toolbar, is at least 44 px large and covers no island

#### Scenario: Toolbar at the right edge

- **WHEN** an editor who moved the toolbar to the right edge drags a note
- **THEN** the bin is shown at the bottom right and does not cover the toolbar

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
The emoji tab SHALL show the emoji of the shipped set in their categories (such as "Smileys & Emotion" and "Flags"), the emoji used last on the device first, each with its name as its label. The names of the emoji and of the categories SHALL be those of the interface language. Parts that only build other emoji, such as single skin-tone swatches and single regional letters, SHALL not be offered.

#### Scenario: Recently used emoji
- **WHEN** an editor has placed 🚀 and opens the emoji tab again
- **THEN** 🚀 is the first of the emoji used last

#### Scenario: Category
- **WHEN** an editor chooses the category "Flags"
- **THEN** only flags are shown, each named after its country or meaning

#### Scenario: Names in the interface language
- **WHEN** an editor whose interface is German opens the emoji tab
- **THEN** the categories read "Smileys & Emotionen", "Flaggen" and so on, and each emoji is labelled with its German name

#### Scenario: Emoji on a phone
- **WHEN** an editor opens the emoji tab on a phone-sized screen
- **THEN** the picker lies inside the window, covers no island, and its emoji can be hit with a finger

### Requirement: Searching emoji
The search of the emoji tab SHALL find emoji by name, by keyword and by shortcode, and SHALL show results while typing. Names and keywords SHALL be searched in every language of the app, whatever language the interface shows, ignoring case and accents.

#### Scenario: Searching by keyword
- **WHEN** an editor types "party"
- **THEN** 🎉 and the other emoji with that keyword are shown, names before keywords

#### Scenario: Searching by shortcode
- **WHEN** an editor types ":+1"
- **THEN** 👍 is shown first

#### Scenario: Searching in another language
- **WHEN** an editor whose interface is English types "Herz"
- **THEN** the heart emoji are shown, as for "heart"

#### Scenario: Without accents
- **WHEN** an editor types "cafe"
- **THEN** the emoji with "café" in a name or keyword are shown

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

### Requirement: Sticky-note colour is kept on the device
The colour chosen last in the flyout of the sticky note, by choosing it or by dragging a note of that colour out, SHALL be the colour of the next sticky note. The device SHALL remember it for every board and across reloads. Before any choice, notes SHALL be yellow.

#### Scenario: Kept across a reload
- **WHEN** an editor chooses pink in the flyout of the sticky note and reloads the page
- **THEN** the flyout shows pink as chosen and the next note placed with the tool is pink

#### Scenario: Kept on another board
- **WHEN** an editor chooses blue on one board and then opens another board on the same device
- **THEN** the next note on the other board is blue

#### Scenario: Taken from a drag
- **WHEN** an editor drags a green note out of the flyout onto the board
- **THEN** the next note placed with the tool is green

#### Scenario: First time on a device
- **WHEN** a person opens a board for the first time on a device
- **THEN** the flyout shows yellow as chosen

### Requirement: Default size of sticky notes in the bar
While only sticky notes are selected, the bar at the selection SHALL offer "Default size". It SHALL give the selected notes the size set for the instance as one step that can be undone, and the device SHALL forget the size remembered from the last resize, so that new notes have the instance size again.

#### Scenario: Back to the default
- **WHEN** an editor who resized a note selects it and activates "Default size"
- **THEN** the note has the size set for the instance and the next note placed with the tool has it too

#### Scenario: Mixed selection
- **WHEN** an editor selects a sticky note and a shape
- **THEN** the bar does not offer "Default size"

### Requirement: Typing a colon searches emoji
When an editor types `:` while the board or the page has the focus and nothing is being edited, the board SHALL choose the tool "Emoji and icons", show the emoji tab and start its search with `:`, with the focus in the search field. Escape SHALL close the picker without placing anything. Viewers SHALL get nothing for the colon.

#### Scenario: Opening the search
- **WHEN** an editor types `:tad` on the board
- **THEN** the emoji tab is shown with `:tad` in its search field and 🎉 among the results

#### Scenario: Giving up
- **WHEN** an editor types `:tad` and presses Escape
- **THEN** the picker closes and the board is unchanged

#### Scenario: Viewer
- **WHEN** a viewer types `:`
- **THEN** no picker opens

#### Scenario: Typing into a note
- **WHEN** an editor types `:` while editing the text of a note
- **THEN** the colon is part of the text and no picker opens

### Requirement: Emoji searched with a colon are placed at the pointer
While the search was opened with a colon, choosing an emoji with Enter or a click SHALL place it centred where the pointer was last on the board, or in the middle of the window if the pointer has not been on the board, select it and put the tool down.

#### Scenario: Placing by shortcode
- **WHEN** an editor points at a spot on the board, types `:tada` and presses Enter
- **THEN** 🎉 is placed centred at that spot and selected, the select tool is chosen, and the focus is on the board

#### Scenario: Without a pointer
- **WHEN** an editor opens a board with the keyboard alone, types `:rocket` and presses Enter
- **THEN** 🚀 is placed in the middle of the window

### Requirement: Minimap
The island "History and zoom" SHALL offer a toggle "Minimap", kept on the device and off at first. When it is on, a small overview SHALL be shown next to the island with every element of the board as a small box, sticky notes in their colour, and a frame around the part of the board in view. Pressing or dragging on the overview SHALL move the view so that its middle lies at that point, without changing the zoom. On screens narrower than 640 px, neither the toggle nor the overview SHALL be shown.

#### Scenario: Turning it on
- **WHEN** a person presses "Minimap"
- **THEN** the overview shows the elements and the frame of the view, and it is still shown after a reload

#### Scenario: Jumping
- **WHEN** a person presses on the overview where a far-away note is drawn
- **THEN** the view moves so that the note lies in the middle of the window, at the same zoom

#### Scenario: Following the view
- **WHEN** a person zooms out with the minimap shown
- **THEN** the frame of the view grows accordingly

### Requirement: Showing everything
The island "History and zoom" SHALL offer a button "Show everything", also on narrow screens, that zooms and moves the view so that every element of the board is in view, at 100 % at most, as when the board is first opened. Shift+1 on the board SHALL do the same.

#### Scenario: Back to the overview
- **WHEN** a person who has scrolled far away presses "Show everything"
- **THEN** every element of the board is in the window

#### Scenario: By key
- **WHEN** a person presses Shift+1 on the board
- **THEN** every element of the board is in the window

### Requirement: Minimap apart from the island
When the minimap is shown, it SHALL be stacked beside the island "History and zoom" with a gap, so that the two never lie on each other, whether the island is at the top or at the bottom of the window.

#### Scenario: Apart from the island
- **WHEN** the minimap is shown, with the island at the top or at the bottom of the window
- **THEN** the overview and the island do not overlap

### Requirement: Zoom island apart from the toolbar
With the toolbar at the bottom, the island "History and zoom" SHALL lie in the bottom left corner only where the window is at least 1432 px wide, and at the top left below the island of the board otherwise, so that it never lies on the toolbar.

#### Scenario: Window just too narrow
- **WHEN** the window is 1431 px wide and the toolbar is at the bottom
- **THEN** the island lies at the top and no island lies on another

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

### Requirement: Moving and resizing side panels

On screens of `md` width and wider, the assistant panel and the chat SHALL be movable by
their header and resizable by their edges and corners, with the pointer and with the
keyboard, between a least size and the window. A moved panel SHALL offer to go back to its
edge. Position and size SHALL be kept per person and panel in the browser and fitted into
the window when it gets smaller. On narrower screens the panels SHALL cover the screen and
not be movable.

#### Scenario: Moving the chat

- **WHEN** a person drags the grip of the chat to the left
- **THEN** the chat follows and keeps its size

#### Scenario: Resizing

- **WHEN** a person drags the lower right corner of the chat, or presses an arrow key on its resize grip
- **THEN** the chat gets larger

#### Scenario: Kept and fitted

- **WHEN** the window gets smaller than where the chat was put, and the page is loaded again
- **THEN** the chat lies inside the window, where it was last seen

#### Scenario: Back to the edge

- **WHEN** a person presses "Back to the edge"
- **THEN** the panel sits at the right edge in its usual size again

#### Scenario: Phone

- **WHEN** a person opens the chat on a phone
- **THEN** it covers the screen and offers no grip
