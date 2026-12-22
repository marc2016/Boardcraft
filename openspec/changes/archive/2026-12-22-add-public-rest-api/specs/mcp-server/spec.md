## ADDED Requirements

### Requirement: Board tokens on the MCP server
With a token for one board, the MCP server SHALL list only that board, SHALL search only on it, SHALL refuse to create boards or copy to other boards, and SHALL answer every other board as not found.

#### Scenario: Listing boards with a board token
- **WHEN** an assistant with Anna's token for "Retro" calls `list_boards`
- **THEN** it gets only "Retro"
