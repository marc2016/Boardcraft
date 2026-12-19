## MODIFIED Requirements

### Requirement: Locked elements stay locked
The MCP server SHALL NOT change, move, delete, group, ungroup or arrange an element that is locked or belongs to a locked group, and SHALL name it in the error. Only the tool `lock_elements` SHALL lock and unlock elements, with the scope `boards:write` and the role editor, and it SHALL change nothing else.

#### Scenario: Deleting a locked shape
- **WHEN** an assistant calls `delete_elements` with a locked shape and a note
- **THEN** the call fails naming the shape, and neither is deleted

#### Scenario: Unlocking
- **WHEN** an assistant calls `lock_elements` with `locked: false` for a locked note
- **THEN** the note is unlocked for everybody on the board, and its text and place are as before
