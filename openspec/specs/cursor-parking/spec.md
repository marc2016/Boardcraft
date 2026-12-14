# cursor-parking Specification

## Purpose

Lets the people on a board show that they are done with a task by parking their cursor in a parking lot, counted against everybody on the board, kept by the server, and emptied by the owner or an editor for the next task.

## Requirements

### Requirement: Parking lot element
A board SHALL offer a parking lot: an element with a rectangular box, a one-line label and one of the shape colours. A new lot SHALL have the label "Done". Editors and the owner SHALL place a lot with the "Parking lot" tool, and SHALL select, move, resize, recolour, reorder, duplicate and delete it like other elements; the label SHALL be edited like the text of a shape. A lot SHALL not be smaller than room for its label, its count and one row of parked cursors. Viewers SHALL see lots and SHALL not change them.

#### Scenario: Placing a lot
- **WHEN** an editor chooses the "Parking lot" tool and clicks on the board
- **THEN** a lot labelled "Done" appears there for everybody, with "0 of N done" and a "Park me" button

#### Scenario: Renaming
- **WHEN** an editor double-clicks a lot's label and types "Task 2 done"
- **THEN** the lot shows "Task 2 done" for everybody

#### Scenario: Viewer
- **WHEN** a viewer drags a lot
- **THEN** the lot does not move

### Requirement: Parking one's cursor
Every member of a board, whatever their role, SHALL be able to park their cursor in a lot with its "Park me" button, by pointer, touch or keyboard. A parked person SHALL be shown in the lot as a small cursor with their name. A person SHALL be parked in at most one lot of a board: parking in another lot SHALL take them out of the first. While a person is parked, the lot SHALL offer them "Unpark me" instead of "Park me". Parking SHALL not change the person's live pointer, which others keep seeing as before.

#### Scenario: Park
- **WHEN** Anna activates "Park me" in a lot
- **THEN** everybody sees a cursor named "Anna" in the lot, and Anna sees "Unpark me"

#### Scenario: Keyboard
- **WHEN** a member moves the focus to "Park me" with the Tab key and presses Enter
- **THEN** the member is parked

#### Scenario: Viewer parks
- **WHEN** a viewer activates "Park me"
- **THEN** the viewer is parked and the lot itself is unchanged

#### Scenario: Another lot
- **WHEN** Anna is parked in lot A and activates "Park me" in lot B
- **THEN** her cursor is in lot B and no longer in lot A

#### Scenario: Pointer keeps moving
- **WHEN** Anna is parked and moves her pointer over the board
- **THEN** the others see her live pointer move as before

### Requirement: Unparking
A parked person SHALL be able to take their cursor out of a lot with "Unpark me" or by activating their own parked cursor. Activating another person's parked cursor SHALL not unpark them.

#### Scenario: Unpark
- **WHEN** Anna, parked in a lot, activates "Unpark me"
- **THEN** her cursor disappears from the lot for everybody and she sees "Park me" again

#### Scenario: Own cursor
- **WHEN** Anna activates her own parked cursor
- **THEN** she is unparked

#### Scenario: Someone else's cursor
- **WHEN** Ben activates Anna's parked cursor
- **THEN** Anna stays parked

### Requirement: Parked cursors and the count
A lot SHALL show each parked person's cursor in that person's colour while they have the board open, and faded in grey while they do not. The person's own parked cursor SHALL be marked as "You". The lot SHALL show "P of N done", where N is the number of different people who have the board open and P is how many of them are parked in this lot. Cursors SHALL move, scale and zoom with the lot; when there are more than fit, the lot SHALL show as many as fit and "+K" for the rest, and hovering "+K", or a long press on it, SHALL list the names.

#### Scenario: Count
- **WHEN** seven people have the board open and four of them are parked in a lot
- **THEN** the lot shows "4 of 7 done"

#### Scenario: Left the board
- **WHEN** a parked person closes the board
- **THEN** their cursor stays in the lot, faded, and the count no longer counts them

#### Scenario: Back again
- **WHEN** that person opens the board again
- **THEN** their parked cursor shows in their colour and counts again

#### Scenario: Same person twice
- **WHEN** a parked person has the board open in two windows
- **THEN** they count once in both numbers

### Requirement: Emptying a lot
The owner and editors SHALL be able to unpark everybody in a lot with "Unpark all" from the lot's selection menu. Viewers SHALL not be offered it. Emptying SHALL not touch other lots.

#### Scenario: Next task
- **WHEN** the owner selects a lot with four parked people and activates "Unpark all"
- **THEN** the lot is empty for everybody and shows "0 of N done"

#### Scenario: Viewer
- **WHEN** a viewer selects a lot
- **THEN** no "Unpark all" is offered

### Requirement: Parking is not an undo step
Parking, unparking and emptying a lot SHALL not be steps in anybody's history. Undo and redo of other changes SHALL leave the parked people as they are.

#### Scenario: Undo after parking
- **WHEN** an editor moves a lot, parks in it and activates "Undo"
- **THEN** the lot moves back and the editor stays parked

### Requirement: Parked people belong to their lot
Parked people SHALL stay with their lot when it is moved or resized, disappear with it when it is deleted and come back when the deletion is undone. A duplicated lot, and a lot in a copied board or in a board made from a template, SHALL start empty.

#### Scenario: Deleting and undo
- **WHEN** an editor deletes a lot with three parked people and activates "Undo"
- **THEN** the lot is back for everybody with the same three people

#### Scenario: Parking elsewhere while deleted
- **WHEN** a lot with Anna parked in it is deleted, Anna parks in another lot, and the deletion is undone
- **THEN** Anna is parked only in the other lot

#### Scenario: Duplicating
- **WHEN** an editor duplicates a lot with parked people
- **THEN** the copy is empty

### Requirement: Parking is checked and stored by the server
The server SHALL store who is parked in which lot, keep it when the board is closed, and share every change at once with everybody on the board. It SHALL refuse parking in an element that is not a lot, that does not exist or is deleted, and an "Unpark all" from a viewer. Parking where the person is already parked, or unparking a person who is not parked, SHALL change nothing and is not an error. When a person's account is deleted, their parked cursors SHALL be gone; when a member is removed from a board, their parked cursor SHALL be removed from its lots.

#### Scenario: Board survives closing
- **WHEN** everybody parks, closes the board, and opens it again the next day
- **THEN** the same people are parked

#### Scenario: Not a lot
- **WHEN** a connection asks to park in a sticky note
- **THEN** the server refuses and stores nothing

#### Scenario: Viewer empties
- **WHEN** a viewer's connection sends "Unpark all"
- **THEN** the server refuses and the lot is unchanged

#### Scenario: Deleted at the same moment
- **WHEN** a person parks in a lot at the moment an editor deletes it
- **THEN** the lot is gone for both and the person is not parked anywhere new

#### Scenario: Member removed
- **WHEN** the owner removes a parked member from the board
- **THEN** that member's cursor disappears from the lot

### Requirement: Pictures of a board show lots without names
An exported picture and the board preview SHALL show a lot's box and label, and SHALL not show parked cursors, names or the count.

#### Scenario: Export
- **WHEN** a member exports a board with a lot in which people are parked
- **THEN** the picture shows the lot's box and label and no names

### Requirement: Look of a parking lot
A lot SHALL look like the other cards on the board: a raised card in a pale tint of its colour, with rounded corners, a soft shadow and no frame. A parking sign in the lot's colour SHALL stand before the label, and the count SHALL stand at the end of the first line. "Park me" SHALL be shown as a primary button and "Unpark me" as a secondary one.

#### Scenario: Card
- **WHEN** an editor places a green lot
- **THEN** it shows as a pale green card with a shadow and a green parking sign before "Done"

#### Scenario: Picture
- **WHEN** someone saves a picture of a board with a lot
- **THEN** the picture shows the card, the sign, the label and the bay, without cursors or buttons

### Requirement: Parking bay
Parked cursors SHALL lie in a dashed bay inside the card, which SHALL say "Nobody parked yet" while it is empty. No part of a parked cursor, including the mark of one's own, SHALL be cut off.

#### Scenario: Empty lot
- **WHEN** nobody is parked in a lot
- **THEN** its bay says "Nobody parked yet" and the lot offers the primary button "Park me"

#### Scenario: Own cursor
- **WHEN** Anna is parked in a lot
- **THEN** her cursor "You" shows whole, with its mark, inside the bay, and the lot offers "Unpark me" as a secondary button

### Requirement: Count in the person's language
The count of a lot SHALL be written in the language the person has chosen for the app, with the form of the words that the numbers call for in that language.

#### Scenario: German
- **WHEN** a person who uses the app in German sees a lot in which one of three people is parked
- **THEN** the lot shows "1 von 3 fertig"

#### Scenario: French plural
- **WHEN** a person who uses the app in French sees a lot in which two of three people are parked
- **THEN** the lot shows "2 sur 3 ont terminé"
