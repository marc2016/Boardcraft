## ADDED Requirements

### Requirement: Workshop tools
The MCP server SHALL offer tools that control the board timer and timer elements, read who is on a board, assign and shuffle people and start a breakout, place and count dots, open and close note inboxes, and read and write chat messages and comments, each with the rules and limits of the same action in the app. Tools that only read SHALL need `boards:read`, the others `boards:write` and the role editor. Tools that need the person's view SHALL NOT be offered.

#### Scenario: Starting the timer of a closed board
- **WHEN** an assistant calls `control_timer` with `start` and 300 seconds on a board nobody has open
- **THEN** the timer runs, and a person who opens the board sees it count down

#### Scenario: A viewer's token
- **WHEN** an assistant acting for a viewer calls `send_chat_message`
- **THEN** the call is refused and no message is written

#### Scenario: Bringing people
- **WHEN** an MCP client lists the tools
- **THEN** `bring_people` is not among them
