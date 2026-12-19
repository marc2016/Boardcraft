## ADDED Requirements

### Requirement: Asking back with options

The assistant SHALL be able to ask the person one question with two to six options to
tap, one optionally marked as recommended, and SHALL end the request when it asks. The
panel SHALL show the options and a field for an own answer, and SHALL send the chosen
option or the own answer as the next request, with the question among the earlier turns.
A question still open when another request is sent SHALL be shown as skipped.

#### Scenario: Choosing an option

- **WHEN** the assistant asks "Which layout?" with the options Grid and Mind map, and the person taps Mind map
- **THEN** "Mind map" is sent as the next request, the question is among the earlier turns, and the card shows the answer

#### Scenario: Own answer

- **WHEN** the person types "Three columns" into the card and sends it
- **THEN** that text is sent as the next request

#### Scenario: Nothing changes before the answer

- **WHEN** the model asks back and would go on to change the board in the same request
- **THEN** the request ends with the question and the board stays as it was

#### Scenario: Skipped

- **WHEN** the person sends another request while a question is open
- **THEN** the question is shown as skipped
