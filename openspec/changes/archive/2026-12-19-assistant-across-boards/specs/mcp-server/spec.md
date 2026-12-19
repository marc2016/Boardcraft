## ADDED Requirements

### Requirement: Creating boards and copying between boards
The MCP server SHALL offer `create_board`, which creates an empty board owned by the person, and `copy_elements_to_board`, which copies elements of a board the person can see to a board the person may edit, with their images, unlocked and under new ids. Both SHALL need the scope `boards:write`.

#### Scenario: Copying a canvas
- **WHEN** an assistant copies a table with its notes from one board of the person to another
- **THEN** the other board holds the table with the notes in the same cells

#### Scenario: No right on the target
- **WHEN** the person is a viewer of the target board
- **THEN** the call is refused and nothing is copied
