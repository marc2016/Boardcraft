## ADDED Requirements

### Requirement: Rankings over MCP
`create_elements` SHALL create a ranking from a title and up to 50 entries in their shared order, with the defaults of a new ranking in the app, and `update_elements` SHALL change its title, highlighted places and the flags `own`, `named` and `frozen` without touching its entries or own orders.

#### Scenario: A new ranking
- **WHEN** an assistant creates a ranking with the entries Login, Dark mode and Export and `own: true`
- **THEN** reading the board gives the ranking with those entries in that order and `own: true`

#### Scenario: Too many entries
- **WHEN** an assistant creates a ranking with 51 entries
- **THEN** the call fails saying that a ranking holds at most 50, and nothing is created
