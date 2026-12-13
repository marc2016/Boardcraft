## ADDED Requirements

### Requirement: A space at the end of a topic stays on its line
While a topic is typed, a space typed at the end of its text SHALL show on the same line, with the caret after it. The topic SHALL NOT grow a line for it.

#### Scenario: Typing a space after a word
- **WHEN** an editor types "Food " into a new sub-topic
- **THEN** the caret stands after the space on the first line
- **AND** typing "trip" gives the topic "Food trip" on one line
