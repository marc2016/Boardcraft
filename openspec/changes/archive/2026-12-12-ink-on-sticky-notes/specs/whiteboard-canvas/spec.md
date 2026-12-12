# Spec Delta

## ADDED Requirements

### Requirement: Strokes drawn on a sticky note belong to it
A pen stroke, highlighter strokes included, SHALL belong to a sticky note when the topmost element at the point where the stroke starts is that note or ink on it, and more than half of the stroke's points lie inside the note. Every other stroke SHALL stay free on the board. Strokes drawn before this change SHALL stay free.

#### Scenario: Writing on a note
- **WHEN** an editor writes a word with the pen inside a sticky note
- **THEN** the stroke belongs to the note

#### Scenario: Stroke that runs off the note
- **WHEN** an editor starts a stroke on a sticky note and draws most of it out onto the board
- **THEN** the stroke stays free on the board

#### Scenario: Stroke that starts beside the note
- **WHEN** an editor starts a stroke on the board next to a sticky note and draws it into the note
- **THEN** the stroke stays free on the board

#### Scenario: Another element above the note
- **WHEN** a shape lies over part of a sticky note and an editor starts a stroke on the shape there
- **THEN** the stroke stays free on the board

#### Scenario: Strokes from before
- **WHEN** a board holds strokes on sticky notes that were drawn before this change
- **THEN** they stay free and do not move when the notes are moved

### Requirement: A note's ink moves with it
Every change of a sticky note's place SHALL move its ink by the same distance in the same step: dragging, the arrow keys, aligning and distributing. When the note is moved as part of a selection, its ink SHALL be moved once, also when strokes of it are selected as well.

#### Scenario: Dragging the note
- **WHEN** an editor drags a sticky note with handwriting on it to another place
- **THEN** the handwriting moves with the note and stays at the same place on it

#### Scenario: Arrow keys
- **WHEN** an editor selects a sticky note with ink on it and presses an arrow key
- **THEN** the note and its ink move by the same distance

#### Scenario: Aligning
- **WHEN** an editor aligns three sticky notes with ink on them at their left edges
- **THEN** each note's ink keeps its place on its note

### Requirement: Duplicating and deleting a note include its ink
Duplicating a sticky note SHALL duplicate its ink onto the copy, where the copies belong to the copy. Deleting a sticky note SHALL delete its ink.

#### Scenario: Duplicating
- **WHEN** an editor duplicates a sticky note with handwriting on it
- **THEN** the copy shows the same handwriting at the same place on it, and moving the copy moves that handwriting while the original's stays

#### Scenario: Deleting
- **WHEN** an editor deletes a sticky note with handwriting on it
- **THEN** the handwriting is gone from the board as well

### Requirement: Undo treats a note and its ink as one step
Moving, duplicating or deleting a sticky note together with its ink SHALL be one entry in the history of the person who did it, undone and redone at once.

#### Scenario: Undoing a deletion
- **WHEN** an editor deletes a sticky note with handwriting on it and then undoes once
- **THEN** the note and its handwriting are back, and the handwriting still moves with the note

#### Scenario: Undoing a move
- **WHEN** an editor drags a sticky note with ink on it and then undoes once
- **THEN** the note and its ink are back at their earlier place together

### Requirement: Resizing a note does not change its ink
Resizing a sticky note, at any handle, SHALL leave its ink where it is on the board and at its size, so that a bigger note gives more room to draw. When a note is resized as part of a selection of several elements, its ink SHALL keep its place relative to the middle of the note, at its size.

#### Scenario: Making the note bigger
- **WHEN** an editor drags the right edge of a sticky note with handwriting outwards
- **THEN** the handwriting stays where it was and at its size, and there is more empty room on the note to the right

#### Scenario: Resizing several elements
- **WHEN** an editor resizes a selection of a sticky note with ink on it and a shape
- **THEN** the ink stays at the same place relative to the middle of the note and keeps its size

### Requirement: Ink on a note is drawn above it and clipped to it
A note's ink SHALL be drawn right above the note and below every element that lies in front of the note. Ink outside the note SHALL be hidden at the note's edge but stay in the stroke, and SHALL show again when the note grows over it.

#### Scenario: Element in front of the note
- **WHEN** a shape lies in front of a sticky note with ink on it
- **THEN** the shape covers the note's ink as well as the note

#### Scenario: Bringing the note to the front
- **WHEN** an editor brings a sticky note with ink on it to the front
- **THEN** its ink lies above every other element too, right above the note

#### Scenario: Shrinking and growing back
- **WHEN** an editor makes a sticky note with handwriting narrower than the handwriting, then wide again
- **THEN** the handwriting is cut off at the note's edge while it is narrow, and complete again once the note is wide

#### Scenario: Ink drawn over the edge
- **WHEN** an editor writes on a sticky note and the last letters run a little over its edge
- **THEN** the stroke belongs to the note and the part over the edge is hidden

### Requirement: A click on a note's ink selects the note
A click or a drag on a note's ink SHALL act on the note as a click or a drag on the note does. A click on the ink of a note that is selected alone SHALL select the stroke under the pointer. Hidden ink outside the note SHALL not be hit.

#### Scenario: Grabbing a note by its handwriting
- **WHEN** an editor presses on the handwriting of a sticky note and drags
- **THEN** the note moves with its handwriting

#### Scenario: Selecting one stroke
- **WHEN** an editor clicks a sticky note with ink on it and then clicks one of its strokes
- **THEN** that stroke alone is selected and can be recoloured or deleted

#### Scenario: Hidden ink
- **WHEN** an editor clicks the board where hidden ink of a narrowed sticky note lies
- **THEN** neither the note nor the stroke is selected

### Requirement: A stroke moved on its own finds its note again
When a stroke that is moved without its note, or a free stroke, ends up so that more than half of its points lie inside a sticky note, it SHALL belong to the topmost such note; otherwise it SHALL be free on the board.

#### Scenario: Moving a stroke off the note
- **WHEN** an editor selects one stroke of a sticky note's ink and drags it out onto the board
- **THEN** the stroke is free on the board and no longer moves with the note

#### Scenario: Moving a stroke onto a note
- **WHEN** an editor drags a free stroke so that it lies inside a sticky note
- **THEN** the stroke belongs to that note and moves with it from then on

### Requirement: Ink on notes is shared and kept
Everybody who has the board open SHALL see a stroke belong to its note, and the note's ink move, be duplicated and be deleted with it, as soon as the editor's changes arrive. A stroke whose note no longer exists SHALL be shown as a free stroke where it is.

#### Scenario: Seen by another person
- **WHEN** an editor writes on a sticky note and drags the note away while another person has the board open
- **THEN** the other person sees the handwriting move with the note

#### Scenario: Survives reopening
- **WHEN** an editor writes on a sticky note, closes the board and opens it again
- **THEN** the handwriting still moves with the note

#### Scenario: Note deleted while drawing
- **WHEN** an editor draws on a sticky note while another person deletes that note
- **THEN** the finished stroke stays on the board as a free stroke for everybody

#### Scenario: Duplicated board
- **WHEN** a member duplicates a board, or makes a board from a template, that holds a sticky note with handwriting
- **THEN** the handwriting in the new board moves with its note

### Requirement: The server checks the note of a stroke
The server SHALL keep the note a stroke belongs to and SHALL refuse a stroke whose note is not an element id. A stroke without a note SHALL be stored as a free stroke.

#### Scenario: Stroke with a note
- **WHEN** a connection sends a pen stroke that names the id of a note
- **THEN** the server stores the stroke with that note

#### Scenario: Invalid note
- **WHEN** a connection sends a pen stroke whose note is not an id
- **THEN** the server answers with a refusal, stores nothing and the other elements stay untouched

#### Scenario: Stroke without a note
- **WHEN** a connection sends a pen stroke without a note
- **THEN** the server stores it as a free stroke

### Requirement: Exported pictures show ink on notes clipped
The PNG export and the preview tile of a board SHALL draw a note's ink as the board does: right above the note and hidden outside it.

#### Scenario: Export with clipped ink
- **WHEN** a member exports a board with a sticky note whose handwriting runs over its edge
- **THEN** the PNG shows the handwriting on the note, cut off at the note's edge
