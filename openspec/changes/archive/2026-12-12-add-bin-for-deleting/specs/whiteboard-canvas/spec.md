## ADDED Requirements

### Requirement: Deleting by dragging into the bin

While an editor drags one or more elements on the board, a bin SHALL be shown. While the pointer is over the bin it SHALL open and be highlighted. Letting go over the bin SHALL delete the dragged elements in the same way as the Delete key: lines attached to them stay with free ends, and "Deleted" is announced. Letting go anywhere else SHALL move the elements as before. When the drag ends, the bin SHALL go away.

#### Scenario: The bin appears while dragging

- **WHEN** an editor starts dragging a sticky note
- **THEN** the bin is shown, and it is not shown before the drag begins or after it ends

#### Scenario: Over the bin

- **WHEN** the editor drags the note until the pointer is over the bin
- **THEN** the bin opens and is highlighted, and it closes again when the pointer leaves it

#### Scenario: Letting go over the bin

- **WHEN** the editor lets go of a dragged selection of a note and a shape over the bin
- **THEN** both are deleted, "Deleted 2 elements" is announced, and an arrow attached to the shape stays with a free end

#### Scenario: Letting go elsewhere

- **WHEN** the editor drags a note close to the bin but lets go beside it
- **THEN** the note stays on the board at the place where it was let go

#### Scenario: With a finger

- **WHEN** an editor on a phone drags a note into the bin with a finger and lifts it there
- **THEN** the note is deleted

#### Scenario: Viewers

- **WHEN** a viewer presses and drags on an element
- **THEN** no bin is shown

### Requirement: Undo of a deletion in the bin

Moving elements into the bin and deleting them SHALL be one step of the history. Undoing it SHALL bring the elements back at the place they had before the drag began; redo SHALL delete them again.

#### Scenario: Undo after the bin

- **WHEN** an editor drags a note into the bin and then undoes
- **THEN** the note is back at the place where it was before it was dragged, and the arrows attached to it before are attached again

#### Scenario: Redo after the bin

- **WHEN** the editor then redoes
- **THEN** the note is deleted again

### Requirement: Elements fall into the bin with motion

Elements let go over the bin SHALL leave towards the bin within about half a second: a sticky note crumples and falls into it, every other element shrinks into it. Other people on the board SHALL see the elements leave as with any deletion. The motion SHALL follow the rules for elements in view and for many elements at once, and SHALL NOT delay the deletion.

#### Scenario: A note into the bin

- **WHEN** an editor lets go of a sticky note over the bin
- **THEN** the note crumples and falls into the bin, and it can no longer be selected while it does

#### Scenario: A shape into the bin

- **WHEN** an editor lets go of a shape over the bin
- **THEN** the shape shrinks into the bin

#### Scenario: Others on the board

- **WHEN** an editor drags a note into the bin while another person has the board open
- **THEN** the other person sees the note shrink away at its place and sees no bin

## MODIFIED Requirements

### Requirement: Reduced motion on the board

When the operating system or browser asks for reduced motion, elements on the board SHALL appear, disappear, move, resize and change colour at once, and a dragged note SHALL NOT tilt. Elements let go over the bin SHALL fade out briefly where they are instead of falling into it. Where an element ends up SHALL be the same as with motion.

#### Scenario: Reduced motion requested

- **WHEN** a person whose system asks for reduced motion places, drags, deletes or undoes a sticky note
- **THEN** every change shows at once and no note tilts

#### Scenario: Reduced motion and the bin

- **WHEN** a person whose system asks for reduced motion lets go of a note over the bin
- **THEN** the note fades out where it is without moving, and the bin neither slides in nor opens its lid
