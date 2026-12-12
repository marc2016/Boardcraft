## ADDED Requirements

### Requirement: Labels on lines

A line or arrow SHALL be able to carry a label of up to 200 characters, which may span several lines of text. The label SHALL sit centred at the halfway point along the line's path, for straight, elbow and curved lines, on a small background in the colour of the board that hides the line behind it. Its text SHALL have the line's colour. A line without a label SHALL look as before.

#### Scenario: Label on a straight arrow

- **WHEN** a straight arrow runs from a shape on the left to a shape on the right and has the label "yes"
- **THEN** "yes" is shown halfway between the two shapes, centred on the arrow, and the arrow does not run through the text

#### Scenario: Label on an elbow line

- **WHEN** an elbow line with a label turns a corner
- **THEN** the label sits at the point halfway along the whole path, not at the middle of the box around it

#### Scenario: Label in the line's colour

- **WHEN** a red arrow has a label
- **THEN** the label's text is red

### Requirement: A label follows its line

The label SHALL move with the middle of its line whenever the line's path changes: when an end is dragged, when an element at an end is moved or resized, or when the form of the line changes. Everybody on the board SHALL see it follow.

#### Scenario: Moving a docked shape

- **WHEN** an editor moves a shape at the end of a labelled arrow
- **THEN** the label moves along so that it stays at the middle of the arrow, while the shape moves and after

#### Scenario: Switching to curved

- **WHEN** an editor switches a labelled straight line to curved
- **THEN** the label sits at the middle of the curve

### Requirement: Editing the label of a line

An editor SHALL start editing the label of a line by a double click on the line or its label, by Enter while the line is the one selected element, or with "Edit label" in the menu of the selection or in the bar at a selected line. The label SHALL be typed in place. Enter, Escape or a click outside SHALL end editing; Shift+Enter SHALL begin a new line of text. Editing SHALL be one step that can be undone. Viewers and locked lines SHALL not offer it.

#### Scenario: Adding a label

- **WHEN** an editor double-clicks an arrow without a label, types "calls" and presses Enter
- **THEN** the arrow shows "calls" at its middle, and the others on the board see it

#### Scenario: Changing a label

- **WHEN** an editor double-clicks the label "yes" of an arrow
- **THEN** a field with "yes" opens at the label, and what is typed replaces it as it is typed

#### Scenario: Removing a label

- **WHEN** an editor clears the text of a label and ends editing
- **THEN** the line has no label any more and no background is left on it

#### Scenario: Undo

- **WHEN** an editor types a label on a line and then chooses "Undo"
- **THEN** the line is back as it was before editing

#### Scenario: Locked line

- **WHEN** an editor double-clicks a locked line
- **THEN** no field opens and the label stays as it is

### Requirement: The label belongs to its line

A click on a label SHALL select its line. A duplicate of a line SHALL keep its label. The label SHALL be shown in the overview picture and in the exported image, and SHALL be part of what a screen reader says about the line. The label SHALL not be remembered as a choice for the next line.

#### Scenario: Clicking the label

- **WHEN** an editor clicks the label of an arrow
- **THEN** the arrow is selected

#### Scenario: Read out

- **WHEN** a screen reader user selects an arrow labelled "yes" from "Start" to "Done"
- **THEN** the arrow is described with "yes" as well as the elements at its ends

#### Scenario: Next arrow

- **WHEN** an editor labels an arrow and then draws a new arrow
- **THEN** the new arrow has no label

### Requirement: Labels are checked and stored by the server

The server SHALL store the label of a line and SHALL refuse a label longer than 200 characters or one that is not text. A line stored without a label SHALL have none.

#### Scenario: Label survives closing

- **WHEN** a person labels an arrow, closes the board and opens it again
- **THEN** the arrow shows the same label

#### Scenario: Label too long

- **WHEN** a connection sends a line with a label of 201 characters
- **THEN** the server answers with a refusal and stores nothing
