# stylus-input Specification

## Purpose

Defines how a stylus such as the Apple Pencil draws on a board: strokes that follow its pressure, fingers that only move the view once a stylus is used, a resting hand that is ignored, and where a hovering stylus will land.

## Requirements

### Requirement: Pressure of a stylus
A stroke drawn with a stylus SHALL follow the stylus's pressure: it SHALL become thicker where it is pressed harder and thinner where it is pressed lightly, around the chosen width. The stroke SHALL look the same to everybody who has the board open, after reopening and in the exported picture. Highlighter strokes, and strokes drawn with a mouse or a finger, SHALL keep one width.

#### Scenario: Writing with the Apple Pencil
- **WHEN** an editor draws a stroke with the Apple Pencil, first lightly and then pressing hard
- **THEN** the stroke starts thin and ends thick

#### Scenario: Seen by others
- **WHEN** an editor draws a stroke with pressure and another person has the board open
- **THEN** the other person sees the same changing width

#### Scenario: Old strokes
- **WHEN** a board with strokes from before this change is opened
- **THEN** those strokes look as before

### Requirement: The stylus draws, the finger moves
Once a stylus has been used on a device, a finger SHALL no longer draw, select, move or create anything on a board there: one finger SHALL move the view and two fingers SHALL move and zoom it, in every tool. The stylus SHALL act with the chosen tool. An editor SHALL be able to turn this off in the pen flyout, and the device SHALL keep the choice.

#### Scenario: Finger after the Pencil
- **WHEN** an editor has drawn with the Apple Pencil and then drags one finger across a sticky note with the pen tool chosen
- **THEN** the view moves, and no stroke is drawn and the note is not moved

#### Scenario: Before any stylus
- **WHEN** a device has never seen a stylus
- **THEN** fingers work as before

#### Scenario: Turned off
- **WHEN** an editor turns off "Only the stylus draws" in the pen flyout and draws with a finger
- **THEN** the finger draws a stroke

### Requirement: A resting hand is ignored
While a stylus touches the board, and for a short time after it lifts, a finger or palm that touches the board SHALL neither draw, select, move anything nor move the view. A finger that was moving the view SHALL stop when the stylus touches the board.

#### Scenario: Palm on the screen while writing
- **WHEN** an editor writes with the Apple Pencil while the side of the hand rests on the board
- **THEN** only the Pencil's stroke appears and the view stays where it is

### Requirement: Where the stylus will land
When the pen tool is chosen and a stylus that reports hover is held above the board, a dot in the pen's colour and width SHALL show where it will land. It SHALL disappear when the stylus touches the board or moves away.

#### Scenario: Hovering the Pencil
- **WHEN** an editor with the pen tool holds the Apple Pencil just above the board on an iPad that reports hover
- **THEN** a dot in the pen's colour shows under the Pencil's tip

### Requirement: Every stroke of a stylus is kept
Every stroke drawn with a stylus SHALL appear on the board, also when written fast and with the system's handwriting recognition turned on. When the browser cancels a stylus during a stroke, the stroke SHALL stay as drawn up to then. A finger SHALL keep working as before, and a stylus SHALL still press buttons and other controls on the board.

#### Scenario: Fast handwriting
- **WHEN** an editor writes a word quickly with the Apple Pencil on an iPad with Scribble turned on
- **THEN** every stroke of the word appears on the board

#### Scenario: Stroke cancelled by the browser
- **WHEN** the browser cancels the stylus in the middle of a stroke
- **THEN** the stroke stays on the board as far as it was drawn, and undo removes it
