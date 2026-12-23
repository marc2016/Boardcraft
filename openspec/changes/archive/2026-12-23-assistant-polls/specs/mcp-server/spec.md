## ADDED Requirements

### Requirement: Polls over MCP
`create_elements` SHALL create a poll from a question and two to ten answers with the flags `multi`, `named`, `hidden` and `closed`, and `update_elements` SHALL change them, an answer that keeps its text keeping its votes. `read_board` SHALL give a poll's number of voters and, unless its result is hidden, the votes per answer, with names only on a named poll.

#### Scenario: Reading a result
- **WHEN** two people chose Sushi on an anonymous poll and an assistant reads the board
- **THEN** the poll has 2 voters, Sushi has 2 votes, and no names are given

#### Scenario: Hidden
- **WHEN** the poll's result is hidden and an assistant reads the board
- **THEN** the poll has 2 voters and no votes per answer

#### Scenario: One answer
- **WHEN** an assistant creates a poll with one answer
- **THEN** the call fails and nothing is created
