## ADDED Requirements

### Requirement: Results and paging when reading
`read_board` SHALL return the reactions of a sticky note as counts per kind and the sliders of a mood meter as count, average, lowest and highest value, with single values and names only for a named meter, and SHALL take an `offset` to return the elements after the first 1,000.

#### Scenario: The second page
- **WHEN** an assistant reads a board of 1,400 elements with `offset: 1000`
- **THEN** the remaining 400 elements are returned
