## ADDED Requirements

### Requirement: The folded corner keeps up with a moving note

While a sticky note is dragged, its folded corner SHALL stay in the note's bottom-right corner on every frame, in every supported browser including Safari. The change between the flat and the lifted corner SHALL only fade, without moving or blurring the corner, and no shadow SHALL show along the cut edge.

#### Scenario: Dragging in Safari

- **WHEN** an editor drags a sticky note across the board in Safari
- **THEN** the lifted corner stays in the note's corner the whole time, without lagging, jumping or flickering

#### Scenario: Flat corner

- **WHEN** a person looks at a sticky note on the board
- **THEN** the folded corner has a soft shadow on the paper and no grey line along the cut
