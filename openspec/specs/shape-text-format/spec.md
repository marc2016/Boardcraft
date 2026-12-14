# shape-text-format Specification

## Purpose

Defines the format of the text in a shape: its alignment, font, size and emphasis, how editors set it, and how it is shown, typed, synced, stored and exported.

## Requirements

### Requirement: Format of the text in a shape

The text of a shape SHALL have one format for the whole text: a horizontal alignment (left, centre or right), a vertical alignment (top, middle or bottom), a font (sans-serif, serif, monospace or handwriting), a size (S, M, L or XL), and whether it is bold, italic, underlined and struck through. A shape without a format SHALL look as shapes did before: centred both ways, sans-serif, size M, plain.

#### Scenario: Shape from before

- **WHEN** a board holds a shape stored before shapes had a format
- **THEN** its text is drawn centred both ways, in the sans-serif font at size M, plain

#### Scenario: Top left

- **WHEN** a shape's text is aligned left and top
- **THEN** its lines start at the left edge of the text area and the first line at its top

#### Scenario: Bottom right

- **WHEN** a shape's text is aligned right and bottom
- **THEN** its lines end at the right edge of the text area and the last line at its bottom

### Requirement: Setting the format

An editor SHALL be able to set every part of the format from a "Text format" panel in the selection bar of shapes, for all selected unlocked shapes at once. Each choice SHALL be one step for undo and SHALL change no other element. The panel SHALL show the choices that all selected shapes share. Ctrl+B, Ctrl+I and Ctrl+U (Cmd on a Mac) SHALL toggle bold, italic and underline of the selected shapes, and of the shape whose text is being typed.

#### Scenario: Bold for several shapes

- **WHEN** an editor selects two shapes and a sticky note and presses "Bold" in the text format panel
- **THEN** the text of both shapes is bold, the note is unchanged, and "Undo" makes both plain again in one step

#### Scenario: Shortcut while typing

- **WHEN** an editor types in a shape and presses Ctrl+B
- **THEN** the whole text of the shape becomes bold and the typing goes on

#### Scenario: Larger text

- **WHEN** an editor sets a shape full of text to size XL
- **THEN** the shape grows until its text fits

#### Scenario: Locked shape

- **WHEN** the selection holds only locked shapes
- **THEN** the selection bar offers no "Text format"

#### Scenario: Viewer

- **WHEN** a viewer selects a shape
- **THEN** no "Text format" is offered

### Requirement: Format while typing

The field in which the text of a shape is typed SHALL show the text in the shape's font, size, weight, style, decoration and alignment, at the place where it is drawn.

#### Scenario: Typing at the top

- **WHEN** an editor edits a shape whose text is aligned right and top in the serif font
- **THEN** the typed text is right-aligned, at the top of the shape, in the serif font

### Requirement: Format for everybody and everywhere

The format SHALL be synced live to everybody who has the board open, kept in the board's history, in copies and in `.boardcraft` files, and drawn in exported images, previews and printed PDFs in the same fonts. The server SHALL refuse a format value it does not know.

#### Scenario: Live

- **WHEN** an editor makes a shape italic
- **THEN** the text of that shape is italic for everybody who has the board open

#### Scenario: After a reload

- **WHEN** an editor sets a shape to the handwriting font, centre bottom, underlined, and reloads the board
- **THEN** the shape is drawn the same way

#### Scenario: Exported image

- **WHEN** a member exports a board with a shape in the monospace font
- **THEN** the image shows that text in the monospace font

#### Scenario: Unknown value

- **WHEN** a client sends a shape whose font is "comic"
- **THEN** the server refuses the change
