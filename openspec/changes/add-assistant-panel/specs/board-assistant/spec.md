## ADDED Requirements

### Requirement: Assistant panel
A board SHALL offer a button "Assistant" next to the chat button that opens an assistant panel on the right side of the board, in the place of the chat and the comments, of which one SHALL be open at a time. On a phone the panel SHALL cover the board. The button SHALL be shown only when the assistant is available on this board for this person.

#### Scenario: Opening the panel
- **WHEN** an editor of a board with a key taps Assistant
- **THEN** the panel opens on the right with a text field, and an open chat closes

#### Scenario: No key
- **WHEN** a board has no key of its own and the server offers none
- **THEN** no Assistant button is shown on that board

### Requirement: Asking the assistant
A person SHALL be able to type a request in the panel and send it with Enter or the send button. The answer SHALL stream into the panel. Each tool call SHALL show as one line written by the server, such as "3 shapes created". While a request runs, the send button SHALL become a stop button that ends the request after the running step.

#### Scenario: A flow chart
- **WHEN** Ada sends "make a flow chart with three steps: idea, check, build"
- **THEN** three shapes joined by two arrows appear on the board in free space, live for everyone, and the panel shows the steps and a short answer

#### Scenario: Stopping
- **WHEN** Ada taps stop while the assistant is creating elements
- **THEN** the request ends, what was created stays, and the panel says it was stopped

### Requirement: What the assistant knows
With each request the server SHALL send the model the person's text, a summary of up to 300 elements of the board, the ids of the selected elements and the last ten turns of the conversation that the browser holds. The assistant SHALL be able to read more of the board with its tools.

#### Scenario: Acting on the selection
- **WHEN** Ada selects two notes and sends "connect these and make both yellow"
- **THEN** an arrow joins the two notes and both turn yellow

### Requirement: What the assistant may do
The assistant SHALL act only on the board of the panel, with the board tools of the MCP server, and with the rights of the person who asked: editors and owners SHALL get the tools that read and change, viewers only the tools that read. Every change SHALL pass the same checks as an edit in the app, and locked elements SHALL stay unchanged.

#### Scenario: A viewer asks
- **WHEN** a viewer sends "what are the open points?"
- **THEN** the assistant answers from the board and changes nothing

#### Scenario: A locked element
- **WHEN** Ada asks to move a locked note
- **THEN** the note stays where it is and the assistant says that it is locked

### Requirement: Large deletes need a tap
When a request would delete more than 20 elements, the server SHALL stop before deleting and the panel SHALL ask "Delete <n> elements?" with the buttons Delete and Cancel. Only Delete SHALL let the assistant delete exactly those elements.

#### Scenario: Clearing a board
- **WHEN** Ada sends "delete everything" on a board with 40 elements
- **THEN** nothing is deleted until she taps Delete, and after that the 40 elements are gone

### Requirement: One request is one undo step
All changes of one request SHALL be one undo step for the person who asked. Others SHALL see the changes as edits of that person.

#### Scenario: Undoing a diagram
- **WHEN** the assistant created five shapes and four arrows for Ada and she presses undo once
- **THEN** all nine elements are gone

### Requirement: A key for a board
The owners of a board SHALL be able to store an API key for that board in the board settings, with a provider (Anthropic, Google Gemini, OpenAI, Mistral, OpenRouter) and a model from that provider's list, and remove it again. The key SHALL be checked with the provider when stored and refused if the provider refuses it. Editors SHALL see whether a key is stored, but not change it.

#### Scenario: Storing a key
- **WHEN** an owner stores a valid Anthropic key for a board
- **THEN** the settings show "stored, ends in" with its last four characters and the assistant uses it on that board

#### Scenario: A wrong key
- **WHEN** an owner stores a key that the provider refuses
- **THEN** nothing is stored and the settings say that the provider refused the key

### Requirement: Which key is used
A request SHALL use the board's own key when there is one. Otherwise it SHALL use the server's key if the administrator allows it for all boards. Otherwise the assistant SHALL NOT be available on that board.

#### Scenario: Board key first
- **WHEN** a board has its own key and the server has one too
- **THEN** requests on that board use the board's key and count against the board's limit

### Requirement: Keys stay on the server
Keys SHALL be stored encrypted with AES-256-GCM under the environment variable `BOARDCRAFT_SECRET_KEY` and SHALL never be sent to a browser, which SHALL see only the last four characters. Without that variable, keys SHALL NOT be stored and the key fields SHALL say why.

#### Scenario: Reading the settings
- **WHEN** an owner opens the settings of a board with a stored key
- **THEN** the answer of the server holds the provider, the model and the last four characters, and not the key

#### Scenario: No secret key
- **WHEN** the server runs without `BOARDCRAFT_SECRET_KEY`
- **THEN** the key fields are disabled with a hint, and no key is stored

### Requirement: Daily limits
The server SHALL count requests and tokens per person, day and key. A person SHALL make at most 50 requests per day on the server's key unless the administrator sets another number, and at most 200 per day on a board's key unless the board owners set another number. A request SHALL end after 20 rounds of tool calls or five minutes.

#### Scenario: Limit reached
- **WHEN** Ada sends her 51st request of the day on the server's key
- **THEN** the panel says that today's limit is reached and nothing is sent to the provider

### Requirement: Privacy note
The first time a person opens the panel on a board on a device, the panel SHALL name the provider that gets the board's content and the typed text. The server SHALL NOT store or log the texts of requests and answers. The conversation SHALL live in the browser tab and SHALL be gone when the tab closes.

#### Scenario: First opening
- **WHEN** Ada opens the panel on a board with an Anthropic key for the first time
- **THEN** the panel says that the board's content and her text go to Anthropic

### Requirement: Guests and switched-off boards
Link guests SHALL NOT use the assistant. The owners of a board SHALL be able to switch the assistant off for that board, which SHALL hide the button there for everyone.

#### Scenario: A guest
- **WHEN** a guest who joined by link opens the board
- **THEN** no Assistant button is shown, and a request from the guest is refused
