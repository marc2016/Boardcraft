## ADDED Requirements

### Requirement: AI assistant settings
The administration SHALL offer a section "AI assistant" with a switch for the whole server (on for a new instance), a switch "Boards may store their own keys" (on), the server's key with provider, model and, for an own server, its address, and a switch "Use for all boards". Only an administrator SHALL be able to enter an address; the model SHALL be chosen from the list the provider or the own server returns, or typed. Changes SHALL be logged without the key.

#### Scenario: Storing the server's key
- **WHEN** an administrator stores an Anthropic key and switches on "Use for all boards"
- **THEN** every board without its own key shows the Assistant button to its editors, and the log shows who stored a key, without the key

#### Scenario: An own server
- **WHEN** an administrator chooses "OpenAI-compatible", enters `http://ollama:11434/v1` and a model
- **THEN** requests without a board key go to that address

#### Scenario: Not an administrator
- **WHEN** a user who is not an administrator sends a request to store the server's key
- **THEN** the request is refused and nothing changes

### Requirement: Limit and usage of the server's key
The section "AI assistant" SHALL let administrators set the daily limit per person on the server's key (50 for a new instance) and SHALL show the requests and tokens on the server's key in the current month.

#### Scenario: Changing the limit
- **WHEN** an administrator sets the daily limit to 10
- **THEN** a person's 11th request of the day on the server's key is refused

### Requirement: Switching the assistant off
Switched off in the administration, the assistant SHALL be hidden on every board and its requests SHALL be answered with 404, whatever keys are stored.

#### Scenario: Switched off
- **WHEN** an administrator switches the AI assistant off
- **THEN** no board shows the Assistant button, also those with their own key
