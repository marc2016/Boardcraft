## ADDED Requirements

### Requirement: Formatting text in shapes
The assistant SHALL be able to set and read the format of the text of shapes: horizontal and vertical alignment, font, size, bold, italic, underlined and struck through, with the choices of the panel "Text format". Asked for a format that a kind of element does not have, the assistant SHALL say so and leave the element as it is.

#### Scenario: Bold headings
- **WHEN** Ada selects three shapes and sends "make these bold and left-aligned"
- **THEN** the text of the three shapes is bold and aligned left, as one undo step

#### Scenario: A note
- **WHEN** Ada selects a sticky note and sends "make this italic"
- **THEN** the note stays as it is and the assistant says that sticky notes have no text format
