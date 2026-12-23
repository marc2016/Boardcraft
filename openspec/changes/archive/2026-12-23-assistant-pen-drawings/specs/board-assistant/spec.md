## ADDED Requirements

### Requirement: Drawing with the pen
For editors and owners the assistant SHALL be able to draw freehand on request: the drawing SHALL arrive as pen strokes in the pen's colours, grouped when it has more than one stroke, in free space in or next to what the person sees, and people SHALL be able to move, erase and extend it like their own strokes. The panel SHALL show the step with the number of strokes.

#### Scenario: A drawing on request
- **WHEN** Ada sends "draw a lion"
- **THEN** a line drawing of pen strokes appears in free space in her view, the panel says how many strokes were drawn, a click on one stroke selects the whole drawing, and one undo removes it

#### Scenario: A detailed picture
- **WHEN** Ada sends "draw a detailed jungle scene with a lion, trees and birds"
- **THEN** the assistant draws in several steps, each adding strokes to the same drawing, and afterwards a click on one stroke selects the whole picture

#### Scenario: The drawing in the next request
- **WHEN** Ada then sends "move it further right"
- **THEN** the whole drawing moves in one step, and the assistant was told about the drawing as one element, not about each stroke

#### Scenario: Marking with the pen
- **WHEN** Ada selects a sticky note and sends "circle this in red with the pen"
- **THEN** a red pen stroke runs around the note, and the note itself is unchanged

#### Scenario: A viewer asks for a drawing
- **WHEN** a viewer sends "draw a lion"
- **THEN** nothing is drawn and the assistant says that drawing needs the right to edit

## MODIFIED Requirements

### Requirement: What the assistant may do
The assistant SHALL change and delete elements only on the board of the panel, with the board tools of the MCP server, and with the rights of the person who asked: editors and owners SHALL get the tools that read and change, viewers only the tools that read. Every change SHALL pass the same checks as an edit in the app, and locked elements SHALL stay unchanged. The assistant SHALL say so when a request needs something its tools cannot build, such as a photograph.

#### Scenario: A viewer asks
- **WHEN** a viewer sends "what are the open points?"
- **THEN** the assistant answers from the board and changes nothing

#### Scenario: A locked element
- **WHEN** Ada asks to move a locked note
- **THEN** the note stays where it is and the assistant says that it is locked
