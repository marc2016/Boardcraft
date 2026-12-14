## MODIFIED Requirements

### Requirement: Arrows bind to elements

An end of a line that is drawn from or to an element SHALL stay attached to it. An end let go on a docking point SHALL be docked: it stays at the middle of that side while the element is moved or resized. While the line would cross its own element from there, the end SHALL be drawn at the side facing the other end, and SHALL return once the docked side faces it again. An end let go elsewhere on the element SHALL be attached loosely: it meets the outline on the way towards the other end. An end drawn on the empty board SHALL stay free, unless the arrow was drawn from a docking point. When an attached element is deleted, the line SHALL remain and that end SHALL become free where it was.

#### Scenario: Arrow follows

- **WHEN** an arrow connects two elements and one of them is moved
- **THEN** the arrow still connects their outlines

#### Scenario: Docked end stays on its side

- **WHEN** an arrow is docked at the top of a sticky note and the note is moved, staying below the other end of the arrow
- **THEN** the arrow still meets the middle of the note's top side

#### Scenario: Docked end switches instead of crossing

- **WHEN** a straight arrow is docked at the top of a sticky note and the note is moved above the other end of the arrow
- **THEN** the arrow meets the middle of the side of the note that faces the other end and does not cross the note

#### Scenario: Docked end switches back

- **WHEN** that note is moved back below the other end of the arrow
- **THEN** the arrow meets the middle of the note's top side again

#### Scenario: Elbow arrow keeps its side beside the element

- **WHEN** an elbow arrow is docked at the top of a sticky note and the other end lies to the right of the note at the same height
- **THEN** the arrow still leaves the note's top side and turns towards the other end

#### Scenario: Docked end follows a resize

- **WHEN** a shape with an arrow docked at its right side is made wider
- **THEN** the arrow meets the middle of the new right side

#### Scenario: Marking the docking point

- **WHEN** an editor draws an arrow, or drags an end of a selected arrow, over an element
- **THEN** the element's markers are shown, the one the end would dock to is marked, and the element is marked as the target

#### Scenario: Loose end

- **WHEN** an editor lets an end go on an element away from its docking points
- **THEN** the end is attached loosely and meets the outline as before

#### Scenario: Free end

- **WHEN** an arrow is drawn with the arrow tool from an element, away from its docking points, to the empty board
- **THEN** its start follows the element and its end stays where it was put

#### Scenario: Attached element deleted

- **WHEN** an element with an attached arrow is deleted
- **THEN** the arrow remains with that end at its last place

#### Scenario: Re-attaching

- **WHEN** an editor drags an end of a selected line onto another element
- **THEN** that end is attached to that element, docked if it was let go on a docking point and loosely otherwise

#### Scenario: Duplicating docked arrows

- **WHEN** an editor duplicates two elements together with an arrow docked between them
- **THEN** the copied arrow is docked at the same sides of the copies
