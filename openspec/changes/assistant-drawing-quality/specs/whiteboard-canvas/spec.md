## ADDED Requirements

### Requirement: Filled pen strokes
A pen stroke SHALL be able to carry a fill in one of the shape colours with an opacity of 20, 40, 60, 80 or 100 percent. The app SHALL fill the area the stroke encloses below its line, a click inside the area SHALL select the stroke, and the fill SHALL stay through moving, copying, grouping and exporting. The pieces the eraser leaves of a filled stroke SHALL have no fill.

#### Scenario: A filled stroke is shown and selected
- **WHEN** a board holds a closed pen stroke with a yellow fill and an editor clicks in the middle of its area
- **THEN** the area is yellow and the stroke is selected

#### Scenario: The eraser crosses a filled stroke
- **WHEN** an editor rubs out a piece of the line of a filled stroke
- **THEN** the remaining pieces are lines without a fill, and undo brings the filled stroke back
