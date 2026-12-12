# Spec Delta

## ADDED Requirements

### Requirement: Colour and width of the pen
While the pen tool is chosen, an editor SHALL be able to choose the colour of new strokes from the seven ink colours and their width from fine, medium and bold, or the highlighter. A new stroke SHALL take the choice. The choice SHALL be kept on the device for every board, and before any choice the pen SHALL draw black and medium, as wide as strokes were before.

#### Scenario: Choosing before drawing
- **WHEN** an editor chooses the pen tool, picks red and bold in the flyout next to the toolbar and draws
- **THEN** the new stroke is red and bold, and red and bold are marked as chosen in the flyout

#### Scenario: Default without a choice
- **WHEN** an editor on a device where the pen was never set up draws with the pen tool
- **THEN** the stroke is black and medium, as before this change

#### Scenario: Choice kept on the device
- **WHEN** an editor picks blue and fine, then opens another board on the same device, or the same board again later
- **THEN** the pen still draws blue and fine there

#### Scenario: Flyout only with the pen
- **WHEN** an editor switches from the pen tool to another tool
- **THEN** the pen flyout is no longer shown

### Requirement: Highlighter strokes
A highlighter stroke SHALL be wide and see-through in its colour, so that elements below it stay readable. It SHALL be selected, moved, recoloured, duplicated, deleted and exported like any other stroke, and SHALL look the same to everybody who has the board open.

#### Scenario: Highlighting text
- **WHEN** an editor chooses the highlighter in orange and draws across the text of a shape
- **THEN** a wide orange band lies over the text and the text remains readable through it

#### Scenario: Seen by others and after reopening
- **WHEN** an editor draws a highlighter stroke, and another person has the board open or the board is opened again later
- **THEN** the stroke is see-through and wide there too

#### Scenario: Strokes from before
- **WHEN** a board holds strokes that were drawn before highlighter strokes existed
- **THEN** they are drawn as normal, solid strokes

#### Scenario: Invalid highlighter field
- **WHEN** a client sends a pen stroke whose highlighter field is not true or false
- **THEN** the server refuses that element and the other elements stay untouched
