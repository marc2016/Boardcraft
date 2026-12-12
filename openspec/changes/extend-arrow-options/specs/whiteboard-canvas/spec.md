## ADDED Requirements

### Requirement: Heads at both ends of a line

An editor SHALL be able to choose the head of the start and the head of the end of selected lines separately, each either none or one of the kinds of heads. The choice SHALL apply to all selected lines as one step that can be undone. A line SHALL show the chosen heads on the board, in the overview picture and in the exported image.

#### Scenario: Head at the start

- **WHEN** an editor selects an arrow with a head at its end and chooses an arrow for its start
- **THEN** the line has a head at both ends

#### Scenario: No head at all

- **WHEN** an editor selects an arrow and chooses none for its end
- **THEN** the line has no head and is called a line, not an arrow

#### Scenario: Several lines selected

- **WHEN** an editor selects two lines with different heads at their start and chooses a circle for the start
- **THEN** both lines start with a circle, and one "Undo" brings back both heads they had

#### Scenario: Heads in the export

- **WHEN** a board holds a line with a diamond at its start and an open arrow at its end and is exported as an image
- **THEN** the image shows the diamond and the open arrow

### Requirement: Kinds of heads

A head SHALL be one of: arrow (a filled triangle), open arrow, circle, diamond, bar or crow's foot. A head SHALL point along the line where it ends, have the line's colour, grow with the line's width and be drawn solid on any line style.

#### Scenario: Head on a curved line

- **WHEN** a curved line enters the left side of a shape with an arrow at its end
- **THEN** the arrow points to the right, into the shape

#### Scenario: Crow's foot

- **WHEN** an editor chooses crow's foot for the end of a line docked at a shape
- **THEN** three short strokes fan out from the line and meet the shape's outline

#### Scenario: Head on a dashed line

- **WHEN** a dashed line has a circle at its end
- **THEN** the circle is drawn whole, not dashed

### Requirement: Line style and width

An editor SHALL be able to make selected lines solid, dashed or dotted, and thin, medium or thick. Medium SHALL be the width lines had before. The choice SHALL apply to all selected lines as one step that can be undone, and SHALL show on the board, in the overview picture and in the exported image.

#### Scenario: Dashed line

- **WHEN** an editor selects a line and chooses dashed
- **THEN** the line is drawn in dashes, also around the corners of an elbow line

#### Scenario: Dotted line

- **WHEN** an editor selects a line and chooses dotted
- **THEN** the line is drawn as a row of round dots

#### Scenario: Thick arrow

- **WHEN** an editor selects an arrow and chooses thick
- **THEN** the line is drawn wider and its head is larger

#### Scenario: Mixed selection

- **WHEN** a solid and a dashed line are selected
- **THEN** none of the three styles is shown as chosen

### Requirement: Curved lines

A curved line SHALL run as a smooth curve between its ends. It SHALL leave and enter a docked end at a right angle to that side. A free or loosely attached end SHALL leave horizontally or vertically, towards the other end. A curved line SHALL be selected by a click anywhere on it and SHALL follow its elements like any line.

#### Scenario: Curve between two shapes

- **WHEN** an arrow is docked at the right side of one shape and the top side of a shape below and to the right of it, and an editor switches it to curved
- **THEN** the arrow leaves the first shape to the right, bends down and enters the second shape from above

#### Scenario: Curve follows

- **WHEN** an element at one end of a curved arrow is moved
- **THEN** the curve is drawn anew between the same docking points

#### Scenario: Selecting a curve

- **WHEN** an editor clicks on the middle of a curved line
- **THEN** the line is selected, and the handles of its ends are shown at its start and its end

### Requirement: Line choices for the next line

The heads with their kinds, the line style, the width and the form chosen last SHALL be kept on the device and SHALL apply to every new line, drawn with the arrow tool, from a docking point or with a connected copy. Before any choice a new line SHALL have no head at the start, an arrow at the end, and be solid, medium and straight. A form chosen before this change SHALL be kept.

#### Scenario: Dotted arrow for the next arrow

- **WHEN** an editor makes a line dotted with a circle at its start and then draws a new arrow
- **THEN** the new arrow is dotted and starts with a circle, also after the board is opened again on that device

#### Scenario: Before any choice

- **WHEN** an editor on a device without a choice draws an arrow
- **THEN** it is solid, medium and straight, with an arrow at its end only

#### Scenario: Form chosen before

- **WHEN** an editor had chosen elbow before this change and draws an arrow afterwards
- **THEN** the arrow is an elbow arrow

### Requirement: Line choices are checked and stored by the server

The server SHALL store the kind of each head and the line style of a line, and SHALL refuse an unknown kind of head or an unknown line style. A line stored without a kind of head or a line style SHALL keep arrows as heads and be solid.

#### Scenario: Styled line survives closing

- **WHEN** a person adds a thick, dashed, curved line with a bar at its start and a crow's foot at its end, closes the board and opens it again
- **THEN** the line is thick, dashed and curved, with the same heads

#### Scenario: Unknown kind of head

- **WHEN** a connection sends a line with a star as the kind of its end
- **THEN** the server answers with a refusal and stores nothing

#### Scenario: Unknown line style

- **WHEN** a connection sends a line with the style wavy
- **THEN** the server answers with a refusal and stores nothing

#### Scenario: Lines from before keep their look

- **WHEN** a board holds lines that were stored before lines had kinds of heads or a style
- **THEN** they are drawn solid, in their width, with filled arrows where they had heads

## MODIFIED Requirements

### Requirement: Straight and elbow lines

A line SHALL be straight, elbow or curved. An elbow line SHALL run only horizontally and vertically. It leaves and enters a docked end at a right angle to that side, and it does not pass through the elements at its ends unless they overlap. An editor SHALL be able to switch the form of selected lines. A new line SHALL take the form chosen last on the device, and straight before any choice.

#### Scenario: Switching to elbow

- **WHEN** an editor selects a straight arrow between the right side of one shape and the left side of a shape below and to the right of it, and switches it to elbow
- **THEN** the arrow runs right from the first shape, then down, then right into the second shape, and its arrowhead points into the second shape

#### Scenario: Elbow line around its own element

- **WHEN** an elbow arrow is docked at the right side of a shape and its other end lies to the left of that shape
- **THEN** the arrow first leaves to the right and then goes around the shape, not through it

#### Scenario: Elbow line follows

- **WHEN** an element at one end of an elbow arrow is moved
- **THEN** the arrow is routed anew between the same docking points

#### Scenario: Form for the next arrow

- **WHEN** an editor switches an arrow to elbow and then draws a new arrow
- **THEN** the new arrow is an elbow arrow, also after the board is opened again on that device

#### Scenario: Several lines selected

- **WHEN** an editor selects a straight and an elbow line and switches the form to curved
- **THEN** both lines become curved lines

#### Scenario: Selecting an elbow line

- **WHEN** an editor clicks on any segment of an elbow line
- **THEN** the line is selected, and the handles of its two ends are shown at its start and its end
