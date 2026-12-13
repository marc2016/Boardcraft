## ADDED Requirements

### Requirement: Sticky notes look like the cards of the board
A sticky note SHALL be drawn as paper in its colour with all four corners rounded, as the cards of the board are, at most 10 board units and less on small notes, with the soft shadow of the cards. A note SHALL have no folded corner. Pictures and PDFs of a board SHALL show notes the same way.

#### Scenario: Look of a note
- **WHEN** a board holds a pink sticky note
- **THEN** the note shows as pink paper with four rounded corners and a soft shadow, and no folded corner

### Requirement: Ink on a note is drawn above it and clipped to its paper
A note's ink SHALL be drawn right above the note and below every element that lies in front of the note. Ink outside the note's paper, including beyond its rounded corners, SHALL be hidden at the paper's edge but stay in the stroke, and SHALL show again when the note grows over it.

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

#### Scenario: Ink across a corner
- **WHEN** an editor writes across the bottom-right corner of a sticky note
- **THEN** the ink shows on the paper and is hidden beyond the rounded corner

## MODIFIED Requirements

### Requirement: A dragged sticky note lifts

While an editor drags one or more sticky notes, each dragged note SHALL look lifted: a larger, softer shadow and a slight tilt. When the notes are let go they SHALL settle back to flat with a small spring. Lifting SHALL NOT change where a note ends up, and SHALL look the same with a mouse, a pen or a finger.

#### Scenario: Dragging a note

- **WHEN** an editor drags a sticky note
- **THEN** the note shows a larger shadow and a slight tilt while it follows the pointer

#### Scenario: Letting go

- **WHEN** the editor lets go of the dragged note
- **THEN** the note settles flat at the place where it was let go

#### Scenario: Dragging with a finger

- **WHEN** an editor drags a sticky note with one finger on a touch screen
- **THEN** the note lifts as with a mouse and follows the finger without lagging behind

#### Scenario: Others see no lift

- **WHEN** an editor drags a note
- **THEN** other people on the board see the note glide to its new places without a tilt

### Requirement: Reduced motion on the board

When the operating system or browser asks for reduced motion, elements on the board SHALL appear, disappear, move, resize and change colour at once, and a dragged note SHALL NOT tilt. Elements let go over the bin SHALL fade out briefly where they are instead of falling into it. Where an element ends up SHALL be the same as with motion.

#### Scenario: Reduced motion requested

- **WHEN** a person whose system asks for reduced motion places, drags, deletes or undoes a sticky note
- **THEN** every change shows at once and no note tilts

#### Scenario: Reduced motion and the bin

- **WHEN** a person whose system asks for reduced motion lets go of a note over the bin
- **THEN** the note fades out where it is without moving, and the bin neither slides in nor opens its lid

## REMOVED Requirements

### Requirement: Ink on a note is drawn above it and clipped to it
**Reason**: Notes no longer have a folded corner, so the rule about ink over the fold and the cut-away corner no longer applies.
**Migration**: Replaced by "Ink on a note is drawn above it and clipped to its paper", which keeps every other rule.
