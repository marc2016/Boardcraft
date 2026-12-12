# Spec Delta

## ADDED Requirements

### Requirement: Administration on phones and tablets
On a window narrower than 640 px the administration SHALL show each account as a card with the same details and actions as a row of the list, so that the page does not scroll sideways. In wider windows, including a tablet in either orientation, the list stays a table.

#### Scenario: Phone
- **WHEN** an administrator opens the administration on a phone
- **THEN** each account is shown as a card with its details and its actions, and the page scrolls only up and down

#### Scenario: Action by finger
- **WHEN** an administrator taps the actions of an account's card on a phone
- **THEN** the same actions as on a desktop are offered and each can be hit with a finger
