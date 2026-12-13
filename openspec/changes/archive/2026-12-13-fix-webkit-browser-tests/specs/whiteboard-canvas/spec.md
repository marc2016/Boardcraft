## MODIFIED Requirements

### Requirement: Changes not made by the pointer are eased

When undo or redo moves, resizes or recolours an element, the element SHALL move and resize smoothly to its new place and size within about a quarter of a second, and its colour SHALL fade to the new one. Lines attached to it SHALL follow it along the way. Moving and resizing with the person's own pointer or keys SHALL follow without delay. When the page is held up and a frame comes late, the element SHALL move on only a short step of its way, so that the rest of the way still shows.

#### Scenario: Undo of a move

- **WHEN** an editor moves a note and then undoes that
- **THEN** the note glides back to its old place and arrows attached to it follow

#### Scenario: Dragging stays direct

- **WHEN** an editor drags or resizes an element with the pointer
- **THEN** the element follows the pointer without lagging behind

#### Scenario: Changing the colour

- **WHEN** an editor changes the colour of a selected note
- **THEN** the note fades to the new colour

#### Scenario: A slow device

- **WHEN** an editor undoes a move on a device that takes longer to draw the change than the glide lasts
- **THEN** the note still glides back over several frames instead of jumping
