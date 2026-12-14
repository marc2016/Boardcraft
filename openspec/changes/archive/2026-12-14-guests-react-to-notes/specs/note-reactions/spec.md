## MODIFIED Requirements

### Requirement: Reacting to a sticky note
Every member of a board, whatever their role, and every guest who joined through a guest link, on a link to view or to edit, SHALL be able to give a sticky note a reaction with one of six quick emoji, 👍 👎 ❤️ 🎉 😄 🤔, or with any other emoji of the set the app ships. A person SHALL give each emoji at most once per note, and MAY give several different emoji to the same note. Other elements than sticky notes SHALL not take reactions.

#### Scenario: Adding a reaction
- **WHEN** a member selects a sticky note, activates "React" and chooses 👍
- **THEN** a chip "👍 1" appears at the note's bottom edge, marked as holding the member's own reaction

#### Scenario: Adding to an existing chip
- **WHEN** a note shows "👍 1" from another person and a member activates that chip
- **THEN** the chip shows "👍 2" and is marked as holding the member's own reaction

#### Scenario: Taking it back
- **WHEN** a member activates a chip that holds their own reaction
- **THEN** their reaction is removed, the count drops by one, and a chip whose count reaches zero disappears

#### Scenario: Several emoji
- **WHEN** a member gives a note 👍 and then 🎉
- **THEN** the note shows both chips, each with the member's reaction

#### Scenario: Viewer reacts
- **WHEN** a viewer activates "React" on a sticky note and chooses ❤️
- **THEN** the reaction is stored and shown to everybody, and the note itself cannot be moved, edited or deleted by the viewer

#### Scenario: Guest reacts
- **WHEN** a guest of a link to view activates "React" on a sticky note and chooses 👍
- **THEN** the reaction is stored and shown to everybody with the guest's name, and the guest's own chip is marked as theirs

#### Scenario: Guest removed
- **WHEN** a guest who reacted to a note is removed, or their link ends
- **THEN** their reaction stays and still shows their name

#### Scenario: Not a note
- **WHEN** a member selects a shape, a text, a pen stroke or a line
- **THEN** no "React" is offered
