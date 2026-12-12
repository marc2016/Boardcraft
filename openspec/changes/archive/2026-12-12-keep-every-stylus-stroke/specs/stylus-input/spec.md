## ADDED Requirements

### Requirement: Every stroke of a stylus is kept
Every stroke drawn with a stylus SHALL appear on the board, also when written fast and with the system's handwriting recognition turned on. When the browser cancels a stylus during a stroke, the stroke SHALL stay as drawn up to then. A finger SHALL keep working as before, and a stylus SHALL still press buttons and other controls on the board.

#### Scenario: Fast handwriting
- **WHEN** an editor writes a word quickly with the Apple Pencil on an iPad with Scribble turned on
- **THEN** every stroke of the word appears on the board

#### Scenario: Stroke cancelled by the browser
- **WHEN** the browser cancels the stylus in the middle of a stroke
- **THEN** the stroke stays on the board as far as it was drawn, and undo removes it
