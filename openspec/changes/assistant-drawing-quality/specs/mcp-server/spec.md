## ADDED Requirements

### Requirement: Filled areas in a drawing
A stroke of `draw_with_pen` SHALL take `fill`, a shape colour, and `fillOpacity`, and be stored as a filled pen stroke. A colour that is no shape colour or an opacity that is not one of the steps SHALL be refused.

#### Scenario: A filled form
- **WHEN** an assistant draws a closed path with `fill` yellow and `fillOpacity` 40
- **THEN** the board has a pen stroke with that fill and opacity

### Requirement: Labels of a drawing
`draw_with_pen` SHALL take labels, each a text at a point of the drawing's coordinates with a size of free text and an anchor, and create them as free texts wide enough for their words, in the group of the drawing. `move_drawing` SHALL move them with the strokes. The answer SHALL name the labels that lie on lines of the call or on another label.

#### Scenario: A label in the middle of a room
- **WHEN** an assistant draws a rectangle from 0, 0 to 400, 300 and a label "Schlafzimmer" at 200, 150 with anchor middle
- **THEN** a free text "Schlafzimmer" lies centred on that point, on one line, in the group of the drawing, and is not named as covered

#### Scenario: A label on a line
- **WHEN** an assistant places a label across a line of the same call
- **THEN** the answer names the label as covered

#### Scenario: The drawing is moved
- **WHEN** an assistant moves the drawing by 500 to the right
- **THEN** its label lies 500 further right as well
