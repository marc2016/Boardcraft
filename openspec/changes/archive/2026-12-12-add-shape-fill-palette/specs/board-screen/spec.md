# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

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
