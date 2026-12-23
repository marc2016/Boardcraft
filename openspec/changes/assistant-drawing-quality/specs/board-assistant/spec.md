## ADDED Requirements

### Requirement: Looking at the board
For models that read pictures the assistant SHALL be able to look at a part of the board as a picture the server draws from the elements, and SHALL look at a drawing it made and correct what is wrong before it answers. The picture SHALL count towards the pictures of the request and SHALL NOT be kept. The panel SHALL show the look as a step.

#### Scenario: A drawing is checked
- **WHEN** Ada sends "draw a floor plan of a flat with three rooms"
- **THEN** the assistant draws, looks at the result, moves a room name that lay on a wall, and the panel lists the drawing, the look and the correction

#### Scenario: A model that reads no pictures
- **WHEN** the board's model cannot read pictures
- **THEN** the assistant draws without looking, and corrects only what the drawing tool names as covered

### Requirement: Areas and labels in drawings
The assistant SHALL colour areas of a drawing with filled strokes and SHALL name parts of a drawing with labels that belong to it, placed where they cover no line.

#### Scenario: A coloured area
- **WHEN** Ada sends "draw a sun"
- **THEN** the sun's disc is a filled yellow area with its outline on top

### Requirement: Pointers to a drawing
A pointer in an answer that names a drawing by its id SHALL lead to the strokes and labels of that drawing.

#### Scenario: The answer points to the drawing
- **WHEN** the assistant answers "I drew [[<drawing>|the floor plan]] next to your notes" and Ada clicks "the floor plan"
- **THEN** the view glides to the whole drawing and it glows
