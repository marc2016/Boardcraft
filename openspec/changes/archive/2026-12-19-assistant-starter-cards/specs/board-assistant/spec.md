## ADDED Requirements

### Requirement: Cards in an empty panel
An empty panel SHALL greet the person and offer cards to tap that fit the board: building on an empty board, tidying up and summarising on a sticky note on a board with content, and sorting or a mind map with a selection. Every panel SHALL offer "What can you do?", answered from a fixed overview with examples and without asking the model. Viewers SHALL get only that overview. A button in the header SHALL show the cards again during a conversation.

#### Scenario: An empty board
- **WHEN** Ada opens the panel on an empty board
- **THEN** it offers "What can you do?", "Build a retrospective", "Brainstorm ideas" and "Create a mind map"

#### Scenario: What the assistant can do
- **WHEN** Ada taps "What can you do?" and then an example
- **THEN** the overview shows without a request to the model, and the example stands in the field

#### Scenario: A card to finish
- **WHEN** Ada taps "Brainstorm ideas"
- **THEN** the start of the request stands in the field and nothing is sent

#### Scenario: A viewer
- **WHEN** a viewer opens the panel
- **THEN** only "What can you do?" is offered as a card
