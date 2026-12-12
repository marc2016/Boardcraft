# Spec Delta

## ADDED Requirements

### Requirement: Administration on phones and tablets
Where the table of accounts does not fit the width of the page, as on a phone upright or turned, the administration SHALL show each account as a card with the same details and actions as a row of the table, so that the page does not scroll sideways. Where it fits, the list stays a table.

#### Scenario: Phone
- **WHEN** an administrator opens the administration on a phone
- **THEN** each account is shown as a card with its details and its actions, and the page scrolls only up and down

#### Scenario: Action by finger
- **WHEN** an administrator taps the actions of an account's card on a phone
- **THEN** the same actions as on a desktop are offered and each can be hit with a finger
