# Spec Delta

## ADDED Requirements

### Requirement: Sticky notes appear and disappear with motion
A sticky note that is added to an open board SHALL pop in, growing from slightly smaller than its size with a small overshoot, within about a third of a second. A sticky note that is removed SHALL shrink away within about a quarter of a second. This SHALL hold for notes placed or deleted by the person, by undo or redo, and by others. Elements present when the board opens SHALL be shown at once.

#### Scenario: Placing a note
- **WHEN** an editor places a sticky note
- **THEN** the note pops in at its place and is selected and ready for typing without waiting for the animation to end

#### Scenario: Deleting a note
- **WHEN** an editor deletes a selected sticky note
- **THEN** the note shrinks away and is gone from the board afterwards, and it can no longer be selected while it shrinks

#### Scenario: Undo brings a note back
- **WHEN** an editor deletes a note and then undoes that
- **THEN** the note pops in again at its old place

#### Scenario: Opening a board
- **WHEN** a person opens a board that already holds sticky notes
- **THEN** all notes are shown at once without popping in

### Requirement: A dragged sticky note lifts
While an editor drags one or more sticky notes, each dragged note SHALL look lifted: a larger, softer shadow and a slight tilt. When the notes are let go they SHALL settle back to flat with a small spring. Lifting SHALL NOT change where a note ends up.

#### Scenario: Dragging a note
- **WHEN** an editor drags a sticky note
- **THEN** the note shows a larger shadow and a slight tilt while it follows the pointer

#### Scenario: Letting go
- **WHEN** the editor lets go of the dragged note
- **THEN** the note settles flat at the place where it was let go

#### Scenario: Others see no lift
- **WHEN** an editor drags a note
- **THEN** other people on the board see the note glide to its new places without a tilt

### Requirement: Changes not made by the pointer are eased
When undo or redo moves, resizes or recolours an element, the element SHALL move and resize smoothly to its new place and size within about a quarter of a second, and its colour SHALL fade to the new one. Lines attached to it SHALL follow it along the way. Moving and resizing with the person's own pointer or keys SHALL follow without delay.

#### Scenario: Undo of a move
- **WHEN** an editor moves a note and then undoes that
- **THEN** the note glides back to its old place and arrows attached to it follow

#### Scenario: Dragging stays direct
- **WHEN** an editor drags or resizes an element with the pointer
- **THEN** the element follows the pointer without lagging behind

#### Scenario: Changing the colour
- **WHEN** an editor changes the colour of a selected note
- **THEN** the note fades to the new colour

### Requirement: Reduced motion on the board
When the operating system or browser asks for reduced motion, elements on the board SHALL appear, disappear, move, resize and change colour at once, and a dragged note SHALL NOT tilt. Where an element ends up SHALL be the same as with motion.

#### Scenario: Reduced motion requested
- **WHEN** a person whose system asks for reduced motion places, drags, deletes or undoes a sticky note
- **THEN** every change shows at once and no note tilts

### Requirement: Motion keeps big boards smooth
Only elements that are at least partly in view SHALL be animated; others SHALL take their new state at once. When one change touches more elements than the board animates at once, those elements SHALL take their new state at once. Animation SHALL NOT change what is stored, what hit testing finds, or the exported image.

#### Scenario: A change outside the view
- **WHEN** an element outside the visible part of the board is moved by undo or by somebody else
- **THEN** it takes its new place at once and the person who scrolls to it sees it there

#### Scenario: Many elements at once
- **WHEN** somebody moves several hundred elements at once
- **THEN** they take their new places without animation and the board stays responsive

#### Scenario: Export during an animation
- **WHEN** a person exports the board as an image while a note is gliding
- **THEN** the image shows the note at its new place
