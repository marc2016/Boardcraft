## ADDED Requirements

### Requirement: Suggested requests
The panel SHALL offer requests to tap above the text field: "Summarise the results" and "What is still open?", and with elements selected "Summarise the selection". A tap SHALL send the request in the person's language and show it as the person's turn. The suggestions SHALL be hidden while a request runs.

#### Scenario: A summary with one tap
- **WHEN** Ada opens the panel on a board after a workshop and taps "Summarise the results"
- **THEN** the conversation shows that request as hers and the assistant answers with what the board is about, its results and what is open

#### Scenario: A selection
- **WHEN** Ada has selected twelve notes
- **THEN** the panel offers "Summarise the selection"

### Requirement: Formatted answers
The panel SHALL show headings, lists, bold and italic text of an answer as such, also while the answer streams, and everything else as plain text. It SHALL NOT render HTML, links or images from an answer.

#### Scenario: A list
- **WHEN** an answer holds three lines that start with "- "
- **THEN** the panel shows a list with three entries

#### Scenario: HTML in an answer
- **WHEN** an answer holds `<img src=x onerror=alert(1)>`
- **THEN** the panel shows these characters as text

### Requirement: Keeping an answer
Below a finished answer the panel SHALL offer "Copy", which copies the answer as plain text, and for editors and owners "Put on the board", which places the answer as a text element in free space next to what the person sees, as one undo step and without another request to the model.

#### Scenario: Onto the board
- **WHEN** Ada taps "Put on the board" below a summary
- **THEN** a text element with the summary lies next to the content, selected, and one undo removes it

#### Scenario: A viewer
- **WHEN** a viewer reads an answer
- **THEN** "Copy" is offered and "Put on the board" is not
