# note-stacks Specification

## Purpose

TBD - created by archiving change stack-sticky-notes. Update Purpose after archive.

## Requirements

### Requirement: Making a stack
An editor SHALL be able to pile sticky notes into a stack by dropping one or more unlocked notes on another unlocked note, or by choosing Stack for two or more selected unlocked notes. Notes in an ordinary group SHALL NOT be stacked. The piled notes SHALL lie at the place of the note they were dropped on, or of the lowest selected note, and the notes added last SHALL be on top. Each SHALL be one step that undo reverts.

#### Scenario: Dropping a note on a note
- **WHEN** an editor drags a note and lets go with the pointer over another note
- **THEN** both notes form a stack at the place of the second note, with the dragged note on top

#### Scenario: Dropping on a stack
- **WHEN** an editor drops a note on a stack
- **THEN** the note is put on top of that stack

#### Scenario: Stacking the selection
- **WHEN** an editor selects three notes and chooses Stack
- **THEN** the three notes form one stack at the place of the lowest of them

### Requirement: How a stack shows
A stack SHALL show its top note in full, the edges of up to three notes below it, and the number of notes it holds.

#### Scenario: Stack of three
- **WHEN** a board holds a stack of three notes
- **THEN** the top note shows its text, two edges show below it, and a badge on it reads 3

### Requirement: A stack acts as one
A stack SHALL be selected, moved, copied and deleted as one, like a group. A second click on a selected stack SHALL pick its top note alone. A note moved away without the rest of its stack SHALL leave the stack, and a stack left with one note SHALL become a plain note.

#### Scenario: Moving a stack
- **WHEN** an editor drags a stack
- **THEN** all its notes move together and stay a stack

#### Scenario: Pulling off the top note
- **WHEN** an editor clicks a selected stack again and drags the top note away
- **THEN** that note is no longer in the stack and the stack shows one note fewer

### Requirement: Taking a stack apart
For a selected stack an editor SHALL be able to spread its notes into a row or a grid at the stack's place, from the top note on, and to take the top note off beside the stack. The spread notes SHALL no longer be a stack.

#### Scenario: Spreading into a grid
- **WHEN** an editor selects a stack of four notes and chooses Spread out
- **THEN** the four notes lie in two rows of two, side by side, and are no stack any more

#### Scenario: Taking the top note
- **WHEN** an editor chooses Take top note for a selected stack
- **THEN** the top note lies beside the stack, selected, and the stack holds one note fewer

### Requirement: How a stack is stored
The notes of a stack SHALL share a group id and carry a stacked flag in their data. The server SHALL keep the flag only on notes that carry a group id.

#### Scenario: Flag without a group
- **WHEN** a client sends a note with the stacked flag but no group
- **THEN** the server stores the note without the flag
