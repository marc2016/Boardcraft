# pen-eraser Specification

## Purpose

An eraser that rubs out the touched parts of pen strokes, live and undoable, also with the eraser end of a stylus.

## Requirements

### Requirement: Eraser tool
The toolbar SHALL offer an eraser right after the pen to people who may edit, chosen with a click or the key E. Viewers SHALL NOT get it.

#### Scenario: Choosing the eraser
- **WHEN** an editor presses E on the board
- **THEN** the eraser is the chosen tool and its button is marked as chosen

#### Scenario: No eraser for viewers
- **WHEN** a viewer opens a board
- **THEN** the toolbar has no eraser and E does nothing

### Requirement: The eraser removes only what it touches
Dragging the eraser SHALL remove the parts of pen strokes it passes over, as wide as its circle plus half the stroke's width. What remains of a stroke SHALL stay as separate strokes with the same colour, width, highlight, note and group. A remaining piece too small to be seen SHALL be dropped.

#### Scenario: Cutting a stroke in two
- **WHEN** an editor drags the eraser across the middle of a long stroke
- **THEN** two strokes remain, one on each side of the gap, in the colour and width of the original

#### Scenario: Erasing a whole stroke
- **WHEN** the eraser passes over every part of a stroke
- **THEN** the stroke is gone

#### Scenario: A long straight segment
- **WHEN** the eraser crosses a stroke between two of its points that lie far apart
- **THEN** only the crossed part goes and both ends remain

### Requirement: The eraser leaves everything else alone
The eraser SHALL change nothing but pen strokes. Locked strokes and strokes on a locked note SHALL stay whole.

#### Scenario: Notes and shapes stay
- **WHEN** the eraser is dragged over a note, a shape, a text and an arrow
- **THEN** all of them stay unchanged

#### Scenario: Locked ink stays
- **WHEN** the eraser is dragged over a locked stroke and over ink on a locked note
- **THEN** both stay whole

### Requirement: Ink on notes is erased like free strokes
Ink on a sticky note, also on a turned note, SHALL be erased where the eraser passes over it, and its remaining pieces SHALL still belong to the note.

#### Scenario: Erasing ink on a note
- **WHEN** an editor erases the middle of a stroke drawn on a note, and then moves the note
- **THEN** both remaining pieces move with the note

### Requirement: One drag is one step, shared live
What the eraser removes SHALL vanish at once for everybody who has the board open. One drag of the eraser SHALL be one step for undo and redo.

#### Scenario: Undo after erasing
- **WHEN** an editor erases parts of three strokes in one drag and then undoes
- **THEN** the three strokes are whole again, and redo erases them again

#### Scenario: Seen by others
- **WHEN** an editor erases part of a stroke while another person has the board open
- **THEN** the other person sees the same remaining pieces

### Requirement: Eraser of a stylus
Pressing with the eraser end or eraser button of a stylus SHALL erase, whatever tool is chosen, without changing the chosen tool. A finger with the eraser chosen SHALL erase like a mouse.

#### Scenario: Eraser end of a pen
- **WHEN** the pen tool is chosen and an editor rubs with the eraser end of a stylus that reports it
- **THEN** the touched parts of strokes are erased and the pen is still the chosen tool

### Requirement: The eraser shows its size
While the eraser is in use, a circle of its size SHALL follow the pointer over the board.

#### Scenario: Circle under the mouse
- **WHEN** an editor chooses the eraser and moves the mouse over the board
- **THEN** a circle the size of the eraser follows the pointer
