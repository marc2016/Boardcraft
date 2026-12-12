## ADDED Requirements

### Requirement: Sticky notes have a folded corner

Every sticky note SHALL show its bottom-right corner folded over onto the note: the corner is cut away, and the folded part shows a slightly darker shade of the note's colour with a small shadow under it. The fold SHALL grow with the note's shorter side within fixed bounds. Dark text SHALL stay readable on the folded part. The fold SHALL NOT change what a note holds, where it can be selected, or its text.

#### Scenario: A new note

- **WHEN** an editor places a yellow sticky note
- **THEN** the note shows its bottom-right corner folded, with a darker yellow on the fold and the board visible where the corner is cut away

#### Scenario: Every colour

- **WHEN** an editor changes a note's colour
- **THEN** the folded corner takes the darker shade of the new colour

#### Scenario: Small and large notes

- **WHEN** an editor makes a note much smaller or much larger
- **THEN** the fold shrinks or grows with it but never covers more than a small corner of the note

#### Scenario: Selecting by the corner

- **WHEN** a person clicks or taps the place where the corner is cut away
- **THEN** the note is selected as when the note itself is clicked

#### Scenario: Others see the fold

- **WHEN** a person opens a board that holds sticky notes
- **THEN** every note shows the folded corner, without any change to what is stored

### Requirement: Exported pictures show the folded corner

Exported pictures and board previews SHALL show the folded corner of each sticky note, flat, in the same colours as on the board.

#### Scenario: Export with notes

- **WHEN** a member exports a board with a pink and a blue sticky note
- **THEN** the PNG shows both notes with their bottom-right corner folded in a darker pink and a darker blue

## MODIFIED Requirements

### Requirement: A dragged sticky note lifts

While an editor drags one or more sticky notes, each dragged note SHALL look lifted: a larger, softer shadow, a slight tilt, and its folded corner lifting off the paper with a growing shadow under it. When the notes are let go they SHALL settle back to flat, corner included, with a small spring. Lifting SHALL NOT change where a note ends up, and SHALL look the same with a mouse, a pen or a finger.

#### Scenario: Dragging a note

- **WHEN** an editor drags a sticky note
- **THEN** the note shows a larger shadow and a slight tilt while it follows the pointer, and its folded corner lifts off the paper

#### Scenario: Letting go

- **WHEN** the editor lets go of the dragged note
- **THEN** the note settles flat at the place where it was let go, and its corner lies folded flat again

#### Scenario: Dragging with a finger

- **WHEN** an editor drags a sticky note with one finger on a touch screen
- **THEN** the note and its corner lift as with a mouse and follow the finger without lagging behind

#### Scenario: Others see no lift

- **WHEN** an editor drags a note
- **THEN** other people on the board see the note glide to its new places without a tilt and with its corner flat

### Requirement: Reduced motion on the board

When the operating system or browser asks for reduced motion, elements on the board SHALL appear, disappear, move, resize and change colour at once, and a dragged note SHALL NOT tilt and its folded corner SHALL NOT lift. Elements let go over the bin SHALL fade out briefly where they are instead of falling into it. Where an element ends up SHALL be the same as with motion.

#### Scenario: Reduced motion requested

- **WHEN** a person whose system asks for reduced motion places, drags, deletes or undoes a sticky note
- **THEN** every change shows at once, no note tilts, and every note's corner stays folded flat

#### Scenario: Reduced motion and the bin

- **WHEN** a person whose system asks for reduced motion lets go of a note over the bin
- **THEN** the note fades out where it is without moving, and the bin neither slides in nor opens its lid

### Requirement: Ink on a note is drawn above it and clipped to it
A note's ink SHALL be drawn right above the note and below every element that lies in front of the note. Ink outside the note's paper, including where its corner is cut away, SHALL be hidden at the paper's edge but stay in the stroke, and SHALL show again when the note grows over it. Ink over the folded corner SHALL stay visible.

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

#### Scenario: Ink in the folded corner
- **WHEN** an editor writes across the bottom-right corner of a sticky note
- **THEN** the ink shows on the folded part and is hidden where the corner is cut away
