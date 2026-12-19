## ADDED Requirements

### Requirement: Tidying up a board

The `tidy_up` tool SHALL lay out the whole board, or the blocks of the given elements, so
that no two blocks overlap. Elements that belong together SHALL move as one block: a
group, a mind map, a table with its notes, a room or area with what lies in it, and a dot
with the element under it. Locked blocks and elements outside the scope SHALL stay, and
the layout SHALL NOT cover them. Modes SHALL be `compact`, `by_color`, `by_type` and
`clusters`, where each named cluster gets a heading.

#### Scenario: Compact

- **WHEN** an assistant tidies up a board of overlapping notes, a group and a locked note in mode compact
- **THEN** no two blocks overlap, the group keeps its shape and the locked note stays

#### Scenario: Clusters by topic

- **WHEN** an assistant tidies six notes into the clusters "Speed" and "Quality" and leaves one out
- **THEN** the two clusters get headings, the left-out note forms a cluster of its own, and other notes stay

#### Scenario: By colour

- **WHEN** an assistant tidies up in mode by_color
- **THEN** each colour forms a cluster

#### Scenario: Reading only

- **WHEN** a connection that may only read calls tidy_up
- **THEN** nothing moves
