## ADDED Requirements

### Requirement: Ordering and duplicating elements
The MCP server SHALL offer `order_elements`, which brings elements to the front or sends them to the back while keeping their order among themselves and skipping locked ones, and `duplicate_elements`, which copies elements up to 20 times with an offset and returns the copies with the ids of their originals. Both SHALL need the scope `boards:write` and the role editor, and one call SHALL create at most 200 elements.

#### Scenario: Copies in a row
- **WHEN** an assistant calls `duplicate_elements` for one note with `copies: 3` and `dx: 168`
- **THEN** three notes are created 168, 336 and 504 to the right of the original, each named with the original's id in the result

#### Scenario: A line between copied elements
- **WHEN** an assistant duplicates two shapes and the arrow that joins them
- **THEN** the copied arrow joins the two copies

#### Scenario: Too many
- **WHEN** an assistant calls `duplicate_elements` for 50 elements with `copies: 5`
- **THEN** the call fails and nothing is created
