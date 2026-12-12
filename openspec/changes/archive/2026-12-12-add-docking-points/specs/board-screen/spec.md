# Spec Delta

## MODIFIED Requirements

### Requirement: Bar at the selection
While elements are selected and not being moved, a small bar next to the selection SHALL offer colour, duplicate, bring to front, send to back and delete. Where it applies to what is selected it SHALL also offer filling a shape, the arrowhead of a line, the form of a line (straight or elbow) and the size of a text. The bar SHALL not cover the markers of the docking points of the selection.

#### Scenario: Bar appears
- **WHEN** an editor selects an element
- **THEN** the bar appears next to it and stays inside the window

#### Scenario: Form of a line
- **WHEN** an editor selects an arrow
- **THEN** the bar offers "Straight" and "Elbow" with the arrow's form marked as chosen, and both can be reached with the keyboard and have a name

#### Scenario: Bar keeps clear of the markers
- **WHEN** an editor selects a single shape and the bar lies above it
- **THEN** the top marker of the shape stays visible and can be dragged
