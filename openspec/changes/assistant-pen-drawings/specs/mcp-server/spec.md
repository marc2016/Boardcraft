## ADDED Requirements

### Requirement: Drawing with the pen over MCP
The tool `draw_with_pen` SHALL draw up to 200 strokes given as SVG path data, each with a pen colour, a width from 1 to 32 and optionally as a highlighter stroke, and store them as pen strokes of the person: curves as points close enough to look round, corners sharp, every part of a path that starts with a move as a stroke of its own.

#### Scenario: A corner stays sharp
- **WHEN** an assistant draws the path `M0 0 L100 0 L100 100`
- **THEN** the stroke passes through the point 100, 0

#### Scenario: Read-only token
- **WHEN** an assistant with a token that only reads calls `draw_with_pen`
- **THEN** the call fails and nothing is drawn

### Requirement: Place, size and group of a drawing
With `w` a drawing of `draw_with_pen` SHALL be scaled to that width, with `x` and `y` its top left SHALL lie there, and without them it SHALL go into free space. Several strokes of one call SHALL form one group.

#### Scenario: A drawing at a place
- **WHEN** an assistant draws a circle and a square as two paths with `x` 100, `y` 200 and `w` 300
- **THEN** reading the board gives two pen strokes of one group whose common box starts at 100, 200 and is 300 wide

### Requirement: Paths that cannot be drawn
`draw_with_pen` SHALL refuse path data it cannot read, a colour that is no pen colour, a width outside 1 to 32, more than 200 strokes, and a drawing larger than 10,000 board units or of more than 40,000 points, with a message that says what to change, and SHALL then draw nothing of the call.

#### Scenario: Broken path data
- **WHEN** an assistant draws two paths and the second is `M10 10 X5`
- **THEN** the call fails naming the second stroke, and no stroke is on the board

### Requirement: Moving pen strokes
`update_elements` SHALL move a pen stroke when given `x` and `y`: by the difference to the place `read_board` gives for it, so that strokes moved by the same amount keep their places relative to each other. It SHALL refuse `w` and `h` for a pen stroke.

#### Scenario: A drawing is moved
- **WHEN** an assistant adds 500 to the `x` of every stroke of a drawing
- **THEN** every point of the drawing lies exactly 500 further right
