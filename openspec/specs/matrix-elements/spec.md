# matrix-elements Specification

## Purpose

2×2 matrices (#387): two named axes and four quadrants that sticky notes are dropped into; what lies in a matrix keeps its free place and moves with it.

## Requirements

### Requirement: Placing a matrix
An editor SHALL be able to place a 2×2 matrix with the tool "2×2 matrix" (key X). A new matrix SHALL use the template "Effort / value" in the language shown and be selected. A matrix SHALL show an axis along the bottom with an arrow to the right and an axis up the left side with an arrow up, each with its name, and four quadrants, each with its title and its colour.

#### Scenario: Placing a matrix
- **WHEN** an editor chooses 2×2 matrix and clicks on the board
- **THEN** a matrix with the axes "Effort" and "Value" and the quadrants "Quick wins", "Big bets", "Fill-ins" and "Time sinks" lies there, selected

#### Scenario: A viewer
- **WHEN** a viewer opens the board
- **THEN** the tool 2×2 matrix is not offered

### Requirement: Templates
For one selected matrix the selection bar SHALL offer the templates "Effort / value", "Urgent / important", "Probability / impact" and "Blank". Choosing one SHALL set the axis names, the quadrant titles and the quadrant colours in one step that can be undone, and SHALL leave the contents where they are.

#### Scenario: Choosing a template
- **WHEN** an editor chooses "Urgent / important" for a matrix
- **THEN** its axes read "Urgency" and "Importance" and its top right quadrant reads "Do now"

### Requirement: Contents move with the matrix
Every element apart from rooms and matrices whose middle lies inside a matrix SHALL lie in it. Moving the matrix SHALL move what lies in it by as much, locked elements too. Resizing a matrix SHALL move what lies in it so that each element's middle keeps its place relative to the quadrants, without changing its size. Deleting or copying a matrix SHALL leave what lies in it.

#### Scenario: Moving a matrix
- **WHEN** a note lies in the top left quadrant and the matrix is moved 200 to the right
- **THEN** the note moved 200 to the right and still lies in the top left quadrant

#### Scenario: Resizing a matrix
- **WHEN** a note lies in the middle of the top right quadrant and the matrix is made twice as wide
- **THEN** the note's middle is still in the middle of the top right quadrant

### Requirement: Dropping notes
A note SHALL keep the place it is dropped on in a matrix. While notes are dragged over a matrix, the quadrant under the pointer SHALL light up. A matrix SHALL lie below every other element apart from rooms, whenever it was placed.

#### Scenario: Dropping a note
- **WHEN** a note is dragged into the bottom right quadrant and let go
- **THEN** it lies where it was let go, above the matrix, and the quadrant counts one more note

### Requirement: Grabbing a matrix
A matrix SHALL be grabbed at its axis bands, its edge and the title line of a quadrant. A press inside a quadrant below its title line SHALL act on the board as if no matrix lay there.

#### Scenario: Selecting inside a quadrant
- **WHEN** someone drags a selection frame starting inside a quadrant
- **THEN** a selection frame is drawn and the matrix does not move

### Requirement: Counts
Each quadrant SHALL show how many sticky notes lie in it, by the middle of each note. The selection bar SHALL let editors hide and show the counts. A matrix's name for screen readers SHALL name its axes and each quadrant with its title and count.

#### Scenario: Counting
- **WHEN** two notes lie in the top left quadrant and one in the bottom right
- **THEN** the top left quadrant shows 2, the bottom right 1 and the others 0

### Requirement: Editing names
A double click on a quadrant's title or an axis name SHALL open it for typing; Tab SHALL go on to the next name, Enter or Escape SHALL close it. Enter on a selected matrix SHALL open the first title. Names SHALL be one line of at most 80 characters.

#### Scenario: Renaming a quadrant
- **WHEN** an editor double clicks the title "Quick wins" and types "Do first"
- **THEN** the quadrant reads "Do first" for everybody

### Requirement: Shown everywhere
A matrix SHALL be shown in the board picture, in PNG and PDF export, in board files and in the time machine, with its counts.

#### Scenario: Export
- **WHEN** a board with a matrix is exported as PNG
- **THEN** the picture shows the matrix with its axes, titles and counts

### Requirement: Reading by assistants
When an assistant reads a board, every matrix SHALL list its axes and its quadrants, each with its title and the ids of the notes that lie in it, and every note in a matrix SHALL name the matrix and its quadrant.

#### Scenario: The assistant reads a matrix
- **WHEN** the assistant reads a board where a note lies in the top right quadrant of a matrix
- **THEN** the matrix's top right quadrant lists the note, and the note names the matrix and "top-right"

### Requirement: Server check
The server SHALL accept a matrix only with a size of at least 400 × 300, a colour of the shape palette, two axis names and exactly four quadrants whose titles are one line of at most 80 characters and whose colours, where given, are of the shape palette.

#### Scenario: A title too long
- **WHEN** a matrix is sent with a quadrant title of 81 characters
- **THEN** the server refuses it as an invalid element
