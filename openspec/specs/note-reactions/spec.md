# note-reactions Specification

## Purpose

Lets the members of a board give quick feedback on sticky notes with a small set of emoji, shown as counts at the note and shared live with everybody on the board.

## Requirements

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

### Requirement: Showing reactions
A sticky note SHALL show each emoji it has reactions for as a chip at its bottom edge, with the number of people who gave it: first the six quick emoji in their fixed order, then the others in the order they were first given to the note. The chips SHALL move, scale and zoom with the note. Hovering a chip, or a long press on it on a touch screen, SHALL show the names of the people who gave that reaction, the person's own as "You".

#### Scenario: Who reacted
- **WHEN** Anna and Ben gave a note 👍 and Anna hovers the chip
- **THEN** it shows "You, Ben"

#### Scenario: Order of the chips
- **WHEN** a note gets 🚀, then 👎, then 🌮
- **THEN** its chips read 👎, 🚀, 🌮 for everybody

#### Scenario: Long press
- **WHEN** a person presses a chip for half a second on a touch screen
- **THEN** the names are shown and the person's own reaction is not changed

#### Scenario: Member removed
- **WHEN** a member who reacted to a note is removed from the board
- **THEN** their reaction stays and still shows their name

#### Scenario: Account deleted
- **WHEN** the account of a person who reacted is deleted
- **THEN** their reactions are gone

#### Scenario: Many chips on a small note
- **WHEN** a small note has reactions with all six emoji
- **THEN** the chips wrap below the note's bottom edge and none of them covers the note's text

### Requirement: Reactions belong to their note
Reactions SHALL stay with the note they were given to: they move with it, are copied when the note is duplicated, disappear when it is deleted and come back when the deletion is undone. A connected copy made from a docking point SHALL start without reactions.

#### Scenario: Moving
- **WHEN** an editor moves a note with reactions
- **THEN** the chips stay at its bottom edge

#### Scenario: Duplicating
- **WHEN** an editor duplicates a note that has "👍 3"
- **THEN** the copy shows "👍 3" with the same people, and later reactions to one of the two do not change the other

#### Scenario: Connected copy
- **WHEN** an editor makes a connected copy of a note with reactions from a docking point
- **THEN** the copy has no reactions

#### Scenario: Deleting and undo
- **WHEN** an editor deletes a note with reactions and activates "Undo"
- **THEN** the note is back for everybody with the same reactions

### Requirement: Undo and redo of reactions
Giving or taking back a reaction SHALL be one step in the person's own history. Undo SHALL take back only the person's own reaction and never another person's.

#### Scenario: Undo a reaction
- **WHEN** a member gives a note 🎉 and activates "Undo"
- **THEN** their 🎉 is gone, and "Redo" gives it again

#### Scenario: Others' reactions stay
- **WHEN** two people give a note 👍 and one of them activates "Undo"
- **THEN** the chip shows "👍 1" with the other person's reaction

#### Scenario: Viewer's history
- **WHEN** a viewer has given a reaction
- **THEN** "Undo" and "Redo" are offered to the viewer for their reactions only

### Requirement: Reactions are checked and stored by the server
The server SHALL store reactions, keep them when the board is closed, and SHALL refuse a reaction with an emoji that is neither one of the six nor an emoji the app ships, on an element that is not a sticky note, on an element that does not exist or is deleted, or from a connection that is not a member's. Giving a reaction that the person has already given, or taking back one they have not given, SHALL change nothing and is not an error.

#### Scenario: Board survives closing
- **WHEN** a member reacts to a note, closes the board and opens it again
- **THEN** the reaction is there

#### Scenario: Unknown emoji
- **WHEN** a connection sends a reaction with "ab" or an emoji the app does not ship
- **THEN** the server answers with a refusal and stores nothing

#### Scenario: Reactions given before this change
- **WHEN** a board with reactions from before this change is opened
- **THEN** all its reactions are shown as before

#### Scenario: Deleted note
- **WHEN** a person reacts to a note at the moment another person deletes it
- **THEN** the note is gone for both and no reaction is stored

#### Scenario: Same reaction twice
- **WHEN** a person's reaction reaches the server twice, for example after a lost connection
- **THEN** it counts once

### Requirement: More emoji for reactions
Next to the six quick reactions, "React" SHALL offer "More emoji…", which opens the emoji tab of the same picker the board uses, with its search, categories, recent emoji and skin tone, but without placing anything on the board. Choosing an emoji there SHALL give it as the person's reaction; choosing one of the six gives the same reaction as its quick button.

#### Scenario: Reacting with a picked emoji
- **WHEN** a member selects a sticky note, activates "React", then "More emoji…", and chooses 🚀
- **THEN** a chip "🚀 1" appears at the note, marked as holding the member's own reaction, and the picker closes

#### Scenario: Picked emoji that is a quick one
- **WHEN** a note shows "👍 1" from another person and a member chooses 👍 in the picker
- **THEN** the chip shows "👍 2", and no second 👍 chip appears

#### Scenario: Viewer picks an emoji
- **WHEN** a viewer opens "More emoji…" on a sticky note and chooses 💡
- **THEN** the reaction is stored and shown to everybody, and the tool for emoji and icons is still not offered to the viewer

### Requirement: At most 20 different reactions per note
A sticky note SHALL hold reactions with at most 20 different emoji. The server SHALL refuse a reaction with a further emoji, and the app SHALL tell the person why; adding to an emoji the note already has stays possible.

#### Scenario: Too many different reactions
- **WHEN** a note already has reactions with 20 different emoji and a member picks a 21st
- **THEN** the reaction is not given and the member is told that the note has as many different reactions as it can show

#### Scenario: Twenty-first emoji at the server
- **WHEN** a connection sends a reaction with a 21st different emoji for a note
- **THEN** the server answers with a refusal and stores nothing

#### Scenario: Joining an existing chip
- **WHEN** a note has 20 different emoji and a member activates one of its chips
- **THEN** the member's reaction is added to that chip

### Requirement: Reactions look the same for everybody
The quick reactions, the chips and the picker SHALL draw reaction emoji from the emoji set the app ships, so that they look the same on every device and in pictures of the board.

#### Scenario: Chip on another system
- **WHEN** one member reacts with 🫠 on macOS and another member looks at the note on Windows
- **THEN** both see the same drawing in the chip
