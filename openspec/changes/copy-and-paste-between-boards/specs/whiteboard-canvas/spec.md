## ADDED Requirements

### Requirement: Copy, cut and paste
While the board has the focus and no text is being edited, Ctrl+C (⌘C on Apple) SHALL put the selected elements, with the ink on selected notes and the branches of selected topics, on the clipboard, together with their texts as plain text. Ctrl+X (⌘X) SHALL do the same and then delete them as Delete does. Ctrl+V (⌘V) SHALL paste copied elements as new, unlocked elements, centred where the pointer is when it is in view and else in the middle of the window, as one step, and select them.

#### Scenario: Copy and paste on the same board
- **WHEN** an editor selects two notes, presses Ctrl+C, points elsewhere and presses Ctrl+V
- **THEN** two new notes with the same texts lie centred at the pointer and are selected, and the originals are unchanged

#### Scenario: Cut
- **WHEN** an editor selects a note and presses Ctrl+X
- **THEN** the note is gone, and Ctrl+V brings it back as a new note

#### Scenario: Text for other apps
- **WHEN** an editor copies two notes "One" and "Two" and pastes into a text editor
- **THEN** the text editor gets "One" and "Two" on two lines

### Requirement: Pasting on another board
Elements copied on one board SHALL be pasted on another board in the same way, also from another tab. Arrows between copied elements SHALL stay docked to the copies; arrows docked to elements that were not copied SHALL keep their place and come loose. Topics whose parent was not copied SHALL start a mind map of their own.

#### Scenario: Notes and their arrow
- **WHEN** an editor copies two notes and the arrow between them on one board and pastes them on another
- **THEN** the other board shows two notes with the arrow docked to both

#### Scenario: An arrow to something left behind
- **WHEN** the copied arrow was docked to a note that was not copied
- **THEN** the pasted arrow ends where it ended before, without being docked there
