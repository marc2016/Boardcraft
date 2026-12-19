## MODIFIED Requirements

### Requirement: What the assistant knows
With each request the server SHALL send the model the person's text, the part of the board the person sees, a summary of up to 300 elements of the board, those nearest to that part first, the ids of the selected elements, the ids of the elements the previous request of the conversation created or changed, and the last ten turns of the conversation. The assistant SHALL be able to read more of the board with its tools.

#### Scenario: Acting on the selection
- **WHEN** Ada selects two notes and sends "connect these and make both yellow"
- **THEN** an arrow joins the two notes and both turn yellow

#### Scenario: Referring to the last request
- **WHEN** the assistant created three shapes for Ada and she then sends "make them blue" with nothing selected
- **THEN** those three shapes turn blue

#### Scenario: Going on the next day
- **WHEN** the assistant created three shapes for Ada on her phone and she sends "make them blue" from her laptop the next day
- **THEN** those three shapes turn blue

### Requirement: Privacy note
The first time a person opens the panel on a board on a device, the panel SHALL name the provider that gets the board's content and the typed text, or the address of the server's own model, and SHALL say how long the conversation is kept and that only the person sees it. The server SHALL NOT log the texts of requests and answers.

#### Scenario: First opening
- **WHEN** Ada opens the panel on a board with an Anthropic key for the first time
- **THEN** the panel says that the board's content and her text go to Anthropic

## ADDED Requirements

### Requirement: The conversation is kept for the person
The server SHALL keep a person's conversation with the assistant per board, encrypted with AES-256-GCM under `BOARDCRAFT_ENCRYPTION_KEY`, and SHALL show it again when that person opens the panel in another tab or on another device. Only that person SHALL be able to read it: no other member, owner or administrator. It SHALL NOT be part of a board file, a copy, a template or the history.

#### Scenario: Another device
- **WHEN** Ada asked the assistant on her phone and opens the panel of the same board on her laptop
- **THEN** the panel shows the turns from her phone

#### Scenario: Another person
- **WHEN** Ben, an owner of the board, opens the panel
- **THEN** he sees his own conversation and nothing of Ada's

### Requirement: Kept turns end
At most the last 40 turns of a conversation SHALL be kept, and a conversation SHALL be deleted 30 days after its last turn, when the person clears it in the panel, when the board or the account is deleted, and when the person loses access to the board.

#### Scenario: Clearing
- **WHEN** Ada chooses "Clear conversation" and confirms
- **THEN** the panel is empty on all her devices and the server holds none of her turns for that board

#### Scenario: Removed from the board
- **WHEN** an owner removes Ada from the board
- **THEN** her conversation for that board is deleted

### Requirement: Conversations in the tab only
When the administrator has switched keeping conversations off, the server SHALL store no turns, and the conversation SHALL live in the browser tab and be gone when the tab closes.

#### Scenario: Switched off
- **WHEN** keeping is off and Ada closes the tab and opens the board again
- **THEN** the panel is empty
