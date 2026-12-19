## ADDED Requirements

### Requirement: Suggested conclusions
The panel SHALL offer the requests "Find the themes", "Derive next steps" and, on a board with dots, reactions or mood meters, "What do the votes say?". Each point of such an answer SHALL point to the elements it rests on, and the answer SHALL keep apart what the board shows and what the assistant concludes. The assistant SHALL NOT invent people, dates or decisions.

#### Scenario: Themes
- **WHEN** Ada taps "Find the themes" on a board with sixty notes
- **THEN** the answer names a handful of themes, each with links to its notes, and lists the notes that fit none

#### Scenario: No votes
- **WHEN** a board has no dots, reactions or mood meters
- **THEN** "What do the votes say?" is not offered

#### Scenario: A thin board
- **WHEN** Ada taps "Derive next steps" on a board with three notes that name no task
- **THEN** the assistant says that the board gives too little for next steps and what is missing

### Requirement: Conclusions onto the board
Below an answer to a suggested conclusion the panel SHALL offer editors and owners one action that builds it on the board as one undo step: a to-do list from next steps, the notes sorted under a heading per theme, or the three notes with the most votes marked. Sorting SHALL move notes only: it SHALL NOT rewrite, merge or delete them, and SHALL leave locked notes and notes in tables, stacks and groups where they are.

#### Scenario: A to-do list
- **WHEN** Ada taps "Create as to-do list" below an answer with five next steps
- **THEN** a to-do list "Next steps" with five entries appears next to the content, and one undo removes it

#### Scenario: Sorting by theme
- **WHEN** Ada taps "Sort the notes by theme"
- **THEN** each theme has a heading with its notes lined up below, every note still has its text, and one undo puts all notes back

#### Scenario: A viewer
- **WHEN** a viewer reads the themes of a board
- **THEN** no action that builds on the board is offered
