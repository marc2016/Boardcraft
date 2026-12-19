## ADDED Requirements

### Requirement: Answers point to elements
Where an answer of the assistant is about elements of the board, the panel SHALL show their mention as a link. Activating it SHALL glide the view so that the elements fit and let them light up for the person, without selecting or changing anything and without telling others. A mention of an element that is not on the board SHALL show as plain words.

#### Scenario: Jumping to a note
- **WHEN** Ada asks "what is still open?" and taps the link "pricing page" in the answer
- **THEN** her view glides to the note about the pricing page and the note lights up

#### Scenario: A deleted element
- **WHEN** an answer mentions a note that was deleted in the meantime
- **THEN** its mention shows as plain words

### Requirement: The assistant reads results
What the assistant reads of a board SHALL include, for a sticky note, how many reactions of each kind it has, and for a mood meter the number of its sliders, their average, lowest and highest value. Who reacted SHALL NOT be sent. Single values of an anonymous mood meter SHALL NOT be sent, and no values at all when it has fewer than three sliders.

#### Scenario: What was liked most
- **WHEN** a viewer asks "which idea got the most thumbs up?"
- **THEN** the assistant names the note with the most thumbs-up reactions and their number

#### Scenario: A small anonymous meter
- **WHEN** an anonymous mood meter has two sliders and Ada asks how the mood is
- **THEN** the assistant says that there are too few answers to tell

### Requirement: Questions about the whole board
With each request the server SHALL tell the model how many elements of which kind the board has and how many the summary leaves out, and the assistant SHALL read what is left out before answering a question about the whole board.

#### Scenario: Counting on a large board
- **WHEN** Ada asks "how many notes are on this board?" on a board with 510 notes
- **THEN** the assistant answers 510
