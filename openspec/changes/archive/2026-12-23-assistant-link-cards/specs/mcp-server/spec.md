## ADDED Requirements

### Requirement: Link cards over MCP
`create_elements` SHALL create a link card from an http or https address, read by the server with the checks of a card made in the app, at most five per call, and `read_board` SHALL give a card's address, site and description.

#### Scenario: A card from a page
- **WHEN** an assistant creates a link card for a page with a title, a description and a preview picture
- **THEN** the card is 320 by 288, and reading the board gives its address, title, site and description

#### Scenario: No web address
- **WHEN** an assistant creates a link card for `file:///etc/passwd`
- **THEN** the call fails saying that a link card takes a web address, and nothing is created
