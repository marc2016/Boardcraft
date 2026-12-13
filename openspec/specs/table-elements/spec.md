# table-elements Specification

## Purpose

Tables on a board hold sticky notes in their cells, so that people can sort notes into columns, or into the cells of a grid, and keep the arrangement in order while it moves and grows.

## Requirements

### Requirement: Placing a table
An editor SHALL be able to place a table with the tool "Table". A new table SHALL have two columns, named "Column 1" and "Column 2", and no rows, so that each column is one cell. Each column SHALL be wide enough for two sticky notes of the default size side by side, and the cells SHALL be high enough for one.

#### Scenario: New table
- **WHEN** an editor chooses the tool "Table" and clicks on the board
- **THEN** a table with the two columns "Column 1" and "Column 2" and no rows appears there, selected

#### Scenario: Viewer
- **WHEN** a viewer opens a board with a table
- **THEN** they see the table and its notes but cannot place, change or sort into a table

### Requirement: How a table looks
A table SHALL look like the other boxes of the board, such as the parking lot: a card tinted in its colour with a soft shadow and round corners, the names of the columns along its top, each with a chip that counts the notes in that column, the names of the rows at its left, and each cell a pale bay with a dashed edge in the table's colour. Its colour SHALL be chosen in the bar at the selection from the 15 colours of shapes; a new table is blue.

#### Scenario: Colouring a table
- **WHEN** an editor selects a table and picks green in the bar's colour palette
- **THEN** the card is tinted green and the edges of its cells are green, for everybody

#### Scenario: Counting notes
- **WHEN** the column "Doing" holds three notes
- **THEN** the chip beside "Doing" reads 3

### Requirement: Names of columns and rows
Every column SHALL show its name at its top, and every row its name at its left. An editor SHALL be able to change a name in place by double-clicking or double-tapping it, or by pressing Enter while the table is selected, which opens the name of the first column; Tab SHALL go on to the next name and Shift+Tab back. A name SHALL be one line of at most 80 characters and MAY be empty.

#### Scenario: Renaming a column
- **WHEN** an editor double-clicks the name "Column 1", types "To do" and presses Enter
- **THEN** the column is named "To do" for everybody on the board

#### Scenario: Going through the names with the keyboard
- **WHEN** an editor selects a table, presses Enter, then Tab, and types "Soon"
- **THEN** the second column is named "Soon"

### Requirement: Adding columns and rows
A selected table SHALL show a plus button after its last column and a plus button left of the table at its bottom edge, where the bar at the selection does not cover it. The first adds a column at the right, the second a row at the bottom. New columns and rows SHALL be named after their place, such as "Column 3" or "Row 1". Adding the first row SHALL turn a columns-only table into a grid; the notes already in a column SHALL then be in that column's cell of the first row.

#### Scenario: Adding a column
- **WHEN** an editor presses the plus button after the last column of a table with two columns
- **THEN** the table has a third column "Column 3" at the right and is wider by one column

#### Scenario: Adding the first row
- **WHEN** an editor presses the row plus button of a columns-only table whose first column holds two notes
- **THEN** the table has the row "Row 1" with a name at its left, and the two notes are in the cell of the first column and that row

### Requirement: Removing columns and rows
A selected table SHALL show a minus button on the name of each column and each row, which removes that column or row. A table SHALL keep at least one column: the minus button of the last column SHALL not be offered. Removing the last row SHALL make the table columns-only again, with each column's notes kept in its cell.

#### Scenario: Last column
- **WHEN** a table has one column
- **THEN** that column shows no minus button

### Requirement: Notes of a removed column or row stay
The notes of a removed column or row SHALL NOT be deleted: they SHALL stay on the board where they are, no longer in the table. Each removal SHALL be one step that undo reverts, notes included.

#### Scenario: Removing a column with notes
- **WHEN** an editor removes a column that holds three notes
- **THEN** the column is gone, the table is narrower, and the three notes lie on the board where they were, outside the table

#### Scenario: Undoing the removal
- **WHEN** the editor then presses undo
- **THEN** the column is back with its name and the three notes are in it again

### Requirement: Sorting sticky notes into a cell
An editor SHALL be able to sort one or more unlocked sticky notes into a cell by dragging them and letting go with the pointer over that cell. The cell SHALL be highlighted while the pointer is over it. The notes SHALL be put at the place among the cell's notes nearest to where they were let go. Dragging a note of a cell to another cell SHALL move it there, and letting go of it outside the table SHALL take it out of the table. Each of these SHALL be one step that undo reverts.

#### Scenario: Dropping a note on a cell
- **WHEN** an editor drags a sticky note and lets go over the cell of the column "Doing"
- **THEN** the note is in that cell, laid out after the notes it lies after, and the cell shows it

#### Scenario: Moving a note to another column
- **WHEN** an editor drags a note from the column "Doing" to the column "Done"
- **THEN** the note is in "Done" and the notes left in "Doing" close up the gap

#### Scenario: Taking a note out
- **WHEN** an editor drags a note of a table and lets go outside the table
- **THEN** the note lies on the board where it was let go and is no longer in the table

### Requirement: Only sticky notes are sorted in
Only single sticky notes SHALL be sorted into cells. Other elements, stacks of notes and notes of a group SHALL lie on a table as on the board when they are let go over it, without being in a cell. When a dragged selection holds notes and other elements, only the notes SHALL be sorted in.

#### Scenario: Dropping a shape on a table
- **WHEN** an editor lets go of a shape over a cell
- **THEN** the shape lies where it was let go and does not move with the table

### Requirement: How a cell lays out its notes
A cell SHALL lay out its notes in reading order: from left to right, as many side by side as the column is wide, then on the next line, with an even gap between them and to the cell's edges. Notes SHALL keep their size. The layout SHALL be the same in every browser.

#### Scenario: Five notes in a column of two
- **WHEN** a column as wide as two notes holds five notes
- **THEN** they lie in three lines of two, two and one, in the order they were sorted in

### Requirement: Rows grow downwards
When the notes of a cell need more height than the cell has, the row of that cell SHALL grow downwards, and in a columns-only table the column SHALL; the table SHALL grow with it, and what lies below it inside the table SHALL move down. When notes leave, the row SHALL shrink again, but never below the height of one note of the default size. All cells of a row SHALL be as high as the highest of them.

#### Scenario: A full cell
- **WHEN** an editor drops a third note into a cell that has room for two in one line
- **THEN** the row grows downwards by one line of notes, and every cell of that row grows with it

#### Scenario: Shrinking back
- **WHEN** the third note is taken out again
- **THEN** the row is as high as before

### Requirement: A table and its notes act as one
Moving a table SHALL move its notes with it. Copying, duplicating and deleting a table SHALL include its notes, and the copies SHALL be in the same cells of the copied table. Each of these SHALL be one step that undo reverts. Selecting a note of a table SHALL select the note alone. The notes of a table SHALL always lie above it, also after the table was brought to the front.

#### Scenario: Moving a table
- **WHEN** an editor drags a table that holds four notes
- **THEN** the table and its four notes move together, and the notes stay in their cells

#### Scenario: Deleting a table
- **WHEN** an editor deletes a table that holds four notes and then presses undo
- **THEN** the table and its four notes are gone, and after undo all are back in their cells

### Requirement: A locked table holds its notes
A locked table SHALL not be moved, changed or deleted, and notes SHALL not be sorted into or out of it. Its notes SHALL still be edited unless they are locked themselves.

#### Scenario: Note dropped on a locked table
- **WHEN** an editor drags a free note onto a cell of a locked table
- **THEN** the note lies on the table as on the board and is not sorted in

### Requirement: Tables are checked and stored by the server
The server SHALL accept tables with a position, a width, a height, a colour of shapes, between 1 and 20 columns and between 0 and 50 rows, each with an id and a name of at most 80 characters, and SHALL refuse others. A note MAY name the table, the column and, when the table has rows, the row it lies in, and its place in the cell; the server SHALL keep these only when they are ids of the expected form and the place is a number.

#### Scenario: Too many columns
- **WHEN** a client sends a table with 21 columns
- **THEN** the server refuses the element

#### Scenario: Name too long
- **WHEN** a client sends a column name of 100 characters
- **THEN** the server refuses the element
